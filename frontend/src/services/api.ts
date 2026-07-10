import axios from 'axios';

const API_BASE = '/api';

// Create api instance with 60 second timeout
const api = axios.create({
  timeout: 60000,
});

// Configure automatic retry once on timeout error
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (error.code === 'ECONNABORTED' && config && !config._isRetry) {
      config._isRetry = true;
      console.warn(`[${new Date().toISOString()}] Request to ${config.url} timed out. Retrying once...`);
      return api(config);
    }
    return Promise.reject(error);
  }
);

export interface AIDescription {
  projectDescription: string;
  moduleTitle: string;
  moduleName?: string; // compatibility alias
  moduleDescription: string;
  studentContribution: string;
}

export interface JobProgress {
  progress: number;
  step: string;
}

export async function generateDescription(
  projectTitle: string,
  modules: string[],
  moduleNumber?: string,
  contentLengthConfig?: {
    contentLength: string;
    projectWords: number;
    moduleWords: number;
    studentWords: number;
  }
): Promise<AIDescription> {
  const response = await api.post(`${API_BASE}/generate-description`, {
    projectTitle,
    modules,
    moduleNumber,
    ...(contentLengthConfig && { contentLengthConfig }),
  });
  return response.data;
}

export async function generateDocument(
  formData: globalThis.FormData,
  format: 'pdf' | 'docx'
): Promise<Blob> {
  const endpoint = format === 'pdf' ? `${API_BASE}/generate-pdf` : `${API_BASE}/generate-docx`;

  const response = await api.post(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
  });

  return response.data;
}

export async function getJobProgress(jobId: string): Promise<JobProgress> {
  const response = await api.get(`${API_BASE}/progress/${jobId}`);
  return response.data;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
