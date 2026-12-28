/**
 * TypeScript port of Aegisub Automation 4 core libraries:
 * - utils.lua / utils-auto4.lua (color, alpha, HSV/HSL, interpolation, string helpers)
 * - karaskel-auto4.lua (header/furigana style metadata, inline-fx, multi-highlight `#`, furigana `|` parser)
 */

// ---------------------------------------------------------------------------
// utils.lua — Math & interpolation helpers
// ---------------------------------------------------------------------------

export function clamp(val: number, min: number, max: number): number {
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

export function interpolate(t: number, a: number, b: number): number {
  return (1 - t) * a + t * b;
}

// ---------------------------------------------------------------------------
// utils.lua — ASS color & alpha helpers
// ---------------------------------------------------------------------------

function toHexByte(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).toUpperCase().padStart(2, '0');
}

/**
 * Formats RGB (0..255) into an ASS BGR color string: `&HBBGGRR&`.
 */
export function assColor(r: number, g: number, b: number): string {
  return `&H${toHexByte(b)}${toHexByte(g)}${toHexByte(r)}&`;
}

/**
 * Formats alpha (0 = opaque, 255 = transparent) into an ASS alpha string: `&HAA&`.
 */
export function assAlpha(a: number): string {
  return `&H${toHexByte(a)}&`;
}

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Extracts `{ r, g, b, a }` from ASS (`&HBBGGRR&`, `&HAABBGGRR&`, `&HAA&`) or CSS (`#RRGGBB`).
 */
export function extractColor(colorStr: string): RgbaColor | null {
  const s = colorStr.trim();

  // &HAABBGGRR& (8 hex digits — style color format)
  let m = s.match(/^&H([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})&?$/);
  if (m) {
    return {
      a: parseInt(m[1], 16),
      b: parseInt(m[2], 16),
      g: parseInt(m[3], 16),
      r: parseInt(m[4], 16),
    };
  }

  // &HBBGGRR& (6 hex digits — inline override color format)
  m = s.match(/^&H([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})&?$/);
  if (m) {
    return {
      a: 0,
      b: parseInt(m[1], 16),
      g: parseInt(m[2], 16),
      r: parseInt(m[3], 16),
    };
  }

  // &HAA& (2 hex digits — inline alpha format)
  m = s.match(/^&H([0-9a-fA-F]{2})&?$/);
  if (m) {
    return {
      r: 0,
      g: 0,
      b: 0,
      a: parseInt(m[1], 16),
    };
  }

  // #RRGGBB
  m = s.match(/^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/);
  if (m) {
    return {
      r: parseInt(m[1], 16),
      g: parseInt(m[2], 16),
      b: parseInt(m[3], 16),
      a: 0,
    };
  }

  return null;
}

export function interpolateColor(t: number, color1: string, color2: string): string {
  const c1 = extractColor(color1) ?? { r: 255, g: 255, b: 255, a: 0 };
  const c2 = extractColor(color2) ?? { r: 255, g: 255, b: 255, a: 0 };
  return assColor(
    interpolate(t, c1.r, c2.r),
    interpolate(t, c1.g, c2.g),
    interpolate(t, c1.b, c2.b)
  );
}

export function interpolateAlpha(t: number, alpha1: string, alpha2: string): string {
  const a1 = extractColor(alpha1)?.a ?? 0;
  const a2 = extractColor(alpha2)?.a ?? 0;
  return assAlpha(interpolate(t, a1, a2));
}

/**
 * Converts HSV (`h` in 0..360, `s` in 0..1, `v` in 0..1) to RGB (0..255).
 */
