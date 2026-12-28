/**
 * Gender Conversion Utilities for Hinglish / Hindi Anime Subtitles
 */

import { getStoredCustomWordPairs } from '../components/WordDictionaryManager';

function replacePreserveCase(text: string, searchWord: string, replaceWord: string): string {
  const regex = new RegExp(`\\b${searchWord}\\b`, 'gi');
  return text.replace(regex, (match) => {
    if (match === match.toUpperCase()) {
      return replaceWord.toUpperCase();
    }
    if (match[0] === match[0].toUpperCase()) {
      return replaceWord.charAt(0).toUpperCase() + replaceWord.slice(1);
    }
    return replaceWord.toLowerCase();
  });
}

const MALE_EXACT_PAIRS: [string, string][] = [
  // Multi-word phrases with subject context
  ['pavitra hasti thi', 'pavitra hasti tha'],
  ['hasti thi', 'hasti tha'],
  ['rahi hoon', 'raha hoon'],
  ['rahi hu', 'raha hu'],
  ['rahi hai', 'raha hai'],
  ['rahi ho', 'raha ho'],
  ['rahi thi', 'raha tha'],
  ['rahi thhi', 'raha tha'],
  ['bol rahi', 'bol raha'],
  ['dekh rahi', 'dekh raha'],
  ['soch rahi', 'soch raha'],
  ['kar rahi', 'kar raha'],
  ['aa rahi', 'aa raha'],
  ['ja rahi', 'ja raha'],
  ['karti thi', 'karta tha'],
  ['karti thhi', 'karta tha'],
  ['sun rahi', 'sun raha'],
  ['samajh rahi', 'samajh raha'],
  ['padh rahi', 'padh raha'],
  ['likh rahi', 'likh raha'],
  ['khel rahi', 'khel raha'],
  ['so rahi', 'so raha'],
  ['ro rahi', 'ro raha'],
  ['hans rahi', 'hans raha'],
  ['pukhar rahi', 'pukhar raha'],

  // Subject-specific Present/Habitual phrases (Female -> Male)
  ['tum chahti', 'tum chahte'],
  ['tum karti', 'tum karte'],
  ['tum dekhti', 'tum dekhte'],
  ['tum sunti', 'tum sunte'],
  ['tum jaati', 'tum jaate'],
  ['tum bolti', 'tum bolte'],
  ['tum sochti', 'tum sochte'],
  ['tum rehti', 'tum rehte'],
  ['tum samajhti', 'tum samajhte'],
  ['tum padhti', 'tum padhte'],
  ['tum khelti', 'tum khelte'],
  ['tum maanti', 'tum maante'],

  ['main chahti', 'main chahta'],
  ['main karti', 'main karta'],
  ['main dekhti', 'main dekhta'],
  ['main sunti', 'main sunta'],
  ['main jaati', 'main jaata'],
  ['main bolti', 'main bolta'],
  ['main sochti', 'main sochta'],
  ['main rehti', 'main rehta'],
  ['main samajhti', 'main samajhta'],
  ['main padhti', 'main padhta'],
  ['main khelti', 'main khelta'],
  ['main maanti', 'main maanta'],

  ['woh chahti', 'woh chahta'],
  ['woh karti', 'woh karta'],
  ['woh dekhti', 'woh dekhta'],
  ['woh sunti', 'woh sunta'],
  ['woh jaati', 'woh jaata'],
  ['woh bolti', 'woh bolta'],
  ['woh sochti', 'woh sochta'],
  ['woh rehti', 'woh rehta'],

  // Present/Habitual Verbs default singular male (-ta)
  ['chahti', 'chahta'],
  ['karti', 'karta'],
  ['dekhti', 'dekhta'],
  ['sunti', 'sunta'],
  ['jaati', 'jaata'],
  ['sochti', 'sochta'],
  ['manti', 'manta'],
  ['kehti', 'kehta'],
  ['rehti', 'rehta'],
  ['bolti', 'bolta'],
  ['sakti', 'sakta'],
  ['samajhti', 'samajhta'],
  ['padhti', 'padhta'],
  ['khelti', 'khelta'],
  ['mangti', 'mangta'],
  ['chhodti', 'chhodta'],
  ['banaati', 'banaata'],
  ['sikhati', 'sikhata'],
  ['bulaati', 'bulaata'],

  // Future tense verbs (Female -> Male)
  ['lungi', 'lunga'], ['loongi', 'loonga'], ['lungii', 'lungaa'],
  ['karungi', 'karunga'], ['karoongi', 'karoonga'],
  ['jaungi', 'jaunga'], ['jaaoongi', 'jaaoonga'],
  ['dungi', 'dunga'], ['doongi', 'doonga'],
  ['aungi', 'aunga'], ['aoongi', 'aaoonga'],
  ['bataungi', 'bataunga'], ['bataoongi', 'bataoonga'],
  ['dikhaungi', 'dikhaunga'], ['dikhaoongi', 'dikhaoonga'],
  ['sunungi', 'sununga'], ['sunoongi', 'sunooonga'],
  ['dekhungi', 'dekhunga'], ['dekhoongi', 'dekhoonga'],
  ['samjhaungi', 'samjhaunga'], ['samjhaoongi', 'samjhaoonga'],
  ['marungi', 'marunga'], ['maroongi', 'maroonga'],
  ['bachaungi', 'bachaunga'], ['bachaoongi', 'bachaoonga'],
  ['chhodungi', 'chhodunga'], ['chhodoongi', 'chhodoonga'],
  ['sikhaungi', 'sikhaunga'], ['sikhaoongi', 'sikhaoonga'],
  ['banungi', 'banunga'], ['banoongi', 'banoonga'],
  ['kehungi', 'kehunga'], ['kehoongi', 'kehoonga'],
  ['rahungi', 'rahunga'], ['rahoongi', 'rahoonga'],
  ['rakhungi', 'rakhunga'], ['rakhoongi', 'rakhoonga'],
  ['laungi', 'launga'], ['laoongi', 'laaoonga'],
  ['khaungi', 'khaunga'], ['khaoongi', 'khaoonga'],
  ['sochungi', 'sochunga'], ['sochoongi', 'sochoonga'],
  ['pitungi', 'pitunga'], ['jeetungi', 'jeetunga'], ['harungi', 'harunga'],
  ['padhungi', 'padhunga'], ['khelungi', 'khelunga'], ['rokungi', 'rokunga'],

  // Past Tense Actions (Female -> Male)
  ['aayi', 'aaya'], ['aagayi', 'aagaya'], ['aagai', 'aagaya'],
  ['layi', 'laya'], ['layegi', 'layega'],
  ['gayi', 'gaya'], ['gai', 'gaya'],
  ['baithi', 'baitha'],
  ['chali', 'chala'], ['chalti', 'chalta'],
  ['soi', 'soya'],
  ['roi', 'roya'],
  ['hansi', 'hansa'],
  ['bhagi', 'bhaga'],
  ['bulaayi', 'bulaaya'],
  ['bheji', 'bheja'],
  ['samjhi', 'samjha'],
  ['bhuli', 'bhula'],
  ['mili', 'mila'],
  ['pahaunchi', 'pahauncha'],
  ['chuti', 'chuta'],
  ['bani', 'bana'],
  ['mari', 'mara'],
  ['giri', 'gira'],
  ['uthi', 'utha'],
  ['jaagi', 'jaaga'],
  ['pukari', 'pukara'],
  ['roki', 'roka'],
  ['kahi', 'kaha'],
  ['suni', 'suna'],
  ['dekhi', 'dekha'],
  ['sochi', 'socha'],

  // Single words / pronouns / adjectives (Female -> Male)
  ['thodi si', 'thoda sa'],
  ['thodi', 'thoda'],
  ['thode', 'thoda'],
  ['meri', 'mera'], ['mere', 'mera'],
  ['uski', 'uska'], ['uske', 'uska'],
  ['iski', 'iska'], ['iske', 'iska'],
  ['tumhari', 'tumhara'], ['tumhare', 'tumhara'],
  ['humari', 'humara'], ['humare', 'humara'],
  ['aapki', 'aapka'], ['aapke', 'aapka'],
  ['uniki', 'unka'], ['unki', 'unka'],
  ['jiski', 'jiska'], ['jiske', 'jiska'],
  ['apni', 'apna'],

  ['kaisi', 'kaisa'], ['kaise', 'kaisa'],
  ['aisi', 'aisa'], ['aise', 'aisa'],
  ['waisi', 'waisa'], ['waise', 'waisa'],
  ['ladki', 'ladka'],
  ['achhi', 'achha'], ['achi', 'acha'],
  ['chhoti', 'chhota'],
  ['badi', 'bada'],
  ['pyaari', 'pyaara'],
  ['akeli', 'akela'],
  ['deewani', 'deewana'],
  ['darpok', 'darpok'],
  ['behen', 'bhai'],
  ['didi', 'bhaiya'],
  ['saheli', 'dost'],
  ['malkin', 'malik'],
  ['shehzadi', 'shehzada'],
  ['beti', 'beta'],
  ['rani', 'raja'],
  ['sachi', 'sacha'],
  ['jhoothi', 'jhootha'],
  ['buri', 'bura'],
  ['gandi', 'ganda'],
  ['seedhi', 'seedha'],

  ['thi', 'tha'], ['thhi', 'tha'], ['thiin', 'the'],
  ['rahi', 'raha'], ['rhi', 'raha']
];

