/**
 * TypeScript port of libaegisub ASS/text domain algorithms:
 * - #1 ass/dialogue_parser.cpp + parser.cpp (exact lexer, \p drawing detector, syntax highlighter)
 * - #2 calltip_provider.cpp (ASS override tag signatures & active argument highlight)
 * - #3 character_count.cpp (grapheme-aware char count skipping override blocks & \p drawings)
 * - #4 line_wrap.h (DP optimal balanced paragraph line wrapping)
 * - #9 ass/uuencode.cpp (ASS non-standard +33 UUEncode / UUDecode)
 * - #10 util.cpp (tagless_find_helper — ignore {...} tags and map ranges back to raw text)
 */

// ---------------------------------------------------------------------------
// #1 Dialogue Parser, Drawing Detector & Syntax Highlighter
// ---------------------------------------------------------------------------

export enum DialogueTokenType {
  TEXT = 1,
  WORD = 2,
  LINE_BREAK = 3,
  OVR_BEGIN = 4,
  OVR_END = 5,
  TAG_START = 6,
  TAG_NAME = 7,
  OPEN_PAREN = 8,
  CLOSE_PAREN = 9,
  ARG_SEP = 10,
  ARG = 11,
  ERROR = 12,
  COMMENT = 13,
  WHITESPACE = 14,
  DRAWING = 15,
  KARAOKE_TEMPLATE = 16,
  KARAOKE_VARIABLE = 17,
}

export enum DialogueSyntaxStyle {
  NORMAL = 0,
  COMMENT = 1,
  DRAWING = 2,
  OVERRIDE = 3,
  PUNCTUATION = 4,
  TAG = 5,
  ERROR = 6,
  PARAMETER = 7,
  LINE_BREAK = 8,
  KARAOKE_TEMPLATE = 9,
  KARAOKE_VARIABLE = 10,
  SPELLING = 11,
}

export interface DialogueToken {
  type: DialogueTokenType | DialogueSyntaxStyle;
  length: number;
}

type LexerState = 'INITIAL' | 'OVR' | 'ARG' | 'TAGSTART' | 'TAGNAME';

function pushOrMerge(tokens: DialogueToken[], type: number, length: number) {
  if (length <= 0) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.length += length;
  } else {
    tokens.push({ type, length });
  }
}

/**
 * Exact state-machine port of libaegisub's `TokenizeDialogueBody`.
 */