export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const val = clamp(v, 0, 1);

  if (sat === 0) {
    const grey = Math.round(val * 255);
    return { r: grey, g: grey, b: grey };
  }

  const sector = hue / 60;
  const i = Math.floor(sector);
  const f = sector - i;
  const p = val * (1 - sat);
  const q = val * (1 - sat * f);
  const t = val * (1 - sat * (1 - f));

  let r = 0;
  let g = 0;
  let b = 0;
  switch (i % 6) {
    case 0: r = val; g = t; b = p; break;
    case 1: r = q; g = val; b = p; break;
    case 2: r = p; g = val; b = t; break;
    case 3: r = p; g = q; b = val; break;
    case 4: r = t; g = p; b = val; break;
    case 5: r = val; g = p; b = q; break;
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Converts HSL (`h` in 0..360, `s` in 0..1, `l` in 0..1) to RGB (0..255).
 */
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const light = clamp(l, 0, 1);

  if (sat === 0) {
    const grey = Math.round(light * 255);
    return { r: grey, g: grey, b: grey };
  }

  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;
  const hk = hue / 360;

  const channel = (tcRaw: number): number => {
    let tc = tcRaw;
    if (tc < 0) tc += 1;
    if (tc > 1) tc -= 1;
    if (tc < 1 / 6) return p + (q - p) * 6 * tc;
    if (tc < 1 / 2) return q;
    if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
    return p;
  };

  return {
    r: Math.round(channel(hk + 1 / 3) * 255),
    g: Math.round(channel(hk) * 255),
    b: Math.round(channel(hk - 1 / 3) * 255),
  };
}

// ---------------------------------------------------------------------------
// utils.lua — String helpers
// ---------------------------------------------------------------------------

export function trim(str: string): string {
  return str.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
}

export function headtail(str: string): [string, string] {
  const idx = str.search(/[ \t]+/);
  if (idx === -1) return [str, ''];
  const head = str.slice(0, idx);
  const tail = str.slice(idx).replace(/^[ \t]+/, '');
  return [head, tail];
}

export function words(str: string): string[] {
  const cleaned = trim(str);
  if (!cleaned) return [];
  return cleaned.split(/[ \t\r\n]+/);
}

// ---------------------------------------------------------------------------
// karaskel-auto4.lua — Metadata & Furigana style collection
// ---------------------------------------------------------------------------

export interface KaraskelStyleDef {
  name: string;
  fontsize: number;
  outline: number;
  shadow: number;
  [key: string]: unknown;
}

export interface KaraskelMeta {
  resX: number;
  resY: number;
  videoXCorrectFactor: number;
  furiganaScale: number;
  styles: Record<string, KaraskelStyleDef>;
  styleList: KaraskelStyleDef[];
}

export function collectKaraskelStyleMeta(
  styles: KaraskelStyleDef[],
  playResX: number,
  playResY: number,
  videoWidth?: number,
  videoHeight?: number,
  generateFurigana = false,
  furiganaScale = 0.5
): KaraskelMeta {
  const resX = playResX > 0 ? playResX : 1920;
  const resY = playResY > 0 ? playResY : 1080;
  const videoXCorrectFactor =
    videoWidth && videoHeight && videoWidth > 0 && videoHeight > 0
      ? (videoHeight / videoWidth) / (resY / resX)
      : 1.0;

  const styleMap: Record<string, KaraskelStyleDef> = {};
  const styleList: KaraskelStyleDef[] = [];
  const toInsert: KaraskelStyleDef[] = [];

  for (const s of styles) {
    styleMap[s.name] = s;
    styleList.push(s);
    if (generateFurigana && !s.name.includes('furigana')) {
      const furiName = `${s.name}-furigana`;
      toInsert.push({
        ...s,
        name: furiName,
        fontsize: s.fontsize * furiganaScale,
        outline: s.outline * furiganaScale,
        shadow: s.shadow * furiganaScale,
      });
    }
  }

  for (const fs of toInsert) {
    if (!styleMap[fs.name]) {
      styleMap[fs.name] = fs;
      styleList.push(fs);
    }
  }

  return {
    resX,
    resY,
    videoXCorrectFactor,
    furiganaScale,
    styles: styleMap,
    styleList,
  };
}

