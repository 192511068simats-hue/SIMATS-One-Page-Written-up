import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { type ContentLengthOption } from '../utils/validation';

interface ContentLengthSelectorProps {
  contentLength: ContentLengthOption;
  customProjectWords: number;
  customModuleWords: number;
  customStudentWords: number;
  onChange: (field: string, value: any) => void;
}

interface LengthPreset {
  key: ContentLengthOption;
  label: string;
  description: string;
  projectRange: string;
  moduleRange: string;
  studentRange: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  shadowColor: string;
}

const PRESETS: LengthPreset[] = [
  {
    key: 'short',
    label: 'Short',
    description: 'Concise content suitable for quick reports.',
    projectRange: '70–100',
    moduleRange: '40–60',
    studentRange: '30–50',
    color: 'text-amber-500 dark:text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500',
    shadowColor: 'shadow-amber-500/10',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M12 17.25h8.25" />
      </svg>
    ),
  },
  {
    key: 'medium',
    label: 'Medium',
    description: 'Balanced content for most college reports.',
    projectRange: '120–160',
    moduleRange: '80–100',
    studentRange: '60–80',
    color: 'text-indigo-500 dark:text-indigo-400',
    bgColor: 'bg-indigo-500/10',
    borderColor: 'border-indigo-500',
    shadowColor: 'shadow-indigo-500/10',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
      </svg>
    ),
  },
  {
    key: 'long',
    label: 'Long',
    description: 'Detailed content with more explanation.',
    projectRange: '180–250',
    moduleRange: '120–160',
    studentRange: '90–120',
    color: 'text-purple-500 dark:text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500',
    shadowColor: 'shadow-purple-500/10',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21.75h10.5" />
      </svg>
    ),
  },
  {
    key: 'custom',
    label: 'Custom',
    description: 'Specify exact word counts per section.',
    projectRange: '50–300',
    moduleRange: '30–200',
    studentRange: '20–150',
    color: 'text-rose-500 dark:text-rose-400',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500',
    shadowColor: 'shadow-rose-500/10',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
      </svg>
    ),
  },
];

const CUSTOM_FIELDS = [
  { id: 'customProjectWords', label: 'Project Description', min: 50, max: 300, icon: '📄' },
  { id: 'customModuleWords', label: 'Module Description', min: 30, max: 200, icon: '🧩' },
  { id: 'customStudentWords', label: 'Student Contribution', min: 20, max: 150, icon: '🎓' },
] as const;

const ContentLengthSelector: React.FC<ContentLengthSelectorProps> = ({
  contentLength,
  customProjectWords,
  customModuleWords,
  customStudentWords,
  onChange,
}) => {
  const customValues: Record<string, number> = {
    customProjectWords,
    customModuleWords,
    customStudentWords,
  };

  const handleNumberChange = (field: string, value: string, min: number, max: number) => {
    const num = parseInt(value, 10);
    if (isNaN(num)) return;
    onChange(field, Math.max(min, Math.min(max, num)));
  };

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="space-y-0.5">
        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
          <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
          AI Content Length
        </h3>
        <p className="text-[10px] text-slate-450 dark:text-slate-400 font-medium">
          Choose how detailed you want the AI-generated content.
        </p>
      </div>

      {/* Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {PRESETS.map((preset) => {
          const isSelected = contentLength === preset.key;
          return (
            <motion.div
              key={preset.key}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onChange('contentLength', preset.key)}
              className={`glass-panel p-3.5 cursor-pointer transition-all duration-300 relative select-none bg-white/40 dark:bg-slate-900/35 hover:bg-white/55 dark:hover:bg-slate-900/50 ${
                isSelected
                  ? `${preset.borderColor} dark:${preset.borderColor} ${preset.bgColor} shadow-md ${preset.shadowColor}`
                  : 'border-slate-250/50 dark:border-slate-850'
              }`}
            >
              {/* Card Icon + Label */}
              <div className="flex items-center gap-2.5 mb-2">
                <div className={`w-8 h-8 rounded-lg ${preset.bgColor} flex items-center justify-center flex-shrink-0 border ${
                  isSelected ? `${preset.borderColor}/30` : 'border-transparent'
                }`}>
                  <span className={preset.color}>{preset.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-[11px] font-black tracking-tight ${
                    isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'
                  }`}>
                    {preset.label}
                    {preset.key === 'medium' && (
                      <span className="ml-1.5 text-[8px] bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 font-bold px-1 py-[1px] rounded align-middle">
                        DEFAULT
                      </span>
                    )}
                  </h4>
                </div>
              </div>

              {/* Description */}
              <p className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed mb-2.5">
                {preset.description}
              </p>

              {/* Word Ranges */}
              <div className="space-y-1">
                {[
                  { label: 'Project', range: preset.projectRange },
                  { label: 'Module', range: preset.moduleRange },
                  { label: 'Student', range: preset.studentRange },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-[8px]">
                    <span className="text-slate-400 dark:text-slate-500 font-bold">{item.label}</span>
                    <span className={`font-black ${isSelected ? preset.color : 'text-slate-400 dark:text-slate-500'}`}>
                      {item.range} words
                    </span>
                  </div>
                ))}
              </div>

              {/* Selection check badge */}
              {isSelected && (
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center shadow ${
                    preset.key === 'short' ? 'bg-amber-500' :
                    preset.key === 'medium' ? 'bg-indigo-500' :
                    preset.key === 'long' ? 'bg-purple-500' :
                    'bg-rose-500'
                  } text-white`}
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Custom Settings Panel */}
      <AnimatePresence>
        {contentLength === 'custom' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="glass-panel p-4 space-y-3.5 border-rose-500/30 dark:border-rose-500/20 bg-rose-500/[0.03]">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-lg bg-rose-500/10 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                  </svg>
                </div>
                <h4 className="text-[11px] font-black text-slate-800 dark:text-slate-100">Custom Word Counts</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CUSTOM_FIELDS.map((field) => {
                  const value = customValues[field.id];
                  const isOutOfRange = value < field.min || value > field.max;
                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label
                        htmlFor={field.id}
                        className="text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
                      >
                        <span>{field.icon}</span>
                        {field.label}
                      </label>
                      <div className="relative">
                        <input
                          id={field.id}
                          type="number"
                          min={field.min}
                          max={field.max}
                          value={value}
                          onChange={(e) => handleNumberChange(field.id, e.target.value, field.min, field.max)}
                          className={`w-full px-3 py-2.5 text-xs font-bold rounded-xl border transition-all duration-200 bg-white/70 dark:bg-slate-900/50 focus:outline-none focus:ring-2 ${
                            isOutOfRange
                              ? 'border-red-400 focus:ring-red-400/30 text-red-600'
                              : 'border-slate-200/60 dark:border-slate-700/50 focus:ring-indigo-500/30 focus:border-indigo-500/50 text-slate-800 dark:text-slate-100'
                          }`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400 dark:text-slate-500 pointer-events-none">
                          words
                        </span>
                      </div>
                      <p className="text-[8px] font-bold text-slate-400 dark:text-slate-500 px-0.5">
                        Range: {field.min}–{field.max} words
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContentLengthSelector;