export function tokenizeDialogueBody(str: string, karaokeTemplater = false): DialogueToken[] {
  const tokens: DialogueToken[] = [];
  let state: LexerState = 'INITIAL';
  let parenDepth = 0;
  let i = 0;
  const n = str.length;

  const tryKaraoke = (): boolean => {
    if (!karaokeTemplater) return false;
    const ch = str[i];
    if (ch === '!') {
      const end = str.indexOf('!', i + 1);
      if (end > i) {
        pushOrMerge(tokens, DialogueTokenType.KARAOKE_TEMPLATE, end - i + 1);
        i = end + 1;
        return true;
      }
    } else if (ch === '$') {
      let j = i + 1;
      while (j < n && /[A-Za-z_]/.test(str[j])) j++;
      if (j > i + 1) {
        pushOrMerge(tokens, DialogueTokenType.KARAOKE_VARIABLE, j - i);
        i = j;
        return true;
      }
    }
    return false;
  };

  while (i < n) {
    const ch = str[i];

    if (state === 'INITIAL') {
      if (ch === '\\' && i + 1 < n && (str[i + 1] === 'n' || str[i + 1] === 'N' || str[i + 1] === 'h')) {
        pushOrMerge(tokens, DialogueTokenType.LINE_BREAK, 2);
        i += 2;
      } else if (ch === '{') {
        parenDepth = 0;
        state = 'OVR';
        pushOrMerge(tokens, DialogueTokenType.OVR_BEGIN, 1);
        i++;
      } else if (tryKaraoke()) {
        continue;
      } else {
        pushOrMerge(tokens, DialogueTokenType.TEXT, 1);
        i++;
      }
    } else if (state === 'OVR') {
      if (ch === '{') {
        pushOrMerge(tokens, DialogueTokenType.ERROR, 1);
        i++;
      } else if (ch === '}') {
        state = 'INITIAL';
        pushOrMerge(tokens, DialogueTokenType.OVR_END, 1);
        i++;
      } else if (ch === '\\') {
        state = 'TAGSTART';
        pushOrMerge(tokens, DialogueTokenType.TAG_START, 1);
        i++;
      } else if (/\s/.test(ch)) {
        let j = i + 1;
        while (j < n && /\s/.test(str[j])) j++;
        pushOrMerge(tokens, DialogueTokenType.WHITESPACE, j - i);
        i = j;
      } else if (tryKaraoke()) {
        continue;
      } else {
        pushOrMerge(tokens, DialogueTokenType.COMMENT, 1);
        i++;
      }
    } else if (state === 'ARG') {
      if (ch === '{') {
        pushOrMerge(tokens, DialogueTokenType.ERROR, 1);
        i++;
      } else if (ch === '}') {
        state = 'INITIAL';
        pushOrMerge(tokens, DialogueTokenType.OVR_END, 1);
        i++;
      } else if (ch === '(') {
        parenDepth++;
        pushOrMerge(tokens, DialogueTokenType.OPEN_PAREN, 1);
        i++;
      } else if (ch === ')') {
        parenDepth--;
        if (parenDepth <= 0) {
          parenDepth = 0;
          state = 'OVR';
        }
        pushOrMerge(tokens, DialogueTokenType.CLOSE_PAREN, 1);
        i++;
      } else if (ch === '\\') {
        state = 'TAGSTART';
        pushOrMerge(tokens, DialogueTokenType.TAG_START, 1);
        i++;
      } else if (ch === ',') {
        pushOrMerge(tokens, DialogueTokenType.ARG_SEP, 1);
        i++;
      } else if (/\s/.test(ch)) {
        let j = i + 1;
        while (j < n && /\s/.test(str[j])) j++;
        pushOrMerge(tokens, DialogueTokenType.WHITESPACE, j - i);
        i = j;
      } else if (tryKaraoke()) {
        continue;
      } else {
        pushOrMerge(tokens, DialogueTokenType.ARG, 1);
        i++;
      }
    } else if (state === 'TAGSTART') {
      if (/\s/.test(ch)) {
        let j = i + 1;
        while (j < n && /\s/.test(str[j])) j++;
        pushOrMerge(tokens, DialogueTokenType.WHITESPACE, j - i);
        i = j;
      } else if (ch === 'f' && str[i + 1] === 'n') {
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.TAG_NAME, 2);
        i += 2;
      } else if (ch === 'r' && (i + 1 >= n || !/[a-zA-Z]/.test(str[i + 1]))) {
        // \r resets style unless followed by letters
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.TAG_NAME, 1);
        i += 1;
      } else if (ch === 'r') {
        // Handle \r followed by style name letters in ASS (libaegisub matches r|fn directly)
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.TAG_NAME, 1);
        i += 1;
      } else if (ch === '\\') {
        pushOrMerge(tokens, DialogueTokenType.TAG_START, 1);
        i++;
      } else if (ch === '}') {
        state = 'INITIAL';
        pushOrMerge(tokens, DialogueTokenType.OVR_END, 1);
        i++;
      } else if (/[a-z0-9]/i.test(ch)) {
        state = 'TAGNAME';
        pushOrMerge(tokens, DialogueTokenType.TAG_NAME, 1);
        i++;
      } else if (tryKaraoke()) {
        continue;
      } else {
        state = 'OVR';
        pushOrMerge(tokens, DialogueTokenType.COMMENT, 1);
        i++;
      }
    } else {
      // TAGNAME
      if (/[a-z]/i.test(ch)) {
        let j = i + 1;
        while (j < n && /[a-z]/i.test(str[j])) j++;
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.TAG_NAME, j - i);
        i = j;
      } else if (ch === '(') {
        parenDepth++;
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.OPEN_PAREN, 1);
        i++;
      } else if (ch === ')') {
        parenDepth--;
        if (parenDepth <= 0) {
          parenDepth = 0;
          state = 'OVR';
        } else {
          state = 'ARG';
        }
        pushOrMerge(tokens, DialogueTokenType.CLOSE_PAREN, 1);
        i++;
      } else if (ch === '}') {
        state = 'INITIAL';
        pushOrMerge(tokens, DialogueTokenType.OVR_END, 1);
        i++;
      } else if (ch === '\\') {
        state = 'TAGSTART';
        pushOrMerge(tokens, DialogueTokenType.TAG_START, 1);
        i++;
      } else if (tryKaraoke()) {
        continue;
      } else {
        state = 'ARG';
        pushOrMerge(tokens, DialogueTokenType.ARG, 1);
        i++;
      }
    }
  }

  return tokens;
}

/**
 * Port of `MarkDrawings` from `dialogue_parser.cpp`.
 * Marks vector drawing text payloads after `\p1+` (including VSFilter's leading-zero rule)
 * and merges trailing unclosed override tokens into TEXT or DRAWING.
 */
