import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Wand2, X, Check, Loader2, Play, Flame, Crown, Heart, MessageSquare, ShieldAlert } from 'lucide-react';
import { ANIME_TONE_OPTIONS, AnimeTone, convertTextToneWithAI } from '../lib/toneUtils';

interface AnimeToneSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedText: string;
  selectedLineIndex?: number;
  totalLinesCount: number;
  onApplyTone: (targetTone: AnimeTone, applyToAll: boolean) => Promise<void>;
}

export const AnimeToneSelectorModal: React.FC<AnimeToneSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedText,
  selectedLineIndex,
  totalLinesCount,
  onApplyTone
}) => {
  const [activeTone, setActiveTone] = useState<AnimeTone>('tapori');
  const [previewText, setPreviewText] = useState<string>('');
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applyToAll, setApplyToAll] = useState<boolean>(false);

  // Generate live preview when active tone or selected text changes
  const handleGeneratePreview = async (tone: AnimeTone) => {
    setActiveTone(tone);
    if (!selectedText.trim()) return;

    setIsPreviewLoading(true);
    try {
      const converted = await convertTextToneWithAI(selectedText, tone);
      setPreviewText(converted);
    } catch (e) {
      console.error(e);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  React.useEffect(() => {
    if (isOpen && selectedText) {
      handleGeneratePreview(activeTone);
    }
  }, [isOpen, selectedText]);

  if (!isOpen) return null;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApplyTone(activeTone, applyToAll);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-[#0b0e14] border border-white/[0.08] rounded-[22px] shadow-[0_24px_80px_rgba(0,0,0,0.72)] w-full max-w-xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-[#090c12] border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#17112e] border border-violet-500/25 text-violet-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  Anime Tone &amp; Dialect Switcher
                </h3>
                <p className="text-xs text-slate-400">
                  Subtitle dialogue ki tone aur speaking style badlein
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Tone Selection Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Select Dialect Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ANIME_TONE_OPTIONS.map((opt) => {
                  const isSelected = activeTone === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleGeneratePreview(opt.id)}
                      className={`flex flex-col text-left p-3.5 rounded-xl border transition-all relative overflow-hidden cursor-pointer ${
                        isSelected 
                          ? 'bg-violet-500/12 border-violet-500/50 text-violet-100' 
                          : 'bg-[#070a10] border-white/[0.08] text-slate-300 hover:bg-[#0f141e] hover:border-white/[0.15]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm flex items-center gap-1.5">
                          <span>{opt.icon}</span> {opt.label}
                        </span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-slate-300">
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-1">{opt.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Preview Comparison */}
            {selectedText && (
              <div className="p-4 rounded-2xl bg-[#070a10] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span>Live Preview Transformation</span>
                  {isPreviewLoading && (
                    <span className="flex items-center gap-1 text-violet-400 text-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Converting...
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-sm">
                  <div className="p-2.5 rounded-xl bg-[#0b0e14] border border-white/[0.07] text-slate-400 text-xs">
                    <span className="text-[10px] uppercase font-semibold text-slate-500 block mb-0.5">Original Line:</span>
                    {selectedText}
                  </div>

                  <div className="p-3 rounded-lg bg-purple-950/30 border border-purple-500/40 text-purple-100 text-sm font-medium">
                    <span className="text-[10px] uppercase font-bold text-purple-400 block mb-0.5 flex items-center gap-1">
                      <Wand2 className="w-3 h-3 text-purple-400" /> 
                      {ANIME_TONE_OPTIONS.find(o => o.id === activeTone)?.label} Dialect:
                    </span>
                    {isPreviewLoading ? (
                      <span className="text-slate-500 italic">Transforming text...</span>
                    ) : (
                      previewText || selectedText
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Scope Selection */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
              <span className="text-xs text-slate-300">Apply to scope:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setApplyToAll(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    !applyToAll 
                      ? 'bg-purple-600 text-white shadow-sm' 
                      : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Selected Line {selectedLineIndex !== undefined ? `#${selectedLineIndex + 1}` : ''}
                </button>
                <button
                  onClick={() => setApplyToAll(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    applyToAll 
                      ? 'bg-purple-600 text-white shadow-sm' 
                      : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  All Lines ({totalLinesCount})
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-t border-slate-700/60">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              disabled={isApplying || isPreviewLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold shadow-lg shadow-purple-950/50 disabled:opacity-50 transition-all"
            >
              {isApplying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Applying Tone...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Convert Tone ({applyToAll ? 'All Lines' : '1 Line'})
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
