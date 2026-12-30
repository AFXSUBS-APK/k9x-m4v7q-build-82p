import React, { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Upload,
  Play,
  Copy,
  RotateCcw,
  Edit3,
  Trash2,
  X,
  Check,
  ArrowDown,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Languages,
  AlertTriangle,
  Clock,
  ListOrdered,
  Scissors,
  GitMerge,
  Wand2,
  Paintbrush,
  ClipboardPaste,
} from 'lucide-react';
import {
  Subtitle,
  formatTime,
  parseTime,
  stripASSTags,
  splitLeadingASSTags,
  findMatchingReferenceSubtitle,
  ReferenceMatchResult,
} from '../lib/subtitleUtils';
import { cn } from '../lib/utils';

export type ReferenceMatchMode = 'time' | 'index';
type CompareFilter = 'all' | 'pending' | 'translated';

export interface ReferenceTrack {
  id: string;
  label: string;
  fileName: string;
  subtitles: Subtitle[];
}

export function detectReferenceLabel(fileName: string, existingCount: number): string {
  const lower = (fileName || '').toLowerCase();
  const patterns: [RegExp, string][] = [
    [/(?:^|[^a-z])(eng|english|en)(?:[^a-z]|$)/, 'ENG'],
    [/(?:^|[^a-z])(jap|jpn|japanese|jp|ja)(?:[^a-z]|$)/, 'JAP'],
    [/(?:^|[^a-z])(hin|hindi|hi)(?:[^a-z]|$)/, 'HIN'],
    [/(?:^|[^a-z])(rom|romaji)(?:[^a-z]|$)/, 'ROM'],
    [/(?:^|[^a-z])(spa|spanish|es)(?:[^a-z]|$)/, 'SPA'],
    [/(?:^|[^a-z])(ind|indonesian|id)(?:[^a-z]|$)/, 'IND'],
    [/(?:^|[^a-z])(kor|korean|ko)(?:[^a-z]|$)/, 'KOR'],
    [/(?:^|[^a-z])(chi|chs|cht|chinese|zh)(?:[^a-z]|$)/, 'CHI'],
    [/(?:^|[^a-z])(fre|fra|french|fr)(?:[^a-z]|$)/, 'FRE'],
    [/(?:^|[^a-z])(ara|arabic|ar)(?:[^a-z]|$)/, 'ARA'],
    [/(?:^|[^a-z])(por|pt)(?:[^a-z]|$)/, 'POR'],
    [/(?:^|[^a-z])(rus|ru)(?:[^a-z]|$)/, 'RUS'],
    [/(?:^|[^a-z])(ger|deu|de)(?:[^a-z]|$)/, 'GER'],
    [/(?:^|[^a-z])(ita|it)(?:[^a-z]|$)/, 'ITA'],
  ];
  for (const [re, lbl] of patterns) {
    if (re.test(lower)) return lbl;
  }
  return existingCount === 0 ? 'ENG' : `EXT ${existingCount + 1}`;
}

function CompareTimeInput({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [str, setStr] = useState(formatTime(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setStr(formatTime(value));
    }
  }, [value, isFocused]);

  if (!onChange) {
    return (
      <span className="bg-black/30 border border-white/10 rounded px-1.5 py-0.5 w-[76px] sm:w-[86px] text-center font-mono text-[10px] text-cyan-400 inline-block">
        {formatTime(value)}
      </span>
    );
  }

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseTime(str);
    if (!isNaN(parsed) && str.includes(':')) {
      onChange(parsed);
      setStr(formatTime(parsed));
    } else {
      setStr(formatTime(value));
    }
  };

  return (
    <input
      className="bg-[#070a10] border border-white/[0.08] rounded-lg px-1.5 py-0.5 w-[76px] sm:w-[86px] text-center font-mono tabular-nums text-[10px] text-cyan-300 outline-none focus:border-cyan-500/50 transition-all"
      value={str}
      onChange={(e) => setStr(e.target.value)}
      onFocus={() => setIsFocused(true)}
      onBlur={handleBlur}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}

