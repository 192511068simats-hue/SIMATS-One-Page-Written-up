import React, { useCallback, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, 
  Wrench, 
  Tv, 
  Crop, 
  RefreshCw, 
  Trash2, 
  AlertCircle,
  FileImage
} from 'lucide-react';
import PhotoAdjuster, { type ImageAdjustmentState } from './PhotoAdjuster';

export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 0, height: 0 });
    };
  });
}

interface ImageUploaderProps {
  originalImages: (File | null)[];
  croppedImages: (File | null)[];
  adjustments: (ImageAdjustmentState | null)[];
  onChange: (
    original: (File | null)[],
    cropped: (File | null)[],
    adjustments: (ImageAdjustmentState | null)[]
  ) => void;
  error?: string;
}

const SLOT_LABELS = [
  'Module Photograph',
  'Student Contribution Photo',
  'Presentation Photo'
];

const SLOT_ICONS = [
  <Camera className="w-5 h-5 text-indigo-500" />,
  <Wrench className="w-5 h-5 text-cyan-500" />,
  <Tv className="w-5 h-5 text-pink-500" />
];

const ImageUploader: React.FC<ImageUploaderProps> = ({
  originalImages,
  croppedImages,
  adjustments,
  onChange,
  error,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [activeEditIndex, setActiveEditIndex] = useState<number | null>(null);

  const [fileQueue, setFileQueue] = useState<{ file: File; index: number }[]>([]);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [uploadTargetIndex, setUploadTargetIndex] = useState<number | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  useEffect(() => {
    if (fileQueue.length > 0 && !pendingFile && activeEditIndex === null) {
      const next = fileQueue[0];
      setPendingFile(next.file);
      setPendingIndex(next.index);
      setFileQueue((prev) => prev.slice(1));
    }
  }, [fileQueue, pendingFile, activeEditIndex]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleNewFiles = (newFiles: File[], targetIndex: number | null) => {
    const queueItems: { file: File; index: number }[] = [];
    if (targetIndex !== null) {
      if (newFiles.length > 0) {
        queueItems.push({ file: newFiles[0], index: targetIndex });
      }
    } else {
      let fileIdx = 0;
      for (let i = 0; i < 3; i++) {
        if (!originalImages[i] && fileIdx < newFiles.length) {
          queueItems.push({ file: newFiles[fileIdx], index: i });
          fileIdx++;
        }
      }
    }
    if (queueItems.length > 0) {
      setFileQueue((prev) => [...prev, ...queueItems]);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const droppedFiles = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('image/')
      );
      handleNewFiles(droppedFiles, null);
    },
    [originalImages]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        const selectedFiles = Array.from(e.target.files).filter((f) =>
          f.type.startsWith('image/')
        );
        handleNewFiles(selectedFiles, uploadTargetIndex);
      }
    },
    [originalImages, uploadTargetIndex]
  );

  const triggerUploadForSlot = (index: number) => {
    setUploadTargetIndex(index);
    const input = document.getElementById('image-upload-input') as HTMLInputElement;
    if (input) {
      input.value = '';
      input.click();
    }
  };

  const removeImage = (index: number) => {
    const updatedOriginals = [...originalImages];
    const updatedCropped = [...croppedImages];
    const updatedAdjustments = [...adjustments];

    updatedOriginals[index] = null;
    updatedCropped[index] = null;
    updatedAdjustments[index] = null;

    onChange(updatedOriginals, updatedCropped, updatedAdjustments);
  };

  const handleAdjustApply = (croppedFile: File, adjustment: ImageAdjustmentState) => {
    const updatedOriginals = [...originalImages];
    const updatedCropped = [...croppedImages];
    const updatedAdjustments = [...adjustments];

    if (pendingIndex !== null && pendingFile !== null) {
      updatedOriginals[pendingIndex] = pendingFile;
      updatedCropped[pendingIndex] = croppedFile;
      updatedAdjustments[pendingIndex] = adjustment;
      setPendingFile(null);
      setPendingIndex(null);
    } else if (activeEditIndex !== null) {
      updatedCropped[activeEditIndex] = croppedFile;
      updatedAdjustments[activeEditIndex] = adjustment;
      setActiveEditIndex(null);
    }

    onChange(updatedOriginals, updatedCropped, updatedAdjustments);
  };

  const activeImageCount = originalImages.filter(Boolean).length;
  const isComplete = activeImageCount === 3;

  return (
    <div className="space-y-4">
      {/* Drop Zone Box (reduced height) */}
      <motion.div
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
        className={`border border-dashed rounded-xl p-4 text-center cursor-pointer group transition-all duration-200 relative overflow-hidden bg-slate-50/50 dark:bg-slate-900/10
          ${isDragOver ? 'border-indigo-500 bg-indigo-50/10 dark:bg-indigo-950/15' : 'border-slate-300 dark:border-slate-800'}
          ${isComplete ? 'border-emerald-500/40 bg-emerald-500/[0.02]' : ''}
          ${error && !isComplete ? 'border-red-500/40 bg-red-500/[0.02]' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (!isComplete) {
            const firstEmpty = originalImages.findIndex((img) => img === null);
            triggerUploadForSlot(firstEmpty !== -1 ? firstEmpty : 0);
          }
        }}
      >
        <input
          id="image-upload-input"
          type="file"
          accept="image/jpeg,image/png,image/jpg"
          className="hidden"
          onChange={handleFileInput}
        />

        <div className="flex items-center justify-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200/40 dark:border-slate-700/60 shadow-sm">
            {isComplete ? (
              <CheckCircleIcon className="w-4.5 h-4.5 text-emerald-500" />
            ) : (
              <FileImage className="w-4.5 h-4.5 text-indigo-500 dark:text-indigo-400" />
            )}
          </div>
          <div className="text-left">
            <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200 tracking-tight leading-tight">
              {isComplete ? 'All Images Loaded' : 'Drag & Drop Images or Browse'}
            </p>
            <p className="text-[9px] text-slate-450 dark:text-slate-500 font-semibold mt-0.5 leading-none">
              JPEG/PNG • {activeImageCount}/3 Uploaded
            </p>
          </div>
        </div>
      </motion.div>

      {/* Image Slots Grid - 3 Equal Squares */}
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((index) => {
          const originalFile = originalImages[index];
          const croppedFile = croppedImages[index];
          const hasImage = !!originalFile && !!croppedFile;

          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.25 }}
              className={`border rounded-xl aspect-square relative overflow-hidden group flex flex-col items-center justify-center transition-all bg-white dark:bg-[#121824] ${
                hasImage 
                  ? 'border-slate-200/60 dark:border-slate-800/40' 
                  : 'border-dashed border-slate-300 dark:border-slate-800 hover:bg-slate-50/50 hover:border-indigo-500/40 dark:hover:border-indigo-400/40'
              }`}
            >
              {hasImage ? (
                <div className="w-full h-full relative flex items-center justify-center bg-slate-900/5 dark:bg-black/15">
                  <img
                    src={URL.createObjectURL(croppedFile)}
                    alt={`Cropped Preview ${index + 1}`}
                    className="w-full h-full object-contain cursor-pointer"
                    onClick={() => setPreviewIndex(index)}
                  />
                  
                  {/* Hover Actions Overlay */}
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition-all duration-200">
                    <button
                      type="button"
                      onClick={() => setActiveEditIndex(index)}
                      className="w-7 h-7 rounded-lg bg-white/90 hover:bg-indigo-500 hover:text-white text-slate-750 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow"
                      title="Adjust Crop"
                    >
                      <Crop className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerUploadForSlot(index)}
                      className="w-7 h-7 rounded-lg bg-white/90 hover:bg-indigo-500 hover:text-white text-slate-750 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow"
                      title="Replace"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="w-7 h-7 rounded-lg bg-white/90 hover:bg-red-500 hover:text-white text-red-650 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Label tag */}
                  <div className="absolute bottom-1 inset-x-1 bg-slate-900/80 backdrop-blur-sm px-1.5 py-0.5 rounded text-[8px] font-bold text-white truncate text-center pointer-events-none uppercase tracking-wider">
                    {SLOT_LABELS[index].split(' ')[0]}
                  </div>
                </div>
              ) : (
                /* Empty Upload Slot */
                <div
                  className="w-full h-full flex flex-col items-center justify-center p-3 text-center cursor-pointer"
                  onClick={() => triggerUploadForSlot(index)}
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/60 flex items-center justify-center mb-1.5 group-hover:scale-105 group-hover:bg-indigo-500/10 transition-all">
                    {SLOT_ICONS[index]}
                  </div>
                  <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 tracking-tight leading-none">
                    {SLOT_LABELS[index].split(' ')[0]}
                  </span>
                  <span className="text-[8px] text-slate-400 dark:text-slate-500 font-bold mt-1 bg-slate-100/50 dark:bg-slate-800/10 px-1.5 py-0.5 rounded-full">
                    Upload
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <p className="text-[10px] font-bold">{error}</p>
        </div>
      )}

      {/* Sequential Image Editor Modals */}
      <AnimatePresence>
        {pendingFile !== null && pendingIndex !== null && (
          <PhotoAdjuster
            file={pendingFile}
            slotName={SLOT_LABELS[pendingIndex]}
            onApply={handleAdjustApply}
            onClose={() => {
              setPendingFile(null);
              setPendingIndex(null);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeEditIndex !== null && originalImages[activeEditIndex] && (
          <PhotoAdjuster
            file={originalImages[activeEditIndex]!}
            slotName={SLOT_LABELS[activeEditIndex]}
            initialAdjustment={adjustments[activeEditIndex] || undefined}
            onApply={handleAdjustApply}
            onClose={() => setActiveEditIndex(null)}
          />
        )}
      </AnimatePresence>

      {/* Full lightbox preview */}
      <AnimatePresence>
        {previewIndex !== null && croppedImages[previewIndex] && createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 dark:bg-black/60 backdrop-blur-md">
            <div className="absolute inset-0" onClick={() => setPreviewIndex(null)} />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.93 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="bg-white dark:bg-[#121824] rounded-2xl overflow-hidden max-w-sm w-full flex flex-col shadow-2xl relative z-10 border border-slate-200/50 dark:border-slate-800"
            >
              <div className="px-4 py-3 border-b border-slate-200/50 dark:border-slate-800/40 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/10">
                <h3 className="text-xs font-black text-slate-850 dark:text-slate-200 tracking-tight">
                  {SLOT_LABELS[previewIndex]}
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewIndex(null)}
                  className="w-6 h-6 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 flex items-center justify-center transition-colors text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 bg-slate-100/50 dark:bg-slate-950/30 flex items-center justify-center max-h-[50vh] overflow-hidden">
                <img
                  src={URL.createObjectURL(croppedImages[previewIndex]!)}
                  alt="Lightbox"
                  className="max-w-full max-h-[40vh] object-contain rounded-lg shadow-inner border border-slate-200/40"
                />
              </div>

              <div className="px-4 py-2.5 border-t border-slate-200/50 dark:border-slate-800/40 bg-white/60 dark:bg-slate-900/60 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewIndex(null)}
                  className="btn-compact btn-compact-secondary py-1 text-[11px] h-8 px-4"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>
    </div>
  );
};

function CheckCircleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default ImageUploader;
