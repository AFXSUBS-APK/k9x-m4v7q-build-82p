/**
 * Direct TypeScript ports of:
 *  - resolution_resampler.cpp (ResampleResolution with AR modes, drawing scaling, YCbCr matrix conversion)
 *  - export_fixstyle.cpp (AssFixStylesFilter)
 *  - export_framerate.cpp (AssTransformFramerateFilter including \t, \fad, \fade, \move, \k/\kf/\ko)
 */

import { ASSStyle, Subtitle } from './subtitleUtils';
import {
  Framerate,
  YCbCrConverter,
  YCbCrMatrix,
  YCbCrRange,
  formatAgiColor,
  parseAgiColor,
} from './libaegisubMedia';

export enum ResampleARMode {
  AddBorder = 'add_border',
  RemoveBorder = 'remove_border',
  Stretch = 'stretch',
  Manual = 'manual',
}

export type ResampleColorMatrix =
  | 'None'
  | 'TV.601'
  | 'PC.601'
  | 'TV.709'
  | 'PC.709'
  | 'TV.FCC'
  | 'PC.FCC'
  | 'TV.240M'
  | 'PC.240M';

export const RESAMPLE_COLOR_MATRICES: ResampleColorMatrix[] = [
  'None',
  'TV.601',
  'PC.601',
  'TV.709',
  'PC.709',
  'TV.FCC',
  'PC.FCC',
  'TV.240M',
  'PC.240M',
];

export interface ResampleSettings {
  sourceX: number;
  sourceY: number;
  destX: number;
  destY: number;
  arMode: ResampleARMode;
  margins: [number, number, number, number]; // [left, right, top, bottom]
  sourceMatrix: ResampleColorMatrix;
  destMatrix: ResampleColorMatrix;
}

export interface ResampleResult {
  styles: ASSStyle[];
  subtitles: Subtitle[];
  playResX: number;
  playResY: number;
  ycbcrMatrix?: ResampleColorMatrix;
  scaleX: number;
  scaleY: number;
  horizontalStretch: number;
  changedLines: number;
}

function toMatrix(mat: ResampleColorMatrix): { m: YCbCrMatrix; r: YCbCrRange } {
  switch (mat) {
    case 'TV.601': return { m: YCbCrMatrix.BT601, r: YCbCrRange.TV };
    case 'PC.601': return { m: YCbCrMatrix.BT601, r: YCbCrRange.PC };
    case 'TV.709': return { m: YCbCrMatrix.BT709, r: YCbCrRange.TV };
    case 'PC.709': return { m: YCbCrMatrix.BT709, r: YCbCrRange.PC };
    case 'TV.FCC': return { m: YCbCrMatrix.FCC, r: YCbCrRange.TV };
    case 'PC.FCC': return { m: YCbCrMatrix.FCC, r: YCbCrRange.PC };
    case 'TV.240M': return { m: YCbCrMatrix.SMPTE240M, r: YCbCrRange.TV };
    case 'PC.240M': return { m: YCbCrMatrix.SMPTE240M, r: YCbCrRange.PC };
    default: return { m: YCbCrMatrix.BT709, r: YCbCrRange.TV };
  }
}

function fmtNum(n: number): string {
  const rounded = Math.round(n * 1000) / 1000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/\.?0+$/, '');
}

function convertHexColor(hex: string, converter: YCbCrConverter): string {
  const parsed = parseAgiColor(hex);
  if (!parsed) return hex;
  const out = converter.rgbToRgb(parsed);
  return formatAgiColor(out, 'hex').toUpperCase();
}

function convertAssOverrideColor(raw: string, converter: YCbCrConverter): string {
  const parsed = parseAgiColor(raw);
  if (!parsed) return raw;
  const out = converter.rgbToRgb(parsed);
  return formatAgiColor(out, 'ass_override');
}

function transformDrawing(
  drawing: string,
  shiftX: number,
  shiftY: number,
  scaleX: number,
  scaleY: number
): string {
  let isX = true;
  const parts = drawing.trim().split(/\s+/);
  const out: string[] = [];

  for (const cur of parts) {
    if (!cur) continue;
    const num = Number(cur);
    if (Number.isFinite(num) && /^-?\d+(\.\d+)?$/.test(cur)) {
      let val = isX ? (num + shiftX) * scaleX : (num + shiftY) * scaleY;
      val = Math.round(val * 8) / 8; // round to eighth-pixels (exact Aegisub rule)
      out.push(fmtNum(val));
      isX = !isX;
    } else if (cur.length === 1 && 'mnlbspc'.includes(cur.toLowerCase())) {
      isX = true;
      out.push(cur.toLowerCase());
    } else {
      out.push(cur);
    }
  }
  return out.join(' ');
}

