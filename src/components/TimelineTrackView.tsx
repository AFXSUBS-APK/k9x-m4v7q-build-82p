import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Play, Pause, Plus, Scissors, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '../lib/utils';

interface TimelineSubtitle {
  id?: string | number;
  start: number;
  end: number;
  text: string;
  style?: string;
}

interface TimelineTrackViewProps {
  subtitles: TimelineSubtitle[];
  smoothTime: number;
  duration: number;
  videoUrl: string | null;
  isPlaying: boolean;
  editingIndex: number | null;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSelect: (index: number) => void;
  onAddSubtitle: () => void;
  onUpdateText: (index: number, text: string) => void;
  onUpdateStart: (index: number, start: number) => void;
  onUpdateEnd: (index: number, end: number) => void;
  onSplit: (index: number) => void;
  onDelete: (index: number) => void;
}

function fmtRuler(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function stripTags(raw: string): string {
  return (raw || '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/\\N/g, ' ')
    .trim();
}

export const TimelineTrackView: React.FC<TimelineTrackViewProps> = ({
  subtitles,
  smoothTime,
  duration,
  videoUrl,
  isPlaying,
  editingIndex,
  onTogglePlay,
  onSeek,
  onSelect,
  onAddSubtitle,
  onUpdateText,
  onUpdateStart,
  onUpdateEnd,
  onSplit,
  onDelete,
}) => {
  const [pxPerSec, setPxPerSec] = useState(56);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isUserScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const totalDuration = useMemo(() => {
    const maxSub = subtitles.reduce((m, s) => Math.max(m, s.end || 0), 0);
    return Math.max(duration || 0, maxSub, 30);
  }, [duration, subtitles]);

  // Sample lightweight filmstrip thumbnails when videoUrl changes
  useEffect(() => {
    setThumbs([]);
    if (!videoUrl) return;
    let cancelled = false;
    const vid = document.createElement('video');
    vid.src = videoUrl;
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'metadata';

    const sampleCount = 12;
    const captured: string[] = [];

    const run = async () => {
      await new Promise<void>((resolve) => {
        vid.onloadedmetadata = () => resolve();
        vid.onerror = () => resolve();
      });
      const dur = vid.duration;
      if (!dur || !Number.isFinite(dur) || cancelled) return;

      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 54;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (let i = 0; i < sampleCount; i++) {
        if (cancelled) break;
        const t = Math.min(dur - 0.1, (i + 0.5) * (dur / sampleCount));
        vid.currentTime = Math.max(0, t);
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            vid.removeEventListener('seeked', onSeeked);
            resolve();
          };
          vid.addEventListener('seeked', onSeeked);
          setTimeout(resolve, 600);
        });
        if (cancelled) break;
        try {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          captured.push(canvas.toDataURL('image/jpeg', 0.55));
        } catch {
          // ignore tainted canvas
        }
      }
      if (!cancelled && captured.length > 0) {
        setThumbs(captured);
      }
    };

    run();
    return () => {
      cancelled = true;
      vid.src = '';
    };
  }, [videoUrl]);

  // Keep timeline centered at smoothTime when playing or seeking externally
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || isUserScrollingRef.current) return;
    const targetLeft = smoothTime * pxPerSec;
    if (Math.abs(el.scrollLeft - targetLeft) > 2) {
      el.scrollLeft = targetLeft;
    }
  }, [smoothTime, pxPerSec]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    isUserScrollingRef.current = true;
    const nextTime = Math.max(0, Math.min(totalDuration, el.scrollLeft / pxPerSec));
    onSeek(nextTime);
    if (scrollTimeoutRef.current !== null) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
    }, 120);
  };

  const trackWidth = Math.max(300, Math.ceil(totalDuration * pxPerSec));
  const tickInterval = pxPerSec >= 80 ? 1 : pxPerSec >= 40 ? 2 : 5;
  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let t = 0; t <= totalDuration; t += tickInterval) {
      arr.push(t);
    }
    return arr;
  }, [totalDuration, tickInterval]);

  const activeIndex = useMemo(() => {
    if (editingIndex !== null && subtitles[editingIndex]) return editingIndex;
    const playingIdx = subtitles.findIndex((s) => smoothTime >= s.start && smoothTime <= s.end);
    return playingIdx !== -1 ? playingIdx : (subtitles.length > 0 ? 0 : null);
  }, [editingIndex, subtitles, smoothTime]);

  const activeSub = activeIndex !== null ? subtitles[activeIndex] : null;

  return (
    <div className="flex flex-col gap-2.5 w-full bg-[#090c12] border border-white/[0.08] rounded-2xl p-2.5 select-none">
      {/* Top Time & Zoom Controls */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="w-7 h-7 rounded-full bg-white text-zinc-950 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
          </button>
          <span className="text-xs font-mono font-bold text-white tabular-nums">
            {fmtRuler(smoothTime)} <span className="text-zinc-500">/ {fmtRuler(totalDuration)}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPxPerSec((p) => Math.max(20, p - 12))}
            className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 flex items-center justify-center cursor-pointer"
            title="Zoom Out Timeline"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPxPerSec((p) => Math.min(140, p + 12))}
            className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 flex items-center justify-center cursor-pointer"
            title="Zoom In Timeline"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddSubtitle}
            className="h-7 px-2.5 rounded-lg bg-white text-zinc-950 font-bold text-xs flex items-center gap-1 cursor-pointer active:scale-95"
            title="Add Subtitle at Playhead"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Timeline Stage with Center White Playhead */}
      <div className="relative w-full rounded-xl bg-[#07090d] border border-white/[0.06] overflow-hidden">
        {/* Center Vertical White Playhead */}
        <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] z-30" />

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="w-full overflow-x-auto touch-pan-x scrollbar-none"
        >
          <div
            className="relative py-2"
            style={{
              width: `${trackWidth}px`,
              marginLeft: '50%',
              marginRight: '50%',
            }}
          >
            {/* Time Ruler */}
            <div className="relative h-5 border-b border-white/[0.06] mb-2">
              {ticks.map((t) => (
                <div
                  key={t}
                  className="absolute top-0 flex flex-col items-center -translate-x-1/2"
                  style={{ left: `${t * pxPerSec}px` }}
                >
                  <span className="text-[9.5px] font-mono text-zinc-400 tabular-nums">
                    {fmtRuler(t)}
                  </span>
                  <span className="w-px h-1 bg-zinc-600 mt-0.5" />
                </div>
              ))}
            </div>

            {/* Video Filmstrip Track */}
            <div className="relative h-12 rounded-lg overflow-hidden bg-[#121722] border border-white/[0.08] flex mb-2.5">
              {thumbs.length > 0 ? (
                Array.from({ length: Math.max(1, Math.ceil(trackWidth / 80)) }).map((_, idx) => {
                  const src = thumbs[idx % thumbs.length];
                  return (
                    <img
                      key={idx}
                      src={src}
                      alt=""
                      className="h-full w-20 object-cover shrink-0 opacity-90"
                      draggable={false}
                    />
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center px-3 text-[10px] font-mono text-zinc-500 tracking-wider">
                  {videoUrl ? 'Loading filmstrip...' : 'Preview Filmstrip Track (Load Video for frames)'}
                </div>
              )}
            </div>

            {/* Orange/Amber Subtitle Blocks Track (CapCut / InShot Style) */}
            <div className="relative h-11">
              {subtitles.map((sub, idx) => {
                const left = Math.max(0, sub.start * pxPerSec);
                const width = Math.max(38, (sub.end - sub.start) * pxPerSec);
                const isSelected = idx === activeIndex;
                const clean = stripTags(sub.text) || '(Empty)';
                return (
                  <button
                    key={sub.id ?? idx}
                    type="button"
                    onClick={() => {
                      onSelect(idx);
                      onSeek(sub.start);
                    }}
                    style={{ left: `${left}px`, width: `${width}px` }}
                    className={cn(
                      "absolute top-0 h-10 rounded-lg px-2 flex items-center text-left overflow-hidden transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#f59e0b] text-zinc-950 ring-2 ring-white font-bold z-20 shadow-lg"
                        : "bg-[#d97706]/90 hover:bg-[#e08b00] text-white font-semibold z-10 border border-amber-300/30"
                    )}
                    title={clean}
                  >
                    <span className="text-[11px] truncate whitespace-nowrap w-full">
                      {clean}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Inline Editor for Selected Timeline Block */}
      {activeSub && activeIndex !== null && (
        <div className="bg-[#0d121c] border border-white/[0.08] rounded-xl p-2.5 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
              #{activeIndex + 1}
            </span>
            <input
              type="text"
              value={activeSub.text}
              onChange={(e) => onUpdateText(activeIndex, e.target.value)}
              placeholder="Subtitle text..."
              className="flex-1 bg-[#070a10] border border-white/[0.08] focus:border-amber-400/60 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none min-w-0"
            />
          </div>

          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onUpdateStart(activeIndex, Math.max(0, +(activeSub.start - 0.1).toFixed(2)))}
                className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-mono text-zinc-200 cursor-pointer"
              >
                Start -0.1s
              </button>
              <button
                type="button"
                onClick={() => onUpdateStart(activeIndex, Math.min(activeSub.end - 0.1, +(activeSub.start + 0.1).toFixed(2)))}
                className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-mono text-zinc-200 cursor-pointer"
              >
                +0.1s
              </button>
              <button
                type="button"
                onClick={() => onUpdateEnd(activeIndex, Math.max(activeSub.start + 0.1, +(activeSub.end - 0.1).toFixed(2)))}
                className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-mono text-zinc-200 cursor-pointer"
              >
                End -0.1s
              </button>
              <button
                type="button"
                onClick={() => onUpdateEnd(activeIndex, +(activeSub.end + 0.1).toFixed(2))}
                className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-mono text-zinc-200 cursor-pointer"
              >
                +0.1s
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSplit(activeIndex)}
                className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(activeIndex)}
                className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

