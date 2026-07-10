import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Download, 
  FileText, 
  CheckCircle, 
  ArrowLeft, 
  ArrowRight,
  RefreshCw,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { type FormData } from '../../utils/validation';

interface ExportStepProps {
  formData: FormData;
  onChange: (field: keyof FormData, value: any) => void;
  isValid: boolean;
  isGenerating: boolean;
  isGenerationSuccess: boolean;
  pdfBlob: Blob | null;
  docxBlob: Blob | null;
  onGenerateClick: () => void;
  onResetSuccess: () => void;
  onBack: () => void;
  downloadBlob: (blob: Blob, filename: string) => void;
  touched: Record<string, boolean>;
  validation: any;
}

const ExportStep: React.FC<ExportStepProps> = ({
  formData,
  onChange,
  isValid,
  isGenerating,
  isGenerationSuccess,
  pdfBlob,
  docxBlob,
  onGenerateClick,
  onResetSuccess,
  onBack,
  downloadBlob,
  touched,
  validation,
}) => {
  const showError = (field: keyof FormData) => {
    return touched[field] && validation.errors[field];
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <h1 className="text-[30px] font-black text-[#111827] dark:text-white tracking-tight">
          Export settings
        </h1>
        <p className="text-[15px] text-[#6B7280] dark:text-slate-400 font-medium">
          Package and download your completed SIMATS capstone engineering report.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!isGenerationSuccess ? (
          <motion.div
            key="config"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Format cards */}
            <div className="saas-card">
              <div className="flex items-center gap-2 pb-4 border-b border-[#E5E7EB] dark:border-slate-800">
                <Download className="w-5 h-5 text-[#6366F1]" />
                <h2 className="text-[20px] font-bold text-[#111827] dark:text-white tracking-tight">
                  Output Document Format
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* PDF card */}
                <motion.div
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.99 }}
                  className={`border rounded-xl p-4 flex flex-col items-center text-center cursor-pointer transition-all duration-200 relative select-none bg-white dark:bg-[#121824] ${
                    formData.outputFormat === 'pdf'
                      ? 'border-[#6366F1] bg-[#6366F1]/[0.02] shadow-sm'
                      : 'border-[#E5E7EB] dark:border-slate-800'
                  }`}
                  onClick={() => onChange('outputFormat', 'pdf')}
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center mb-2 border border-rose-500/15">
                    <FileText className="w-5.5 h-5.5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <h3 className="text-[15px] font-bold text-[#111827] dark:text-slate-100">PDF Format</h3>
                  <p className="text-[12px] text-[#6B7280] dark:text-slate-400 mt-1">Adobe Portable Document Format</p>
                  {formData.outputFormat === 'pdf' && (
                    <motion.div 
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#6366F1] text-white flex items-center justify-center shadow"
                    >
                      <Check className="w-2.5 h-2.5 text-white" />
                    </motion.div>
                  )}
                </motion.div>

                {/* DOCX card */}
                <motion.div
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.99 }}
                  className={`border rounded-xl p-4 flex flex-col items-center text-center cursor-pointer transition-all duration-200 relative select-none bg-white dark:bg-[#121824] ${
                    formData.outputFormat === 'docx'
                      ? 'border-[#6366F1] bg-[#6366F1]/[0.02] shadow-sm'
                      : 'border-[#E5E7EB] dark:border-slate-800'
                  }`}
                  onClick={() => onChange('outputFormat', 'docx')}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-2 border border-indigo-500/15">
                    <FileSpreadsheet className="w-5.5 h-5.5 text-indigo-650 dark:text-indigo-400" />
                  </div>
                  <h3 className="text-[15px] font-bold text-[#111827] dark:text-slate-100">DOCX Format</h3>
                  <p className="text-[12px] text-[#6B7280] dark:text-slate-400 mt-1">Microsoft Word Document</p>
                  {formData.outputFormat === 'docx' && (
                    <motion.div 
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#6366F1] text-white flex items-center justify-center shadow"
                    >
                      <Check className="w-2.5 h-2.5 text-white" />
                    </motion.div>
                  )}
                </motion.div>
              </div>

              {/* Error display */}
              {showError('outputFormat') && (
                <p className="text-[12px] font-medium text-red-500 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {validation.errors.outputFormat}
                </p>
              )}
            </div>

            {/* Packaging Trigger primary button - Height 50px */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onGenerateClick}
                disabled={!isValid || isGenerating}
                className="w-full btn-saas-primary group h-[52px]"
              >
                {isGenerating ? (
                  <>
                    <svg className="w-4.5 h-4.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Generating Report...
                  </>
                ) : (
                  <>
                    <Download className="w-4.5 h-4.5 text-white" />
                    Generate & Package Report
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>

            {/* Back button */}
            <div className="flex items-center pt-2">
              <button
                type="button"
                onClick={onBack}
                className="btn-saas-secondary"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to photos
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="space-y-6"
          >
            {/* Success Card */}
            <div className="saas-card items-center text-center bg-emerald-500/[0.01] border-emerald-500/20">
              <div className="w-11 h-11 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
              </div>
              <div className="space-y-1">
                <h3 className="text-[20px] font-bold text-[#111827] dark:text-white">Generated Successfully</h3>
                <p className="text-[12px] text-[#6B7280] dark:text-slate-400">
                  Your SIMATS capstone engineering report is ready for download.
                </p>
              </div>
            </div>

            {/* Ready formats list */}
            <div className="space-y-3">
              {pdfBlob && (
                <div className="saas-card flex-row items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/15">
                      <FileText className="w-5 h-5 text-rose-600" />
                    </div>
                    <div>
                      <h4 className="text-[15px] font-bold text-[#111827] dark:text-slate-200 leading-tight">PDF Document</h4>
                      <p className="text-[12px] text-[#6B7280] dark:text-slate-550 mt-0.5 uppercase">A4 Printable File</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(pdfBlob, 'SIMATS_Capstone_Report.pdf')}
                    className="btn-saas-primary h-10 px-4 text-[13px]"
                  >
                    Download PDF
                  </button>
                </div>
              )}

              {docxBlob && (
                <div className="saas-card flex-row items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/15">
                      <FileSpreadsheet className="w-5 h-5 text-indigo-550 dark:text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-[15px] font-bold text-[#111827] dark:text-slate-200 leading-tight">DOCX Document</h4>
                      <p className="text-[12px] text-[#6B7280] dark:text-slate-550 mt-0.5 uppercase">Editable Word File</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(docxBlob, 'SIMATS_Capstone_Report.docx')}
                    className="btn-saas-primary h-10 px-4 text-[13px]"
                  >
                    Download DOCX
                  </button>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onResetSuccess}
                className="btn-saas-secondary flex-1"
              >
                <RefreshCw className="w-4 h-4" />
                Generate Again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// SVG components to avoid TS type issues
function Check(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export default ExportStep;
export type { ExportStepProps };