const FEMALE_EXACT_PAIRS: [string, string][] = [
  // Multi-word phrases
  ['pavitra hasti tha', 'pavitra hasti thi'],
  ['hasti tha', 'hasti thi'],
  ['raha hoon', 'rahi hoon'],
  ['raha hu', 'rahi hu'],
  ['raha hai', 'rahi hai'],
  ['raha ho', 'rahi ho'],
  ['raha tha', 'rahi thi'],
  ['bol raha', 'bol rahi'],
  ['dekh raha', 'dekh rahi'],
  ['soch raha', 'soch rahi'],
  ['kar raha', 'kar rahi'],
  ['aa raha', 'aa rahi'],
  ['ja raha', 'ja rahi'],
  ['karta tha', 'karti thi'],
  ['sun raha', 'sun rahi'],
  ['samajh raha', 'samajh rahi'],
  ['padh raha', 'padh rahi'],
  ['likh raha', 'likh rahi'],
  ['khel raha', 'khel rahi'],
  ['so raha', 'so rahi'],
  ['ro raha', 'ro rahi'],
  ['hans raha', 'hans rahi'],

  // Present/Habitual Verbs (Male Singular -ta & Plural -te -> Female -ti)
  ['chahte', 'chahti'], ['chahta', 'chahti'],
  ['karte', 'karti'], ['karta', 'karti'],
  ['dekhte', 'dekhti'], ['dekhta', 'dekhti'],
  ['sunte', 'sunti'], ['sunta', 'sunti'],
  ['jaate', 'jaati'], ['jaata', 'jaati'],
  ['sochte', 'sochti'], ['sochta', 'sochti'],
  ['mante', 'manti'], ['manta', 'manti'],
  ['kehte', 'kehti'], ['kehta', 'kehti'],
  ['rehte', 'rehti'], ['rehta', 'rehti'],
  ['bolte', 'bolti'], ['bolta', 'bolti'],
  ['sakte', 'sakti'], ['sakta', 'sakti'],
  ['samajhte', 'samajhti'], ['samajhta', 'samajhti'],
  ['padhte', 'padhti'], ['padhta', 'padhti'],
  ['khelte', 'khelti'], ['khelta', 'khelti'],
  ['mangte', 'mangti'], ['mangta', 'mangti'],
  ['chhodte', 'chhodti'], ['chhodta', 'chhodti'],

  // Future verbs (Male -> Female)
  ['lunga', 'lungi'], ['loonga', 'loongi'], ['lungaa', 'lungii'],
  ['karunga', 'karungi'], ['karoonga', 'karoongi'],
  ['jaunga', 'jaungi'], ['jaaoonga', 'jaoongi'],
  ['dunga', 'dungi'], ['doonga', 'doongi'],
  ['aunga', 'aungi'], ['aaoonga', 'aoongi'],
  ['bataunga', 'bataungi'], ['bataoonga', 'bataoonga'],
  ['dikhaunga', 'dikhaungi'], ['dikhaoongi', 'dikhaoongi'],
  ['sununga', 'sunungi'], ['sunooonga', 'sunoongi'],
  ['dekhunga', 'dekhungi'], ['dekhoonga', 'dekhoongi'],
  ['samjhaunga', 'samjhaungi'], ['samjhaoonga', 'samjhaoongi'],
  ['marunga', 'marungi'], ['maroongi', 'maroongi'],
  ['bachaunga', 'bachaungi'], ['bachaoongi', 'bachaoongi'],
  ['chhodunga', 'chhodungi'], ['chhodoongi', 'chhodoongi'],
  ['sikhaunga', 'sikhaungi'], ['sikhaoonga', 'sikhaoongi'],
  ['banunga', 'banungi'], ['banoonga', 'banoongi'],
  ['kehunga', 'kehungi'], ['kehoonga', 'kehoongi'],
  ['rahunga', 'rahungi'], ['rahoonga', 'rahoongi'],
  ['rakhunga', 'rakhungi'], ['rakhoonga', 'rakhoongi'],
  ['launga', 'laungi'], ['laaoonga', 'laoongi'],
  ['khaunga', 'khaungi'], ['khaoongi', 'khaoongi'],
  ['sochunga', 'sochungi'], ['sochoonga', 'sochoongi'],
  ['pitunga', 'pitungi'], ['jeetunga', 'jeetungi'], ['harunga', 'harungi'],
  ['padhunga', 'padhungi'], ['khelunga', 'khelungi'], ['rokunga', 'rokungi'],

  // Past Tense Actions (Male -> Female)
  ['aaya', 'aayi'], ['aagaya', 'aagayi'],
  ['laya', 'layi'], ['layega', 'layegi'],
  ['gaya', 'gayi'],
  ['baitha', 'baithi'],
  ['chala', 'chali'], ['chalta', 'chalti'],
  ['soya', 'soi'],
  ['roya', 'roi'],
  ['hansa', 'hansi'],
  ['bhaga', 'bhagi'],
  ['bulaaya', 'bulaayi'],
  ['bheja', 'bheji'],
  ['samjha', 'samjhi'],
  ['bhula', 'bhuli'],
  ['mila', 'mili'],
  ['pahauncha', 'pahaunchi'],
  ['chuta', 'chuti'],
  ['bana', 'bani'],
  ['mara', 'mari'],
  ['gira', 'giri'],
  ['utha', 'uthi'],
  ['jaaga', 'jaagi'],
  ['pukara', 'pukari'],
  ['roka', 'roki'],
  ['kaha', 'kahi'],
  ['suna', 'suni'],
  ['dekha', 'dekhi'],
  ['socha', 'sochi'],

  // Single words / pronouns / adjectives (Male -> Female)
  ['thoda sa', 'thodi si'],
  ['thode se', 'thodi si'],
  ['thoda', 'thodi'],
  ['thode', 'thodi'],
  ['mera', 'meri'],
  ['uska', 'uski'],
  ['iska', 'iski'],
  ['tumhara', 'tumhari'],
  ['humara', 'humari'],
  ['aapka', 'aapki'],
  ['unka', 'unki'],
  ['jiska', 'jiski'],
  ['apna', 'apni'],

  ['kaisa', 'kaisi'],
  ['aisa', 'aisi'],
  ['waisa', 'waisi'],
  ['ladka', 'ladki'],
  ['achha', 'achhi'], ['acha', 'achi'],
  ['chhota', 'chhoti'],
  ['bada', 'badi'],
  ['pyaara', 'pyaari'],
  ['akela', 'akeli'],
  ['deewana', 'deewani'],
  ['bhai', 'behen'],
  ['bhaiya', 'didi'],
  ['dost', 'saheli'],
  ['malik', 'malkin'],
  ['shehzada', 'shehzadi'],
  ['beta', 'beti'],
  ['raja', 'rani'],
  ['sacha', 'sachi'],
  ['jhootha', 'jhoothi'],
  ['bura', 'buri'],
  ['ganda', 'gandi'],
  ['seedha', 'seedhi'],

  ['tha', 'thi'], ['thha', 'thi'], ['the', 'thiin'],
  ['raha', 'rahi']
];

