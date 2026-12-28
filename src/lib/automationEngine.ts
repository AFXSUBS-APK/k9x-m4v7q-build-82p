import { Subtitle, stripASSTags, splitLeadingASSTags } from "./subtitleUtils";
import { wrapSubtitleTextDP, WrapMode } from "./libaegisubAss";

export type AutomationMacroId =
  | "clean_tags"
  | "future_windy_blur"
  | "karaoke_leadin"
  | "edgeblur"
  | "fullwidth"
  | "select_overlaps"
  | "kara_templater"
  | "lead_gap_snap"
  | "overlap_resolver"
  | "karaoke_words"
  | "cps_fixer"
  | "smart_line_break"
  | "strip_tags"
  | "fps_convert"
  | "custom_macro";

export type AutomationScope = "all" | "active";

export type KaraokeTemplateMode = "syl" | "char" | "line";
export type KaraokeRetimeMode =
  | "syl"
  | "sylpct"
  | "presyl"
  | "postsyl"
  | "start2syl"
  | "syl2end"
  | "line"
  | "preline"
  | "postline"
  | "abs";

export interface CustomMacroRule {
  id: string;
  name: string;
  matchPattern: string;
  isRegex: boolean;
  caseSensitive: boolean;
  replaceWith: string;
  prefixTag: string;
  suffixTag: string;
  styleFilter: string;
  actorFilter: string;
}

export interface KaraokeTemplaterConfig {
  preset: "glow_pop" | "three_stage" | "char_fade" | "ring_burst" | "custom";
  mode: KaraokeTemplateMode;
  retimeMode: KaraokeRetimeMode;
  retimeStartOffsetMs: number;
  retimeEndOffsetMs: number;
  layer: number;
  loops: number;
  noBlank: boolean;
  keepText: boolean;
  keepTags: boolean;
  keepOriginalLine: boolean;
  templateText: string;
}

export interface AutomationConfig {
  macroId: AutomationMacroId;
  scope: AutomationScope;
  // Lead-in / lead-out / gap snapper
  leadInMs: number;
  leadOutMs: number;
  gapSnapMs: number;
  // Karaoke auto lead-in
  leadInMaxGapMs: number;
  // Edgeblur
  edgeblurValue: number;
  edgeblurDedupe: boolean;
  // Future Windy Blur (jfs v1.4)
  windySpread: number;
  windyDistance: number;
  windyAngleStep: number;
  windyBaseColorBgr: string;
  // Karaoke word split
  karaokeTag: "k" | "kf" | "ko";
  // Karaoke templater
  templater: KaraokeTemplaterConfig;
  // CPS fixer
  targetCps: number;
  maxExtendSec: number;
  // Smart line break
  maxLineChars: number;
  // Strip tags
  stripOptions: {
    pos: boolean;
    fade: boolean;
    colors: boolean;
    animation: boolean;
    karaoke: boolean;
    allTags: boolean;
    normalizeBreaks: boolean;
  };
  // FPS convert
  sourceFps: number;
  targetFps: number;
  // Custom rule
  customRule: CustomMacroRule;
}

export interface AutomationDiffItem {
  index: number;
  id: string;
  reason: string;
  beforeStart: number;
  afterStart: number;
  beforeEnd: number;
  afterEnd: number;
  beforeText: string;
  afterText: string;
}

export interface OverlapInfo {
  lineIndex: number;
  overlapsWithIndex: number;
  overlapMs: number;
  start: number;
  end: number;
  text: string;
}

export interface AutomationResult {
  nextSubtitles: Subtitle[];
  diffs: AutomationDiffItem[];
  overlaps: OverlapInfo[];
  summary: string;
}

const CUSTOM_MACROS_STORAGE_KEY = "afx_automation_custom_macros_v1";

export const DEFAULT_CUSTOM_RULE: CustomMacroRule = {
  id: "custom-default",
  name: "Sign / Italic Polish",
  matchPattern: "",
  isRegex: false,
  caseSensitive: false,
  replaceWith: "",
  prefixTag: "{\\i1}",
  suffixTag: "{\\i0}",
  styleFilter: "",
  actorFilter: "",
};

export const KARAOKE_TEMPLATE_PRESETS: Record<
  Exclude<KaraokeTemplaterConfig["preset"], "custom">,
  { label: string; desc: string; config: Partial<KaraokeTemplaterConfig> }
> = {
  glow_pop: {
    label: "Glow Pop Highlight",
    desc: "Active syllable cyan flash + subtle pop scale",
    config: {
      mode: "syl",
      retimeMode: "syl",
      retimeStartOffsetMs: -40,
      retimeEndOffsetMs: 120,
      layer: 2,
      loops: 1,
      noBlank: true,
      keepText: true,
      templateText: "{\\an5\\c&HFFFF66&\\3c&HFF8800&\\bord3\\blur2\\fscx118\\fscy118\\t(0,$sdur,\\fscx100\\fscy100\\blur0.8)}",
    },
  },
  three_stage: {
    label: "Smooth Fade-in (start2syl)",
    desc: "Syllable gently brightens before it is sung",
    config: {
      mode: "syl",
      retimeMode: "start2syl",
      retimeStartOffsetMs: 0,
      retimeEndOffsetMs: 0,
      layer: 1,
      loops: 1,
      noBlank: true,
      keepText: true,
      templateText: "{\\fad(120,0)\\alpha&H40&\\c&HCCCCCC&}",
    },
  },
  char_fade: {
    label: "Per-Char Sparkle",
    desc: "Split karaoke syllables into individual letters",
    config: {
      mode: "char",
      retimeMode: "syl",
      retimeStartOffsetMs: -20,
      retimeEndOffsetMs: 160,
      layer: 2,
      loops: 1,
      noBlank: true,
      keepText: true,
      templateText: "{\\blur2\\fscx125\\fscy125\\t(0,$sdur,\\blur0.5\\fscx100\\fscy100)\\fad(40,120)}",
    },
  },
  ring_burst: {
    label: "Double Layer Aura (Loop 2)",
    desc: "Generates 2 layered glow burst copies per syllable",
    config: {
      mode: "syl",
      retimeMode: "syl",
      retimeStartOffsetMs: 0,
      retimeEndOffsetMs: 250,
      layer: 0,
      loops: 2,
      noBlank: true,
      keepText: true,
      templateText: "{\\bord4\\blur4\\alpha&H66&\\3c&HFF00FF&\\t(0,$dur,\\fscx130\\fscy130\\alpha&HFF&)}",
    },
  },
};

