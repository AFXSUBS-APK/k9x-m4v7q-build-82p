import React, { useState, useEffect } from 'react';
import { ArrowLeft, Replace, AlertTriangle, Check, X, ArrowUpDown } from 'lucide-react';
import { Subtitle, formatTime } from '../lib/subtitleUtils';

interface BatchEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtitles: Subtitle[];
  onApply: (newSubtitles: Subtitle[]) => void;
}

export function BatchEditorModal({ isOpen, onClose, subtitles, onApply }: BatchEditorModalProps) {
  const [findMode, setFindMode] = useState<'text' | 'regex' | 'style'>('text');
  const [findPrompt, setFindPrompt] = useState('');
  const [replacePrompt, setReplacePrompt] = useState('');
  const [previewSubs, setPreviewSubs] = useState<Subtitle[]>([]);
  const [hasPreview, setHasPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchCase, setMatchCase] = useState(false);

  useEffect(() => {
    setError(null);
    if (!findPrompt) {
      setPreviewSubs([]);
      setHasPreview(false);
      return;
    }

    try {
      let updatedSubs = [...subtitles];
      let matches = 0;

      if (findMode === 'regex') {
        const regex = new RegExp(findPrompt, matchCase ? 'g' : 'gi');
        updatedSubs = updatedSubs.map((sub) => {
          const newText = sub.text.replace(regex, replacePrompt);
          if (newText !== sub.text) {
            matches++;
            return { ...sub, text: newText };
          }
          return sub;
        });
      } else {
        const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escapeRegExp(findPrompt), matchCase ? 'g' : 'gi');
        updatedSubs = updatedSubs.map((sub) => {
          const newText = sub.text.replace(regex, replacePrompt);
          if (newText !== sub.text) {
            matches++;
            return { ...sub, text: newText };
          }
          return sub;
        });
      }

      setPreviewSubs(updatedSubs);
      setHasPreview(true);
      if (matches === 0) setError('No matches found.');
    } catch (err: any) {
      setError(err.message || 'Invalid regular expression.');
      setHasPreview(false);
    }
  }, [findPrompt, replacePrompt, findMode, subtitles, matchCase]);

  if (!isOpen) return null;

  const handleApply = () => {
    if (hasPreview && !error) {
      onApply(previewSubs);
      onClose();
    }
  };

  const changesCount = hasPreview ? previewSubs.filter((sub, i) => sub.text !== subtitles[i].text).length : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#070a10] text-white flex flex-col">
      {/* Sticky Full-Page Header */}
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
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Replace className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white tracking-wider uppercase truncate">
                BATCH EDITOR
              </h2>
              <p className="text-[10.5px] text-zinc-400 truncate">
                Find &amp; replace across all subtitle lines
              </p>
            </div>
          </div>
        </div>

        <span className="text-[11px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
          {changesCount} {changesCount === 1 ? 'match' : 'matches'}
        </span>
      </header>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-2xl w-full mx-auto px-4 py-4 flex flex-col gap-3.5">
          {/* Mode Segmented Bar */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0c111d] rounded-xl border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setFindMode('text')}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                findMode === 'text'
                  ? 'bg-white/[0.1] text-white border border-white/[0.12]'
                  : 'text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              Plain Text
            </button>
            <button
              type="button"
              onClick={() => setFindMode('regex')}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                findMode === 'regex'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                  : 'text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              Regex
            </button>
            <button
              type="button"
              onClick={() => setFindMode('style')}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                findMode === 'style'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-400/40'
                  : 'text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              Style Tags
            </button>
          </div>

          {/* Find & Replace Card */}
          <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 shadow-lg">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-cyan-300 uppercase tracking-wider">
                  Find
                </label>
                <button
                  type="button"
                  onClick={() => setMatchCase((prev) => !prev)}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    matchCase
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                      : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-white'
                  }`}
                >
                  Aa Match Case
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={findPrompt}
                  onChange={(e) => setFindPrompt(e.target.value)}
                  placeholder={findMode === 'regex' ? '^[A-Z].*' : 'Text to find...'}
                  className="w-full bg-[#070a10] border border-white/[0.09] focus:border-cyan-400/60 rounded-xl pl-3.5 pr-9 py-2.5 font-mono text-xs sm:text-sm text-white placeholder-zinc-600 outline-none transition-all"
                />
                {findPrompt && (
                  <button
                    type="button"
                    onClick={() => setFindPrompt('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white cursor-pointer"
                    title="Clear Find"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-cyan-300 uppercase tracking-wider">
                  Replace With
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const prevFind = findPrompt;
                    setFindPrompt(replacePrompt);
                    setReplacePrompt(prevFind);
                  }}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-zinc-400 hover:text-white transition-all cursor-pointer flex items-center gap-1"
                  title="Swap Find & Replace"
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Swap</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={replacePrompt}
                  onChange={(e) => setReplacePrompt(e.target.value)}
                  placeholder="Replacement text..."
                  className="w-full bg-[#070a10] border border-white/[0.09] focus:border-cyan-400/60 rounded-xl pl-3.5 pr-9 py-2.5 font-mono text-xs sm:text-sm text-white placeholder-zinc-600 outline-none transition-all"
                />
                {replacePrompt && (
                  <button
                    type="button"
                    onClick={() => setReplacePrompt('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white cursor-pointer"
                    title="Clear Replace"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Live Preview List */}
          {hasPreview && !error && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                Preview ({changesCount} {changesCount === 1 ? 'line' : 'lines'} will change)
              </span>
              <div className="space-y-2">
                {previewSubs.map((sub, idx) => {
                  if (sub.text === subtitles[idx].text) return null;
                  return (
                    <div
                      key={idx}
                      className="p-3 bg-[#0c111d] rounded-2xl border border-white/[0.07] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                        <span>Line {idx + 1}</span>
                        <span>
                          {formatTime(sub.start, 'srt')} → {formatTime(sub.end, 'srt')}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 text-xs font-mono break-words">
                        <span className="text-rose-400/80 line-through">{subtitles[idx].text}</span>
                        <span className="text-emerald-400">{sub.text}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="px-4 py-3 border-t border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl shrink-0">
        <div className="max-w-2xl w-full mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] rounded-xl font-bold transition-all text-xs text-zinc-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!hasPreview || changesCount === 0 || !!error}
            className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 disabled:opacity-40 text-zinc-950 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.25)]"
          >
            <Check className="w-4 h-4" />
            <span>Apply{changesCount > 0 ? ` (${changesCount})` : ''}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
