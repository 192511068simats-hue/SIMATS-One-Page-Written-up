import React from 'react';
import ImageUploader from '../ImageUploader';
import StepNavigator from '../StepNavigator';
import { type ImageAdjustmentState } from '../PhotoAdjuster';

interface ImagesStepProps {
  originalImages: (File | null)[];
  croppedImages: (File | null)[];
  adjustments: (ImageAdjustmentState | null)[];
  onImagesChange: (
    original: (File | null)[],
    cropped: (File | null)[],
    adjustments: (ImageAdjustmentState | null)[]
  ) => void;
  error?: string;
  onNext: () => void;
  onBack: () => void;
}

const ImagesStep: React.FC<ImagesStepProps> = ({
  originalImages,
  croppedImages,
  adjustments,
  onImagesChange,
  error,
  onNext,
  onBack,
}) => {
  const activeImageCount = croppedImages.filter(Boolean).length;
  const isComplete = activeImageCount === 3;

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="space-y-2">
        <h1 className="text-[30px] font-black text-[#111827] dark:text-white tracking-tight">
          Module Images
        </h1>
        <p className="text-[15px] text-[#6B7280] dark:text-slate-400 font-medium">
          Upload and crop exactly three module photographs to be structured side-by-side.
        </p>
      </div>

      {/* Image Uploader */}
      <div className="saas-card">
        <ImageUploader
          originalImages={originalImages}
          croppedImages={croppedImages}
          adjustments={adjustments}
          onChange={onImagesChange}
          error={error}
        />
      </div>

      {/* Navigation */}
      <StepNavigator
        onBack={onBack}
        onNext={onNext}
        nextDisabled={!isComplete}
      />
    </div>
  );
};

export default ImagesStep;
