import React, { useMemo, useRef, useEffect, useState, memo, useCallback } from 'react';
import { Subtitle } from '../lib/subtitleUtils';
import { Loader2, Edit2, Check, X, GripHorizontal, RotateCcw, ChevronUp, ChevronDown, Play, Keyboard, ArrowLeft } from 'lucide-react';
import { cn } from '../lib/utils';

interface FullscreenActiveSubtitleHUDProps {
  subtitles: Subtitle[];
  currentTime: number;
  convertingGenderIdx: number | null;
  onUpdateGender: (index: number, gender: 'male' | 'female' | 'other') => void;
  onUpdateText?: (index: number, newText: string) => void;
  onSeek?: (start: number) => void;
  isFullscreen?: boolean;
  showEditorControls?: boolean;
}

// Global memory cache for keyboard position & scale across edits
let globalSavedKeyboardPos: { x: number; y: number } | null = null;
let globalSavedKeyboardScale: number = 1.0;

// Standalone, isolated input component with custom lag-free Touch Mini Keyboard
const HUDInlineInput = memo(({ 
  initialText, 
  onSave, 
  onCancel,
  showEditorControls = true
}: { 
  initialText: string; 
  onSave: (text: string) => void; 
  onCancel: () => void; 
  showEditorControls?: boolean;
}) => {
  const [val, setVal] = useState(initialText);
  const [isCaps, setIsCaps] = useState(false);
  const [showVirtualKb, setShowVirtualKb] = useState(true);
  const [kbScale, setKbScale] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('hud_mini_kb_scale');
      if (stored) {
        const num = parseFloat(stored);
        if (!isNaN(num) && num >= 0.6 && num <= 1.8) {
          globalSavedKeyboardScale = num;
          return num;
        }
      }
    } catch {
      // ignore
    }
    return globalSavedKeyboardScale || 1.0;
  });
  
  // Load saved position from memory or localStorage
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>(() => {
    if (globalSavedKeyboardPos) return globalSavedKeyboardPos;
    try {
      const stored = localStorage.getItem('hud_mini_kb_pos');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          globalSavedKeyboardPos = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return { x: 0, y: 0 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isSymbolsMode, setIsSymbolsMode] = useState(false);
  const dragStartRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number; active: boolean; moved: boolean }>({ startX: 0, startY: 0, initialX: 0, initialY: 0, active: false, moved: false });
  const inputRef = useRef<HTMLInputElement>(null);

  // Save drag position to memory & localStorage
  const savePos = useCallback((newPos: { x: number; y: number }) => {
    globalSavedKeyboardPos = newPos;
    try {
      localStorage.setItem('hud_mini_kb_pos', JSON.stringify(newPos));
    } catch {
      // ignore
    }
  }, []);

  // Clamp drag position safely inside viewport bounds
  const safeDragX = useMemo(() => {
    const maxOffset = Math.max(80, (window.innerWidth || 360) / 2 - 80);
    return Math.min(maxOffset, Math.max(-maxOffset, dragPos.x));
  }, [dragPos.x]);

  const safeDragY = useMemo(() => {
    const maxUp = Math.max(-400, -(window.innerHeight || 600) + 150);
    const maxDown = Math.max(20, (window.innerHeight || 600) / 3);
    return Math.min(maxDown, Math.max(maxUp, dragPos.y));
  }, [dragPos.y]);

  // Save scale to memory & localStorage
  const [isResizingKb, setIsResizingKb] = useState(false);
  const kbResizeRef = useRef<{ startX: number; origScale: number } | null>(null);

  const applyKbScale = (nextRaw: number) => {
    const next = Math.min(1.6, Math.max(0.7, parseFloat(nextRaw.toFixed(2))));
    setKbScale(next);
    globalSavedKeyboardScale = next;
    try {
      localStorage.setItem('hud_mini_kb_scale', next.toString());
    } catch {
      // ignore
    }
  };

  const keyRowsCaps = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

  const keyRowsLower = [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ];

  const numRow = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const symbolRows = [
    ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'],
    ['-', '_', ':', ';', "'", '"', '/', '\\', '~'],
    ['+', '=', '[', ']', '{', '}', '<', '>', '|']
  ];
  const puncRow = ['\\N', ',', '.', '?'];

  // Smart Cursor Insertion/Deletion & Smooth Horizontal Scroll Keeping Cursor Centered
  const updateCursorAndScroll = (pos: number) => {
    const input = inputRef.current;
    if (!input) return;

    requestAnimationFrame(() => {
      if (!input) return;
      try {
        input.setSelectionRange(pos, pos);
        input.focus({ preventScroll: true });

        const totalLen = Math.max(1, input.value.length);
        const scrollRange = input.scrollWidth - input.clientWidth;
        if (scrollRange > 0) {
          const charWidth = input.scrollWidth / totalLen;
          const cursorPixelX = pos * charWidth;
          const visibleWidth = input.clientWidth;

          let targetScroll = cursorPixelX - visibleWidth / 2;
          targetScroll = Math.max(0, Math.min(scrollRange, targetScroll));
          input.scrollLeft = targetScroll;
        }
      } catch {
        // ignore
      }
    });
  };

  const handleKeyPress = (char: string) => {
    const input = inputRef.current;
    let start = val.length;
    let end = val.length;

    if (input) {
      start = input.selectionStart ?? val.length;
      end = input.selectionEnd ?? val.length;
    }

    const newVal = val.slice(0, start) + char + val.slice(end);
    setVal(newVal);

    const newPos = start + char.length;
    updateCursorAndScroll(newPos);
  };

  const handleBackspace = useCallback(() => {
    const curVal = valRef.current;
    const input = inputRef.current;
    let start = curVal.length;
    let end = curVal.length;

    if (input) {
      start = input.selectionStart ?? curVal.length;
      end = input.selectionEnd ?? curVal.length;
    }

    if (start !== end) {
      const newVal = curVal.slice(0, start) + curVal.slice(end);
      valRef.current = newVal;
      setVal(newVal);
      updateCursorAndScroll(start);
    } else if (start > 0) {
      const newVal = curVal.slice(0, start - 1) + curVal.slice(start);
      valRef.current = newVal;
      setVal(newVal);
      updateCursorAndScroll(start - 1);
    }
  }, []);

  const valRef = useRef(val);
  useEffect(() => {
    valRef.current = val;
  }, [val]);

  const backspaceDelayRef = useRef<number | null>(null);
  const backspaceIntervalRef = useRef<number | null>(null);

  const stopBackspaceRepeat = useCallback(() => {
    if (backspaceDelayRef.current !== null) {
      window.clearTimeout(backspaceDelayRef.current);
      backspaceDelayRef.current = null;
    }
    if (backspaceIntervalRef.current !== null) {
      window.clearInterval(backspaceIntervalRef.current);
      backspaceIntervalRef.current = null;
    }
  }, []);

  const startBackspaceRepeat = useCallback(() => {
    stopBackspaceRepeat();
    handleBackspace();
    backspaceDelayRef.current = window.setTimeout(() => {
      backspaceIntervalRef.current = window.setInterval(() => {
        handleBackspace();
      }, 55);
    }, 320);
  }, [handleBackspace, stopBackspaceRepeat]);

  useEffect(() => stopBackspaceRepeat, [stopBackspaceRepeat]);

  const handleKeyTouch = (action: () => void) => (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    if (dragStartRef.current.moved) return;
    action();
  };

  const handleSpace = () => {
    handleKeyPress(' ');
  };

  // Drag Handlers
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    dragStartRef.current = {
      startX: clientX,
      startY: clientY,
      initialX: dragPos.x,
      initialY: dragPos.y
    };
    setIsDragging(true);
  }, [dragPos]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      const deltaX = clientX - dragStartRef.current.startX;
      const deltaY = clientY - dragStartRef.current.startY;

      const nextPos = {
        x: dragStartRef.current.initialX + deltaX,
        y: dragStartRef.current.initialY + deltaY
      };
      setDragPos(nextPos);
      savePos(nextPos);
    };

    const handleEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, savePos]);

  return (
    <div 
      style={{
        transform: `translate3d(${safeDragX}px, ${safeDragY}px, 0) scale(${kbScale})`,
        transformOrigin: 'bottom center',
        transition: isDragging ? 'none' : 'transform 0.1s ease-out'
      }}
      className="fixed bottom-10 left-1/2 -translate-x-1/2 w-[92vw] max-w-[330px] bg-[#11151f]/90 backdrop-blur-xl p-2 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.7)] border border-white/[0.08] z-[99999] pointer-events-auto overflow-hidden"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        const t = e.target as HTMLElement | null;
        if (!showEditorControls || (t && t.closest('input, [data-kb-resize]'))) return;
        dragStartRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          initialX: dragPos.x,
          initialY: dragPos.y,
          active: true,
          moved: false
        };
      }}
      onPointerMove={(e) => {
        if (!dragStartRef.current.active) return;
        const dx = e.clientX - dragStartRef.current.startX;
        const dy = e.clientY - dragStartRef.current.startY;
        if (!dragStartRef.current.moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          dragStartRef.current.moved = true;
          setIsDragging(true);
        }
        if (dragStartRef.current.moved) {
          const nextPos = {
            x: dragStartRef.current.initialX + dx,
            y: dragStartRef.current.initialY + dy
          };
          setDragPos(nextPos);
          savePos(nextPos);
        }
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (dragStartRef.current.moved) {
          setTimeout(() => { dragStartRef.current.moved = false; }, 0);
        }
        dragStartRef.current.active = false;
        setIsDragging(false);
      }}
      onPointerCancel={() => {
        dragStartRef.current.active = false;
        dragStartRef.current.moved = false;
        setIsDragging(false);
      }}
      onTouchStart={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Top Input Bar (Clean single-surface, no move icon needed) */}
      <div className="flex items-center gap-1.5 px-1.5 pb-2 mb-1.5 border-b border-white/[0.07]">

        {/* Text Input with Touch Cursor Positioning */}
        <input 
          ref={inputRef}
          type="text"
          inputMode="none"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') onSave(val);
            if (e.key === 'Escape') onCancel();
          }}
          placeholder="Edit subtitle..."
          className="bg-transparent text-white text-[13px] font-medium outline-none flex-1 px-1 py-0.5 min-w-0 placeholder:text-zinc-500"
        />

        {/* Cancel Action */}
        <button
          type="button"
          onClick={handleKeyTouch(onCancel)}
          className="w-7 h-7 rounded-full hover:bg-white/[0.1] text-zinc-400 hover:text-white cursor-pointer transition-all shrink-0 active:scale-90 flex items-center justify-center"
          title="Close Keyboard (Cancel)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mini Virtual Touch Keyboard (Flat Material You Gboard style) */}
      {showVirtualKb && (
        <div className="flex flex-col gap-[5px] px-0.5 pb-1 select-none w-full mx-auto overflow-hidden">
          {/* Numbers Row */}
          <div className="flex items-center justify-center gap-[4px]">
            {numRow.map(num => (
              <button
                key={num}
                type="button"
                onClick={handleKeyTouch(() => handleKeyPress(num))}
                className="h-5.5 flex-1 bg-white/[0.06] hover:bg-white/[0.12] active:bg-white/25 text-zinc-300 rounded-md text-[10.5px] font-medium transition-all active:scale-95 flex items-center justify-center"
              >
                {num}
              </button>
            ))}
          </div>

          {/* Letter or Symbols Rows */}
          {(isSymbolsMode ? symbolRows : (isCaps ? keyRowsCaps : keyRowsLower)).map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-[4px]">
              {rIdx === 2 && !isSymbolsMode && (
                <button
                  type="button"
                  onClick={handleKeyTouch(() => setIsCaps(prev => !prev))}
                  className={cn(
                    "h-6.5 px-2 flex items-center justify-center rounded-md text-[11px] font-semibold transition-all shrink-0 active:scale-95",
                    isCaps 
                      ? "bg-white text-zinc-950" 
                      : "bg-white/[0.1] text-zinc-300"
                  )}
                  title="Toggle Shift / Case"
                >
                  ⇧
                </button>
              )}

              {row.map(char => (
                <button
                  key={char}
                  type="button"
                  onClick={handleKeyTouch(() => handleKeyPress(char))}
                  className="h-6.5 flex-1 bg-white/[0.09] hover:bg-white/[0.15] active:bg-white/30 text-white rounded-md text-[11.5px] font-medium transition-all active:scale-90 flex items-center justify-center"
                >
                  {char}
                </button>
              ))}

              {rIdx === 2 && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.cancelable) e.preventDefault();
                    startBackspaceRepeat();
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    stopBackspaceRepeat();
                  }}
                  onPointerCancel={stopBackspaceRepeat}
                  onPointerLeave={stopBackspaceRepeat}
                  className="h-6.5 px-2 bg-white/[0.1] hover:bg-rose-500/25 active:bg-rose-500/40 text-zinc-200 hover:text-rose-200 rounded-md text-[11px] font-semibold transition-all shrink-0 active:scale-95 flex items-center justify-center touch-none"
                  title="Backspace (Hold to delete continuously)"
                >
                  ⌫
                </button>
              )}
            </div>
          ))}

          {/* Bottom Bar: ?123, \N, Comma, Wide Space Bar, Dot, Question, Save Check */}
          <div className="flex items-center gap-[4px] pt-[1px]">
            <button
              type="button"
              onClick={handleKeyTouch(() => setIsSymbolsMode(prev => !prev))}
              className={cn(
                "h-6.5 px-2 rounded-md text-[10px] font-bold transition-all active:scale-95 flex items-center justify-center shrink-0",
                isSymbolsMode
                  ? "bg-white text-zinc-950"
                  : "bg-white/[0.1] hover:bg-white/[0.16] text-zinc-200"
              )}
              title="Toggle Symbols (?123 / ABC)"
            >
              {isSymbolsMode ? 'ABC' : '?123'}
            </button>

            {puncRow.slice(0, 2).map(p => (
              <button
                key={p}
                type="button"
                onClick={handleKeyTouch(() => handleKeyPress(p))}
                className="h-6.5 px-2 bg-white/[0.07] hover:bg-white/[0.14] active:bg-white/25 text-zinc-300 rounded-md text-[10.5px] font-medium transition-all active:scale-95 flex items-center justify-center shrink-0"
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              onClick={handleKeyTouch(handleSpace)}
              className="h-6.5 flex-1 bg-white/[0.09] hover:bg-white/[0.15] active:bg-white/25 text-zinc-300 rounded-md text-[10px] font-medium transition-all active:scale-95 flex items-center justify-center"
            >
              Space
            </button>

            {puncRow.slice(2, 4).map(p => (
              <button
                key={p}
                type="button"
                onClick={handleKeyTouch(() => handleKeyPress(p))}
                className="h-6.5 px-2 bg-white/[0.07] hover:bg-white/[0.14] active:bg-white/25 text-zinc-300 rounded-md text-[10.5px] font-medium transition-all active:scale-95 flex items-center justify-center shrink-0"
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              onClick={handleKeyTouch(() => onSave(val))}
              className="h-6.5 px-3 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 rounded-md text-[11px] font-bold transition-all shrink-0 active:scale-95 flex items-center justify-center gap-1"
              title="Save Changes"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}

      {/* Corner Touch-Drag Resize Handle */}
      {showEditorControls && (
        <>
          {isResizingKb && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[10px] font-mono font-bold text-cyan-300 pointer-events-none z-20">
              {Math.round(kbScale * 100)}%
            </div>
          )}
          <div
            data-kb-resize="true"
            onPointerDown={(e) => {
              e.stopPropagation();
              kbResizeRef.current = { startX: e.clientX, origScale: kbScale };
              setIsResizingKb(true);
              try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
            }}
            onPointerMove={(e) => {
              if (!kbResizeRef.current) return;
              e.stopPropagation();
              const dx = e.clientX - kbResizeRef.current.startX;
              applyKbScale(kbResizeRef.current.origScale + dx / 220);
            }}
            onPointerUp={(e) => {
              if (!kbResizeRef.current) return;
              e.stopPropagation();
              kbResizeRef.current = null;
              setIsResizingKb(false);
              try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
            }}
            onPointerCancel={() => {
              kbResizeRef.current = null;
              setIsResizingKb(false);
            }}
            className="absolute bottom-0.5 right-0.5 w-5 h-5 flex items-end justify-end p-1 text-white/45 hover:text-cyan-300 cursor-nwse-resize touch-none z-20"
            title="Drag corner to resize keyboard"
          >
            <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-none stroke-current" strokeWidth="1.7">
              <path d="M11 5L5 11M11 9L9 11" strokeLinecap="round" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
});

HUDInlineInput.displayName = 'HUDInlineInput';

// Sub-component for individual subtitle row with strict memoization comparator
const HUDSubtitleRow = memo(({
  sub,
  idx,
  isActive,
  isLatestActive,
  isConverting,
  currentTime,
  isEditing,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onUpdateGender,
  onSeek,
  showEditorControls = true
}: {
  sub: Subtitle;
  idx: number;
  isActive: boolean;
  isLatestActive?: boolean;
  isConverting: boolean;
  currentTime: number;
  isEditing: boolean;
  onStartEdit: () => void;
  onSaveEdit: (newText: string) => void;
  onCancelEdit: () => void;
  onUpdateGender: (index: number, gender: 'male' | 'female' | 'other') => void;
  onSeek?: (start: number) => void;
  showEditorControls?: boolean;
}) => {
  const cleanText = useMemo(() => {
    return sub.text.replace(/\{.*?\}/g, '').trim();
  }, [sub.text]);

  const handleSave = useCallback((newText: string) => {
    onSaveEdit(newText);
  }, [onSaveEdit]);

  const handleCancel = useCallback(() => {
    onCancelEdit();
  }, [onCancelEdit]);

  const progressPercent = useMemo(() => {
    if (!isActive || sub.end <= sub.start) return 0;
    const elapsed = currentTime - sub.start;
    const dur = sub.end - sub.start;
    return Math.min(100, Math.max(0, (elapsed / dur) * 100));
  }, [isActive, currentTime, sub.start, sub.end]);

  return (
    <div 
      data-hud-idx={idx}
      className={cn(
        "flex flex-col gap-0.5 px-2 py-1.5 transition-all group shrink-0 rounded-md relative border-l-3 cursor-pointer select-none pointer-events-auto",
        isLatestActive
          ? "bg-cyan-950/85 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.3)] z-10"
          : isActive 
          ? "bg-cyan-950/60 border-cyan-500/80 text-cyan-100/90 z-10" 
          : "border-transparent opacity-70 hover:opacity-100 hover:bg-black/30 text-white/80"
      )}
      onClick={() => {
        if (!isEditing && onSeek) {
          onSeek(sub.start);
        }
      }}
    >
      <div className="flex items-start justify-between gap-1.5 min-w-0 flex-1">
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-1 shrink-0 mt-0.5">
            <span className={cn(
              "text-[9px] font-mono font-black px-1.5 py-0.5 rounded",
              isActive 
                ? "bg-cyan-950/90 text-cyan-300 border border-cyan-500/50 shadow-xs" 
                : "text-zinc-400 bg-black/40"
            )}>
              {idx + 1}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onSeek) onSeek(sub.start);
              }}
              className={cn(
                "p-1 rounded transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-90",
                isActive 
                  ? "bg-cyan-950/90 text-cyan-300 hover:bg-cyan-900 border border-cyan-500/40 shadow-xs" 
                  : "bg-black/50 text-cyan-400 hover:bg-cyan-500 hover:text-white"
              )}
              title={`Play line ${idx + 1} from ${sub.start.toFixed(1)}s`}
            >
              <Play className="w-2.5 h-2.5 fill-current" />
            </button>
          </div>

          {!isEditing ? (
            <span 
              className={cn(
                "text-[11px] sm:text-[12px] whitespace-normal break-words leading-tight flex-1 cursor-pointer",
                isActive 
                  ? "text-cyan-100 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" 
                  : "text-white/85 font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
              )} 
              title="Click line to jump video time / Tap Pencil ✏️ to edit"
              onClick={(e) => {
                e.stopPropagation();
                if (onSeek) onSeek(sub.start);
              }}
            >
              {cleanText || <span className="italic opacity-60">(empty line)</span>}
            </span>
          ) : (
            <>
              <span className="text-[11px] sm:text-[12px] whitespace-normal break-words leading-tight flex-1 text-amber-300 font-bold italic animate-pulse">
                ✎ Editing line {idx + 1}...
              </span>
              <HUDInlineInput
                initialText={cleanText}
                onSave={handleSave}
                onCancel={handleCancel}
                showEditorControls={showEditorControls}
              />
            </>
          )}
        </div>

        {/* Minimalist Controls */}
        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            disabled={isConverting}
            onClick={(e) => {
              e.stopPropagation();
              onUpdateGender(idx, 'male');
            }}
            className={cn(
              "w-5 h-5 flex items-center justify-center rounded text-[9.5px] font-black tracking-wide transition-all cursor-pointer shadow-xs",
              sub.gender === 'male'
                ? "bg-blue-600 text-white font-bold"
                : isActive
                ? "text-cyan-200 hover:bg-white/10"
                : "text-zinc-300 hover:text-white hover:bg-black/40"
            )}
            title="Male (M)"
          >
            M
          </button>

          <button
            type="button"
            disabled={isConverting}
            onClick={(e) => {
              e.stopPropagation();
              onUpdateGender(idx, 'female');
            }}
            className={cn(
              "w-5 h-5 flex items-center justify-center rounded text-[9.5px] font-black tracking-wide transition-all cursor-pointer shadow-xs",
              sub.gender === 'female'
                ? "bg-purple-600 text-white font-bold"
                : isActive
                ? "text-cyan-200 hover:bg-white/10"
                : "text-zinc-300 hover:text-white hover:bg-black/40"
            )}
            title="Female (F)"
          >
            F
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isEditing) {
                onCancelEdit();
              } else {
                onStartEdit();
              }
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              if (isEditing) {
                onCancelEdit();
              } else {
                onStartEdit();
              }
            }}
            className={cn(
              "w-5 h-5 flex items-center justify-center rounded transition-all cursor-pointer shadow-xs pointer-events-auto",
              isEditing
                ? "bg-emerald-500 text-white"
                : isActive
                ? "text-cyan-200 hover:bg-white/10"
                : "text-amber-300 hover:text-amber-200 hover:bg-black/40"
            )}
            title="Edit Text"
          >
            <Edit2 className="w-2.5 h-2.5" />
          </button>

          {isConverting && (
            <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin mx-0.5" />
          )}
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.sub.text === nextProps.sub.text &&
    prevProps.sub.gender === nextProps.sub.gender &&
    prevProps.isActive === nextProps.isActive &&
    prevProps.isLatestActive === nextProps.isLatestActive &&
    prevProps.isConverting === nextProps.isConverting &&
    prevProps.isEditing === nextProps.isEditing &&
    prevProps.idx === nextProps.idx &&
    (!nextProps.isActive || Math.abs(prevProps.currentTime - nextProps.currentTime) < 0.05)
  );
});

