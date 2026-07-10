import React from 'react';
import { User, AlertCircle } from 'lucide-react';
import StepNavigator from '../StepNavigator';
import { type FormData } from '../../utils/validation';

interface StudentInfoStepProps {
  formData: FormData;
  onChange: (field: keyof FormData, value: any) => void;
  onBlur: (field: string) => void;
  validation: any;
  touched: Record<string, boolean>;
  onNext: () => void;
  profile: {
    studentName: string;
    registerNumber: string;
  };
}

const StudentInfoStep: React.FC<StudentInfoStepProps> = ({
  formData,
  onChange,
  onBlur,
  validation,
  touched,
  onNext,
  profile,
}) => {
  const isAutoFilled = 
    formData.studentName.trim() === profile?.studentName?.trim() &&
    formData.registerNumber.trim() === profile?.registerNumber?.trim() &&
    formData.studentName.trim() !== '' &&
    formData.registerNumber.trim() !== '';
  const showError = (field: keyof FormData) => {
    return touched[field] && validation.errors[field];
  };

  const renderField = (
    id: keyof FormData,
    label: string,
    styleId: keyof FormData,
    placeholder: string
  ) => (
    <div className="space-y-1.5">
      <div className="flex justify-between items-baseline">
        <label htmlFor={id} className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
          {label} <span className="text-red-500 font-bold">*</span>
        </label>
        
        {/* Style selection dropdown right aligned with label */}
        <select
          id={styleId}
          value={formData[styleId] as string || 'normal'}
          onChange={(e) => onChange(styleId, e.target.value)}
          className="text-[11px] font-bold text-slate-400 bg-transparent border-none outline-none cursor-pointer"
        >
          <option value="normal">Normal Style ▾</option>
          <option value="bold">Bold Style ▾</option>
          <option value="italic">Italic Style ▾</option>
          <option value="bold_italic">B+I Style ▾</option>
        </select>
      </div>

      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={formData[id] as string || ''}
        onChange={(e) => onChange(id, e.target.value)}
        onBlur={() => onBlur(id as string)}
        className={`saas-input-field ${showError(id) ? 'border-red-400 focus:ring-red-400/20' : ''}`}
      />
      
      {showError(id) && (
        <p className="text-[12px] font-medium text-red-500 flex items-center gap-1.5 mt-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {validation.errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-1.5">
        <h1 className="text-[30px] font-black text-[#1E293B] dark:text-white tracking-tight leading-none">
          Academic Profile
        </h1>
        <p className="text-[14px] text-[#64748B] dark:text-slate-400 font-semibold">
          Define report authorship credentials and layout configuration styles.
        </p>
      </div>

      {/* Card 1: Authorship Credentials */}
      <div className="saas-card">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#5B5FEF]" />
            <h2 className="text-[18px] font-bold text-slate-850 dark:text-white tracking-tight">
              Authorship Credentials
            </h2>
          </div>
          {isAutoFilled && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#5B5FEF]/10 text-[#5B5FEF] dark:bg-[#5B5FEF]/25 dark:text-indigo-300 border border-[#5B5FEF]/15 shadow-sm transition-all duration-300">
              ✨ Auto-filled from Profile
            </span>
          )}
        </div>

        <div className="saas-form-grid">
          {renderField('studentName', 'Student Name', 'studentNameStyle', 'e.g. Leo Leenas')}
          {renderField('registerNumber', 'Register Number', 'registerNumberStyle', 'e.g. 19120101')}
          {renderField('courseCode', 'Course Code', 'courseCodeStyle', 'e.g. BEEE101')}
          {renderField('slot', 'Slot', 'slotStyle', 'e.g. A1+TA1')}
          {renderField('courseName', 'Course Name', 'courseNameStyle', 'e.g. Embedded Control Systems')}
          {renderField('facultyName', 'Faculty Supervisor', 'facultyNameStyle', 'e.g. Dr. K. Raman')}
        </div>
      </div>

      {/* Card 2: Typography emphasis */}
      <div className="saas-card">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-[15px] font-bold text-slate-800 dark:text-white">
              Global Typography Emphasis
            </h3>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400 font-semibold">
              Configure default font weight emphasis across the report canvas description fields.
            </p>
          </div>
          
          <select
            id="textEmphasis"
            value={formData.textEmphasis || 'normal'}
            onChange={(e) => onChange('textEmphasis', e.target.value)}
            className="saas-input-field w-40 text-[14px]"
            style={{ paddingLeft: '16px' }}
          >
            <option value="normal">Normal</option>
            <option value="bold">Bold</option>
            <option value="italic">Italic</option>
            <option value="bold_italic">B+I</option>
          </select>
        </div>
      </div>

      {/* Navigation */}
      <StepNavigator
        onNext={onNext}
        showBack={false}
      />
    </div>
  );
};

export default StudentInfoStep;
export {};
