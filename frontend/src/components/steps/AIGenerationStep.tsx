import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Terminal, 
  Settings2, 
  Edit3, 
  Play,
  Copy,
  ArrowRight
} from 'lucide-react';
import StepNavigator from '../StepNavigator';
import { type FormData } from '../../utils/validation';

interface AIGenerationStepProps {
  formData: FormData;
  onChange: (field: string, value: any) => void;
  onBlur: (field: string) => void;
  descriptions: any;
  isAiLoading: boolean;
  onGenerate: () => Promise<void>;
  validation: any;
  touched: Record<string, boolean>;
  onNext: () => void;
  onBack: () => void;
  promptStyle: 'academic' | 'technical' | 'professional' | 'simple';
  onPromptStyleChange: (style: 'academic' | 'technical' | 'professional' | 'simple') => void;
  creativity: 'low' | 'medium' | 'high';
  onCreativityChange: (val: 'low' | 'medium' | 'high') => void;
}

const AIGenerationStep: React.FC<AIGenerationStepProps> = ({
  formData,
  onChange,
  onBlur,
  descriptions,
  isAiLoading,
  onGenerate,
  validation,
  touched,
  onNext,
  onBack,
  promptStyle,
  onPromptStyleChange,
  creativity,
  onCreativityChange,
}) => {
  const isAiMode = formData.descriptionSource === 'ai';

  const getWordCount = (text: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter((w) => w.length > 0).length;
  };

  const getRange = (section: 'project' | 'module' | 'student') => {
    const option = formData.contentLength || 'medium';
    const ranges: Record<string, Record<string, { min: number; max: number }>> = {
      short: {
        project: { min: 70, max: 100 },
        module: { min: 40, max: 60 },
        student: { min: 30, max: 50 }
      },
      medium: {
        project: { min: 120, max: 160 },
        module: { min: 80, max: 100 },
        student: { min: 60, max: 80 }
      },
      long: {
        project: { min: 180, max: 250 },
        module: { min: 120, max: 160 },
        student: { min: 90, max: 120 }
      },
      custom: {
        project: { min: Math.max(50, formData.customProjectWords - 15), max: Math.min(300, formData.customProjectWords + 15) },
        module: { min: Math.max(30, formData.customModuleWords - 10), max: Math.min(200, formData.customModuleWords + 10) },
        student: { min: Math.max(20, formData.customStudentWords - 10), max: Math.min(150, formData.customStudentWords + 10) }
      }
    };
    return ranges[option]?.[section] || ranges.medium[section];
  };

  const getWordCountColor = (count: number, section: 'project' | 'module' | 'student') => {
    const range = getRange(section);
    if (count >= range.min && count <= range.max) {
      return 'text-emerald-500 dark:text-emerald-450';
    }
    if (count > 0 && (count >= range.min - 15 && count <= range.max + 15)) {
      return 'text-amber-500 dark:text-amber-450';
    }
    return 'text-slate-400 dark:text-slate-500';
  };

  // Auto-growing textarea handler
  const adjustHeight = (el: HTMLTextAreaElement | null) => {
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(220, el.scrollHeight)}px`;
    }
  };

  // Generate terminal prompt preview string
  const computedPrompt = `--model gemini-2.5-flash --project "${formData.projectTitle || 'untitled'}" --section "${formData.moduleNumber}" --length ${formData.contentLength} --tone ${promptStyle} --creativity ${creativity}`;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <h1 className="text-[30px] font-black text-[#111827] dark:text-white tracking-tight">
          AI Content Generation
        </h1>
        <p className="text-[15px] text-[#6B7280] dark:text-slate-400 font-medium">
          Generate structured engineering descriptions or author them manually.
        </p>
      </div>

      {/* Card 1: Generation Mode */}
      <div className="saas-card">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-800">
          <Edit3 className="w-5 h-5 text-[#6366F1]" />
          <h2 className="text-[20px] font-bold text-[#111827] dark:text-white tracking-tight">
            Card 1: Generation Mode
          </h2>
        </div>
        
        <div className="segmented-control p-[2px] bg-slate-100/70 dark:bg-slate-900/60 rounded-xl flex h-12 items-center border border-[#E5E7EB] dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onChange('descriptionSource', 'ai');
              onChange('descriptionConfirmed', false);
            }}
            className={`segmented-btn flex-1 h-full py-1.5 text-[13px] rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              isAiMode
                ? 'bg-white dark:bg-slate-800 text-[#6366F1] dark:text-indigo-400 font-extrabold shadow-sm'
                : 'text-[#6B7280]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Gemini AI Generator
          </button>
          <button
            type="button"
            onClick={() => {
              onChange('descriptionSource', 'manual');
              onChange('descriptionConfirmed', false);
            }}
            className={`segmented-btn flex-1 h-full py-1.5 text-[13px] rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              !isAiMode
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-450 font-extrabold shadow-sm'
                : 'text-[#6B7280]'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            Manual Entry Mode
          </button>
        </div>
      </div>

      {/* AI settings container */}
      {isAiMode && (
        <div className="space-y-6">
          {/* Card 2: Generation Settings */}
          <div className="saas-card">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-800">
              <Settings2 className="w-5 h-5 text-[#6366F1]" />
              <h2 className="text-[20px] font-bold text-[#111827] dark:text-white tracking-tight">
                Card 2: Generation Settings
              </h2>
            </div>

            <div className="space-y-4">
              {/* Length Pills */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                  Content Length
                </label>
                <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-[#E5E7EB] dark:border-slate-800">
                  {(['short', 'medium', 'long', 'custom'] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => onChange('contentLength', len)}
                      className={`flex-1 py-2 text-[13px] font-bold rounded-md transition-all cursor-pointer uppercase ${
                        formData.contentLength === len
                          ? 'bg-white dark:bg-slate-800 text-[#6366F1] dark:text-indigo-400 shadow-sm'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Pills */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                  Writing Style
                </label>
                <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-[#E5E7EB] dark:border-slate-800">
                  {(['academic', 'technical', 'professional', 'simple'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => onPromptStyleChange(style)}
                      className={`flex-1 py-2 text-[13px] font-bold rounded-md transition-all cursor-pointer capitalize ${
                        promptStyle === style
                          ? 'bg-white dark:bg-slate-800 text-[#6366F1] dark:text-indigo-400 shadow-sm'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Creativity Pills */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                  Creativity
                </label>
                <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-[#E5E7EB] dark:border-slate-800">
                  {(['low', 'medium', 'high'] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onCreativityChange(val)}
                      className={`flex-1 py-2 text-[13px] font-bold rounded-md transition-all cursor-pointer capitalize ${
                        creativity === val
                          ? 'bg-white dark:bg-slate-800 text-[#6366F1] dark:text-indigo-400 shadow-sm'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Target Counts */}
              {formData.contentLength === 'custom' && (
                <div className="saas-form-grid p-4 rounded-xl bg-[#F8FAFC]/50 dark:bg-slate-900/50 border border-[#E5E7EB] dark:border-slate-850">
                  {[
                    { id: 'customProjectWords', label: 'Project description words', min: 50, max: 300 },
                    { id: 'customModuleWords', label: 'Module description words', min: 30, max: 200 },
                    { id: 'customStudentWords', label: 'Student contribution words', min: 20, max: 150 }
                  ].map((field) => (
                    <div key={field.id} className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-[#111827] dark:text-slate-200">{field.label}</span>
                      <input
                        type="number"
                        min={field.min}
                        max={field.max}
                        value={formData[field.id as keyof FormData] as number}
                        onChange={(e) => onChange(field.id, Math.max(field.min, Math.min(field.max, parseInt(e.target.value) || field.min)))}
                        className="saas-input"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Optional Modules Prompts Text Box */}
              <div className="space-y-2 pt-2">
                <label htmlFor="moduleNames" className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                  Specific Module Focus
                </label>
                <input
                  id="moduleNames"
                  type="text"
                  placeholder="e.g. ESP32 microcontroller, NodeMCU web sockets, Firebase API"
                  value={formData.moduleNames}
                  onChange={(e) => onChange('moduleNames', e.target.value)}
                  className="saas-input-field"
                  style={{ paddingLeft: '16px' }}
                />
              </div>
            </div>
          </div>

          {/* Card 3: Prompt Preview */}
          <div className="saas-card">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-800">
              <Terminal className="w-5 h-5 text-[#6366F1]" />
              <h2 className="text-[20px] font-bold text-[#111827] dark:text-white tracking-tight">
                Card 3: Prompt Preview
              </h2>
            </div>

            <div className="space-y-4">
              {/* Dynamic prompt container */}
              <div className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] break-all relative group flex items-start justify-between gap-4">
                <span className="select-all">{computedPrompt}</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(computedPrompt)}
                  className="text-slate-400 hover:text-white transition-colors"
                  title="Copy Prompt"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onGenerate}
                disabled={isAiLoading || !formData.projectTitle.trim()}
                className="w-full btn-saas-primary group h-[52px]"
              >
                {isAiLoading ? (
                  <>
                    <svg className="w-4.5 h-4.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Generating from Gemini...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Generate AI Descriptions
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>

              {/* Stats readout */}
              {descriptions && (
                <div className="flex justify-between text-[12px] font-medium text-[#6B7280] dark:text-slate-400 border-t border-[#E5E7EB] dark:border-slate-800 pt-3">
                  <span>Model: gemini-2.5-flash</span>
                  <span>Word count: {getWordCount(descriptions.projectDescription) + getWordCount(descriptions.moduleDescription) + getWordCount(descriptions.studentContribution)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Card 4: Editable Descriptions Form */}
      <AnimatePresence>
        {(!isAiMode || (isAiMode && descriptions)) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="saas-card"
          >
            <div className="flex items-center gap-2 pb-4 border-b border-[#E5E7EB] dark:border-slate-800">
              <Edit3 className="w-5 h-5 text-[#6366F1]" />
              <h2 className="text-[20px] font-bold text-[#111827] dark:text-white tracking-tight">
                Review & Edit Content
              </h2>
            </div>

            <div className="space-y-4">
              {/* Project Description */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="manualProjectDescription" className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                    Project Description <span className="text-red-500 font-bold">*</span>
                  </label>
                  <span className={`text-[12px] font-medium ${getWordCountColor(getWordCount(formData.manualProjectDescription), 'project')}`}>
                    {getWordCount(formData.manualProjectDescription)} words (Rec: {getRange('project').min}-{getRange('project').max})
                  </span>
                </div>
                <textarea
                  id="manualProjectDescription"
                  ref={adjustHeight}
                  placeholder="The capstone project description..."
                  value={formData.manualProjectDescription}
                  onChange={(e) => {
                    onChange('manualProjectDescription', e.target.value);
                    adjustHeight(e.target);
                  }}
                  onBlur={() => onBlur('manualProjectDescription')}
                  className="saas-textarea-field thin-scrollbar"
                />
                {touched.manualProjectDescription && validation.errors.manualProjectDescription && (
                  <p className="text-[12px] font-medium text-red-500 mt-1">{validation.errors.manualProjectDescription}</p>
                )}
              </div>

              {/* Module Title */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="manualModuleTitle" className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                    {formData.moduleNumber} Title <span className="text-red-500 font-bold">*</span>
                  </label>
                  <span className="text-[12px] text-[#6B7280]">{getWordCount(formData.manualModuleTitle)}/10 words</span>
                </div>
                <input
                  id="manualModuleTitle"
                  type="text"
                  placeholder="e.g. System Control Node"
                  value={formData.manualModuleTitle}
                  onChange={(e) => onChange('manualModuleTitle', e.target.value)}
                  onBlur={() => onBlur('manualModuleTitle')}
                  className="saas-input-field"
                  style={{ paddingLeft: '16px' }}
                />
                {touched.manualModuleTitle && validation.errors.manualModuleTitle && (
                  <p className="text-[12px] font-medium text-red-500 mt-1">{validation.errors.manualModuleTitle}</p>
                )}
              </div>

              {/* Module Description */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="manualModuleDescription" className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                    Module Description <span className="text-red-500 font-bold">*</span>
                  </label>
                  <span className={`text-[12px] font-medium ${getWordCountColor(getWordCount(formData.manualModuleDescription), 'module')}`}>
                    {getWordCount(formData.manualModuleDescription)} words (Rec: {getRange('module').min}-{getRange('module').max})
                  </span>
                </div>
                <textarea
                  id="manualModuleDescription"
                  ref={adjustHeight}
                  placeholder="The module engineering features..."
                  value={formData.manualModuleDescription}
                  onChange={(e) => {
                    onChange('manualModuleDescription', e.target.value);
                    adjustHeight(e.target);
                  }}
                  onBlur={() => onBlur('manualModuleDescription')}
                  className="saas-textarea-field thin-scrollbar"
                />
                {touched.manualModuleDescription && validation.errors.manualModuleDescription && (
                  <p className="text-[12px] font-medium text-red-500 mt-1">{validation.errors.manualModuleDescription}</p>
                )}
              </div>

              {/* Student Contribution */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="manualStudentContribution" className="text-[13px] font-semibold text-[#111827] dark:text-slate-200">
                    Student Contribution <span className="text-red-500 font-bold">*</span>
                  </label>
                  <span className={`text-[12px] font-medium ${getWordCountColor(getWordCount(formData.manualStudentContribution), 'student')}`}>
                    {getWordCount(formData.manualStudentContribution)} words (Rec: {getRange('student').min}-{getRange('student').max})
                  </span>
                </div>
                <textarea
                  id="manualStudentContribution"
                  ref={adjustHeight}
                  placeholder="Your personal workspace workload contributions..."
                  value={formData.manualStudentContribution}
                  onChange={(e) => {
                    onChange('manualStudentContribution', e.target.value);
                    adjustHeight(e.target);
                  }}
                  onBlur={() => onBlur('manualStudentContribution')}
                  className="saas-textarea-field thin-scrollbar"
                />
                {touched.manualStudentContribution && validation.errors.manualStudentContribution && (
                  <p className="text-[12px] font-medium text-red-500 mt-1">{validation.errors.manualStudentContribution}</p>
                )}
              </div>

              {/* Confirmation Box */}
              <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC]/50 dark:bg-slate-900/10 flex items-center justify-between gap-3 mt-2 select-none">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="descriptionConfirmed"
                    checked={formData.descriptionConfirmed}
                    onChange={(e) => onChange('descriptionConfirmed', e.target.checked)}
                    className="w-4.5 h-4.5 rounded text-[#6366F1] border-[#E5E7EB] dark:border-slate-800 accent-[#6366F1] cursor-pointer"
                  />
                  <label htmlFor="descriptionConfirmed" className="text-[13px] font-semibold text-[#111827] dark:text-slate-350 cursor-pointer">
                    I confirm these description segments are correct
                  </label>
                </div>
                {touched.descriptionConfirmed && validation.errors.descriptionConfirmed && (
                  <p className="text-[12px] font-bold text-red-500">{validation.errors.descriptionConfirmed}</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <StepNavigator
        onBack={onBack}
        onNext={onNext}
        nextDisabled={isAiMode ? !descriptions || !formData.descriptionConfirmed : !formData.descriptionConfirmed}
      />
    </div>
  );
};

export default AIGenerationStep;
