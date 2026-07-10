import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import Sidebar from './Sidebar';
import PreviewPanel from './PreviewPanel';
import { saveReportFiles } from '../utils/db';
import { type HistoryEntry } from './ReportHistory';
import MobileBottomBar from './MobileBottomBar';
import MobilePreviewSheet from './MobilePreviewSheet';
import ConfirmationModal from './ConfirmationModal';
import { ProfileModal } from './ProfileModal';

// Wizard Steps
import StudentInfoStep from './steps/StudentInfoStep';
import ProjectDetailsStep from './steps/ProjectDetailsStep';
import AIGenerationStep from './steps/AIGenerationStep';
import ImagesStep from './steps/ImagesStep';
import ExportStep from './steps/ExportStep';

import { type FormData, validateForm } from '../utils/validation';
import { generateDescription, generateDocument, downloadBlob, getJobProgress } from '../services/api';
import { type ImageAdjustmentState } from './PhotoAdjuster';

const STEPS = [
  { label: 'Academic Profile' },
  { label: 'Project Settings' },
  { label: 'AI Content' },
  { label: 'Module Photos' },
  { label: 'Export Report' }
];

interface FormWizardProps {
  profile: {
    studentName: string;
    registerNumber: string;
    email: string;
  };
  onLogout: () => void;
  onUpdateProfile: (updated: { studentName: string; registerNumber: string }) => void;
}

