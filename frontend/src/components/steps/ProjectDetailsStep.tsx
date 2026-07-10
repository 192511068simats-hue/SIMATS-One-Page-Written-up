import React from 'react';
import { FileText, Sparkles, Edit, AlertCircle } from 'lucide-react';
import StepNavigator from '../StepNavigator';
import { type FormData } from '../../utils/validation';

interface ProjectDetailsStepProps {
  formData: FormData;
  onChange: (field: keyof FormData, value: any) => void;
  onBlur: (field: string) => void;
  validation: any;
  touched: Record<string, boolean>;
  onNext: () => void;
  onBack: () => void;
}

const ProjectDetailsStep: React.FC<ProjectDetailsStepProps> = ({
  formData,
  onChange,
  onBlur,
  validation,
  touched,
  onNext,
  onBack,
}) => {
  const showError = (field: keyof FormData) => {
    return touched[field] && validation.errors[field];
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-1.5">
        <h1 className="text-[30px] font-black text-[#1E293B] dark:text-white tracking-tight leading-none">
          Project Settings
        </h1>
        <p className="text-[14px] text-[#64748B] dark:text-slate-400 font-semibold">
          Specify project title, select modules, and target text generation workflow.
        </p>
      </div>

      {/* Main card */}
      <div className="saas-card">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <FileText className="w-5 h-5 text-[#5B5FEF]" />
          <h2 className="text-[18px] font-bold text-slate-850 dark:text-white tracking-tight">
            Configuration Options
          </h2>
        </div>

        {/* Project Title */}
        <div className="space-y-2">
          <label htmlFor="projectTitle" className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
            Project Title <span className="text-red-500 font-bold">*</span>
          </label>
          <input
            id="projectTitle"
            type="text"
            placeholder="e.g. IoT Based Smart Irrigation System"
            value={formData.projectTitle}
            onChange={(e) => onChange('projectTitle', e.target.value)}
            onBlur={() => onBlur('projectTitle')}
            className={`saas-input-field ${showError('projectTitle') ? 'border-red-400 focus:ring-red-400/20' : ''}`}
          />
          {showError('projectTitle') && (
            <p className="text-[12px] font-medium text-red-500 flex items-center gap-1.5 mt-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {validation.errors.projectTitle}
            </p>
          )}
        </div>

        {/* Dual select row */}
        <div className="saas-form-grid">
          {/* Module Select */}
          <div className="space-y-2">
            <label htmlFor="moduleNumber" className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
              Assigned Module <span className="text-red-500 font-bold">*</span>
            </label>
            <div className="relative">
              <select
                id="moduleNumber"
                value={formData.moduleNumber}
                onChange={(e) => onChange('moduleNumber', e.target.value)}
                onBlur={() => onBlur('moduleNumber')}
                className="saas-input-field pr-10 appearance-none cursor-pointer"
              >
                <option value="Module-1">Module-1</option>
                <option value="Module-2">Module-2</option>
                <option value="Module-3">Module-3</option>
                <option value="Module-4">Module-4</option>
                <option value="Module-5">Module-5</option>
                <option value="Module-6">Module-6</option>
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-400">
                <svg className="fill-current h-4.5 w-4.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Source Toggle switch */}
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
              Content Workflow <span className="text-red-500 font-bold">*</span>
            </label>
            <div className="segmented-control p-[2px] bg-slate-100/70 dark:bg-slate-900/60 rounded-xl flex h-12 items-center border border-[#E5E7EB] dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onChange('descriptionSource', 'ai');
                  onChange('descriptionConfirmed', false);
                }}
                className={`segmented-btn flex-1 h-full py-1.5 text-[13px] rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  formData.descriptionSource === 'ai'
                    ? 'bg-white dark:bg-slate-800 text-indigo-650 dark:text-indigo-400 font-extrabold shadow-sm'
                    : 'text-[#64748B]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Gemini AI
              </button>
              
              <button
                type="button"
                onClick={() => {
                  onChange('descriptionSource', 'manual');
                  onChange('descriptionConfirmed', false);
                }}
                className={`segmented-btn flex-1 h-full py-1.5 text-[13px] rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  formData.descriptionSource === 'manual'
                    ? 'bg-white dark:bg-slate-800 text-emerald-655 dark:text-emerald-450 font-extrabold shadow-sm'
                    : 'text-[#64748B]'
                }`}
              >
                <Edit className="w-4 h-4" />
                Manual Input
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <StepNavigator
        onBack={onBack}
        onNext={onNext}
        nextDisabled={!formData.descriptionSource || !formData.projectTitle.trim()}
      />
    </div>
  );
};

export default ProjectDetailsStep;
export {};