export function markDrawings(str: string, tokens: DialogueToken[]): DialogueToken[] {
  if (tokens.length === 0) return tokens;
  const out = tokens.map((t) => ({ ...t }));

  let lastOvrEnd = 0;
  for (let i = out.length; i > 0; i--) {
    if (out[i - 1].type === DialogueTokenType.OVR_END) {
      lastOvrEnd = i;
      break;
    }
  }

  let pos = 0;
  let inDrawing = false;

  for (let i = 0; i < lastOvrEnd; i++) {
    const len = out[i].length;
    if (out[i].type === DialogueTokenType.TEXT && inDrawing) {
      out[i].type = DialogueTokenType.DRAWING;
    } else if (
      out[i].type === DialogueTokenType.TAG_NAME &&
      len === 1 &&
      i + 1 < out.length &&
      str[pos] === 'p'
    ) {
      inDrawing = false;
      if (i + 1 < lastOvrEnd && out[i + 1].type === DialogueTokenType.ARG) {
        const argEnd = pos + len + out[i + 1].length;
        for (let j = pos + len; j < argEnd; j++) {
          const c = str[j];
          if (c >= '1' && c <= '9') {
            inDrawing = true;
          } else if (c !== '0') {
            break;
          }
        }
      }
    }
    pos += len;
  }

  for (let i = lastOvrEnd; i < out.length; i++) {
    const t = out[i].type;
    if (
      t === DialogueTokenType.KARAOKE_TEMPLATE ||
      t === DialogueTokenType.KARAOKE_VARIABLE ||
      t === DialogueTokenType.LINE_BREAK
    ) {
      continue;
    }
    out[i].type = inDrawing ? DialogueTokenType.DRAWING : DialogueTokenType.TEXT;
    if (i > 0 && out[i - 1].type === out[i].type) {
      out[i - 1].length += out[i].length;
      out.splice(i, 1);
      i--;
    }
  }

  return out;
}

/**
 * Port of `SyntaxHighlight` from `dialogue_parser.cpp`.
 */
export function syntaxHighlightDialogue(
  text: string,
  rawTokens: DialogueToken[],
  spellCheckWord?: (word: string) => boolean
): Array<{ style: DialogueSyntaxStyle; start: number; length: number }> {
  const ranges: Array<{ style: DialogueSyntaxStyle; start: number; length: number }> = [];
  const pushStyle = (start: number, length: number, style: DialogueSyntaxStyle) => {
    const last = ranges[ranges.length - 1];
    if (last && last.style === style) {
      last.length += length;
    } else {
      ranges.push({ style, start, length });
    }
  };

  let pos = 0;
  for (const tok of rawTokens) {
    switch (tok.type) {
      case DialogueTokenType.KARAOKE_TEMPLATE:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.KARAOKE_TEMPLATE);
        break;
      case DialogueTokenType.KARAOKE_VARIABLE:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.KARAOKE_VARIABLE);
        break;
      case DialogueTokenType.LINE_BREAK:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.LINE_BREAK);
        break;
      case DialogueTokenType.ERROR:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.ERROR);
        break;
      case DialogueTokenType.ARG:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.PARAMETER);
        break;
      case DialogueTokenType.COMMENT:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.COMMENT);
        break;
      case DialogueTokenType.DRAWING:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.DRAWING);
        break;
      case DialogueTokenType.TEXT:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.NORMAL);
        break;
      case DialogueTokenType.TAG_NAME:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.TAG);
        break;
      case DialogueTokenType.OPEN_PAREN:
      case DialogueTokenType.CLOSE_PAREN:
      case DialogueTokenType.ARG_SEP:
      case DialogueTokenType.TAG_START:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.PUNCTUATION);
        break;
      case DialogueTokenType.OVR_BEGIN:
      case DialogueTokenType.OVR_END:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.OVERRIDE);
        break;
      case DialogueTokenType.WHITESPACE: {
        const last = ranges[ranges.length - 1];
        pushStyle(
          pos,
          tok.length,
          last && last.style === DialogueSyntaxStyle.PARAMETER
            ? DialogueSyntaxStyle.PARAMETER
            : DialogueSyntaxStyle.NORMAL
        );
        break;
      }
      case DialogueTokenType.WORD: {
        const word = text.slice(pos, pos + tok.length);
        const bad = spellCheckWord ? !spellCheckWord(word) : false;
        pushStyle(pos, tok.length, bad ? DialogueSyntaxStyle.SPELLING : DialogueSyntaxStyle.NORMAL);
        break;
      }
      default:
        pushStyle(pos, tok.length, DialogueSyntaxStyle.NORMAL);
    }
    pos += tok.length;
  }

  return ranges;
}

