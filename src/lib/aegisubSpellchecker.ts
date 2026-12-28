/**
 * TypeScript port of Aegisub's spellchecker.h architecture:
 * - SpellChecker interface (CheckWord, GetSuggestions, AddWord, RemoveWord, Language selection)
 * - SpellCheckerFactory singleton provider backed by real Hunspell engine (nspell + dictionary-en)
 * - ASS-aware tokenizer (skips {...} override tags, \p1..\p0 vector drawings, \N/\n/\h escapes)
 * - Persistent personal dictionary stored in localStorage
 */

import nspell, { NSpellInstance } from 'nspell';
import { Subtitle } from './subtitleUtils';
import { DEFAULT_WORD_PAIRS } from '../components/WordDictionaryManager';

export interface SpellChecker {
  checkWord(word: string): boolean;
  getSuggestions(word: string): string[];
  addWord(word: string): void;
  removeWord(word: string): void;
  canAddWord(word: string): boolean;
  canRemoveWord(word: string): boolean;
  getLanguageList(): string[];
  getCurrentLanguage(): string;
  setLanguage(lang: string): void;
}

export interface SpellWordToken {
  word: string;
  start: number;
  end: number;
}

export interface SpellIssue {
  id: string;
  subIndex: number;
  subId: string | number;
  lineNumber: number;
  startTime: number;
  word: string;
  startOffset: number;
  endOffset: number;
  contextBefore: string;
  contextAfter: string;
}

export interface SpellScanOptions {
  ignoreAllCaps: boolean;
  ignoreNumbers: boolean;
  allowHinglish: boolean;
  ignoredWords?: Set<string>;
}

const CUSTOM_DICT_KEY = 'afx_aegisub_spellcheck_dict_v1';
const AFF_URL = '/dictionaries/en/index.aff';
const DIC_URL = '/dictionaries/en/index.dic';

const COMMON_HINGLISH_WORDS = [
  'aap', 'aapka', 'aapki', 'aapke', 'ab', 'abhi', 'accha', 'achha', 'achhi', 'agar',
  'alag', 'andar', 'apna', 'apni', 'apne', 'arre', 'are', 'aur', 'baad', 'baat',
  'bada', 'badi', 'bahar', 'bahut', 'bas', 'behen', 'bhai', 'bhaiya', 'bhi', 'bilkul',
  'bol', 'bola', 'boli', 'chalo', 'chalta', 'chalti', 'chhota', 'chhoti', 'de', 'dekh',
  'dekho', 'didi', 'dil', 'din', 'do', 'door', 'dost', 'dosti', 'dukh', 'duniya',
  'dushman', 'ek', 'galat', 'gaya', 'gayi', 'gaye', 'ghar', 'haan', 'hai', 'hain',
  'hamesha', 'hamara', 'hamari', 'hamare', 'ho', 'hoga', 'hogi', 'hote', 'hu', 'hum',
  'in', 'is', 'iska', 'iski', 'iske', 'itna', 'itni', 'itne', 'ja', 'jaise', 'jana',
  'jao', 'jeena', 'ji', 'jisse', 'jo', 'ka', 'kab', 'kabhi', 'kaha', 'kahan', 'kaise',
  'kaisi', 'kaisa', 'kal', 'kam', 'kaam', 'kar', 'karna', 'karo', 'kaun', 'ke', 'khud',
  'khush', 'khushi', 'ki', 'kisi', 'kiya', 'ko', 'koi', 'kuch', 'kya', 'kyon', 'kyu',
  'kyun', 'kyunki', 'la', 'le', 'lekin', 'liye', 'log', 'lo', 'maa', 'magar', 'main',
  'mana', 'mat', 'matlab', 'mein', 'mera', 'meri', 'mere', 'mil', 'mila', 'mili', 'mujhe',
  'na', 'naam', 'nahi', 'nahin', 'ne', 'neeche', 'niche', 'paas', 'pad', 'par', 'pehle',
  'phir', 'pyaar', 'pyar', 'raat', 'raha', 'rahi', 'rahe', 'reh', 'sab', 'sahi', 'samajh',
  'se', 'shaam', 'shakti', 'shayad', 'shuru', 'sirf', 'soch', 'subah', 'sun', 'suno',
  'taaki', 'tab', 'tak', 'taqat', 'tera', 'teri', 'tere', 'tha', 'thi', 'the', 'thik',
  'theek', 'toh', 'to', 'tu', 'tujhe', 'tum', 'tumhara', 'tumhari', 'tumhare', 'un',
  'unka', 'unki', 'unke', 'upar', 'us', 'uska', 'uski', 'uske', 'waise', 'wala', 'wali',
  'waqt', 'woh', 'wo', 'ya', 'yaad', 'yaar', 'yahan', 'yeh', 'ye', 'zaroor', 'zindagi',
  'zyada', 'senpai', 'sensei', 'sama', 'kun', 'chan', 'san', 'dono', 'oni', 'kami', 'nani',
];

