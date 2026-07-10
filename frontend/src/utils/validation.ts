export type ContentLengthOption = 'short' | 'medium' | 'long' | 'custom';

export interface ContentLengthConfig {
  contentLength: ContentLengthOption;
  projectWords: number;
  moduleWords: number;
  studentWords: number;
}

export interface FormData {
  studentName: string;
  registerNumber: string;
  courseCode: string;
  slot: string;
  courseName: string;
  facultyName: string;
  projectTitle: string;
  moduleNumber: string;
  moduleNames: string;
  outputFormat: 'pdf' | 'docx' | '';
  descriptionSource: 'ai' | 'manual' | '';
  descriptionConfirmed: boolean;
  manualProjectDescription: string;
  manualModuleTitle: string;
  manualModuleDescription: string;
  manualStudentContribution: string;
  contentLength: ContentLengthOption;
  customProjectWords: number;
  customModuleWords: number;
  customStudentWords: number;
  textEmphasis?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  studentNameStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  registerNumberStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  courseCodeStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  slotStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  courseNameStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  facultyNameStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

function getWordCount(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

export function validateForm(data: FormData, imageCount: number): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.studentName.trim()) {
    errors.studentName = 'Student Name is required';
  }

  if (!data.registerNumber.trim()) {
    errors.registerNumber = 'Register Number is required';
  }

  if (!data.courseCode.trim()) {
    errors.courseCode = 'Course Code is required';
  }

  if (!data.slot.trim()) {
    errors.slot = 'Slot is required';
  }

  if (!data.courseName.trim()) {
    errors.courseName = 'Course Name is required';
  }

  if (!data.facultyName.trim()) {
    errors.facultyName = 'Faculty Name is required';
  }

  if (!data.projectTitle.trim()) {
    errors.projectTitle = 'Project Title is required';
  }

  if (!data.descriptionSource) {
    errors.descriptionSource = 'Please select a description source';
  }

  // If manual source selected, validate manual description fields (Strict limits)
  if (data.descriptionSource === 'manual') {
    if (!data.manualProjectDescription.trim()) {
      errors.manualProjectDescription = 'Project Description is required';
    } else {
      const words = getWordCount(data.manualProjectDescription);
      if (words > 200) {
        errors.manualProjectDescription = `Project Description exceeds 200 words (currently ${words} words)`;
      }
    }

    if (!data.manualModuleTitle.trim()) {
      errors.manualModuleTitle = 'Module Title is required';
    } else {
      const words = getWordCount(data.manualModuleTitle);
      if (words > 200) {
        errors.manualModuleTitle = `Module-1 Title exceeds 200 words (currently ${words} words)`;
      }
    }

    if (!data.manualModuleDescription.trim()) {
      errors.manualModuleDescription = 'Module Description is required';
    } else {
      const words = getWordCount(data.manualModuleDescription);
      if (words > 200) {
        errors.manualModuleDescription = `Module Description exceeds 200 words (currently ${words} words)`;
      }
    }

    if (!data.manualStudentContribution.trim()) {
      errors.manualStudentContribution = 'Student Contribution is required';
    } else {
      const words = getWordCount(data.manualStudentContribution);
      if (words > 200) {
        errors.manualStudentContribution = `Student Contribution exceeds 200 words (currently ${words} words)`;
      }
    }
  }

  if (!data.descriptionConfirmed) {
    errors.descriptionConfirmed = 'You must check the confirmation checkbox';
  }

  if (imageCount !== 3) {
    errors.images = `Exactly 3 images are required (${imageCount} uploaded)`;
  }

  if (!data.outputFormat) {
    errors.outputFormat = 'Output format is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