// ---------------------------------------------------------------------------
// #2 Calltip Provider (calltip_provider.cpp)
// ---------------------------------------------------------------------------

interface TagPrototype {
  name: string;
  args: string;
}

const ALL_PROTOS: TagPrototype[][] = [
  // length 1
  [
    { name: 'K', args: '\\KDuration' },
    { name: 'a', args: '\\aAlignment' },
    { name: 'b', args: '\\bWeight' },
    { name: 'c', args: '\\cColour' },
    { name: 'i', args: '\\i1/0' },
    { name: 'k', args: '\\kDuration' },
    { name: 'p', args: '\\pExponent' },
    { name: 'q', args: '\\qWrap Style' },
    { name: 'r', args: '\\rStyle' },
    { name: 's', args: '\\s1/0' },
    { name: 't', args: '\\t(Acceleration,Tags)' },
    { name: 't', args: '\\t(Start Time,End Time,Tags)' },
    { name: 't', args: '\\t(Start Time,End Time,Acceleration,Tags)' },
    { name: 'u', args: '\\u1/0' },
  ],
  // length 2
  [
    { name: '1a', args: '\\1aAlpha' },
    { name: '1c', args: '\\1cColour' },
    { name: '2a', args: '\\2aAlpha' },
    { name: '2c', args: '\\2cColour' },
    { name: '3a', args: '\\3aAlpha' },
    { name: '3c', args: '\\3cColour' },
    { name: '4a', args: '\\4aAlpha' },
    { name: '4c', args: '\\4cColour' },
    { name: 'an', args: '\\anAlignment' },
    { name: 'be', args: '\\beStrength' },
    { name: 'fe', args: '\\feEncoding' },
    { name: 'fn', args: '\\fnFont Name' },
    { name: 'fr', args: '\\frAngle' },
    { name: 'fs', args: '\\fsFont Size' },
    { name: 'kf', args: '\\kfDuration' },
    { name: 'ko', args: '\\koDuration' },
  ],
  // length 3
  [
    { name: 'fax', args: '\\faxFactor' },
    { name: 'fay', args: '\\fayFactor' },
    { name: 'frx', args: '\\frxAngle' },
    { name: 'fry', args: '\\fryAngle' },
    { name: 'frz', args: '\\frzAngle' },
    { name: 'fsp', args: '\\fspSpacing' },
    { name: 'org', args: '\\org(X,Y)' },
    { name: 'pbo', args: '\\pboOffset' },
    { name: 'pos', args: '\\pos(X,Y)' },
  ],
  // length 4
  [
    { name: 'blur', args: '\\blurStrength' },
    { name: 'bord', args: '\\bordWidth' },
    { name: 'clip', args: '\\clip(Command)' },
    { name: 'clip', args: '\\clip(Scale,Command)' },
    { name: 'clip', args: '\\clip(X1,Y1,X2,Y2)' },
    { name: 'fad', args: '\\fad(Start Time,End Time)' },
    {
      name: 'fade',
      args: '\\fade(Start Alpha,Middle Alpha,End Alpha,Start In,End In,Start Out,End Out)',
    },
    { name: 'fscx', args: '\\fscxScale' },
    { name: 'fscy', args: '\\fscyScale' },
    { name: 'move', args: '\\move(X1,Y1,X2,Y2)' },
    { name: 'move', args: '\\move(X1,Y1,X2,Y2,Start Time,End Time)' },
    { name: 'shad', args: '\\shadDepth' },
  ],
  // length 5
  [
    { name: 'alpha', args: '\\alphaAlpha' },
    { name: 'iclip', args: '\\iclip(Command)' },
    { name: 'iclip', args: '\\iclip(Scale,Command)' },
    { name: 'iclip', args: '\\iclip(X1,Y1,X2,Y2)' },
    { name: 'xbord', args: '\\xbordWidth' },
    { name: 'xshad', args: '\\xshadDepth' },
    { name: 'ybord', args: '\\ybordWidth' },
    { name: 'yshad', args: '\\yshadDepth' },
  ],
];

// Include \fad (length 3) in lookup directly via name match
const FLAT_PROTOS: TagPrototype[] = ALL_PROTOS.flat();

export interface AssCalltip {
  text: string;
  highlightStart: number;
  highlightEnd: number;
  tagPosition: number;
}

/**
 * Port of `agi::GetCalltip` from `calltip_provider.cpp`.
 */