function resampleOverrideBlock(
  blockBody: string,
  rx: number,
  ry: number,
  ar: number,
  marginL: number,
  marginT: number,
  converter: YCbCrConverter | null
): string {
  let s = blockBody;

  // \pos(x,y) and \org(x,y)
  s = s.replace(/\\(pos|org)\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g, (_, tag, x, y) => {
    const nx = (parseFloat(x) + marginL) * rx;
    const ny = (parseFloat(y) + marginT) * ry;
    return `\\${tag}(${fmtNum(nx)},${fmtNum(ny)})`;
  });

  // \move(x1,y1,x2,y2[,t1,t2])
  s = s.replace(
    /\\move\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)([^)]*)\)/g,
    (_, x1, y1, x2, y2, rest) => {
      const nx1 = (parseFloat(x1) + marginL) * rx;
      const ny1 = (parseFloat(y1) + marginT) * ry;
      const nx2 = (parseFloat(x2) + marginL) * rx;
      const ny2 = (parseFloat(y2) + marginT) * ry;
      return `\\move(${fmtNum(nx1)},${fmtNum(ny1)},${fmtNum(nx2)},${fmtNum(ny2)}${rest})`;
    }
  );

  // Rect \clip / \iclip (x1,y1,x2,y2)
  s = s.replace(
    /\\(i?clip)\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g,
    (_, tag, x1, y1, x2, y2) => {
      const nx1 = Math.round((parseFloat(x1) + marginL) * rx);
      const ny1 = Math.round((parseFloat(y1) + marginT) * ry);
      const nx2 = Math.round((parseFloat(x2) + marginL) * rx);
      const ny2 = Math.round((parseFloat(y2) + marginT) * ry);
      return `\\${tag}(${nx1},${ny1},${nx2},${ny2})`;
    }
  );

  // Vector \clip / \iclip ([scale,]m ...) — exact Aegisub scale exponent shift rule
  s = s.replace(/\\(i?clip)\(\s*(?:(\d+)\s*,\s*)?([mnlbspcMNLBSPC][^)]*)\)/g, (_, tag, scale, drawing) => {
    const scaleExp = scale ? parseInt(scale, 10) : 1;
    const shiftMult = scaleExp > 1 ? 1 << Math.min(8, scaleExp - 1) : 1;
    const transformed = transformDrawing(drawing, marginL * shiftMult, marginT * shiftMult, rx, ry);
    return scale ? `\\${tag}(${scale},${transformed})` : `\\${tag}(${transformed})`;
  });

  // Absolute sizes (\fs, \bord, \xbord, \ybord, \shad, \xshad, \yshad, \blur, \be, \fsp, \pbo)
  s = s.replace(/\\(fs|xbord|ybord|bord|xshad|yshad|shad|blur|be|fsp|pbo)(-?\d+(?:\.\d+)?)/g, (_, tag, num) => {
    const v = parseFloat(num);
    if (tag === 'xbord' || tag === 'xshad' || tag === 'fsp') {
      return `\\${tag}${fmtNum(v * rx)}`;
    }
    if (tag === 'fs') {
      return `\\${tag}${Math.round(v * ry)}`;
    }
    return `\\${tag}${fmtNum(v * ry)}`;
  });

  // Horizontal relative scale \fscx
  if (Math.abs(ar - 1) > 0.001) {
    s = s.replace(/\\fscx(-?\d+(?:\.\d+)?)/g, (_, num) => `\\fscx${fmtNum(parseFloat(num) * ar)}`);
  }

  // Override colors (\c, \1c, \2c, \3c, \4c)
  if (converter) {
    s = s.replace(/\\([1-4]?c)&[hH]([0-9A-Fa-f]{1,8})&?/g, (_, tag, hex) => {
      return `\\${tag}${convertAssOverrideColor(`&H${hex}&`, converter)}`;
    });
  }

  return s;
}

/**
 * Updates PlayResX, PlayResY, LayoutResX, LayoutResY, and YCbCr Matrix in an ASS [Script Info] header.
 */