export function transformPlainText(text: string, fn: (plainStr: string) => string): string {
  // Split into ASS tags {...}, line breaks (\N, \n), and plain text parts
  const parts = text.split(/(\{.*?\}|\\N|\\n)/g);
  return parts.map(part => {
    if ((part.startsWith('{') && part.endsWith('}')) || part === '\\N' || part === '\\n') {
      return part; // keep tag and line break untouched
    }
    return fn(part);
  }).join('');
}

// Persistent Memory Cache for Gender Conversions (v7 with Male Singular -a and Plural -e rules)
const MEMORY_GENDER_CACHE = new Map<string, string>();
const LOCAL_STORAGE_KEY = 'afx_gender_cache_v7';

// Load cache from localStorage on initialization
try {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string') MEMORY_GENDER_CACHE.set(k, v);
    });
  }
} catch (e) {
  console.warn("Could not load gender cache from localStorage:", e);
}

function saveCacheToLocalStorage() {
  try {
    const obj: Record<string, string> = {};
    MEMORY_GENDER_CACHE.forEach((v, k) => {
      obj[k] = v;
    });
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.warn("Could not save gender cache to localStorage:", e);
  }
}

export function convertTextGender(
  text: string,
  targetGender: 'male' | 'female' | 'other',
  originalText?: string
): string {
  if (targetGender === 'other') {
    return originalText !== undefined ? originalText : text;
  }

  // 1. Get user custom rules first
  const userPairs = getStoredCustomWordPairs();
  const customPairs: [string, string][] = [];

  for (const p of userPairs) {
    if (!p.male || !p.female) continue;
    const maleWords = p.male.split(/[\/,]/).map(s => s.trim()).filter(Boolean);
    const femaleWords = p.female.split(/[\/,]/).map(s => s.trim()).filter(Boolean);

    if (targetGender === 'male') {
      // Female -> Male
      const isPluralContext = /\btum\b|\baap\b|\bhum\b|\blog\b/i.test(text);
      const chosenMale = (isPluralContext && maleWords.length > 1) ? maleWords[1] : maleWords[0];
      for (const f of femaleWords) {
        customPairs.push([f, chosenMale]);
      }
    } else {
      // Male -> Female
      const chosenFemale = femaleWords[0];
      for (const m of maleWords) {
        customPairs.push([m, chosenFemale]);
      }
    }
  }

  const defaultPairs = targetGender === 'male' ? MALE_EXACT_PAIRS : FEMALE_EXACT_PAIRS;
  const combinedPairs = [...customPairs, ...defaultPairs];

  return transformPlainText(text, (plain) => {
    let result = plain;

    for (const [fromWord, toWord] of combinedPairs) {
      if (fromWord && toWord) {
        result = replacePreserveCase(result, fromWord, toWord);
      }
    }

    if (targetGender === 'male') {
      // Female -> Male
      // Check Tum / Aap context
      if (/\btum\b|\baap\b/i.test(result)) {
        result = result.replace(/\b(\w+)(hti)\b/gi, '$1hte');
        result = result.replace(/\b(\w+)(kti)\b/gi, '$1kte');
        result = result.replace(/\b(\w+)(lti)\b/gi, '$1lte');
        result = result.replace(/\b(\w+)(nti)\b/gi, '$1nte');
        result = result.replace(/\b(\w+)(rti)\b/gi, '$1rte');
      } else {
        // Singular Male (-a / -ta)
        result = result.replace(/\b(\w+)(hti)\b/gi, '$1hta');
        result = result.replace(/\b(\w+)(kti)\b/gi, '$1kta');
        result = result.replace(/\b(\w+)(lti)\b/gi, '$1lta');
        result = result.replace(/\b(\w+)(nti)\b/gi, '$1nta');
        result = result.replace(/\b(\w+)(rti)\b/gi, '$1rta');
      }

      result = result.replace(/\b(\w+)(ogi)\b/gi, '$1oge');
      result = result.replace(/\b(\w+)(oongi)\b/gi, '$1oonga');
      result = result.replace(/\b(\w+)(ungi)\b/gi, '$1unga');
      result = result.replace(/\b(\w+)(yegi)\b/gi, '$1yega');
      result = result.replace(/\b(\w+)(egi)\b/gi, '$1ega');
    } else {
      // Male -> Female
      result = result.replace(/\b(\w+)(hte|hta)\b/gi, '$1hti');
      result = result.replace(/\b(\w+)(kte|kta)\b/gi, '$1kti');
      result = result.replace(/\b(\w+)(lte|lta)\b/gi, '$1lti');
      result = result.replace(/\b(\w+)(nte|nta)\b/gi, '$1nti');
      result = result.replace(/\b(\w+)(rte|rta)\b/gi, '$1rti');

      result = result.replace(/\b(\w+)(oge)\b/gi, '$1ogi');
      result = result.replace(/\b(\w+)(oonga)\b/gi, '$1oongi');
      result = result.replace(/\b(\w+)(unga)\b/gi, '$1ungi');
      result = result.replace(/\b(\w+)(yega)\b/gi, '$1yegi');
      result = result.replace(/\b(\w+)(ega)\b/gi, '$1egi');
    }

    return result;
  });
}

