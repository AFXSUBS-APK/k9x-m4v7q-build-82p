import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { appConfirm } from '../lib/appNotify';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Search, 
  ArrowRightLeft, 
  CheckCircle2, 
  Sparkles, 
  RotateCcw,
  Tag,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { EXTENDED_250_WORD_PAIRS } from '../lib/newGenderPairs';

export interface WordPair {
  id: string;
  male: string;
  female: string;
  category: 'verb' | 'pronoun' | 'adjective' | 'phrase' | 'custom';
  isCustom?: boolean;
}

export const DEFAULT_WORD_PAIRS: WordPair[] = [
  // Verbs (Future)
  { id: 'def_1', male: 'lunga', female: 'lungi', category: 'verb' },
  { id: 'def_2', male: 'loonga', female: 'loongi', category: 'verb' },
  { id: 'def_3', male: 'karunga', female: 'karungi', category: 'verb' },
  { id: 'def_4', male: 'jaunga', female: 'jaungi', category: 'verb' },
  { id: 'def_5', male: 'dunga', female: 'dungi', category: 'verb' },
  { id: 'def_6', male: 'bataunga', female: 'bataungi', category: 'verb' },
  { id: 'def_7', male: 'sununga', female: 'sunungi', category: 'verb' },
  { id: 'def_8', male: 'dekhunga', female: 'dekhungi', category: 'verb' },
  { id: 'def_9', male: 'marunga', female: 'marungi', category: 'verb' },
  { id: 'def_10', male: 'chhodunga', female: 'chhodungi', category: 'verb' },
  { id: 'def_11', male: 'uthoge', female: 'uthogi', category: 'verb' },
  { id: 'def_12', male: 'karoge', female: 'karogi', category: 'verb' },
  { id: 'def_13', male: 'jaoge', female: 'jaogi', category: 'verb' },

  // Verbs (Present / Habitual - Singular -ta & Plural -te)
  { id: 'def_14', male: 'chahta', female: 'chahti', category: 'verb' },
  { id: 'def_15', male: 'chahte', female: 'chahti', category: 'verb' },
  { id: 'def_16', male: 'karta', female: 'karti', category: 'verb' },
  { id: 'def_17', male: 'karte', female: 'karti', category: 'verb' },
  { id: 'def_18', male: 'dekhta', female: 'dekhti', category: 'verb' },
  { id: 'def_19', male: 'dekhte', female: 'dekhti', category: 'verb' },
  { id: 'def_20', male: 'sunta', female: 'sunti', category: 'verb' },
  { id: 'def_21', male: 'sunte', female: 'sunti', category: 'verb' },
  { id: 'def_22', male: 'bolta', female: 'bolti', category: 'verb' },
  { id: 'def_23', male: 'bolte', female: 'bolti', category: 'verb' },
  { id: 'def_24', male: 'rehta', female: 'rehti', category: 'verb' },
  { id: 'def_25', male: 'rehte', female: 'rehti', category: 'verb' },
  { id: 'def_26', male: 'sochta', female: 'sochti', category: 'verb' },
  { id: 'def_27', male: 'sochte', female: 'sochti', category: 'verb' },
  { id: 'def_28_1', male: 'khata', female: 'khati', category: 'verb' },
  { id: 'def_28_2', male: 'khate', female: 'khati', category: 'verb' },
  { id: 'def_28_3', male: 'peeta', female: 'peeti', category: 'verb' },
  { id: 'def_28_4', male: 'peete', female: 'peeti', category: 'verb' },
  { id: 'def_28_5', male: 'sota', female: 'soti', category: 'verb' },
  { id: 'def_28_6', male: 'sote', female: 'soti', category: 'verb' },
  { id: 'def_28_7', male: 'samajhta', female: 'samajhti', category: 'verb' },
  { id: 'def_28_8', male: 'samajhte', female: 'samajhti', category: 'verb' },
  { id: 'def_28_9', male: 'padhta', female: 'padhti', category: 'verb' },
  { id: 'def_28_10', male: 'padhte', female: 'padhti', category: 'verb' },

  // Present/Past Continuous
  { id: 'def_28', male: 'raha', female: 'rahi', category: 'verb' },
  { id: 'def_29', male: 'raha hu', female: 'rahi hu', category: 'phrase' },
  { id: 'def_30', male: 'raha tha', female: 'rahi thi', category: 'phrase' },
  { id: 'def_31', male: 'aagaya', female: 'aagayi', category: 'verb' },
  { id: 'def_32', male: 'gaya', female: 'gayi', category: 'verb' },
  { id: 'def_33', male: 'aaya', female: 'aayi', category: 'verb' },

  // Pronouns & Possessives
  { id: 'def_34', male: 'mera', female: 'meri', category: 'pronoun' },
  { id: 'def_35', male: 'uska', female: 'uski', category: 'pronoun' },
  { id: 'def_36', male: 'iska', female: 'iski', category: 'pronoun' },
  { id: 'def_36_1', male: 'hamara', female: 'hamari', category: 'pronoun' },
  { id: 'def_36_2', male: 'tumhara', female: 'tumhari', category: 'pronoun' },
  { id: 'def_36_3', male: 'apna', female: 'apni', category: 'pronoun' },
  { id: 'def_36_4', male: 'unka', female: 'unki', category: 'pronoun' },

  // Nouns / Relations
  { id: 'def_36_5', male: 'ladka', female: 'ladki', category: 'custom' },
  { id: 'def_36_6', male: 'bhai', female: 'behen', category: 'custom' },
  { id: 'def_36_7', male: 'beta', female: 'beti', category: 'custom' },
  { id: 'def_36_8', male: 'pati', female: 'patni', category: 'custom' },
  { id: 'def_36_9', male: 'bhaiya', female: 'didi', category: 'custom' },
  { id: 'def_36_10', male: 'raja', female: 'rani', category: 'custom' },

  // Adjectives
  { id: 'def_37', male: 'kaisa', female: 'kaisi', category: 'adjective' },
  { id: 'def_38', male: 'aisa', female: 'aisi', category: 'adjective' },
  { id: 'def_39', male: 'waisa', female: 'waisi', category: 'adjective' },
  { id: 'def_40', male: 'bada', female: 'badi', category: 'adjective' },
  { id: 'def_41', male: 'chhota', female: 'chhoti', category: 'adjective' },
  { id: 'def_42', male: 'akela', female: 'akeli', category: 'adjective' },
  { id: 'def_43', male: 'achha', female: 'achhi', category: 'adjective' },
  { id: 'def_43_1', male: 'pyara', female: 'pyari', category: 'adjective' },

  // Multi-word Phrases
  { id: 'def_44', male: 'pavitra hasti tha', female: 'pavitra hasti thi', category: 'phrase' },

  // Extended 250+ Word Pairs
  ...EXTENDED_250_WORD_PAIRS
];

