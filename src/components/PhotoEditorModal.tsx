import { useEffect, useRef, useState, PointerEvent } from 'react';
import {
  Check,
  RotateCcw,
  RotateCw,
  Sun,
  Contrast,
  Droplets,
  ZoomIn,
  X,
  Move,
  RefreshCw,
} from 'lucide-react';
import {
  CompressionResult,
  MAX_COMPRESSED_BYTES,
  compressDrawableToTargetSize,
  formatFileSize,
} from '../lib/imageCompression';

interface PhotoEditorModalProps {
  sourceUrl: string;
  originalBytes: number;
  onCancel: () => void;
  onApply: (result: CompressionResult) => void;
}

const DEFAULT_ADJUSTMENTS = {
  zoom: 1,
  rotation: 0,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  offsetX: 0,
  offsetY: 0,
};

export function PhotoEditorModal({
  sourceUrl,
  originalBytes,
  onCancel,
  onApply,
}: PhotoEditorModalProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 480, h: 360 });
  const [zoom, setZoom] = useState(DEFAULT_ADJUSTMENTS.zoom);
  const [rotation, setRotation] = useState(DEFAULT_ADJUSTMENTS.rotation);
  const [brightness, setBrightness] = useState(DEFAULT_ADJUSTMENTS.brightness);
  const [contrast, setContrast] = useState(DEFAULT_ADJUSTMENTS.contrast);
  const [saturation, setSaturation] = useState(DEFAULT_ADJUSTMENTS.saturation);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getClampedOffset = (
    nextX: number,
    nextY: number,
    nextZoom: number,
    nextRotation: number
  ) => {
    if (!imgSize) return { x: 0, y: 0 };
    const isSwapped = Math.abs(nextRotation) % 180 === 90;
    const effW = isSwapped ? imgSize.h : imgSize.w;
    const effH = isSwapped ? imgSize.w : imgSize.h;
    const baseScale = Math.max(frameSize.w / effW, frameSize.h / effH);
    const drawW = effW * baseScale * nextZoom;
    const drawH = effH * baseScale * nextZoom;
    const maxX = Math.max(0, (drawW - frameSize.w) / 2);
    const maxY = Math.max(0, (drawH - frameSize.h) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  };

  useEffect(() => {
    setOffset((prev) => getClampedOffset(prev.x, prev.y, zoom, rotation));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, rotation, frameSize.w, frameSize.h, imgSize?.w, imgSize?.h]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!imgSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setOffset(
      getClampedOffset(
        dragStateRef.current.origX + dx,
        dragStateRef.current.origY + dy,
        zoom,
        rotation
      )
    );
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleReset = () => {
    setZoom(DEFAULT_ADJUSTMENTS.zoom);
    setRotation(DEFAULT_ADJUSTMENTS.rotation);
    setBrightness(DEFAULT_ADJUSTMENTS.brightness);
    setContrast(DEFAULT_ADJUSTMENTS.contrast);
    setSaturation(DEFAULT_ADJUSTMENTS.saturation);
    setOffset({ x: 0, y: 0 });
    setError('');
  };

  const handleRotate = (delta: number) => {
    setRotation((prev) => (prev + delta + 360) % 360);
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !imgSize) {
      setError('Please wait for the photo to finish loading.');
      return;
    }

    setError('');
    setIsApplying(true);

    try {
      const outputW = 960;
      const outputH = 720; // exact 4:3 match with crop frame
      const canvas = document.createElement('canvas');
      canvas.width = outputW;
      canvas.height = outputH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas editing is not supported in this browser.');

      const ratio = outputW / frameSize.w;
      const isSwapped = Math.abs(rotation) % 180 === 90;
      const effW = isSwapped ? imgSize.h : imgSize.w;
      const effH = isSwapped ? imgSize.w : imgSize.h;
      const baseScale = Math.max(frameSize.w / effW, frameSize.h / effH);
      const totalScale = baseScale * zoom * ratio;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outputW, outputH);
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;

      ctx.save();
      ctx.translate(outputW / 2 + offset.x * ratio, outputH / 2 + offset.y * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(
        img,
        (-imgSize.w * totalScale) / 2,
        (-imgSize.h * totalScale) / 2,
        imgSize.w * totalScale,
        imgSize.h * totalScale
      );
      ctx.restore();

      const result = await compressDrawableToTargetSize(
        canvas,
        originalBytes,
        MAX_COMPRESSED_BYTES
      );
      onApply(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crop and compress photo.');
    } finally {
      setIsApplying(false);
    }
  };

  // Compute CSS preview geometry matching canvas render math identically
  const isSwapped = Math.abs(rotation) % 180 === 90;
  const effW = imgSize ? (isSwapped ? imgSize.h : imgSize.w) : 1;
  const effH = imgSize ? (isSwapped ? imgSize.w : imgSize.h) : 1;
  const baseScale = imgSize ? Math.max(frameSize.w / effW, frameSize.h / effH) : 1;
  const previewW = imgSize ? imgSize.w * baseScale * zoom : undefined;
  const previewH = imgSize ? imgSize.h * baseScale * zoom : undefined;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isApplying) onCancel();
      }}
    >
      <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-3xl border border-[#E3E2DD] dark:border-[#2A2F37] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
              4:3 crop · Auto-compressed to ≤ 20 KB
            </p>
            <h2 id="photo-editor-title" className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">
              Crop &amp; Adjust Photo
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isApplying}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
            aria-label="Cancel photo editing"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Crop Frame */}
          <div className="lg:col-span-7 space-y-3">
            <div
              ref={frameRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#141517] select-none touch-none cursor-grab active:cursor-grabbing border border-[#E3E2DD] dark:border-[#2A2F37]"
              aria-label="Drag to reposition car photo inside crop frame"
            >
              <img
                ref={imgRef}
                src={sourceUrl}
                alt="Crop preview"
                draggable={false}
                crossOrigin="anonymous"
                onLoad={(e) => {
                  const target = e.currentTarget;
                  setImgSize({ w: target.naturalWidth, h: target.naturalHeight });
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: previewW ? `${previewW}px` : '100%',
                  height: previewH ? `${previewH}px` : '100%',
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
                  filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`,
                }}
              />

              {/* Rule of thirds crop overlay */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-white/30" />
                <div className="border-r border-white/30" />
                <div />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#6C7078] dark:text-[#8E94A0]">
              <span className="inline-flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5" />
                Drag photo to reposition
              </span>
              {originalBytes > 0 && (
                <span className="font-mono tabular-nums">
                  Original: {formatFileSize(originalBytes)}
                </span>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 space-y-5">
            {/* Zoom */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">
                <span className="inline-flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-[#52565E] dark:text-[#B1B6C0]" />
                  Zoom
                </span>
                <span className="font-mono tabular-nums text-[#52565E] dark:text-[#B1B6C0]">
                  {zoom.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#0F5132] dark:accent-[#2FA36C] cursor-pointer"
              />
            </div>

            {/* Rotate */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">Rotate</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleRotate(-90)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Left 90°
                </button>
                <button
                  type="button"
                  onClick={() => handleRotate(90)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Right 90°
                </button>
              </div>
            </div>

            {/* Color & Lighting Adjustments */}
            <div className="pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-[#52565E] dark:text-[#B1B6C0]" />
                    Brightness
                  </span>
                  <span className="font-mono tabular-nums text-[#52565E] dark:text-[#B1B6C0]">
                    {brightness}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  step={1}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#0F5132] dark:accent-[#2FA36C] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Contrast className="w-3.5 h-3.5 text-[#52565E] dark:text-[#B1B6C0]" />
                    Contrast
                  </span>
                  <span className="font-mono tabular-nums text-[#52565E] dark:text-[#B1B6C0]">
                    {contrast}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  step={1}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[#0F5132] dark:accent-[#2FA36C] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-[#52565E] dark:text-[#B1B6C0]" />
                    Saturation
                  </span>
                  <span className="font-mono tabular-nums text-[#52565E] dark:text-[#B1B6C0]">
                    {saturation}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={1}
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  className="w-full accent-[#0F5132] dark:accent-[#2FA36C] cursor-pointer"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset adjustments
            </button>

            {error && (
              <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{error}</p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F7F7F5] dark:bg-[#0F1114] border-t border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isApplying}
            className="px-4 py-2 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isApplying || !imgSize}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {isApplying ? 'Compressing to 20 KB...' : 'Apply Crop & Compress'}
          </button>
        </div>
      </div>
    </div>
  );
}