export const DEFAULT_AUTOMATION_CONFIG: AutomationConfig = {
  macroId: "clean_tags",
  scope: "all",
  leadInMs: 80,
  leadOutMs: 120,
  gapSnapMs: 220,
  leadInMaxGapMs: 5000,
  edgeblurValue: 1,
  edgeblurDedupe: true,
  windySpread: 6,
  windyDistance: 30,
  windyAngleStep: 4,
  windyBaseColorBgr: "00FFFF",
  karaokeTag: "kf",
  templater: {
    preset: "glow_pop",
    mode: "syl",
    retimeMode: "syl",
    retimeStartOffsetMs: -40,
    retimeEndOffsetMs: 120,
    layer: 2,
    loops: 1,
    noBlank: true,
    keepText: true,
    keepTags: false,
    keepOriginalLine: true,
    templateText: KARAOKE_TEMPLATE_PRESETS.glow_pop.config.templateText || "",
  },
  targetCps: 17,
  maxExtendSec: 2.0,
  maxLineChars: 42,
  stripOptions: {
    pos: false,
    fade: false,
    colors: false,
    animation: false,
    karaoke: false,
    allTags: true,
    normalizeBreaks: true,
  },
  sourceFps: 23.976,
  targetFps: 25,
  customRule: DEFAULT_CUSTOM_RULE,
};

export function loadSavedCustomMacros(): CustomMacroRule[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MACROS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomMacros(macros: CustomMacroRule[]) {
  try {
    localStorage.setItem(CUSTOM_MACROS_STORAGE_KEY, JSON.stringify(macros));
  } catch {
    // ignore storage errors
  }
}

function roundTime(sec: number): number {
  return Math.max(0, Math.round(sec * 100) / 100);
}

function safeReIndex(subs: Subtitle[]): Subtitle[] {
  return subs.map((s, idx) => ({ ...s, index: idx + 1 }));
}

// ---------- 1. Fullwidth JIS lookup table (from Aegisub automation script) ----------
const FULLWIDTH_LOOKUP: Record<string, string> = {
  "!": "！", '"': "”", "#": "＃", "$": "＄", "%": "％", "&": "＆", "'": "’",
  "(": "（", ")": "）", "*": "＊", "+": "＋", ",": "，", "-": "－", ".": "．", "/": "／",
  "0": "０", "1": "１", "2": "２", "3": "３", "4": "４",
  "5": "５", "6": "６", "7": "７", "8": "８", "9": "９",
  ":": "：", ";": "；", "<": "＜", "=": "＝", ">": "＞", "?": "？", "@": "＠",
  A: "Ａ", B: "Ｂ", C: "Ｃ", D: "Ｄ", E: "Ｅ", F: "Ｆ", G: "Ｇ", H: "Ｈ", I: "Ｉ",
  J: "Ｊ", K: "Ｋ", L: "Ｌ", M: "Ｍ", N: "Ｎ", O: "Ｏ", P: "Ｐ", Q: "Ｑ", R: "Ｒ",
  S: "Ｓ", T: "Ｔ", U: "Ｕ", V: "Ｖ", W: "Ｗ", X: "Ｘ", Y: "Ｙ", Z: "Ｚ",
  "[": "［", "\\": "＼", "]": "］", "^": "＾", "_": "＿", "`": "‘",
  a: "ａ", b: "ｂ", c: "ｃ", d: "ｄ", e: "ｅ", f: "ｆ", g: "ｇ", h: "ｈ", i: "ｉ",
  j: "ｊ", k: "ｋ", l: "ｌ", m: "ｍ", n: "ｎ", o: "ｏ", p: "ｐ", q: "ｑ", r: "ｒ",
  s: "ｓ", t: "ｔ", u: "ｕ", v: "ｖ", w: "ｗ", x: "ｘ", y: "ｙ", z: "ｚ",
  "{": "｛", "|": "｜", "}": "｝", "~": "～",
};

function convertToFullwidthPreservingTags(text: string): string {
  const parts = text.split(/(\{[^}]*\}|\\[Nnh])/g);
  return parts
    .map((part) => {
      if ((part.startsWith("{") && part.endsWith("}")) || part === "\\N" || part === "\\n" || part === "\\h") {
        return part;
      }
      let out = "";
      for (const ch of part) {
        out += FULLWIDTH_LOOKUP[ch] ?? ch;
      }
      return out;
    })
    .join("");
}

// ---------- 2. Clean Tags (port of ai-chan's cleantags.lua) ----------
const SINGLETON_TAG_PATTERNS: Array<{ key: string; re: RegExp }> = [
  { key: "pos", re: /^\\pos\([^)]*\)/ },
  { key: "move", re: /^\\move\([^)]*\)/ },
  { key: "org", re: /^\\org\([^)]*\)/ },
  { key: "fad", re: /^\\fad\([^)]*\)/ },
  { key: "fade", re: /^\\fade\([^)]*\)/ },
  { key: "iclip", re: /^\\iclip\([^)]*\)/ },
  { key: "clip", re: /^\\clip\([^)]*\)/ },
  { key: "1c", re: /^\\(?:1)?c&H[0-9a-fA-F]+&/ },
  { key: "2c", re: /^\\2c&H[0-9a-fA-F]+&/ },
  { key: "3c", re: /^\\3c&H[0-9a-fA-F]+&/ },
  { key: "4c", re: /^\\4c&H[0-9a-fA-F]+&/ },
  { key: "alpha", re: /^\\alpha&H[0-9a-fA-F]+&/ },
  { key: "1a", re: /^\\1a&H[0-9a-fA-F]+&/ },
  { key: "2a", re: /^\\2a&H[0-9a-fA-F]+&/ },
  { key: "3a", re: /^\\3a&H[0-9a-fA-F]+&/ },
  { key: "4a", re: /^\\4a&H[0-9a-fA-F]+&/ },
  { key: "fn", re: /^\\fn[^\\}]*/ },
  { key: "fs", re: /^\\fs-?\d+(?:\.\d+)?/ },
  { key: "fsp", re: /^\\fsp-?\d+(?:\.\d+)?/ },
  { key: "fscx", re: /^\\fscx-?\d+(?:\.\d+)?/ },
  { key: "fscy", re: /^\\fscy-?\d+(?:\.\d+)?/ },
  { key: "frz", re: /^\\frz?-?\d+(?:\.\d+)?/ },
  { key: "frx", re: /^\\frx-?\d+(?:\.\d+)?/ },
  { key: "fry", re: /^\\fry-?\d+(?:\.\d+)?/ },
  { key: "fax", re: /^\\fax-?\d+(?:\.\d+)?/ },
  { key: "fay", re: /^\\fay-?\d+(?:\.\d+)?/ },
  { key: "xbord", re: /^\\xbord\d+(?:\.\d+)?/ },
  { key: "ybord", re: /^\\ybord\d+(?:\.\d+)?/ },
  { key: "bord", re: /^\\bord\d+(?:\.\d+)?/ },
  { key: "xshad", re: /^\\xshad-?\d+(?:\.\d+)?/ },
  { key: "yshad", re: /^\\yshad-?\d+(?:\.\d+)?/ },
  { key: "shad", re: /^\\shad\d+(?:\.\d+)?/ },
  { key: "blur", re: /^\\blur\d+(?:\.\d+)?/ },
  { key: "be", re: /^\\be\d+(?:\.\d+)?/ },
  { key: "an", re: /^\\an[1-9]/ },
  { key: "a", re: /^\\a(?:10|11|[1-9])/ },
  { key: "q", re: /^\\q[0-3]/ },
  { key: "b", re: /^\\b(?:0|1|\d{3})/ },
  { key: "i", re: /^\\i[01]/ },
  { key: "u", re: /^\\u[01]/ },
  { key: "s", re: /^\\s[01]/ },
  { key: "pbo", re: /^\\pbo-?\d+/ },
  { key: "p", re: /^\\p\d+/ },
  { key: "fe", re: /^\\fe\d+/ },
  { key: "r", re: /^\\r[^\\}]*/ },
];

