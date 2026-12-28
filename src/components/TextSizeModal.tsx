import React, { useState } from 'react';
import { X, Check, RotateCcw, Type, Sliders, ZoomIn, ZoomOut, Sparkles } from 'lucide-react';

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
  currentEditingText,
  onInjectTag,
  activeStyleName,
  activeStyleSize,
  onChangeStyleSize,
}: TextSizeModalProps) {
  const [customFsValue, setCustomFsValue] = useState('40');

  if (!isOpen) return null;

  // Percentage presets for overall text scale multiplier
  const subScalePresets = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

  const handleQuickScale = (scale: number) => {
    onChangeSubScale(Number(scale.toFixed(2)));
  };

  return (
    <div className="fixed inset-0 z-[250] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0b0e14] border border-white/[0.08] rounded-[22px] w-full max-w-lg overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.72)] flex flex-col max-h-[92dvh] animate-in fade-in zoom-in-95 duration-155">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center bg-[#090c12] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#0a202b] rounded-xl border border-cyan-500/25 flex items-center justify-center shrink-0">
              <Type className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight">Subtitle Size Panel</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/[0.08] rounded-xl transition-all cursor-pointer">
            <X className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-6 custom-scrollbar">
          
          {/* Main Area: Overall Player Subtitle Scale Factor */}
          <div className="space-y-3 bg-[#070a10] border border-white/[0.08] rounded-2xl p-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Overall Player Sub Scale</span>
              </div>
              <span className="text-xs font-black font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                {Math.round(subScale * 100)}%
              </span>
            </div>

            <p className="text-[10px] text-gray-400">
              Adjust globally scaled text sizing inside preview player dynamically. This scales shapes, alignments and fonts symmetrically.
            </p>

            <div className="flex items-center gap-3 py-1">
              <button 
                onClick={() => onChangeSubScale(Math.max(0.1, Number((subScale - 0.05).toFixed(2))))}
                className="w-8 h-8 flex items-center justify-center bg-white/5 hover:bg-white/10 active:bg-cyan-500/20 text-white rounded-lg font-bold text-sm transition-all cursor-pointer border border-white/5"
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
                onChange={e => onChangeSubScale(parseFloat(e.target.value))}
                className="flex-1 accent-[#06b6d4] cursor-pointer h-1.5 rounded-lg bg-white/10"
              />
              
              <button 
                onClick={() => onChangeSubScale(Math.min(3.0, Number((subScale + 0.05).toFixed(2))))}
                className="w-8 h-8 flex items-center justify-center bg-white/5 hover:bg-white/10 active:bg-cyan-500/20 text-white rounded-lg font-bold text-sm transition-all cursor-pointer border border-white/5"
                title="Increase"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              <button 
                onClick={() => onChangeSubScale(1.0)}
                className="p-1.5 bg-white/5 hover:bg-white/10 active:bg-cyan-500/20 text-gray-300 rounded-lg hover:text-cyan-400 transition-all cursor-pointer border border-white/5"
                title="Reset to 100%"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets Grid */}
            <div className="space-y-2">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-black block">Quick Presets</span>
              <div className="grid grid-cols-5 gap-1.5">
                {subScalePresets.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleQuickScale(preset)}
                    className={` py-1 text-[10px] font-mono font-bold rounded-md transition-all active:scale-95 border cursor-pointer ${
                      Math.abs(subScale - preset) < 0.01 
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {Math.round(preset * 100)}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Style Font Size modifier (if style size details provided) */}
          {activeStyleName && activeStyleSize && onChangeStyleSize && (
            <div className="space-y-3 bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#e11d48]" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Style Font Size ({activeStyleName})</span>
                </div>
                <span className="text-xs font-black font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  {activeStyleSize} px
                </span>
              </div>

              <p className="text-[10px] text-gray-400">
                Change default base font size directly on active style. Updates all dialogue subtitles using style &ldquo;{activeStyleName}&rdquo;.
              </p>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => onChangeStyleSize(Math.max(1, activeStyleSize - 2))}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 active:scale-95 text-white rounded text-xs transition-all border border-white/5"
                >
                  -2px
                </button>
                <input
                  type="number"
                  value={activeStyleSize}
                  onChange={e => onChangeStyleSize(Math.max(1, parseInt(e.target.value) || 20))}
                  className="flex-1 bg-black/40 border border-white/10 rounded p-1.5 text-center text-xs text-white outline-none focus:border-rose-500/50"
                  min="1"
                  max="500"
                />
                <button 
                  onClick={() => onChangeStyleSize(activeStyleSize + 2)}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 active:scale-95 text-white rounded text-xs transition-all border border-white/5"
                >
                  +2px
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer Area */}
        <div className="p-4 border-t border-white/10 bg-black/40 shrink-0 flex justify-end">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