export function getAssCalltip(text: string, pos: number, tokens?: DialogueToken[]): AssCalltip | null {
  const toks = tokens ?? tokenizeDialogueBody(text);
  let remaining = Math.max(0, Math.min(pos, text.length));
  let idx = 0;
  let tagNameIdx = -1;
  let commas = 0;

  for (; idx < toks.length && remaining > 0; idx++) {
    const t = toks[idx].type;
    if (t === DialogueTokenType.COMMENT || t === DialogueTokenType.OVR_END) {
      tagNameIdx = -1;
    } else if (t === DialogueTokenType.TAG_NAME) {
      tagNameIdx = idx;
      commas = 0;
    } else if (t === DialogueTokenType.ARG_SEP) {
      commas++;
    }
    remaining -= Math.min(remaining, toks[idx].length);
  }

  if (tagNameIdx < 0) return null;

  let tagStart = 0;
  for (let i = 0; i < tagNameIdx; i++) tagStart += toks[i].length;
  const tagLen = toks[tagNameIdx].length;
  if (tagLen === 0 || tagLen > 5) return null;

  const tagName = text.slice(tagStart, tagStart + tagLen);
  const matches = FLAT_PROTOS.filter((p) => p.name === tagName);
  if (matches.length === 0) return null;

  let selected = matches[0];
  if (matches.length > 1) {
    let args = commas + 1;
    for (let i = idx; i < toks.length; i++) {
      const t = toks[i].type;
      if (t === DialogueTokenType.ARG_SEP) args++;
      else if (t !== DialogueTokenType.ARG && t !== DialogueTokenType.WHITESPACE) break;
    }
    const argCount = (p: TagPrototype) => (p.args.match(/,/g)?.length ?? 0) + 1;
    for (let i = 0; i < matches.length; i++) {
      selected = matches[i];
      if (args <= argCount(matches[i])) break;
    }
  }

  let highlightStart = tagLen + 1;
  let highlightEnd = selected.args.length;

  if (selected.args[highlightStart] === '(') {
    let start = tagLen + 2;
    for (let c = commas; c > 0; c--) {
      const nextComma = selected.args.indexOf(',', start);
      if (nextComma < 0) return null;
      start = nextComma + 1;
    }
    highlightStart = start;
    const endComma = selected.args.indexOf(',', start);
    highlightEnd = endComma >= 0 ? endComma : selected.args.length - 1;
  }

  return {
    text: selected.args,
    highlightStart,
    highlightEnd,
    tagPosition: tagStart,
  };
}

// ---------------------------------------------------------------------------
// #3 Grapheme-Aware Character Counter (character_count.cpp)
// ---------------------------------------------------------------------------

export const CharCountFlag = {
  NONE: 0,
  IGNORE_WHITESPACE: 1,
  IGNORE_PUNCTUATION: 2,
  IGNORE_BLOCKS: 4,
} as const;

const graphemeSegmenter: { segment: (s: string) => Iterable<{ segment: string }> } | null =
  typeof Intl !== 'undefined' && typeof (Intl as any).Segmenter === 'function'
    ? new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' })
    : null;

function splitGraphemes(str: string): string[] {
  if (!str) return [];
  if (graphemeSegmenter) {
    const out: string[] = [];
    for (const part of graphemeSegmenter.segment(str)) {
      out.push(part.segment);
    }
    return out;
  }
  return Array.from(str);
}

const UNICODE_PUNCT_RE = /^\p{P}$/u;
const UNICODE_SPACE_RE = /^\p{Z}$/u;

function countGraphemesInSlice(slice: string, ignoreFlags: number): number {
  const graphemes = splitGraphemes(slice);
  if (!ignoreFlags) return graphemes.length;

  const ignoreSpace = (ignoreFlags & CharCountFlag.IGNORE_WHITESPACE) !== 0;
  const ignorePunct = (ignoreFlags & CharCountFlag.IGNORE_PUNCTUATION) !== 0;
  let count = 0;

  for (let i = 0; i < graphemes.length; i++) {
    const g = graphemes[i];
    if (ignorePunct && UNICODE_PUNCT_RE.test(g)) continue;
    if (ignoreSpace && (UNICODE_SPACE_RE.test(g) || /\s/.test(g))) continue;

    if (ignoreSpace && i > 0 && (g === 'n' || g === 'N' || g === 'h') && graphemes[i - 1] === '\\') {
      if (!ignorePunct) count--;
      continue;
    }
    count++;
  }
  return Math.max(0, count);
}

/**
 * Port of `agi::CharacterCount` from `character_count.cpp`.
 */
