import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  FileText, 
  Sparkles, 
  Image as ImageIcon, 
  Download, 
  RotateCcw, 
  Moon, 
  Sun, 
  Settings,
  LogOut
} from 'lucide-react';
import ReportHistory, { type HistoryEntry } from './ReportHistory';

interface SidebarProps {
  currentStep: number;
  completedFields: {
    studentDetails: boolean;
    projectDetails: boolean;
    images: boolean;
    preview: boolean;
    generate: boolean;
  };
  onStepClick: (stepIndex: number) => void;
  onReset: () => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  historyList: HistoryEntry[];
  onHistoryUpdate: (newList: HistoryEntry[]) => void;
  onLoadReportData?: (title: string, moduleNumber: string, source: 'ai' | 'manual') => void;
  onOpenProfileSettings?: () => void;
  onLogout?: () => void;
}

const STEPS = [
  { label: 'Profile', icon: User, index: 0, key: 'studentDetails' },
  { label: 'Settings', icon: FileText, index: 1, key: 'projectDetails' },
  { label: 'AI Content', icon: Sparkles, index: 2, key: 'preview' },
  { label: 'Photos', icon: ImageIcon, index: 3, key: 'images' },
  { label: 'Export', icon: Download, index: 4, key: 'generate' }
];

const Sidebar: React.FC<SidebarProps> = ({
  currentStep,
  completedFields,
  onStepClick,
  onReset,
  theme,
  onThemeToggle,
  historyList,
  onHistoryUpdate,
  onLoadReportData,
  onOpenProfileSettings,
  onLogout,
}) => {
  // Compute percentage complete
  const percentage = useMemo(() => {
    const total = 5;
    let score = 0;
    if (completedFields.studentDetails) score++;
    if (completedFields.projectDetails) score++;
    if (completedFields.preview) score++;
    if (completedFields.images) score++;
    if (completedFields.generate) score++;
    return Math.round((score / total) * 100);
  }, [completedFields]);

  return (
    <aside className="w-[240px] min-w-[240px] max-w-[240px] h-screen flex flex-col bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 sticky top-0 left-0 z-30 select-none">
      
      {/* Brand Header */}
      <div className="h-14 border-b border-[#E5E7EB] dark:border-slate-850 px-5 flex items-center gap-2 flex-shrink-0">
        <div className="w-6 h-6 rounded-md flex items-center justify-center bg-white dark:bg-slate-850 p-0.5 border border-[#E5E7EB] dark:border-slate-700/60 shadow-sm">
          <img src="/logos/simats-logo.png" alt="S" className="w-full h-full object-contain" />
        </div>
        <div className="flex flex-col">
          <span className="text-[11px] font-black tracking-wider bg-gradient-to-r from-[#5B5FEF] to-[#8B5CF6] bg-clip-text text-transparent uppercase leading-none">
            SIMATS
          </span>
          <span className="text-[8px] font-bold text-[#6B7280] dark:text-slate-400 mt-0.5 tracking-widest leading-none">
            ENGINEERING
          </span>
        </div>
      </div>

      {/* Progress detail matching screenshot */}
      <div className="p-4 border-b border-[#E5E7EB] dark:border-slate-850 space-y-2 bg-transparent flex-shrink-0">
        <div className="flex justify-between items-center text-[10px] font-black text-[#6B7280] dark:text-slate-400">
          <span className="flex items-center gap-1.5 uppercase tracking-wider">
            PROGRESS
          </span>
          <span className="text-[#5B5FEF] font-black">{percentage}%</span>
        </div>
        <div className="h-[3px] w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-gradient-to-r from-[#5B5FEF] to-[#EC4899] rounded-full"
            initial={{ width: '0%' }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Main scrolling steps & history wrapper */}
      <div className="flex-1 py-4 px-3 space-y-5 overflow-y-auto thin-scrollbar flex flex-col min-h-0">
        
        {/* Steps List */}
        <div className="space-y-[10px] flex-shrink-0">
          {STEPS.map((step) => {
            const isSelected = currentStep === step.index;
            const StepIcon = step.icon;
            
            let isCompleted = false;
            if (step.key === 'studentDetails') isCompleted = completedFields.studentDetails;
            else if (step.key === 'projectDetails') isCompleted = completedFields.projectDetails;
            else if (step.key === 'preview') isCompleted = completedFields.preview;
            else if (step.key === 'images') isCompleted = completedFields.images;
            else if (step.key === 'generate') isCompleted = completedFields.generate;

            return (
              <button
                key={step.index}
                type="button"
                onClick={() => onStepClick(step.index)}
                className={`w-full h-[52px] px-4 rounded-xl flex items-center justify-between transition-all duration-200 relative group cursor-pointer border-none ${
                  isSelected 
                    ? 'bg-gradient-to-r from-[#5B5FEF] to-[#EC4899] text-white font-bold shadow-md shadow-indigo-500/10' 
                    : 'text-[#6B7280] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  <StepIcon className={`w-5 h-5 flex-shrink-0 ${
                    isSelected ? 'text-white' : 'text-[#6B7280]'
                  }`} />
                  <span className="text-[15px] tracking-tight truncate leading-none">
                    {step.label}
                  </span>
                </div>

                {/* Checklist circle outline */}
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                  isSelected 
                    ? 'border-white/50 bg-white/10' 
                    : isCompleted 
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500' 
                    : 'border-slate-200 dark:border-slate-800'
                }`}>
                  {isCompleted && (
                    <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Premium Report History dashboard list container */}
        <div className="flex-1 flex flex-col border-t border-slate-100 dark:border-slate-800/80 pt-4 min-h-0">
          <ReportHistory 
            historyList={historyList} 
            onHistoryUpdate={onHistoryUpdate} 
            onLoadReportData={onLoadReportData} 
          />
        </div>

      </div>

      {/* Footer controls */}
      <div className="p-3.5 border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC]/50 dark:bg-slate-900/10 flex flex-col gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onReset}
          className="w-full h-9 flex items-center justify-center gap-1.5 py-1 px-3 rounded-lg text-[#6B7280] hover:bg-red-500/10 hover:text-red-500 border border-[#E5E7EB] dark:border-slate-800 transition-colors text-[11px] font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Form
        </button>

        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={onOpenProfileSettings}
            className="flex-1 h-9 flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[#6B7280] hover:bg-slate-100 dark:hover:bg-slate-800 border border-[#E5E7EB] dark:border-slate-800 transition-colors text-[10px] font-bold cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 flex-shrink-0" />
            Profile
          </button>
          
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 h-9 flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[#6B7280] hover:bg-red-500/10 hover:text-red-500 border border-[#E5E7EB] dark:border-slate-800 transition-colors text-[10px] font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
            Logout
          </button>
          
          <button
            type="button"
            onClick={onThemeToggle}
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100/50 dark:bg-slate-800/40 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 border border-[#E5E7EB] dark:border-slate-800 text-[#6B7280] transition-all hover:scale-105 active:scale-95 duration-200 cursor-pointer flex-shrink-0"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
export {};