export function updateAssHeaderForResample(
  header: string,
  playResX: number,
  playResY: number,
  ycbcrMatrix?: ResampleColorMatrix
): string {
  const lines = (header || '[Script Info]').split(/\r?\n/);
  let sawPlayX = false;
  let sawPlayY = false;
  let sawLayoutX = false;
  let sawLayoutY = false;
  let sawMatrix = false;

  const updated = lines.map((line) => {
    const trimmed = line.trim();
    if (/^PlayResX:/i.test(trimmed)) {
      sawPlayX = true;
      return `PlayResX: ${playResX}`;
    }
    if (/^PlayResY:/i.test(trimmed)) {
      sawPlayY = true;
      return `PlayResY: ${playResY}`;
    }
    if (/^LayoutResX:/i.test(trimmed)) {
      sawLayoutX = true;
      return `LayoutResX: ${playResX}`;
    }
    if (/^LayoutResY:/i.test(trimmed)) {
      sawLayoutY = true;
      return `LayoutResY: ${playResY}`;
    }
    if (/^YCbCr Matrix:/i.test(trimmed)) {
      sawMatrix = true;
      return ycbcrMatrix ? `YCbCr Matrix: ${ycbcrMatrix}` : line;
    }
    return line;
  });

  if (!sawPlayX) updated.push(`PlayResX: ${playResX}`);
  if (!sawPlayY) updated.push(`PlayResY: ${playResY}`);
  if (!sawLayoutX) updated.push(`LayoutResX: ${playResX}`);
  if (!sawLayoutY) updated.push(`LayoutResY: ${playResY}`);
  if (ycbcrMatrix && !sawMatrix) updated.push(`YCbCr Matrix: ${ycbcrMatrix}`);

  return updated.join('\n');
}