export function characterCount(str: string, ignoreFlags = 0): number {
  if ((ignoreFlags & CharCountFlag.IGNORE_BLOCKS) === 0) {
    return countGraphemesInSlice(str, ignoreFlags);
  }
  let total = 0;
  let pos = 0;
  while (pos < str.length) {
    const open = str.indexOf('{', pos);
    if (open < 0) {
      total += countGraphemesInSlice(str.slice(pos), ignoreFlags);
      break;
    }
    total += countGraphemesInSlice(str.slice(pos, open), ignoreFlags);
    const close = str.indexOf('}', open);
    if (close < 0) {
      total += countGraphemesInSlice(str.slice(open), ignoreFlags);
      break;
    }
    pos = close + 1;
  }
  return total;
}

/**
 * Port of `agi::MaxLineLength` from `character_count.cpp`.
 * Skips `{...}` override tags and `\p1+` vector drawing payloads.
 */
export function maxLineLength(text: string, ignoreFlags = 0): number {
  const ignoreSpace = (ignoreFlags & CharCountFlag.IGNORE_WHITESPACE) !== 0;
  const tokens = markDrawings(text, tokenizeDialogueBody(text));
  let pos = 0;
  let maxLen = 0;
  let curLen = 0;

  for (const tok of tokens) {
    if (tok.type === DialogueTokenType.LINE_BREAK) {
      if (text[pos + 1] === 'h') {
        if (!ignoreSpace) curLen += 1;
      } else {
        maxLen = Math.max(maxLen, curLen);
        curLen = 0;
      }
    } else if (tok.type === DialogueTokenType.TEXT) {
      curLen += countGraphemesInSlice(text.slice(pos, pos + tok.length), ignoreFlags);
    }
    pos += tok.length;
  }

  return Math.max(maxLen, curLen);
}

/**
 * Port of `agi::IndexOfCharacter` from `character_count.cpp`.
 */
export function indexOfCharacter(str: string, n: number): number {
  if (!str || n <= 0) return 0;
  const graphemes = splitGraphemes(str);
  let idx = 0;
  for (let i = 0; i < Math.min(n, graphemes.length); i++) {
    idx += graphemes[i].length;
  }
  return idx;
}

// ---------------------------------------------------------------------------
// #4 DP Optimal Balanced Line Wrap (line_wrap.h)
// ---------------------------------------------------------------------------

export enum WrapMode {
  BalancedFirstLonger = 0,
  Greedy = 1,
  None = 2,
  BalancedLastLonger = 3,
  Balanced = 4,
}

function getLineWidths(starts: number[], widths: number[]): number[] {
  const out: number[] = [];
  let lineStart = 0;
  for (const sp of starts) {
    let sum = 0;
    for (let i = lineStart; i < sp; i++) sum += widths[i];
    out.push(sum);
    lineStart = sp;
  }
  let tailSum = 0;
  for (let i = lineStart; i < widths.length; i++) tailSum += widths[i];
  out.push(tailSum);
  return out;
}

/**
 * Exact DP port of `agi::get_wrap_points` from `line_wrap.h`.
 * Returns word indices where line breaks should be inserted BEFORE.
 */
export function getWrapPoints(
  widths: number[],
  maxWidth: number,
  wrapMode: WrapMode = WrapMode.Balanced
): number[] {
  const ret: number[] = [];
  if (wrapMode === WrapMode.None || widths.length < 2) return ret;

  const totalWidth = widths.reduce((a, b) => a + b, 0);
  if (totalWidth <= maxWidth) return ret;

  if (wrapMode === WrapMode.Greedy) {
    let cur = 0;
    for (let i = 0; i < widths.length; i++) {
      if (cur > 0 && cur + widths[i] > maxWidth) {
        ret.push(i);
        cur = 0;
      }
      cur += widths[i];
    }
    return ret;
  }

  const numWords = widths.length;
  const optimalCosts = new Array<number>(numWords).fill(Number.POSITIVE_INFINITY);
  const lineStarts = new Array<number>(numWords).fill(0);

  for (let endWord = 0; endWord < numWords; endWord++) {
    let curWidth = 0;
    for (let startWord = endWord; startWord >= 0; startWord--) {
      curWidth += widths[startWord];
      if (curWidth > maxWidth && startWord !== endWord) break;

      const diff = curWidth - maxWidth;
      let cost = diff * diff;
      if (startWord > 0) cost += optimalCosts[startWord - 1];

      if (cost < optimalCosts[endWord]) {
        optimalCosts[endWord] = cost;
        lineStarts[endWord] = startWord;
      }
    }
  }

  for (
    let lastWord = numWords;
    lastWord > 0 && lineStarts[lastWord - 1] > 0;
    lastWord = lineStarts[lastWord - 1]
  ) {
    ret.push(lineStarts[lastWord - 1]);
  }
  ret.reverse();

  if (wrapMode !== WrapMode.Balanced && ret.length > 0) {
    const lineWidths = getLineWidths(ret, widths);
    let fromOffset = 0;
    let toOffset = 1;
    if (wrapMode === WrapMode.BalancedLastLonger) {
      fromOffset = 1;
      toOffset = 0;
    }

    for (let i = 0; i < ret.length; i++) {
      while (lineWidths[i + fromOffset] < lineWidths[i + toOffset]) {
        const shiftIdx = ret[i] + (fromOffset === 0 ? 0 : -1);
        if (shiftIdx < 0 || shiftIdx >= widths.length) break;
        const shiftW = widths[shiftIdx];
        if (lineWidths[i + fromOffset] + shiftW > maxWidth) break;
        lineWidths[i + fromOffset] += shiftW;
        lineWidths[i + toOffset] -= shiftW;
        ret[i] += toOffset - fromOffset;
      }
    }
  }

  return ret;
}