// ---------------------------------------------------------------------------
// karaskel-auto4.lua — Karaoke, inline-fx (`\-name`), multi-hl (`#`), furigana (`|`)
// ---------------------------------------------------------------------------

export interface KaraskelHighlight {
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
}

export interface KaraskelFurigana {
  i: number;
  text: string;
  textStripped: string;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
  kdur: number;
  tag: string;
  inlineFx: string;
  isBreak: boolean;
  spillback: boolean;
  isFuri: true;
  highlights: KaraskelHighlight[];
}

export interface KaraskelSyllable {
  i: number;
  text: string;
  textStripped: string;
  textSpaceStripped: string;
  prespace: string;
  postspace: string;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
  kdur: number;
  tag: string;
  inlineFx: string;
  highlights: KaraskelHighlight[];
  furi: KaraskelFurigana[];
}

export interface KaraskelLineData {
  durationMs: number;
  textStripped: string;
  kara: KaraskelSyllable[];
  furi: KaraskelFurigana[];
}

interface RawKaraChunk {
  tag: string;
  kdur: number;
  text: string;
  textStripped: string;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
}

function stripInlineTags(text: string): string {
  return text.replace(/\{[^}]*\}/g, '');
}

function parseRawKaraokeData(rawText: string): RawKaraChunk[] {
  const chunks: RawKaraChunk[] = [];
  let cursorMs = 0;

  // Match optional leading text before first \k block as syllable 0
  const tagRe = /\{([^}]*)\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  let pendingTag = '';
  let pendingKdur = 0;
  let pendingRawStart = 0;
  let hasStartedK = false;

  const pushChunk = (endPos: number) => {
    const body = rawText.slice(pendingRawStart, endPos);
    const durMs = pendingKdur * 10;
    chunks.push({
      tag: pendingTag,
      kdur: pendingKdur,
      text: body,
      textStripped: stripInlineTags(body),
      startTimeMs: cursorMs,
      endTimeMs: cursorMs + durMs,
      durationMs: durMs,
    });
    cursorMs += durMs;
  };

  while ((match = tagRe.exec(rawText)) !== null) {
    const inner = match[1];
    const kMatch = inner.match(/\\(kf|ko|K|k)(\d+)/);
    if (kMatch) {
      if (hasStartedK) {
        pushChunk(match.index);
      } else {
        const leading = rawText.slice(0, match.index);
        chunks.push({
          tag: '',
          kdur: 0,
          text: leading,
          textStripped: stripInlineTags(leading),
          startTimeMs: 0,
          endTimeMs: 0,
          durationMs: 0,
        });
      }
      hasStartedK = true;
      pendingTag = `\\${kMatch[1]}`;
      pendingKdur = parseInt(kMatch[2], 10) || 0;
      pendingRawStart = match.index;
      // Extract inline-fx tags attached inside this same block
      lastIndex = tagRe.lastIndex;
      void lastIndex;
    }
  }

  if (hasStartedK) {
    pushChunk(rawText.length);
  } else {
    chunks.push({
      tag: '',
      kdur: 0,
      text: rawText,
      textStripped: stripInlineTags(rawText),
      startTimeMs: 0,
      endTimeMs: 0,
      durationMs: 0,
    });
  }

  return chunks;
}

/**
 * Port of `karaskel.preproc_line_text` from `karaskel-auto4.lua`.
 * Extracts syllables, inline-fx (`\-effect`), multi-highlight stretches (`#` / `＃`),
 * and furigana entries (`kanji|furi` / `｜`, with `!` break and `<` spillback flags).
 */
