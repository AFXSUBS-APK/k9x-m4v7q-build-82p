import React, { useState, useEffect } from 'react';
import { X, Search, Replace, AlertTriangle, Type, Clock } from 'lucide-react';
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
        updatedSubs = updatedSubs.map(sub => {
          const newText = sub.text.replace(regex, replacePrompt);
          if (newText !== sub.text) {
            matches++;
            return { ...sub, text: newText };
          }
          return sub;
        });
      } else if (findMode === 'text' || findMode === 'style') {
        const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escapeRegExp(findPrompt), matchCase ? 'g' : 'gi');
        updatedSubs = updatedSubs.map(sub => {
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
      if (matches === 0) setError("No matches found.");
    } catch (err: any) {
      setError(err.message || "Invalid regular expression.");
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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="bg-[#0b0e14] border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-white/5 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 rounded-lg text-cyan-400">
              <Type className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">Advanced Batch Editor</h2>
              <p className="text-xs text-gray-400">Find and replace text, tags, and styles using Regex</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-6">
          <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/5">
            <button 
              onClick={() => setFindMode('text')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${findMode === 'text' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
            >
              Plain Text
            </button>
            <button 
              onClick={() => setFindMode('regex')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${findMode === 'regex' ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
            >
              Regular Expression
            </button>
            <button 
              onClick={() => setFindMode('style')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${findMode === 'style' ? 'bg-purple-500/20 text-purple-400' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
            >
              Style Tags
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Find</label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={matchCase}
                    onChange={(e) => setMatchCase(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-white/20 bg-black/40 text-cyan-500 focus:ring-cyan-500/50 focus:ring-offset-0"
                  />
                  <span className="text-xs font-medium text-gray-400 group-hover:text-gray-300 transition-colors">Match Case</span>
                </label>
              </div>
              <input 
                type="text" 
                value={findPrompt}
                onChange={(e) => setFindPrompt(e.target.value)}
                placeholder={findMode === 'regex' ? "^[A-Z].*" : "Text to find..."}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 font-mono text-sm text-white outline-none focus:border-cyan-500/50 focus:bg-white/5 transition-all"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Replace With</label>
              <input 
                type="text" 
                value={replacePrompt}
                onChange={(e) => setReplacePrompt(e.target.value)}
                placeholder="Replacement text..."
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 font-mono text-sm text-white outline-none focus:border-cyan-500/50 focus:bg-white/5 transition-all"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2 text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}
          </div>

          {hasPreview && !error && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-gray-300">Preview ({changesCount} {changesCount === 1 ? 'line' : 'lines'} will change)</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                {previewSubs.map((sub, idx) => {
                  if (sub.text === subtitles[idx].text) return null;
                  return (
                    <div key={idx} className="p-3 bg-black/40 rounded-xl border border-dashed border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono mb-1">
                        <span>Line {idx + 1}</span>
                        <span>{formatTime(sub.start, 'srt')} - {formatTime(sub.end, 'srt')}</span>
                      </div>
                      <div className="flex flex-col gap-1.5 text-xs font-mono">
                        <span className="text-red-400/80 line-through truncate">{subtitles[idx].text}</span>
                        <span className="text-emerald-400">{sub.text}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 border-t border-white/5 flex gap-3 bg-black/20">
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all text-sm"
          >
            Cancel
          </button>
          <button 
            onClick={handleApply}
            disabled={!hasPreview || changesCount === 0 || !!error}
            className="flex-1 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:bg-cyan-500/50 text-black rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm disabled:cursor-not-allowed"
          >
            <Replace className="w-4 h-4" />
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
}