/**
 * Convenience helper that preserves leading ASS `{...}` override blocks
 * and wraps the remaining plain words using `getWrapPoints`.
 */
export function wrapSubtitleTextDP(
  text: string,
  maxChars: number,
  mode: WrapMode = WrapMode.Balanced
): string {
  const cleanMax = Math.max(8, Math.round(maxChars));
  const prefixMatch = text.match(/^(\{[^}]*\})+/);
  const prefix = prefixMatch ? prefixMatch[0] : '';
  const body = text.slice(prefix.length).replace(/\\N/g, ' ').replace(/\s+/g, ' ').trim();
  if (!body) return text;

  const words = body.split(' ');
  if (words.length < 2) return text;

  // Include 1 char space weight between words (except last word)
  const widths = words.map((w, i) => characterCount(w, CharCountFlag.IGNORE_BLOCKS) + (i < words.length - 1 ? 1 : 0));
  const breaks = getWrapPoints(widths, cleanMax, mode);
  if (breaks.length === 0) return prefix + body;

  const breakSet = new Set(breaks);
  const lines: string[] = [];
  let current: string[] = [];
  for (let i = 0; i < words.length; i++) {
    if (breakSet.has(i) && current.length > 0) {
      lines.push(current.join(' '));
      current = [];
    }
    current.push(words[i]);
  }
  if (current.length > 0) lines.push(current.join(' '));

  return prefix + lines.join('\\N');
}

// ---------------------------------------------------------------------------
// #9 ASS UUEncode / UUDecode (ass/uuencode.cpp)
// ---------------------------------------------------------------------------

export function assUuEncode(data: Uint8Array, insertLinebreaks = true): string {
  const size = data.length;
  let out = '';
  let written = 0;

  for (let pos = 0; pos < size; pos += 3) {
    const s0 = data[pos] ?? 0;
    const s1 = data[pos + 1] ?? 0;
    const s2 = data[pos + 2] ?? 0;

    const dst = [
      s0 >> 2,
      ((s0 & 0x3) << 4) | ((s1 & 0xf0) >> 4),
      ((s1 & 0xf) << 2) | ((s2 & 0xc0) >> 6),
      s2 & 0x3f,
    ];

    const limit = Math.min(size - pos + 1, 4);
    for (let i = 0; i < limit; i++) {
      out += String.fromCharCode(dst[i] + 33);
      if (insertLinebreaks && ++written === 80 && pos + 3 < size) {
        written = 0;
        out += '\r\n';
      }
    }
  }

  return out;
}

export function assUuDecode(encoded: string): Uint8Array {
  const bytesOut: number[] = [];
  const len = encoded.length;

  for (let pos = 0; pos + 1 < len; ) {
    let bytes = 0;
    const src = [0, 0, 0, 0];
    for (let i = 0; i < 4 && pos < len; pos++) {
      const code = encoded.charCodeAt(pos);
      if (code !== 0 && code !== 10 && code !== 13) {
        src[i++] = (code - 33) & 0x3f;
        bytes++;
      }
    }

    if (bytes > 1) bytesOut.push(((src[0] << 2) | (src[1] >> 4)) & 0xff);
    if (bytes > 2) bytesOut.push((((src[1] & 0xf) << 4) | (src[2] >> 2)) & 0xff);
    if (bytes > 3) bytesOut.push((((src[2] & 0x3) << 6) | src[3]) & 0xff);
  }

  return new Uint8Array(bytesOut);
}

