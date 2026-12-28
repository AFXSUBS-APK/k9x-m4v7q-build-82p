/**
 * TypeScript port of libaegisub media/color/timing modules:
 * - #5 color.cpp + parser.cpp + ycbcr_conv.cpp (unified color parser & YCbCr matrix converter)
 * - #6 ass/time.cpp + ass/smpte.cpp + vfr.cpp (CFR/VFR v1+v2 timecodes & SMPTE drop-frame)
 * - #7 keyframe.cpp (keyframe format v1, XviD/ffmpeg/avconv, DivX, x264 logs)
 */

// ---------------------------------------------------------------------------
// #5 Unified Color Parser & YCbCr Converter (color.cpp + ycbcr_conv.cpp)
// ---------------------------------------------------------------------------

export interface AgiColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hex2(n: number): string {
  return clampByte(n).toString(16).toUpperCase().padStart(2, '0');
}

/**
 * Parses SSA decimal BGR, ASS style (`&HAABBGGRR`), ASS override (`&HBBGGRR&`),
 * CSS hex (`#rgb` / `#rrggbb`), or `rgb(r, g, b)`.
 */
export function parseAgiColor(input: string): AgiColor | null {
  const s = input.trim();
  if (!s) return null;

  // rgb(r, g, b)
  let m = s.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (m) {
    return { r: clampByte(+m[1]), g: clampByte(+m[2]), b: clampByte(+m[3]), a: 0 };
  }

  // #rrggbb
  m = s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) {
    return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16), a: 0 };
  }

  // #rrggbbaa
  m = s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) {
    return {
      r: parseInt(m[1], 16),
      g: parseInt(m[2], 16),
      b: parseInt(m[3], 16),
      a: parseInt(m[4], 16),
    };
  }

  // #rgb
  m = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (m) {
    const r = parseInt(m[1], 16);
    const g = parseInt(m[2], 16);
    const b = parseInt(m[3], 16);
    return { r: r * 17, g: g * 17, b: b * 17, a: 0 };
  }

  // SSA decimal integer (ABGR)
  if (/^-?\d+$/.test(s)) {
    const abgr = parseInt(s, 10) >>> 0;
    return {
      r: abgr & 0xff,
      g: (abgr >> 8) & 0xff,
      b: (abgr >> 16) & 0xff,
      a: (abgr >> 24) & 0xff,
    };
  }

  // ASS hex (8 or 6 digits)
  m = s.match(/^&?[Hh]?([0-9a-f]{8}|[0-9a-f]{6})&?$/i);
  if (m) {
    const hex = m[1];
    if (hex.length === 8) {
      return {
        a: parseInt(hex.slice(0, 2), 16),
        b: parseInt(hex.slice(2, 4), 16),
        g: parseInt(hex.slice(4, 6), 16),
        r: parseInt(hex.slice(6, 8), 16),
      };
    }
    return {
      a: 0,
      b: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      r: parseInt(hex.slice(4, 6), 16),
    };
  }

  return null;
}