export function parseKaraskelSyllables(
  rawText: string,
  lineStartMs = 0,
  lineEndMs = 0
): KaraskelLineData {
  const rawChunks = parseRawKaraokeData(rawText);
  const kara: KaraskelSyllable[] = [];
  const furiAll: KaraskelFurigana[] = [];

  let lineTextStripped = '';
  let curInlineFx = '';

  const createEmptySyl = (): KaraskelSyllable => ({
    i: kara.length,
    text: '',
    textStripped: '',
    textSpaceStripped: '',
    prespace: '',
    postspace: '',
    startTimeMs: 0,
    endTimeMs: 0,
    durationMs: 0,
    kdur: 0,
    tag: '',
    inlineFx: curInlineFx,
    highlights: [],
    furi: [],
  });

  let worksyl: KaraskelSyllable | null = null;

  for (let i = 0; i < rawChunks.length; i++) {
    const syl = rawChunks[i];

    // Detect inline-fx tag: {\-name}
    const fxMatch = syl.text.match(/\{[^}]*\\-([^}\\]+)/);
    if (fxMatch) {
      curInlineFx = fxMatch[1].trim();
    }

    const spaceMatch = syl.textStripped.match(/^([ \t]*)(.*?)([ \t]*)$/);
    const prespace = spaceMatch ? spaceMatch[1] : '';
    let sylText = spaceMatch ? spaceMatch[2] : syl.textStripped;
    const postspace = spaceMatch ? spaceMatch[3] : '';

    const firstChar = Array.from(sylText)[0] ?? '';
    const isMultiHl = firstChar === '#' || firstChar === '＃';

    if ((!isMultiHl && i > 0) || !worksyl) {
      if (worksyl) {
        kara.push(worksyl);
      }
      worksyl = createEmptySyl();
    }

    const hl: KaraskelHighlight = {
      startTimeMs: syl.startTimeMs,
      endTimeMs: syl.endTimeMs,
      durationMs: syl.durationMs,
    };
    worksyl.highlights.push(hl);

    // Detect furigana (halfwidth `|` or fullwidth `｜`)
    if (sylText.includes('|') || sylText.includes('｜')) {
      const normalized = sylText.replace(/｜/g, '|');
      const pipeIdx = normalized.indexOf('|');
      const mainText = normalized.slice(0, pipeIdx);
      let furiText = normalized.slice(pipeIdx + 1);
      sylText = mainText;

      const furiPrefix = Array.from(furiText)[0] ?? '';
      let isBreak = false;
      let spillback = false;
      if (furiPrefix === '!' || furiPrefix === '！') {
        isBreak = true;
        spillback = false;
        furiText = furiText.slice(furiPrefix.length);
      } else if (furiPrefix === '<' || furiPrefix === '＜') {
        isBreak = true;
        spillback = true;
        furiText = furiText.slice(furiPrefix.length);
      }

      const furiEntry: KaraskelFurigana = {
        i: worksyl.i,
        text: furiText,
        textStripped: furiText,
        startTimeMs: syl.startTimeMs,
        endTimeMs: syl.endTimeMs,
        durationMs: syl.durationMs,
        kdur: syl.durationMs / 10,
        tag: syl.tag,
        inlineFx: curInlineFx,
        isBreak,
        spillback,
        isFuri: true,
        highlights: [hl],
      };

      furiAll.push(furiEntry);
      worksyl.furi.push(furiEntry);
    }

    if (!worksyl.text || !isMultiHl) {
      lineTextStripped += prespace + sylText + postspace;
      worksyl.text = syl.text;
      worksyl.durationMs = syl.durationMs;
      worksyl.kdur = syl.durationMs / 10;
      worksyl.startTimeMs = syl.startTimeMs;
      worksyl.endTimeMs = syl.endTimeMs;
      worksyl.tag = syl.tag;
      worksyl.inlineFx = curInlineFx;
      worksyl.textStripped = prespace + sylText + postspace;
      worksyl.textSpaceStripped = sylText;
      worksyl.prespace = prespace;
      worksyl.postspace = postspace;
    } else {
      worksyl.durationMs += syl.durationMs;
      worksyl.kdur += syl.durationMs / 10;
      worksyl.endTimeMs = syl.endTimeMs;
    }
  }

  if (worksyl) {
    kara.push(worksyl);
  }

  const totalFromKara = kara.length > 0 ? kara[kara.length - 1].endTimeMs : 0;
  const durationMs = lineEndMs > lineStartMs ? lineEndMs - lineStartMs : totalFromKara;

  return {
    durationMs,
    textStripped: lineTextStripped,
    kara,
    furi: furiAll,
  };
}

