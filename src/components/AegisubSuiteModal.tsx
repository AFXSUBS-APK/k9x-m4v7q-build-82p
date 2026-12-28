import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  X,
  Download,
  Upload,
  Maximize2,
  SlidersHorizontal,
  Keyboard,
  Grid,
  Check,
  Copy,
  RotateCcw,
  Search,
  Play,
  Clock,
  Wrench,
  Globe,
  ClipboardPaste,
  Type,
  Filter,
  Music,
  SpellCheck2,
} from 'lucide-react';
import { SpellcheckerPanel } from './SpellcheckerPanel';
import { ASSStyle, Subtitle } from '../lib/subtitleUtils';
import {
  EXTRA_SUBTITLE_FORMATS,
  ExtraSubtitleFormatId,
  downloadFormatArtifact,
  exportEBU3264,
  exportEncore,
  exportMicroDVD,
  exportPlainText,
  exportSSA,
  exportTTXT,
  exportTranStation,
  exportWebVTT,
  importEBU3264,
  importEncore,
  importMicroDVD,
  importPlainText,
  importSSA,
  importTTXT,
  importTranStation,
  importWebVTT,
} from '../lib/aegisubFormats';
import {
  RESAMPLE_COLOR_MATRICES,
  ResampleARMode,
  ResampleColorMatrix,
  resampleResolution,
  runFixStylesFilter,
  transformFramerate,
} from '../lib/aegisubResampler';
import {
  AegisubHotkeyMap,
  DEFAULT_AEGISUB_MENUS,
  DEFAULT_AEGISUB_TOOLBARS,
  cleanMenuLabel,
  eventToAegisubKey,
  findHotkeyForCommand,
  resetCustomHotkeys,
  saveCustomHotkeys,
} from '../lib/aegisubConfig';
import {
  AEGISUB_COMMAND_ICON_MAP,
  AEGISUB_ICON_NAMES,
  getAegisubIcon,
} from '../lib/aegisubIcons';
import {
  AEGISUB_LOCALES,
  ParsedPoCatalog,
  getSavedLocaleCode,
  loadAegisubLocale,
  saveLocaleCode,
  translateAegisubText,
} from '../lib/aegisubLocale';
import {
  PASTE_OVER_PRESETS,
  PasteOverFields,
  SelectionField,
  applyPasteOver,
  collectProjectFonts,
  copyKaraokeTiming,
  runTimingProcessor,
  selectSubtitlesByQuery,
} from '../lib/aegisubTools';

export type SuiteTab = 'formats' | 'resample' | 'timing' | 'filters' | 'spellcheck' | 'tools' | 'locales' | 'hotkeys' | 'icons';

interface AegisubSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  assHeader: string;
  styles: ASSStyle[];
  subtitles: Subtitle[];
  playResX: number;
  playResY: number;
  hotkeys: AegisubHotkeyMap;
  onUpdateHotkeys: (next: AegisubHotkeyMap) => void;
  onApplyResample: (next: {
    styles: ASSStyle[];
    subtitles: Subtitle[];
    playResX: number;
    playResY: number;
    ycbcrMatrix?: ResampleColorMatrix;
  }) => void;
  onApplySubtitles: (nextSubs: Subtitle[], summary: string) => void;
  onImportProjectData: (data: {
    subtitles: Subtitle[];
    styles?: ASSStyle[];
    playResX?: number;
    playResY?: number;
    label: string;
  }) => void;
  onExecuteCommand: (command: string) => boolean;
  onJumpToSubtitle?: (index: number) => void;
  initialTab?: SuiteTab;
}

const RES_PRESETS = [
  { label: 'SD 640×480', x: 640, y: 480 },
  { label: 'HD 1280×720', x: 1280, y: 720 },
  { label: 'FHD 1920×1080', x: 1920, y: 1080 },
  { label: 'QHD 2560×1440', x: 2560, y: 1440 },
  { label: 'UHD 3840×2160', x: 3840, y: 2160 },
  { label: 'Vertical 1080×1920', x: 1080, y: 1920 },
];

const FPS_PRESETS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];

