import React from 'react';
import { X, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface TextSizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  subScale: number;
  onChangeSubScale: (val: number) => void;
  currentEditingText: string;
  onInjectTag: (tag: string) => void;
  activeStyleName?: string;
  activeStyleSize?: number;
  onChangeStyleSize?: (newSize: number) => void;
}

export function TextSizeModal({
  isOpen,
  onClose,
  subScale,
  onChangeSubScale,
  activeStyleName,
  activeStyleSize,
  onChangeStyleSize,
}: TextSizeModalProps) {
  if (!isOpen) return null;

  const subScalePresets = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

  const handleQuickScale = (scale: number) => {
    onChangeSubScale(Number(scale.toFixed(2)));
  };

  return (
    <div className="w-full">
      <div className="afx-studio-card afx-studio-card-cyan p-3.5 sm:p-4 w-full sm:max-w-md sm:mx-auto !rounded-none sm:!rounded-2xl border-x-0 sm:border-x flex flex-col gap-3">
        {/* Header - matching Drag Subtitle Position */}
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-cyan-300">Subtitle Size</span>
            <span className="text-[11px] font-mono font-bold text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-md border border-cyan-500/25 tabular-nums">
              {Math.round(subScale * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeSubScale(1.0)}
              className="text-[#98a2b3] hover:text-cyan-300 p-1.5 hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
              title="Reset to 100%"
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

        {/* Slider Box */}
        <div className="flex items-center gap-2 bg-black/60 border border-white/[0.1] rounded-xl px-2.5 py-2">
          <button
            type="button"
            onClick={() => onChangeSubScale(Math.max(0.1, Number((subScale - 0.05).toFixed(2))))}
            className="w-7 h-7 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg transition-all cursor-pointer shrink-0"
            title="Decrease"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            min="0.10"
            max="3.00"
            step="0.05"
            value={subScale}
            onChange={(e) => onChangeSubScale(parseFloat(e.target.value))}
            className="flex-1 accent-[#06b6d4] cursor-pointer h-1.5 rounded-lg bg-white/10"
          />

          <button
            type="button"
            onClick={() => onChangeSubScale(Math.min(3.0, Number((subScale + 0.05).toFixed(2))))}
            className="w-7 h-7 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg transition-all cursor-pointer shrink-0"
            title="Increase"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="grid grid-cols-5 gap-1.5">
          {subScalePresets.map((preset) => {
            const active = Math.abs(subScale - preset) < 0.01;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickScale(preset)}
                className={`py-1.5 text-[10px] font-mono font-bold rounded-lg transition-all active:scale-95 border cursor-pointer tabular-nums ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                    : 'bg-black/40 border-white/[0.08] text-[#8b95a7] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {Math.round(preset * 100)}%
              </button>
            );
          })}
        </div>

        {/* Style Font Size (when subtitle line is selected) */}
        {activeStyleName && activeStyleSize && onChangeStyleSize && (
          <div className="flex items-center justify-between gap-2 bg-black/60 border border-white/[0.1] rounded-xl px-2.5 py-2">
            <span className="text-[11px] font-mono text-[#8b95a7] truncate">
              Style (<span className="text-cyan-300 font-semibold">{activeStyleName}</span>)
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangeStyleSize(Math.max(1, activeStyleSize - 2))}
                className="px-2 py-1 bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg text-[10px] font-mono font-bold cursor-pointer"
              >
                -2
              </button>
              <input
                type="number"
                value={activeStyleSize}
                onChange={(e) => onChangeStyleSize(Math.max(1, parseInt(e.target.value) || 20))}
                className="w-12 bg-white/[0.06] border border-white/[0.1] rounded-lg py-1 text-center text-xs font-mono font-bold text-white outline-none focus:border-cyan-400/60 tabular-nums"
                min="1"
                max="500"
              />
              <button
                type="button"
                onClick={() => onChangeStyleSize(activeStyleSize + 2)}
                className="px-2 py-1 bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 text-white rounded-lg text-[10px] font-mono font-bold cursor-pointer"
              >
                +2
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
