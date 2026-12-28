import React from 'react';
import { X, Maximize, Crop, Sparkles, Check } from 'lucide-react';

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

const ASPECT_PRESETS: { id: AspectRatioOption; label: string; ratio: string; desc: string }[] = [
  { id: 'original', label: 'Original', ratio: 'Auto', desc: 'Video or project resolution' },
  { id: '16:9', label: '16:9', ratio: '16:9', desc: 'Widescreen (YouTube, TV)' },
  { id: '4:3', label: '4:3', ratio: '4:3', desc: 'Classic Anime / Standard TV' },
  { id: '18:9', label: '18:9', ratio: '2:1', desc: 'Modern Smartphones' },
  { id: '9:16', label: '9:16', ratio: '9:16', desc: 'Shorts, Reels, TikTok' },
  { id: '1:1', label: '1:1', ratio: '1:1', desc: 'Square Post' },
  { id: '21:9', label: '21:9', ratio: '21:9', desc: 'Cinematic Ultrawide' },
];

const FIT_MODES: { id: VideoFitOption; label: string; desc: string }[] = [
  { id: 'fit', label: 'FIT (Contain)', desc: 'Show full video without cropping' },
  { id: 'fill', label: 'FILL (Cover)', desc: 'Crop edges to fill screen' },
  { id: 'stretch', label: 'STRETCH', desc: 'Force stretch video to fill box' },
  { id: 'original', label: 'ORIGINAL (1:1)', desc: 'Display at actual pixel size' },
];

export function VideoAspectRatioModal({
  isOpen,
  onClose,
  aspectRatio,
  fitMode,
  videoZoom,
  useNativeFullscreen = false,
  onSelectAspectRatio,
  onSelectFitMode,
  onChangeZoom,
  onToggleNativeFullscreen
}: VideoAspectRatioModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="bg-[#0b0e14] border border-cyan-500/20 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 rounded-xl text-cyan-400 border border-cyan-500/30">
              <Crop className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                Video Size & Aspect Ratio
              </h2>
              <p className="text-xs text-gray-400">Select frame proportions and fit modes</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 custom-scrollbar">
          {/* Aspect Ratio Section */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase text-cyan-400 tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Aspect Ratio
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ASPECT_PRESETS.map((item) => {
                const isSelected = aspectRatio === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectAspectRatio(item.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 relative cursor-pointer ${
                      isSelected 
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/20' 
                        : 'bg-black/40 border-white/10 text-gray-300 hover:border-white/20 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-bold text-xs">{item.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fit Mode Section */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase text-purple-400 tracking-wider flex items-center gap-1.5">
              <Maximize className="w-3.5 h-3.5" /> Video Sizing & Fit Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FIT_MODES.map((mode) => {
                const isSelected = fitMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSelectFitMode(mode.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                      isSelected 
                        ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-500/20' 
                        : 'bg-black/40 border-white/10 text-gray-300 hover:border-white/20 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-bold text-xs">{mode.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
                    </div>
                    <span className="text-[10px] text-gray-400">{mode.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zoom Slider Section */}
          <div className="space-y-3 bg-black/40 p-3.5 rounded-xl border border-white/10">
            <div className="flex items-center justify-between text-xs font-bold text-gray-300">
              <span>Zoom & Display Scale</span>
              <span className="text-cyan-400 font-mono font-bold">{videoZoom}%</span>
            </div>
            <input 
              type="range"
              min={40}
              max={100}
              step={5}
              value={videoZoom}
              onChange={(e) => onChangeZoom(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-500 font-mono">
              <span>40% (Compact)</span>
              <span>100% (Full Frame)</span>
            </div>
          </div>

          {/* Fullscreen Mode Option (Clean vs Native Browser Toast) */}
          <div className="space-y-2 bg-purple-950/20 border border-purple-500/20 p-3.5 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Clean Fullscreen (No Browser Toast)</span>
                <span className="text-[10px] text-gray-400 block mt-0.5">
                  Removes "To exit full screen, drag from top" message on mobile/Chrome
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleNativeFullscreen?.(!useNativeFullscreen)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                  !useNativeFullscreen 
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-gray-400'
                }`}
              >
                {!useNativeFullscreen ? 'Clean (No Toast)' : 'Native API'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-black/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  );
}
