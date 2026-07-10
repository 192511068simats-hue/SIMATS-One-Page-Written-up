import React from 'react';
import { motion } from 'framer-motion';
import { downloadBlob } from '../services/api';

interface ResultSectionProps {
  pdfBlob: Blob | null;
  docxBlob: Blob | null;
  descriptions: {
    projectDescription: string;
    moduleName: string;
    moduleDescription: string;
    studentContribution: string;
  } | null;
}

const ResultSection: React.FC<ResultSectionProps> = ({ pdfBlob, docxBlob, descriptions }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Success Banner */}
      <div className="glass-panel p-5 px-6 flex items-center gap-4 bg-emerald-500/10 border-emerald-500/30">
        {/* Animated Checkmark Indicator */}
        <motion.div 
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 bg-gradient-to-tr from-emerald-500 to-teal-500 shadow-[0_4px_12px_rgba(16,185,129,0.3)]"
        >
          <svg className="w-5.5 h-5.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
        <div>
          <p className="font-black text-[15px] text-emerald-600 dark:text-emerald-400 tracking-tight leading-snug">
            Document Generated Successfully!
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug">
            Your high-fidelity SIMATS capstone report is packaged and ready.
          </p>
        </div>
      </div>

      {/* Download Buttons */}
      <div className="flex flex-col sm:flex-row gap-3.5">
        {pdfBlob && (
          <button
            type="button"
            className="btn-glass-primary flex-1 py-3.5 px-6 text-sm flex items-center justify-center gap-2 bg-gradient-to-r from-rose-500 to-red-600 border-rose-450/20 shadow-[0_4px_16px_rgba(244,63,94,0.25)] hover:shadow-[0_8px_24px_rgba(244,63,94,0.35)] rounded-2xl"
            onClick={() => downloadBlob(pdfBlob, 'SIMATS_Capstone_Report.pdf')}
            id="download-pdf-btn"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Download PDF
          </button>
        )}
        {docxBlob && (
          <button
            type="button"
            className="btn-glass-primary flex-1 py-3.5 px-6 text-sm flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-400/20 shadow-[0_4px_16px_rgba(59,130,246,0.25)] hover:shadow-[0_8px_24px_rgba(59,130,246,0.35)] rounded-2xl"
            onClick={() => downloadBlob(docxBlob, 'SIMATS_Capstone_Report.docx')}
            id="download-docx-btn"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Download DOCX
          </button>
        )}
      </div>

      {/* AI Content Preview */}
      {descriptions && (
        <div className="glass-panel p-6 bg-white/40 dark:bg-slate-900/35 border-white/50 dark:border-white/5 shadow-md">
          <h3 className="text-sm font-black mb-5 flex items-center gap-2 text-slate-800 dark:text-slate-200 tracking-tight">
            <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Generated Document Summary
          </h3>

          <div className="space-y-4">
            {/* Section 1 */}
            <div className="bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800/40 border-l-4 border-l-indigo-500">
              <h4 className="font-extrabold text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                Project Description
              </h4>
              <p className="text-[13px] leading-relaxed text-slate-650 dark:text-slate-350 font-medium">
                {descriptions.projectDescription}
              </p>
            </div>

            {/* Section 2 */}
            <div className="bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800/40 border-l-4 border-l-cyan-500">
              <h4 className="font-extrabold text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                Core Module: {descriptions.moduleName}
              </h4>
              <p className="text-[13px] leading-relaxed text-slate-650 dark:text-slate-350 font-medium">
                {descriptions.moduleDescription}
              </p>
            </div>

            {/* Section 3 */}
            <div className="bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-200/40 dark:border-slate-800/40 border-l-4 border-l-emerald-500">
              <h4 className="font-extrabold text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Student Contribution
              </h4>
              <p className="text-[13px] leading-relaxed text-slate-650 dark:text-slate-350 font-medium">
                {descriptions.studentContribution}
              </p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ResultSection;
