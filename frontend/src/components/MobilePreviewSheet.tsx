import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import ReportPreview from './ReportPreview';

interface MobilePreviewSheetProps {
  isOpen: boolean;
  onClose: () => void;
  formData: any;
  images: File[];
  descriptions: any;
  isValid: boolean;
  onGenerate: () => void;
}

const MobilePreviewSheet: React.FC<MobilePreviewSheetProps> = ({
  isOpen,
  onClose,
  formData,
  images,
  descriptions,
  isValid,
  onGenerate
}) => {
  return (
    <AnimatePresence>
      {isOpen && createPortal(
        <div className="fixed inset-0 z-50 flex flex-col lg:hidden bg-slate-950/45 dark:bg-black/60 backdrop-blur-md">
          {/* Backdrop click triggers close */}
          <div className="absolute inset-0" onClick={onClose} />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="absolute bottom-0 inset-x-0 h-[92vh] bg-slate-50 dark:bg-slate-900 rounded-t-3xl flex flex-col shadow-2xl border-t border-slate-200/50 dark:border-slate-800/60 overflow-hidden"
          >
            {/* Header / Grabber */}
            <div className="flex-shrink-0 bg-white dark:bg-slate-900 px-4 py-4 flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/40">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Document Preview</span>
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-tight mt-0.5">Times New Roman • Exact A4</span>
              </div>
              
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Document sheet workspace */}
            <div className="flex-1 overflow-auto p-4 flex justify-center items-start custom-scrollbar bg-slate-100/40 dark:bg-slate-950/10">
              <div className="origin-top flex justify-center">
                <ReportPreview
                  formData={formData}
                  images={images}
                  descriptions={descriptions || { projectDescription: '', moduleTitle: '', moduleDescription: '', studentContribution: '' }}
                  zoomScale={0.65}
                />
              </div>
            </div>

            {/* Bottom bar inside Mobile Sheet */}
            <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200/50 dark:border-slate-800/40 flex gap-3 pb-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 btn-glass-secondary min-h-[46px] text-xs font-extrabold border-none"
              >
                Close Preview
              </button>
              
              <button
                type="button"
                disabled={!isValid}
                onClick={onGenerate}
                className={`flex-1 btn-glass-primary min-h-[46px] text-xs font-extrabold border-none flex items-center justify-center gap-1.5 ${
                  !isValid
                    ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none border-none'
                    : 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-md shadow-indigo-500/15 text-white'
                }`}
              >
                <Check className="w-4 h-4 text-white" />
                Generate
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </AnimatePresence>
  );
};

export default MobilePreviewSheet;