function tokenizeAssOverrideBlock(inner: string): Array<{ key: string | null; raw: string }> {
  const tokens: Array<{ key: string | null; raw: string }> = [];
  let i = 0;
  const len = inner.length;

  while (i < len) {
    if (inner[i] !== "\\") {
      i++;
      continue;
    }
    const slice = inner.slice(i);

    // Keep \t(...) transform blocks intact (respect nested parentheses)
    if (slice.startsWith("\\t(")) {
      let depth = 0;
      let j = 2;
      for (; j < slice.length; j++) {
        if (slice[j] === "(") depth++;
        else if (slice[j] === ")") {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
      }
      tokens.push({ key: null, raw: slice.slice(0, j) });
      i += j;
      continue;
    }

    // Keep karaoke tags intact
    const kMatch = slice.match(/^\\(?:kf|ko|K|k)\d+/);
    if (kMatch) {
      tokens.push({ key: null, raw: kMatch[0] });
      i += kMatch[0].length;
      continue;
    }

    let matched = false;
    for (const def of SINGLETON_TAG_PATTERNS) {
      const m = slice.match(def.re);
      if (m) {
        tokens.push({ key: def.key, raw: m[0] });
        i += m[0].length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      const generic = slice.match(/^\\[a-zA-Z0-9]+(?:\([^)]*\)|&H[0-9a-fA-F]+&|[^\\]*)?/);
      if (generic) {
        tokens.push({ key: null, raw: generic[0].trim() });
        i += generic[0].length;
      } else {
        i++;
      }
    }
  }

  return tokens;
}

// ---------- 2. Clean Tags (port of ai-chan's cleantags.lua v1.301) ----------
const KARAOKE_TAG_RE = /\\(?:kf|ko|K|k)\d*/;
const WHOLE_LINE_TAG_KEYS = new Set(["an", "a", "org", "move", "pos", "fade", "fad"]);

function cleanParenWhitespace(rawToken: string): string {
  // Keep vector \clip / \iclip internal spaces between path commands/coords intact
  const isClip = /^\\i?clip\(/.test(rawToken);
  return rawToken.replace(/\(([^)]*)\)/g, (_m, inside: string) => {
    if (isClip) {
      const trimmed = inside.trim();
      // If it looks like a 4-number rectangular clip, strip spaces around commas
      if (/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(trimmed)) {
        return `(${trimmed.replace(/\s*,\s*/g, ",")})`;
      }
      // Vector clip: collapse runs of whitespace but keep single spaces between coords/commands
      return `(${trimmed.replace(/\s+/g, " ")})`;
    }
    return `(${inside.replace(/\s+/g, "")})`;
  });
}

function cleanAssBlockTokens(inner: string): Array<{ key: string | null; raw: string }> {
  const tokens = tokenizeAssOverrideBlock(inner.trim()).map((tok) => ({
    key: tok.key,
    raw: cleanParenWhitespace(tok.raw),
  }));

  // Keep only the LAST occurrence of singleton tags within the same block (skipping reset \r)
  const kept: Array<{ key: string | null; raw: string }> = [];
  const lastIndexByKey = new Map<string, number>();

  for (const tok of tokens) {
    if (tok.key === "r") {
      lastIndexByKey.clear();
      kept.push(tok);
      continue;
    }
    if (tok.key) {
      const prevIdx = lastIndexByKey.get(tok.key);
      if (prevIdx !== undefined) {
        kept[prevIdx] = { key: "__removed__", raw: "" };
      }
      // pos/move and fad/fade are mutually exclusive
      if (tok.key === "pos" && lastIndexByKey.has("move")) {
        kept[lastIndexByKey.get("move")!] = { key: "__removed__", raw: "" };
        lastIndexByKey.delete("move");
      } else if (tok.key === "move" && lastIndexByKey.has("pos")) {
        kept[lastIndexByKey.get("pos")!] = { key: "__removed__", raw: "" };
        lastIndexByKey.delete("pos");
      } else if (tok.key === "fad" && lastIndexByKey.has("fade")) {
        kept[lastIndexByKey.get("fade")!] = { key: "__removed__", raw: "" };
        lastIndexByKey.delete("fade");
      } else if (tok.key === "fade" && lastIndexByKey.has("fad")) {
        kept[lastIndexByKey.get("fad")!] = { key: "__removed__", raw: "" };
        lastIndexByKey.delete("fad");
      }
      lastIndexByKey.set(tok.key, kept.length);
    }
    kept.push(tok);
  }

  return kept.filter((t) => t.key !== "__removed__" && t.raw.length > 0);
}

function moveKaraokeTagsFirst(tokens: Array<{ key: string | null; raw: string }>): Array<{ key: string | null; raw: string }> {
  const kTokens: Array<{ key: string | null; raw: string }> = [];
  const rest: Array<{ key: string | null; raw: string }> = [];
  for (const tok of tokens) {
    if (/^\\(?:kf|ko|K|k)\d*$/.test(tok.raw)) {
      kTokens.push(tok);
    } else {
      rest.push(tok);
    }
  }
  return kTokens.length > 0 ? [...kTokens, ...rest] : tokens;
}

export function cleanAssTagsLine(rawText: string): string {
  // 1. Remove empty {} blocks
  let out = rawText.replace(/\{\s*\}/g, "");

  // 2. Combine adjacent {block1}{block2} EXCEPT when both blocks contain a \k/\K/\kf/\ko tag
  let prev = "";
  while (out !== prev) {
    prev = out;
    out = out.replace(/\{([^}]*)\}\s*\{([^}]*)\}/g, (full, b1: string, b2: string) => {
      if (KARAOKE_TAG_RE.test(b1) && KARAOKE_TAG_RE.test(b2)) {
        return full;
      }
      return `{${b1}${b2}}`;
    });
  }

  // 3. Parse into segments (plain text vs override blocks) so we can hoist whole-line tags
  const parts: Array<{ isBlock: boolean; content: string; tokens?: Array<{ key: string | null; raw: string }> }> = [];
  const blockRe = /\{([^}]*)\}/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = blockRe.exec(out)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ isBlock: false, content: out.slice(lastIdx, match.index) });
    }
    parts.push({
      isBlock: true,
      content: match[1],
      tokens: cleanAssBlockTokens(match[1]),
    });
    lastIdx = blockRe.lastIndex;
  }
  if (lastIdx < out.length) {
    parts.push({ isBlock: false, content: out.slice(lastIdx) });
  }

  // 4. Hoist whole-line tags to the very front of the line:
  //    \an / \a, \org(...), first of \move vs \pos, first of \fade vs \fad
  let hoistedAlign: { key: string | null; raw: string } | null = null;
  let hoistedOrg: { key: string | null; raw: string } | null = null;
  let hoistedPosMove: { key: string | null; raw: string } | null = null;
  let hoistedFade: { key: string | null; raw: string } | null = null;

  for (const part of parts) {
    if (!part.isBlock || !part.tokens) continue;
    const remaining: Array<{ key: string | null; raw: string }> = [];
    for (const tok of part.tokens) {
      if (tok.key && WHOLE_LINE_TAG_KEYS.has(tok.key)) {
        if (tok.key === "an" || tok.key === "a") {
          if (!hoistedAlign) hoistedAlign = tok;
        } else if (tok.key === "org") {
          if (!hoistedOrg) hoistedOrg = tok;
        } else if (tok.key === "move" || tok.key === "pos") {
          if (!hoistedPosMove) hoistedPosMove = tok;
        } else if (tok.key === "fade" || tok.key === "fad") {
          if (!hoistedFade) hoistedFade = tok;
        }
        continue;
      }
      remaining.push(tok);
    }
    part.tokens = remaining;
  }

  const hoisted: Array<{ key: string | null; raw: string }> = [
    ...(hoistedAlign ? [hoistedAlign] : []),
    ...(hoistedPosMove ? [hoistedPosMove] : []),
    ...(hoistedOrg ? [hoistedOrg] : []),
    ...(hoistedFade ? [hoistedFade] : []),
  ];

  if (hoisted.length > 0) {
    if (parts.length > 0 && parts[0].isBlock && parts[0].tokens) {
      parts[0].tokens = [...hoisted, ...parts[0].tokens];
    } else {
      parts.unshift({ isBlock: true, content: "", tokens: hoisted });
    }
  }

  // 5. Move \k/\K/\kf/\ko tags to the front of each block (preserving relative order)
  const rebuilt = parts
    .map((part) => {
      if (!part.isBlock) return part.content;
      const ordered = moveKaraokeTagsFirst(part.tokens ?? []);
      const joined = ordered.map((t) => t.raw).join("");
      return joined ? `{${joined}}` : "";
    })
    .join("");

  // 6. Final empty-block cleanup
  return rebuilt.replace(/\{\s*\}/g, "");
}