/**
 * AI-powered Gender conversion with instant Memory & LocalStorage Cache
 */
export async function convertTextGenderWithAI(
  text: string,
  targetGender: 'male' | 'female' | 'other',
  originalText?: string
): Promise<string> {
  if (targetGender === 'other') {
    return originalText !== undefined ? originalText : text;
  }

  const currentTrimmed = text.trim();
  const baseTrimmed = (originalText !== undefined ? originalText : text).trim();

  const cacheKey = `${targetGender}::${currentTrimmed}`;
  const baseCacheKey = `${targetGender}::${baseTrimmed}`;

  // 1. Check Memory / LocalStorage Cache first (Instant, no AI request needed)
  if (MEMORY_GENDER_CACHE.has(cacheKey)) {
    return MEMORY_GENDER_CACHE.get(cacheKey)!;
  }
  if (MEMORY_GENDER_CACHE.has(baseCacheKey)) {
    return MEMORY_GENDER_CACHE.get(baseCacheKey)!;
  }

  // 2. Call Gemini AI API on backend
  try {
    const res = await fetch('/api/convert-gender', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: currentTrimmed, targetGender })
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.convertedText && typeof data.convertedText === 'string') {
        const result = data.convertedText;
        // Save in memory & localStorage cache
        MEMORY_GENDER_CACHE.set(cacheKey, result);
        MEMORY_GENDER_CACHE.set(baseCacheKey, result);
        MEMORY_GENDER_CACHE.set(`${targetGender}::${result.trim()}`, result);
        saveCacheToLocalStorage();
        return result;
      }
    }
  } catch (err) {
    console.warn("AI conversion API failed, using local rule converter:", err);
  }

  // 3. Fallback to dynamic pattern rule converter if API fails or offline
  const fallback = convertTextGender(currentTrimmed, targetGender, originalText);
  MEMORY_GENDER_CACHE.set(cacheKey, fallback);
  MEMORY_GENDER_CACHE.set(baseCacheKey, fallback);
  saveCacheToLocalStorage();
  return fallback;
}