const LOCAL_STORAGE_CUSTOM_WORDS_KEY = 'afx_custom_word_rules_v1';

export function sanitizePairs(pairs: WordPair[]): WordPair[] {
  const seenIds = new Set<string>();
  const seenPairs = new Set<string>();
  const result: WordPair[] = [];

  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    if (!p || !p.male || !p.female) continue;

    const pairKey = `${p.male.trim().toLowerCase()}__${p.female.trim().toLowerCase()}`;
    if (seenPairs.has(pairKey)) {
      continue;
    }
    seenPairs.add(pairKey);

    let id = p.id;
    if (!id || seenIds.has(id)) {
      id = `pair_${i}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    }
    seenIds.add(id);

    result.push({ ...p, id });
  }

  return result;
}

export function getStoredCustomWordPairs(): WordPair[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CUSTOM_WORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Auto-merge new default word pairs if missing
        const existingKeys = new Set(parsed.map((p: WordPair) => `${p.male?.toLowerCase()}__${p.female?.toLowerCase()}`));
        const missing = DEFAULT_WORD_PAIRS.filter(dp => !existingKeys.has(`${dp.male.toLowerCase()}__${dp.female.toLowerCase()}`));
        const merged = missing.length > 0 ? [...parsed, ...missing] : parsed;
        const sanitized = sanitizePairs(merged);
        localStorage.setItem(LOCAL_STORAGE_CUSTOM_WORDS_KEY, JSON.stringify(sanitized));
        return sanitized;
      }
    }
  } catch (e) {
    console.warn("Error reading custom word pairs from localStorage:", e);
  }
  const sanitizedDefaults = sanitizePairs(DEFAULT_WORD_PAIRS);
  return sanitizedDefaults;
}

export function saveStoredCustomWordPairs(pairs: WordPair[]): void {
  try {
    const sanitized = sanitizePairs(pairs);
    localStorage.setItem(LOCAL_STORAGE_CUSTOM_WORDS_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent('afx_word_rules_updated', { detail: sanitized }));
  } catch (e) {
    console.warn("Error saving custom word pairs to localStorage:", e);
  }
}

interface WordDictionaryManagerProps {
  onBackToEditor?: () => void;
  onOpenGrammarModal?: () => void;
}

export const WordDictionaryManager: React.FC<WordDictionaryManagerProps> = ({ onBackToEditor, onOpenGrammarModal }) => {
  const [pairs, setPairs] = useState<WordPair[]>(getStoredCustomWordPairs());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // New Pair Form State
  const [newMale, setNewMale] = useState('');
  const [newFemale, setNewFemale] = useState('');
  const [newCategory, setNewCategory] = useState<'verb' | 'pronoun' | 'adjective' | 'phrase' | 'custom'>('custom');
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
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
  }, []);

  const handleAddPair = (e: React.FormEvent) => {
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
          id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          male: singleM,
          female: f,
          category: newCategory,
          isCustom: true
        });
      }
    }

    if (newItems.length === 0) {
      setStatusMsg({ text: 'Yeh word pair pehle se dictionary me exist karta hai!', type: 'error' });
      return;
    }

    const updated = [...newItems, ...pairs];
    setPairs(updated);
    saveStoredCustomWordPairs(updated);
    setNewMale('');
    setNewFemale('');
    setStatusMsg({ text: `Word rule (${mParts.join(', ')} ↔ ${f}) live save ho gaya!`, type: 'success' });

    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleDeletePair = (id: string) => {
    const updated = pairs.filter(p => p.id !== id);
    setPairs(updated);
    saveStoredCustomWordPairs(updated);
    setStatusMsg({ text: 'Word pair delete ho gaya.', type: 'success' });
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleResetDefaults = async () => {
    const ok = await appConfirm('Kya aap sabhi custom word rules reset karke default dictionary restore karna chahte hain?', {
      title: 'Reset Dictionary',
      confirmText: 'Reset',
      cancelText: 'Cancel',
      destructive: true
    });
    if (ok) {
      setPairs(DEFAULT_WORD_PAIRS);
      saveStoredCustomWordPairs(DEFAULT_WORD_PAIRS);
      setStatusMsg({ text: 'Dictionary default state par reset ho gayi.', type: 'success' });
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  // Filtered list
  const filteredPairs = pairs.filter(p => {
    const matchesSearch = p.male.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.female.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' ? true : 
                            selectedCategory === 'custom' ? p.isCustom : 
                            p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="relative z-10 flex flex-col gap-4 sm:gap-5 text-[#e6ebf2] w-full max-w-5xl mx-auto pb-[max(3.5rem,env(safe-area-inset-bottom))] px-3 sm:px-4">
      {/* Top Banner Header */}
      <div className="afx-studio-card afx-studio-card-cyan p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-[14px] bg-[#0a202b] border border-cyan-500/40 shadow-[0_0_22px_rgba(34,211,238,0.16)] flex items-center justify-center text-cyan-300 shrink-0">
              <BookOpen className="w-5 h-5" strokeWidth={2.1} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.015em]">
                <span className="home-title-shimmer-blue">Words Rules Manager</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#8b95a7] max-w-xl mt-0.5 leading-relaxed">
                Male ↔ Female gender conversion ke custom word rules add aur manage karein.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenGrammarModal && (
              <button
                onClick={onOpenGrammarModal}
                className="px-4 py-2 rounded-full bg-[#17112e] hover:bg-[#221944] text-violet-200 border border-[#4c328a]/80 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Quick Rules
              </button>
            )}
            {onBackToEditor && (
              <button
                onClick={onBackToEditor}
                className="px-4 py-2 rounded-full bg-[#11151e] hover:bg-[#171d29] text-zinc-200 border border-white/[0.12] font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                ← Editor
              </button>
            )}
            <button
              onClick={handleResetDefaults}
              className="px-3.5 py-2 rounded-full bg-[#070a10] hover:bg-white/[0.06] text-[#98a2b3] hover:text-white border border-white/[0.08] text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              title="Reset to default words"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Status Alert Banner */}
      <AnimatePresence>
        {statusMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={cn(
              "p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2.5",
              statusMsg.type === 'success' 
                ? "bg-[#0a221e] border-[#1a5d4a]/80 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            )}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add New Word Form Card */}
      <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          Add New Gender Word Pair
        </h2>

        <form onSubmit={handleAddPair} className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-4 flex flex-col gap-1.5">
            <label className="text-xs font-medium text-cyan-300/90">
              Male Word / Form
            </label>
            <input
              type="text"
              placeholder="e.g. dekhta / dekhte"
              value={newMale}
              onChange={(e) => setNewMale(e.target.value)}
              className="w-full afx-studio-input px-3.5 py-2.5 text-xs sm:text-sm"
            />
          </div>

          <div className="sm:col-span-4 flex flex-col gap-1.5">
            <label className="text-xs font-medium text-pink-300/90">
              Female Word / Form
            </label>
            <input
              type="text"
              placeholder="e.g. uthogi, chahti, karungi"
              value={newFemale}
              onChange={(e) => setNewFemale(e.target.value)}
              className="w-full afx-studio-input px-3.5 py-2.5 text-xs sm:text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#8b95a7]">Category</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as any)}
              className="w-full afx-studio-input px-3 py-2.5 text-xs sm:text-sm cursor-pointer"
            >
              <option value="verb">Verb</option>
              <option value="pronoun">Pronoun</option>
              <option value="adjective">Adjective</option>
              <option value="phrase">Phrase</option>
              <option value="custom">Custom Rule</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#17112e] hover:bg-[#221944] active:scale-95 text-violet-200 border border-[#4c328a]/80 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Word
            </button>
          </div>
        </form>
      </div>

      {/* Controls Bar (Search + Filter Tabs) */}
      <div className="afx-studio-panel p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#647084] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search word in dictionary..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full afx-studio-input pl-10 pr-3 py-2 text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'all', label: `All (${pairs.length})` },
            { id: 'custom', label: `Custom (${pairs.filter(p => p.isCustom).length})` },
            { id: 'verb', label: 'Verbs' },
            { id: 'pronoun', label: 'Pronouns' },
            { id: 'adjective', label: 'Adjectives' },
            { id: 'phrase', label: 'Phrases' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer border whitespace-nowrap",
                selectedCategory === cat.id
                  ? "bg-[#161c2b] text-white border-indigo-400/50"
                  : "bg-[#070a10] text-[#8b95a7] border-white/[0.06] hover:text-white hover:border-white/[0.14]"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Words Grid Display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <AnimatePresence>
          {filteredPairs.map((pair, index) => (
            <motion.div
              key={`${pair.id}_${index}`}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className={cn(
                "afx-studio-card p-4 flex flex-col justify-between gap-3",
                pair.isCustom ? "afx-studio-card-amber border-amber-500/30" : "afx-studio-card-blue"
              )}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  <span className={cn(
                    "capitalize",
                    pair.category === 'verb' ? "text-cyan-300" :
                    pair.category === 'pronoun' ? "text-violet-300" :
                    pair.category === 'adjective' ? "text-pink-300" :
                    pair.category === 'phrase' ? "text-emerald-300" :
                    "text-amber-300"
                  )}>
                    {pair.category}
                  </span>
                  {pair.isCustom && (
                    <span className="text-amber-300">· User Rule</span>
                  )}
                </div>

                <button
                  onClick={() => handleDeletePair(pair.id)}
                  className="p-1.5 text-[#7e8a9f] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Delete Word Pair"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Male <-> Female Word Box */}
              <div className="flex items-center justify-between gap-2 py-0.5">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <span className="text-[10px] font-medium text-cyan-300/80">
                    {pair.male.includes('/') || pair.male.includes(',') ? 'Male (S/P)' : 'Male'}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-white truncate font-mono bg-[#070a10] px-2.5 py-1.5 rounded-xl border border-white/[0.06]" title={pair.male}>
                    {pair.male}
                  </span>
                </div>

                <ArrowRightLeft className="w-3.5 h-3.5 text-[#6f7a8e] shrink-0 mt-4" />

                <div className="flex flex-col gap-1 flex-1 min-w-0 text-right">
                  <span className="text-[10px] font-medium text-pink-300/80">Female</span>
                  <span className="text-xs sm:text-sm font-semibold text-white truncate font-mono bg-[#070a10] px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
                    {pair.female}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredPairs.length === 0 && (
          <div className="col-span-full py-14 flex flex-col items-center justify-center text-center gap-2.5 afx-studio-panel">
            <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
              <Tag className="w-5 h-5 text-[#6f7a8e]" />
            </div>
            <p className="text-sm text-white font-semibold">Koi word match nahi hua</p>
            <p className="text-xs text-[#8b95a7]">Upar form use karke naya custom word pair add karein.</p>
          </div>
        )}
      </div>
    </div>
  );
};
