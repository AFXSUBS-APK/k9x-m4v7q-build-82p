import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Check,
  Wand2,
  Eraser,
  Music,
  Sparkles,
  Move,
  Zap,
  Sun,
  Code2,
  SlidersHorizontal,
} from 'lucide-react';
import { Subtitle, formatTime } from '../lib/subtitleUtils';
import {
  ASS_FX_PRESETS,
  AssFxCategory,
  AssFxPreset,
  AssFxApplyOptions,
  FX_ACCENT_PALETTE,
  stripAnimationFxTags,
} from '../lib/assFxPresets';
import { cn } from '../lib/utils';

export type FxApplyScope = 'selected' | 'same-style' | 'all';

interface AssFxLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtitles: Subtitle[];
  selectedIndex: number | null;
  playResX: number;
  playResY: number;
  onApplyPreset: (
    preset: AssFxPreset,
    scope: FxApplyScope,
    options: AssFxApplyOptions
  ) => void;
  onStripFx: (scope: FxApplyScope) => void;
  onPreviewChange?: (previewSub: Subtitle | null, previewTimeSec: number) => void;
}

const CATEGORIES: { id: 'all' | AssFxCategory; label: string }[] = [
  { id: 'all', label: 'All FX' },
  { id: 'fade', label: 'OP/ED Fade' },
  { id: 'motion', label: 'Slide & Motion' },
  { id: 'bounce', label: 'Bounce & Pop' },
  { id: 'glow', label: 'Glow & Signs' },
  { id: 'karaoke', label: 'Karaoke' },
];

const SPEED_OPTIONS = [
  { label: 'Fast', value: 0.7 },
  { label: 'Normal', value: 1.0 },
  { label: 'Slow', value: 1.4 },
] as const;

