import React, { useMemo, useState } from 'react';
import {
  X,
  Wand2,
  Clock,
  Scissors,
  Music,
  Gauge,
  WrapText,
  Eraser,
  Film,
  Code2,
  Check,
  Save,
  Trash2,
  ArrowRight,
  Sparkles,
  Droplets,
  Languages,
  AlertTriangle,
  Link2,
  Layers,
  Wind,
  Box
} from 'lucide-react';
import { Subtitle, formatTime, stripASSTags } from '../lib/subtitleUtils';
import { RaytracerPanel } from './RaytracerPanel';
import {
  AutomationConfig,
  AutomationMacroId,
  CustomMacroRule,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_CUSTOM_RULE,
  KARAOKE_TEMPLATE_PRESETS,
  KaraokeRetimeMode,
  KaraokeTemplateMode,
  loadSavedCustomMacros,
  runAutomationMacro,
  saveCustomMacros
} from '../lib/automationEngine';

interface AutomationStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtitles: Subtitle[];
  activeIndex: number | null;
  onApply: (nextSubtitles: Subtitle[], summary: string) => void;
  onJumpToLine?: (lineIndex: number) => void;
}

const MACRO_LIST: Array<{
  id: AutomationMacroId | 'raytracer';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}> = [
  { id: 'clean_tags', label: 'Clean Tags', desc: 'cleantags v1.301 rules', icon: Sparkles, badge: 'Lua' },
  { id: 'future_windy_blur', label: 'Future Windy Blur', desc: 'Wind-blown karaoke FX (v1.4)', icon: Wind, badge: 'FX' },
  { id: 'kara_templater', label: 'Karaoke Templater', desc: 'Aegisub v2.1.7 FX generator', icon: Layers, badge: 'FX' },
  { id: 'raytracer', label: 'ASS Raytracer', desc: 'jfs 3D demo → PNG / \\p1', icon: Box, badge: '3D' },
  { id: 'karaoke_leadin', label: 'Auto Karaoke Lead-in', desc: 'Join gaps & add \\k shift', icon: Link2, badge: 'Lua' },
  { id: 'edgeblur', label: 'Add Edgeblur (\\be)', desc: 'Apply \\be1–10 glow blur', icon: Droplets, badge: 'Lua' },
  { id: 'fullwidth', label: 'Make Fullwidth', desc: 'ASCII → JIS fullwidth text', icon: Languages, badge: 'Lua' },
  { id: 'select_overlaps', label: 'Select Overlaps', desc: 'Detect colliding dialogues', icon: AlertTriangle, badge: 'QC' },
  { id: 'strip_tags', label: 'Strip / Clean Tags', desc: 'Selective ASS tag removal', icon: Eraser },
  { id: 'lead_gap_snap', label: 'Lead-in / Gap Snap', desc: 'Timing Post-Processor', icon: Clock },
  { id: 'overlap_resolver', label: 'Overlap Resolver', desc: 'Trim colliding end times', icon: Scissors },
  { id: 'karaoke_words', label: 'Karaoke \\k Timing', desc: 'Split duration per word', icon: Music },
  { id: 'cps_fixer', label: 'CPS Speed Fixer', desc: 'Extend fast lines safely', icon: Gauge },
  { id: 'smart_line_break', label: 'Smart Line Break', desc: 'Balanced \\N wrap', icon: WrapText },
  { id: 'fps_convert', label: 'FPS Timing Sync', desc: '23.976 / 25 / 29.97 sync', icon: Film },
  { id: 'custom_macro', label: 'Custom Rule Macro', desc: 'Regex find/replace & tags', icon: Code2 },
];

