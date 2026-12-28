import React, { useState } from 'react';
import { X, Check } from 'lucide-react';

interface TReplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (text: string) => void;
}

export function TReplaceModal({ isOpen, onClose, onApply }: TReplaceModalProps) {
  const [text, setText] = useState('');

  if (!isOpen) return null;

  const handleApply = () => {
    onApply(text);
    setText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0b0e14] border border-white/[0.08] rounded-[22px] w-full max-w-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.72)] flex flex-col max-h-[90dvh]">
        <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center bg-[#090c12] shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-white leading-tight">Text Replace (T Replace)</h2>
            <p className="text-xs text-slate-400 mt-1">Paste ASS dialogue lines to replace existing subtitles with matching timestamps.</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/[0.08] rounded-xl transition-colors cursor-pointer">
            <X className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full h-[50vh] afx-studio-input rounded-2xl p-3.5 text-sm text-slate-200 font-mono resize-y outline-none focus:border-amber-500/50"
              placeholder="Dialogue: 1,0:20:33.96,0:20:35.63,Q1,,0,0,0,,hello darling..."
            />
        </div>
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#090c12] shrink-0 flex justify-end gap-2.5">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-xl transition-colors cursor-pointer">
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={!text.trim()}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" /> Replace
          </button>
        </div>
      </div>
    </div>
  );
}