// ---------- 3. Overlap detector (port of Thomas Goyne's select_overlaps.moon) ----------
export function findOverlaps(subtitles: Subtitle[]): OverlapInfo[] {
  const prepared = subtitles
    .map((sub, i) => ({ sub, i }))
    .sort((a, b) => a.sub.start - b.sub.start || a.i - b.i);

  const overlaps: OverlapInfo[] = [];
  let maxEnd = -Infinity;
  let maxEndIdx = -1;

  for (const item of prepared) {
    if (item.sub.start >= maxEnd - 0.001) {
      maxEnd = item.sub.end;
      maxEndIdx = item.i;
    } else {
      overlaps.push({
        lineIndex: item.i,
        overlapsWithIndex: maxEndIdx,
        overlapMs: Math.round((maxEnd - item.sub.start) * 1000),
        start: item.sub.start,
        end: item.sub.end,
        text: item.sub.text,
      });
      if (item.sub.end > maxEnd) {
        maxEnd = item.sub.end;
        maxEndIdx = item.i;
      }
    }
  }
  return overlaps;
}

// ---------- 4. Karaoke Templater (safe TypeScript port of kara-templater.lua v2.1.7) ----------
interface ParsedSyllable {
  i: number;
  text: string;
  textStripped: string;
  startMs: number;
  endMs: number;
  durMs: number;
  kdur: number;
  isBlank: boolean;
}

function parseKaraokeSyllables(rawText: string): ParsedSyllable[] {
  const syls: ParsedSyllable[] = [];
  const re = /\{[^}]*?\\(?:kf|ko|K|k)(\d+)[^}]*\}([^{]*)/g;
  let match: RegExpExecArray | null;
  let cursorMs = 0;
  let idx = 1;

  while ((match = re.exec(rawText)) !== null) {
    const kdur = Number(match[1]) || 0;
    const durMs = kdur * 10;
    const text = match[2] || "";
    const stripped = stripASSTags(text).replace(/\\[Nn]/g, " ");
    const isBlank = durMs <= 0 || stripped.replace(/[ \t\n\r\u3000]/g, "").length === 0;
    syls.push({
      i: idx++,
      text,
      textStripped: stripped,
      startMs: cursorMs,
      endMs: cursorMs + durMs,
      durMs,
      kdur,
      isBlank,
    });
    cursorMs += durMs;
  }

  return syls;
}

function substituteTemplateVars(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\$([a-zA-Z_]+)/g, (_m, rawName: string) => {
    const key = rawName.toLowerCase();
    return vars[key] !== undefined ? String(vars[key]) : `$${rawName}`;
  });
}