export function AutomationStudioModal({
  isOpen,
  onClose,
  subtitles,
  activeIndex,
  onApply,
  onJumpToLine
}: AutomationStudioModalProps) {
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_AUTOMATION_CONFIG);
  const [showRaytracer, setShowRaytracer] = useState(false);
  const [savedMacros, setSavedMacros] = useState<CustomMacroRule[]>(() => loadSavedCustomMacros());

  const result = useMemo(
    () => runAutomationMacro(subtitles, activeIndex, config),
    [subtitles, activeIndex, config]
  );

  if (!isOpen) return null;

  const updateCustomRule = (patch: Partial<CustomMacroRule>) => {
    setConfig((prev) => ({ ...prev, customRule: { ...prev.customRule, ...patch } }));
  };

  const updateTemplater = (patch: Partial<AutomationConfig['templater']>) => {
    setConfig((prev) => ({ ...prev, templater: { ...prev.templater, ...patch } }));
  };

  const handleSaveCustomMacro = () => {
    const cleanName = config.customRule.name.trim() || `Macro ${savedMacros.length + 1}`;
    const entry: CustomMacroRule = {
      ...config.customRule,
      id: `macro-${Date.now()}`,
      name: cleanName,
    };
    const next = [entry, ...savedMacros].slice(0, 20);
    setSavedMacros(next);
    saveCustomMacros(next);
  };

  const handleDeleteCustomMacro = (id: string) => {
    const next = savedMacros.filter((m) => m.id !== id);
    setSavedMacros(next);
    saveCustomMacros(next);
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] bg-[#0b0e14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#090c12] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/25 to-cyan-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
              <Wand2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Aegisub Automation Studio
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                15 built-in Auto4 macros: Clean Tags v1.301, Karaoke Templater, Lead-in, Fullwidth, Overlaps &amp; more
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Macro List */}
          <div className="md:w-64 bg-[#090c12] border-b md:border-b-0 md:border-r border-white/[0.06] p-2.5 overflow-x-auto md:overflow-y-auto flex md:flex-col gap-1 shrink-0">
            {MACRO_LIST.map((m) => {
              const Icon = m.icon;
              const selected = m.id === 'raytracer' ? showRaytracer : !showRaytracer && config.macroId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.id === 'raytracer') {
                      setShowRaytracer(true);
                    } else {
                      setShowRaytracer(false);
                      setConfig((prev) => ({ ...prev, macroId: m.id as AutomationMacroId }));
                    }
                  }}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer shrink-0 border ${
                    selected
                      ? 'bg-purple-500/15 border-purple-400/35 text-white'
                      : 'bg-transparent border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-purple-300' : 'text-zinc-500'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold truncate">{m.label}</span>
                      {m.badge && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 shrink-0">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-zinc-500 hidden md:block truncate">{m.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Parameters & Live Diff */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {showRaytracer ? (
              <RaytracerPanel
                subtitles={subtitles}
                onExportAssLines={(lines, summary) => {
                  onApply(lines, summary);
                  onClose();
                }}
              />
            ) : (
              <>
            {/* Scope Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, scope: 'all' }))}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    config.scope === 'all' ? 'bg-purple-500 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  All Lines ({subtitles.length})
                </button>
                <button
                  type="button"
                  disabled={activeIndex === null}
                  onClick={() => setConfig((prev) => ({ ...prev, scope: 'active' }))}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-35 ${
                    config.scope === 'active' ? 'bg-purple-500 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Active Line {activeIndex !== null ? `#${activeIndex + 1}` : ''}
                </button>
              </div>
              <span className="text-xs font-medium text-cyan-300">{result.summary}</span>
            </div>

            {/* Future Windy Blur */}
            {config.macroId === 'future_windy_blur' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">
                  jfs ka classic karaoke effect: Layer 1 fade-in/out base line + Layer 2 wind-blown <code className="text-cyan-300">\be1\move</code> ghost trail fan.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Fan Spread (±j)</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={config.windySpread}
                      onChange={(e) => setConfig((p) => ({ ...p, windySpread: Number(e.target.value) || 6 }))}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Wind Distance (px)</span>
                    <input
                      type="number"
                      min={8}
                      max={120}
                      value={config.windyDistance}
                      onChange={(e) => setConfig((p) => ({ ...p, windyDistance: Number(e.target.value) || 30 }))}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Angle Step (°)</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={config.windyAngleStep}
                      onChange={(e) => setConfig((p) => ({ ...p, windyAngleStep: Number(e.target.value) || 4 }))}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Base BGR Hex</span>
                    <input
                      type="text"
                      maxLength={6}
                      value={config.windyBaseColorBgr}
                      onChange={(e) => setConfig((p) => ({ ...p, windyBaseColorBgr: e.target.value }))}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-cyan-200 uppercase"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Clean Tags */}
            {config.macroId === 'clean_tags' && (
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 text-xs text-zinc-300 space-y-1.5">
                <p className="font-semibold text-white">Aegisub Clean Tags (ai-chan port)</p>
                <p className="text-zinc-400 leading-relaxed">
                  Khali <code className="text-cyan-300">{`{}`}</code> blocks hatata hai, lagatar <code className="text-cyan-300">{`{...}{...}`}</code> blocks ko merge karta hai, aur duplicate override tags mein sirf final active value rakhta hai (<code className="text-cyan-300">\t</code> aur <code className="text-cyan-300">\k</code> safe rehte hain).
                </p>
              </div>
            )}

            {/* Karaoke Auto Lead-in */}
            {config.macroId === 'karaoke_leadin' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">
                  Do lines ke beech ka gap khatam karke pichhli line ke end se agli line ko jorta hai aur <code className="text-cyan-300">{`{\\k<cs>}`}</code> lead-in tag add karta hai.
                </p>
                <label className="block space-y-1 max-w-xs">
                  <span className="text-[11px] text-zinc-400 font-semibold">Max gap to join (ms)</span>
                  <input
                    type="number"
                    min={100}
                    max={30000}
                    step={100}
                    value={config.leadInMaxGapMs}
                    onChange={(e) => setConfig((p) => ({ ...p, leadInMaxGapMs: Number(e.target.value) || 5000 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
              </div>
            )}

            {/* Edgeblur */}
            {config.macroId === 'edgeblur' && (
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-zinc-200">
                  <span className="text-zinc-400 font-semibold">Strength (\\be):</span>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={config.edgeblurValue}
                    onChange={(e) => setConfig((p) => ({ ...p, edgeblurValue: Number(e.target.value) }))}
                    className="accent-cyan-400 w-32"
                  />
                  <span className="font-mono font-bold text-cyan-300">{`{\\be${config.edgeblurValue}}`}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.edgeblurDedupe}
                    onChange={(e) => setConfig((p) => ({ ...p, edgeblurDedupe: e.target.checked }))}
                    className="accent-purple-400"
                  />
                  Replace existing \\be tag (don&apos;t duplicate)
                </label>
              </div>
            )}

            {/* Fullwidth */}
            {config.macroId === 'fullwidth' && (
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 text-xs text-zinc-300 space-y-1">
                <p className="font-semibold text-white">Halfwidth ASCII → JIS Fullwidth</p>
                <p className="text-zinc-400">
                  Example: <span className="font-mono text-rose-300">Hello 123!</span> →{' '}
                  <span className="font-mono text-emerald-300">Ｈｅｌｌｏ １２３！</span> (ASS override tags <code className="text-cyan-300">{`{...}`}</code> bilkul untouched rahenge).
                </p>
              </div>
            )}

            {/* Select Overlaps */}
            {config.macroId === 'select_overlaps' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-zinc-400">
                    Jo lines kisi active line ke khatam hone se pehle start hoti hain unhein detect karta hai.
                  </p>
                  {result.overlaps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, macroId: 'overlap_resolver' }))}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      Fix All in Overlap Resolver
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#060910] divide-y divide-white/[0.05]">
                  {result.overlaps.length === 0 ? (
                    <div className="p-6 text-center text-xs text-emerald-400">
                      Koi overlapping line nahi mili! Timing clean hai.
                    </div>
                  ) : (
                    result.overlaps.map((ov, i) => (
                      <div key={`${ov.lineIndex}-${i}`} className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="text-amber-300 font-bold">Line #{ov.lineIndex + 1}</span>
                            <span className="text-zinc-500">overlaps #{ov.overlapsWithIndex + 1} by</span>
                            <span className="text-rose-300 font-bold">{ov.overlapMs}ms</span>
                            <span className="text-zinc-500">({formatTime(ov.start)} → {formatTime(ov.end)})</span>
                          </div>
                          <p className="text-zinc-300 truncate">{stripASSTags(ov.text) || '(empty)'}</p>
                        </div>
                        {onJumpToLine && (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToLine(ov.lineIndex);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-200 text-[11px] font-semibold shrink-0 cursor-pointer"
                          >
                            Jump
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Karaoke Templater */}
            {config.macroId === 'kara_templater' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(KARAOKE_TEMPLATE_PRESETS) as Array<keyof typeof KARAOKE_TEMPLATE_PRESETS>).map((key) => {
                    const preset = KARAOKE_TEMPLATE_PRESETS[key];
                    const active = config.templater.preset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateTemplater({ preset: key, ...preset.config })}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                            : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:text-white'
                        }`}
                        title={preset.desc}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Mode</span>
                    <select
                      value={config.templater.mode}
                      onChange={(e) => updateTemplater({ mode: e.target.value as KaraokeTemplateMode, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="syl">syl (Per syllable)</option>
                      <option value="char">char (Per letter)</option>
                      <option value="line">line (Whole line)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Retime</span>
                    <select
                      value={config.templater.retimeMode}
                      onChange={(e) => updateTemplater({ retimeMode: e.target.value as KaraokeRetimeMode, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="syl">syl</option>
                      <option value="sylpct">sylpct (%)</option>
                      <option value="start2syl">start2syl</option>
                      <option value="syl2end">syl2end</option>
                      <option value="presyl">presyl</option>
                      <option value="postsyl">postsyl</option>
                      <option value="line">line</option>
                      <option value="preline">preline</option>
                      <option value="postline">postline</option>
                      <option value="abs">abs (ms)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Layer</span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={config.templater.layer}
                      onChange={(e) => updateTemplater({ layer: Number(e.target.value) || 0, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Loops ($j)</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={config.templater.loops}
                      onChange={(e) => updateTemplater({ loops: Number(e.target.value) || 1, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">Start offset (ms)</span>
                    <input
                      type="number"
                      step={10}
                      value={config.templater.retimeStartOffsetMs}
                      onChange={(e) => updateTemplater({ retimeStartOffsetMs: Number(e.target.value) || 0, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10.5px] text-zinc-400 font-semibold">End offset (ms)</span>
                    <input
                      type="number"
                      step={10}
                      value={config.templater.retimeEndOffsetMs}
                      onChange={(e) => updateTemplater({ retimeEndOffsetMs: Number(e.target.value) || 0, preset: 'custom' })}
                      className="w-full bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10.5px] text-zinc-400 font-semibold">
                    Template Tags (vars: <code className="text-cyan-300">$sdur $dur $skdur $sstart $send $i $j $maxj $syln $text $pretext $posttext</code>)
                  </span>
                  <input
                    type="text"
                    value={config.templater.templateText}
                    onChange={(e) => updateTemplater({ templateText: e.target.value, preset: 'custom' })}
                    className="w-full bg-[#0c111d] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-cyan-200"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.templater.noBlank}
                      onChange={(e) => updateTemplater({ noBlank: e.target.checked })}
                      className="accent-purple-400"
                    />
                    noblank
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.templater.keepText}
                      onChange={(e) => updateTemplater({ keepText: e.target.checked })}
                      className="accent-purple-400"
                    />
                    Include syllable text
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.templater.keepOriginalLine}
                      onChange={(e) => updateTemplater({ keepOriginalLine: e.target.checked })}
                      className="accent-purple-400"
                    />
                    Keep original karaoke line
                  </label>
                </div>
              </div>
            )}

            {/* Existing Macro Controls */}
            {config.macroId === 'lead_gap_snap' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Lead-in (ms)</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={10}
                    value={config.leadInMs}
                    onChange={(e) => setConfig((p) => ({ ...p, leadInMs: Number(e.target.value) || 0 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Lead-out (ms)</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={10}
                    value={config.leadOutMs}
                    onChange={(e) => setConfig((p) => ({ ...p, leadOutMs: Number(e.target.value) || 0 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Snap Gaps ≤ (ms)</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={20}
                    value={config.gapSnapMs}
                    onChange={(e) => setConfig((p) => ({ ...p, gapSnapMs: Number(e.target.value) || 0 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
              </div>
            )}

            {config.macroId === 'overlap_resolver' && (
              <p className="text-xs text-zinc-300 bg-white/[0.03] border border-white/[0.07] rounded-xl p-3">
                Agar kisi line ka end time agli line ke start time se aage nikal raha hai, toh ye macro use safe trim kar dega.
              </p>
            )}

            {config.macroId === 'karaoke_words' && (
              <div className="flex flex-wrap items-center gap-2">
                {(['kf', 'k', 'ko'] as const).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, karaokeTag: tag }))}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer ${
                      config.karaokeTag === tag
                        ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {`\\${tag}`} {tag === 'kf' ? '(Smooth Fill)' : tag === 'k' ? '(Hard Highlight)' : '(Outline)'}
                  </button>
                ))}
              </div>
            )}

            {config.macroId === 'cps_fixer' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Max Target CPS</span>
                  <input
                    type="number"
                    min={8}
                    max={35}
                    value={config.targetCps}
                    onChange={(e) => setConfig((p) => ({ ...p, targetCps: Number(e.target.value) || 17 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Max Extend (sec)</span>
                  <input
                    type="number"
                    min={0.2}
                    max={6}
                    step={0.2}
                    value={config.maxExtendSec}
                    onChange={(e) => setConfig((p) => ({ ...p, maxExtendSec: Number(e.target.value) || 2 }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </label>
              </div>
            )}

            {config.macroId === 'smart_line_break' && (
              <label className="block space-y-1 max-w-xs">
                <span className="text-[11px] text-zinc-400 font-semibold">Wrap lines longer than (chars)</span>
                <input
                  type="number"
                  min={18}
                  max={90}
                  value={config.maxLineChars}
                  onChange={(e) => setConfig((p) => ({ ...p, maxLineChars: Number(e.target.value) || 42 }))}
                  className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                />
              </label>
            )}

            {config.macroId === 'strip_tags' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    ['allTags', 'All {...} Tags'],
                    ['pos', 'Position / Move'],
                    ['fade', 'Fade (\\fad)'],
                    ['colors', 'Colors / Alpha'],
                    ['animation', 'Transform (\\t)'],
                    ['karaoke', 'Karaoke (\\k)'],
                    ['normalizeBreaks', 'Fix \\n → \\N'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs text-zinc-200 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={config.stripOptions[key]}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          stripOptions: { ...p.stripOptions, [key]: e.target.checked },
                        }))
                      }
                      className="accent-purple-400"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}

            {config.macroId === 'fps_convert' && (
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Source FPS</span>
                  <select
                    value={config.sourceFps}
                    onChange={(e) => setConfig((p) => ({ ...p, sourceFps: Number(e.target.value) }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  >
                    <option value={23.976}>23.976 fps (NTSC Film)</option>
                    <option value={24}>24 fps</option>
                    <option value={25}>25 fps (PAL)</option>
                    <option value={29.97}>29.97 fps</option>
                    <option value={30}>30 fps</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400 font-semibold">Target FPS</span>
                  <select
                    value={config.targetFps}
                    onChange={(e) => setConfig((p) => ({ ...p, targetFps: Number(e.target.value) }))}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  >
                    <option value={23.976}>23.976 fps (NTSC Film)</option>
                    <option value={24}>24 fps</option>
                    <option value={25}>25 fps (PAL)</option>
                    <option value={29.97}>29.97 fps</option>
                    <option value={30}>30 fps</option>
                  </select>
                </label>
              </div>
            )}

            {config.macroId === 'custom_macro' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Macro name"
                    value={config.customRule.name}
                    onChange={(e) => updateCustomRule({ name: e.target.value })}
                    className="bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Style filter (optional)"
                      value={config.customRule.styleFilter}
                      onChange={(e) => updateCustomRule({ styleFilter: e.target.value })}
                      className="flex-1 bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Actor filter"
                      value={config.customRule.actorFilter}
                      onChange={(e) => updateCustomRule({ actorFilter: e.target.value })}
                      className="flex-1 bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Match text or regex (optional)"
                    value={config.customRule.matchPattern}
                    onChange={(e) => updateCustomRule({ matchPattern: e.target.value })}
                    className="bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                  <input
                    type="text"
                    placeholder="Replace with (optional)"
                    value={config.customRule.replaceWith}
                    onChange={(e) => updateCustomRule({ replaceWith: e.target.value })}
                    className="bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                  <input
                    type="text"
                    placeholder="Prefix ASS tag e.g. {\i1}"
                    value={config.customRule.prefixTag}
                    onChange={(e) => updateCustomRule({ prefixTag: e.target.value })}
                    className="bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-cyan-200"
                  />
                  <input
                    type="text"
                    placeholder="Suffix ASS tag e.g. {\i0}"
                    value={config.customRule.suffixTag}
                    onChange={(e) => updateCustomRule({ suffixTag: e.target.value })}
                    className="bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-cyan-200"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-zinc-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.customRule.isRegex}
                        onChange={(e) => updateCustomRule({ isRegex: e.target.checked })}
                        className="accent-purple-400"
                      />
                      Regex
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.customRule.caseSensitive}
                        onChange={(e) => updateCustomRule({ caseSensitive: e.target.checked })}
                        className="accent-purple-400"
                      />
                      Case sensitive
                    </label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCustomRule({ ...DEFAULT_CUSTOM_RULE })}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCustomMacro}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3 h-3" />
                      Save Preset
                    </button>
                  </div>
                </div>

                {savedMacros.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {savedMacros.map((macro) => (
                      <div
                        key={macro.id}
                        className="flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-lg pl-2.5 pr-1 py-1 text-[11px]"
                      >
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, customRule: { ...macro } }))}
                          className="text-zinc-200 hover:text-cyan-300 cursor-pointer"
                        >
                          {macro.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomMacro(macro.id)}
                          className="p-0.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Diff Preview (hidden for Select Overlaps inspector) */}
            {config.macroId !== 'select_overlaps' && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Live Diff Preview ({Math.min(result.diffs.length, 40)} / {result.diffs.length})
                </h4>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#060910] divide-y divide-white/[0.05]">
                  {result.diffs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-500">
                      Is macro se abhi koi line change nahi hogi.
                    </div>
                  ) : (
                    result.diffs.slice(0, 40).map((diff) => {
                      const timeChanged =
                        Math.abs(diff.beforeStart - diff.afterStart) >= 0.005 ||
                        Math.abs(diff.beforeEnd - diff.afterEnd) >= 0.005;
                      const textChanged = diff.beforeText !== diff.afterText;
                      return (
                        <div key={diff.id} className="px-3 py-2 text-[11px] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-purple-300">Line #{diff.index + 1}</span>
                            <span className="text-[10px] text-zinc-500">{diff.reason}</span>
                          </div>
                          {timeChanged && (
                            <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
                              <span className="text-rose-300/80 line-through">
                                {formatTime(diff.beforeStart)} → {formatTime(diff.beforeEnd)}
                              </span>
                              <ArrowRight className="w-3 h-3 text-zinc-500" />
                              <span className="text-emerald-300">
                                {formatTime(diff.afterStart)} → {formatTime(diff.afterEnd)}
                              </span>
                            </div>
                          )}
                          {textChanged && (
                            <div className="space-y-0.5 font-mono text-[10.5px] break-all">
                              <div className="text-rose-300/75 line-through">{diff.beforeText}</div>
                              <div className="text-emerald-300">{diff.afterText}</div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#090c12] border-t border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-zinc-500">Undo button se kabhi bhi revert kar sakte ho.</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
            {!showRaytracer && config.macroId !== 'select_overlaps' && (
              <button
                type="button"
                disabled={result.diffs.length === 0}
                onClick={() => {
                  onApply(result.nextSubtitles, result.summary);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Check className="w-4 h-4" />
                <span>Apply ({result.diffs.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
