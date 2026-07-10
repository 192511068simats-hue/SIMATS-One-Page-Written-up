import React from 'react';
import { Eye, Check } from 'lucide-react';

interface MobileBottomBarProps {
  onPreview: () => void;
  onGenerate: () => void;
  isValid: boolean;
  isGenerating: boolean;
}

const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  onPreview,
  onGenerate,
  isValid,
  isGenerating,
}) => {
  return (
    <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md glass-panel p-2.5 flex items-center justify-between gap-3 shadow-2xl bg-white/80 dark:bg-slate-900/70 border-white/50 dark:border-white/5 backdrop-blur-md rounded-2xl">
      <button
        type="button"
        onClick={onPreview}
        className="flex-1 btn-glass-secondary min-h-[48px] py-3 text-xs font-extrabold border-none flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all"
      >
        <Eye className="w-4 h-4 text-slate-600 dark:text-slate-300" />
        Preview Report
      </button>
      
      <button
        type="button"
        disabled={!isValid || isGenerating}
        onClick={onGenerate}
        className={`flex-1 btn-glass-primary min-h-[48px] py-3 text-xs font-extrabold border-none flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all ${
          !isValid
            ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none border-none'
            : 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-md shadow-indigo-500/15 text-white'
        }`}
      >
        <Check className="w-4 h-4 text-white" />
        Generate
      </button>
    </div>
  );
};

export default MobileBottomBar;
