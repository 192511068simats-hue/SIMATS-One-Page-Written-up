export interface FileStoreEntry {
  id: string; // matches history entry ID
  pdfBlob?: Blob;
  docxBlob?: Blob;
  thumbnail?: string; // base64 jpeg
}

const DB_NAME = 'SimatsReportHistoryDB';
const STORE_NAME = 'report_files';
const DB_VERSION = 1;

export function initDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function saveReportFiles(id: string, pdfBlob?: Blob, docxBlob?: Blob, thumbnail?: string): Promise<void> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    // First fetch existing to avoid overwriting other format if exists
    const getReq = store.get(id);
    
    getReq.onsuccess = () => {
      const existing: FileStoreEntry = getReq.result || { id };
      
      if (pdfBlob) existing.pdfBlob = pdfBlob;
      if (docxBlob) existing.docxBlob = docxBlob;
      if (thumbnail) existing.thumbnail = thumbnail;

      const putReq = store.put(existing);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => {
      // If error, try to write fresh
      const entry: FileStoreEntry = { id, pdfBlob, docxBlob, thumbnail };
      const addReq = store.add(entry);
      addReq.onsuccess = () => resolve();
      addReq.onerror = () => reject(addReq.error);
    };
  });
}

export async function getReportFiles(id: string): Promise<FileStoreEntry | null> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteReportFiles(id: string): Promise<void> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function clearAllReportFiles(): Promise<void> {
  const db = await initDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