HUDSubtitleRow.displayName = 'HUDSubtitleRow';

const getDefaultTransform = () => {
  if (typeof window === 'undefined') {
    return { x: 8, y: 8, width: 300, height: 290 };
  }

  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const minDim = Math.min(screenW, screenH);
  
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isSmallScreen = minDim < 600 || screenW < 768;

  const isMobile = isTouchDevice || isMobileUA || isSmallScreen;

  if (isMobile) {
    const targetW = Math.min(300, Math.max(220, screenW - 16));
    const targetH = 290;
    return { x: 8, y: 8, width: targetW, height: targetH };
  }

  return { x: 16, y: 16, width: 550, height: 600 };
};

const getInitialTransform = () => {
  try {
    const saved = localStorage.getItem('afx_hud_transform_v3');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number' &&
          typeof parsed.width === 'number' && typeof parsed.height === 'number') {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return getDefaultTransform();
};

export const FullscreenActiveSubtitleHUD: React.FC<FullscreenActiveSubtitleHUDProps> = React.memo(({
  subtitles,
  currentTime,
  convertingGenderIdx,
  onUpdateGender,
  onUpdateText,
  onSeek,
  isFullscreen,
  showEditorControls = true
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Position & Dimensions State
  const [transform, setTransform] = useState(getInitialTransform);

  const [isDragging, setIsDragging] = useState(false);
  const [isSymbolsMode, setIsSymbolsMode] = useState(false);
  const [resizingDir, setResizingDir] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  const dragRef = useRef({
    startX: 0,
    startY: 0,
    initX: 12,
    initY: 12,
    initW: 260,
    initH: 200,
  });

  // Save transform to localStorage
  useEffect(() => {
    localStorage.setItem('afx_hud_transform_v3', JSON.stringify(transform));
  }, [transform]);

  // Find ALL active line indices at currentTime (exact match or 0.15s tolerance)
  const activeIndicesSet = useMemo(() => {
    const set = new Set<number>();
    subtitles.forEach((s, idx) => {
      if (currentTime >= s.start && currentTime <= s.end) {
        set.add(idx);
      }
    });
    // Fallback tolerance buffer (0.15s) if no exact match
    if (set.size === 0) {
      subtitles.forEach((s, idx) => {
        if (currentTime >= (s.start - 0.15) && currentTime <= (s.end + 0.15)) {
          set.add(idx);
        }
      });
    }
    return set;
  }, [subtitles, currentTime]);

  // Find the NEWEST active line index (the one that started most recently) to focus & auto-scroll
  const latestActiveIdx = useMemo(() => {
    if (activeIndicesSet.size === 0) return -1;
    let latestIdx = -1;
    let maxStart = -1;
    activeIndicesSet.forEach((idx) => {
      const sub = subtitles[idx];
      if (sub && sub.start >= maxStart) {
        maxStart = sub.start;
        latestIdx = idx;
      }
    });
    return latestIdx;
  }, [activeIndicesSet, subtitles]);

  // Auto scroll NEWEST active line smoothly into center view
  useEffect(() => {
    if (latestActiveIdx !== -1 && containerRef.current && !isCollapsed) {
      const activeEl = containerRef.current.querySelector(`[data-hud-idx="${latestActiveIdx}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [latestActiveIdx, isCollapsed]);

  // Handle Drag Move Start
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    dragRef.current = {
      startX: clientX,
      startY: clientY,
      initX: transform.x,
      initY: transform.y,
      initW: transform.width,
      initH: transform.height,
    };

    setIsDragging(true);
  }, [transform]);

  // Handle Resize Start
  const handleResizeStart = useCallback((dir: string, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    dragRef.current = {
      startX: clientX,
      startY: clientY,
      initX: transform.x,
      initY: transform.y,
      initW: transform.width,
      initH: transform.height,
    };

    setResizingDir(dir);
  }, [transform]);

  // Drag & Resize Pointer Listener
  useEffect(() => {
    if (!isDragging && !resizingDir) return;

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;

      const dx = clientX - dragRef.current.startX;
      const dy = clientY - dragRef.current.startY;

      if (isDragging) {
        const maxX = Math.max(0, window.innerWidth - dragRef.current.initW);
        const maxY = Math.max(0, window.innerHeight - dragRef.current.initH);
        const newX = Math.min(Math.max(0, dragRef.current.initX + dx), maxX);
        const newY = Math.min(Math.max(0, dragRef.current.initY + dy), maxY);

        setTransform(prev => ({ ...prev, x: newX, y: newY }));
      } else if (resizingDir) {
        const { initX, initY, initW, initH } = dragRef.current;
        let newX = initX;
        let newY = initY;
        let newW = initW;
        let newH = initH;

        const minW = 180;
        const maxW = Math.min(800, window.innerWidth - 10);
        const minH = 80;
        const maxH = Math.min(600, window.innerHeight - 10);

        if (resizingDir.includes('e')) {
          newW = Math.min(Math.max(minW, initW + dx), maxW);
        }
        if (resizingDir.includes('s')) {
          newH = Math.min(Math.max(minH, initH + dy), maxH);
        }
        if (resizingDir.includes('w')) {
          const possibleW = Math.min(Math.max(minW, initW - dx), maxW);
          newX = initX + (initW - possibleW);
          newW = possibleW;
        }
        if (resizingDir.includes('n')) {
          const possibleH = Math.min(Math.max(minH, initH - dy), maxH);
          newY = initY + (initH - possibleH);
          newH = possibleH;
        }

        setTransform({ x: newX, y: newY, width: newW, height: newH });
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      setResizingDir(null);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isDragging, resizingDir]);

  const handleReset = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      localStorage.removeItem('afx_hud_transform_v3');
    } catch {
      // ignore
    }
    setTransform(getDefaultTransform());
    setIsCollapsed(false);
  }, []);

  if (!isFullscreen) return null;

  return (
    <div 
      style={{
        position: 'absolute',
        left: `${transform.x}px`,
        top: `${transform.y}px`,
        width: `${transform.width}px`,
      }}
      className={cn(
        "flex flex-col gap-0.5 pointer-events-auto select-none z-30 transition-all rounded-lg overflow-hidden bg-transparent border-0 outline-none shadow-none",
        (isDragging || resizingDir) && "bg-black/80 ring-1 ring-cyan-400/60 shadow-xl"
      )}
    >
      {/* Header Drag Bar (Only shown if showEditorControls is true) */}
      {showEditorControls && (
        <div 
          onMouseDown={handleDragStart}
          onTouchStart={handleDragStart}
          className="flex items-center justify-between px-1.5 py-0.5 bg-transparent hover:bg-black/40 cursor-move active:cursor-grabbing text-white rounded transition-colors group shrink-0"
          title="Hold & drag to move HUD anywhere on video screen"
        >
          <div className="flex items-center gap-1.5 min-w-0 opacity-70 group-hover:opacity-100">
            <GripHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[10px] font-mono font-bold tracking-wider text-cyan-300 uppercase truncate">
              HUD Editor
            </span>
            <span className="text-[8px] font-mono text-zinc-400 hidden sm:inline">
              ({Math.round(transform.width)}×{Math.round(transform.height)}px)
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="p-1 hover:bg-white/15 text-zinc-400 hover:text-white rounded transition-all cursor-pointer active:scale-95"
              title="Reset position & size to default"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCollapsed(prev => !prev);
              }}
              className="p-1 hover:bg-white/15 text-zinc-400 hover:text-white rounded transition-all cursor-pointer active:scale-95"
              title={isCollapsed ? "Expand HUD" : "Collapse HUD"}
            >
              {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {!isCollapsed && (
        <div className="relative p-1">
          {subtitles.length === 0 ? (
            <div className="py-2 px-2 text-[10px] text-zinc-300 font-medium italic drop-shadow">
              📂 No subtitles loaded
            </div>
          ) : (
            <div 
              ref={containerRef}
              style={{ maxHeight: `${transform.height}px` }}
              className="flex flex-col gap-0.5 overflow-y-auto custom-scrollbar pr-0.5"
            >
              {subtitles.map((sub, idx) => {
                const isConverting = convertingGenderIdx === idx;
                const isActive = activeIndicesSet.has(idx);
                const isLatestActive = idx === latestActiveIdx;

                return (
                  <HUDSubtitleRow
                    key={sub.id || idx}
                    sub={sub}
                    idx={idx}
                    isActive={isActive}
                    isLatestActive={isLatestActive}
                    isConverting={isConverting}
                    currentTime={currentTime}
                    isEditing={editingIdx === idx}
                    onStartEdit={() => setEditingIdx(idx)}
                    onSaveEdit={(newText) => {
                      if (onUpdateText && newText !== sub.text) {
                        onUpdateText(idx, newText);
                      }
                      setEditingIdx(null);
                    }}
                    onCancelEdit={() => setEditingIdx(null)}
                    onUpdateGender={onUpdateGender}
                    onSeek={onSeek}
                    showEditorControls={showEditorControls}
                  />
                );
              })}
            </div>
          )}

          {/* 4 Corners & 4 Sides Invisible Touch/Mouse Resize Handles (Only if showEditorControls is true) */}
          {showEditorControls && (
            <>
              {/* SE Corner (Bottom Right) */}
              <div 
                onMouseDown={(e) => handleResizeStart('se', e)}
                onTouchStart={(e) => handleResizeStart('se', e)}
                className="absolute bottom-0 right-0 w-6 h-6 cursor-se-resize flex items-center justify-center z-40"
                title="Drag corner to resize HUD"
              />

              {/* SW Corner (Bottom Left) */}
              <div 
                onMouseDown={(e) => handleResizeStart('sw', e)}
                onTouchStart={(e) => handleResizeStart('sw', e)}
                className="absolute bottom-0 left-0 w-6 h-6 cursor-sw-resize flex items-center justify-center z-40"
                title="Drag corner to resize HUD"
              />

              {/* NE Corner (Top Right) */}
              <div 
                onMouseDown={(e) => handleResizeStart('ne', e)}
                onTouchStart={(e) => handleResizeStart('ne', e)}
                className="absolute top-0 right-0 w-6 h-6 cursor-ne-resize flex items-center justify-center z-40"
                title="Drag corner to resize HUD"
              />

              {/* NW Corner (Top Left) */}
              <div 
                onMouseDown={(e) => handleResizeStart('nw', e)}
                onTouchStart={(e) => handleResizeStart('nw', e)}
                className="absolute top-0 left-0 w-6 h-6 cursor-nw-resize flex items-center justify-center z-40"
                title="Drag corner to resize HUD"
              />

              {/* Right Edge (E) */}
              <div 
                onMouseDown={(e) => handleResizeStart('e', e)}
                onTouchStart={(e) => handleResizeStart('e', e)}
                className="absolute top-4 bottom-4 right-0 w-3 cursor-e-resize z-30"
              />

              {/* Bottom Edge (S) */}
              <div 
                onMouseDown={(e) => handleResizeStart('s', e)}
                onTouchStart={(e) => handleResizeStart('s', e)}
                className="absolute bottom-0 left-4 right-4 h-3 cursor-s-resize z-30"
              />

              {/* Left Edge (W) */}
              <div 
                onMouseDown={(e) => handleResizeStart('w', e)}
                onTouchStart={(e) => handleResizeStart('w', e)}
                className="absolute top-4 bottom-4 left-0 w-3 cursor-w-resize z-30"
              />

              {/* Top Edge (N) */}
              <div 
                onMouseDown={(e) => handleResizeStart('n', e)}
                onTouchStart={(e) => handleResizeStart('n', e)}
                className="absolute top-0 left-4 right-4 h-3 cursor-n-resize z-30"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
});
