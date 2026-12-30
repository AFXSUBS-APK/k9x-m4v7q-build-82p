import React, { memo, useEffect, useRef, useCallback, useMemo } from 'react';
import { Subtitle, formatTime } from '../lib/subtitleUtils';
import { AlertTriangle, Clock, Play, FileSpreadsheet } from 'lucide-react';

interface AegisubSpreadsheetGridProps {
  subtitles: Subtitle[];
  smoothTime: number;
  editingIndex: number | null;
  convertingIndex?: number | null;
  onSeek: (start: number) => void;
  onSelect: (idx: number) => void;
  onPlay: (start: number) => void;
  searchQuery: string;
  onUpdateGender?: (idx: number, gender: 'male' | 'female' | 'other') => void;
  scrollAnchorIdx?: number | null;
  onVisibleIndexChange?: (idx: number) => void;
  autoFollowActiveLine?: boolean;
  isPlaying?: boolean;
}

export const AegisubSpreadsheetGrid = memo(({
  subtitles,
  smoothTime,
  editingIndex,
  convertingIndex,
  onSeek,
  onSelect,
  onPlay,
  searchQuery,
  onUpdateGender,
  scrollAnchorIdx = null,
  onVisibleIndexChange,
  autoFollowActiveLine = false,
  isPlaying = false
}: AegisubSpreadsheetGridProps) => {

  const gridBodyRef = useRef<HTMLDivElement>(null);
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
    const container = gridBodyRef.current;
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

  useEffect(() => {
    if (didInitialScrollRef.current) return;
    const targetIdx = scrollAnchorIdx ?? editingIndex;
    if (targetIdx === null || targetIdx === undefined) {
      didInitialScrollRef.current = true;
      return;
    }
    const raf = requestAnimationFrame(() => {
      const container = gridBodyRef.current;
      if (!container) return;
      const rowEl = container.querySelector(`[data-sub-idx="${targetIdx}"]`) as HTMLElement | null;
      if (rowEl) {
        container.scrollTop = Math.max(0, rowEl.offsetTop - container.offsetTop - 8);
      }
      didInitialScrollRef.current = true;
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollAnchorIdx, editingIndex, subtitles.length]);

  const handleGridScroll = useCallback(() => {
    const container = gridBodyRef.current;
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

  const query = searchQuery.toLowerCase();
  const hasAnyActor = subtitles.some((s) => Boolean(s.actor && s.actor.trim()));

  return (
    <div className="w-full bg-[#0b0e14] border border-white/[0.08] rounded-[18px] overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
      {/* GRID HEADER CAPTION INFO */}
      <div className="bg-[#090c12] border-b border-white/[0.08] py-2.5 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-semibold text-slate-200">Spreadsheet View</span>
        </div>
        <div className="text-[11px] font-medium text-slate-500">
          Single-click: Play · Double-click: Edit
        </div>
      </div>

      {/* COMPACT EXCEL LAYOUT TABLE CONTAINER */}
      <div className="w-full overflow-x-auto custom-scrollbar">
        <div className="min-w-full sm:min-w-[650px]">
          {/* Header Row */}
          <div className="flex bg-[#070a10] border-b border-white/[0.08] text-[10px] font-semibold uppercase text-slate-400 tracking-wider">
            <div className="w-[30px] sm:w-[38px] px-1 sm:px-2 py-2 border-r border-white/[0.06] text-center shrink-0">#</div>
            <div className="w-[66px] sm:w-[84px] px-1 sm:px-2 py-2 border-r border-white/[0.06] text-center shrink-0">Start</div>
            <div className="w-[66px] sm:w-[84px] px-1 sm:px-2 py-2 border-r border-white/[0.06] text-center shrink-0">End</div>
            <div className="hidden sm:block w-[80px] sm:w-[90px] px-2 py-2 border-r border-white/[0.06] text-left shrink-0">Style</div>
            {hasAnyActor && (
              <div className="min-w-[85px] max-w-[140px] px-2 py-2 border-r border-white/[0.06] text-left shrink-0 text-cyan-400/80">Name</div>
            )}
            <div className="hidden md:block w-[42px] px-1 py-2 border-r border-white/[0.06] text-center shrink-0">L-Marg</div>
            <div className="hidden md:block w-[42px] px-1 py-2 border-r border-white/[0.06] text-center shrink-0">R-Marg</div>
            <div className="hidden md:block w-[42px] px-1 py-2 border-r border-white/[0.06] text-center shrink-0">V-Marg</div>
            <div className="hidden sm:block w-[60px] sm:w-[70px] px-2 py-2 border-r border-white/[0.06] text-left shrink-0">Effect</div>
            <div className="w-[125px] px-2 py-2 border-r border-white/[0.06] text-center shrink-0">Gender</div>
            <div className="flex-1 px-3 py-2 text-left">Dialogue Line</div>
          </div>

          {/* Subtitles Body List */}
          <div
            ref={gridBodyRef}
            onScroll={handleGridScroll}
            className="max-h-[500px] overflow-y-auto custom-scrollbar select-none divide-y divide-[#ffffff03]"
          >
            {subtitles.map((sub, idx) => {
              // Local filters checking
              const isSearching = !!query;
              if (isSearching) {
                const pureText = sub.text.toLowerCase().replace(/\{.*?\}/g, '');
                const rawText = sub.text.toLowerCase();
                if (!pureText.includes(query) && !rawText.includes(query)) {
                  return null;
                }
              }

              const isLineActive = smoothTime >= sub.start && smoothTime <= sub.end;
              const isLineSelected = editingIndex === idx;
              const duration = sub.end - sub.start;
              const isCorruptDuration = duration <= 0 || duration > 15;

              return (
                <div 
                  key={`${sub.id || 'sub'}_${idx}`}
                  data-sub-idx={idx}
                  onClick={() => {
                    onSeek(sub.start);
                    onSelect(idx);
                  }}
                  onDoubleClick={(e) => {
                    e.preventDefault();
                    onSelect(idx);
                  }}
                  className={`flex text-[10px] sm:text-[10.5px] font-mono tabular-nums leading-relaxed transition-colors cursor-pointer group ${
                    isLineSelected 
                      ? 'bg-cyan-500/12 text-white font-semibold ring-1 ring-inset ring-cyan-500/35' 
                      : isLineActive 
                        ? 'bg-emerald-500/10 text-emerald-200 font-medium ring-1 ring-inset ring-emerald-500/25' 
                        : isCorruptDuration 
                          ? 'bg-rose-500/[0.06] hover:bg-rose-500/10 text-rose-200/80' 
                          : 'bg-[#0b0e14] hover:bg-white/[0.03] text-slate-400'
                  }`}
                >
                  {/* # Index column */}
                  <div className={`w-[30px] sm:w-[38px] px-1 sm:px-2 py-1 border-r border-white/5 shrink-0 text-center text-[9px] sm:text-[9.5px] font-black ${isLineSelected ? 'text-cyan-400' : isLineActive ? 'text-emerald-400' : 'text-zinc-600'}`}>
                    {idx + 1}
                  </div>

                  {/* Start coordinate */}
                  <div className="w-[66px] sm:w-[84px] px-1 sm:px-2 py-1 border-r border-white/5 shrink-0 text-center font-bold tracking-tight text-cyan-400/80">
                    {formatTime(sub.start, 'ass')}
                  </div>

                  {/* End coordinate */}
                  <div className="w-[66px] sm:w-[84px] px-1 sm:px-2 py-1 border-r border-white/5 shrink-0 text-center font-bold tracking-tight text-pink-400/80">
                    {formatTime(sub.end, 'ass')}
                  </div>

                  {/* Style column */}
                  <div className={`hidden sm:block w-[80px] sm:w-[90px] px-2 py-1 border-r border-white/5 shrink-0 truncate text-left text-[9px] font-extrabold uppercase tracking-wide ${isLineSelected ? 'text-white' : 'text-white/40'}`}>
                    {sub.style}
                  </div>

                  {/* Character / Actor Name column (only shown when file has names) */}
                  {hasAnyActor && (
                    <div className="min-w-[85px] max-w-[140px] px-2 py-1 border-r border-white/5 shrink-0 text-left text-[9px] font-bold text-cyan-300/90 whitespace-normal break-words" title={sub.actor || ''}>
                      {sub.actor?.trim() || ''}
                    </div>
                  )}

                  {/* Margin columns */}
                  <div className="hidden md:block w-[42px] px-1 py-1 border-r border-white/5 shrink-0 text-center text-zinc-500 font-bold">
                    {sub.marginL || '0'}
                  </div>
                  <div className="hidden md:block w-[42px] px-1 py-1 border-r border-white/5 shrink-0 text-center text-zinc-500 font-bold">
                    {sub.marginR || '0'}
                  </div>
                  <div className="hidden md:block w-[42px] px-1 py-1 border-r border-white/5 shrink-0 text-center text-zinc-500 font-bold">
                    {sub.marginV || '0'}
                  </div>

                  {/* Effect name column */}
                  <div className={`hidden sm:block w-[60px] sm:w-[70px] px-2 py-1 border-r border-white/5 shrink-0 truncate text-left italic text-[9.5px] ${sub.effect ? 'text-[#a855f7]' : 'text-zinc-600'}`}>
                    {sub.effect || 'none'}
                  </div>

                  {/* Gender column - NO EMOJIS */}
                  <div className="w-[125px] px-1 py-0.5 border-r border-white/5 shrink-0 flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={convertingIndex === idx}
                      onClick={() => onUpdateGender?.(idx, 'male')}
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold transition-all cursor-pointer ${sub.gender === 'male' ? 'bg-cyan-500 text-white shadow-sm font-black' : 'text-zinc-500 hover:text-white'}`}
                      title="Convert to Male grammar (AI)"
                    >Male</button>
                    <button
                      type="button"
                      disabled={convertingIndex === idx}
                      onClick={() => onUpdateGender?.(idx, 'female')}
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold transition-all cursor-pointer ${sub.gender === 'female' ? 'bg-purple-600 text-white shadow-sm font-black' : 'text-zinc-500 hover:text-white'}`}
                      title="Convert to Female grammar (AI)"
                    >Female</button>
                    <button
                      type="button"
                      disabled={convertingIndex === idx}
                      onClick={() => onUpdateGender?.(idx, 'other')}
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold transition-all cursor-pointer ${(!sub.gender || sub.gender === 'other') ? 'bg-zinc-700 text-white font-black' : 'text-zinc-500 hover:text-white'}`}
                      title="Reset to Original Text"
                    >Other</button>
                    {convertingIndex === idx && (
                      <span className="text-[8px] text-cyan-400 font-bold animate-pulse">...</span>
                    )}
                  </div>

                  {/* Main subtitle raw text (with tags) */}
                  <div className="flex-1 px-2 sm:px-3 py-1 font-sans text-left flex items-center justify-between min-w-0">
                    <span className="whitespace-normal break-all pr-2">
                      {sub.text}
                    </span>

                    {/* Quality Warnings */}
                    <div className="flex items-center gap-1 shrink-0 pl-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {isCorruptDuration && (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" title={`Dialogue timing issue: Duration (${duration.toFixed(1)}s) is too short or too long.`} />
                      )}
                      
                      {/* Play Action Hook */}
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlay(sub.start);
                        }}
                        className="p-0.5 bg-white/5 hover:bg-white/10 rounded transition-colors text-cyan-400 cursor-pointer"
                        title="Play dialogue start"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                      </button>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});