export function AegisubSuiteModal({
  isOpen,
  onClose,
  projectName,
  assHeader,
  styles,
  subtitles,
  playResX,
  playResY,
  hotkeys,
  onUpdateHotkeys,
  onApplyResample,
  onApplySubtitles,
  onImportProjectData,
  onExecuteCommand,
  onJumpToSubtitle,
  initialTab,
}: AegisubSuiteModalProps) {
  const [tab, setTab] = useState<SuiteTab>(initialTab || 'formats');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen && initialTab) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Formats tab state
  const [selectedFormat, setSelectedFormat] = useState<ExtraSubtitleFormatId>('ssa');
  const [formatFps, setFormatFps] = useState<number>(23.976);
  const [txtIncludeActors, setTxtIncludeActors] = useState(true);
  const [txtStripTags, setTxtStripTags] = useState(true);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Resample tab state
  const [destX, setDestX] = useState<number>(1920);
  const [destY, setDestY] = useState<number>(1080);
  const [arMode, setArMode] = useState<ResampleARMode>(ResampleARMode.AddBorder);
  const [margins, setMargins] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [srcMatrix, setSrcMatrix] = useState<ResampleColorMatrix>('TV.601');
  const [dstMatrix, setDstMatrix] = useState<ResampleColorMatrix>('TV.709');

  // Export filters state
  const [fallbackStyle, setFallbackStyle] = useState<string>(styles[0]?.name || 'Default');
  const [inFps, setInFps] = useState<number>(23.976);
  const [outFps, setOutFps] = useState<number>(25);
  const [reverseFps, setReverseFps] = useState<boolean>(false);

  // Hotkeys & Menus state
  const [hotkeySubTab, setHotkeySubTab] = useState<'hotkeys' | 'toolbars' | 'menus'>('hotkeys');
  const [hotkeyCtx, setHotkeyCtx] = useState<string>('Default');
  const [hotkeyQuery, setHotkeyQuery] = useState('');
  const [recordingCmd, setRecordingCmd] = useState<{ ctx: string; cmd: string } | null>(null);
  const [selectedToolbar, setSelectedToolbar] = useState<string>('main');
  const [selectedMenuKey, setSelectedMenuKey] = useState<string>('main/file');

  // Icon browser state
  const [iconQuery, setIconQuery] = useState('');
  const [iconSize, setIconSize] = useState<16 | 24 | 32 | 48 | 64>(32);

  // Timing Processor state (dialog_timing_processor.cpp)
  const [tpLeadInEnabled, setTpLeadInEnabled] = useState(true);
  const [tpLeadInMs, setTpLeadInMs] = useState(60);
  const [tpLeadOutEnabled, setTpLeadOutEnabled] = useState(true);
  const [tpLeadOutMs, setTpLeadOutMs] = useState(120);
  const [tpAdjEnabled, setTpAdjEnabled] = useState(true);
  const [tpAdjGapMs, setTpAdjGapMs] = useState(300);
  const [tpAdjOverlapMs, setTpAdjOverlapMs] = useState(50);
  const [tpAdjBias, setTpAdjBias] = useState(80);
  const [tpAllowedStyles, setTpAllowedStyles] = useState<string[]>([]);

  // Pro Tools state
  const [toolSubTab, setToolSubTab] = useState<'kanji' | 'paste' | 'fonts' | 'select'>('kanji');
  const [kanjiSource, setKanjiSource] = useState('{\\kf30}a{\\kf30}ri{\\kf25}ga{\\kf45}to{\\kf35}u');
  const [kanjiDest, setKanjiDest] = useState('ありがとう');
  const [pasteSourceIdx, setPasteSourceIdx] = useState(0);
  const [pasteTargetIdx, setPasteTargetIdx] = useState(1);
  const [pasteFields, setPasteFields] = useState<PasteOverFields>(PASTE_OVER_PRESETS.times);
  const [selPattern, setSelPattern] = useState('');
  const [selField, setSelField] = useState<SelectionField>('text');
  const [selRegex, setSelRegex] = useState(false);
  const [selCase, setSelCase] = useState(false);
  const [selInvert, setSelInvert] = useState(false);

  // Locales (.po) state
  const [localeCode, setLocaleCode] = useState<string>(() => getSavedLocaleCode());
  const [localeCatalog, setLocaleCatalog] = useState<ParsedPoCatalog | null>(null);
  const [localeLoading, setLocaleLoading] = useState(false);
  const [localeQuery, setLocaleQuery] = useState('');

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  React.useEffect(() => {
    if (!isOpen || !localeCode || localeCode === 'en') {
      if (localeCode === 'en') setLocaleCatalog(null);
      return;
    }
    let cancelled = false;
    setLocaleLoading(true);
    loadAegisubLocale(localeCode)
      .then((cat) => {
        if (!cancelled) setLocaleCatalog(cat);
      })
      .catch(() => {
        if (!cancelled) flash('err', `Could not load ${localeCode}.po`);
      })
      .finally(() => {
        if (!cancelled) setLocaleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, localeCode]);

  const flash = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => setStatusMsg(null), 3500);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  // Format preview
  const formatDescriptor =
    EXTRA_SUBTITLE_FORMATS.find((f) => f.id === selectedFormat) || EXTRA_SUBTITLE_FORMATS[0];

  const formatPreview = useMemo(() => {
    const sample = subtitles.slice(0, 12);
    switch (selectedFormat) {
      case 'ssa':
        return exportSSA(assHeader, styles, sample, playResX, playResY);
      case 'microdvd':
        return exportMicroDVD(sample, formatFps);
      case 'ttxt':
        return exportTTXT(sample);
      case 'transtation':
        return exportTranStation(sample, styles, formatFps);
      case 'encore':
        return exportEncore(sample, formatFps);
      case 'txt':
        return exportPlainText(sample, txtIncludeActors, txtStripTags);
      case 'vtt':
        return exportWebVTT(sample, txtStripTags);
      case 'ebu3264': {
        const bytes = exportEBU3264(sample, styles, { fps: formatFps });
        const hexPreview = Array.from(bytes.slice(0, 64))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join(' ');
        return `Binary EBU Tech 3264 (.stl)\nTotal size: ${bytes.length} bytes (1024 B GSI header + ${sample.length} × 128 B TTI blocks)\n\nGSI header hex (first 64 bytes):\n${hexPreview}`;
      }
      default:
        return '';
    }
  }, [selectedFormat, subtitles, styles, assHeader, playResX, playResY, formatFps, txtIncludeActors, txtStripTags]);

  const handleExportFormat = () => {
    const baseName = projectName.replace(/\.[^.]+$/, '') || 'subtitles';
    const filename = `${baseName}.${formatDescriptor.extension}`;
    if (selectedFormat === 'ebu3264') {
      const bin = exportEBU3264(subtitles, styles, { fps: formatFps, programmeTitle: baseName });
      downloadFormatArtifact(filename, bin, formatDescriptor.mimeType);
    } else if (selectedFormat === 'ssa') {
      downloadFormatArtifact(
        filename,
        exportSSA(assHeader, styles, subtitles, playResX, playResY),
        formatDescriptor.mimeType
      );
    } else if (selectedFormat === 'microdvd') {
      downloadFormatArtifact(filename, exportMicroDVD(subtitles, formatFps), formatDescriptor.mimeType);
    } else if (selectedFormat === 'ttxt') {
      downloadFormatArtifact(filename, exportTTXT(subtitles), formatDescriptor.mimeType);
    } else if (selectedFormat === 'transtation') {
      downloadFormatArtifact(
        filename,
        exportTranStation(subtitles, styles, formatFps),
        formatDescriptor.mimeType
      );
    } else if (selectedFormat === 'encore') {
      downloadFormatArtifact(filename, exportEncore(subtitles, formatFps), formatDescriptor.mimeType);
    } else if (selectedFormat === 'vtt') {
      downloadFormatArtifact(filename, exportWebVTT(subtitles, txtStripTags), formatDescriptor.mimeType);
    } else {
      downloadFormatArtifact(
        filename,
        exportPlainText(subtitles, txtIncludeActors, txtStripTags),
        formatDescriptor.mimeType
      );
    }
    flash('ok', `Exported ${filename}`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.stl')) {
        const buf = await file.arrayBuffer();
        const res = importEBU3264(buf);
        onImportProjectData({ subtitles: res.subtitles, label: `EBU-3264 (${res.fps} fps)` });
        flash('ok', `Imported ${res.subtitles.length} lines from ${file.name}`);
        return;
      }
      const text = await file.text();
      if (lower.endsWith('.ssa')) {
        const res = importSSA(text);
        onImportProjectData({
          subtitles: res.subtitles,
          styles: res.styles.length ? res.styles : undefined,
          playResX: res.playResX,
          playResY: res.playResY,
          label: 'SSA v4.00',
        });
        flash('ok', `Imported ${res.subtitles.length} lines & ${res.styles.length} styles from SSA`);
      } else if (lower.endsWith('.sub')) {
        const res = importMicroDVD(text, formatFps);
        onImportProjectData({ subtitles: res.subtitles, label: `MicroDVD (${res.detectedFps} fps)` });
        flash('ok', `Imported ${res.subtitles.length} lines (${res.detectedFps} fps)`);
      } else if (lower.endsWith('.ttxt') || text.includes('<TextStream')) {
        const subs = importTTXT(text);
        onImportProjectData({ subtitles: subs, label: 'MPEG-4 TTXT' });
        flash('ok', `Imported ${subs.length} lines from TTXT`);
      } else if (text.includes('SUB[')) {
        const subs = importTranStation(text, formatFps);
        onImportProjectData({ subtitles: subs, label: 'TranStation' });
        flash('ok', `Imported ${subs.length} lines from TranStation`);
      } else if (/^\s*\d+\s+\d{2}:\d{2}:\d{2}[:;]\d{2}\s+\d{2}:\d{2}:\d{2}[:;]\d{2}/m.test(text)) {
        const subs = importEncore(text, formatFps);
        onImportProjectData({ subtitles: subs, label: 'Adobe Encore' });
        flash('ok', `Imported ${subs.length} lines from Encore`);
      } else if (lower.endsWith('.vtt') || /^WEBVTT/i.test(text.trim())) {
        const subs = importWebVTT(text);
        onImportProjectData({ subtitles: subs, label: 'WebVTT' });
        flash('ok', `Imported ${subs.length} lines from WebVTT`);
      } else {
        const subs = importPlainText(text);
        onImportProjectData({ subtitles: subs, label: 'Plain Text' });
        flash('ok', `Imported ${subs.length} lines from plain text`);
      }
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'File import failed');
    }
  };

  // Resample preview
  const resamplePreview = useMemo(() => {
    return resampleResolution(styles, subtitles, {
      sourceX: playResX,
      sourceY: playResY,
      destX: Math.max(16, destX),
      destY: Math.max(16, destY),
      arMode,
      margins,
      sourceMatrix: srcMatrix,
      destMatrix: dstMatrix,
    });
  }, [styles, subtitles, playResX, playResY, destX, destY, arMode, margins, srcMatrix, dstMatrix]);

  // Fix styles preview
  const fixStylesPreview = useMemo(
    () => runFixStylesFilter(styles, subtitles, fallbackStyle || 'Default'),
    [styles, subtitles, fallbackStyle]
  );

  // Framerate transform preview
  const fpsPreview = useMemo(
    () => transformFramerate(subtitles, inFps, outFps, reverseFps),
    [subtitles, inFps, outFps, reverseFps]
  );

  // Hotkey contexts & filtered entries
  const hotkeyContexts = Object.keys(hotkeys);
  const filteredHotkeys = useMemo(() => {
    const entries = Object.entries(hotkeys[hotkeyCtx] || {});
    const q = hotkeyQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      ([cmd, keys]) =>
        cmd.toLowerCase().includes(q) || keys.some((k) => k.toLowerCase().includes(q))
    );
  }, [hotkeys, hotkeyCtx, hotkeyQuery]);

  // Filtered icons
  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    if (!q) return AEGISUB_ICON_NAMES;
    return AEGISUB_ICON_NAMES.filter((name) => name.toLowerCase().includes(q));
  }, [iconQuery]);

  // Timing Processor preview
  const timingPreview = useMemo(
    () =>
      runTimingProcessor(subtitles, {
        enableLeadIn: tpLeadInEnabled,
        leadInMs: tpLeadInMs,
        enableLeadOut: tpLeadOutEnabled,
        leadOutMs: tpLeadOutMs,
        enableAdjacent: tpAdjEnabled,
        adjGapMs: tpAdjGapMs,
        adjOverlapMs: tpAdjOverlapMs,
        adjBiasPercent: tpAdjBias,
        enableKeyframes: false,
        kfBeforeStartMs: 120,
        kfAfterStartMs: 120,
        kfBeforeEndMs: 120,
        kfAfterEndMs: 120,
        keyframes: [],
        fps: formatFps,
        allowedStyles: tpAllowedStyles,
      }),
    [
      subtitles,
      tpLeadInEnabled,
      tpLeadInMs,
      tpLeadOutEnabled,
      tpLeadOutMs,
      tpAdjEnabled,
      tpAdjGapMs,
      tpAdjOverlapMs,
      tpAdjBias,
      tpAllowedStyles,
      formatFps,
    ]
  );

  // Fonts Collector report
  const fontsReport = useMemo(() => collectProjectFonts(styles, subtitles), [styles, subtitles]);

  // Kanji copy preview
  const kanjiResult = useMemo(() => copyKaraokeTiming(kanjiSource, kanjiDest), [kanjiSource, kanjiDest]);

  // Line selection preview
  const selectionPreview = useMemo(
    () =>
      selectSubtitlesByQuery(subtitles, {
        pattern: selPattern,
        field: selField,
        useRegex: selRegex,
        caseSensitive: selCase,
        invert: selInvert,
      }),
    [subtitles, selPattern, selField, selRegex, selCase, selInvert]
  );

  // Locale filtered strings
  const filteredPoEntries = useMemo(() => {
    if (!localeCatalog) return [];
    const arr = Array.from(localeCatalog.entries.entries());
    const q = localeQuery.trim().toLowerCase();
    if (!q) return arr.slice(0, 120);
    return arr
      .filter(([k, v]) => k.toLowerCase().includes(q) || v.toLowerCase().includes(q))
      .slice(0, 120);
  }, [localeCatalog, localeQuery]);

  if (!isOpen) return null;

  const tr = (label: string) => translateAegisubText(localeCatalog, label);

  const tabs: Array<{ id: SuiteTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'formats', label: tr('Export'), icon: Download },
    { id: 'resample', label: tr('Resample Resolution'), icon: Maximize2 },
    { id: 'timing', label: tr('Timing Post-Processor'), icon: Clock },
    { id: 'filters', label: 'Export Filters', icon: SlidersHorizontal },
    { id: 'spellcheck', label: tr('Spell Checker'), icon: SpellCheck2 },
    { id: 'tools', label: 'Pro Tools', icon: Wrench },
    { id: 'locales', label: `Languages (${AEGISUB_LOCALES.length})`, icon: Globe },
    { id: 'hotkeys', label: tr('Hotkeys'), icon: Keyboard },
    { id: 'icons', label: 'Icon Pack', icon: Grid },
  ];

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90dvh] bg-[#0b0e14] border border-white/10 rounded-xl shadow-2xl flex flex-col overflow-hidden text-zinc-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (recordingCmd) {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === 'Escape') {
              setRecordingCmd(null);
              return;
            }
            const formatted = eventToAegisubKey(e.nativeEvent);
            if (!formatted) return;
            const next: AegisubHotkeyMap = structuredClone(hotkeys);
            next[recordingCmd.ctx] = next[recordingCmd.ctx] || {};
            next[recordingCmd.ctx][recordingCmd.cmd] = [formatted];
            saveCustomHotkeys(next);
            onUpdateHotkeys(next);
            flash('ok', `Bound ${recordingCmd.cmd} to ${formatted}`);
            setRecordingCmd(null);
          }
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#090c11]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={getAegisubIcon('options_button', 24)}
              alt=""
              className="w-6 h-6 shrink-0"
              draggable={false}
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">Aegisub Studio Suite</h2>
              <p className="text-xs text-zinc-400 truncate tabular-nums">
                {subtitles.length} lines · {styles.length} styles · {playResX}×{playResY}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {statusMsg && (
              <span
                className={`text-xs px-2.5 py-1 rounded-md border ${
                  statusMsg.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {statusMsg.text}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close Aegisub Studio Suite"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-white/10 bg-[#0a0d13] overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-white/12 text-white'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* ---------- TAB 1: EXTRA SUBTITLE FORMATS ---------- */}
          {tab === 'formats' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">Multi-Format Import & Export</h3>
                  <p className="text-xs text-zinc-400">
                    Convert active project using official Aegisub format parsers and writers.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={importInputRef}
                    type="file"
                    accept={Capacitor.isNativePlatform() ? "*/*" : ".ssa,.sub,.ttxt,.stl,.txt,.vtt"}
                    className="hidden"
                    onChange={handleImportFile}
                  />
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import File
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFormat}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export .{formatDescriptor.extension}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  {EXTRA_SUBTITLE_FORMATS.map((fmt) => {
                    const active = selectedFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setSelectedFormat(fmt.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/12 border-cyan-400/40 text-white'
                            : 'bg-white/[0.02] border-white/5 text-zinc-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{fmt.label}</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                          {fmt.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="md:col-span-2 flex flex-col gap-3">
                  {/* Per-format options */}
                  <div className="flex flex-wrap items-center gap-4 px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs">
                    {['microdvd', 'transtation', 'encore', 'ebu3264'].includes(selectedFormat) && (
                      <label className="flex items-center gap-2 text-zinc-300">
                        <span>Framerate</span>
                        <select
                          value={formatFps}
                          onChange={(e) => setFormatFps(Number(e.target.value))}
                          className="bg-[#090c11] border border-white/15 rounded px-2 py-1 text-xs text-white tabular-nums"
                        >
                          {(selectedFormat === 'ebu3264' ? [25, 30] : FPS_PRESETS).map((f) => (
                            <option key={f} value={f}>
                              {f} fps
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {selectedFormat === 'txt' && (
                      <>
                        <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={txtIncludeActors}
                            onChange={(e) => setTxtIncludeActors(e.target.checked)}
                          />
                          Include actor names
                        </label>
                        <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={txtStripTags}
                            onChange={(e) => setTxtStripTags(e.target.checked)}
                          />
                          Strip ASS tags
                        </label>
                      </>
                    )}

                    <div className="ml-auto">
                      <button
                        type="button"
                        onClick={() => copyText('fmt_preview', formatPreview)}
                        className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'fmt_preview' ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedKey === 'fmt_preview' ? 'Copied' : 'Copy Preview'}
                      </button>
                    </div>
                  </div>

                  <pre className="flex-1 min-h-[260px] max-h-[380px] overflow-auto rounded-lg bg-[#06080c] border border-white/10 p-3 text-[11px] leading-relaxed font-mono text-zinc-300 whitespace-pre">
                    {formatPreview || 'No subtitle lines yet.'}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 2: RESOLUTION RESAMPLER ---------- */}
          {tab === 'resample' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={getAegisubIcon('resample_toolbutton', 24)}
                  alt=""
                  className="w-5 h-5"
                  draggable={false}
                />
                <div>
                  <h3 className="text-sm font-semibold text-white">Resolution Resampler</h3>
                  <p className="text-xs text-zinc-400">
                    Scales styles, margins, font sizes, positions, clips, drawings, and YCbCr colors.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3 p-4 rounded-lg bg-white/[0.03] border border-white/10">
                  <div className="text-xs text-zinc-400 tabular-nums">
                    Current: <span className="text-white font-semibold">{playResX} × {playResY}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {RES_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setDestX(p.x);
                          setDestY(p.y);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer tabular-nums ${
                          destX === p.x && destY === p.y
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                            : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Target Width</span>
                      <input
                        type="number"
                        min={16}
                        value={destX}
                        onChange={(e) => setDestX(Number(e.target.value) || 1280)}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-sm text-white tabular-nums"
                      />
                    </label>
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Target Height</span>
                      <input
                        type="number"
                        min={16}
                        value={destY}
                        onChange={(e) => setDestY(Number(e.target.value) || 720)}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-sm text-white tabular-nums"
                      />
                    </label>
                  </div>

                  <label className="text-xs text-zinc-400 space-y-1 block">
                    <span>Aspect Ratio Mode</span>
                    <select
                      value={arMode}
                      onChange={(e) => setArMode(e.target.value as ResampleARMode)}
                      className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={ResampleARMode.AddBorder}>Add Borders (Letterbox/Pillarbox)</option>
                      <option value={ResampleARMode.RemoveBorder}>Remove Borders (Crop)</option>
                      <option value={ResampleARMode.Stretch}>Stretch (Adjust ScaleX)</option>
                      <option value={ResampleARMode.Manual}>Manual Margins</option>
                    </select>
                  </label>

                  {arMode === ResampleARMode.Manual && (
                    <div className="grid grid-cols-4 gap-2">
                      {(['Left', 'Right', 'Top', 'Bottom'] as const).map((lbl, idx) => (
                        <label key={lbl} className="text-[11px] text-zinc-400 space-y-1 block">
                          <span>{lbl}</span>
                          <input
                            type="number"
                            value={margins[idx]}
                            onChange={(e) => {
                              const next = [...margins] as [number, number, number, number];
                              next[idx] = Number(e.target.value) || 0;
                              setMargins(next);
                            }}
                            className="w-full bg-[#090c11] border border-white/15 rounded px-2 py-1 text-xs text-white tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Source Matrix</span>
                      <select
                        value={srcMatrix}
                        onChange={(e) => setSrcMatrix(e.target.value as ResampleColorMatrix)}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2 py-1.5 text-xs text-white"
                      >
                        {RESAMPLE_COLOR_MATRICES.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Destination Matrix</span>
                      <select
                        value={dstMatrix}
                        onChange={(e) => setDstMatrix(e.target.value as ResampleColorMatrix)}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2 py-1.5 text-xs text-white"
                      >
                        {RESAMPLE_COLOR_MATRICES.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="flex flex-col justify-between p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-4">
                  <div className="space-y-3 text-xs">
                    <h4 className="font-semibold text-white">Preview Summary</h4>
                    <div className="grid grid-cols-2 gap-y-2 text-zinc-400 border-t border-white/10 pt-3 tabular-nums">
                      <span>Scale Factor X</span>
                      <span className="text-white text-right font-mono">{resamplePreview.scaleX.toFixed(4)}×</span>
                      <span>Scale Factor Y</span>
                      <span className="text-white text-right font-mono">{resamplePreview.scaleY.toFixed(4)}×</span>
                      <span>Horizontal Stretch</span>
                      <span className="text-white text-right font-mono">{resamplePreview.horizontalStretch.toFixed(4)}×</span>
                      <span>Affected Lines</span>
                      <span className="text-white text-right font-mono">{resamplePreview.changedLines} / {subtitles.length}</span>
                      <span>Color Conversion</span>
                      <span className="text-white text-right">
                        {resamplePreview.ycbcrMatrix ? `${srcMatrix} → ${dstMatrix}` : 'None'}
                      </span>
                    </div>

                    {styles[0] && resamplePreview.styles[0] && (
                      <div className="pt-3 border-t border-white/10 text-zinc-400 tabular-nums">
                        <div className="text-zinc-300 font-medium mb-1">
                          Sample Style: {styles[0].name}
                        </div>
                        <div>
                          Font Size: {styles[0].fontSize} → <span className="text-cyan-300">{resamplePreview.styles[0].fontSize}</span> · Outline: {styles[0].outline} → <span className="text-cyan-300">{resamplePreview.styles[0].outline}</span> · Shadow: {styles[0].shadow} → <span className="text-cyan-300">{resamplePreview.styles[0].shadow}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyResample({
                        styles: resamplePreview.styles,
                        subtitles: resamplePreview.subtitles,
                        playResX: resamplePreview.playResX,
                        playResY: resamplePreview.playResY,
                        ycbcrMatrix: resamplePreview.ycbcrMatrix,
                      });
                      flash('ok', `Resampled project to ${resamplePreview.playResX}×${resamplePreview.playResY}`);
                    }}
                    className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Apply Resample to Project
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB 3: EXPORT FILTERS (FixStyle + Framerate) ---------- */}
          {tab === 'filters' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Fix Styles */}
              <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <img
                      src={getAegisubIcon('style_toolbutton', 24)}
                      alt=""
                      className="w-5 h-5"
                      draggable={false}
                    />
                    <h3 className="text-sm font-semibold text-white">Fix Styles Filter</h3>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Replaces any missing or undefined style reference with a safe fallback style.
                  </p>
                  <label className="text-xs text-zinc-400 space-y-1 block">
                    <span>Fallback Style</span>
                    <select
                      value={fallbackStyle}
                      onChange={(e) => setFallbackStyle(e.target.value)}
                      className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-xs text-white"
                    >
                      {styles.map((s) => (
                        <option key={s.name} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </label>
                  <div className="space-y-1.5 text-xs border-t border-white/10 pt-3 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Broken style lines</span>
                      <span className="text-white font-mono">{fixStylesPreview.fixedCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Missing style names</span>
                      <span className="text-zinc-200 truncate max-w-[180px]">
                        {fixStylesPreview.missingStyles.length
                          ? fixStylesPreview.missingStyles.join(', ')
                          : 'None'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Unused styles</span>
                      <span className="text-zinc-200 font-mono">{fixStylesPreview.unusedStyles.length}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={fixStylesPreview.fixedCount === 0}
                  onClick={() => {
                    onApplySubtitles(
                      fixStylesPreview.subtitles,
                      `Fixed ${fixStylesPreview.fixedCount} style reference(s)`
                    );
                    flash('ok', `Fixed ${fixStylesPreview.fixedCount} style reference(s)`);
                  }}
                  className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-cyan-500 hover:bg-cyan-400 text-slate-950"
                >
                  {fixStylesPreview.fixedCount === 0
                    ? 'All Styles Valid'
                    : `Fix ${fixStylesPreview.fixedCount} Line(s)`}
                </button>
              </div>

              {/* Transform Framerate */}
              <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <img
                      src={getAegisubIcon('timing_processor_toolbutton', 24)}
                      alt=""
                      className="w-5 h-5"
                      draggable={false}
                    />
                    <h3 className="text-sm font-semibold text-white">Transform Framerate</h3>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Converts dialogue times plus \fad, \fade, \move, \t, and \k karaoke durations.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Input FPS</span>
                      <select
                        value={inFps}
                        onChange={(e) => setInFps(Number(e.target.value))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2 py-1.5 text-xs text-white tabular-nums"
                      >
                        {FPS_PRESETS.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-zinc-400 space-y-1 block">
                      <span>Output FPS</span>
                      <select
                        value={outFps}
                        onChange={(e) => setOutFps(Number(e.target.value))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2 py-1.5 text-xs text-white tabular-nums"
                      >
                        {FPS_PRESETS.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reverseFps}
                      onChange={(e) => setReverseFps(e.target.checked)}
                    />
                    Reverse transformation (swap input & output)
                  </label>
                  <div className="space-y-1.5 text-xs border-t border-white/10 pt-3 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Speed ratio</span>
                      <span className="text-white font-mono">{fpsPreview.ratio.toFixed(5)}×</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Timed tags converted</span>
                      <span className="text-white font-mono">{fpsPreview.transformedTagsCount}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplySubtitles(
                      fpsPreview.subtitles,
                      `Converted timing ${reverseFps ? outFps : inFps} → ${reverseFps ? inFps : outFps} fps`
                    );
                    flash('ok', 'Framerate timing transform applied');
                  }}
                  className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer bg-cyan-500 hover:bg-cyan-400 text-slate-950"
                >
                  Apply Framerate Transform
                </button>
              </div>
            </div>
          )}

          {/* ---------- TAB: TIMING POST-PROCESSOR (dialog_timing_processor.cpp) ---------- */}
          {tab === 'timing' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={getAegisubIcon('timing_processor_toolbutton', 24)}
                  alt=""
                  className="w-5 h-5"
                  draggable={false}
                />
                <div>
                  <h3 className="text-sm font-semibold text-white">{tr('Timing Post-Processor')}</h3>
                  <p className="text-xs text-zinc-400">
                    Collision-safe lead-in/out extension and adjacent gap/overlap closing with bias control.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">Filter Styles</span>
                    <button
                      type="button"
                      onClick={() => setTpAllowedStyles([])}
                      className="text-[11px] text-cyan-300 hover:underline cursor-pointer"
                    >
                      All Styles
                    </button>
                  </div>
                  <div className="space-y-1 max-h-[210px] overflow-y-auto pr-1">
                    {styles.map((st) => {
                      const checked = tpAllowedStyles.length === 0 || tpAllowedStyles.includes(st.name);
                      return (
                        <label key={st.name} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setTpAllowedStyles((prev) => {
                                const base = prev.length === 0 ? styles.map((s) => s.name) : prev;
                                if (base.includes(st.name)) return base.filter((x) => x !== st.name);
                                return [...base, st.name];
                              });
                            }}
                          />
                          <span className="truncate">{st.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="md:col-span-2 p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1.5 block">
                      <span className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tpLeadInEnabled}
                          onChange={(e) => setTpLeadInEnabled(e.target.checked)}
                        />
                        Add Lead-In (ms)
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={tpLeadInMs}
                        onChange={(e) => setTpLeadInMs(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tpLeadOutEnabled}
                          onChange={(e) => setTpLeadOutEnabled(e.target.checked)}
                        />
                        Add Lead-Out (ms)
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={tpLeadOutMs}
                        onChange={(e) => setTpLeadOutMs(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="border-t border-white/10 pt-3 space-y-3 text-xs">
                    <label className="flex items-center gap-2 text-zinc-200 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpAdjEnabled}
                        onChange={(e) => setTpAdjEnabled(e.target.checked)}
                      />
                      Make Adjacent Times Continuous
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1 block text-zinc-400">
                        <span>Max Gap (ms)</span>
                        <input
                          type="number"
                          min={0}
                          value={tpAdjGapMs}
                          onChange={(e) => setTpAdjGapMs(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                        />
                      </label>
                      <label className="space-y-1 block text-zinc-400">
                        <span>Max Overlap (ms)</span>
                        <input
                          type="number"
                          min={0}
                          value={tpAdjOverlapMs}
                          onChange={(e) => setTpAdjOverlapMs(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                        />
                      </label>
                    </div>
                    <label className="space-y-1 block text-zinc-400">
                      <div className="flex justify-between">
                        <span>Bias (0% = extend prev end, 100% = pull next start)</span>
                        <span className="font-mono text-cyan-300">{tpAdjBias}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={tpAdjBias}
                        onChange={(e) => setTpAdjBias(Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  </div>

                  {timingPreview.error ? (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                      {timingPreview.error}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10 text-xs tabular-nums">
                      <span className="text-zinc-300">
                        Will update <strong className="text-white">{timingPreview.changedCount}</strong> lines ({timingPreview.leadAdjusted} lead, {timingPreview.adjacentAdjusted} continuous)
                      </span>
                      <button
                        type="button"
                        disabled={timingPreview.changedCount === 0}
                        onClick={() => {
                          onApplySubtitles(
                            timingPreview.subtitles,
                            `Timing Processor updated ${timingPreview.changedCount} line(s)`
                          );
                          flash('ok', `Updated ${timingPreview.changedCount} line(s)`);
                        }}
                        className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                      >
                        Apply Timing Processor
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------- TAB: PRO TOOLS (Kanji Timer, Paste Over, Fonts Collector, Line Selector) ---------- */}
          {tab === 'tools' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-white/[0.04] border border-white/10 w-fit">
                {[
                  { id: 'kanji', label: 'Kanji Timer', icon: Music },
                  { id: 'paste', label: 'Paste Over (11 fields)', icon: ClipboardPaste },
                  { id: 'fonts', label: 'Fonts Collector', icon: Type },
                  { id: 'select', label: 'Line Selector', icon: Filter },
                ].map((st) => {
                  const Icon = st.icon;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setToolSubTab(st.id as typeof toolSubTab)}
                      className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                        toolSubTab === st.id ? 'bg-cyan-500/20 text-cyan-200' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {st.label}
                    </button>
                  );
                })}
              </div>

              {toolSubTab === 'kanji' && (
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Kanji Timer / Karaoke Timing Copy</h3>
                  <p className="text-xs text-zinc-400">
                    Copies \k/\kf/\ko durations from a timed kana/romaji line onto kanji using Aegisub lookahead matching.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1 block">
                      <span className="text-zinc-400">Source Timed Karaoke Line</span>
                      <textarea
                        rows={3}
                        value={kanjiSource}
                        onChange={(e) => setKanjiSource(e.target.value)}
                        className="w-full bg-[#090c11] border border-white/15 rounded-lg p-2.5 font-mono text-white"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-zinc-400">Destination Plain Kanji / Text</span>
                      <textarea
                        rows={3}
                        value={kanjiDest}
                        onChange={(e) => setKanjiDest(e.target.value)}
                        className="w-full bg-[#090c11] border border-white/15 rounded-lg p-2.5 text-white"
                      />
                    </label>
                  </div>
                  <div className="rounded-lg bg-[#06080c] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">
                        Matched {kanjiResult.matchedGroups} group(s) from {kanjiResult.syllableCount} syllable(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('kanji_out', kanjiResult.outputText)}
                        className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-white flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'kanji_out' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === 'kanji_out' ? 'Copied' : 'Copy Output'}
                      </button>
                    </div>
                    <code className="block font-mono text-xs text-cyan-300 break-all">
                      {kanjiResult.outputText || '(enter source \\k line & destination text)'}
                    </code>
                  </div>
                </div>
              )}

              {toolSubTab === 'paste' && (
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">Select Fields to Paste Over</h3>
                    <div className="flex gap-1.5">
                      {(['all', 'none', 'times', 'text'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPasteFields({ ...PASTE_OVER_PRESETS[p] })}
                          className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 capitalize cursor-pointer"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-zinc-400">Source Line # (1-based)</span>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, subtitles.length)}
                        value={pasteSourceIdx + 1}
                        onChange={(e) => setPasteSourceIdx(Math.max(0, Math.min(subtitles.length - 1, (Number(e.target.value) || 1) - 1)))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-zinc-400">Target Line # (1-based)</span>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, subtitles.length)}
                        value={pasteTargetIdx + 1}
                        onChange={(e) => setPasteTargetIdx(Math.max(0, Math.min(subtitles.length - 1, (Number(e.target.value) || 1) - 1)))}
                        className="w-full bg-[#090c11] border border-white/15 rounded px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(Object.keys(pasteFields) as Array<keyof PasteOverFields>).map((key) => (
                      <label key={key} className="flex items-center gap-1.5 p-2 rounded bg-[#090c11] border border-white/10 cursor-pointer capitalize">
                        <input
                          type="checkbox"
                          checked={pasteFields[key]}
                          onChange={(e) => setPasteFields((prev) => ({ ...prev, [key]: e.target.checked }))}
                        />
                        {key}
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={!subtitles[pasteSourceIdx] || !subtitles[pasteTargetIdx]}
                    onClick={() => {
                      const src = subtitles[pasteSourceIdx];
                      const tgt = subtitles[pasteTargetIdx];
                      if (!src || !tgt) return;
                      const updated = applyPasteOver(tgt, src, pasteFields);
                      const next = subtitles.map((s, i) => (i === pasteTargetIdx ? updated : s));
                      onApplySubtitles(next, `Pasted selected fields from #${pasteSourceIdx + 1} → #${pasteTargetIdx + 1}`);
                      flash('ok', `Paste Over applied to line #${pasteTargetIdx + 1}`);
                    }}
                    className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                  >
                    Apply Paste Over
                  </button>
                </div>
              )}

              {toolSubTab === 'fonts' && (
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Fonts Collector Audit</h3>
                      <p className="text-zinc-400 tabular-nums">
                        {fontsReport.fonts.length} font families across {fontsReport.totalStyles} styles & {fontsReport.totalLines} lines
                      </p>
                    </div>
                  </div>
                  <div className="border border-white/10 rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-white/[0.04] text-zinc-400 border-b border-white/10">
                        <tr>
                          <th className="text-left px-3 py-2">Font Family</th>
                          <th className="text-left px-3 py-2">Styles</th>
                          <th className="text-right px-3 py-2">Lines</th>
                          <th className="text-right px-3 py-2">\\fn Overrides</th>
                          <th className="text-right px-3 py-2">Flags</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {fontsReport.fonts.map((f) => (
                          <tr key={f.family} className="hover:bg-white/[0.03]">
                            <td className="px-3 py-2 font-medium text-white">{f.family}</td>
                            <td className="px-3 py-2 text-zinc-400 truncate max-w-[180px]">
                              {f.usedByStyles.join(', ') || '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{f.lineCount}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-cyan-300">{f.inlineOverrideCount}</td>
                            <td className="px-3 py-2 text-right font-mono text-[10px] text-zinc-400">
                              {[f.boldUsed ? 'B' : '', f.italicUsed ? 'I' : ''].filter(Boolean).join('/') || 'R'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {fontsReport.missingStyleRefs.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-amber-200">
                      {fontsReport.missingStyleRefs.length} line(s) reference missing styles (use Export Filters → Fix Styles).
                    </div>
                  )}
                </div>
              )}

              {toolSubTab === 'select' && (
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3 text-xs">
                  <h3 className="text-sm font-semibold text-white">Smart Line Selector</h3>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Search text or regex pattern..."
                      value={selPattern}
                      onChange={(e) => setSelPattern(e.target.value)}
                      className="flex-1 min-w-[200px] bg-[#090c11] border border-white/15 rounded-lg px-3 py-1.5 text-white"
                    />
                    <select
                      value={selField}
                      onChange={(e) => setSelField(e.target.value as SelectionField)}
                      className="bg-[#090c11] border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                    >
                      <option value="text">Text</option>
                      <option value="style">Style</option>
                      <option value="actor">Actor</option>
                      <option value="effect">Effect</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-4 text-zinc-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={selRegex} onChange={(e) => setSelRegex(e.target.checked)} />
                      Regex
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={selCase} onChange={(e) => setSelCase(e.target.checked)} />
                      Match case
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={selInvert} onChange={(e) => setSelInvert(e.target.checked)} />
                      Invert selection
                    </label>
                  </div>
                  {selectionPreview.error ? (
                    <div className="text-rose-300">{selectionPreview.error}</div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-zinc-300 tabular-nums">
                        Matched <strong className="text-cyan-300">{selectionPreview.indices.length}</strong> / {subtitles.length} lines
                      </div>
                      <div className="max-h-[200px] overflow-y-auto space-y-1">
                        {selectionPreview.indices.slice(0, 40).map((idx) => (
                          <div key={idx} className="px-2.5 py-1.5 rounded bg-[#090c11] border border-white/5 flex gap-2">
                            <span className="font-mono text-zinc-500">#{idx + 1}</span>
                            <span className="text-zinc-200 truncate">{subtitles[idx]?.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ---------- TAB: OFFICIAL AEGISUB .PO LANGUAGES (30 languages) ---------- */}
          {tab === 'locales' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">Aegisub Official Translations (.po)</h3>
                  <p className="text-xs text-zinc-400">
                    Load any of the {AEGISUB_LOCALES.length} GNU gettext catalogs from /assets/aistudio/ to translate Suite labels and menus live.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={localeCode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setLocaleCode(next);
                      saveLocaleCode(next);
                      flash('ok', next === 'en' ? 'Switched to English' : `Loading ${next}.po...`);
                    }}
                    className="bg-[#090c11] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                  >
                    <option value="en">English (Default)</option>
                    {AEGISUB_LOCALES.map((loc) => (
                      <option key={loc.code} value={loc.code}>
                        {loc.name} — {loc.nativeName} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {localeLoading && (
                <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-cyan-300">
                  Parsing {localeCode}.po catalog...
                </div>
              )}

              {!localeLoading && localeCatalog && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-white/[0.03] border border-white/10 text-xs tabular-nums">
                    <div className="text-zinc-300">
                      <strong className="text-white">{localeCatalog.translatedEntries}</strong> translated / {localeCatalog.totalEntries} strings · {localeCatalog.fuzzyCount} fuzzy
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        placeholder="Search msgid or translation..."
                        value={localeQuery}
                        onChange={(e) => setLocaleQuery(e.target.value)}
                        className="pl-8 pr-3 py-1 rounded-lg bg-[#090c11] border border-white/15 text-xs text-white w-56"
                      />
                    </div>
                  </div>
                  <div className="border border-white/10 rounded-lg overflow-hidden max-h-[340px] overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-white/[0.04] text-zinc-400 sticky top-0 border-b border-white/10">
                        <tr>
                          <th className="text-left px-3 py-2 w-1/2">English (msgid)</th>
                          <th className="text-left px-3 py-2 w-1/2">Translation (msgstr)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredPoEntries.map(([id, str], idx) => (
                          <tr key={`${idx}_${id.slice(0, 12)}`} className="hover:bg-white/[0.03]">
                            <td className="px-3 py-1.5 text-zinc-400 break-words">{id}</td>
                            <td className="px-3 py-1.5 text-zinc-100 break-words">{str}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {!localeLoading && !localeCatalog && (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                  {AEGISUB_LOCALES.map((loc) => (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => {
                        setLocaleCode(loc.code);
                        saveLocaleCode(loc.code);
                      }}
                      className="p-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white truncate">{loc.nativeName}</div>
                      <div className="text-[10.5px] text-zinc-400 truncate">{loc.name}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------- TAB 4: HOTKEYS, TOOLBARS & MENUS ---------- */}
          {tab === 'hotkeys' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/10">
                  {(['hotkeys', 'toolbars', 'menus'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setHotkeySubTab(st)}
                      className={`px-3 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                        hotkeySubTab === st ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {hotkeySubTab === 'hotkeys' && (
                  <button
                    type="button"
                    onClick={() => {
                      const reset = resetCustomHotkeys();
                      onUpdateHotkeys(reset);
                      flash('ok', 'Hotkeys reset to Aegisub defaults');
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Defaults
                  </button>
                )}
              </div>

              {hotkeySubTab === 'hotkeys' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {hotkeyContexts.map((ctx) => (
                        <button
                          key={ctx}
                          type="button"
                          onClick={() => setHotkeyCtx(ctx)}
                          className={`px-2.5 py-1 rounded text-xs whitespace-nowrap cursor-pointer border ${
                            hotkeyCtx === ctx
                              ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                              : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {ctx}
                        </button>
                      ))}
                    </div>
                    <div className="relative ml-auto">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        placeholder="Filter command or key..."
                        value={hotkeyQuery}
                        onChange={(e) => setHotkeyQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 rounded-lg bg-[#090c11] border border-white/15 text-xs text-white w-52"
                      />
                    </div>
                  </div>

                  <div className="border border-white/10 rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-white/[0.04] text-zinc-400 border-b border-white/10">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium">Command</th>
                          <th className="text-left px-3 py-2 font-medium">Shortcut (click to rebind)</th>
                          <th className="text-right px-3 py-2 font-medium">Run</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredHotkeys.map(([cmd, keys]) => {
                          const iconName = AEGISUB_COMMAND_ICON_MAP[cmd];
                          const iconUrl = iconName ? getAegisubIcon(iconName, 16) : undefined;
                          const isRec = recordingCmd?.ctx === hotkeyCtx && recordingCmd?.cmd === cmd;
                          return (
                            <tr key={cmd} className="hover:bg-white/[0.03]">
                              <td className="px-3 py-2 font-mono text-zinc-200 flex items-center gap-2">
                                {iconUrl ? (
                                  <img src={iconUrl} alt="" className="w-4 h-4 shrink-0" draggable={false} />
                                ) : (
                                  <span className="w-4 h-4 inline-block shrink-0" />
                                )}
                                <span className="truncate">{cmd}</span>
                              </td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() => setRecordingCmd({ ctx: hotkeyCtx, cmd })}
                                  className={`px-2.5 py-1 rounded font-mono text-[11px] border cursor-pointer ${
                                    isRec
                                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                      : 'bg-[#090c11] border-white/15 text-cyan-300 hover:border-cyan-400/60'
                                  }`}
                                >
                                  {isRec ? 'Press new key combo (Esc cancel)...' : keys.join('  /  ')}
                                </button>
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const ok = onExecuteCommand(cmd);
                                    if (ok) flash('ok', `Ran ${cmd}`);
                                    else flash('err', `No handler bound for ${cmd}`);
                                  }}
                                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3" />
                                  Run
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {hotkeySubTab === 'toolbars' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(DEFAULT_AEGISUB_TOOLBARS).map((tb) => (
                      <button
                        key={tb}
                        type="button"
                        onClick={() => setSelectedToolbar(tb)}
                        className={`px-3 py-1 rounded text-xs capitalize cursor-pointer border ${
                          selectedToolbar === tb
                            ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                            : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tb.replace('_', ' ')} toolbar
                      </button>
                    ))}
                  </div>
                  <div className="p-3 rounded-lg bg-[#080b10] border border-white/10 flex flex-wrap items-center gap-1.5">
                    {(DEFAULT_AEGISUB_TOOLBARS[selectedToolbar] || []).map((cmd, idx) => {
                      if (!cmd) {
                        return <div key={`sep_${idx}`} className="w-px h-6 bg-white/15 mx-1" />;
                      }
                      const iconName = AEGISUB_COMMAND_ICON_MAP[cmd];
                      const iconUrl = iconName ? getAegisubIcon(iconName, 24) : undefined;
                      const hk = findHotkeyForCommand(hotkeys, cmd);
                      return (
                        <button
                          key={`${cmd}_${idx}`}
                          type="button"
                          title={hk ? `${cmd} (${hk})` : cmd}
                          onClick={() => {
                            const ok = onExecuteCommand(cmd);
                            if (ok) flash('ok', `Executed ${cmd}`);
                            else flash('err', `Desktop command: ${cmd}`);
                          }}
                          className="p-2 rounded-md bg-white/[0.04] hover:bg-white/[0.12] border border-white/10 flex items-center gap-1.5 cursor-pointer"
                        >
                          {iconUrl ? (
                            <img src={iconUrl} alt={cmd} className="w-5 h-5" draggable={false} />
                          ) : (
                            <span className="text-[10px] font-mono text-zinc-300 px-1">
                              {cmd.split('/').pop()}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {hotkeySubTab === 'menus' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
                    {Object.keys(DEFAULT_AEGISUB_MENUS).map((mk) => (
                      <button
                        key={mk}
                        type="button"
                        onClick={() => setSelectedMenuKey(mk)}
                        className={`w-full text-left px-3 py-1.5 rounded text-xs font-mono cursor-pointer border ${
                          selectedMenuKey === mk
                            ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                            : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {mk}
                      </button>
                    ))}
                  </div>
                  <div className="sm:col-span-2 p-3 rounded-lg bg-[#080b10] border border-white/10 space-y-1 max-h-[340px] overflow-y-auto">
                    {(DEFAULT_AEGISUB_MENUS[selectedMenuKey] || []).map((item, idx) => {
                      if (!item.command && !item.submenu && !item.special && !item.recent) {
                        return <div key={`msep_${idx}`} className="h-px bg-white/10 my-1.5" />;
                      }
                      const iconUrl = item.command && AEGISUB_COMMAND_ICON_MAP[item.command]
                        ? getAegisubIcon(AEGISUB_COMMAND_ICON_MAP[item.command], 16)
                        : undefined;
                      const hk = item.command ? findHotkeyForCommand(hotkeys, item.command) : null;
                      return (
                        <button
                          key={`mi_${idx}`}
                          type="button"
                          onClick={() => {
                            if (item.submenu && DEFAULT_AEGISUB_MENUS[item.submenu]) {
                              setSelectedMenuKey(item.submenu);
                            } else if (item.command) {
                              const ok = onExecuteCommand(item.command);
                              if (ok) flash('ok', `Executed ${item.command}`);
                              else flash('err', `Desktop command: ${item.command}`);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded hover:bg-white/10 flex items-center justify-between text-xs text-zinc-200 cursor-pointer"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {iconUrl ? (
                              <img src={iconUrl} alt="" className="w-4 h-4 shrink-0" draggable={false} />
                            ) : (
                              <span className="w-4 h-4 inline-block shrink-0" />
                            )}
                            <span className="truncate">
                              {cleanMenuLabel(item.text, item.command || item.recent || item.special)}
                              {item.submenu ? ' ›' : ''}
                            </span>
                          </span>
                          {hk && <span className="text-[11px] font-mono text-zinc-400">{hk}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------- TAB 5: ORIGINAL AEGISUB ICON PACK ---------- */}
          {tab === 'icons' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-zinc-400 tabular-nums">
                  {filteredIcons.length} of {AEGISUB_ICON_NAMES.length} official Aegisub icon sets (click to copy path)
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Search icon name..."
                      value={iconQuery}
                      onChange={(e) => setIconQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-[#090c11] border border-white/15 text-xs text-white w-48"
                    />
                  </div>
                  <select
                    value={iconSize}
                    onChange={(e) => setIconSize(Number(e.target.value) as 16 | 24 | 32 | 48 | 64)}
                    className="bg-[#090c11] border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white tabular-nums"
                  >
                    {[16, 24, 32, 48, 64].map((s) => (
                      <option key={s} value={s}>{s}px</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredIcons.map((name) => {
                  const url = getAegisubIcon(name, iconSize);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        if (url) {
                          copyText(`icon_${name}`, url);
                          flash('ok', `Copied ${name} (${iconSize}px)`);
                        }
                      }}
                      className="p-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      {url && (
                        <img
                          src={url}
                          alt={name}
                          className="object-contain"
                          style={{ width: Math.min(iconSize, 40), height: Math.min(iconSize, 40) }}
                          draggable={false}
                        />
                      )}
                      <span className="text-[10px] text-zinc-400 truncate w-full text-center">
                        {copiedKey === `icon_${name}` ? 'Copied!' : name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------- TAB: SPELL CHECKER (spellchecker.h / Hunspell) ---------- */}
          {tab === 'spellcheck' && (
            <SpellcheckerPanel
              subtitles={subtitles}
              onApplySubtitles={onApplySubtitles}
              onJumpToSubtitle={onJumpToSubtitle}
              onFlash={flash}
            />
          )}
        </div>
      </div>
    </div>
  );
}
