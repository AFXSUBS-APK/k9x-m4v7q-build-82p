import React, { useState, useEffect, useMemo } from 'react';
import {
  Scissors,
  GitMerge,
  X,
  Plus,
  Minus,
  Clock,
  Lock,
  Unlock,
  Check,
  ArrowDown,
  CornerDownLeft,
  Space,
} from 'lucide-react';
import {
  Subtitle,
  formatTime,
  stripASSTags,
  computeSmartSplit,
  computeSplitTime,
  mergeSubtitleLines,
  SplitTimingMode,
  MergeSeparator,
} from '../lib/subtitleUtils';
import { cn } from '../lib/utils';

interface SplitSubtitleModalProps {
  isOpen: boolean;
  subtitle: Subtitle | null;
  lineIndex: number | null;
  currentTime: number;
  onClose: () => void;
  onConfirmSplit: (
    lineIndex: number,
    part1Text: string,
    part2Text: string,
    splitTime: number
  ) => void;
}

export const SplitSubtitleModal: React.FC<SplitSubtitleModalProps> = ({
  isOpen,
  subtitle,
  lineIndex,
  currentTime,
  onClose,
  onConfirmSplit,
}) => {
  const [prefixTags, setPrefixTags] = useState('');
  const [keepTagsOnBoth, setKeepTagsOnBoth] = useState(true);
  const [part1Body, setPart1Body] = useState('');
  const [part2Body, setPart2Body] = useState('');
  const [timingMode, setTimingMode] = useState<SplitTimingMode>('proportional');
  const [splitTime, setSplitTime] = useState(0);

  const canUsePlayhead = Boolean(
    subtitle &&
      currentTime > subtitle.start + 0.05 &&
      currentTime < subtitle.end - 0.05
  );

  useEffect(() => {
    if (!isOpen || !subtitle) return;
    const smart = computeSmartSplit(subtitle.text || '');
    setPrefixTags(smart.prefixTags);
    setKeepTagsOnBoth(true);
    setPart1Body(smart.part1Body);
    setPart2Body(smart.part2Body);
    const defaultMode: SplitTimingMode = 'proportional';
    setTimingMode(defaultMode);
    setSplitTime(
      computeSplitTime(
        subtitle.start,
        subtitle.end,
        smart.part1Body,
        smart.part2Body,
        defaultMode,
        currentTime
      )
    );
  }, [isOpen, subtitle?.id, subtitle?.text, subtitle?.start, subtitle?.end]);

  // Recompute splitTime automatically when mode or texts change (unless user drags slider manually)
  const recalculateTime = (
    nextMode: SplitTimingMode,
    p1: string,
    p2: string
  ) => {
    if (!subtitle) return;
    setTimingMode(nextMode);
    setSplitTime(
      computeSplitTime(
        subtitle.start,
        subtitle.end,
        p1,
        p2,
        nextMode,
        currentTime
      )
    );
  };

  // Word-boundary chips for 1-click split point selection
  const words = useMemo(() => {
    if (!subtitle) return [];
    const { body } = computeSmartSplit(subtitle.text || '') ? { body: subtitle.text.replace(/^(\{[^}]*\})+/, '').trim() } : { body: '' };
    return body.split(/\s+/).filter(Boolean);
  }, [subtitle]);

  if (!isOpen || !subtitle || lineIndex === null) return null;

  const duration = Math.max(0.02, subtitle.end - subtitle.start);
  const minSplit = Number((subtitle.start + Math.min(0.05, duration * 0.1)).toFixed(3));
  const maxSplit = Number((subtitle.end - Math.min(0.05, duration * 0.1)).toFixed(3));
  const clampedSplit = Math.max(minSplit, Math.min(maxSplit, splitTime));

  const dur1 = Math.max(0.01, clampedSplit - subtitle.start);
  const dur2 = Math.max(0.01, subtitle.end - clampedSplit);
  const chars1 = stripASSTags(part1Body).length;
  const chars2 = stripASSTags(part2Body).length;
  const cps1 = chars1 / dur1;
  const cps2 = chars2 / dur2;

  const handleWordSplit = (afterWordIdx: number) => {
    const left = words.slice(0, afterWordIdx + 1).join(' ');
    const right = words.slice(afterWordIdx + 1).join(' ');
    setPart1Body(left);
    setPart2Body(right);
    if (timingMode === 'proportional') {
      setSplitTime(computeSplitTime(subtitle.start, subtitle.end, left, right, 'proportional', currentTime));
    }
  };

  const handleConfirm = () => {
    const finalPart1 = `${prefixTags}${part1Body.trim()}`;
    const finalPart2 = `${keepTagsOnBoth ? prefixTags : ''}${part2Body.trim()}`;
    onConfirmSplit(lineIndex, finalPart1, finalPart2, clampedSplit);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0b0e17] border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#101421] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scissors className="w-4 h-4 text-cyan-400 shrink-0" />
            <h3 className="text-sm font-semibold text-white truncate">
              Split Line #{lineIndex + 1}
            </h3>
            <span className="text-xs font-mono tabular-nums text-zinc-400 hidden sm:inline">
              {formatTime(subtitle.start, 'ass')} → {formatTime(subtitle.end, 'ass')} ({duration.toFixed(2)}s)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close split dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          {/* Quick Word Split Selector */}
          {words.length > 1 && words.length <= 36 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Quick Word Split
                </span>
                <span className="text-[11px] text-zinc-500">
                  Kisi word par click karein uske baad line break karne ke liye
                </span>
              </div>
              <div className="flex flex-wrap gap-1 p-2.5 rounded-lg bg-[#070910] border border-white/[0.07]">
                {words.map((word, wIdx) => {
                  const isLast = wIdx === words.length - 1;
                  return (
                    <button
                      key={`${word}_${wIdx}`}
                      type="button"
                      disabled={isLast}
                      onClick={() => handleWordSplit(wIdx)}
                      className={cn(
                        'px-2 py-0.5 rounded text-xs transition-colors',
                        isLast
                          ? 'text-zinc-500 cursor-default'
                          : 'bg-white/[0.05] hover:bg-cyan-500/20 text-zinc-200 hover:text-cyan-200 border border-white/[0.06] hover:border-cyan-400/40 cursor-pointer'
                      )}
                      title={isLast ? undefined : `Split after "${word}"`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ASS Prefix Tag Preservation Notice */}
          {prefixTags && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-cyan-950/25 border border-cyan-500/20 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {keepTagsOnBoth ? (
                  <Lock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                )}
                <span className="font-mono text-[11px] text-cyan-300 truncate" title={prefixTags}>
                  {prefixTags}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setKeepTagsOnBoth((v) => !v)}
                className="text-[11px] font-medium text-zinc-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {keepTagsOnBoth ? 'Copy tags to both lines' : 'Tags on Part 1 only'}
              </button>
            </div>
          )}

          {/* Two Editable Result Parts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Part 1 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-300">Part 1</span>
                <span className="font-mono tabular-nums text-[11px] text-zinc-400">
                  {formatTime(subtitle.start, 'ass')} → {formatTime(clampedSplit, 'ass')}
                </span>
              </div>
              <textarea
                value={part1Body}
                onChange={(e) => {
                  const val = e.target.value;
                  setPart1Body(val);
                  if (timingMode === 'proportional') {
                    setSplitTime(computeSplitTime(subtitle.start, subtitle.end, val, part2Body, 'proportional', currentTime));
                  }
                }}
                rows={3}
                placeholder="First line text..."
                className="w-full bg-[#070a10] border border-white/10 focus:border-cyan-400/70 rounded-lg p-2.5 text-xs sm:text-sm text-zinc-100 outline-none resize-y leading-relaxed custom-scrollbar"
              />
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500">
                <span>{dur1.toFixed(2)}s · {chars1} chars</span>
                <span className={cps1 > 22 ? 'text-amber-400 font-semibold' : ''}>
                  {cps1.toFixed(1)} cps
                </span>
              </div>
            </div>

            {/* Part 2 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-300">Part 2</span>
                <span className="font-mono tabular-nums text-[11px] text-zinc-400">
                  {formatTime(clampedSplit, 'ass')} → {formatTime(subtitle.end, 'ass')}
                </span>
              </div>
              <textarea
                value={part2Body}
                onChange={(e) => {
                  const val = e.target.value;
                  setPart2Body(val);
                  if (timingMode === 'proportional') {
                    setSplitTime(computeSplitTime(subtitle.start, subtitle.end, part1Body, val, 'proportional', currentTime));
                  }
                }}
                rows={3}
                placeholder="Second line text..."
                className="w-full bg-[#070a10] border border-white/10 focus:border-emerald-400/70 rounded-lg p-2.5 text-xs sm:text-sm text-zinc-100 outline-none resize-y leading-relaxed custom-scrollbar"
              />
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500">
                <span>{dur2.toFixed(2)}s · {chars2} chars</span>
                <span className={cps2 > 22 ? 'text-amber-400 font-semibold' : ''}>
                  {cps2.toFixed(1)} cps
                </span>
              </div>
            </div>
          </div>

          {/* Timing Division Controls */}
          <div className="p-3 rounded-lg bg-[#080a12] border border-white/[0.07] flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Split Timing</span>
                <span className="font-mono tabular-nums text-cyan-300 ml-1">
                  {formatTime(clampedSplit, 'ass')}
                </span>
              </div>

              <div className="flex items-center gap-1 bg-[#05070c] border border-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => recalculateTime('proportional', part1Body, part2Body)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer',
                    timingMode === 'proportional' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  Auto (Length)
                </button>
                <button
                  type="button"
                  onClick={() => recalculateTime('equal', part1Body, part2Body)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer',
                    timingMode === 'equal' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  50 / 50
                </button>
                <button
                  type="button"
                  disabled={!canUsePlayhead}
                  onClick={() => recalculateTime('playhead', part1Body, part2Body)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer',
                    timingMode === 'playhead' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                  title={
                    canUsePlayhead
                      ? `Split at current video time (${formatTime(currentTime, 'ass')})`
                      : 'Video playhead must be inside this line duration'
                  }
                >
                  Video Time
                </button>
              </div>
            </div>

            {/* Fine-tune split point slider */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                {formatTime(subtitle.start, 'ass')}
              </span>
              <input
                type="range"
                min={minSplit}
                max={maxSplit}
                step={0.01}
                value={clampedSplit}
                onChange={(e) => setSplitTime(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                {formatTime(subtitle.end, 'ass')}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#101421] border-t border-white/[0.08] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!part1Body.trim() && !part2Body.trim()}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" />
            Split into 2 Lines
          </button>
        </div>
      </div>
    </div>
  );
};

interface MergeSubtitlesModalProps {
  isOpen: boolean;
  subtitles: Subtitle[];
  startIndex: number | null;
  onClose: () => void;
  onConfirmMerge: (
    startIndex: number,
    count: number,
    mergedSubtitle: Subtitle
  ) => void;
}

export const MergeSubtitlesModal: React.FC<MergeSubtitlesModalProps> = ({
  isOpen,
  subtitles,
  startIndex,
  onClose,
  onConfirmMerge,
}) => {
  const [mergeCount, setMergeCount] = useState(2);
  const [separator, setSeparator] = useState<MergeSeparator>('\\N');
  const [customText, setCustomText] = useState('');
  const [isCustomEdited, setIsCustomEdited] = useState(false);

  const maxAvailable =
    startIndex !== null ? Math.max(0, subtitles.length - startIndex) : 0;

  useEffect(() => {
    if (!isOpen || startIndex === null) return;
    setMergeCount(Math.min(2, maxAvailable));
    setSeparator('\\N');
    setIsCustomEdited(false);
  }, [isOpen, startIndex, maxAvailable]);

  const selectedLines = useMemo(() => {
    if (!isOpen || startIndex === null || mergeCount < 2) return [];
    return subtitles.slice(startIndex, startIndex + mergeCount);
  }, [isOpen, subtitles, startIndex, mergeCount]);

  const autoMerged = useMemo(() => {
    if (selectedLines.length < 2) return null;
    return mergeSubtitleLines(selectedLines, separator);
  }, [selectedLines, separator]);

  useEffect(() => {
    if (autoMerged && !isCustomEdited) {
      setCustomText(autoMerged.text);
    }
  }, [autoMerged, isCustomEdited]);

  if (!isOpen || startIndex === null || !autoMerged || selectedLines.length < 2) {
    return null;
  }

  const finalText = isCustomEdited ? customText : autoMerged.text;
  const cleanPreview = stripASSTags(finalText);
  const duration = Math.max(0.01, autoMerged.end - autoMerged.start);
  const charCount = cleanPreview.replace(/\n/g, '').length;
  const cps = charCount / duration;

  const handleConfirm = () => {
    onConfirmMerge(startIndex, selectedLines.length, {
      ...autoMerged,
      text: finalText,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0b0e17] border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#101421] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <GitMerge className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-sm font-semibold text-white truncate">
              Merge Lines #{startIndex + 1} – #{startIndex + selectedLines.length}
            </h3>
            <span className="text-xs font-mono tabular-nums text-zinc-400 hidden sm:inline">
              {selectedLines.length} lines → 1 line
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close merge dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          {/* Line Count & Join Separator Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-300">Lines to Merge:</span>
              <div className="flex items-center bg-[#070910] border border-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  disabled={mergeCount <= 2}
                  onClick={() => {
                    setMergeCount((c) => Math.max(2, c - 1));
                    setIsCustomEdited(false);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  aria-label="Remove last line from merge"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2.5 font-mono tabular-nums text-xs font-semibold text-white">
                  {selectedLines.length}
                </span>
                <button
                  type="button"
                  disabled={mergeCount >= Math.min(8, maxAvailable)}
                  onClick={() => {
                    setMergeCount((c) => Math.min(Math.min(8, maxAvailable), c + 1));
                    setIsCustomEdited(false);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  aria-label="Include next line in merge"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-300">Join With:</span>
              <div className="flex items-center bg-[#070910] border border-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSeparator('\\N');
                    setIsCustomEdited(false);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer',
                    separator === '\\N' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <CornerDownLeft className="w-3 h-3" />
                  Line Break (\N)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSeparator(' ');
                    setIsCustomEdited(false);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer',
                    separator === ' ' ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Space className="w-3 h-3" />
                  Space
                </button>
              </div>
            </div>
          </div>

          {/* Source Lines Preview List */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-zinc-400">Selected Lines</span>
            <div className="rounded-lg border border-white/[0.08] bg-[#070910] divide-y divide-white/[0.06] max-h-44 overflow-y-auto custom-scrollbar">
              {selectedLines.map((line, offset) => (
                <div key={`${line.id}_${offset}`} className="px-3 py-2 flex items-start gap-3 text-xs">
                  <span className="font-mono tabular-nums text-zinc-500 shrink-0 w-8">
                    #{startIndex + offset + 1}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-cyan-400/80 shrink-0">
                    {formatTime(line.start, 'ass')} → {formatTime(line.end, 'ass')}
                  </span>
                  <p className="text-zinc-200 flex-1 min-w-0 whitespace-pre-wrap break-words">
                    {stripASSTags(line.text) || <span className="italic text-zinc-600">Empty</span>}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center text-zinc-600 -my-1">
            <ArrowDown className="w-4 h-4" />
          </div>

          {/* Merged Result Preview & Editable Box */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-emerald-300">Merged Output</span>
              <span className="font-mono tabular-nums text-[11px] text-zinc-400">
                {formatTime(autoMerged.start, 'ass')} → {formatTime(autoMerged.end, 'ass')} ({duration.toFixed(2)}s)
              </span>
            </div>

            <textarea
              value={finalText}
              onChange={(e) => {
                setCustomText(e.target.value);
                setIsCustomEdited(true);
              }}
              rows={3}
              className="w-full bg-[#070a10] border border-emerald-500/35 focus:border-emerald-400 rounded-lg p-2.5 text-xs sm:text-sm text-zinc-100 outline-none resize-y leading-relaxed custom-scrollbar"
            />

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500">
              <span>{charCount} chars · Style: {autoMerged.style}</span>
              <span className={cps > 22 ? 'text-amber-400 font-semibold' : ''}>
                {cps.toFixed(1)} cps
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#101421] border-t border-white/[0.08] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/10 text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Merge {selectedLines.length} Lines
          </button>
        </div>
      </div>
    </div>
  );
};
