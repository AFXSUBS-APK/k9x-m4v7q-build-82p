import React, { useState, useMemo } from 'react';
import { ArrowLeft, Check, ClipboardPaste, Trash2, Replace } from 'lucide-react';

interface TReplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (text: string) => void;
}

export function TReplaceModal({ isOpen, onClose, onApply }: TReplaceModalProps) {
  const [text, setText] = useState('');

  const detectedLinesCount = useMemo(() => {
    if (!text.trim()) return 0;
    return text
      .split(/\r?\n/)
      .filter((line) => line.trim().startsWith('Dialogue:')).length;
  }, [text]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApply(text);
    setText('');
    onClose();
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      // Clipboard permission may require manual paste
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#070a10] text-white flex flex-col">
      {/* Sticky App Header */}
      <header className="px-4 py-3 border-b border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition-all cursor-pointer active:scale-95 shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
              <Replace className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white tracking-wider uppercase truncate">
                TEXT REPLACE
              </h2>
              <p className="text-[10.5px] text-zinc-400 truncate">
                Paste ASS lines to replace matching timestamps
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePaste}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5"
            title="Paste from clipboard"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Paste</span>
          </button>
          {text && (
            <button
              type="button"
              onClick={() => setText('')}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 border border-white/[0.08] transition-all cursor-pointer"
              title="Clear"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Full-Height Editor */}
      <div className="flex-1 flex flex-col max-w-2xl w-full mx-auto p-4 gap-2.5 min-h-0">
        <div className="flex items-center justify-between px-1 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            ASS Dialogue Lines
          </span>
          <span className="text-[11px] font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-lg tabular-nums">
            {detectedLinesCount} {detectedLinesCount === 1 ? 'line' : 'lines'} detected
          </span>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="flex-1 w-full bg-[#0c111d] border border-white/[0.09] focus:border-amber-400/50 rounded-2xl p-3.5 text-xs sm:text-sm text-zinc-100 font-mono leading-relaxed resize-none outline-none transition-all custom-scrollbar placeholder-zinc-600"
          placeholder="Dialogue: 1,0:20:33.96,0:20:35.63,Q1,,0,0,0,,hello darling..."
        />
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="px-4 py-3 border-t border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl shrink-0">
        <div className="max-w-2xl w-full mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!text.trim()}
            className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.25)]"
          >
            <Check className="w-4 h-4" />
            <span>Replace{detectedLinesCount > 0 ? ` (${detectedLinesCount})` : ''}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