// ---------------------------------------------------------------------------
// #10 Tagless Find Helper (util.cpp)
// ---------------------------------------------------------------------------

/**
 * Exact TypeScript port of `agi::util::tagless_find_helper` from `libaegisub/util.cpp`.
 * Strips `{...}` override blocks and maps match indices from stripped text back to
 * the exact raw string offsets (extending matches to preserve inner override blocks).
 */
export class TaglessFindHelper {
  private blocks: Array<[number, number]> = [];
  private start = 0;

  stripTags(str: string, startOffset = 0): string {
    this.blocks = [];
    let ovrStart = -1;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === '{' && ovrStart === -1) {
        ovrStart = i;
      } else if (c === '}' && ovrStart !== -1) {
        this.blocks.push([ovrStart, i + 1]);
        ovrStart = -1;
      }
    }

    let out = '';
    let last = startOffset;
    for (const [bStart, bEnd] of this.blocks) {
      if (bEnd <= startOffset) continue;
      if (bStart > last) {
        out += str.slice(last, bStart);
      }
      last = bEnd;
    }
    if (last < str.length) {
      out += str.slice(last);
    }

    this.start = startOffset;
    return out;
  }

  mapRange(strippedStart: number, strippedEnd: number): [number, number] {
    let s = strippedStart + this.start;
    let e = strippedEnd + this.start;

    for (const [bStart, bEnd] of this.blocks) {
      if (bEnd <= this.start) continue;
      if (bStart <= s) {
        const len = bEnd - Math.max(bStart, this.start);
        s += len;
        e += len;
        continue;
      }
      if (bStart >= e) break;
      e += bEnd - bStart;
    }

    return [s, e];
  }
}

export interface TaglessMatch {
  rawStart: number;
  rawEnd: number;
  rawText: string;
}

/**
 * Finds all matches of `query` ignoring `{...}` override blocks inside each line.
 * Returns raw start/end character offsets in the original string.
 */
export function findAllTagless(
  text: string,
  query: string,
  options?: { caseSensitive?: boolean; regex?: boolean }
): TaglessMatch[] {
  if (!query) return [];
  const helper = new TaglessFindHelper();
  const stripped = helper.stripTags(text, 0);
  const flags = options?.caseSensitive ? 'g' : 'gi';
  const pattern = options?.regex
    ? query
    : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch {
    return [];
  }

  const matches: TaglessMatch[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const [rawStart, rawEnd] = helper.mapRange(m.index, m.index + m[0].length);
    matches.push({ rawStart, rawEnd, rawText: text.slice(rawStart, rawEnd) });
  }
  return matches;
}

/**
 * Replaces all tagless matches in `text` (line-by-line so tags never span newlines).
 * When `preserveInnerTags` is true, any `{...}` override blocks found inside a matched
 * range are kept at the start of the replacement.
 */
export function replaceAllTagless(
  text: string,
  query: string,
  replacement: string,
  options?: { caseSensitive?: boolean; regex?: boolean; preserveInnerTags?: boolean }
): { text: string; count: number } {
  if (!query) return { text, count: 0 };
  const preserve = options?.preserveInnerTags ?? true;
  const lines = text.split('\n');
  let totalCount = 0;

  const updated = lines.map((line) => {
    // Only strip tags inside Dialogue/Comment text body if it's a full ASS event line
    let prefix = '';
    let body = line;
    const trimmed = line.trimStart();
    if (trimmed.startsWith('Dialogue:') || trimmed.startsWith('Comment:')) {
      const colon = line.indexOf(':');
      let commas = 0;
      for (let i = colon + 1; i < line.length; i++) {
        if (line[i] === ',') {
          commas++;
          if (commas === 9) {
            prefix = line.slice(0, i + 1);
            body = line.slice(i + 1);
            break;
          }
        }
      }
    }

    const matches = findAllTagless(body, query, options);
    if (matches.length === 0) return line;
    totalCount += matches.length;

    let result = '';
    let cursor = 0;
    for (const m of matches) {
      result += body.slice(cursor, m.rawStart);
      if (preserve) {
        const innerTags = m.rawText.match(/\{[^}]*\}/g)?.join('') ?? '';
        result += innerTags + replacement;
      } else {
        result += replacement;
      }
      cursor = m.rawEnd;
    }
    result += body.slice(cursor);
    return prefix + result;
  });

  return { text: updated.join('\n'), count: totalCount };
}
