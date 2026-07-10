import React from 'react';
import { motion } from 'framer-motion';

interface ReportPreviewProps {
  formData: {
    studentName: string;
    registerNumber: string;
    courseCode: string;
    slot: string;
    courseName: string;
    facultyName: string;
    projectTitle: string;
    moduleNumber: string;
    textEmphasis?: string;
    studentNameStyle?: string;
    registerNumberStyle?: string;
    courseCodeStyle?: string;
    slotStyle?: string;
    courseNameStyle?: string;
    facultyNameStyle?: string;
  };
  images: File[];
  descriptions: {
    projectDescription: string;
    moduleTitle: string;
    moduleDescription: string;
    studentContribution: string;
  };
  onEdit?: () => void;
  onConfirm?: () => void;
  zoomScale?: number;
}

// Times New Roman width lookup at 1000 units font size
export const TIMES_ROMAN_WIDTHS: Record<string, number> = {
  ' ': 250, '!': 333, '"': 408, '#': 500, '$': 500, '%': 833, '&': 778, "'": 333,
  '(': 333, ')': 333, '*': 500, '+': 564, ',': 250, '-': 333, '.': 250, '/': 278,
  '0': 500, '1': 500, '2': 500, '3': 500, '4': 500, '5': 500, '6': 500, '7': 500,
  '8': 500, '9': 500, ':': 278, ';': 278, '<': 564, '=': 564, '>': 564, '?': 444,
  '@': 921, 'A': 722, 'B': 667, 'C': 667, 'D': 722, 'E': 611, 'F': 556, 'G': 722,
  'H': 722, 'I': 333, 'J': 389, 'K': 722, 'L': 611, 'M': 889, 'N': 722, 'O': 722,
  'P': 556, 'Q': 722, 'R': 667, 'S': 556, 'T': 611, 'U': 722, 'V': 722, 'W': 944,
  'X': 722, 'Y': 722, 'Z': 611, '[': 333, '\\': 278, ']': 333, '^': 469, '_': 500,
  '`': 333, 'a': 500, 'b': 500, 'c': 444, 'd': 500, 'e': 444, 'f': 333, 'g': 500,
  'h': 500, 'i': 278, 'j': 278, 'k': 500, 'l': 278, 'm': 778, 'n': 500, 'o': 500,
  'p': 500, 'q': 500, 'r': 333, 's': 389, 't': 278, 'u': 500, 'v': 500, 'w': 722,
  'x': 500, 'y': 500, 'z': 444, '{': 400, '|': 278, '}': 400, '~': 564
};

export function getTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const w = TIMES_ROMAN_WIDTHS[char] ?? 500;
    width += w;
  }
  return (width / 1000) * fontSize;
}