interface DualLanguageCompareViewProps {
  subtitles: Subtitle[];
  referenceTracks: ReferenceTrack[];
  activeReferenceTrackId: string | null;
  onSelectActiveTrack: (trackId: string) => void;
  matchMode: ReferenceMatchMode;
  onChangeMatchMode: (mode: ReferenceMatchMode) => void;
  showVideoRefOverlay: boolean;
  onToggleVideoRefOverlay: () => void;
  onUploadReferenceFile: (file: File) => void;
  onRemoveReferenceTrack: (trackId: string) => void;
  onRenameReferenceTrack: (trackId: string, label: string) => void;
  onClearReferenceFile: () => void;
  smoothTime: number;
  editingIndex: number | null;
  searchQuery: string;
  onSeek: (start: number) => void;
  onPlay: (start: number) => void;
  onSelect: (idx: number) => void;
  onEdit: (idx: number) => void;
  onSplit?: (idx: number) => void;
  onMergeNext?: (idx: number) => void;
  onOpenFx?: (idx: number) => void;
  onCopyStyle?: (idx: number) => void;
  styleCopyFeedbackId?: string | null;
  hasCopiedStyle?: boolean;
  onApplyCopiedStyle?: (idx: number) => void;
  onDuplicate?: (idx: number) => void;
  onDelete: (idx: number) => void;
  onUpdateStart?: (idx: number, val: number) => void;
  onUpdateEnd?: (idx: number, val: number) => void;
  onUpdateText: (idx: number, val: string) => void;
  onUpdateGender?: (idx: number, gender: 'male' | 'female' | 'other') => void;
  convertingGenderIdx?: number | null;
  onPushToHistory: () => void;
  notice?: { type: 'success' | 'error'; message: string } | null;
  onDismissNotice?: () => void;
  isControlsOpen?: boolean;
  onCloseControls?: () => void;
  scrollAnchorIdx?: number | null;
  onVisibleIndexChange?: (idx: number) => void;
  autoFollowActiveLine?: boolean;
  isPlaying?: boolean;
}

interface TrackMatchEntry {
  trackId: string;
  label: string;
  fileName: string;
  match: ReferenceMatchResult;
}

interface CompareRowProps {
  sub: Subtitle;
  idx: number;
  refMatch: ReferenceMatchResult;
  trackMatches: TrackMatchEntry[];
  isActive: boolean;
  isSelected: boolean;
  isTranslated: boolean;
  preserveTags: boolean;
  showRawRefTags: boolean;
  onSeek: (start: number) => void;
  onPlay: (start: number) => void;
  onSelect: (idx: number) => void;
  onEdit: (idx: number) => void;
  onSplit?: (idx: number) => void;
  onMergeNext?: (idx: number) => void;
  canMergeNext?: boolean;
  onOpenFx?: (idx: number) => void;
  onCopyStyle?: (idx: number) => void;
  isStyleJustCopied?: boolean;
  hasCopiedStyle?: boolean;
  onApplyCopiedStyle?: (idx: number) => void;
  onDuplicate?: (idx: number) => void;
  onDelete: (idx: number) => void;
  onUpdateStart?: (idx: number, val: number) => void;
  onUpdateEnd?: (idx: number, val: number) => void;
  onUpdateText: (idx: number, val: string) => void;
  onUpdateGender?: (idx: number, gender: 'male' | 'female' | 'other') => void;
  isConvertingGender?: boolean;
  onPushToHistory: () => void;
  onJumpRelative: (fromIdx: number, delta: number) => void;
  registerTextarea: (idx: number, el: HTMLTextAreaElement | null) => void;
}

