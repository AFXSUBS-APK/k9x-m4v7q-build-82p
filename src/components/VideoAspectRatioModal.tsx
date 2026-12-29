import React from 'react';
import { X, RotateCcw } from 'lucide-react';

export type AspectRatioOption = 'original' | '16:9' | '4:3' | '18:9' | '9:16' | '1:1' | '21:9';
export type VideoFitOption = 'fit' | 'fill' | 'stretch' | 'original';

interface VideoAspectRatioModalProps {
  isOpen: boolean;
  onClose: () => void;
  aspectRatio: AspectRatioOption;
  fitMode: VideoFitOption;
  videoZoom: number;
  useNativeFullscreen?: boolean;
  onSelectAspectRatio: (aspect: AspectRatioOption) => void;
  onSelectFitMode: (fit: VideoFitOption) => void;
  onChangeZoom: (zoom: number) => void;
  onToggleNativeFullscreen?: (useNative: boolean) => void;
}

const ASPECT_PRESETS: { id: AspectRatioOption; label: string }[] = [
  { id: 'original', label: 'Auto' },
  { id: '16:9', label: '16:9' },
  { id: '4:3', label: '4:3' },
  { id: '18:9', label: '18:9' },
  { id: '9:16', label: '9:16' },
  { id: '1:1', label: '1:1' },
  { id: '21:9', label: '21:9' },
];

const FIT_MODES: { id: VideoFitOption; label: string }[] = [
  { id: 'fit', label: 'Fit' },
  { id: 'fill', label: 'Fill' },
  { id: 'stretch', label: 'Stretch' },
  { id: 'original', label: '1:1' },
];

export function VideoAspectRatioModal({
  isOpen,
  onClose,
  aspectRatio,
  fitMode,
  videoZoom,
  onSelectAspectRatio,
  onSelectFitMode,
  onChangeZoom,
}: VideoAspectRatioModalProps) {
  if (!isOpen) return null;

  const handleReset = () => {
    onSelectAspectRatio('original');
    onSelectFitMode('fit');
    onChangeZoom(100);
  };

  return (
    <div className="w-full">
      <div className="afx-studio-card afx-studio-card-cyan p-3.5 sm:p-4 w-full sm:max-w-md sm:mx-auto !rounded-none sm:!rounded-2xl border-x-0 sm:border-x flex flex-col gap-3">
        {/* Header - matching Drag Subtitle Position & Subtitle Size */}
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-purple-300">Aspect &amp; Fit</span>
            <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-500/15 px-2 py-0.5 rounded-md border border-purple-500/25 uppercase">
              {aspectRatio === 'original' ? 'Auto' : aspectRatio} • {fitMode}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReset}
              className="text-[#98a2b3] hover:text-purple-300 p-1.5 hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
              title="Reset to Auto / Fit / 100%"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-[#98a2b3] hover:text-white p-1.5 hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Aspect Ratio Pills */}
        <div className="grid grid-cols-4 gap-1.5">
          {ASPECT_PRESETS.map((item) => {
            const active = aspectRatio === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectAspectRatio(item.id)}
                className={`py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-all active:scale-95 cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                    : 'bg-black/40 border-white/[0.08] text-[#8b95a7] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Fit Mode Segmented Bar */}
        <div className="grid grid-cols-4 gap-1.5 bg-black/60 p-1 rounded-xl border border-white/[0.08]">
          {FIT_MODES.map((mode) => {
            const active = fitMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectFitMode(mode.id)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-purple-500/25 border border-purple-400/50 text-purple-200'
                    : 'text-[#8b95a7] hover:text-white border border-transparent'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Zoom Row with - / + 1% Stepper Buttons */}
        <div className="flex items-center gap-2 bg-black/60 border border-white/[0.1] rounded-xl px-2.5 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] shrink-0">
            Zoom
          </span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(40, videoZoom - 1))}
            className="w-7 h-7 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg text-sm font-bold transition-all cursor-pointer shrink-0"
            title="Decrease Zoom (-1%)"
          >
            -
          </button>
          <input
            type="range"
            min={40}
            max={100}
            step={1}
            value={videoZoom}
            onChange={(e) => onChangeZoom(parseInt(e.target.value, 10))}
            className="flex-1 accent-purple-400 cursor-pointer h-1.5 rounded-lg bg-white/10"
          />
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(100, videoZoom + 1))}
            className="w-7 h-7 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg text-sm font-bold transition-all cursor-pointer shrink-0"
            title="Increase Zoom (+1%)"
          >
            +
          </button>
          <span className="text-xs font-mono font-bold text-purple-300 tabular-nums w-10 text-right shrink-0">
            {videoZoom}%
          </span>
        </div>
      </div>
    </div>
  );
}
