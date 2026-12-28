import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { FileText, ArrowLeft, Save } from 'lucide-react';
import { cn } from '../lib/utils';
import { parseASS, ASSStyle, Subtitle } from '../lib/subtitleUtils';

interface ProjectRawEditorModalProps {
  initialContent: string;
  onClose: () => void;
  onSave: (parsed: {
    header?: string;
    styles?: string;
    playResX?: number;
    playResY?: number;
    layoutResX?: number;
    layoutResY?: number;
    wrapStyle?: number;
    stylesList?: ASSStyle[];
    subtitles?: Subtitle[];
  }) => void;
}

export function ProjectRawEditorModal({ initialContent, onClose, onSave }: ProjectRawEditorModalProps) {
  const [content, setContent] = useState(initialContent);
  const [wrapText, setWrapText] = useState(true);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const lineCount = content ? content.split('\n').length : 0;

  const handleSave = () => {
    try {
      setParseError(null);
      const parsed = parseASS(content);
      onSave(parsed);
    } catch {
      setParseError('Error parsing ASS file. Please check syntax.');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[220] w-full h-[100dvh] bg-[#05070b] flex flex-col overflow-hidden overscroll-none"
    >
      {/* Full-Width Single-Row Page Header (PC & Mobile) */}
      <header className="shrink-0 afx-studio-header px-2.5 sm:px-6 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 sm:w-10 sm:h-10 text-slate-300 hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer shrink-0 flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="hidden sm:flex w-10 h-10 bg-[#0e1b33] border border-blue-500/25 rounded-xl items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] sm:text-lg font-semibold tracking-tight text-white leading-tight truncate">
              FREEDOM EDITOR
            </h3>
            <p className="text-[10.5px] sm:text-xs font-medium text-slate-400 truncate">
              Raw .ASS full page editor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setWrapText(!wrapText)}
            className={cn(
              "justify-center items-center gap-1.5 px-2.5 sm:px-4 h-9 sm:h-10 rounded-xl text-[11px] sm:text-sm font-medium transition-all border whitespace-nowrap shrink-0 cursor-pointer flex",
              wrapText
                ? "bg-cyan-500/12 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/20"
                : "bg-white/[0.04] text-slate-300 border-white/[0.08] hover:bg-white/[0.08]"
            )}
          >
            <span className="sm:hidden">{wrapText ? 'Wrap' : 'No Wrap'}</span>
            <span className="hidden sm:inline">Wrap {wrapText ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="hidden sm:flex justify-center items-center gap-1.5 px-4 h-10 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-colors border border-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="justify-center items-center gap-1.5 px-3 sm:px-5 h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-semibold bg-blue-500 hover:bg-blue-400 text-white border border-blue-400/20 transition-all shadow-lg shadow-blue-500/15 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer flex"
          >
            <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Save</span>
          </button>
        </div>
      </header>

      {parseError && (
        <div className="shrink-0 px-3 sm:px-6 py-2 bg-rose-500/10 border-b border-rose-500/25 text-xs text-rose-300 font-medium">
          {parseError}
        </div>
      )}

      {/* Full-Bleed Edge-to-Edge Editor Area */}
      <div className="flex-1 min-h-0 bg-[#070a10] flex flex-col overflow-hidden">
        <textarea
          className={cn(
            "w-full h-full flex-1 bg-transparent border-0 outline-none font-mono text-[12.5px] sm:text-sm leading-6 sm:leading-7 text-[#73d5e6] px-3 sm:px-6 py-3.5 sm:py-4 resize-none custom-scrollbar overscroll-contain",
            wrapText ? "whitespace-pre-wrap" : "whitespace-pre"
          )}
          value={content}
          onChange={e => {
            setContent(e.target.value);
            if (parseError) setParseError(null);
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          placeholder="[Script Info]..."
        />
      </div>

      {/* Compact Full-Width Status Footer */}
      <footer className="shrink-0 px-3 sm:px-6 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] bg-[#090c12] border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
        <span>{lineCount} lines · {content.length} chars</span>
        <span>{wrapText ? 'Wrap ON' : 'No Wrap'}</span>
      </footer>
    </motion.div>,
    document.body
  );
}

