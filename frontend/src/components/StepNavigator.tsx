import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface StepNavigatorProps {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  isNextLoading?: boolean;
  showBack?: boolean;
}

const StepNavigator: React.FC<StepNavigatorProps> = ({
  onBack,
  onNext,
  nextLabel = 'Continue',
  nextDisabled = false,
  isNextLoading = false,
  showBack = true,
}) => {
  return (
    <div className="flex items-center gap-3.5 pt-6 border-t border-slate-200/50 dark:border-slate-800/40 mt-8">
      {showBack && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="btn-saas-secondary h-[52px] px-6 rounded-[14px] flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all text-[14px] font-bold"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
          Back
        </button>
      )}
      
      {onNext && (
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled || isNextLoading}
          className={`flex-1 h-[52px] rounded-[14px] flex items-center justify-center gap-2 transition-all text-[15px] font-extrabold group cursor-pointer ${
            nextDisabled
              ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none border-none'
              : 'bg-gradient-to-r from-[#5B5FEF] via-[#8B5CF6] to-[#EC4899] hover:opacity-95 text-white shadow-md shadow-indigo-500/10'
          }`}
        >
          {isNextLoading ? (
            <svg className="w-4.5 h-4.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ) : (
            <>
              {nextLabel}
              {nextLabel === 'Continue' && (
                <ArrowRight className="w-4.5 h-4.5 transition-transform group-hover:translate-x-1" />
              )}
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default StepNavigator;