// ---------------------------------------------------------------------------
// aegisub.text_extents(style, text) & karaskel layout helper (test-furi.lua)
// ---------------------------------------------------------------------------

export interface TextExtents {
  width: number;
  height: number;
  descent: number;
  extlead: number;
}

let cachedMeasureCtx: CanvasRenderingContext2D | null = null;

function isWideGlyph(codePoint: number): boolean {
  return (
    (codePoint >= 0x1100 && codePoint <= 0x115f) ||
    (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe10 && codePoint <= 0xfe6f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0xffe0 && codePoint <= 0xffe6)
  );
}

/**
 * Port of `aegisub.text_extents(style, text)`.
 * Uses Canvas 2D font metrics in the browser and falls back to CJK-aware width
 * estimation in headless Node environments.
 */
export function measureTextExtents(
  style: Pick<KaraskelStyleDef, 'fontsize'> & {
    fontname?: string;
    bold?: boolean;
    italic?: boolean;
    scaleX?: number;
    scaleY?: number;
    spacing?: number;
  },
  text: string
): TextExtents {
  const fontSize = Math.max(1, Number(style.fontsize) || 20);
  const scaleX = (Number(style.scaleX) || 100) / 100;
  const scaleY = (Number(style.scaleY) || 100) / 100;
  const spacing = Number(style.spacing) || 0;
  const chars = Array.from(text);

  if (chars.length === 0) {
    return {
      width: 0,
      height: fontSize * scaleY,
      descent: fontSize * 0.2 * scaleY,
      extlead: fontSize * 0.08 * scaleY,
    };
  }

  if (typeof document !== 'undefined') {
    if (!cachedMeasureCtx) {
      const canvas = document.createElement('canvas');
      cachedMeasureCtx = canvas.getContext('2d');
    }
    if (cachedMeasureCtx) {
      const weight = style.bold ? 'bold' : 'normal';
      const slant = style.italic ? 'italic' : 'normal';
      const family = style.fontname ? `"${style.fontname}", sans-serif` : 'sans-serif';
      cachedMeasureCtx.font = `${slant} ${weight} ${fontSize}px ${family}`;
      const metrics = cachedMeasureCtx.measureText(text);
      const rawWidth = metrics.width + Math.max(0, chars.length - 1) * spacing;
      const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent ?? fontSize * 0.8;
      const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent ?? fontSize * 0.2;
      const rawHeight = Math.max(fontSize, ascent + descent);
      return {
        width: rawWidth * scaleX,
        height: rawHeight * scaleY,
        descent: descent * scaleY,
        extlead: Math.max(0, rawHeight - fontSize) * scaleY,
      };
    }
  }

  // Fallback for Node / headless verification
  let estWidth = 0;
  for (const ch of chars) {
    const cp = ch.codePointAt(0) ?? 0;
    if (ch === ' ') estWidth += fontSize * 0.28;
    else if (isWideGlyph(cp)) estWidth += fontSize * 1.0;
    else estWidth += fontSize * 0.56;
  }
  estWidth += Math.max(0, chars.length - 1) * spacing;
  return {
    width: estWidth * scaleX,
    height: fontSize * 1.15 * scaleY,
    descent: fontSize * 0.22 * scaleY,
    extlead: fontSize * 0.08 * scaleY,
  };
}

export interface KaraskelLayoutItem {
  text: string;
  x: number;
  y: number;
  left: number;
  center: number;
  right: number;
  width: number;
  height: number;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
  kdur: number;
  inlineFx: string;
  isFuri: boolean;
  isBreak?: boolean;
  spillback?: boolean;
}