const CompareRow = memo(({
  sub,
  idx,
  refMatch,
  trackMatches,
  isActive,
  isSelected,
  isTranslated,
  preserveTags,
  showRawRefTags,
  onSeek,
  onPlay,
  onSelect,
  onEdit,
  onSplit,
  onMergeNext,
  canMergeNext,
  onOpenFx,
  onCopyStyle,
  isStyleJustCopied,
  hasCopiedStyle,
  onApplyCopiedStyle,
  onDuplicate,
  onDelete,
  onUpdateStart,
  onUpdateEnd,
  onUpdateText,
  onUpdateGender,
  isConvertingGender,
  onPushToHistory,
  onJumpRelative,
  registerTextarea,
}: CompareRowProps) => {
  const { prefixTags, body } = useMemo(() => splitLeadingASSTags(sub.text || ''), [sub.text]);
  const cleanTargetText = useMemo(() => stripASSTags(sub.text || ''), [sub.text]);
  const cleanRefText = useMemo(() => stripASSTags(refMatch.text || ''), [refMatch.text]);
  const displayedRefText = showRawRefTags ? refMatch.text : cleanRefText;

  const duration = Math.max(0.01, sub.end - sub.start);
  const charCount = cleanTargetText.replace(/\n/g, '').length;
  const refCharCount = cleanRefText.replace(/\n/g, '').length;
  const cps = charCount / duration;
  const isHighCps = cps > 22 && charCount > 12;
  const isBadTiming = sub.end - sub.start <= 0 || sub.end - sub.start > 15;

  const editableValue = preserveTags ? body : sub.text;

  const handleTextareaChange = (val: string) => {
    const nextValue = preserveTags ? `${prefixTags}${val}` : val;
    onUpdateText(idx, nextValue);
  };

  const handleCopyRefToTarget = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!refMatch.text) return;
    if (preserveTags) {
      const refCleanBody = splitLeadingASSTags(refMatch.text).body;
      onUpdateText(idx, `${prefixTags}${refCleanBody}`);
    } else {
      onUpdateText(idx, refMatch.text);
    }
    onPushToHistory();
  };

  const handleResetToSource = (e: React.MouseEvent) => {
    e.stopPropagation();
    const fallback = refMatch.text || sub.sourceText;
    if (!fallback) return;
    const bodyToRestore = preserveTags ? splitLeadingASSTags(fallback).body : fallback;
    onUpdateText(idx, preserveTags ? `${prefixTags}${bodyToRestore}` : bodyToRestore);
    onPushToHistory();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onPushToHistory();
      onJumpRelative(idx, 1);
    } else if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      onPushToHistory();
      onJumpRelative(idx, 1);
    } else if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      onPushToHistory();
      onJumpRelative(idx, -1);
    }
  };

  const isTimeMismatched = isBadTiming;
  const isLongText = charCount > 85;
  const hasAnyRef = trackMatches.length > 0 || Boolean(refMatch.text);

  return (
    <div
      data-sub-idx={idx}
      onClick={() => {
        onSelect(idx);
        onSeek(sub.start);
      }}
      className={cn(
        'group relative bg-[#0b0e14] rounded-[18px] p-3 sm:p-3.5 border transition-colors cursor-pointer flex flex-col gap-2',
        isActive ? 'border-cyan-400/50 bg-[#0d1522] shadow-[0_8px_28px_rgba(34,211,238,0.1)]' : 'border-white/[0.08] hover:border-white/[0.14]',
        isSelected && 'ring-1 ring-indigo-400/70 border-indigo-400/60 bg-[#0f1322]'
      )}
    >
      <div className="flex flex-col gap-2 w-full mb-0.5">
        {/* Row 1: Index + Timestamps + Warnings */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <span className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-white/5 flex items-center justify-center text-[10px] sm:text-[11px] font-mono font-bold opacity-60 shrink-0">
            {idx + 1}
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-cyan-400/90 shrink-0">
            <CompareTimeInput
              value={sub.start}
              onChange={onUpdateStart ? (val) => onUpdateStart(idx, val) : undefined}
            />
            <CompareTimeInput
              value={sub.end}
              onChange={onUpdateEnd ? (val) => onUpdateEnd(idx, val) : undefined}
            />
          </div>
          {(isTimeMismatched || isLongText) && (
            <div className="flex items-center gap-1.5 shrink-0 ml-0.5">
              {isTimeMismatched && (
                <AlertTriangle className="w-4 h-4 text-red-500/80 shrink-0" />
              )}
              {isLongText && (
                <AlertTriangle className="w-4 h-4 text-green-500/80 shrink-0" />
              )}
            </div>
          )}
        </div>

        {/* Row 2: Style + Character Name (left) | Play, Edit, Delete (right) */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.06] text-[10px] sm:text-[11px] font-bold text-zinc-300 tracking-widest uppercase whitespace-normal break-words">
              {sub.style}
            </span>
            {sub.actor?.trim() && (
              <span
                className="px-2.5 py-1 rounded-md border border-cyan-500/35 bg-cyan-500/12 text-[10px] sm:text-[11px] font-bold text-cyan-300 tracking-wider uppercase whitespace-normal break-words"
                title={`Character: ${sub.actor}`}
              >
                {sub.actor}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => onPlay(sub.start)}
              className="p-1.5 sm:p-2 hover:bg-white/10 rounded-lg transition-colors text-cyan-400 cursor-pointer"
              title="Play from here"
            >
              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(idx)}
              className="p-1.5 sm:p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white cursor-pointer"
              title="Edit Style/Tags"
            >
              <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(idx)}
              className="p-1.5 sm:p-2 hover:bg-red-500/10 rounded-lg transition-colors text-red-400/70 hover:text-red-400 cursor-pointer"
              title="Delete Line"
            >
              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Row 3: Gender Controls (left) | Split, Merge, FX, Copy/Paste Style, Duplicate (right) */}
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          {onUpdateGender ? (
            <div className="flex items-center gap-0.5 bg-[#060810] p-1 rounded-lg border border-white/10 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'male')}
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer',
                  sub.gender === 'male'
                    ? 'bg-cyan-500 text-white shadow-sm shadow-cyan-500/30'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                )}
                title="Convert to Male grammar (AI)"
              >
                Male
              </button>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'female')}
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer',
                  sub.gender === 'female'
                    ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/30'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                )}
                title="Convert to Female grammar (AI)"
              >
                Female
              </button>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'other')}
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer',
                  (!sub.gender || sub.gender === 'other')
                    ? 'bg-zinc-600 text-zinc-100'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                )}
                title="Reset to Original Text"
              >
                Other
              </button>
              {isConvertingGender && (
                <span className="text-[9px] text-cyan-400 font-bold animate-pulse px-1">AI...</span>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto opacity-85 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
            {onSplit && (
              <button
                type="button"
                onClick={() => onSplit(idx)}
                className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-cyan-500/15 rounded-lg transition-colors text-gray-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                title="Split Line into 2"
                aria-label="Split Line"
              >
                <Scissors className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">Split</span>
              </button>
            )}
            {onMergeNext && (
              <button
                type="button"
                disabled={!canMergeNext}
                onClick={() => onMergeNext(idx)}
                className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-emerald-500/15 rounded-lg transition-colors text-gray-400 hover:text-emerald-300 disabled:opacity-25 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                title={canMergeNext ? 'Merge with Next Line' : 'No next line to merge'}
                aria-label="Merge with Next"
              >
                <GitMerge className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">Merge</span>
              </button>
            )}
            {onOpenFx && (
              <button
                type="button"
                onClick={() => onOpenFx(idx)}
                className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-fuchsia-500/15 rounded-lg transition-colors text-gray-400 hover:text-fuchsia-300 flex items-center gap-1 cursor-pointer"
                title="ASS Animation & Karaoke FX"
                aria-label="ASS Animation & Karaoke FX"
              >
                <Wand2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">FX</span>
              </button>
            )}
            {onCopyStyle && (
              <button
                type="button"
                onClick={() => onCopyStyle(idx)}
                className={cn(
                  'p-1.5 sm:px-2 sm:py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer',
                  isStyleJustCopied
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'hover:bg-cyan-500/15 text-gray-400 hover:text-cyan-300'
                )}
                title="Copy visual styling (font, color, shadow) from this line"
                aria-label="Copy Style"
              >
                {isStyleJustCopied ? (
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Paintbrush className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">
                  {isStyleJustCopied ? 'Copied' : 'Copy Style'}
                </span>
              </button>
            )}
            {hasCopiedStyle && onApplyCopiedStyle && (
              <button
                type="button"
                onClick={() => onApplyCopiedStyle(idx)}
                className="p-1.5 sm:px-2 sm:py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 rounded-lg transition-colors text-amber-300 flex items-center gap-1 cursor-pointer"
                title="Apply copied visual style to this line"
                aria-label="Apply copied style"
              >
                <ClipboardPaste className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">Paste Style</span>
              </button>
            )}
            {onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(idx)}
                className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-cyan-500/15 rounded-lg transition-colors text-gray-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                title="Duplicate Line"
                aria-label="Duplicate"
              >
                <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline text-[10px] font-bold tracking-wide">Duplicate</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Extra Reference Tracks (ENG, JAP, etc.) */}
      {hasAnyRef && (
        <div className="flex flex-col gap-1.5 bg-white/[0.025] border border-white/[0.06] rounded-lg p-2.5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span className="font-medium text-zinc-400">
              {trackMatches.length > 0 ? 'Extra Tracks' : 'Original'}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums">{refCharCount} chars</span>
              {refMatch.text && (
                <button
                  type="button"
                  onClick={handleCopyRefToTarget}
                  className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title="Copy reference text into translation"
                >
                  <Copy className="w-3 h-3" />
                </button>
              )}
              {refMatch.text && isTranslated && (
                <button
                  type="button"
                  onClick={handleResetToSource}
                  className="p-0.5 rounded hover:bg-amber-500/15 text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
                  title="Revert line to original reference"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {trackMatches.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              {trackMatches.map((entry, tIdx) => {
                const rawText = entry.match.text;
                const cleanLine = stripASSTags(rawText || '');
                const shown = showRawRefTags ? rawText : cleanLine;
                const lines = shown ? shown.split(/\r?\n|\\N/).filter((l) => l.length > 0) : [];
                return (
                  <div
                    key={entry.trackId}
                    className={cn(
                      'flex items-start gap-2 group/track',
                      tIdx > 0 && 'pt-1.5 border-t border-white/[0.06]'
                    )}
                  >
                    <span
                      className="shrink-0 mt-0.5 px-1.5 py-0.5 rounded bg-cyan-500/12 border border-cyan-500/25 text-[10px] font-mono font-semibold text-cyan-300 uppercase leading-none"
                      title={entry.fileName}
                    >
                      {entry.label}
                    </span>
                    <div className="flex-1 min-w-0">
                      {lines.length > 0 ? (
                        <div className="text-[13px] leading-relaxed text-zinc-200 break-words select-text flex flex-col gap-0.5">
                          {lines.map((line, lineIdx) => (
                            <span key={lineIdx} className="block">
                              {line}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs italic text-zinc-500">No line at this time</span>
                      )}
                    </div>
                    {rawText && (
                      <button
                        type="button"
                        onClick={() => {
                          if (preserveTags) {
                            const refCleanBody = splitLeadingASSTags(rawText).body;
                            onUpdateText(idx, `${prefixTags}${refCleanBody}`);
                          } else {
                            onUpdateText(idx, rawText);
                          }
                          onPushToHistory();
                        }}
                        className="opacity-60 hover:opacity-100 p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-opacity shrink-0 cursor-pointer"
                        title={`Copy ${entry.label} line into edit`}
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-[13px] leading-relaxed text-zinc-200 break-words select-text flex flex-col gap-0.5">
              {displayedRefText.split(/\r?\n|\\N/).filter((line) => line.length > 0).map((line, lineIdx) => (
                <span key={lineIdx} className="block">
                  {line}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Editable Translation Textarea */}
      <div className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
        {preserveTags && prefixTags && (
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-300/80 bg-cyan-950/30 border border-cyan-500/20 rounded px-2 py-0.5 overflow-x-auto custom-scrollbar">
            <Lock className="w-3 h-3 shrink-0 text-cyan-400/70" />
            <span className="truncate" title={prefixTags}>{prefixTags}</span>
          </div>
        )}

        <textarea
          ref={(el) => registerTextarea(idx, el)}
          value={editableValue}
          rows={Math.max(1, Math.min(5, editableValue.split(/\n|\\N/).length + (editableValue.length > 65 ? 1 : 0)))}
          onFocus={() => {
            onSelect(idx);
            onSeek(sub.start);
          }}
          onChange={(e) => handleTextareaChange(e.target.value)}
          onBlur={() => onPushToHistory()}
          onKeyDown={handleKeyDown}
          placeholder="Hinglish translation yahan likhein..."
          className={cn(
            'w-full bg-transparent hover:bg-white/[0.02] focus:bg-[#070a10] border border-transparent focus:border-cyan-400/50 rounded-lg px-1.5 py-1 text-xs sm:text-sm font-medium leading-relaxed text-zinc-100 placeholder:text-zinc-500 outline-none resize-none transition-colors custom-scrollbar'
          )}
        />

        {(hasAnyRef || isHighCps || !cleanTargetText) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] px-1">
            <div className="flex items-center gap-2 font-mono tabular-nums text-zinc-500">
              <span>{charCount} chars</span>
              <span aria-hidden="true">·</span>
              <span className={isHighCps ? 'text-amber-400 font-semibold' : ''}>
                {cps.toFixed(1)} cps
              </span>
            </div>

            <div className="flex items-center gap-1 font-medium">
              {!cleanTargetText ? (
                <span className="text-rose-400">Empty</span>
              ) : isTranslated ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Translated
                </span>
              ) : refMatch.text ? (
                <span className="text-amber-400">Pending</span>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export const DualLanguageCompareView = memo(({
  subtitles,
  referenceTracks,
  activeReferenceTrackId,
  onSelectActiveTrack,
  matchMode,
  onChangeMatchMode,
  showVideoRefOverlay,
  onToggleVideoRefOverlay,
  onUploadReferenceFile,
  onRemoveReferenceTrack,
  onRenameReferenceTrack,
  onClearReferenceFile,
  smoothTime,
  editingIndex,
  searchQuery,
  onSeek,
  onPlay,
  onSelect,
  onEdit,
  onSplit,
  onMergeNext,
  onOpenFx,
  onCopyStyle,
  styleCopyFeedbackId,
  hasCopiedStyle,
  onApplyCopiedStyle,
  onDuplicate,
  onDelete,
  onUpdateStart,
  onUpdateEnd,
  onUpdateText,
  onUpdateGender,
  convertingGenderIdx,
  onPushToHistory,
  notice,
  onDismissNotice,
  isControlsOpen = false,
  onCloseControls,
  scrollAnchorIdx = null,
  onVisibleIndexChange,
  autoFollowActiveLine = false,
  isPlaying = false,
}: DualLanguageCompareViewProps) => {
  const [filter, setFilter] = useState<CompareFilter>('all');
  const [preserveTags, setPreserveTags] = useState(true);
  const [showRawRefTags, setShowRawRefTags] = useState(false);
  const closeControls = useCallback(() => onCloseControls?.(), [onCloseControls]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editingLabelValue, setEditingLabelValue] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaMapRef = useRef<Map<number, HTMLTextAreaElement>>(new Map());
  const dualListRef = useRef<HTMLDivElement>(null);
  const didInitialScrollRef = useRef(false);
  const lastFollowedIdxRef = useRef<number>(-1);

  const activePlayingIdx = useMemo(
    () => subtitles.findIndex((s) => smoothTime >= s.start && smoothTime <= s.end),
    [subtitles, smoothTime]
  );

  useEffect(() => {
    if (!autoFollowActiveLine || activePlayingIdx < 0) return;
    if (!isPlaying && lastFollowedIdxRef.current === activePlayingIdx) return;
    if (lastFollowedIdxRef.current === activePlayingIdx) return;
    lastFollowedIdxRef.current = activePlayingIdx;
    const container = dualListRef.current;
    if (!container) return;
    const rowEl = container.querySelector(`[data-sub-idx="${activePlayingIdx}"]`) as HTMLElement | null;
    if (rowEl) {
      const targetTop = Math.max(
        0,
        (rowEl.offsetTop - container.offsetTop) - (container.clientHeight / 2) + (rowEl.offsetHeight / 2)
      );
      container.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [autoFollowActiveLine, activePlayingIdx, isPlaying]);

  const registerTextarea = useCallback((idx: number, el: HTMLTextAreaElement | null) => {
    if (el) {
      textareaMapRef.current.set(idx, el);
    } else {
      textareaMapRef.current.delete(idx);
    }
  }, []);

  const primaryTrack = useMemo(
    () =>
      referenceTracks.find((t) => t.id === activeReferenceTrackId) ||
      referenceTracks[0] ||
      null,
    [referenceTracks, activeReferenceTrackId]
  );

  const rowModels = useMemo(() => {
    return subtitles.map((sub, idx) => {
      const trackMatches: TrackMatchEntry[] = referenceTracks.map((track) => ({
        trackId: track.id,
        label: track.label,
        fileName: track.fileName,
        match: findMatchingReferenceSubtitle(sub, idx, track.subtitles, matchMode),
      }));

      const primaryEntry = primaryTrack
        ? trackMatches.find((m) => m.trackId === primaryTrack.id)
        : null;

      const refMatch = primaryEntry
        ? primaryEntry.match
        : findMatchingReferenceSubtitle(sub, idx, [], matchMode);

      const cleanTarget = stripASSTags(sub.text || '');
      const cleanRef = stripASSTags(refMatch.text || '');
      const isTranslated = Boolean(
        cleanTarget.length > 0 &&
        cleanRef.length > 0 &&
        cleanTarget.toLowerCase() !== cleanRef.toLowerCase()
      );
      const isPending = Boolean(
        cleanRef.length > 0 &&
        (cleanTarget.length === 0 || cleanTarget.toLowerCase() === cleanRef.toLowerCase())
      );
      return { sub, idx, refMatch, trackMatches, isTranslated, isPending, cleanTarget, cleanRef };
    });
  }, [subtitles, referenceTracks, primaryTrack, matchMode]);

  const stats = useMemo(() => {
    let translated = 0;
    let pending = 0;
    let withRef = 0;
    for (const r of rowModels) {
      if (r.refMatch.text) {
        withRef++;
        if (r.isTranslated) translated++;
        else if (r.isPending) pending++;
      }
    }
    const percent = withRef > 0 ? Math.round((translated / withRef) * 100) : 0;
    return { total: subtitles.length, withRef, translated, pending, percent };
  }, [rowModels, subtitles.length]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rowModels.filter((row) => {
      if (filter === 'pending' && !row.isPending) return false;
      if (filter === 'translated' && !row.isTranslated) return false;
      if (q) {
        const hitTarget = row.cleanTarget.toLowerCase().includes(q) || row.sub.text.toLowerCase().includes(q);
        const hitAnyRef = row.trackMatches.some((tm) =>
          stripASSTags(tm.match.text || '').toLowerCase().includes(q) ||
          tm.match.text.toLowerCase().includes(q)
        );
        const hitRef = row.cleanRef.toLowerCase().includes(q) || row.refMatch.text.toLowerCase().includes(q);
        if (!hitTarget && !hitRef && !hitAnyRef) return false;
      }
      return true;
    });
  }, [rowModels, filter, searchQuery]);

  useEffect(() => {
    if (didInitialScrollRef.current) return;
    const targetIdx = scrollAnchorIdx ?? editingIndex;
    if (targetIdx === null || targetIdx === undefined) {
      didInitialScrollRef.current = true;
      return;
    }
    const raf = requestAnimationFrame(() => {
      const container = dualListRef.current;
      if (!container) return;
      const rowEl = container.querySelector(`[data-sub-idx="${targetIdx}"]`) as HTMLElement | null;
      if (rowEl) {
        container.scrollTop = Math.max(0, rowEl.offsetTop - container.offsetTop - 8);
      }
      didInitialScrollRef.current = true;
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollAnchorIdx, editingIndex, visibleRows.length]);

  const handleDualScroll = useCallback(() => {
    const container = dualListRef.current;
    if (!container || !onVisibleIndexChange) return;
    const threshold = container.scrollTop + container.offsetTop + 16;
    const rows = container.querySelectorAll<HTMLElement>('[data-sub-idx]');
    for (let i = 0; i < rows.length; i++) {
      const el = rows[i];
      if (el.offsetTop + el.offsetHeight > threshold) {
        const idxAttr = el.getAttribute('data-sub-idx');
        if (idxAttr !== null) {
          const parsed = parseInt(idxAttr, 10);
          if (!Number.isNaN(parsed)) onVisibleIndexChange(parsed);
        }
        break;
      }
    }
  }, [onVisibleIndexChange]);

  const focusRow = useCallback((targetIdx: number) => {
    const targetSub = subtitles[targetIdx];
    if (!targetSub) return;
    onSelect(targetIdx);
    onSeek(targetSub.start);
    requestAnimationFrame(() => {
      const el = textareaMapRef.current.get(targetIdx);
      if (el) {
        el.focus();
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }, [subtitles, onSelect, onSeek]);

  const handleJumpRelative = useCallback((fromIdx: number, delta: number) => {
    const pos = visibleRows.findIndex((r) => r.idx === fromIdx);
    if (pos === -1) return;
    const nextRow = visibleRows[pos + delta];
    if (nextRow) {
      focusRow(nextRow.idx);
    }
  }, [visibleRows, focusRow]);

  const handleJumpNextPending = () => {
    const startAfter = editingIndex !== null ? editingIndex : -1;
    const afterMatch = rowModels.find((r) => r.idx > startAfter && r.isPending);
    const wrapMatch = afterMatch || rowModels.find((r) => r.isPending);
    if (wrapMatch) {
      if (filter === 'translated') setFilter('all');
      focusRow(wrapMatch.idx);
    }
  };

  const hasExternalRef = referenceTracks.length > 0;
  const hasSnapshotRef = !hasExternalRef && subtitles.some((s) => s.sourceText !== undefined);

  return (
    <div className="w-full flex flex-col gap-1.5">
      <input
        ref={fileInputRef}
        type="file"
        accept={Capacitor.isNativePlatform() ? "*/*" : ".ass,.ssa,.srt,.vtt"}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadReferenceFile(file);
          }
          e.target.value = '';
        }}
      />

      {notice && (
        <div
          className={cn(
            'px-4 py-2 border-b text-xs flex items-center justify-between gap-2',
            notice.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-200'
          )}
        >
          <span>{notice.message}</span>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              className="p-0.5 text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Dual Compare Controls & Tracks Modal */}
      {isControlsOpen && (
        <div
          className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3"
          onClick={closeControls}
        >
          <div
            className="w-full max-w-lg bg-[#0b0e14] border border-white/[0.08] rounded-[22px] shadow-[0_24px_80px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col max-h-[88dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3.5 bg-[#090c12] border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Languages className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-sm font-semibold text-white truncate">
                  Dual Compare Options
                </h3>
              </div>
              <button
                type="button"
                onClick={closeControls}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close Dual Compare Options"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
              {/* Progress */}
              <div className="flex flex-col gap-1.5 p-3 rounded-lg bg-[#070a10] border border-white/[0.07]">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-zinc-200">
                    {stats.translated} / {stats.withRef} translated ({stats.percent}%)
                  </span>
                  <span className="text-zinc-400">{stats.pending} pending</span>
                </div>
                <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${stats.percent}%` }}
                  />
                </div>
              </div>

              {/* Extra Tracks Manager */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Extra Tracks ({referenceTracks.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      title="Add subtitle files (ENG, JAP, ROM, etc.)"
                    >
                      <Upload className="w-3 h-3" />
                      Add Files
                    </button>
                    {hasExternalRef && (
                      <button
                        type="button"
                        onClick={onClearReferenceFile}
                        className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {hasExternalRef ? (
                  <div className="flex flex-col gap-1.5">
                    {referenceTracks.map((track) => {
                      const isTrackActive = primaryTrack?.id === track.id;
                      const isEditingThis = editingTrackId === track.id;
                      return (
                        <div
                          key={track.id}
                          onClick={() => onSelectActiveTrack(track.id)}
                          className={cn(
                            'flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer',
                            isTrackActive
                              ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
                              : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]'
                          )}
                          title="Click to select this track for Video Ref"
                        >
                          {isEditingThis ? (
                            <input
                              autoFocus
                              value={editingLabelValue}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditingLabelValue(e.target.value.slice(0, 8))}
                              onBlur={() => {
                                const clean = editingLabelValue.trim().toUpperCase();
                                if (clean) onRenameReferenceTrack(track.id, clean);
                                setEditingTrackId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const clean = editingLabelValue.trim().toUpperCase();
                                  if (clean) onRenameReferenceTrack(track.id, clean);
                                  setEditingTrackId(null);
                                } else if (e.key === 'Escape') {
                                  setEditingTrackId(null);
                                }
                              }}
                              className="w-14 bg-black/50 border border-cyan-400/50 rounded px-1.5 py-0.5 text-[10px] font-mono uppercase text-white outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTrackId(track.id);
                                setEditingLabelValue(track.label);
                              }}
                              className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/35 text-cyan-300 hover:bg-black/60 cursor-pointer shrink-0"
                              title="Click to rename (ENG, JAP, ROM...)"
                            >
                              {track.label}
                            </button>
                          )}
                          <span className="flex-1 min-w-0 truncate text-[12px] text-zinc-200">
                            {track.fileName}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                            {track.subtitles.length}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveReferenceTrack(track.id);
                            }}
                            className="p-1 rounded text-zinc-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
                            title={`Remove ${track.label}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                    <p className="text-[11px] text-zinc-500">
                      Label par click karke naam badlein (ENG / JAP) · Track par click karke Video Ref chunein.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 p-3 rounded-lg bg-[#070a10] border border-white/[0.06]">
                    Abhi koi extra track add nahi hua hai. ENG, JAP ya koi bhi subtitle add karne ke liye Add Files dabayein.
                  </p>
                )}
              </div>

              {/* Sync & Display Controls */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-zinc-300">Sync &amp; Display</span>
                <div className="flex flex-wrap items-center gap-2">
                  {hasExternalRef && (
                    <div className="flex items-center bg-[#070a10] border border-white/10 rounded-lg p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onChangeMatchMode('time')}
                        className={cn(
                          'px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer',
                          matchMode === 'time' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        <Clock className="w-3 h-3" />
                        Time Sync
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeMatchMode('index')}
                        className={cn(
                          'px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer',
                          matchMode === 'index' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        <ListOrdered className="w-3 h-3" />
                        Line #
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onToggleVideoRefOverlay}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      showVideoRefOverlay
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200 border-white/10'
                    )}
                  >
                    {showVideoRefOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    Video Ref
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreserveTags((p) => !p)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      preserveTags
                        ? 'bg-cyan-500/12 text-cyan-300 border-cyan-500/30'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200 border-white/10'
                    )}
                  >
                    {preserveTags ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    {preserveTags ? 'Safe Tags' : 'Raw Tags'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRawRefTags((v) => !v)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                      showRawRefTags
                        ? 'bg-white/12 text-white border-white/20'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200 border-white/10'
                    )}
                  >
                    {showRawRefTags ? 'Hide Ref Tags' : 'Show Ref Tags'}
                  </button>
                </div>
              </div>

              {/* Filter & Navigation */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-zinc-300">Filter Lines</span>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-[#070a10] border border-white/[0.08] rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className={cn(
                        'px-2.5 py-1.5 rounded-md text-xs font-medium font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer',
                        filter === 'all' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      All ({stats.total})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter('pending')}
                      className={cn(
                        'px-2.5 py-1.5 rounded-md text-xs font-medium font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer',
                        filter === 'pending' ? 'bg-amber-500/20 text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Pending ({stats.pending})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter('translated')}
                      className={cn(
                        'px-2.5 py-1.5 rounded-md text-xs font-medium font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer',
                        filter === 'translated' ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Done ({stats.translated})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      closeControls();
                      handleJumpNextPending();
                    }}
                    disabled={stats.pending === 0}
                    className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border border-white/10 text-xs font-medium flex items-center gap-1.5 disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
                    Next Pending
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-[#090c12] border-t border-white/[0.08] flex items-center justify-end">
              <button
                type="button"
                onClick={closeControls}
                className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty Project State */}
      {subtitles.length === 0 ? (
        <div className="py-16 px-4 flex flex-col items-center justify-center text-center gap-3 afx-studio-panel">
          <Languages className="w-8 h-8 text-slate-500" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-200">Koi subtitle file loaded nahi hai</p>
            <p className="text-xs text-slate-500 max-w-sm">
              Pehle apni subtitle file (.ass / .srt) open karein, phir original English file load karke side-by-side Hinglish translate karein.
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={dualListRef}
          onScroll={handleDualScroll}
          className="flex flex-col gap-2 max-h-[620px] overflow-y-auto pr-1 custom-scrollbar"
        >
          {visibleRows.length === 0 ? (
            <div className="py-14 px-4 text-center flex flex-col items-center gap-2 afx-studio-panel">
              <p className="text-sm text-zinc-300 font-medium">Is filter mein koi line nahi mili</p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-4 cursor-pointer"
              >
                Sabhi {stats.total} lines dekhein
              </button>
            </div>
          ) : (
            visibleRows.map(({ sub, idx, refMatch, trackMatches, isTranslated }) => (
              <CompareRow
                key={`${sub.id || 'cmp'}_${idx}`}
                sub={sub}
                idx={idx}
                refMatch={refMatch}
                trackMatches={trackMatches}
                isActive={smoothTime >= sub.start && smoothTime <= sub.end}
                isSelected={editingIndex === idx}
                isTranslated={isTranslated}
                preserveTags={preserveTags}
                showRawRefTags={showRawRefTags}
                onSeek={onSeek}
                onPlay={onPlay}
                onSelect={onSelect}
                onEdit={onEdit}
                onSplit={onSplit}
                onMergeNext={onMergeNext}
                canMergeNext={idx < subtitles.length - 1}
                onOpenFx={onOpenFx}
                onCopyStyle={onCopyStyle}
                isStyleJustCopied={styleCopyFeedbackId === sub.id}
                hasCopiedStyle={hasCopiedStyle}
                onApplyCopiedStyle={onApplyCopiedStyle}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onUpdateStart={onUpdateStart}
                onUpdateEnd={onUpdateEnd}
                onUpdateText={onUpdateText}
                onUpdateGender={onUpdateGender}
                isConvertingGender={convertingGenderIdx === idx}
                onPushToHistory={onPushToHistory}
                onJumpRelative={handleJumpRelative}
                registerTextarea={registerTextarea}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
});