export const AssFxLibraryModal: React.FC<AssFxLibraryModalProps> = ({
  isOpen,
  onClose,
  subtitles,
  selectedIndex,
  playResX,
  playResY,
  onApplyPreset,
  onStripFx,
  onPreviewChange,
}) => {
  const [category, setCategory] = useState<'all' | AssFxCategory>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ASS_FX_PRESETS[0].id);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [accentHex, setAccentHex] = useState<string>('#22d3ee');
  const [scope, setScope] = useState<FxApplyScope>('selected');
  const [isPlayingPreview, setIsPlayingPreview] = useState(true);
  const [previewProgressMs, setPreviewProgressMs] = useState(0);
  const [showRawTagPreview, setShowRawTagPreview] = useState(false);
  const [showFxSettings, setShowFxSettings] = useState(false);

  const effectiveIdx =
    selectedIndex !== null && subtitles[selectedIndex]
      ? selectedIndex
      : subtitles.length > 0
        ? 0
        : null;

  const targetSubtitle = effectiveIdx !== null ? subtitles[effectiveIdx] : null;
  const sameStyleCount = useMemo(() => {
    if (!targetSubtitle) return 0;
    return subtitles.filter((s) => s.style === targetSubtitle.style).length;
  }, [subtitles, targetSubtitle]);

  const selectedPreset = useMemo(
    () => ASS_FX_PRESETS.find((p) => p.id === selectedPresetId) || ASS_FX_PRESETS[0],
    [selectedPresetId]
  );

  const filteredPresets = useMemo(() => {
    if (category === 'all') return ASS_FX_PRESETS;
    return ASS_FX_PRESETS.filter((p) => p.category === category);
  }, [category]);

  const applyOptions: AssFxApplyOptions = useMemo(
    () => ({
      playResX: playResX || 1280,
      playResY: playResY || 720,
      speedMultiplier,
      accentHex,
      secondaryHex: '#e4e4e7',
    }),
    [playResX, playResY, speedMultiplier, accentHex]
  );

  // Build live preview subtitle (clamped to a comfortable 2.4s–4.0s demo window for crisp loop preview)
  const previewSub: Subtitle = useMemo(() => {
    const baseSub: Subtitle = targetSubtitle
      ? { ...targetSubtitle }
      : {
          id: 'fx_demo',
          index: 1,
          start: 0,
          end: 3.0,
          text: 'Yume wo akiramenai de, mae e susume!',
          style: 'Default',
          layer: 0,
          marginL: 10,
          marginR: 10,
          marginV: 18,
          effect: '',
        };

    const rawDur = Math.max(1.2, Math.min(4.5, baseSub.end - baseSub.start || 2.8));
    const normalizedSub: Subtitle = {
      ...baseSub,
      start: 0,
      end: rawDur,
    };

    return {
      ...normalizedSub,
      text: selectedPreset.apply(normalizedSub, applyOptions),
    };
  }, [targetSubtitle, selectedPreset, applyOptions]);

  const previewDurationMs = Math.max(1000, Math.round((previewSub.end - previewSub.start) * 1000));

  // Reset preview loop whenever preset or options change
  useEffect(() => {
    setPreviewProgressMs(0);
    setIsPlayingPreview(true);
  }, [selectedPresetId, speedMultiplier, accentHex, isOpen]);

  // Smooth RAF playback loop for live ASS animation preview
  useEffect(() => {
    if (!isOpen || !isPlayingPreview) return;
    let frameId = 0;
    let lastTs = performance.now();
    const holdEndMs = 450;

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      setPreviewProgressMs((prev) => {
        const next = prev + dt;
        if (next >= previewDurationMs + holdEndMs) {
          return 0;
        }
        return next;
      });
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isOpen, isPlayingPreview, previewDurationMs]);

  const currentPreviewSec = Math.min(previewDurationMs, previewProgressMs) / 1000;

  // Sync live preview subtitle & time directly to the real main video screen
  useEffect(() => {
    if (!onPreviewChange) return;
    if (!isOpen) {
      onPreviewChange(null, 0);
      return;
    }
    onPreviewChange(previewSub, currentPreviewSec);
  }, [isOpen, previewSub, currentPreviewSec, onPreviewChange]);

  useEffect(() => {
    return () => {
      if (onPreviewChange) onPreviewChange(null, 0);
    };
  }, [onPreviewChange]);

  if (!isOpen) return null;
  const scopeCount =
    scope === 'selected'
      ? targetSubtitle
        ? 1
        : 0
      : scope === 'same-style'
        ? sameStyleCount
        : subtitles.length;

  const getCategoryIcon = (cat: AssFxCategory) => {
    switch (cat) {
      case 'fade':
        return <Sun className="w-3.5 h-3.5" />;
      case 'motion':
        return <Move className="w-3.5 h-3.5" />;
      case 'bounce':
        return <Zap className="w-3.5 h-3.5" />;
      case 'glow':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'karaoke':
        return <Music className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[135] flex justify-center pointer-events-none"
    >
      <div
        className="pointer-events-auto w-full sm:max-w-2xl max-h-[54dvh] sm:max-h-[52dvh] bg-[#090d14]/98 backdrop-blur-xl border-t sm:border border-white/10 rounded-t-2xl sm:rounded-2xl sm:mb-3 shadow-[0_-16px_44px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim App Top Bar */}
        <div className="px-3 py-2 bg-[#0c111b] border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-200 shrink-0 cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-white truncate flex items-center gap-1.5 leading-tight">
                <Wand2 className="w-3 h-3 text-cyan-400 shrink-0" />
                <span>Animation &amp; Karaoke FX</span>
              </h2>
              <p className="text-[9.5px] text-cyan-300/80 truncate leading-tight">
                {selectedPreset.name}
                {targetSubtitle && effectiveIdx !== null ? ` • Line #${effectiveIdx + 1}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowFxSettings((s) => !s)}
              className={cn(
                'h-7 px-2 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer transition-colors',
                showFxSettings
                  ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                  : 'bg-white/[0.05] border-white/10 text-zinc-300'
              )}
              title="Speed, Color & Target"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Options</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRawTagPreview((v) => !v)}
              className={cn(
                'w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors',
                showRawTagPreview
                  ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                  : 'bg-white/[0.05] border-white/10 text-zinc-400 hover:text-white'
              )}
              title="Show generated ASS tag"
            >
              <Code2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Slim Playback Scrubber */}
        <div className="px-3 py-1 bg-[#080b12] border-b border-white/[0.05] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlayingPreview((p) => !p)}
            className="w-6 h-6 rounded-full bg-white/[0.07] hover:bg-white/15 text-cyan-300 flex items-center justify-center shrink-0 cursor-pointer"
            title={isPlayingPreview ? 'Pause' : 'Play'}
          >
            {isPlayingPreview ? (
              <Pause className="w-3 h-3" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewProgressMs(0);
              setIsPlayingPreview(true);
            }}
            className="w-6 h-6 rounded-full bg-white/[0.07] hover:bg-white/15 text-zinc-300 flex items-center justify-center shrink-0 cursor-pointer"
            title="Replay"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={0}
            max={previewDurationMs}
            step={20}
            value={Math.min(previewDurationMs, previewProgressMs)}
            onChange={(e) => {
              setIsPlayingPreview(false);
              setPreviewProgressMs(parseInt(e.target.value, 10));
            }}
            className="flex-1 accent-cyan-400 cursor-pointer h-1"
          />
          <span className="font-mono text-[9.5px] tabular-nums text-zinc-400 shrink-0">
            {formatTime(currentPreviewSec, 'ass')}
          </span>
        </div>

        {showRawTagPreview && (
          <div className="px-3 py-1 bg-[#05080f] border-b border-white/[0.05] font-mono text-[9.5px] text-cyan-300/85 truncate shrink-0">
            {previewSub.text}
          </div>
        )}

        {/* Slim Category Pills */}
        <div className="px-3 py-1.5 bg-[#0a0f18] border-b border-white/[0.05] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                'px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer',
                category === cat.id
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1]'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Compact Presets Grid */}
        <div className="flex-1 overflow-y-auto p-2.5 custom-scrollbar">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {filteredPresets.map((preset) => {
              const isSelected = preset.id === selectedPreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedPresetId(preset.id)}
                  onDoubleClick={() => {
                    if (scopeCount > 0) {
                      onApplyPreset(preset, scope, applyOptions);
                      onClose();
                    }
                  }}
                  className={cn(
                    'text-left p-2 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer active:scale-[0.98]',
                    isSelected
                      ? 'bg-cyan-500/[0.12] border-cyan-400/60'
                      : 'bg-[#0f1521] hover:bg-[#141c2c] border-white/[0.07]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={cn(
                          'w-5 h-5 rounded-md flex items-center justify-center shrink-0',
                          isSelected
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-white/[0.05] text-zinc-400'
                        )}
                      >
                        {getCategoryIcon(preset.category)}
                      </span>
                      <span className="text-[11px] font-bold text-white leading-tight truncate">
                        {preset.name}
                      </span>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 stroke-[2.5]" />
                    )}
                  </div>

                  <p className="text-[9.5px] leading-snug text-zinc-400 line-clamp-1">
                    {preset.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Slim Bottom Options & Apply Bar */}
        <div className="bg-[#0c111b] border-t border-white/[0.07] px-3 pt-2 pb-[max(0.55rem,env(safe-area-inset-bottom))] flex flex-col gap-2 shrink-0">
          {showFxSettings && (
            <div className="flex flex-col gap-1.5">
              {/* Row 1: Speed + Color */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center bg-[#070a10] border border-white/[0.08] rounded-lg p-0.5">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSpeedMultiplier(opt.value)}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer',
                        speedMultiplier === opt.value
                          ? 'bg-white/14 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {FX_ACCENT_PALETTE.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setAccentHex(swatch.hex)}
                      className={cn(
                        'w-5 h-5 rounded-full border transition-transform cursor-pointer',
                        accentHex.toLowerCase() === swatch.hex.toLowerCase()
                          ? 'border-white scale-110 ring-1 ring-white/40'
                          : 'border-white/20'
                      )}
                      style={{ backgroundColor: swatch.hex }}
                      title={swatch.name}
                      aria-label={swatch.name}
                    />
                  ))}
                  <label
                    className="w-5 h-5 rounded-full border border-white/20 bg-white/[0.06] flex items-center justify-center text-[10px] font-bold text-zinc-300 cursor-pointer overflow-hidden relative"
                    title="Custom color"
                  >
                    <span>+</span>
                    <input
                      type="color"
                      value={accentHex}
                      onChange={(e) => setAccentHex(e.target.value)}
                      className="opacity-0 absolute inset-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Row 2: Target Scope */}
              <div className="grid grid-cols-3 bg-[#070a10] border border-white/[0.08] rounded-lg p-0.5 gap-0.5">
                <button
                  type="button"
                  disabled={!targetSubtitle}
                  onClick={() => setScope('selected')}
                  className={cn(
                    'py-1 px-1.5 rounded-md text-[10px] font-semibold transition-colors truncate disabled:opacity-35 cursor-pointer',
                    scope === 'selected' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400'
                  )}
                >
                  Line #{effectiveIdx !== null ? effectiveIdx + 1 : '-'}
                </button>
                <button
                  type="button"
                  disabled={!targetSubtitle}
                  onClick={() => setScope('same-style')}
                  className={cn(
                    'py-1 px-1.5 rounded-md text-[10px] font-semibold transition-colors truncate disabled:opacity-35 cursor-pointer',
                    scope === 'same-style' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400'
                  )}
                >
                  Style ({sameStyleCount})
                </button>
                <button
                  type="button"
                  disabled={subtitles.length === 0}
                  onClick={() => setScope('all')}
                  className={cn(
                    'py-1 px-1.5 rounded-md text-[10px] font-semibold transition-colors truncate disabled:opacity-35 cursor-pointer',
                    scope === 'all' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400'
                  )}
                >
                  All ({subtitles.length})
                </button>
              </div>
            </div>
          )}

          {/* Slim Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={scopeCount === 0}
              onClick={() => {
                onStripFx(scope);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
            >
              <Eraser className="w-3 h-3" />
              <span>Strip ({scopeCount})</span>
            </button>

            <button
              type="button"
              disabled={scopeCount === 0}
              onClick={() => {
                onApplyPreset(selectedPreset, scope, applyOptions);
                onClose();
              }}
              className="flex-1 py-1.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>Apply to {scopeCount} {scopeCount === 1 ? 'Line' : 'Lines'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export { stripAnimationFxTags };