export function resampleResolution(
  styles: ASSStyle[],
  subtitles: Subtitle[],
  rawSettings: ResampleSettings
): ResampleResult {
  const settings: ResampleSettings = {
    ...rawSettings,
    margins: [...rawSettings.margins] as [number, number, number, number],
  };

  let horizontalStretch = 1.0;
  let oldAr = settings.sourceX / Math.max(1, settings.sourceY);
  const newAr = settings.destX / Math.max(1, settings.destY);
  let borderHorizontally = newAr > oldAr;

  if (Math.abs(oldAr - newAr) / newAr > 0.01) {
    if (settings.arMode === ResampleARMode.RemoveBorder) {
      borderHorizontally = !borderHorizontally;
    }
    if (
      settings.arMode === ResampleARMode.AddBorder ||
      settings.arMode === ResampleARMode.RemoveBorder
    ) {
      if (borderHorizontally) {
        const b = Math.round((settings.sourceY * newAr - settings.sourceX) / 2);
        settings.margins[0] = b;
        settings.margins[1] = b;
      } else {
        const b = Math.round((settings.sourceX / newAr - settings.sourceY) / 2);
        settings.margins[2] = b;
        settings.margins[3] = b;
      }
    } else if (settings.arMode === ResampleARMode.Stretch) {
      horizontalStretch = newAr / oldAr;
    } else if (settings.arMode === ResampleARMode.Manual) {
      oldAr =
        (settings.sourceX + settings.margins[0] + settings.margins[1]) /
        Math.max(1, settings.sourceY + settings.margins[2] + settings.margins[3]);
      if (Math.abs(oldAr - newAr) / newAr > 0.01) {
        horizontalStretch = newAr / oldAr;
      }
    }
  }

  const effSourceX = Math.max(1, settings.sourceX + settings.margins[0] + settings.margins[1]);
  const effSourceY = Math.max(1, settings.sourceY + settings.margins[2] + settings.margins[3]);
  const rx = settings.destX / effSourceX;
  const ry = settings.destY / effSourceY;

  const shouldConvertColors =
    settings.sourceMatrix !== settings.destMatrix &&
    settings.sourceMatrix !== 'None' &&
    settings.destMatrix !== 'None';

  const converter = shouldConvertColors
    ? new YCbCrConverter(
        toMatrix(settings.sourceMatrix).m,
        toMatrix(settings.sourceMatrix).r,
        toMatrix(settings.destMatrix).m,
        toMatrix(settings.destMatrix).r
      )
    : null;

  const nextStyles = styles.map((st) => ({
    ...st,
    fontSize: Math.round(st.fontSize * ry),
    outline: Number((st.outline * ry).toFixed(2)),
    shadow: Number((st.shadow * ry).toFixed(2)),
    spacing: Number((st.spacing * rx).toFixed(2)),
    scaleX: Number((st.scaleX * horizontalStretch).toFixed(2)),
    marginL: Math.round((st.marginL + settings.margins[0]) * rx),
    marginR: Math.round((st.marginR + settings.margins[1]) * rx),
    marginV: Math.round((st.marginV + settings.margins[2]) * ry),
    primaryColor: converter ? convertHexColor(st.primaryColor, converter) : st.primaryColor,
    secondaryColor: converter ? convertHexColor(st.secondaryColor, converter) : st.secondaryColor,
    outlineColor: converter ? convertHexColor(st.outlineColor, converter) : st.outlineColor,
    backColor: converter ? convertHexColor(st.backColor, converter) : st.backColor,
  }));

  let changedLines = 0;
  const nextSubtitles = subtitles.map((sub) => {
    const eff = (sub.effect || '').toLowerCase();
    if (eff.startsWith('template') || eff.startsWith('code')) {
      return sub;
    }

    let drawingScaleActive = false;
    const nextText = sub.text.replace(/\{([^}]*)\}|([^{]+)/g, (match, override, plain) => {
      if (override !== undefined) {
        const pMatches = override.match(/\\p(\d+)/g);
        if (pMatches) {
          const lastP = pMatches[pMatches.length - 1];
          drawingScaleActive = lastP !== '\\p0';
        }
        return `{${resampleOverrideBlock(override, rx, ry, horizontalStretch, settings.margins[0], settings.margins[2], converter)}}`;
      }
      if (plain && drawingScaleActive) {
        return transformDrawing(plain, 0, 0, rx / horizontalStretch, ry);
      }
      return match;
    });

    const nextML = sub.marginL ? Math.round((sub.marginL + settings.margins[0]) * rx) : 0;
    const nextMR = sub.marginR ? Math.round((sub.marginR + settings.margins[1]) * rx) : 0;
    const nextMV = sub.marginV ? Math.round((sub.marginV + settings.margins[2]) * ry) : 0;

    if (
      nextText !== sub.text ||
      nextML !== sub.marginL ||
      nextMR !== sub.marginR ||
      nextMV !== sub.marginV
    ) {
      changedLines++;
    }

    return {
      ...sub,
      text: nextText,
      marginL: nextML,
      marginR: nextMR,
      marginV: nextMV,
    };
  });

  return {
    styles: nextStyles,
    subtitles: nextSubtitles,
    playResX: settings.destX,
    playResY: settings.destY,
    ycbcrMatrix: shouldConvertColors ? settings.destMatrix : undefined,
    scaleX: rx,
    scaleY: ry,
    horizontalStretch,
    changedLines,
  };
}

// ---------- Export Filter: Fix Styles (export_fixstyle.cpp) ----------
export interface FixStylesResult {
  subtitles: Subtitle[];
  fixedCount: number;
  missingStyles: string[];
  unusedStyles: string[];
}

export function runFixStylesFilter(
  styles: ASSStyle[],
  subtitles: Subtitle[],
  fallbackStyle = 'Default'
): FixStylesResult {
  const validLower = new Set(styles.map((s) => s.name.toLowerCase()));
  const usedLower = new Set<string>();
  const missingSet = new Set<string>();
  let fixedCount = 0;

  const nextSubtitles = subtitles.map((sub) => {
    const key = (sub.style || '').toLowerCase();
    if (!key || !validLower.has(key)) {
      if (sub.style) missingSet.add(sub.style);
      fixedCount++;
      usedLower.add(fallbackStyle.toLowerCase());
      return { ...sub, style: fallbackStyle };
    }
    usedLower.add(key);
    return sub;
  });

  const unusedStyles = styles
    .filter((s) => !usedLower.has(s.name.toLowerCase()))
    .map((s) => s.name);

  return {
    subtitles: nextSubtitles,
    fixedCount,
    missingStyles: Array.from(missingSet),
    unusedStyles,
  };
}

// ---------- Export Filter: Transform Framerate (export_framerate.cpp) ----------
export interface FramerateTransformResult {
  subtitles: Subtitle[];
  ratio: number;
  transformedTagsCount: number;
}

function truncCs(ms: number): number {
  return Math.floor(ms / 10) * 10;
}

