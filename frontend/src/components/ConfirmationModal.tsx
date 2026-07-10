import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfirmationModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onCancel,
  onConfirm,
}) => {
  return (
    <AnimatePresence>
      {isOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 dark:bg-black/70 backdrop-blur-md">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
            onClick={onCancel}
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 15 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="glass-panel bg-white/70 dark:bg-slate-900/60 rounded-3xl p-6 sm:p-7 w-full max-w-md relative z-10 shadow-2xl border-white/50 dark:border-white/5"
          >
            {/* Shimmer line */}
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-60" />

            {/* Icon */}
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-500/15 to-teal-500/15 dark:from-emerald-400/20 dark:to-teal-400/20 flex items-center justify-center mb-5 border border-emerald-500/20">
              <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>

            {/* Title */}
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2.5 tracking-tight">
              Confirm Report Generation
            </h3>

            {/* Message */}
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-7 leading-relaxed font-medium">
              Please review the document layout in the preview panel. The Capstone Report will compile and download instantly in your chosen format.
            </p>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="btn-glass-secondary py-3 text-xs flex-1 rounded-2xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="btn-glass-primary py-3 text-xs flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-400/30 hover:from-emerald-600 hover:to-teal-600 shadow-[0_4px_16px_rgba(16,185,129,0.25)] hover:shadow-[0_8px_24px_rgba(16,185,129,0.35)]"
              >
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Generate Report
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </AnimatePresence>
  );
};

export default ConfirmationModal;