let cachedHinglishSet: Set<string> | null = null;

export function getHinglishAllowSet(): Set<string> {
  if (cachedHinglishSet) return cachedHinglishSet;
  const set = new Set<string>();
  for (const w of COMMON_HINGLISH_WORDS) {
    set.add(w.toLowerCase());
  }
  for (const pair of DEFAULT_WORD_PAIRS) {
    for (const phrase of [pair.male, pair.female]) {
      if (!phrase) continue;
      for (const token of phrase.toLowerCase().split(/[^a-z]+/)) {
        if (token.length > 0) set.add(token);
      }
    }
  }
  cachedHinglishSet = set;
  return set;
}

export function loadCustomDictionary(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_DICT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      .map((w) => w.trim());
  } catch {
    return [];
  }
}

export function saveCustomDictionary(words: string[]): void {
  try {
    const unique = Array.from(new Set(words.map((w) => w.trim()).filter(Boolean)));
    localStorage.setItem(CUSTOM_DICT_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage quota errors
  }
}

export function resetCustomDictionary(): void {
  try {
    localStorage.removeItem(CUSTOM_DICT_KEY);
  } catch {
    // ignore
  }
}

class HunspellSpellChecker implements SpellChecker {
  private engine: NSpellInstance;
  private customWords: Set<string>;
  private lang = 'en_US';
  private suggestionCache = new Map<string, string[]>();

  constructor(aff: string, dic: string, initialCustomWords: string[] = []) {
    this.engine = nspell(aff, dic);
    this.customWords = new Set();
    for (const w of initialCustomWords) {
      const clean = w.trim();
      if (!clean) continue;
      this.customWords.add(clean.toLowerCase());
      this.engine.add(clean);
    }
  }

  checkWord(word: string): boolean {
    const clean = word.trim();
    if (!clean) return true;
    const lower = clean.toLowerCase();
    if (this.customWords.has(lower)) return true;
    return this.engine.correct(clean);
  }

  getSuggestions(word: string): string[] {
    const clean = word.trim();
    if (!clean) return [];
    const cached = this.suggestionCache.get(clean);
    if (cached) return cached;
    const list = this.engine.suggest(clean).slice(0, 12);
    this.suggestionCache.set(clean, list);
    return list;
  }

  addWord(word: string): void {
    const clean = word.trim();
    if (!clean) return;
    this.customWords.add(clean.toLowerCase());
    this.engine.add(clean);
    this.suggestionCache.clear();
    saveCustomDictionary(this.getCustomWordsList());
  }

  removeWord(word: string): void {
    const clean = word.trim();
    if (!clean) return;
    this.customWords.delete(clean.toLowerCase());
    this.engine.remove(clean);
    this.suggestionCache.clear();
    saveCustomDictionary(this.getCustomWordsList());
  }

  getCustomWordsList(): string[] {
    return Array.from(this.customWords).sort((a, b) => a.localeCompare(b));
  }

  canAddWord(word: string): boolean {
    const clean = word.trim().toLowerCase();
    return clean.length > 0 && !this.customWords.has(clean);
  }

  canRemoveWord(word: string): boolean {
    const clean = word.trim().toLowerCase();
    return this.customWords.has(clean);
  }

  getLanguageList(): string[] {
    return ['en_US'];
  }

  getCurrentLanguage(): string {
    return this.lang;
  }

  setLanguage(lang: string): void {
    if (lang === 'en_US') this.lang = lang;
  }
}

let spellCheckerPromise: Promise<HunspellSpellChecker> | null = null;

/**
 * Mirrors Aegisub's SpellCheckerFactory::GetSpellChecker().
 * Lazily fetches the Hunspell .aff and .dic files once and reuses the engine instance.
 */
export const SpellCheckerFactory = {
  async getSpellChecker(): Promise<HunspellSpellChecker> {
    if (!spellCheckerPromise) {
      spellCheckerPromise = (async () => {
        const [affRes, dicRes] = await Promise.all([fetch(AFF_URL), fetch(DIC_URL)]);
        if (!affRes.ok || !dicRes.ok) {
          throw new Error(
            `Failed to load Hunspell dictionary (${affRes.status}/${dicRes.status})`
          );
        }
        const [aff, dic] = await Promise.all([affRes.text(), dicRes.text()]);
        return new HunspellSpellChecker(aff, dic, loadCustomDictionary());
      })().catch((err) => {
        spellCheckerPromise = null;
        throw err;
      });
    }
    return spellCheckerPromise;
  },

  getClasses(): string[] {
    return ['Hunspell (nspell)'];
  },

  resetInstance(): void {
    spellCheckerPromise = null;
  },
};

export type AegisubSpellCheckerInstance = HunspellSpellChecker;

/**
 * Extracts checkable words from raw ASS dialogue text with exact character offsets,
 * skipping override tags ({...}), ASS vector drawing blocks (\p1..\p0), and \N/\n/\h escapes.
 */
export function extractSubtitleWords(text: string): SpellWordToken[] {
  if (!text) return [];
  const len = text.length;
  let i = 0;
  let inDrawing = false;
  const tokens: SpellWordToken[] = [];

  while (i < len) {
    const ch = text[i];

    // ASS override block {...}
    if (ch === '{') {
      const close = text.indexOf('}', i + 1);
      if (close === -1) break;
      const tagBlock = text.slice(i + 1, close);
      const pMatch = tagBlock.match(/\\p(\d+)/g);
      if (pMatch) {
        const last = pMatch[pMatch.length - 1];
        const level = parseInt(last.slice(2), 10);
        inDrawing = level > 0;
      }
      i = close + 1;
      continue;
    }

    // Skip vector drawing coordinates
    if (inDrawing) {
      i++;
      continue;
    }

    // ASS special escapes: \N, \n, \h
    if (ch === '\\' && i + 1 < len && (text[i + 1] === 'N' || text[i + 1] === 'n' || text[i + 1] === 'h')) {
      i += 2;
      continue;
    }

    // Check start of a word (Unicode letters)
    if (/[A-Za-z]/.test(ch)) {
      const start = i;
      i++;
      while (i < len) {
        const c = text[i];
        if (/[A-Za-z]/.test(c)) {
          i++;
        } else if ((c === "'" || c === '\u2019') && i + 1 < len && /[A-Za-z]/.test(text[i + 1])) {
          i++;
        } else {
          break;
        }
      }
      const rawWord = text.slice(start, i).replace(/\u2019/g, "'");
      if (rawWord.length > 1) {
        tokens.push({ word: rawWord, start, end: i });
      }
      continue;
    }

    i++;
  }

  return tokens;
}

function isAllCaps(word: string): boolean {
  const letters = word.replace(/[^A-Za-z]/g, '');
  return letters.length >= 2 && letters === letters.toUpperCase();
}

function shouldSkipToken(word: string, options: SpellScanOptions, hinglishSet: Set<string>): boolean {
  if (options.ignoreAllCaps && isAllCaps(word)) return true;
  const lower = word.toLowerCase();
  if (options.ignoredWords?.has(lower)) return true;
  if (options.allowHinglish) {
    if (hinglishSet.has(lower)) return true;
    // Strip possessive 's / 'd / 've if checking base Hinglish word
    const base = lower.replace(/'(s|t|d|m|re|ve|ll)$/i, '');
    if (base && hinglishSet.has(base)) return true;
  }
  return false;
}

export function scanSubtitlesForSpelling(
  subtitles: Subtitle[],
  checker: SpellChecker,
  options: SpellScanOptions
): SpellIssue[] {
  const issues: SpellIssue[] = [];
  const hinglishSet = options.allowHinglish ? getHinglishAllowSet() : new Set<string>();

  for (let subIndex = 0; subIndex < subtitles.length; subIndex++) {
    const sub = subtitles[subIndex];
    const text = sub.text || '';
    const words = extractSubtitleWords(text);

    for (const token of words) {
      if (shouldSkipToken(token.word, options, hinglishSet)) continue;
      if (checker.checkWord(token.word)) continue;

      const beforeStart = Math.max(0, token.start - 26);
      const afterEnd = Math.min(text.length, token.end + 26);
      issues.push({
        id: `${subIndex}_${token.start}_${token.word}`,
        subIndex,
        subId: sub.id,
        lineNumber: subIndex + 1,
        startTime: sub.start,
        word: token.word,
        startOffset: token.start,
        endOffset: token.end,
        contextBefore: text.slice(beforeStart, token.start).replace(/\{[^}]*\}/g, '').replace(/\\N/g, ' '),
        contextAfter: text.slice(token.end, afterEnd).replace(/\{[^}]*\}/g, '').replace(/\\N/g, ' '),
      });
    }
  }

  return issues;
}

export function replaceWordAtOffset(
  text: string,
  startOffset: number,
  endOffset: number,
  replacement: string
): string {
  return text.slice(0, startOffset) + replacement + text.slice(endOffset);
}

/**
 * Replaces every whole-word occurrence of targetWord outside ASS {...} override tags.
 */
export function replaceAllWordOccurrences(
  subtitles: Subtitle[],
  targetWord: string,
  replacement: string
): { subtitles: Subtitle[]; count: number } {
  const targetLower = targetWord.toLowerCase();
  let count = 0;

  const next = subtitles.map((sub) => {
    const text = sub.text || '';
    const tokens = extractSubtitleWords(text);
    const matching = tokens.filter((t) => t.word.toLowerCase() === targetLower);
    if (matching.length === 0) return sub;

    let updated = text;
    // Apply from end to start to keep offsets valid
    for (let i = matching.length - 1; i >= 0; i--) {
      const m = matching[i];
      updated = replaceWordAtOffset(updated, m.start, m.end, replacement);
      count++;
    }
    return { ...sub, text: updated };
  });

  return { subtitles: next, count };
}