export function transformFramerate(
  subtitles: Subtitle[],
  inputFpsVal: number,
  outputFpsVal: number,
  reverse = false
): FramerateTransformResult {
  const srcFps = Framerate.fromFps(Math.max(1, reverse ? outputFpsVal : inputFpsVal));
  const dstFps = Framerate.fromFps(Math.max(1, reverse ? inputFpsVal : outputFpsVal));

  const convertTimeMs = (timeMs: number): number => {
    const frame = dstFps.frameAtTime(Math.max(0, timeMs));
    const frameStart = dstFps.timeAtFrame(frame);
    const frameEnd = dstFps.timeAtFrame(frame + 1);
    const frameDur = Math.max(1, frameEnd - frameStart);
    const dist = (timeMs - frameStart) / frameDur;

    const newFrameStart = srcFps.timeAtFrame(frame);
    const newFrameEnd = srcFps.timeAtFrame(frame + 1);
    return Math.round(newFrameStart + (newFrameEnd - newFrameStart) * dist);
  };

  let transformedTagsCount = 0;

  const nextSubtitles = subtitles.map((sub) => {
    const oldStartMs = Math.round(sub.start * 1000);
    const oldEndMs = Math.round(sub.end * 1000);
    const newStartMs = Math.max(0, truncCs(convertTimeMs(oldStartMs)));
    const newEndMs = Math.max(newStartMs + 10, truncCs(convertTimeMs(oldEndMs) + 9));

    let oldK = 0;
    let newK = 0;

    const convRelStart = (parVal: number): number => {
      let v = convertTimeMs(truncCs(oldStartMs) + parVal) - newStartMs;
      if (v === 0 && parVal !== 0) v = 1;
      transformedTagsCount++;
      return Math.max(0, v);
    };

    const convRelEnd = (parVal: number): number => {
      transformedTagsCount++;
      return Math.max(0, newEndMs - convertTimeMs(truncCs(oldEndMs) - parVal));
    };

    const nextText = sub.text.replace(/\{([^}]*)\}/g, (_, body: string) => {
      let b = body;

      // \fad(t1, t2)
      b = b.replace(/\\fad\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (__, t1, t2) => {
        return `\\fad(${convRelStart(parseInt(t1, 10))},${convRelEnd(parseInt(t2, 10))})`;
      });

      // \fade(a1,a2,a3,t1,t2,t3,t4)
      b = b.replace(
        /\\fade\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g,
        (__, a1, a2, a3, t1, t2, t3, t4) => {
          return `\\fade(${a1},${a2},${a3},${convRelStart(parseInt(t1, 10))},${convRelStart(parseInt(t2, 10))},${convRelStart(parseInt(t3, 10))},${convRelStart(parseInt(t4, 10))})`;
        }
      );

      // \move(x1,y1,x2,y2,t1,t2)
      b = b.replace(
        /\\move\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g,
        (__, x1, y1, x2, y2, t1, t2) => {
          return `\\move(${x1},${y1},${x2},${y2},${convRelStart(parseInt(t1, 10))},${convRelStart(parseInt(t2, 10))})`;
        }
      );

      // \t(t1,t2,[accel,]...)
      b = b.replace(/\\t\(\s*(\d+)\s*,\s*(\d+)\s*,/g, (__, t1, t2) => {
        return `\\t(${convRelStart(parseInt(t1, 10))},${convRelStart(parseInt(t2, 10))},`;
      });

      // \k, \K, \kf, \ko
      b = b.replace(/\\(k[fo]?|K)(\d+)/g, (__, tag, durStr) => {
        const parVal = parseInt(durStr, 10);
        const startCs = Math.floor(oldStartMs / 10) + oldK + parVal;
        const val = Math.floor((convertTimeMs(startCs * 10) - newStartMs) / 10) - newK;
        oldK += parVal;
        newK += val;
        transformedTagsCount++;
        return `\\${tag}${Math.max(0, val)}`;
      });

      return `{${b}}`;
    });

    return {
      ...sub,
      start: Number((newStartMs / 1000).toFixed(3)),
      end: Number((newEndMs / 1000).toFixed(3)),
      text: nextText,
    };
  });

  return {
    subtitles: nextSubtitles,
    ratio: srcFps.fps() / Math.max(0.001, dstFps.fps()),
    transformedTagsCount,
  };
}
