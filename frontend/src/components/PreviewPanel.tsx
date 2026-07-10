import React, { useState } from 'react';
import { 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2,
  FileText,
  FileSpreadsheet,
  Printer,
  RotateCw
} from 'lucide-react';
import ReportPreview from './ReportPreview';

interface PreviewPanelProps {
  formData: any;
  images: File[];
  descriptions: any;
  zoomScale: number;
  onZoomChange: (scale: number | ((s: number) => number)) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onDownloadPdf?: () => void;
  onDownloadDocx?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const PreviewPanel: React.FC<PreviewPanelProps> = ({
  formData,
  images,
  descriptions,
  zoomScale,
  onZoomChange,
  isCollapsed,
  onToggleCollapse,
  onDownloadPdf,
  onDownloadDocx,
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const [rotation, setRotation] = useState<number>(0);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div 
      className={`hidden lg:flex flex-col bg-slate-100 dark:bg-[#090b11] border-l border-[#E5E7EB] dark:border-slate-800 sticky top-0 right-0 z-25 overflow-hidden transition-all duration-350 ${
        isFullscreen ? 'fixed inset-0 w-screen h-screen z-50 bg-[#F8FAFC] dark:bg-[#0A0D14]' : 'h-screen'
      }`}
      style={{ 
        width: isFullscreen ? '100vw' : isCollapsed ? '0px' : '440px', 
        minWidth: isFullscreen ? '100vw' : isCollapsed ? '0px' : '440px' 
      }}
    >
      {(!isCollapsed || isFullscreen) && (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Glass Header Toolbar */}
          <div className="flex-shrink-0 bg-white/70 dark:bg-[#121824]/75 backdrop-blur-md border-b border-[#E5E7EB] dark:border-slate-800 px-4 py-3 flex flex-col gap-2.5 shadow-sm sticky top-0 z-20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black text-[#5B5FEF] uppercase tracking-widest">
                  Live View
                </span>
                <span className="text-[9px] bg-indigo-500/10 text-[#5B5FEF] font-bold px-1.5 py-0.5 rounded uppercase">
                  A4 Canvas
                </span>
              </div>

              {/* Action Toolbar Panels */}
              <div className="flex items-center gap-1">
                {onToggleFullscreen && (
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-transparent hover:border-[#E5E7EB] dark:hover:border-slate-800 transition-colors cursor-pointer"
                    title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Preview"}
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                )}

                {!isFullscreen && (
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-transparent hover:border-[#E5E7EB] dark:hover:border-slate-800 transition-colors cursor-pointer"
                    title="Hide Panel"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Document Controls Row */}
            <div className="flex items-center justify-between gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-2 overflow-x-auto thin-scrollbar">
              
              {/* Zoom Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onZoomChange((s) => Math.max(0.3, s - 0.05))}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-[#E5E7EB] dark:border-slate-800 cursor-pointer"
                  title="Zoom Out -"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-bold text-[#1E293B] dark:text-slate-100 min-w-[28px] text-center tabular-nums">
                  {(zoomScale * 100).toFixed(0)}%
                </span>
                <button
                  type="button"
                  onClick={() => onZoomChange((s) => Math.min(1.5, s + 0.05))}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-[#E5E7EB] dark:border-slate-800 cursor-pointer"
                  title="Zoom In +"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Fit presets */}
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onZoomChange(0.72)}
                  className="px-2 py-0.5 text-[9px] font-bold border border-[#E5E7EB] dark:border-slate-800 rounded-md bg-white dark:bg-slate-900 text-[#64748B] hover:bg-slate-50 cursor-pointer"
                >
                  Page
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(0.78)}
                  className="px-2 py-0.5 text-[9px] font-bold border border-[#E5E7EB] dark:border-slate-800 rounded-md bg-white dark:bg-slate-900 text-[#64748B] hover:bg-slate-50 cursor-pointer"
                >
                  Width
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(1.0)}
                  className="px-2 py-0.5 text-[9px] font-bold border border-[#E5E7EB] dark:border-slate-800 rounded-md bg-white dark:bg-slate-900 text-[#64748B] hover:bg-slate-50 cursor-pointer"
                >
                  100%
                </button>
              </div>

              {/* Landscape rotate & Print controls */}
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-[#E5E7EB] dark:border-slate-800 cursor-pointer"
                  title="Rotate Document"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] flex items-center justify-center border border-[#E5E7EB] dark:border-slate-800 cursor-pointer"
                  title="Print Report"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Direct Export icons */}
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-slate-200 dark:border-slate-800">
                {onDownloadPdf && (
                  <button
                    type="button"
                    onClick={onDownloadPdf}
                    className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                    title="Export PDF"
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </button>
                )}
                {onDownloadDocx && (
                  <button
                    type="button"
                    onClick={onDownloadDocx}
                    className="w-7 h-7 rounded-lg bg-indigo-500/10 hover:bg-indigo-500 hover:text-white text-indigo-600 flex items-center justify-center transition-colors cursor-pointer"
                    title="Export Word"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Floating Document Viewport */}
          <div className="flex-1 overflow-auto p-1.5 flex justify-center items-start custom-scrollbar bg-slate-100/50 dark:bg-slate-950/20">
            <div 
              className="floating-paper rounded-none select-none bg-white transition-transform duration-300"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <ReportPreview
                formData={formData}
                images={images}
                descriptions={descriptions || { projectDescription: '', moduleTitle: '', moduleDescription: '', studentContribution: '' }}
                zoomScale={zoomScale}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PreviewPanel;
export {};