function computeRetime(
  mode: KaraokeRetimeMode,
  lineStartMs: number,
  lineEndMs: number,
  sylStartMs: number,
  sylEndMs: number,
  addStartMs: number,
  addEndMs: number
): { startMs: number; endMs: number } {
  let s = lineStartMs;
  let e = lineEndMs;
  const sylDur = Math.max(0, sylEndMs - sylStartMs);
  switch (mode) {
    case "abs":
      s = addStartMs;
      e = addEndMs;
      break;
    case "syl":
      s = lineStartMs + sylStartMs + addStartMs;
      e = lineStartMs + sylEndMs + addEndMs;
      break;
    case "sylpct":
      s = lineStartMs + sylStartMs + (addStartMs / 100) * sylDur;
      e = lineStartMs + sylStartMs + (addEndMs / 100) * sylDur;
      break;
    case "presyl":
      s = lineStartMs + sylStartMs + addStartMs;
      e = lineStartMs + sylStartMs + addEndMs;
      break;
    case "postsyl":
      s = lineStartMs + sylEndMs + addStartMs;
      e = lineStartMs + sylEndMs + addEndMs;
      break;
    case "start2syl":
      s = lineStartMs + addStartMs;
      e = lineStartMs + sylStartMs + addEndMs;
      break;
    case "syl2end":
      s = lineStartMs + sylEndMs + addStartMs;
      e = lineEndMs + addEndMs;
      break;
    case "line":
      s = lineStartMs + addStartMs;
      e = lineEndMs + addEndMs;
      break;
    case "preline":
      s = lineStartMs + addStartMs;
      e = lineStartMs + addEndMs;
      break;
    case "postline":
      s = lineEndMs + addStartMs;
      e = lineEndMs + addEndMs;
      break;
  }
  return {
    startMs: Math.max(0, s),
    endMs: Math.max(Math.max(0, s) + 20, e),
  };
}

// ---------- Existing helpers ----------
function balancedLineBreak(rawText: string, maxChars: number): string {
  const { prefixTags, body } = splitLeadingASSTags(rawText);
  const plain = stripASSTags(body).replace(/\\[Nn]/g, " ").replace(/\s+/g, " ").trim();
  if (plain.length <= maxChars) return rawText;
  if (/\{[^}]*\}/.test(body)) return rawText;

  const words = body.replace(/\\[Nn]/g, " ").replace(/\s+/g, " ").trim().split(" ");
  if (words.length < 2) return rawText;

  const mid = plain.length / 2;
  let bestSplit = 1;
  let bestDiff = Infinity;
  let accLen = 0;

  for (let i = 0; i < words.length - 1; i++) {
    accLen += words[i].length + (i > 0 ? 1 : 0);
    const diff = Math.abs(accLen - mid);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i + 1;
    }
  }

  return `${prefixTags}${words.slice(0, bestSplit).join(" ")}\\N${words.slice(bestSplit).join(" ")}`;
}

function applyKaraokeToLine(rawText: string, start: number, end: number, tag: "k" | "kf" | "ko"): string {
  const { prefixTags, body } = splitLeadingASSTags(rawText);
  const stripped = body.replace(/\{\\(?:k|kf|ko|K)\d+\}/g, "");
  const cleanPlain = stripASSTags(stripped).replace(/\\[Nn]/g, " ").trim();
  if (!cleanPlain) return rawText;

  const tokens = stripped.split(/(\\N|\\n|\s+)/).filter((t) => t.length > 0);
  const wordTokens = tokens.filter((t) => !/^(\\N|\\n|\s+)$/.test(t));
  if (wordTokens.length === 0) return rawText;

  const totalCs = Math.max(10, Math.round((end - start) * 100));
  const totalWeight = wordTokens.reduce((sum, w) => sum + Math.max(1, stripASSTags(w).length), 0);

  let usedCs = 0;
  let wordSeen = 0;

  const built = tokens.map((tok) => {
    if (/^(\\N|\\n|\s+)$/.test(tok)) return tok;
    wordSeen++;
    const weight = Math.max(1, stripASSTags(tok).length);
    const isLast = wordSeen === wordTokens.length;
    const durCs = isLast
      ? Math.max(1, totalCs - usedCs)
      : Math.max(1, Math.round((weight / totalWeight) * totalCs));
    usedCs += durCs;
    return `{\\${tag}${durCs}}${tok}`;
  });

  return `${prefixTags}${built.join("")}`;
}

function stripSelectiveTags(text: string, opts: AutomationConfig["stripOptions"]): string {
  let out = text;
  if (opts.allTags) {
    out = out.replace(/\{[^}]*\}/g, "");
  } else {
    out = out.replace(/\{([^}]*)\}/g, (_full, inner: string) => {
      let modified = inner;
      if (opts.pos) {
        modified = modified.replace(/\\(?:pos|move|org|an|a)\([^)]*\)|\\an\d+|\\a\d+/g, "");
      }
      if (opts.fade) {
        modified = modified.replace(/\\fad(?:e)?\([^)]*\)/g, "");
      }
      if (opts.colors) {
        modified = modified.replace(/\\[1234]?c&H[0-9a-fA-F]+&|\\[1234]?a&H[0-9a-fA-F]+&|\\alpha&H[0-9a-fA-F]+&/g, "");
      }
      if (opts.animation) {
        modified = modified.replace(/\\t\([^)]*\)/g, "");
      }
      if (opts.karaoke) {
        modified = modified.replace(/\\(?:k|kf|ko|K)\d+/g, "");
      }
      return modified.trim() ? `{${modified}}` : "";
    });
  }
  if (opts.normalizeBreaks) {
    out = out.replace(/\\n/g, "\\N");
  }
  return out;
}

