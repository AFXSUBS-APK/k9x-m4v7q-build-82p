import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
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
  renderPreview: (
    previewSub: Subtitle,
    previewTime: number,
    stageWidth: number,
    stageHeight: number
  ) => React.ReactNode;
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
  renderPreview,
}) => {
  const [category, setCategory] = useState<'all' | AssFxCategory>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ASS_FX_PRESETS[0].id);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [accentHex, setAccentHex] = useState<string>('#22d3ee');
  const [scope, setScope] = useState<FxApplyScope>('selected');
  const [isPlayingPreview, setIsPlayingPreview] = useState(true);
  const [previewProgressMs, setPreviewProgressMs] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageDims, setStageDims] = useState({ width: 560, height: 156 });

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

  // Measure preview stage dimensions cleanly
  useEffect(() => {
    if (!isOpen) return;
    const updateDims = () => {
      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setStageDims({ width: rect.width, height: rect.height });
        }
      }
    };
    updateDims();
    window.addEventListener('resize', updateDims);
    return () => window.removeEventListener('resize', updateDims);
  }, [isOpen]);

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

  if (!isOpen) return null;

  const currentPreviewSec = Math.min(previewDurationMs, previewProgressMs) / 1000;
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
      className="fixed inset-0 z-[135] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#070a10] border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#090c12] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Wand2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="text-sm font-semibold text-white truncate">
              ASS Animation &amp; Karaoke FX Library
            </h2>
            {targetSubtitle && effectiveIdx !== null && (
              <span className="hidden sm:inline text-xs font-mono tabular-nums text-zinc-400 truncate">
                · Line #{effectiveIdx + 1} ({targetSubtitle.style})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close FX Library"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          {/* Live Preview Stage */}
          <div className="rounded-xl border border-white/10 bg-[#05070d] overflow-hidden flex flex-col">
            <div
              ref={stageRef}
              className="relative w-full h-[144px] sm:h-[172px] bg-[radial-gradient(ellipse_at_center,_rgba(30,41,59,0.45)_0%,_rgba(5,7,13,1)_75%)] overflow-hidden flex items-center justify-center select-none"
            >
              {/* Subtle film frame guides */}
              <div className="absolute inset-3 border border-white/[0.04] rounded pointer-events-none" />
              <div className="relative w-full h-full pointer-events-none">
                {renderPreview(
                  previewSub,
                  currentPreviewSec,
                  stageDims.width,
                  stageDims.height
                )}
              </div>
              <div className="absolute top-2.5 left-3 text-[11px] font-medium text-zinc-400 pointer-events-none">
                {selectedPreset.name}
              </div>
              <div className="absolute top-2.5 right-3 font-mono text-[11px] tabular-nums text-zinc-500 pointer-events-none">
                {formatTime(currentPreviewSec, 'ass')} / {formatTime(previewDurationMs / 1000, 'ass')}
              </div>
            </div>

            {/* Playback & Generated Tag Strip */}
            <div className="px-3 py-2 bg-[#070a10] border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPlayingPreview((p) => !p)}
                  className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/12 text-cyan-300 flex items-center justify-center transition-colors cursor-pointer"
                  title={isPlayingPreview ? 'Pause preview' : 'Play preview'}
                >
                  {isPlayingPreview ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewProgressMs(0);
                    setIsPlayingPreview(true);
                  }}
                  className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/12 text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
                  title="Replay animation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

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
                className="w-full sm:w-44 accent-cyan-400 cursor-pointer shrink-0"
              />

              <div className="flex-1 min-w-0 font-mono text-[11px] text-cyan-300/85 bg-[#060810] border border-white/[0.07] rounded px-2.5 py-1 truncate" title={previewSub.text}>
                {previewSub.text}
              </div>
            </div>
          </div>

          {/* Customization Controls Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-[#0e121e] border border-white/[0.07]">
            {/* Speed Control */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-zinc-400">Animation Speed</span>
              <div className="flex items-center bg-[#060810] border border-white/10 rounded-lg p-0.5">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSpeedMultiplier(opt.value)}
                    className={cn(
                      'flex-1 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                      speedMultiplier === opt.value
                        ? 'bg-white/12 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accent / Karaoke Highlight Color */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-400">Glow / Karaoke Color</span>
                <span className="font-mono text-zinc-500 uppercase">{accentHex}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {FX_ACCENT_PALETTE.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setAccentHex(swatch.hex)}
                    className={cn(
                      'w-7 h-7 rounded-lg border transition-transform cursor-pointer',
                      accentHex.toLowerCase() === swatch.hex.toLowerCase()
                        ? 'border-white scale-105 ring-2 ring-white/30'
                        : 'border-white/15 hover:scale-105'
                    )}
                    style={{ backgroundColor: swatch.hex }}
                    title={swatch.name}
                    aria-label={swatch.name}
                  />
                ))}
                <label
                  className="w-7 h-7 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/10 flex items-center justify-center text-[10px] font-mono text-zinc-300 cursor-pointer overflow-hidden relative"
                  title="Pick custom color"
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

            {/* Target Scope */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-zinc-400">Apply Target</span>
              <div className="flex items-center bg-[#060810] border border-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  disabled={!targetSubtitle}
                  onClick={() => setScope('selected')}
                  className={cn(
                    'flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap truncate disabled:opacity-35 cursor-pointer',
                    scope === 'selected' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                  title={effectiveIdx !== null ? `Only Line #${effectiveIdx + 1}` : 'No line selected'}
                >
                  Line #{effectiveIdx !== null ? effectiveIdx + 1 : '-'}
                </button>
                <button
                  type="button"
                  disabled={!targetSubtitle}
                  onClick={() => setScope('same-style')}
                  className={cn(
                    'flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap truncate disabled:opacity-35 cursor-pointer',
                    scope === 'same-style' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                  title={targetSubtitle ? `All ${sameStyleCount} lines using "${targetSubtitle.style}" style` : ''}
                >
                  Style ({sameStyleCount})
                </button>
                <button
                  type="button"
                  disabled={subtitles.length === 0}
                  onClick={() => setScope('all')}
                  className={cn(
                    'flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap truncate disabled:opacity-35 cursor-pointer',
                    scope === 'all' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  All ({subtitles.length})
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border',
                  category === cat.id
                    ? 'bg-white text-slate-950 border-white font-semibold'
                    : 'bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/[0.08] border-white/[0.07]'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Presets Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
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
                    'text-left p-3 rounded-xl border transition-colors flex flex-col gap-1.5 cursor-pointer',
                    isSelected
                      ? 'bg-cyan-500/[0.1] border-cyan-400/60'
                      : 'bg-[#0e121e] hover:bg-[#131828] border-white/[0.07] hover:border-white/15'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn('shrink-0', isSelected ? 'text-cyan-300' : 'text-zinc-400')}>
                        {getCategoryIcon(preset.category)}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">
                        {preset.name}
                      </span>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    )}
                  </div>

                  <p className="text-[11px] leading-snug text-zinc-400 line-clamp-2">
                    {preset.shortDesc}
                  </p>

                  <div className="pt-1 mt-auto text-[10px] font-mono text-zinc-500 truncate">
                    {preset.tagSummary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#090c12] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            disabled={scopeCount === 0}
            onClick={() => {
              onStripFx(scope);
              onClose();
            }}
            className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-xs font-medium flex items-center gap-1.5 disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
            title="Remove animation & karaoke tags from selected scope"
          >
            <Eraser className="w-3.5 h-3.5" />
            Strip FX ({scopeCount})
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={scopeCount === 0}
              onClick={() => {
                onApplyPreset(selectedPreset, scope, applyOptions);
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Apply to {scopeCount} {scopeCount === 1 ? 'Line' : 'Lines'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export { stripAnimationFxTags };