export const FormWizard: React.FC<FormWizardProps> = ({
  profile,
  onLogout,
  onUpdateProfile,
}) => {
  // Redesigned steps and resizable layouts states
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [previewCollapsed, setPreviewCollapsed] = useState<boolean>(false);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [promptStyle, setPromptStyle] = useState<'academic' | 'technical' | 'professional' | 'simple'>('academic');
  const [creativity, setCreativity] = useState<'low' | 'medium' | 'high'>('medium');

  // Success summary details states
  const [isGenerationSuccess, setIsGenerationSuccess] = useState<boolean>(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [docxBlob, setDocxBlob] = useState<Blob | null>(null);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    studentName: profile?.studentName || '',
    registerNumber: profile?.registerNumber || '',
    courseCode: '',
    slot: '',
    courseName: '',
    facultyName: '',
    projectTitle: '',
    moduleNumber: 'Module-1',
    moduleNames: '',
    outputFormat: '',
    descriptionSource: '',
    descriptionConfirmed: false,
    manualProjectDescription: '',
    manualModuleTitle: '',
    manualModuleDescription: '',
    manualStudentContribution: '',
    contentLength: 'medium',
    customProjectWords: 140,
    customModuleWords: 90,
    customStudentWords: 70,
    textEmphasis: 'normal',
    studentNameStyle: 'normal',
    registerNumberStyle: 'normal',
    courseCodeStyle: 'normal',
    slotStyle: 'normal',
    courseNameStyle: 'normal',
    facultyNameStyle: 'normal',
  });

  const [originalImages, setOriginalImages] = useState<(File | null)[]>([null, null, null]);
  const [images, setImages] = useState<(File | null)[]>([null, null, null]);
  const [historyList, setHistoryList] = useState<HistoryEntry[]>([]);
  const [adjustments, setAdjustments] = useState<(ImageAdjustmentState | null)[]>([null, null, null]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [descriptions, setDescriptions] = useState<any>(null);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(true);
  const [currentProgressText, setCurrentProgressText] = useState('Initializing...');
  const [currentProgressPct, setCurrentProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  const [zoomScale, setZoomScale] = useState<number>(0.72);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);

  const activeImageCount = images.filter(Boolean).length;
  const validation = validateForm(formData, activeImageCount);

  // Sync theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setTheme('dark');
    } else {
      document.documentElement.classList.remove('dark');
      setTheme('light');
    }
  }, []);

  // Poll health check to auto-detect backend presence
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const res = await window.fetch('/health');
        const data = await res.json();
        if (data && data.status === 'ok') {
          setIsBackendConnected(true);
        } else {
          setIsBackendConnected(false);
        }
      } catch (err) {
        setIsBackendConnected(false);
      }
    };
    
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  // Load history from localStorage on startup
  useEffect(() => {
    try {
      const saved = localStorage.getItem('simats_report_history');
      if (saved) {
        setHistoryList(JSON.parse(saved));
      }
    } catch (err) {
      console.error('Failed to load history list:', err);
    }
  }, []);

  const handleHistoryUpdate = useCallback((newList: HistoryEntry[]) => {
    setHistoryList(newList);
    try {
      localStorage.setItem('simats_report_history', JSON.stringify(newList));
    } catch (err) {
      console.error('Failed to save history list:', err);
    }
  }, []);

  const handleLoadReportData = useCallback((title: string, moduleNumber: string, source: 'ai' | 'manual') => {
    setFormData(prev => ({
      ...prev,
      projectTitle: title,
      moduleNumber: moduleNumber,
      descriptionSource: source,
      descriptionConfirmed: true
    }));
  }, []);

  const appendReportToHistory = useCallback(async (format: 'pdf' | 'docx', fileBlob: Blob, thumbnailDataUrl?: string) => {
    const title = formData.projectTitle || 'Untitled Project';
    const moduleNum = formData.moduleNumber || 'Module-1';
    const source = formData.descriptionSource || 'ai';
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const d = new Date();
    const day = d.getDate();
    const dayStr = day < 10 ? `0${day}` : day;
    const monthStr = months[d.getMonth()];
    const year = d.getFullYear();
    const formattedDate = `${dayStr} ${monthStr} ${year}`;
    
    const hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes < 10 ? `0${minutes}` : minutes;
    const formattedTime = `${displayHours}:${displayMinutes} ${ampm}`;

    // Search for matching recent history entry (within 5 minutes) to merge PDF + DOCX formats
    const FIVE_MINUTES_MS = 5 * 60 * 1000;
    const now = new Date();
    
    // Read fresh list to avoid closures
    let currentList: HistoryEntry[] = [];
    try {
      const saved = localStorage.getItem('simats_report_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          currentList = parsed;
        }
      }
    } catch (e) {
      currentList = historyList;
    }
    if (!Array.isArray(currentList)) {
      currentList = [];
    }

    const existingIndex = currentList.findIndex(item => 
      item.title === title &&
      item.moduleNumber === moduleNum &&
      (now.getTime() - new Date(item.timestamp).getTime()) < FIVE_MINUTES_MS
    );

    let updatedList = [...currentList];
    let targetId = '';

    if (existingIndex > -1) {
      const existing = updatedList[existingIndex];
      targetId = existing.id;
      updatedList[existingIndex] = {
        ...existing,
        hasPdf: format === 'pdf' ? true : existing.hasPdf,
        hasDocx: format === 'docx' ? true : existing.hasDocx,
        timestamp: now.toISOString()
      };
    } else {
      targetId = now.getTime().toString();
      const newEntry: HistoryEntry = {
        id: targetId,
        title,
        moduleNumber: moduleNum,
        descriptionSource: source,
        date: formattedDate,
        time: formattedTime,
        timestamp: now.toISOString(),
        hasPdf: format === 'pdf',
        hasDocx: format === 'docx',
        isPinned: false,
        isFavorite: false
      };
      updatedList = [newEntry, ...updatedList];
    }

    try {
      await saveReportFiles(
        targetId, 
        format === 'pdf' ? fileBlob : undefined,
        format === 'docx' ? fileBlob : undefined,
        thumbnailDataUrl
      );
    } catch (dbErr) {
      console.error('IndexedDB save files error:', dbErr);
    }

    setHistoryList(updatedList);
    try {
      localStorage.setItem('simats_report_history', JSON.stringify(updatedList));
    } catch (err) {
      console.error('Failed to save history list to localStorage:', err);
    }
  }, [formData, historyList]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', nextTheme);
    setTheme(nextTheme);
  };

  const completedFields = useMemo(() => ({
    studentDetails: !!(
      formData.studentName.trim() &&
      formData.registerNumber.trim() &&
      formData.courseCode.trim() &&
      formData.slot.trim() &&
      formData.courseName.trim() &&
      formData.facultyName.trim()
    ),
    projectDetails: !!(
      formData.projectTitle.trim() &&
      formData.descriptionSource
    ),
    preview: !!(
      formData.descriptionConfirmed &&
      (formData.descriptionSource === 'ai' ? !!descriptions : !!(
        formData.manualProjectDescription.trim() &&
        formData.manualModuleTitle.trim() &&
        formData.manualModuleDescription.trim() &&
        formData.manualStudentContribution.trim()
      ))
    ),
    images: activeImageCount === 3,
    generate: validation.isValid,
  }), [formData, descriptions, activeImageCount, validation.isValid]);

  const handleChange = useCallback((field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
    setError(null);
  }, []);

  const handleBlur = useCallback((field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const handleImagesChange = useCallback((
    newOriginals: (File | null)[],
    newCropped: (File | null)[],
    newAdjustments: (ImageAdjustmentState | null)[]
  ) => {
    setOriginalImages(newOriginals);
    setImages(newCropped);
    setAdjustments(newAdjustments);
    setTouched((prev) => ({ ...prev, images: true }));
    setError(null);
  }, []);

  // Synchronize manual fields to descriptions state in real-time
  useEffect(() => {
    if (formData.descriptionSource === 'manual') {
      setDescriptions({
        projectDescription: formData.manualProjectDescription,
        moduleTitle: formData.manualModuleTitle,
        moduleDescription: formData.manualModuleDescription,
        studentContribution: formData.manualStudentContribution,
      });
    }
  }, [
    formData.descriptionSource,
    formData.manualProjectDescription,
    formData.manualModuleTitle,
    formData.manualModuleDescription,
    formData.manualStudentContribution,
  ]);

  const getContentLengthConfig = () => {
    const PRESET_MAP: Record<string, { projectWords: number; moduleWords: number; studentWords: number }> = {
      short:  { projectWords: 80,  moduleWords: 50,  studentWords: 40  },
      medium: { projectWords: 140, moduleWords: 90,  studentWords: 70  },
      long:   { projectWords: 220, moduleWords: 140, studentWords: 100 },
    };
    if (formData.contentLength === 'custom') {
      return {
        contentLength: 'custom' as const,
        projectWords: formData.customProjectWords,
        moduleWords: formData.customModuleWords,
        studentWords: formData.customStudentWords,
      };
    }
    const preset = PRESET_MAP[formData.contentLength] || PRESET_MAP.medium;
    return {
      contentLength: formData.contentLength,
      ...preset,
    };
  };

  const handleFetchAiDescriptions = async () => {
    if (!formData.projectTitle.trim()) {
      setTouched((prev) => ({ ...prev, projectTitle: true }));
      return;
    }

    setIsAiLoading(true);
    setError(null);
    setDescriptions(null);

    try {
      const modulesArray = formData.moduleNames
        ? formData.moduleNames.split('\n').map((m) => m.trim()).filter((m) => m.length > 0)
        : [];
      
      const lengthConfig = getContentLengthConfig();
      const aiData = await generateDescription(formData.projectTitle, modulesArray, formData.moduleNumber, {
        ...lengthConfig,
        promptStyle,
        creativity
      } as any);
      
      const formattedAi = {
        projectDescription: aiData.projectDescription,
        moduleTitle: aiData.moduleTitle || aiData.moduleName || 'Core Module',
        moduleDescription: aiData.moduleDescription,
        studentContribution: aiData.studentContribution,
      };

      setDescriptions(formattedAi);
      
      setFormData((prev) => ({
        ...prev,
        manualProjectDescription: formattedAi.projectDescription,
        manualModuleTitle: formattedAi.moduleTitle,
        manualModuleDescription: formattedAi.moduleDescription,
        manualStudentContribution: formattedAi.studentContribution,
      }));
    } catch (err: any) {
      console.error('Gemini retrieval error:', err);
      setError(
        err.response?.data?.error ||
        err.message ||
        'Failed to generate descriptions. Please check your network and Gemini API key.'
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleFinalGenerate = async (formatOverride?: 'pdf' | 'docx') => {
    const imgCount = images.filter(Boolean).length;
    const vResult = validateForm(formData, imgCount);
    if (!vResult.isValid) {
      const firstError = Object.values(vResult.errors)[0];
      alert(`Please complete the report before generating: ${firstError}`);
      return;
    }

    if (!descriptions) return;

    // Generate unique job tracking ID
    const jobId = `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    
    // Close the confirmation modal instantly so the user sees the progress spinner
    setIsModalOpen(false);
    
    setIsGenerating(true);
    setError(null);
    setCurrentProgressText('Preparing Report...');
    setCurrentProgressPct(10);
    const format = formatOverride || (formData.outputFormat as 'pdf' | 'docx') || 'pdf';

    const getFormData = () => {
      const fd = new globalThis.FormData();
      fd.append('jobId', jobId);
      fd.append('studentName', formData.studentName);
      fd.append('registerNumber', formData.registerNumber);
      fd.append('courseCode', formData.courseCode);
      fd.append('slot', formData.slot);
      fd.append('courseName', formData.courseName);
      fd.append('facultyName', formData.facultyName);
      fd.append('projectTitle', formData.projectTitle);
      fd.append('moduleNumber', formData.moduleNumber || 'Module-1');
      fd.append('textEmphasis', formData.textEmphasis || 'normal');
      fd.append('studentNameStyle', formData.studentNameStyle || 'normal');
      fd.append('registerNumberStyle', formData.registerNumberStyle || 'normal');
      fd.append('courseCodeStyle', formData.courseCodeStyle || 'normal');
      fd.append('slotStyle', formData.slotStyle || 'normal');
      fd.append('courseNameStyle', formData.courseNameStyle || 'normal');
      fd.append('facultyNameStyle', formData.facultyNameStyle || 'normal');

      fd.append('projectDescription', descriptions.projectDescription);
      fd.append('moduleTitle', descriptions.moduleTitle);
      fd.append('moduleDescription', descriptions.moduleDescription);
      fd.append('studentContribution', descriptions.studentContribution);

      images.filter((img): img is File => img !== null).forEach((img) => {
        fd.append('images', img);
      });
      return fd;
    };

    // Setting up the background progress polling
    let isPolling = true;
    const poll = async () => {
      while (isPolling) {
        try {
          const status = await getJobProgress(jobId);
          if (status) {
            setCurrentProgressText(status.step);
            setCurrentProgressPct(status.progress);
          }
        } catch (pollErr) {
          // Silent catch for transient polling connection errors
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    };

    poll();

    try {
      // Always use the backend server for reliable document generation
      const fd = getFormData();
      const blob = await generateDocument(fd, format);

      // Stop the polling loop
      isPolling = false;
      setCurrentProgressText('Complete');
      setCurrentProgressPct(100);
      await new Promise((r) => setTimeout(r, 300));

      // Step 13 Verification: Validate the returned file contents
      if (!blob || blob.size === 0) {
        throw new Error('Verification Failed: Server returned an empty file (0 bytes).');
      }

      // Check for backend error payload hidden inside blob (like JSON error response)
      if (blob.type === 'application/json') {
        const text = await blob.text();
        try {
          const json = JSON.parse(text);
          throw new Error(json.error || 'Server error during generation.');
        } catch {
          throw new Error('Server returned an invalid JSON response instead of binary file.');
        }
      }

      if (format === 'pdf') {
        setPdfBlob(blob);
        await appendReportToHistory('pdf', blob);
      } else {
        setDocxBlob(blob);
        await appendReportToHistory('docx', blob);
      }

      setIsGenerationSuccess(true);

      const filename = format === 'pdf'
        ? 'SIMATS_Capstone_Report.pdf'
        : 'SIMATS_Capstone_Report.docx';
      downloadBlob(blob, filename);
    } catch (err: any) {
      isPolling = false;
      console.error(`[${new Date().toISOString()}] Document compilation error:`, err.stack || err);
      
      let errMsg = 'Failed to compile report.';
      if (err.response?.data instanceof Blob && err.response.data.type === 'application/json') {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          errMsg = json.error || errMsg;
        } catch {
          errMsg = err.message || errMsg;
        }
      } else {
        errMsg = err.response?.data?.error || err.message || errMsg;
      }

      setError(errMsg);
      alert(`Generation Failed: ${errMsg}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setFormData({
      studentName: profile?.studentName || '',
      registerNumber: profile?.registerNumber || '',
      courseCode: '',
      slot: '',
      courseName: '',
      facultyName: '',
      projectTitle: '',
      moduleNumber: 'Module-1',
      moduleNames: '',
      outputFormat: '',
      descriptionSource: '',
      descriptionConfirmed: false,
      manualProjectDescription: '',
      manualModuleTitle: '',
      manualModuleDescription: '',
      manualStudentContribution: '',
      contentLength: 'medium',
      customProjectWords: 140,
      customModuleWords: 90,
      customStudentWords: 70,
      textEmphasis: 'normal',
      studentNameStyle: 'normal',
      registerNumberStyle: 'normal',
      courseCodeStyle: 'normal',
      slotStyle: 'normal',
      courseNameStyle: 'normal',
      facultyNameStyle: 'normal',
    });
    setOriginalImages([null, null, null]);
    setImages([null, null, null]);
    setAdjustments([null, null, null]);
    setDescriptions(null);
    setTouched({});
    setError(null);
    setCurrentStep(0);
    setIsGenerationSuccess(false);
    setPdfBlob(null);
    setDocxBlob(null);
  };

  const handleResetSuccessState = () => {
    setIsGenerationSuccess(false);
    setPdfBlob(null);
    setDocxBlob(null);
  };

  return (
    <div className="min-h-screen w-full flex mesh-bg text-[#1E293B] dark:text-slate-50 transition-colors duration-300 relative overflow-hidden">
      
      {/* 3-Panel workspace grid layout (Sidebar 240px, Preview 440px) */}
      <div className={`grid w-full h-screen overflow-hidden transition-all duration-300 ${previewCollapsed ? 'grid-cols-[240px_1fr_0px]' : 'grid-cols-[240px_1fr_440px]'}`}>
        
        {/* Panel 1: Sidebar left navigation (Locked 240px) */}
        <Sidebar
          currentStep={currentStep}
          completedFields={completedFields}
          onStepClick={(stepIdx) => {
            setCurrentStep(stepIdx);
          }}
          onReset={handleReset}
          theme={theme}
          onThemeToggle={toggleTheme}
          historyList={historyList}
          onHistoryUpdate={handleHistoryUpdate}
          onLoadReportData={handleLoadReportData}
          onOpenProfileSettings={() => setIsProfileModalOpen(true)}
          onLogout={onLogout}
        />

        {/* Panel 2: Center Main Working area (Locked max 850px form width) */}
        <div className="flex-1 flex flex-col h-screen overflow-y-auto thin-scrollbar pb-28 md:pb-8 relative bg-transparent">
          {!isBackendConnected && (
            <div className="bg-rose-500 text-white text-[11px] font-black py-2.5 px-4 flex items-center justify-center gap-2 select-none flex-shrink-0 border-b border-rose-600/30">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping flex-shrink-0" />
              <span>⚠️ Backend service is not reachable. Please ensure the backend server is running on port 3001.</span>
            </div>
          )}

          {/* Header row to match Linear/Notion dashboard */}
          <div className="h-14 border-b border-slate-200/50 dark:border-slate-800/40 px-6 flex items-center justify-between bg-white/60 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-20">
            <div className="flex items-center gap-2 text-xs font-black text-slate-450 dark:text-slate-400 tracking-wider">
              <span>REPORT_GENERATOR</span>
              <span>/</span>
              <span className="text-[#5B5FEF] font-extrabold uppercase">
                {STEPS[currentStep].label}
              </span>
            </div>
            
            {/* Direct preview toggle for small screens / tablets */}
            <button
              type="button"
              onClick={() => setPreviewCollapsed(!previewCollapsed)}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/60 text-slate-500 text-[10px] font-bold border border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              {previewCollapsed ? "Show Preview" : "Hide Preview"}
            </button>
          </div>

          <main className="max-w-[850px] w-full px-6 sm:px-8 py-8 flex-1 flex flex-col justify-start mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {currentStep === 0 && (
                  <StudentInfoStep
                    formData={formData}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    validation={validation}
                    touched={touched}
                    onNext={() => setCurrentStep(1)}
                    profile={profile}
                  />
                )}

                {currentStep === 1 && (
                  <ProjectDetailsStep
                    formData={formData}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    validation={validation}
                    touched={touched}
                    onNext={() => setCurrentStep(2)}
                    onBack={() => setCurrentStep(0)}
                  />
                )}

                {currentStep === 2 && (
                  <AIGenerationStep
                    formData={formData}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    descriptions={descriptions}
                    isAiLoading={isAiLoading}
                    onGenerate={handleFetchAiDescriptions}
                    validation={validation}
                    touched={touched}
                    onNext={() => setCurrentStep(3)}
                    onBack={() => setCurrentStep(1)}
                    promptStyle={promptStyle}
                    onPromptStyleChange={setPromptStyle}
                    creativity={creativity}
                    onCreativityChange={setCreativity}
                  />
                )}

                {currentStep === 3 && (
                  <ImagesStep
                    originalImages={originalImages}
                    croppedImages={images}
                    adjustments={adjustments}
                    onImagesChange={handleImagesChange}
                    error={touched.images ? validation.errors.images : undefined}
                    onNext={() => setCurrentStep(4)}
                    onBack={() => setCurrentStep(2)}
                  />
                )}

                {currentStep === 4 && (
                  <ExportStep
                    formData={formData}
                    onChange={handleChange}
                    isValid={validation.isValid}
                    isGenerating={isGenerating}
                    isGenerationSuccess={isGenerationSuccess}
                    pdfBlob={pdfBlob}
                    docxBlob={docxBlob}
                    onGenerateClick={() => handleFinalGenerate()}
                    onResetSuccess={handleResetSuccessState}
                    onBack={() => setCurrentStep(3)}
                    downloadBlob={downloadBlob}
                    touched={touched}
                    validation={validation}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Panel 3: Right preview workspace (Locked 440px width) */}
        <PreviewPanel
          formData={formData}
          images={images as File[]}
          descriptions={descriptions}
          zoomScale={zoomScale}
          onZoomChange={setZoomScale}
          isCollapsed={previewCollapsed}
          onToggleCollapse={() => setPreviewCollapsed(!previewCollapsed)}
          onDownloadPdf={() => handleFinalGenerate('pdf')}
          onDownloadDocx={() => handleFinalGenerate('docx')}
          isFullscreen={isPreviewFullscreen}
          onToggleFullscreen={() => setIsPreviewFullscreen(!isPreviewFullscreen)}
        />
      </div>

      {/* Mobile controls */}
      <MobileBottomBar
        onPreview={() => setIsMobilePreviewOpen(true)}
        onGenerate={() => setIsModalOpen(true)}
        isValid={validation.isValid}
        isGenerating={isGenerating}
      />

      {/* Mobile sheet full page preview */}
      <MobilePreviewSheet
        isOpen={isMobilePreviewOpen}
        onClose={() => setIsMobilePreviewOpen(false)}
        formData={formData}
        images={images as File[]}
        descriptions={descriptions}
        isValid={validation.isValid}
        onGenerate={() => {
          setIsMobilePreviewOpen(false);
          setIsModalOpen(true);
        }}
      />

      {/* Spinner generation modal */}
      <AnimatePresence>
        {isGenerating && createPortal(
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-6 max-w-xs w-full text-center shadow-xl mx-4"
            >
              <div className="relative w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                <div className="absolute inset-0 border-2 border-slate-200/40 dark:border-slate-800/55 rounded-full" />
                <div className="absolute inset-0 border-2 border-t-[#5B5FEF] dark:border-t-indigo-400 rounded-full animate-spin" />
              </div>
              
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 mb-1 tracking-tight">
                {currentProgressText}
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                Generating document formats...
              </p>
              
              <div className="w-full bg-slate-100 dark:bg-slate-800/60 h-1.5 rounded-full overflow-hidden mt-4 mb-2">
                <motion.div 
                  className="bg-[#5B5FEF] h-full rounded-full"
                  animate={{ width: `${currentProgressPct}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-[10px] text-[#5B5FEF] font-black tracking-tight">
                {currentProgressPct}% Completed
              </p>
            </motion.div>
          </motion.div>,
          document.body
        )}
      </AnimatePresence>

      {/* Confirmation report generator modal */}
      <ConfirmationModal
        isOpen={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onConfirm={() => handleFinalGenerate()}
      />

      {/* Generation error banners */}
      <AnimatePresence>
        {error && createPortal(
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4"
          >
            <div className="p-3.5 border border-red-500/25 bg-white dark:bg-[#121824] shadow-lg rounded-xl flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0 border border-red-500/15">
                <AlertCircle className="w-4.5 h-4.5 text-red-500" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-black text-slate-900 dark:text-white tracking-tight">Generation Failure</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium leading-relaxed">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors w-6 h-6 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>
          </motion.div>,
          document.body
        )}
      </AnimatePresence>
      {/* Profile Settings Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentProfile={profile}
        onSave={(updated) => {
          onUpdateProfile(updated);
          setFormData((prev) => ({
            ...prev,
            studentName: updated.studentName,
            registerNumber: updated.registerNumber,
          }));
        }}
      />
    </div>
  );
};

export default FormWizard;