export function runAutomationMacro(
  subtitles: Subtitle[],
  activeIndex: number | null,
  config: AutomationConfig
): AutomationResult {
  const working: Subtitle[] = subtitles.map((s) => ({ ...s }));
  const diffs: AutomationDiffItem[] = [];
  let overlaps: OverlapInfo[] = [];

  const inScope = (idx: number) => {
    if (config.scope === "active") {
      return activeIndex !== null && idx === activeIndex;
    }
    return true;
  };

  const recordIfChanged = (idx: number, orig: Subtitle, next: Subtitle, reason: string) => {
    const timeChanged =
      Math.abs(orig.start - next.start) >= 0.005 || Math.abs(orig.end - next.end) >= 0.005;
    const textChanged = orig.text !== next.text;
    if (timeChanged || textChanged) {
      diffs.push({
        index: idx,
        id: orig.id,
        reason,
        beforeStart: orig.start,
        afterStart: next.start,
        beforeEnd: orig.end,
        afterEnd: next.end,
        beforeText: orig.text,
        afterText: next.text,
      });
    }
  };

  switch (config.macroId) {
    case "clean_tags": {
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const cleaned = cleanAssTagsLine(orig.text);
        working[i] = { ...orig, text: cleaned };
        recordIfChanged(i, orig, working[i], "Cleaned / merged duplicate ASS tags");
      }
      break;
    }

    case "future_windy_blur": {
      const spread = Math.max(1, Math.min(10, Math.round(config.windySpread || 6)));
      const dist = Math.max(8, Math.min(120, Math.round(config.windyDistance || 30)));
      const angleStep = Math.max(1, Math.min(20, Number(config.windyAngleStep || 4)));
      const baseBgr = (config.windyBaseColorBgr || "00FFFF").replace(/[^0-9a-fA-F]/g, "").slice(0, 6).padStart(6, "0").toUpperCase();

      const outSubs: Subtitle[] = [];
      let generated = 0;

      for (let i = 0; i < subtitles.length; i++) {
        const orig = subtitles[i];
        if (!inScope(i)) {
          outSubs.push(orig);
          continue;
        }

        const lineDurMs = Math.max(100, Math.round((orig.end - orig.start) * 1000));
        const strippedLine = stripASSTags(orig.text);
        const centerX = 640;
        const midY = 640;

        // Layer 1: Base line fade-in & fade-out (jfs windy blur)
        const baseLine: Subtitle = {
          ...orig,
          id: `${orig.id}_wb_base_${i}`,
          layer: 1,
          effect: "fx",
          start: roundTime(Math.max(0, orig.start - 0.2)),
          end: roundTime(orig.end + 0.2),
          text: `{\\pos(${centerX},${midY})\\an5\\1c&H${baseBgr}&\\1a&HFF&\\3a&HFF&\\4a&HFF&\\t(0,200,\\1a&H00&\\3a&H00&\\4a&H00&)\\t(${lineDurMs + 200},${lineDurMs + 400},\\1a&HFF&\\3a&HFF&\\4a&HFF&)}${strippedLine}`,
        };
        outSubs.push(baseLine);
        generated++;

        const syls = parseKaraokeSyllables(orig.text);
        const effectiveSyls =
          syls.length > 0
            ? syls.filter((s) => !s.isBlank)
            : [
                {
                  i: 1,
                  text: strippedLine,
                  textStripped: strippedLine,
                  startMs: 0,
                  endMs: lineDurMs,
                  durMs: lineDurMs,
                  kdur: Math.round(lineDurMs / 10),
                  isBlank: !strippedLine.trim(),
                },
              ];

        const totalSyls = Math.max(1, effectiveSyls.length);
        effectiveSyls.forEach((syl, sIdx) => {
          if (syl.durMs <= 0 || !syl.textStripped.trim()) return;
          const startSec = roundTime(orig.start + syl.startMs / 1000);
          const endSec = roundTime(
            startSec + (syl.durMs < 750 ? 1.5 : (syl.durMs / 1000) * 1.5)
          );
          const sx = Math.round(centerX - (totalSyls - 1) * 42 + sIdx * 84);

          for (let j = -spread; j <= spread; j++) {
            const rad = (j * angleStep * Math.PI) / 180;
            const tx = Math.round(sx + Math.cos(rad) * dist);
            const ty = Math.round(midY + Math.sin(rad) * dist);
            const ghost: Subtitle = {
              ...orig,
              id: `${orig.id}_wb_${i}_${sIdx}_${j}`,
              layer: 2,
              effect: "fx",
              start: startSec,
              end: endSec,
              text: `{\\be1\\move(${sx},${midY},${tx},${ty})\\an5\\1a&HD0&\\bord0\\shad0\\t(0,600,\\1a&HFF&)}${syl.textStripped}`,
            };
            outSubs.push(ghost);
            generated++;
            if (diffs.length < 40) {
              diffs.push({
                index: i,
                id: ghost.id,
                reason: `Wind ghost j=${j} (${syl.textStripped.trim().slice(0, 12)})`,
                beforeStart: orig.start,
                afterStart: ghost.start,
                beforeEnd: orig.end,
                afterEnd: ghost.end,
                beforeText: syl.textStripped,
                afterText: ghost.text,
              });
            }
          }
        });
      }

      return {
        nextSubtitles: safeReIndex(outSubs),
        diffs,
        overlaps: [],
        summary: generated === 0 ? "Koi line generate nahi hui." : `Future Windy Blur ready: ${generated} FX layer line(s).`,
      };
    }

    case "karaoke_leadin": {
      const maxGapSec = Math.max(0.1, config.leadInMaxGapMs / 1000);
      let joined = 0;
      for (let i = 1; i < working.length; i++) {
        if (!inScope(i)) continue;
        const prev = working[i - 1];
        const cur = working[i];
        const interDurSec = cur.start - prev.end;
        if (interDurSec > 0.01 && interDurSec <= maxGapSec) {
          const leadCs = Math.round(interDurSec * 100);
          const next = {
            ...cur,
            start: prev.end,
            text: `{\\k${leadCs}}${cur.text}`,
          };
          working[i] = next;
          joined++;
          recordIfChanged(i, subtitles[i], next, `Joined gap (+\\k${leadCs} lead-in)`);
        }
      }
      return {
        nextSubtitles: safeReIndex(working),
        diffs,
        overlaps: [],
        summary: joined === 0 ? "Koi joinable gap nahi mila." : `${joined} line(s) par karaoke lead-in joda gaya.`,
      };
    }

    case "edgeblur": {
      const be = Math.max(1, Math.min(10, Math.round(config.edgeblurValue)));
      const tag = `{\\be${be}}`;
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        let nextText = orig.text;
        if (config.edgeblurDedupe && /\\be\d+/.test(orig.text)) {
          nextText = orig.text.replace(/\\be\d+(?:\.\d+)?/, `\\be${be}`);
        } else {
          nextText = `${tag}${orig.text}`;
        }
        working[i] = { ...orig, text: nextText };
        recordIfChanged(i, orig, working[i], `Added \\be${be} edgeblur`);
      }
      break;
    }

    case "fullwidth": {
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const nextText = convertToFullwidthPreservingTags(orig.text);
        working[i] = { ...orig, text: nextText };
        recordIfChanged(i, orig, working[i], "Converted ASCII to JIS fullwidth");
      }
      break;
    }

    case "select_overlaps": {
      const source =
        config.scope === "active" && activeIndex !== null
          ? subtitles
          : subtitles;
      overlaps = findOverlaps(source);
      return {
        nextSubtitles: subtitles,
        diffs: [],
        overlaps,
        summary:
          overlaps.length === 0
            ? "Koi overlapping line nahi mili! Timing clean hai."
            : `${overlaps.length} overlapping line(s) mili.`,
      };
    }

    case "kara_templater": {
      const tc = config.templater;
      const loops = Math.max(1, Math.min(8, Math.round(tc.loops || 1)));
      const outSubs: Subtitle[] = [];
      let generatedCount = 0;
      let skippedNoK = 0;

      for (let i = 0; i < subtitles.length; i++) {
        const orig = subtitles[i];
        if (!inScope(i)) {
          outSubs.push(orig);
          continue;
        }
        const syls = parseKaraokeSyllables(orig.text);
        if (syls.length === 0) {
          skippedNoK++;
          outSubs.push(orig);
          continue;
        }

        if (tc.keepOriginalLine) {
          outSubs.push(orig);
        }

        const lineStartMs = Math.round(orig.start * 1000);
        const lineEndMs = Math.round(orig.end * 1000);
        const lineDurMs = Math.max(10, lineEndMs - lineStartMs);

        if (tc.mode === "line") {
          for (let j = 1; j <= loops; j++) {
            const { startMs, endMs } = computeRetime(
              tc.retimeMode,
              lineStartMs,
              lineEndMs,
              0,
              lineDurMs,
              tc.retimeStartOffsetMs,
              tc.retimeEndOffsetMs
            );
            const vars = {
              layer: tc.layer,
              lstart: lineStartMs,
              lend: lineEndMs,
              ldur: lineDurMs,
              lmid: Math.round(lineStartMs + lineDurMs / 2),
              start: startMs,
              end: endMs,
              dur: endMs - startMs,
              kdur: Math.round((endMs - startMs) / 10),
              mid: Math.round(startMs + (endMs - startMs) / 2),
              li: i + 1,
              i: i + 1,
              syln: syls.length,
              j,
              maxj: loops,
              text: stripASSTags(orig.text),
              linetext: stripASSTags(orig.text),
            };
            const fxPrefix = substituteTemplateVars(tc.templateText, vars);
            const body = tc.keepText
              ? tc.keepTags
                ? orig.text
                : stripASSTags(orig.text)
              : "";
            const gen: Subtitle = {
              ...orig,
              id: `${orig.id}_fx_${j}_${generatedCount}`,
              layer: tc.layer,
              effect: "fx",
              start: roundTime(startMs / 1000),
              end: roundTime(endMs / 1000),
              text: `${fxPrefix}${body}`,
            };
            outSubs.push(gen);
            generatedCount++;
            if (diffs.length < 60) {
              diffs.push({
                index: i,
                id: gen.id,
                reason: `Template line fx (loop ${j}/${loops})`,
                beforeStart: orig.start,
                afterStart: gen.start,
                beforeEnd: orig.end,
                afterEnd: gen.end,
                beforeText: orig.text,
                afterText: gen.text,
              });
            }
          }
          continue;
        }

        // Per-syllable or per-character generation
        const fullStrippedLine = syls.map((s) => s.textStripped).join("");
        const flatPieces: Array<ParsedSyllable & { pretext: string; posttext: string }> = [];
        {
          let cursorLen = 0;
          for (const syl of syls) {
            if (tc.mode === "char") {
              const chars = Array.from(syl.textStripped);
              chars.forEach((ch, cIdx) => {
                const sliceDur = Math.max(20, Math.round(syl.durMs / Math.max(1, chars.length)));
                const sMs = syl.startMs + cIdx * sliceDur;
                flatPieces.push({
                  ...syl,
                  text: ch,
                  textStripped: ch,
                  startMs: sMs,
                  endMs: Math.min(syl.endMs, sMs + sliceDur),
                  durMs: sliceDur,
                  kdur: Math.round(sliceDur / 10),
                  pretext: fullStrippedLine.slice(0, cursorLen),
                  posttext: fullStrippedLine.slice(cursorLen + ch.length),
                });
                cursorLen += ch.length;
              });
            } else {
              flatPieces.push({
                ...syl,
                pretext: fullStrippedLine.slice(0, cursorLen),
                posttext: fullStrippedLine.slice(cursorLen + syl.textStripped.length),
              });
              cursorLen += syl.textStripped.length;
            }
          }
        }

        for (const piece of flatPieces) {
          if (tc.noBlank && (piece.isBlank || piece.textStripped.trim() === "")) continue;
          for (let j = 1; j <= loops; j++) {
            const { startMs, endMs } = computeRetime(
              tc.retimeMode,
              lineStartMs,
              lineEndMs,
              piece.startMs,
              piece.endMs,
              tc.retimeStartOffsetMs,
              tc.retimeEndOffsetMs
            );
            const vars = {
              layer: tc.layer,
              lstart: lineStartMs,
              lend: lineEndMs,
              ldur: lineDurMs,
              lmid: Math.round(lineStartMs + lineDurMs / 2),
              sstart: piece.startMs,
              send: piece.endMs,
              sdur: piece.durMs,
              skdur: piece.kdur,
              smid: Math.round(piece.startMs + piece.durMs / 2),
              start: startMs,
              end: endMs,
              dur: endMs - startMs,
              kdur: Math.round((endMs - startMs) / 10),
              mid: Math.round(startMs + (endMs - startMs) / 2),
              si: piece.i,
              i: piece.i,
              li: i + 1,
              syln: syls.length,
              j,
              maxj: loops,
              text: piece.textStripped,
              pretext: piece.pretext,
              posttext: piece.posttext,
              linetext: fullStrippedLine,
            };
              const fxPrefix = substituteTemplateVars(tc.templateText, vars);
              const body = tc.keepText
                ? tc.keepTags
                  ? piece.text
                  : piece.textStripped
                : "";
              const gen: Subtitle = {
                ...orig,
                id: `${orig.id}_fx_${piece.i}_${j}_${generatedCount}`,
                layer: tc.layer,
                effect: "fx",
                start: roundTime(startMs / 1000),
                end: roundTime(endMs / 1000),
                text: `${fxPrefix}${body}`,
              };
              outSubs.push(gen);
              generatedCount++;
              if (diffs.length < 60) {
                diffs.push({
                  index: i,
                  id: gen.id,
                  reason: `${tc.mode === "char" ? "Char" : "Syl"} #${piece.i} fx (L${tc.layer})`,
                  beforeStart: orig.start,
                  afterStart: gen.start,
                  beforeEnd: orig.end,
                  afterEnd: gen.end,
                  beforeText: piece.textStripped || piece.text,
                  afterText: gen.text,
                });
              }
          }
        }
      }

      return {
        nextSubtitles: safeReIndex(outSubs),
        diffs,
        overlaps: [],
        summary:
          generatedCount === 0
            ? skippedNoK > 0
              ? "In lines mein \\k karaoke tags nahi mile — pehle Karaoke \\k Timing macro run karein."
              : "Koi FX line generate nahi hui."
            : `${generatedCount} FX line(s) generate hongi${skippedNoK ? ` (${skippedNoK} bina \\k skipped)` : ""}.`,
      };
    }

    case "lead_gap_snap": {
      const leadIn = Math.max(0, config.leadInMs) / 1000;
      const leadOut = Math.max(0, config.leadOutMs) / 1000;
      const gapSnap = Math.max(0, config.gapSnapMs) / 1000;

      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        let nextStart = roundTime(orig.start - leadIn);
        let nextEnd = roundTime(orig.end + leadOut);

        if (i > 0) {
          const prevEnd = working[i - 1].end;
          if (nextStart < prevEnd && orig.start >= prevEnd) {
            nextStart = prevEnd;
          }
        }
        working[i] = { ...working[i], start: nextStart, end: Math.max(nextStart + 0.1, nextEnd) };
      }

      if (gapSnap > 0) {
        for (let i = 0; i < working.length - 1; i++) {
          if (!inScope(i)) continue;
          const gap = working[i + 1].start - working[i].end;
          if (gap > 0 && gap <= gapSnap) {
            working[i] = { ...working[i], end: working[i + 1].start };
          }
        }
      }

      for (let i = 0; i < working.length; i++) {
        recordIfChanged(i, subtitles[i], working[i], `Lead ${config.leadInMs}/${config.leadOutMs}ms • Snap ${config.gapSnapMs}ms`);
      }
      break;
    }

    case "overlap_resolver": {
      for (let i = 0; i < working.length - 1; i++) {
        if (!inScope(i)) continue;
        const cur = working[i];
        const next = working[i + 1];
        if (cur.end > next.start) {
          const trimmedEnd = roundTime(Math.max(cur.start + 0.15, next.start));
          working[i] = { ...cur, end: trimmedEnd };
          recordIfChanged(i, subtitles[i], working[i], "Trimmed overlap with next line");
        }
      }
      break;
    }

    case "karaoke_words": {
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const updatedText = applyKaraokeToLine(orig.text, orig.start, orig.end, config.karaokeTag);
        working[i] = { ...orig, text: updatedText };
        recordIfChanged(i, orig, working[i], `Karaoke \\${config.karaokeTag} timing`);
      }
      break;
    }

    case "cps_fixer": {
      const targetCps = Math.max(8, Math.min(35, config.targetCps));
      const maxExtend = Math.max(0.2, Math.min(6, config.maxExtendSec));

      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const plain = stripASSTags(orig.text).replace(/\\[Nn]/g, " ").trim();
        if (!plain) continue;
        const curDur = Math.max(0.1, orig.end - orig.start);
        const curCps = plain.length / curDur;
        if (curCps <= targetCps) continue;

        const neededDur = plain.length / targetCps;
        const nextLimit = i < working.length - 1 ? Math.max(orig.end, working[i + 1].start - 0.04) : orig.start + neededDur;
        const extendedEnd = roundTime(Math.min(nextLimit, orig.start + neededDur, orig.end + maxExtend));
        if (extendedEnd > orig.end + 0.04) {
          working[i] = { ...orig, end: extendedEnd };
          const newCps = (plain.length / Math.max(0.1, extendedEnd - orig.start)).toFixed(1);
          recordIfChanged(i, orig, working[i], `CPS ${curCps.toFixed(1)} → ${newCps}`);
        }
      }
      break;
    }

    case "smart_line_break": {
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const nextText = wrapSubtitleTextDP(orig.text, Math.max(18, config.maxLineChars), WrapMode.Balanced);
        working[i] = { ...orig, text: nextText };
        recordIfChanged(i, orig, working[i], `DP Smart break (>${config.maxLineChars} chars)`);
      }
      break;
    }

    case "strip_tags": {
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const nextText = stripSelectiveTags(orig.text, config.stripOptions);
        working[i] = { ...orig, text: nextText };
        recordIfChanged(i, orig, working[i], config.stripOptions.allTags ? "Stripped all ASS tags" : "Cleaned selected tags");
      }
      break;
    }

    case "fps_convert": {
      const ratio = config.targetFps > 0 && config.sourceFps > 0 ? config.sourceFps / config.targetFps : 1;
      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        const nextStart = roundTime(orig.start * ratio);
        const nextEnd = roundTime(Math.max(nextStart + 0.1, orig.end * ratio));
        working[i] = { ...orig, start: nextStart, end: nextEnd };
        recordIfChanged(i, orig, working[i], `FPS ${config.sourceFps} → ${config.targetFps}`);
      }
      break;
    }

    case "custom_macro": {
      const rule = config.customRule;
      const styleNeedle = rule.styleFilter.trim().toLowerCase();
      const actorNeedle = rule.actorFilter.trim().toLowerCase();
      let compiledRegex: RegExp | null = null;
      if (rule.matchPattern && rule.isRegex) {
        try {
          compiledRegex = new RegExp(rule.matchPattern, rule.caseSensitive ? "g" : "gi");
        } catch {
          return {
            nextSubtitles: subtitles,
            diffs: [],
            overlaps: [],
            summary: "Invalid Regex pattern — kripya syntax check karein.",
          };
        }
      }

      for (let i = 0; i < working.length; i++) {
        if (!inScope(i)) continue;
        const orig = subtitles[i];
        if (styleNeedle && !orig.style.toLowerCase().includes(styleNeedle)) continue;
        if (actorNeedle && !(orig.actor || "").toLowerCase().includes(actorNeedle)) continue;

        let nextText = orig.text;
        if (rule.matchPattern) {
          if (compiledRegex) {
            if (!compiledRegex.test(orig.text)) continue;
            compiledRegex.lastIndex = 0;
            if (rule.replaceWith !== "") {
              nextText = nextText.replace(compiledRegex, rule.replaceWith);
            }
          } else {
            const hay = rule.caseSensitive ? orig.text : orig.text.toLowerCase();
            const needle = rule.caseSensitive ? rule.matchPattern : rule.matchPattern.toLowerCase();
            if (!hay.includes(needle)) continue;
            if (rule.replaceWith !== "") {
              const esc = rule.matchPattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              nextText = nextText.replace(new RegExp(esc, rule.caseSensitive ? "g" : "gi"), rule.replaceWith);
            }
          }
        }

        if (rule.prefixTag) nextText = `${rule.prefixTag}${nextText}`;
        if (rule.suffixTag) nextText = `${nextText}${rule.suffixTag}`;

        working[i] = { ...orig, text: nextText };
        recordIfChanged(i, orig, working[i], rule.name || "Custom Macro");
      }
      break;
    }
  }

  return {
    nextSubtitles: safeReIndex(working),
    diffs,
    overlaps,
    summary: diffs.length === 0 ? "Koi line badalne ki zaroorat nahi mili." : `${diffs.length} line(s) update hongi.`,
  };
}