export function wrapText(text: string, fontSize: number, maxWidth: number): string[] {
  if (!text) return [];
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = getTextWidth(testLine, fontSize);

    if (testWidth > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

export interface FitParams {
  fontSize: number;
  lineSpacing: number;
  titleSpacing: number;
  gapHeight: number;
  projectDescLines: string[];
  moduleIntroLines: string[];
  moduleDetailLines: string[];
  studentContribLines: string[];
  totalHeight: number;
}

export function solveLayout(
  projectDescription: string,
  moduleIntro: string,
  moduleDetails: string,
  studentContribution: string,
  maxWidth: number,
  maxHeight: number
): FitParams {
  let bestParams: FitParams | null = null;

  for (let fSize = 12.0; fSize >= 9.0; fSize -= 0.05) {
    const ratioStart = 1.45;
    const ratioEnd = 1.15;
    const ratioStep = 0.05;

    const gapStart = 12;
    const gapEnd = 4;
    const gapStep = 1;

    for (let ratio = ratioStart; ratio >= ratioEnd; ratio -= ratioStep) {
      for (let gap = gapStart; gap >= gapEnd; gap -= gapStep) {
        const lineSpacing = fSize * ratio;
        const titleSpacing = fSize * ratio + 2;

        const pLines = wrapText(projectDescription, fSize, maxWidth);
        const mIntroLines = wrapText(moduleIntro, fSize, maxWidth);
        const mDetailLines = wrapText(moduleDetails, fSize, maxWidth);
        const sLines = wrapText(studentContribution, fSize, maxWidth);

        const totalHeight =
          8 + // Top Padding
          (titleSpacing + pLines.length * lineSpacing + gap) +
          (titleSpacing + mIntroLines.length * lineSpacing + gap) +
          (titleSpacing + mDetailLines.length * lineSpacing + gap) +
          (titleSpacing + sLines.length * lineSpacing) +
          8; // Bottom Padding

        const params: FitParams = {
          fontSize: fSize,
          lineSpacing,
          titleSpacing,
          gapHeight: gap,
          projectDescLines: pLines,
          moduleIntroLines: mIntroLines,
          moduleDetailLines: mDetailLines,
          studentContribLines: sLines,
          totalHeight
        };

        if (totalHeight <= maxHeight) {
          return params;
        }
        bestParams = params;
      }
    }
  }

  return bestParams!;
}

// Split logic separating first sentence from remainder
function splitModuleDescription(desc: string): { firstSentence: string; remainingText: string } {
  if (!desc) return { firstSentence: '', remainingText: '' };
  const match = desc.match(/^.*?[.!?](\s|$)/);
  if (match) {
    const firstSentence = match[0].trim();
    const remainingText = desc.substring(match[0].length).trim();
    return { firstSentence, remainingText: remainingText || firstSentence };
  }
  return { firstSentence: desc, remainingText: desc };
}

// Resolve priority: field-level overrides global styling (falling back to global when field is set to 'normal')
const getFieldEmphasis = (fieldStyle?: string, globalStyle?: string) => {
  if (fieldStyle && fieldStyle !== 'normal') {
    return fieldStyle;
  }
  return globalStyle || 'normal';
};

// Dynamic style emphasis resolver for Times New Roman
const getEmphasisStyle = (isBoldByDefault: boolean, emphasis?: string) => {
  const isBold = isBoldByDefault || emphasis === 'bold' || emphasis === 'bold_italic';
  const isItalic = emphasis === 'italic' || emphasis === 'bold_italic';
  return {
    fontWeight: isBold ? 'bold' : 'normal',
    fontStyle: isItalic ? 'italic' : 'normal',
  };
};

const ReportPreview: React.FC<ReportPreviewProps> = ({
  formData,
  images,
  descriptions,
  onEdit,
  onConfirm,
  zoomScale = 1,
}) => {
  const { firstSentence, remainingText } = splitModuleDescription(descriptions.moduleDescription);
  const moduleTitleString = descriptions.moduleTitle || 'Core Module';

  // Define fallbacks for descriptions
  const projDescText = descriptions.projectDescription || 'Provide project details. Gemini AI or manual input will populate this section with descriptive system workflows.';
  const modIntroText = firstSentence || 'The first introductory sentence of the module operability will be extracted and displayed here.';
  const modDetailText = remainingText || 'The remaining functional descriptions of the module, core processes, sensor operations, and calibrations will render in this block.';
  const studContribText = descriptions.studentContribution || 'Details outlining specific student contributions, wiring layouts, firmware compilation, testing setups will be detailed here.';

  // Solve layout
  const fit = solveLayout(
    projDescText,
    modIntroText,
    modDetailText,
    studContribText,
    487.28,
    387
  );

  const [dynamicScale, setDynamicScale] = React.useState(zoomScale);

  React.useEffect(() => {
    const handleResize = () => {
      const screenWidth = window.innerWidth;
      if (screenWidth < 640) {
        // Leave 32px padding (16px on each side)
        const availableWidth = screenWidth - 32;
        const fitScale = Math.min(zoomScale, availableWidth / 595);
        setDynamicScale(fitScale);
      } else {
        setDynamicScale(zoomScale);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [zoomScale]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-black flex items-start justify-center overflow-visible"
    >
      {/* Layout footprint wrapper that takes up the exact visual size of the scaled container */}
      <div
        className="flex items-start justify-center relative flex-shrink-0"
        style={{
          width: `${595 * dynamicScale}px`,
          height: `${842 * dynamicScale}px`,
          overflow: 'visible',
        }}
      >
        {/* Visual A4 Page Container - Styled in Times New Roman matching master template */}
        <div
          id="capstone-report-preview-page"
          className="bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] relative overflow-hidden select-none flex-shrink-0 flex flex-col justify-between"
          style={{
            fontFamily: "'Times New Roman', Times, serif",
            width: '595px',
            height: '842px',
            padding: '36px 42px 30px 42px',
            transform: `scale(${dynamicScale})`,
            transformOrigin: 'top left',
            boxSizing: 'border-box',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
        <div className="bg-white flex flex-col justify-start" style={{ gap: '12px' }}>
          {/* Header Section */}
          <div className="flex items-center justify-between" style={{ height: '58px' }}>
            {/* Left Logo */}
            <div className="w-14 h-14 flex items-center justify-center flex-shrink-0">
              <img
                src="/logos/saveetha-logo.png"
                alt="Saveetha Logo"
                className="w-12 h-12 object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>

            {/* Title Text */}
            <div className="text-center flex-1 px-4 text-black">
              <h1 className="text-[13px] font-bold tracking-wide text-black uppercase leading-none">
                SIMATS ENGINEERING
              </h1>
              <p className="text-[9.5px] font-medium text-black mt-1">
                Saveetha Institute of Medical and Technical Sciences
              </p>
              <p className="text-[9.5px] font-medium text-black mt-0.5">Chennai - 602105</p>
            </div>

            {/* Right Logo */}
            <div className="w-14 h-14 flex items-center justify-center flex-shrink-0">
              <img
                src="/logos/simats-logo.png"
                alt="SIMATS Logo"
                className="w-12 h-12 object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
          </div>

          {/* Separator Line */}
          <hr className="border-t border-black m-0" />

          {/* Details Section */}
          <div className="grid grid-cols-12 text-[10px] text-black leading-[16px]" style={{ height: '64px' }}>
            <div className="col-span-8">
              <p>
                <span className="font-bold">Student Name: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.studentNameStyle, formData.textEmphasis))}>{formData.studentName || '____________________'}</span>
              </p>
              <p>
                <span className="font-bold">Course Code: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.courseCodeStyle, formData.textEmphasis))}>{formData.courseCode || '___________'}</span>
              </p>
            </div>
            <div className="col-span-4">
              <p>
                <span className="font-bold">Reg. No.: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.registerNumberStyle, formData.textEmphasis))}>{formData.registerNumber || '___________'}</span>
              </p>
              <p>
                <span className="font-bold">Slot: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.slotStyle, formData.textEmphasis))}>{formData.slot || '____'}</span>
              </p>
            </div>
            <div className="col-span-12">
              <p>
                <span className="font-bold">Course Name: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.courseNameStyle, formData.textEmphasis))}>{formData.courseName || '________________________________________'}</span>
              </p>
              <p>
                <span className="font-bold">Course Faculty: </span>
                <span style={getEmphasisStyle(false, getFieldEmphasis(formData.facultyNameStyle, formData.textEmphasis))}>{formData.facultyName || '____________________'}</span>
              </p>
            </div>
          </div>

          {/* Unified Continuous Table Container */}
          <div className="border border-black rounded-none bg-white text-black" style={{ marginTop: '10px' }}>
            {/* Project Title Row */}
            <div className="px-3 border-b border-black text-[10px] flex items-center" style={{ height: '24px', boxSizing: 'border-box' }}>
              <p>
                <span className="font-bold">Project Title: </span>
                <span className="uppercase" style={getEmphasisStyle(true, formData.textEmphasis)}>
                  {formData.projectTitle ? formData.projectTitle.toUpperCase() : 'CAPSTONE PROJECT TITLE'}
                </span>
              </p>
            </div>

            {/* Module Photographs Row */}
            <div className="px-3 border-b border-black flex flex-col justify-center" style={{ height: '162px', boxSizing: 'border-box', gap: '8px' }}>
              <p className="text-[8.5px] leading-none m-0">
                <span className="font-bold">Module Photographs: </span>
                <span>
                  (3 photographs - Module Photo, Individual student contribution module work in the project and
                  presentation image)
                </span>
              </p>
              <div className="grid grid-cols-3 gap-3 px-1">
                {[0, 1, 2].map((idx) => {
                  const imgFile = images[idx];
                  return (
                    <div
                      key={idx}
                      className="border border-slate-200 p-0.5 bg-slate-50 flex items-center justify-center overflow-hidden"
                      style={{ height: '120px' }}
                    >
                      {imgFile ? (
                        <img
                          src={URL.createObjectURL(imgFile)}
                          alt={`Contribution ${idx + 1}`}
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <span className="text-[8px] text-slate-400 font-mono italic">
                          Slot {idx + 1} empty
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Descriptions Row */}
            <div
              className="text-black flex flex-col text-left justify-start"
              style={{
                fontSize: `${fit.fontSize}px`,
                lineHeight: `${fit.lineSpacing}px`,
                gap: `${fit.gapHeight}px`,
                paddingLeft: '12px',
                paddingRight: '12px',
                paddingTop: '8px',
                paddingBottom: '8px',
                boxSizing: 'border-box',
              }}
            >
              <div>
                <p
                  className="font-bold"
                  style={{
                    fontSize: `${fit.fontSize}px`,
                    lineHeight: `${fit.titleSpacing}px`,
                    height: `${fit.titleSpacing}px`,
                    margin: 0,
                    ...getEmphasisStyle(true, formData.textEmphasis),
                  }}
                >
                  Project Description:
                </p>
                {fit.projectDescLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="w-full whitespace-nowrap overflow-visible"
                    style={{
                      height: `${fit.lineSpacing}px`,
                      lineHeight: `${fit.lineSpacing}px`,
                      margin: 0,
                      ...getEmphasisStyle(false, formData.textEmphasis),
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div>
                <p
                  className="font-bold"
                  style={{
                    fontSize: `${fit.fontSize}px`,
                    lineHeight: `${fit.titleSpacing}px`,
                    height: `${fit.titleSpacing}px`,
                    margin: 0,
                    ...getEmphasisStyle(true, formData.textEmphasis),
                  }}
                >
                  {formData.moduleNumber || 'Module-1'}: {moduleTitleString.toUpperCase()}
                </p>
                {fit.moduleIntroLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="w-full whitespace-nowrap overflow-visible"
                    style={{
                      height: `${fit.lineSpacing}px`,
                      lineHeight: `${fit.lineSpacing}px`,
                      margin: 0,
                      ...getEmphasisStyle(false, formData.textEmphasis),
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div>
                <p
                  className="font-bold"
                  style={{
                    fontSize: `${fit.fontSize}px`,
                    lineHeight: `${fit.titleSpacing}px`,
                    height: `${fit.titleSpacing}px`,
                    margin: 0,
                    ...getEmphasisStyle(true, formData.textEmphasis),
                  }}
                >
                  Module Description:
                </p>
                {fit.moduleDetailLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="w-full whitespace-nowrap overflow-visible"
                    style={{
                      height: `${fit.lineSpacing}px`,
                      lineHeight: `${fit.lineSpacing}px`,
                      margin: 0,
                      ...getEmphasisStyle(false, formData.textEmphasis),
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div>
                <p
                  className="font-bold"
                  style={{
                    fontSize: `${fit.fontSize}px`,
                    lineHeight: `${fit.titleSpacing}px`,
                    height: `${fit.titleSpacing}px`,
                    margin: 0,
                    ...getEmphasisStyle(true, formData.textEmphasis),
                  }}
                >
                  Student Contribution:
                </p>
                {fit.studentContribLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="w-full whitespace-nowrap overflow-visible"
                    style={{
                      height: `${fit.lineSpacing}px`,
                      lineHeight: `${fit.lineSpacing}px`,
                      margin: 0,
                      ...getEmphasisStyle(false, formData.textEmphasis),
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Signature Block */}
        <div className="flex items-center justify-between text-[10px] font-bold text-black bg-white" style={{ height: '20px' }}>
          <div className="text-left w-36">
            <p>Student Signature</p>
          </div>
          <div className="text-right w-36">
            <p>Guide Signature</p>
          </div>
        </div>

        {/* Optional Action Buttons inside preview */}
        {onEdit && onConfirm && (
          <div
            data-html2canvas-ignore="true"
            className="absolute bottom-4 left-4 right-4 flex gap-3 z-15 bg-white/95 p-3 rounded-xl border border-[#E2E8F0]"
          >
            <button
              onClick={onEdit}
              className="px-4 py-2 border border-[#E2E8F0] rounded-lg text-xs font-semibold text-[#334155] bg-white hover:bg-[#F8FAFC]"
            >
              ✏️ Edit details
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-2 bg-[#1E40AF] rounded-lg text-xs font-semibold text-white hover:bg-[#2563EB]"
            >
              ✅ Generate
            </button>
          </div>
        )}
        </div>
      </div>
    </motion.div>
  );
};

export default ReportPreview;