export function formatAgiColor(
  c: AgiColor,
  format: 'ass_style' | 'ass_override' | 'ssa' | 'hex' | 'hex_rgba' | 'rgb'
): string {
  switch (format) {
    case 'ass_style':
      return `&H${hex2(c.a)}${hex2(c.b)}${hex2(c.g)}${hex2(c.r)}`;
    case 'ass_override':
      return `&H${hex2(c.b)}${hex2(c.g)}${hex2(c.r)}&`;
    case 'ssa':
      return String(
        ((clampByte(c.a) << 24) + (clampByte(c.b) << 16) + (clampByte(c.g) << 8) + clampByte(c.r)) >>>
          0
      );
    case 'hex':
      return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
    case 'hex_rgba':
      return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${hex2(c.a)}`;
    case 'rgb':
      return `rgb(${clampByte(c.r)}, ${clampByte(c.g)}, ${clampByte(c.b)})`;
  }
}

export enum YCbCrMatrix {
  BT601 = 0,
  BT709 = 1,
  FCC = 2,
  SMPTE240M = 3,
}

export enum YCbCrRange {
  TV = 0,
  PC = 1,
}

const MATRIX_COEFFS: Record<YCbCrMatrix, [number, number, number]> = {
  [YCbCrMatrix.BT601]: [0.299, 0.587, 0.114],
  [YCbCrMatrix.BT709]: [0.2126, 0.7152, 0.0722],
  [YCbCrMatrix.FCC]: [0.3, 0.59, 0.11],
  [YCbCrMatrix.SMPTE240M]: [0.212, 0.701, 0.087],
};

function rowMult(m: number[], v: [number, number, number]): number[] {
  const out = [...m];
  for (let row = 0; row < 3; row++) {
    out[row * 3] *= v[row];
    out[row * 3 + 1] *= v[row];
    out[row * 3 + 2] *= v[row];
  }
  return out;
}

function colMult(m: number[], v: [number, number, number]): number[] {
  return [
    m[0] * v[0], m[1] * v[1], m[2] * v[2],
    m[3] * v[0], m[4] * v[1], m[5] * v[2],
    m[6] * v[0], m[7] * v[1], m[8] * v[2],
  ];
}

function applyMat3(m: number[], s: [number, number, number], v: [number, number, number], post: boolean): [number, number, number] {
  const x = post ? v[0] : v[0] + s[0];
  const y = post ? v[1] : v[1] + s[1];
  const z = post ? v[2] : v[2] + s[2];
  return [
    m[0] * x + m[1] * y + m[2] * z + (post ? s[0] : 0),
    m[3] * x + m[4] * y + m[5] * z + (post ? s[1] : 0),
    m[6] * x + m[7] * y + m[8] * z + (post ? s[2] : 0),
  ];
}

/**
 * Exact port of `agi::ycbcr_converter` from `ycbcr_conv.cpp`.
 */
export class YCbCrConverter {
  private toYcbcr: number[];
  private shiftTo: [number, number, number];
  private fromYcbcr: number[];
  private shiftFrom: [number, number, number];

  constructor(
    srcMat: YCbCrMatrix,
    srcRange: YCbCrRange,
    dstMat: YCbCrMatrix = srcMat,
    dstRange: YCbCrRange = srcRange
  ) {
    const [KrS, KgS, KbS] = MATRIX_COEFFS[srcMat];
    const baseTo = [
      KrS, KgS, KbS,
      -KrS / (1 - KbS), -KgS / (1 - KbS), 1,
      1, -KgS / (1 - KrS), -KbS / (1 - KrS),
    ];
    if (srcRange === YCbCrRange.PC) {
      this.toYcbcr = rowMult(baseTo, [1, 0.5, 0.5]);
      this.shiftTo = [0, 128, 128];
    } else {
      this.toYcbcr = rowMult(baseTo, [219 / 255, 112 / 255, 112 / 255]);
      this.shiftTo = [16, 128, 128];
    }

    const [KrD, KgD, KbD] = MATRIX_COEFFS[dstMat];
    const baseFrom = [
      1, 0, 1 - KrD,
      1, -((1 - KbD) * KbD) / KgD, -((1 - KrD) * KrD) / KgD,
      1, 1 - KbD, 0,
    ];
    if (dstRange === YCbCrRange.PC) {
      this.fromYcbcr = colMult(baseFrom, [1, 2, 2]);
      this.shiftFrom = [0, -128, -128];
    } else {
      this.fromYcbcr = colMult(baseFrom, [255 / 219, 255 / 112, 255 / 112]);
      this.shiftFrom = [-16, -128, -128];
    }
  }

  rgbToYcbcr(r: number, g: number, b: number): [number, number, number] {
    return applyMat3(this.toYcbcr, this.shiftTo, [r, g, b], true);
  }

  ycbcrToRgb(y: number, cb: number, cr: number): [number, number, number] {
    const [r, g, b] = applyMat3(this.fromYcbcr, this.shiftFrom, [y, cb, cr], false);
    return [clampByte(r), clampByte(g), clampByte(b)];
  }

  /** Converts an RGB color from `srcMat`/`srcRange` to how it renders in `dstMat`/`dstRange`. */
  rgbToRgb(c: AgiColor): AgiColor {
    const [y, cb, cr] = this.rgbToYcbcr(c.r, c.g, c.b);
    const [r, g, b] = this.ycbcrToRgb(y, cb, cr);
    return { r, g, b, a: c.a };
  }
}

// ---------------------------------------------------------------------------
// #6 VFR v1/v2 Timecodes, AssTime & SMPTE Drop-Frame (vfr.cpp + time.cpp)
// ---------------------------------------------------------------------------

export enum TimeQueryType {
  EXACT = 0,
  START = 1,
  END = 2,
}

const DEFAULT_DENOM = 1_000_000_000;
const MAX_ASS_MS = 10 * 60 * 60 * 1000 - 6;

export function parseAssTimeMs(text: string): number {
  let time = 0;
  let afterDecimal = -1;
  let current = 0;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === ':') {
      time = time * 60 + current;
      current = 0;
    } else if (c === '.' || c === ',') {
      time = (time * 60 + current) * 1000;
      current = 0;
      afterDecimal = 100;
    } else if (c < '0' || c > '9') {
      continue;
    } else if (afterDecimal < 0) {
      current = current * 10 + (c.charCodeAt(0) - 48);
    } else {
      time += (c.charCodeAt(0) - 48) * afterDecimal;
      afterDecimal = Math.floor(afterDecimal / 10);
    }
  }

  if (afterDecimal < 0) {
    time = (time * 60 + current) * 1000;
  }

  return Math.max(0, Math.min(MAX_ASS_MS, time));
}

export function formatAssTimeMs(ms: number, msPrecision = false): string {
  const clamped = Math.max(0, Math.min(MAX_ASS_MS, Math.round(ms)));
  const t = msPrecision ? clamped : Math.floor((clamped + 5) / 10) * 10;
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor((t % 3_600_000) / 60_000);
  const s = Math.floor((t % 60_000) / 1_000);
  const rem = t % 1_000;
  const frac = msPrecision
    ? String(rem).padStart(3, '0')
    : String(Math.floor(rem / 10)).padStart(2, '0');
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${frac}`;
}

export function formatSrtTimeMs(ms: number): string {
  const t = Math.max(0, Math.min(MAX_ASS_MS, Math.round(ms)));
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor((t % 3_600_000) / 60_000);
  const s = Math.floor((t % 60_000) / 1_000);
  const rem = t % 1_000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rem).padStart(3, '0')}`;
}

/**
 * Port of `agi::vfr::Framerate` from `vfr.cpp`.
 */
export class Framerate {
  numerator: number;
  denominator: number;
  drop: boolean;
  timecodes: number[];
  private last = 0;

  constructor(numerator = 24000, denominator = 1001, drop = false, timecodes?: number[]) {
    if (numerator <= 0 || denominator <= 0) {
      throw new Error('Numerator and denominator must be greater than zero');
    }
    this.numerator = numerator;
    this.denominator = denominator;
    this.drop = drop && numerator % denominator !== 0;
    this.timecodes = timecodes && timecodes.length > 0 ? [...timecodes] : [0];
    if (timecodes && timecodes.length > 1) {
      this.setFromTimecodes();
    }
  }

  static fromFps(fps: number, drop = false): Framerate {
    if (fps <= 0 || fps > 1000) {
      throw new Error('FPS must be between 0 and 1000');
    }
    if (drop && Math.abs(fps - 30000 / 1001) < 0.005) {
      return new Framerate(30000, 1001, true);
    }
    if (drop && Math.abs(fps - 60000 / 1001) < 0.005) {
      return new Framerate(60000, 1001, true);
    }
    return new Framerate(Math.round(fps * DEFAULT_DENOM), DEFAULT_DENOM, drop);
  }

  static fromTimecodeText(text: string): Framerate {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) throw new Error('Empty timecode file');

    const header = lines[0];
    if (header === '# timecode format v2') {
      const tcs = lines
        .slice(1)
        .filter((l) => !l.startsWith('#'))
        .map((l) => Math.round(Number(l)));
      if (tcs.some((v) => Number.isNaN(v))) {
        throw new Error('Invalid number in v2 timecodes');
      }
      return new Framerate(24000, 1001, false, tcs);
    }

    if (header === '# timecode format v1' || header.startsWith('Assume ')) {
      const startIdx = header.startsWith('#') ? 1 : 0;
      const assumeLine = lines[startIdx] ?? '';
      if (!assumeLine.startsWith('Assume ')) {
        throw new Error('Missing Assume FPS line in v1 timecodes');
      }
      const assumedFps = parseFloat(assumeLine.slice(7));
      if (!Number.isFinite(assumedFps) || assumedFps <= 0 || assumedFps > 1000) {
        throw new Error('Assumed FPS must be between 0 and 1000');
      }

      const ranges: Array<{ start: number; end: number; fps: number }> = [];
      for (let i = startIdx + 1; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln || ln.startsWith('#')) continue;
        const parts = ln.split(',');
        if (parts.length !== 3) throw new Error(`Malformed v1 line: ${ln}`);
        const start = Number(parts[0]);
        const end = Number(parts[1]);
        const fps = Number(parts[2]);
        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          !Number.isFinite(fps) ||
          start < 0 ||
          end < start ||
          fps <= 0 ||
          fps > 1000
        ) {
          throw new Error(`Invalid v1 range: ${ln}`);
        }
        ranges.push({ start, end, fps });
      }

      ranges.sort((a, b) => a.start - b.start);
      const tcs: number[] = [];
      let time = 0;
      let frame = 0;
      for (const r of ranges) {
        if (frame > r.start) throw new Error('Override ranges must not overlap');
        for (; frame < r.start; frame++) {
          tcs.push(Math.round(time));
          time += 1000 / assumedFps;
        }
        for (; frame <= r.end; frame++) {
          tcs.push(Math.round(time));
          time += 1000 / r.fps;
        }
      }
      tcs.push(Math.round(time));

      const fr = new Framerate(Math.round(assumedFps * DEFAULT_DENOM), DEFAULT_DENOM, false);
      fr.timecodes = tcs;
      fr.last = time * assumedFps * DEFAULT_DENOM;
      return fr;
    }

    throw new Error(`Unknown timecode format: ${header}`);
  }

  private setFromTimecodes() {
    if (this.timecodes.length <= 1) {
      throw new Error('Must have at least two timecodes');
    }
    for (let i = 1; i < this.timecodes.length; i++) {
      if (this.timecodes[i] < this.timecodes[i - 1]) {
        throw new Error('Timecodes are out of order');
      }
    }
    if (this.timecodes[0] === this.timecodes[this.timecodes.length - 1]) {
      throw new Error('Timecodes are all identical');
    }
    const front = this.timecodes[0];
    if (front !== 0) {
      this.timecodes = this.timecodes.map((tc) => tc - front);
    }
    this.denominator = DEFAULT_DENOM;
    this.numerator =
      ((this.timecodes.length - 1) * this.denominator * 1000) /
      this.timecodes[this.timecodes.length - 1];
    this.last = (this.timecodes.length - 1) * this.denominator * 1000;
  }

  fps(): number {
    return this.numerator / this.denominator;
  }

  toTimecodeV2(length = this.timecodes.length): string {
    const out = ['# timecode format v2'];
    for (const tc of this.timecodes) out.push(String(tc));
    for (let f = this.timecodes.length; f < length; f++) {
      out.push(String(this.timeAtFrame(f)));
    }
    return out.join('\n');
  }

  frameAtTime(ms: number, type: TimeQueryType = TimeQueryType.EXACT): number {
    if (type === TimeQueryType.START) return this.frameAtTime(ms - 1) + 1;
    if (type === TimeQueryType.END) return this.frameAtTime(ms - 1);

    if (ms < 0) {
      return Math.trunc(((ms * this.numerator) / this.denominator - 999) / 1000);
    }
    const back = this.timecodes[this.timecodes.length - 1];
    if (ms > back) {
      return (
        Math.trunc((ms * this.numerator - this.last + this.denominator - 1) / this.denominator / 1000) +
        this.timecodes.length -
        1
      );
    }

    // Binary search for largest index with timecodes[idx] <= ms
    let lo = 0;
    let hi = this.timecodes.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.timecodes[mid] <= ms) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  timeAtFrame(frame: number, type: TimeQueryType = TimeQueryType.EXACT): number {
    if (type === TimeQueryType.START) {
      const prev = this.timeAtFrame(frame - 1);
      const cur = this.timeAtFrame(frame);
      return prev + Math.floor((cur - prev + 1) / 2);
    }
    if (type === TimeQueryType.END) {
      const cur = this.timeAtFrame(frame);
      const next = this.timeAtFrame(frame + 1);
      return cur + Math.floor((next - cur + 1) / 2);
    }

    if (frame < 0) {
      return Math.trunc((frame * this.denominator * 1000) / this.numerator);
    }
    if (frame >= this.timecodes.length) {
      const past = frame - this.timecodes.length + 1;
      return Math.trunc(
        (past * 1000 * this.denominator + this.last + this.numerator / 2) / this.numerator
      );
    }
    return this.timecodes[frame];
  }

  smpteAtFrame(frameInput: number): { h: number; m: number; s: number; f: number } {
    let frame = Math.max(0, Math.floor(frameInput));
    const curFps = this.fps();
    const ifps = Math.ceil(curFps);

    if (this.drop && this.denominator === 1001 && this.numerator % 30000 === 0) {
      const dropFactor = Math.floor(this.numerator / 30000);
      const oneMinute = 60 * 30 * dropFactor - dropFactor * 2;
      const tenMinutes = 60 * 10 * 30 * dropFactor - dropFactor * 18;
      const tenMinGroups = Math.floor(frame / tenMinutes);
      const lastTenMin = frame % tenMinutes;

      frame += tenMinGroups * 18 * dropFactor;
      frame += Math.floor((lastTenMin - 2 * dropFactor) / oneMinute) * 2 * dropFactor;
    } else if (this.drop && ifps !== curFps) {
      frame = Math.floor((frame / curFps) * ifps + 0.5);
    }

    return {
      h: Math.floor(frame / (ifps * 3600)),
      m: Math.floor(frame / (ifps * 60)) % 60,
      s: Math.floor(frame / ifps) % 60,
      f: frame % ifps,
    };
  }

  frameAtSmpte(h: number, mInput: number, s: number, fInput: number): number {
    const curFps = this.fps();
    const ifps = Math.ceil(curFps);
    let m = mInput;
    let f = fInput;

    if (this.drop && this.denominator === 1001 && this.numerator % 30000 === 0) {
      const dropFactor = Math.floor(this.numerator / 30000);
      const oneMinute = 60 * 30 * dropFactor - dropFactor * 2;
      const tenMinutes = 60 * 10 * 30 * dropFactor - dropFactor * 18;

      const tenM = Math.floor(m / 10);
      m = m % 10;
      if (m !== 0 && s === 0 && f < 2 * dropFactor) {
        f = 2 * dropFactor;
      }
      return h * tenMinutes * 6 + tenM * tenMinutes + m * oneMinute + s * ifps + f;
    }

    const frame = (h * 3600 + m * 60 + s) * ifps + f;
    if (this.drop && ifps !== curFps) {
      return Math.floor((frame / ifps) * curFps + 0.5);
    }
    return frame;
  }

  toSmpte(ms: number, sep = ':'): string {
    const { h, m, s, f } = this.smpteAtFrame(this.frameAtTime(ms));
    const p2 = (v: number) => String(v).padStart(2, '0');
    return `${p2(h)}${sep}${p2(m)}${sep}${p2(s)}${sep}${p2(f)}`;
  }

  fromSmpte(str: string, sep = ':'): number {
    const parts = str.trim().split(sep);
    if (parts.length !== 4) return 0;
    const [h, m, s, f] = parts.map((v) => parseInt(v, 10) || 0);
    return this.timeAtFrame(this.frameAtSmpte(h, m, s, f));
  }
}

// ---------------------------------------------------------------------------
// #7 Keyframe Import / Export (keyframe.cpp)
// ---------------------------------------------------------------------------

export function serializeKeyframes(keyframes: number[], fps = 0): string {
  const uniqueSorted = Array.from(new Set(keyframes.map((k) => Math.max(0, Math.round(k))))).sort(
    (a, b) => a - b
  );
  return ['# keyframe format v1', `fps ${fps}`, ...uniqueSorted.map(String)].join('\n');
}

export function parseKeyframes(content: string): { format: string; keyframes: number[] } {
  const lines = content.split(/\r?\n/);
  const header = (lines[0] ?? '').trim();

  if (header === '# keyframe format v1') {
    const frames: number[] = [];
    for (let i = 1; i < lines.length; i++) {
      const ln = lines[i].trim();
      if (!ln || ln.startsWith('fps')) continue;
      const n = parseInt(ln, 10);
      if (Number.isFinite(n) && n >= 0) frames.push(n);
    }
    return { format: 'Aegisub v1', keyframes: frames };
  }

  const pickBy = (format: string, extractor: (line: string) => string) => {
    let count = 0;
    const frames: number[] = [];
    for (let i = 1; i < lines.length; i++) {
      const c = extractor(lines[i]).toLowerCase();
      if (c === 'i') frames.push(count++);
      else if (c === 'p' || c === 'b') count++;
    }
    return { format, keyframes: frames };
  };

  if (header.startsWith('# XviD 2pass stat file')) {
    return pickBy('XviD 2-pass', (l) => l[0] ?? '');
  }
  if (header.startsWith('# ffmpeg 2-pass log file, using xvid codec')) {
    return pickBy('FFmpeg XviD 2-pass', (l) => l[0] ?? '');
  }
  if (header.startsWith('# avconv 2-pass log file, using xvid codec')) {
    return pickBy('avconv XviD 2-pass', (l) => l[0] ?? '');
  }
  if (header.startsWith('##map version')) {
    return pickBy('DivX map', (l) => {
      for (const ch of ['I', 'P', 'B']) {
        if (l.includes(ch)) return ch;
      }
      return '';
    });
  }
  if (header.startsWith('#options:')) {
    return pickBy('x264 log', (l) => {
      const idx = l.indexOf('type:');
      return idx >= 0 && idx + 5 < l.length ? l[idx + 5] : '';
    });
  }

  throw new Error('Unknown keyframe format');
}
