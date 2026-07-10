import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

export interface ImageAdjustmentState {
  zoom: number;
  rotation: number;
  panX: number;
  panY: number;
  aspectRatioMode: 'fixed' | 'free';
  freeWidth: number;
  freeHeight: number;
}

export const DEFAULT_ADJUSTMENT: ImageAdjustmentState = {
  zoom: 1,
  rotation: 0,
  panX: 0,
  panY: 0,
  aspectRatioMode: 'fixed',
  freeWidth: 310,
  freeHeight: 240,
};

interface PhotoAdjusterProps {
  file: File;
  slotName: string;
  initialAdjustment?: ImageAdjustmentState;
  onApply: (croppedFile: File, adjustment: ImageAdjustmentState) => void;
  onClose: () => void;
}

const PhotoAdjuster: React.FC<PhotoAdjusterProps> = ({
  file,
  slotName,
  initialAdjustment,
  onApply,
  onClose,
}) => {
  const [adjustment, setAdjustment] = useState<ImageAdjustmentState>(
    initialAdjustment || { ...DEFAULT_ADJUSTMENT }
  );

  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const imageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  // Load file URL
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setIsImageLoaded(false);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const { zoom, rotation, panX, panY, aspectRatioMode, freeWidth, freeHeight } = adjustment;

  // Viewport dimensions
  const viewWidth = aspectRatioMode === 'fixed' ? 310 : freeWidth;
  const viewHeight = aspectRatioMode === 'fixed' ? 240 : freeHeight;

  // Calculate base scale to fit the image in the crop viewport initially
  const getBaseScale = useCallback(() => {
    if (imageSize.width === 0 || imageSize.height === 0) return 1;
    const isRotated90 = rotation % 180 !== 0;
    const w = isRotated90 ? imageSize.height : imageSize.width;
    const h = isRotated90 ? imageSize.width : imageSize.height;

    const scaleX = viewWidth / w;
    const scaleY = viewHeight / h;
    return Math.min(scaleX, scaleY);
  }, [imageSize, rotation, viewWidth, viewHeight]);

  const baseScale = getBaseScale();
  const displayWidth = imageSize.width * baseScale;
  const displayHeight = imageSize.height * baseScale;

  // Handle Image Load
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    setIsImageLoaded(true);
  };

  // Helper to update adjustment fields
  const updateAdjustment = useCallback((updates: Partial<ImageAdjustmentState>) => {
    setAdjustment((prev) => ({ ...prev, ...updates }));
  }, []);

  // Controls Implementation
  const handleZoomChange = (value: number) => {
    updateAdjustment({ zoom: Math.max(0.1, Math.min(5, value)) });
  };

  const handleRotate = (dir: 'left' | 'right') => {
    const delta = dir === 'left' ? -90 : 90;
    const newRot = (rotation + delta + 360) % 360;
    updateAdjustment({ rotation: newRot });
  };

  const handleReset = () => {
    setAdjustment({
      ...DEFAULT_ADJUSTMENT,
      aspectRatioMode,
    });
  };

  const handleAutoFit = () => {
    if (!isImageLoaded) return;
    const isRotated90 = rotation % 180 !== 0;
    const effW = isRotated90 ? displayHeight : displayWidth;
    const effH = isRotated90 ? displayWidth : displayHeight;

    const coverScaleX = viewWidth / effW;
    const coverScaleY = viewHeight / effH;
    const requiredZoom = Math.max(coverScaleX, coverScaleY);

    updateAdjustment({
      zoom: requiredZoom,
      panX: 0,
      panY: 0,
    });
  };

  const handleFitWidth = () => {
    if (!isImageLoaded) return;
    const isRotated90 = rotation % 180 !== 0;
    const effW = isRotated90 ? displayHeight : displayWidth;

    updateAdjustment({
      zoom: viewWidth / effW,
      panX: 0,
      panY: 0,
    });
  };

  const handleFitHeight = () => {
    if (!isImageLoaded) return;
    const isRotated90 = rotation % 180 !== 0;
    const effH = isRotated90 ? displayWidth : displayHeight;

    updateAdjustment({
      zoom: viewHeight / effH,
      panX: 0,
      panY: 0,
    });
  };

  // Pointer drag event for repositioning the image inside the crop viewport
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setIsDragging(true);

    const startX = e.clientX - panX;
    const startY = e.clientY - panY;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      updateAdjustment({
        panX: moveEvent.clientX - startX,
        panY: moveEvent.clientY - startY,
      });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  // Resizing crop viewport for Free Crop mode
  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startW = freeWidth;
    const startH = freeHeight;
    const startX = e.clientX;
    const startY = e.clientY;

    const handleResizeMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      updateAdjustment({
        freeWidth: Math.max(100, Math.min(360, startW + deltaX)),
        freeHeight: Math.max(80, Math.min(300, startH + deltaY)),
      });
    };

    const handleResizeUp = () => {
      document.removeEventListener('pointermove', handleResizeMove);
      document.removeEventListener('pointerup', handleResizeUp);
    };

    document.addEventListener('pointermove', handleResizeMove);
    document.addEventListener('pointerup', handleResizeUp);
  };

  // Draw the result onto canvas and update the preview canvas
  const drawToCanvas = useCallback((canvas: HTMLCanvasElement): boolean => {
    if (!imageRef.current || !isImageLoaded) return false;

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const exportW = 620;
    const exportH = 480;

    canvas.width = exportW;
    canvas.height = exportH;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, exportW, exportH);

    ctx.save();

    if (aspectRatioMode === 'fixed') {
      const exportScale = exportW / 310;
      ctx.scale(exportScale, exportScale);
      ctx.translate(310 / 2, 240 / 2);
      ctx.translate(panX, panY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      ctx.drawImage(
        imageRef.current,
        (-imageSize.width / 2) * baseScale,
        (-imageSize.height / 2) * baseScale,
        imageSize.width * baseScale,
        imageSize.height * baseScale
      );
    } else {
      const fitScale = Math.min(exportW / freeWidth, exportH / freeHeight);
      const dx = (exportW - freeWidth * fitScale) / 2;
      const dy = (exportH - freeHeight * fitScale) / 2;

      ctx.translate(dx, dy);
      ctx.scale(fitScale, fitScale);
      ctx.translate(freeWidth / 2, freeHeight / 2);
      ctx.translate(panX, panY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      ctx.drawImage(
        imageRef.current,
        (-imageSize.width / 2) * baseScale,
        (-imageSize.height / 2) * baseScale,
        imageSize.width * baseScale,
        imageSize.height * baseScale
      );
    }

    ctx.restore();
    return true;
  }, [
    isImageLoaded,
    imageSize,
    baseScale,
    zoom,
    rotation,
    panX,
    panY,
    aspectRatioMode,
    freeWidth,
    freeHeight,
  ]);

  // Update preview canvas whenever adjustments change
  useEffect(() => {
    if (previewCanvasRef.current && isImageLoaded) {
      drawToCanvas(previewCanvasRef.current);
    }
  }, [drawToCanvas, isImageLoaded]);

  // Handle Save / Apply
  const handleSave = () => {
    if (!previewCanvasRef.current) return;

    const canvas = document.createElement('canvas');
    const success = drawToCanvas(canvas);
    if (!success) return;

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const croppedFile = new File([blob], file.name, {
            type: file.type || 'image/jpeg',
            lastModified: Date.now(),
          });
          onApply(croppedFile, adjustment);
        }
      },
      file.type || 'image/jpeg',
      0.95
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 dark:bg-black/60 backdrop-blur-md">
      {/* Click backdrop to close */}
      <div className="absolute inset-0" onClick={onClose} />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 15 }}
        transition={{ type: 'spring', stiffness: 350, damping: 26 }}
        className="glass-panel w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-auto max-h-[90vh] bg-white/90 dark:bg-slate-900/90 relative z-10 border-white/50 dark:border-white/5"
      >
        {/* Workspace Column (Left) */}
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-100/50 dark:bg-slate-950/40 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-slate-200/50 dark:border-slate-800/40 relative">
          <div className="absolute top-4 left-6">
            <span className="text-[10px] font-extrabold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded-md">
              Image Workspace
            </span>
          </div>

          {/* Interactive Viewer Frame */}
          <div
            ref={workspaceRef}
            className="relative flex items-center justify-center bg-white/50 dark:bg-slate-950/20 border border-slate-250/50 dark:border-slate-800/60 rounded-2xl shadow-inner w-full max-w-[360px] h-[340px] select-none"
          >
            {/* Viewport Box */}
            <div
              className={`relative overflow-hidden border-2 border-indigo-500 dark:border-indigo-400 bg-slate-50 dark:bg-slate-900 rounded-xl transition-all duration-75 shadow-lg`}
              style={{
                width: `${viewWidth}px`,
                height: `${viewHeight}px`,
              }}
              onPointerDown={handlePointerDown}
            >
              {imageUrl && (
                <img
                  ref={imageRef}
                  src={imageUrl}
                  alt="Source"
                  onLoad={handleImageLoad}
                  style={{
                    transform: `translate(${panX}px, ${panY}px) rotate(${rotation}deg) scale(${zoom})`,
                    transformOrigin: 'center center',
                    width: `${displayWidth}px`,
                    height: `${displayHeight}px`,
                  }}
                  className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 max-w-none max-h-none pointer-events-none select-none transition-transform duration-75 ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                />
              )}

              {/* Viewport guidelines */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-20">
                <div className="border-r border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-r border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-r border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-r border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-b border-indigo-500 dark:border-indigo-400" />
                <div className="border-r border-indigo-500 dark:border-indigo-400" />
                <div className="border-r border-indigo-500 dark:border-indigo-400" />
                <div className="" />
              </div>

              {/* Drag handles for Free Aspect Ratio resizing */}
              {aspectRatioMode === 'free' && (
                <div
                  onPointerDown={handleResizePointerDown}
                  className="absolute bottom-0 right-0 w-6.5 h-6.5 bg-indigo-500 dark:bg-indigo-600 border border-white cursor-se-resize flex items-center justify-center rounded-tl-md z-10 shadow"
                  title="Drag to resize crop area"
                >
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.0}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 4.5l-15 15m15 0h-15m15 0v-15" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Guidelines label */}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-4 text-center max-w-xs font-semibold">
            Drag image inside the frame to adjust placement. Drag bottom-right corner to resize frame in Free mode.
          </p>
        </div>

        {/* Controls Column (Right) */}
        <div className="w-full md:w-80 flex flex-col p-6 bg-white/60 dark:bg-slate-900/60 relative">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700/60 border border-slate-200/20 dark:border-slate-700/30 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Header */}
          <div className="mb-5 pr-8">
            <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
              {slotName}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Adjust placement for report template layout</p>
          </div>

          {/* Mode Selection */}
          <div className="mb-5">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350 block mb-2 uppercase tracking-wide">Crop Mode</label>
            <div className="segmented-control">
              <button
                type="button"
                onClick={() => updateAdjustment({ aspectRatioMode: 'fixed' })}
                className={`segmented-btn ${aspectRatioMode === 'fixed' ? 'active' : ''}`}
              >
                Fixed (155:120)
              </button>
              <button
                type="button"
                onClick={() => updateAdjustment({ aspectRatioMode: 'free' })}
                className={`segmented-btn ${aspectRatioMode === 'free' ? 'active' : ''}`}
              >
                Free Crop
              </button>
            </div>
          </div>

          {/* Zoom controls */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350 uppercase tracking-wide">Zoom Level</label>
              <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 font-[system-ui] tabular-nums">{(zoom * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleZoomChange(zoom - 0.1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800 border border-slate-200/30 dark:border-slate-700/30 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-750 text-sm"
              >
                −
              </button>
              <input
                type="range"
                min="0.1"
                max="5.0"
                step="0.05"
                value={zoom}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                className="flex-1 accent-indigo-500 dark:accent-indigo-400 h-1 rounded-lg bg-slate-200 dark:bg-slate-800 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(zoom + 0.1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800 border border-slate-200/30 dark:border-slate-700/30 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-750 text-sm"
              >
                +
              </button>
            </div>
            {/* Auto zoom presets */}
            <div className="grid grid-cols-3 gap-1.5 mt-2.5">
              <button
                type="button"
                onClick={handleAutoFit}
                className="py-1.5 px-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/20 dark:border-slate-700/30 text-[10px] font-bold rounded-lg text-slate-700 dark:text-slate-300 transition-all duration-200"
              >
                Auto Cover
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                className="py-1.5 px-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/20 dark:border-slate-700/30 text-[10px] font-bold rounded-lg text-slate-700 dark:text-slate-300 transition-all duration-200"
              >
                Fit Width
              </button>
              <button
                type="button"
                onClick={handleFitHeight}
                className="py-1.5 px-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/20 dark:border-slate-700/30 text-[10px] font-bold rounded-lg text-slate-700 dark:text-slate-300 transition-all duration-200"
              >
                Fit Height
              </button>
            </div>
          </div>

          {/* Rotate controls */}
          <div className="mb-5">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350 block mb-2 uppercase tracking-wide">Rotation & Alignment</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleRotate('left')}
                className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/20 dark:border-slate-700/30 text-xs font-semibold rounded-xl flex items-center justify-center gap-1 text-slate-700 dark:text-slate-300 transition-all duration-200"
              >
                ↺ Left
              </button>
              <button
                type="button"
                onClick={() => handleRotate('right')}
                className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-500 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/20 dark:border-slate-700/30 text-xs font-semibold rounded-xl flex items-center justify-center gap-1 text-slate-700 dark:text-slate-300 transition-all duration-200"
              >
                ↻ Right
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 py-2.5 bg-red-500/10 hover:bg-red-500 hover:text-white border border-red-500/20 text-xs font-bold rounded-xl flex items-center justify-center gap-1 text-red-655 dark:text-red-400 transition-all duration-200"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Live Preview Display Box */}
          <div className="flex-1 flex flex-col min-h-[140px] md:min-h-0">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-350 block mb-2 uppercase tracking-wide">Export Preview</label>
            <div className="flex-1 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-250/30 dark:border-slate-850 p-2.5 flex items-center justify-center overflow-hidden relative shadow-inner">
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-full aspect-[155/120] object-contain border border-slate-200/60 dark:border-slate-800 bg-white"
                style={{ width: '155px', height: '120px' }}
              />
              <span className="absolute bottom-2 right-2.5 text-[9px] font-extrabold text-slate-400 dark:text-slate-500 font-[system-ui] tabular-nums">
                620×480
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-5">
            <button
              type="button"
              onClick={onClose}
              className="btn-glass-secondary py-3 text-xs flex-1 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="btn-glass-primary py-3 text-xs flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-400/35 hover:from-emerald-600 hover:to-teal-650 shadow-[0_4px_16px_rgba(16,185,129,0.25)] hover:shadow-[0_8px_24px_rgba(16,185,129,0.35)]"
            >
              Save Changes
            </button>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};

export default PhotoAdjuster;
