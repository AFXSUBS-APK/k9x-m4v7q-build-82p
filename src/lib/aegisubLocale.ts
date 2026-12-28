/**
 * Official Aegisub GNU gettext (.po) Multi-Language Translation Engine
 * Loads and parses the 30 official Aegisub .po files stored in /assets/aistudio/*.po
 */

export interface AegisubLocaleInfo {
  code: string;
  name: string;
  nativeName: string;
  path: string;
  rtl?: boolean;
}

export const AEGISUB_LOCALES: AegisubLocaleInfo[] = [
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', path: '/assets/aistudio/part_1/ar_3a6dc015.po', rtl: true },
  { code: 'be', name: 'Belarusian', nativeName: 'Беларуская', path: '/assets/aistudio/part_1/be_41d495d2.po' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', path: '/assets/aistudio/part_1/bg_229cac99.po' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', path: '/assets/aistudio/part_3/ca_0881972a.po' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', path: '/assets/aistudio/part_3/cs_2669a1f3.po' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', path: '/assets/aistudio/part_3/da_86a59bc5.po' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', path: '/assets/aistudio/part_3/de_d4286c65.po' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', path: '/assets/aistudio/part_3/el_8f6b9ce6.po' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', path: '/assets/aistudio/part_3/es_a5f6c419.po' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara', path: '/assets/aistudio/part_3/eu_114298dc.po' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', path: '/assets/aistudio/part_3/fa_7be69e8b.po', rtl: true },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', path: '/assets/aistudio/part_3/fi_8e15d27f.po' },
  { code: 'fr_FR', name: 'French', nativeName: 'Français', path: '/assets/aistudio/part_4/fr_FR_2b61738f.po' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego', path: '/assets/aistudio/part_4/gl_ef4dd3aa.po' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', path: '/assets/aistudio/part_4/hu_cc2911ca.po' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', path: '/assets/aistudio/part_4/id_afa6eb61.po' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', path: '/assets/aistudio/part_4/it_4c3dfa7a.po' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', path: '/assets/aistudio/part_4/ja_c9cc75ed.po' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', path: '/assets/aistudio/part_4/ko_452ef3a5.po' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', path: '/assets/aistudio/part_4/nl_3252fece.po' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', path: '/assets/aistudio/part_5/pl_313060f4.po' },
  { code: 'pt_BR', name: 'Portuguese (Brazil)', nativeName: 'Português (BR)', path: '/assets/aistudio/part_5/pt_BR_e3fcae34.po' },
  { code: 'pt_PT', name: 'Portuguese (Portugal)', nativeName: 'Português (PT)', path: '/assets/aistudio/part_5/pt_PT_15040b24.po' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', path: '/assets/aistudio/part_5/ru_b9e48ab4.po' },
  { code: 'sr_RS', name: 'Serbian (Cyrillic)', nativeName: 'Српски', path: '/assets/aistudio/part_6/sr_RS_ecbe02e5.po' },
  { code: 'sr_RS@latin', name: 'Serbian (Latin)', nativeName: 'Srpski', path: '/assets/aistudio/part_6/sr_RS_latin_a85bd426.po' },
  { code: 'uk_UA', name: 'Ukrainian', nativeName: 'Українська', path: '/assets/aistudio/part_7/uk_UA_79dcd067.po' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', path: '/assets/aistudio/part_7/vi_e299ae05.po' },
  { code: 'zh_CN', name: 'Chinese (Simplified)', nativeName: '简体中文', path: '/assets/aistudio/part_8/zh_CN_5d176d73.po' },
  { code: 'zh_TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', path: '/assets/aistudio/part_8/zh_TW_1efccf05.po' },
];

export interface ParsedPoCatalog {
  code: string;
  headers: Record<string, string>;
  entries: Map<string, string>;
  fuzzyCount: number;
  totalEntries: number;
  translatedEntries: number;
}

const LOCALE_STORAGE_KEY = 'afx_aegisub_locale_v1';
const catalogCache = new Map<string, ParsedPoCatalog>();

function unescapePoString(raw: string): string {
  return raw.replace(/\\(n|r|t|\\|")/g, (_, ch: string) => {
    switch (ch) {
      case 'n': return '\n';
      case 'r': return '\r';
      case 't': return '\t';
      case '\\': return '\\';
      case '"': return '"';
      default: return ch;
    }
  });
}

function extractQuoted(line: string): string | null {
  const first = line.indexOf('"');
  const last = line.lastIndexOf('"');
  if (first === -1 || last <= first) return null;
  return unescapePoString(line.slice(first + 1, last));
}

/**
 * Full GNU gettext .po parser handling multiline strings, C escapes, fuzzy flags, and headers.
 */
export function parsePoFile(content: string, code: string, includeFuzzy = false): ParsedPoCatalog {
  const lines = content.split(/\r?\n/);
  const headers: Record<string, string> = {};
  const entries = new Map<string, string>();
  let fuzzyCount = 0;
  let totalEntries = 0;
  let translatedEntries = 0;

  let currentField: 'id' | 'str' | 'ctx' | null = null;
  let curId = '';
  let curStr = '';
  let curFuzzy = false;
  let inHeader = false;
  let hasEntry = false;

  const commit = () => {
    if (!hasEntry) return;
    if (curId === '' && curStr !== '') {
      // Metadata header block
      for (const hLine of curStr.split('\n')) {
        const colon = hLine.indexOf(':');
        if (colon > 0) {
          headers[hLine.slice(0, colon).trim()] = hLine.slice(colon + 1).trim();
        }
      }
      inHeader = true;
    } else if (curId !== '') {
      totalEntries++;
      if (curFuzzy) fuzzyCount++;
      if (curStr !== '' && (includeFuzzy || !curFuzzy)) {
        entries.set(curId, curStr);
        translatedEntries++;
      }
    }
    curId = '';
    curStr = '';
    curFuzzy = false;
    hasEntry = false;
    currentField = null;
    void inHeader;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      commit();
      continue;
    }
    if (line.startsWith('#,')) {
      if (line.includes('fuzzy')) curFuzzy = true;
      continue;
    }
    if (line.startsWith('#')) {
      continue;
    }
    if (line.startsWith('msgctxt ')) {
      currentField = 'ctx';
      continue;
    }
    if (line.startsWith('msgid ')) {
      if (hasEntry && currentField === 'str') {
        commit();
      }
      hasEntry = true;
      currentField = 'id';
      const q = extractQuoted(line.slice(6));
      if (q !== null) curId = q;
      continue;
    }
    if (line.startsWith('msgstr ') || line.startsWith('msgstr[0] ')) {
      currentField = 'str';
      const idx = line.indexOf(' ');
      const q = extractQuoted(line.slice(idx + 1));
      if (q !== null) curStr = q;
      continue;
    }
    if (line.startsWith('msgstr[')) {
      currentField = null;
      continue;
    }
    if (line.startsWith('"') && currentField) {
      const q = extractQuoted(line);
      if (q !== null) {
        if (currentField === 'id') curId += q;
        else if (currentField === 'str') curStr += q;
      }
    }
  }
  commit();

  return {
    code,
    headers,
    entries,
    fuzzyCount,
    totalEntries,
    translatedEntries,
  };
}

export async function loadAegisubLocale(code: string): Promise<ParsedPoCatalog | null> {
  if (!code || code === 'en') return null;
  const cached = catalogCache.get(code);
  if (cached) return cached;

  const info = AEGISUB_LOCALES.find((l) => l.code === code);
  if (!info) return null;

  const res = await fetch(info.path);
  if (!res.ok) {
    throw new Error(`Failed to load locale file (${res.status}): ${info.code}`);
  }
  const text = await res.text();
  const parsed = parsePoFile(text, code);
  catalogCache.set(code, parsed);
  return parsed;
}

export function getSavedLocaleCode(): string {
  try {
    return localStorage.getItem(LOCALE_STORAGE_KEY) || 'en';
  } catch {
    return 'en';
  }
}

export function saveLocaleCode(code: string): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, code);
  } catch {
    // ignore
  }
}

/**
 * Translates an Aegisub English UI string using a loaded .po catalog.
 * Automatically tries both exact match and stripped-mnemonic fallback.
 */
export function translateAegisubText(
  catalog: ParsedPoCatalog | null,
  source: string,
  stripMnemonics = true
): string {
  if (!catalog || !source) return source;
  const direct = catalog.entries.get(source);
  if (direct) return stripMnemonics ? direct.replace(/&/g, '') : direct;

  const clean = source.replace(/&/g, '');
  const byClean = catalog.entries.get(clean);
  if (byClean) return stripMnemonics ? byClean.replace(/&/g, '') : byClean;

  return stripMnemonics ? clean : source;
}