export interface KaraskelLayoutResult {
  lineWidth: number;
  lineHeight: number;
  lineLeft: number;
  lineTop: number;
  lineMiddle: number;
  syllables: KaraskelLayoutItem[];
  furigana: KaraskelLayoutItem[];
}

/**
 * Simplified `karaskel.preproc_line_pos` + furigana positioning helper
 * (matching the workflow in Aegisub's `test-furi.lua`).
 */
export function layoutKaraskelFurigana(
  rawText: string,
  style: KaraskelStyleDef & {
    fontname?: string;
    bold?: boolean;
    italic?: boolean;
    scaleX?: number;
    scaleY?: number;
    spacing?: number;
    marginV?: number;
    align?: number;
  },
  meta: KaraskelMeta,
  lineStartMs = 0,
  lineEndMs = 0
): KaraskelLayoutResult {
  const parsed = parseKaraskelSyllables(rawText, lineStartMs, lineEndMs);
  const furiStyle = meta.styles[`${style.name}-furigana`] ?? {
    ...style,
    name: `${style.name}-furigana`,
    fontsize: style.fontsize * meta.furiganaScale,
    outline: style.outline * meta.furiganaScale,
    shadow: style.shadow * meta.furiganaScale,
  };

  let cursor = 0;
  const sylBoxes: Array<{
    syl: KaraskelSyllable;
    left: number;
    width: number;
    height: number;
  }> = [];
  let maxHeight = measureTextExtents(style, 'M').height;

  for (const syl of parsed.kara) {
    const ext = measureTextExtents(style, syl.textStripped);
    if (ext.height > maxHeight) maxHeight = ext.height;
    sylBoxes.push({
      syl,
      left: cursor,
      width: ext.width,
      height: ext.height,
    });
    cursor += ext.width;
  }

  const lineWidth = cursor;
  const align = style.align ?? 2;
  const marginV = Number(style.marginV) || 20;
  const lineLeft = (meta.resX - lineWidth) / 2;
  const lineTop =
    align >= 7 ? marginV : align >= 4 ? (meta.resY - maxHeight) / 2 : meta.resY - marginV - maxHeight;
  const lineMiddle = lineTop + maxHeight / 2;

  const syllables: KaraskelLayoutItem[] = sylBoxes.map((box) => ({
    text: box.syl.textStripped,
    x: lineLeft + box.left + box.width / 2,
    y: lineMiddle,
    left: box.left,
    center: box.left + box.width / 2,
    right: box.left + box.width,
    width: box.width,
    height: box.height,
    startTimeMs: box.syl.startTimeMs,
    endTimeMs: box.syl.endTimeMs,
    durationMs: box.syl.durationMs,
    kdur: box.syl.kdur,
    inlineFx: box.syl.inlineFx,
    isFuri: false,
  }));

  const furigana: KaraskelLayoutItem[] = [];
  for (const box of sylBoxes) {
    for (const f of box.syl.furi) {
      const fExt = measureTextExtents(furiStyle, f.text);
      const center = f.spillback
        ? Math.max(fExt.width / 2, box.left + box.width / 2)
        : box.left + box.width / 2;
      furigana.push({
        text: f.text,
        x: lineLeft + center,
        y: lineTop - fExt.height / 2,
        left: center - fExt.width / 2,
        center,
        right: center + fExt.width / 2,
        width: fExt.width,
        height: fExt.height,
        startTimeMs: f.startTimeMs,
        endTimeMs: f.endTimeMs,
        durationMs: f.durationMs,
        kdur: f.kdur,
        inlineFx: f.inlineFx,
        isFuri: true,
        isBreak: f.isBreak,
        spillback: f.spillback,
      });
    }
  }

  return {
    lineWidth,
    lineHeight: maxHeight,
    lineLeft,
    lineTop,
    lineMiddle,
    syllables,
    furigana,
  };
}

