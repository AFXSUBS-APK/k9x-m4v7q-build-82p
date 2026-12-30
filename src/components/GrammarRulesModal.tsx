import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { appConfirm } from '../lib/appNotify';
import { 
  X, 
  Plus, 
  Trash2, 
  Search, 
  ArrowRightLeft, 
  CheckCircle2, 
  Sparkles, 
  RotateCcw,
  BookOpen,
  Sliders,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  WordPair, 
  getStoredCustomWordPairs, 
  saveStoredCustomWordPairs,
  DEFAULT_WORD_PAIRS
} from './WordDictionaryManager';

interface GrammarRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRulesUpdated?: () => void;
}

export const GrammarRulesModal: React.FC<GrammarRulesModalProps> = ({
  isOpen,
  onClose,
  onRulesUpdated
}) => {
  const [pairs, setPairs] = useState<WordPair[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // New Rule Form
  const [newMale, setNewMale] = useState('');
  const [newFemale, setNewFemale] = useState('');
  const [newCategory, setNewCategory] = useState<'verb' | 'pronoun' | 'adjective' | 'phrase' | 'custom'>('custom');
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPairs(getStoredCustomWordPairs());
    }
    const handleSync = (e?: Event) => {
      const customEvt = e as CustomEvent;
      if (customEvt?.detail && Array.isArray(customEvt.detail)) {
        setPairs(customEvt.detail);
      } else {
        setPairs(getStoredCustomWordPairs());
      }
    };
    window.addEventListener('afx_word_rules_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('afx_word_rules_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const m = newMale.trim();
    const f = newFemale.trim();

    if (!m || !f) {
      setStatusMsg({ text: 'Kripya Male aur Female dono words enter karein!', type: 'error' });
      return;
    }

    const mParts = m.split(/[\/,]/).map(s => s.trim()).filter(Boolean);
    const newItems: WordPair[] = [];

    for (const singleM of mParts) {
      const exists = pairs.some(p => p.male.toLowerCase() === singleM.toLowerCase() && p.female.toLowerCase() === f.toLowerCase());
      if (!exists) {
        newItems.push({
          id: `custom_modal_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          male: singleM,
          female: f,
          category: newCategory,
          isCustom: true
        });
      }
    }

    if (newItems.length === 0) {
      setStatusMsg({ text: 'Yeh rule pehle se list me exist karta hai!', type: 'error' });
      return;
    }

    const updated = [...newItems, ...pairs];
    setPairs(updated);
    saveStoredCustomWordPairs(updated);
    setNewMale('');
    setNewFemale('');
    setStatusMsg({ text: `Rule (${mParts.join(', ')} ↔ ${f}) live save ho gaya!`, type: 'success' });
    if (onRulesUpdated) onRulesUpdated();

    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleDeleteRule = (id: string) => {
    const updated = pairs.filter(p => p.id !== id);
    setPairs(updated);
    saveStoredCustomWordPairs(updated);
    setStatusMsg({ text: 'Grammar rule delete ho gaya.', type: 'success' });
    if (onRulesUpdated) onRulesUpdated();
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleResetDefaults = async () => {
    const ok = await appConfirm('Kya aap sabhi grammar rules default state par restore karna chahte hain?', {
      title: 'Reset Grammar Rules',
      confirmText: 'Reset',
      cancelText: 'Cancel',
      destructive: true
    });
    if (ok) {
      setPairs(DEFAULT_WORD_PAIRS);
      saveStoredCustomWordPairs(DEFAULT_WORD_PAIRS);
      setStatusMsg({ text: 'Rules default state par reset ho gaye.', type: 'success' });
      if (onRulesUpdated) onRulesUpdated();
      setTimeout(() => setStatusMsg(null), 2500);
    }
  };

  const filteredPairs = pairs.filter(p => 
    p.male.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.female.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-3xl bg-[#0b0e14] border border-white/10 rounded-3xl shadow-2xl flex flex-col max-h-[88dvh] overflow-hidden text-gray-100"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-white/10 bg-gradient-to-r from-purple-950/30 via-indigo-950/20 to-transparent flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white italic tracking-tight">
                  Grammar Rules Manager
                </h2>
                <p className="text-xs text-gray-400">
                  Gender conversion ke liye custom word rules (e.g., Dekhta ↔ Dekhti) define karein
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-gray-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Status Alert */}
          {statusMsg && (
            <div className={cn(
              "px-5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b shrink-0",
              statusMsg.type === 'success' 
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" 
                : "bg-rose-500/10 text-rose-300 border-rose-500/20"
            )}>
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-white/10">
            {/* Add New Rule Form */}
            <div className="bg-[#0e1222] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-lg">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Add Word Replacement Rule
                </h3>
              </div>

              <form onSubmit={handleAddRule} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4 flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                    Male Form (e.g. Dekhta / Dekhte)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dekhta / Dekhte"
                    value={newMale}
                    onChange={(e) => setNewMale(e.target.value)}
                    className="w-full bg-[#070912] border border-white/10 focus:border-cyan-500/50 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div className="sm:col-span-4 flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-pink-400 uppercase tracking-wider">
                    Female Form (e.g. Dekhti / Chahti)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dekhti"
                    value={newFemale}
                    onChange={(e) => setNewFemale(e.target.value)}
                    className="w-full bg-[#070912] border border-white/10 focus:border-pink-500/50 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full bg-[#070912] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="verb">Verb</option>
                    <option value="pronoun">Pronoun</option>
                    <option value="adjective">Adjective</option>
                    <option value="phrase">Phrase</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2 px-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer shadow-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Rule
                  </button>
                </div>
              </form>
            </div>

            {/* Search & Reset Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search rules..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#0e1222] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-purple-500/50"
                />
              </div>

              <button
                onClick={handleResetDefaults}
                className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-gray-400 hover:text-white border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>
            </div>

            {/* Rules List Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredPairs.map((pair, index) => (
                <div
                  key={`${pair.id}_${index}`}
                  className={cn(
                    "bg-[#0e1222] border rounded-xl p-3 flex items-center justify-between gap-2 transition-all",
                    pair.isCustom ? "border-amber-500/30 bg-amber-950/[0.05]" : "border-white/5"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-xs font-bold text-cyan-300 font-mono bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/20 truncate">
                      {pair.male}
                    </span>
                    <ArrowRightLeft className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span className="text-xs font-bold text-pink-300 font-mono bg-pink-950/40 px-2 py-0.5 rounded border border-pink-500/20 truncate">
                      {pair.female}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {pair.isCustom && (
                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Custom
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteRule(pair.id)}
                      className="p-1 text-gray-500 hover:text-rose-400 rounded hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete Rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {filteredPairs.length === 0 && (
                <div className="col-span-full py-8 text-center text-xs text-gray-500">
                  Koi grammar rule match nahi hua.
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-white/10 bg-[#070912] flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">
              Total Rules: <strong className="text-white">{pairs.length}</strong>
            </span>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-white/10 hover:bg-white/15 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
