/**
 * Official Aegisub Subtitle Format Converters
 * Direct TypeScript ports grounded in:
 *  - subtitle_format_ssa.cpp
 *  - subtitle_format_microdvd.cpp
 *  - subtitle_format_ttxt.cpp
 *  - subtitle_format_transtation.cpp
 *  - subtitle_format_encore.cpp
 *  - subtitle_format_ebu3264.cpp (GSI + TTI binary spec)
 *  - subtitle_format_txt.cpp (plain text export/import)
 */

import { ASSStyle, Subtitle } from './subtitleUtils';
import { Framerate, formatAssTimeMs, parseAssTimeMs } from './libaegisubMedia';

export type ExtraSubtitleFormatId =
  | 'ssa'
  | 'microdvd'
  | 'ttxt'
  | 'ebu3264'
  | 'encore'
  | 'transtation'
  | 'txt'
  | 'vtt';

export interface FormatDescriptor {
  id: ExtraSubtitleFormatId;
  label: string;
  extension: string;
  mimeType: string;
  binary?: boolean;
  canImport: boolean;
  canExport: boolean;
  description: string;
}

export const EXTRA_SUBTITLE_FORMATS: FormatDescriptor[] = [
  {
    id: 'ssa',
    label: 'SubStation Alpha (SSA v4.00)',
    extension: 'ssa',
    mimeType: 'text/plain;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'Legacy [V4 Styles] format with SSA alignment codes & Marked=0 events.',
  },
  {
    id: 'microdvd',
    label: 'MicroDVD (.sub)',
    extension: 'sub',
    mimeType: 'text/plain;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'Frame-based {start}{end}text subtitle format with FPS header line.',
  },
  {
    id: 'ttxt',
    label: 'MPEG-4 Timed Text (.ttxt)',
    extension: 'ttxt',
    mimeType: 'application/xml;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'MP4Box / GPAC XML TextStream v1.0 & v1.1 streaming subtitle format.',
  },
  {
    id: 'ebu3264',
    label: 'EBU Tech 3264 (.stl)',
    extension: 'stl',
    mimeType: 'application/octet-stream',
    binary: true,
    canImport: true,
    canExport: true,
    description: 'Broadcast binary GSI (1024 B) + TTI (128 B) blocks with teletext formatting.',
  },
  {
    id: 'encore',
    label: 'Adobe Encore (.txt)',
    extension: 'encore.txt',
    mimeType: 'text/plain;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'DVD authoring SMPTE timecode format (; drop-frame NTSC / : PAL).',
  },
  {
    id: 'transtation',
    label: 'TranStation (.txt)',
    extension: 'transtation.txt',
    mimeType: 'text/plain;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'SUB[align/italic SMPTE>SMPTE] broadcast format with inclusive end-frame clamp.',
  },
  {
    id: 'txt',
    label: 'Plain Text (.txt)',
    extension: 'txt',
    mimeType: 'text/plain;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'Clean dialogue transcript with optional actor labels & timestamps stripped.',
  },
  {
    id: 'vtt',
    label: 'WebVTT (.vtt)',
    extension: 'vtt',
    mimeType: 'text/vtt;charset=utf-8',
    canImport: true,
    canExport: true,
    description: 'HTML5 video web caption format with bold/italic/underline preservation.',
  },
];

// ASS (1-9 numpad) <-> SSA (1-3 bottom, 5-7 top, 9-11 mid) alignment conversion
export function assAlignToSsa(align: number): number {
  switch (align) {
    case 1: return 1;
    case 2: return 2;
    case 3: return 3;
    case 4: return 9;
    case 5: return 10;
    case 6: return 11;
    case 7: return 5;
    case 8: return 6;
    case 9: return 7;
    default: return 2;
  }
}

export function ssaAlignToAss(align: number): number {
  switch (align) {
    case 1: return 1;
    case 2: return 2;
    case 3: return 3;
    case 5: return 7;
    case 6: return 8;
    case 7: return 9;
    case 9: return 4;
    case 10: return 5;
    case 11: return 6;
    default: return 2;
  }
}

function stripAssTags(text: string): string {
  return text.replace(/\{[^}]*\}/g, '');
}

function replaceCommas(str: string): string {
  return (str || '').replace(/,/g, ';');
}

function stripNewlines(str: string): string {
  return (str || '').replace(/[\r\n]/g, '');
}

function assLinebreaksTo(text: string, replacement: string): string {
  return text.replace(/\\N/gi, replacement).replace(/\\n/g, replacement);
}

function hexAlphaToSsaColor(hex: string, alpha = 0): string {
  const clean = (hex || '#FFFFFF').replace('#', '').padEnd(6, 'F').slice(0, 6);
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  // SSA uses decimal BGR (or signed 32-bit int with alpha in top byte)
  const val = ((alpha & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
  return String(val >>> 0);
}

function ssaColorToHex(raw: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.startsWith('&H') || trimmed.startsWith('&h')) {
    const hex = trimmed.replace(/^&[hH]/, '').replace(/&$/, '').padStart(8, '0').slice(-6);
    const b = hex.slice(0, 2);
    const g = hex.slice(2, 4);
    const r = hex.slice(4, 6);
    return `#${r}${g}${b}`.toUpperCase();
  }
  const num = parseInt(trimmed, 10);
  if (!Number.isFinite(num)) return '#FFFFFF';
  const r = num & 0xff;
  const g = (num >> 8) & 0xff;
  const b = (num >> 16) & 0xff;
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

function needsDropFrame(fpsVal: number): boolean {
  return Math.abs(fpsVal - 29.97) < 0.05 || Math.abs(fpsVal - 59.94) < 0.05;
}

function makeFramerate(fpsVal: number): Framerate {
  const safe = fpsVal > 0 ? fpsVal : 23.976;
  return Framerate.fromFps(safe, needsDropFrame(safe));
}

function formatSmpteTimecode(ms: number, fps: Framerate, sep = ':'): string {
  return fps.toSmpte(Math.max(0, Math.round(ms)), sep);
}

function parseSmpteToMs(tc: string, fps: Framerate): number {
  const normalized = tc.trim().replace(/[;.,]/g, ':');
  return fps.fromSmpte(normalized, ':');
}

function prepareCleanEvents(subtitles: Subtitle[]): Subtitle[] {
  return [...subtitles].sort((a, b) => a.start - b.start || a.end - b.end);
}

function makeSub(
  index: number,
  startSec: number,
  endSec: number,
  text: string,
  style = 'Default',
  actor = ''
): Subtitle {
  return {
    id: `imp_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    index,
    start: Math.max(0, Number(startSec.toFixed(3))),
    end: Math.max(Math.max(0, startSec) + 0.01, Number(endSec.toFixed(3))),
    text,
    style,
    layer: 0,
    marginL: 0,
    marginR: 0,
    marginV: 0,
    effect: '',
    actor,
  };
}

// ---------- 1. SSA v4.00 (subtitle_format_ssa.cpp) ----------
export function exportSSA(
  header: string,
  styles: ASSStyle[],
  subtitles: Subtitle[],
  playResX = 1280,
  playResY = 720
): string {
  const lines: string[] = [];
  lines.push('[Script Info]');
  lines.push('; Script generated by Remix AFX Studio (Aegisub SSA v4.00 exporter)');
  const headerLines = (header || '').split(/\r?\n/).filter(Boolean);
  let sawType = false;
  let sawResX = false;
  let sawResY = false;
  for (const h of headerLines) {
    if (/^\[script info\]/i.test(h.trim()) || h.trim().startsWith(';')) continue;
    if (/^scripttype:/i.test(h.trim())) {
      lines.push('ScriptType: v4.00');
      sawType = true;
    } else if (/^playresx:/i.test(h.trim())) {
      lines.push(`PlayResX: ${playResX}`);
      sawResX = true;
    } else if (/^playresy:/i.test(h.trim())) {
      lines.push(`PlayResY: ${playResY}`);
      sawResY = true;
    } else {
      lines.push(h);
    }
  }
  if (!sawType) lines.push('ScriptType: v4.00');
  if (!sawResX) lines.push(`PlayResX: ${playResX}`);
  if (!sawResY) lines.push(`PlayResY: ${playResY}`);

  lines.push('');
  lines.push('[V4 Styles]');
  lines.push(
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, TertiaryColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, AlphaLevel, Encoding'
  );
  for (const s of styles) {
    lines.push(
      `Style: ${replaceCommas(s.name)},${replaceCommas(s.fontName)},${s.fontSize},${hexAlphaToSsaColor(s.primaryColor, s.primaryAlpha)},${hexAlphaToSsaColor(s.secondaryColor, s.secondaryAlpha)},0,${hexAlphaToSsaColor(s.backColor, s.backAlpha)},${s.bold ? -1 : 0},${s.italic ? -1 : 0},${s.borderStyle},${s.outline},${s.shadow},${assAlignToSsa(s.alignment)},${s.marginL},${s.marginR},${s.marginV},0,${s.encoding ?? 1}`
    );
  }

  lines.push('');
  lines.push('[Events]');
  lines.push('Format: Marked, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text');
  for (const sub of subtitles) {
    const startStr = formatAssTimeMs(sub.start * 1000);
    const endStr = formatAssTimeMs(sub.end * 1000);
    lines.push(
      `Dialogue: Marked=0,${startStr},${endStr},${replaceCommas(sub.style || 'Default')},${replaceCommas(sub.actor || '')},${sub.marginL || 0},${sub.marginR || 0},${sub.marginV || 0},${replaceCommas(sub.effect || '')},${stripNewlines(sub.text)}`
    );
  }

  return lines.join('\r\n');
}

export function importSSA(content: string): {
  subtitles: Subtitle[];
  styles: ASSStyle[];
  playResX?: number;
  playResY?: number;
} {
  const lines = content.split(/\r?\n/);
  const subtitles: Subtitle[] = [];
  const styles: ASSStyle[] = [];
  let section = '';
  let playResX: number | undefined;
  let playResY: number | undefined;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith(';')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.toLowerCase();
      continue;
    }
    if (section === '[script info]') {
      const rx = line.match(/^PlayResX:\s*(\d+)/i);
      const ry = line.match(/^PlayResY:\s*(\d+)/i);
      if (rx) playResX = parseInt(rx[1], 10);
      if (ry) playResY = parseInt(ry[1], 10);
    } else if (section === '[v4 styles]' && /^style:/i.test(line)) {
      const p = line.slice(6).split(',');
      if (p.length >= 18) {
        styles.push({
          name: p[0].trim(),
          fontName: p[1].trim(),
          fontSize: parseFloat(p[2]) || 36,
          primaryColor: ssaColorToHex(p[3]),
          primaryAlpha: 0,
          secondaryColor: ssaColorToHex(p[4]),
          secondaryAlpha: 0,
          outlineColor: '#000000',
          outlineAlpha: 0,
          backColor: ssaColorToHex(p[6]),
          backAlpha: 0,
          bold: parseInt(p[7], 10) !== 0,
          italic: parseInt(p[8], 10) !== 0,
          underline: false,
          strikeout: false,
          scaleX: 100,
          scaleY: 100,
          spacing: 0,
          angle: 0,
          borderStyle: parseInt(p[9], 10) || 1,
          outline: parseFloat(p[10]) || 2,
          shadow: parseFloat(p[11]) || 1,
          alignment: ssaAlignToAss(parseInt(p[12], 10) || 2),
          marginL: parseInt(p[13], 10) || 20,
          marginR: parseInt(p[14], 10) || 20,
          marginV: parseInt(p[15], 10) || 20,
          encoding: parseInt(p[17], 10) || 1,
        });
      }
    } else if (section === '[events]' && /^dialogue:/i.test(line)) {
      const rest = line.slice(9).trim();
      const parts: string[] = [];
      let cur = 0;
      for (let i = 0; i < 9; i++) {
        const idx = rest.indexOf(',', cur);
        if (idx === -1) break;
        parts.push(rest.slice(cur, idx));
        cur = idx + 1;
      }
      parts.push(rest.slice(cur));
      if (parts.length >= 10) {
        const startMs = parseAssTimeMs(parts[1].trim());
        const endMs = parseAssTimeMs(parts[2].trim());
        const sub = makeSub(
          subtitles.length + 1,
          startMs / 1000,
          endMs / 1000,
          parts[9],
          parts[3].trim() || 'Default',
          parts[4].trim()
        );
        sub.marginL = parseInt(parts[5], 10) || 0;
        sub.marginR = parseInt(parts[6], 10) || 0;
        sub.marginV = parseInt(parts[7], 10) || 0;
        sub.effect = parts[8].trim();
        subtitles.push(sub);
      }
    }
  }
  return { subtitles, styles, playResX, playResY };
}

// ---------- 2. MicroDVD .sub (subtitle_format_microdvd.cpp) ----------
export function exportMicroDVD(subtitles: Subtitle[], fpsVal = 23.976): string {
  const fps = makeFramerate(fpsVal);
  const events = prepareCleanEvents(subtitles);
  const out: string[] = [`{1}{1}${fps.fps().toFixed(6)}`];
  for (const sub of events) {
    const f1 = fps.frameAtTime(Math.max(0, sub.start * 1000));
    const f2 = Math.max(f1 + 1, fps.frameAtTime(Math.max(0, sub.end * 1000)));
    const text = assLinebreaksTo(stripAssTags(sub.text), '|').replace(/\r?\n/g, '|');
    out.push(`{${f1}}{${f2}}${text}`);
  }
  return out.join('\r\n');
}

export function importMicroDVD(content: string, fallbackFps = 23.976): { subtitles: Subtitle[]; detectedFps: number } {
  const lineRegex = /^[{[](\d+)[}\]][{[](\d+)[}\]](.*)$/;
  let fpsVal = fallbackFps > 0 ? fallbackFps : 23.976;
  let fps = makeFramerate(fpsVal);
  let isFirst = true;
  const subtitles: Subtitle[] = [];

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    const match = line.match(lineRegex);
    if (!match) continue;
    let text = match[3];
    if (isFirst) {
      isFirst = false;
      const maybeFps = parseFloat(text.trim());
      if (Number.isFinite(maybeFps) && maybeFps > 1 && maybeFps < 240 && /^[\d.]+$/.test(text.trim())) {
        fpsVal = maybeFps;
        fps = makeFramerate(fpsVal);
        continue;
      }
    }
    const f1 = parseInt(match[1], 10);
    const f2 = parseInt(match[2], 10);
    text = text.replace(/\|/g, '\\N');
    subtitles.push(makeSub(subtitles.length + 1, fps.timeAtFrame(f1) / 1000, fps.timeAtFrame(f2) / 1000, text));
  }
  return { subtitles, detectedFps: fpsVal };
}

// ---------- 3. MPEG-4 Timed Text .ttxt (subtitle_format_ttxt.cpp) ----------
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function padAssMs(ms: number): string {
  return '0' + formatAssTimeMs(ms, true);
}

export function exportTTXT(subtitles: Subtitle[], width = 400, height = 60, defaultDurationMs = 2000): string {
  const events = prepareCleanEvents(subtitles);
  const out: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<TextStream version="1.1">',
    `  <TextStreamHeader width="${width}" height="${height}" layer="0" translation_x="0" translation_y="0">`,
    '    <TextSampleDescription horizontalJustification="center" verticalJustification="bottom" backColor="0 0 0 0" verticalText="no" fillTextRegion="no" continuousKaraoke="no" scroll="None">',
    '      <FontTable>',
    '        <FontTableEntry fontName="Sans" fontID="1"/>',
    '      </FontTable>',
    `      <TextBox top="0" left="0" bottom="${height}" right="${width}"/>`,
    '      <Style styles="Normal" fontID="1" fontSize="18" color="ff ff ff ff"/>',
    '    </TextSampleDescription>',
    '  </TextStreamHeader>',
  ];

  let prevEndMs = -1;
  for (const sub of events) {
    const startMs = Math.max(0, Math.round(sub.start * 1000));
    const endMs = Math.max(startMs + 10, Math.round(sub.end * 1000));
    if (prevEndMs >= 0 && Math.abs(prevEndMs - startMs) > 5) {
      out.push(`  <TextSample sampleTime="${padAssMs(prevEndMs)}" xml:space="preserve"></TextSample>`);
    }
    const body = escapeXml(assLinebreaksTo(stripAssTags(sub.text), '\r\n'));
    out.push(`  <TextSample sampleTime="${padAssMs(startMs)}" xml:space="preserve">${body}</TextSample>`);
    prevEndMs = endMs;
  }

  const lastMs = prevEndMs >= 0 ? prevEndMs : 0;
  out.push(`  <TextSample sampleTime="${padAssMs(lastMs)}" xml:space="preserve"></TextSample>`);
  out.push(`  <TextSample sampleTime="${padAssMs(lastMs + defaultDurationMs)}" xml:space="preserve"></TextSample>`);
  out.push('</TextStream>');
  return out.join('\r\n');
}

export function importTTXT(xmlContent: string): Subtitle[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlContent, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.tagName !== 'TextStream') {
    throw new Error('Invalid TTXT XML: missing <TextStream> root node.');
  }
  const verStr = root.getAttribute('version') || '1.1';
  const version = verStr === '1.0' ? 0 : 1;
  const samples = Array.from(root.getElementsByTagName('TextSample'));
  const subtitles: Subtitle[] = [];
  let prev: Subtitle | null = null;

  for (const node of samples) {
    const timeStr = node.getAttribute('sampleTime') || '00:00:00.000';
    const timeSec = parseAssTimeMs(timeStr) / 1000;
    if (prev) prev.end = Math.max(prev.start + 0.01, Number(timeSec.toFixed(3)));

    let text = '';
    if (version === 0) {
      const raw = node.getAttribute('text') || '';
      let inside = false;
      let first = true;
      for (const ch of raw) {
        if (ch === "'") {
          if (!inside && !first) text += '\\N';
          first = false;
          inside = !inside;
        } else if (inside) {
          text += ch;
        }
      }
    } else {
      text = (node.textContent || '').replace(/\r/g, '').replace(/\n/g, '\\N');
    }

    if (!text.trim()) {
      prev = null;
      continue;
    }
    const sub = makeSub(subtitles.length + 1, timeSec, timeSec + 2, text);
    subtitles.push(sub);
    prev = sub;
  }

  return subtitles;
}

// ---------- 4. TranStation (subtitle_format_transtation.cpp) ----------
export function exportTranStation(
  subtitles: Subtitle[],
  styles: ASSStyle[],
  fpsVal = 29.97
): string {
  const fps = makeFramerate(fpsVal);
  const events = prepareCleanEvents(subtitles);
  const styleMap = new Map(styles.map((s) => [s.name.toLowerCase(), s]));
  const blocks: string[] = [];

  for (let i = 0; i < events.length; i++) {
    const cur = events[i];
    const next = events[i + 1];
    const style = styleMap.get((cur.style || 'Default').toLowerCase());
    const align = style?.alignment ?? 2;
    let valign = 0;
    if (align >= 4) valign = 4;
    if (align >= 7) valign = 9;
    let halign = ' ';
    if (align === 1 || align === 4 || align === 7) halign = 'L';
    if (align === 3 || align === 6 || align === 9) halign = 'R';
    let type = style?.italic ? 'I' : 'N';
    if (cur.text.includes('\\i1')) type = 'I';

    let endMs = Math.max(0, Math.round(cur.end * 1000));
    const nextStartMs = next ? Math.max(0, Math.round(next.start * 1000)) : -1;
    if (nextStartMs > 0 && Math.abs(endMs - nextStartMs) <= 10) {
      const endFrame = Math.max(0, fps.frameAtTime(endMs) - 1);
      endMs = fps.timeAtFrame(endFrame);
    }

    const header = `SUB[${valign}${halign}${type} ${formatSmpteTimecode(cur.start * 1000, fps)}>${formatSmpteTimecode(endMs, fps)}]`;
    const body = assLinebreaksTo(stripAssTags(cur.text), '\r\n');
    blocks.push(`${header}\r\n${body}`);
  }
  blocks.push('SUB[');
  return blocks.join('\r\n\r\n');
}

export function importTranStation(content: string, fpsVal = 29.97): Subtitle[] {
  const fps = makeFramerate(fpsVal);
  const re = /SUB\[\s*\d?\s*[LR]?\s*([NI])?\s+(\d{2}:\d{2}:\d{2}[:;]\d{2})>(\d{2}:\d{2}:\d{2}[:;]\d{2})\s*\]([\s\S]*?)(?=SUB\[|$)/gi;
  const subtitles: Subtitle[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const isItalic = (m[1] || '').toUpperCase() === 'I';
    const startSec = parseSmpteToMs(m[2], fps) / 1000;
    const endSec = parseSmpteToMs(m[3], fps) / 1000;
    const body = m[4].trim().replace(/\r?\n/g, '\\N');
    if (!body) continue;
    subtitles.push(makeSub(subtitles.length + 1, startSec, endSec, isItalic ? `{\\i1}${body}{\\i0}` : body));
  }
  return subtitles;
}

// ---------- 5. Adobe Encore (subtitle_format_encore.cpp) ----------
export function exportEncore(subtitles: Subtitle[], fpsVal = 29.97): string {
  const fps = makeFramerate(fpsVal);
  const sep = fps.drop ? ';' : ':';
  const events = prepareCleanEvents(subtitles);
  return events
    .map((cur, i) => {
      const startTc = formatSmpteTimecode(cur.start * 1000, fps, sep);
      const endTc = formatSmpteTimecode(cur.end * 1000, fps, sep);
      const body = assLinebreaksTo(stripAssTags(cur.text), '\r\n');
      return `${i + 1} ${startTc} ${endTc} ${body}`;
    })
    .join('\r\n');
}

export function importEncore(content: string, fpsVal = 29.97): Subtitle[] {
  const fps = makeFramerate(fpsVal);
  const lines = content.split(/\r?\n/);
  const subtitles: Subtitle[] = [];
  let current: Subtitle | null = null;
  for (const raw of lines) {
    const m = raw.match(/^\s*\d+\s+(\d{2}:\d{2}:\d{2}[:;]\d{2})\s+(\d{2}:\d{2}:\d{2}[:;]\d{2})\s+(.*)$/);
    if (m) {
      if (current) subtitles.push(current);
      current = makeSub(
        subtitles.length + 1,
        parseSmpteToMs(m[1], fps) / 1000,
        parseSmpteToMs(m[2], fps) / 1000,
        m[3].trim()
      );
    } else if (current && raw.trim()) {
      current.text += `\\N${raw.trim()}`;
    }
  }
  if (current) subtitles.push(current);
  return subtitles;
}

// ---------- 6. EBU Tech 3264 binary .stl (subtitle_format_ebu3264.cpp) ----------
export interface Ebu3264Options {
  fps?: number; // 25 (PAL) or 30 (NTSC)
  programmeTitle?: string;
  episodeTitle?: string;
  languageCode?: string; // e.g. '09' English
  maxCharsPerRow?: number;
}

function writeAsciiPadded(target: Uint8Array, offset: number, length: number, value: string): void {
  target.fill(0x20, offset, offset + length);
  for (let i = 0; i < Math.min(length, value.length); i++) {
    target[offset + i] = value.charCodeAt(i) & 0x7f;
  }
}

function msToEbuTimecode(ms: number, fps: number): [number, number, number, number] {
  const clamped = Math.max(0, Math.round(ms));
  const tb = fps === 30 ? 30 : 25;
  const totalFrames = Math.floor((clamped * tb) / 1000);
  const ff = totalFrames % tb;
  const totalSec = Math.floor(totalFrames / tb);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600) % 24;
  return [hh, mm, ss, ff];
}

export function exportEBU3264(
  subtitles: Subtitle[],
  styles: ASSStyle[],
  opts: Ebu3264Options = {}
): Uint8Array {
  const fpsNum = opts.fps === 30 || Math.round(opts.fps || 25) === 30 ? 30 : 25;
  const events = prepareCleanEvents(subtitles);
  const styleMap = new Map(styles.map((s) => [s.name.toLowerCase(), s]));
  const totalBytes = 1024 + events.length * 128;
  const buf = new Uint8Array(totalBytes);

  // GSI Block (1024 bytes)
  writeAsciiPadded(buf, 0, 3, '850'); // Code page number (Multilingual)
  writeAsciiPadded(buf, 3, 8, fpsNum === 30 ? 'STL30.01' : 'STL25.01');
  buf[11] = 0x30; // DSC: Open subtitling
  writeAsciiPadded(buf, 12, 2, '00'); // CCT: Latin
  writeAsciiPadded(buf, 14, 2, opts.languageCode || '09');
  writeAsciiPadded(buf, 16, 32, opts.programmeTitle || 'Remix AFX Studio');
  writeAsciiPadded(buf, 48, 32, opts.episodeTitle || 'Episode');
  const now = new Date();
  const dateStr = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  writeAsciiPadded(buf, 224, 6, dateStr);
  writeAsciiPadded(buf, 230, 6, dateStr);
  writeAsciiPadded(buf, 236, 2, '01');
  writeAsciiPadded(buf, 238, 5, String(events.length).padStart(5, '0'));
  writeAsciiPadded(buf, 243, 5, String(events.length).padStart(5, '0'));
  writeAsciiPadded(buf, 248, 3, '001');
  writeAsciiPadded(buf, 251, 2, String(opts.maxCharsPerRow || 40).padStart(2, '0'));
  writeAsciiPadded(buf, 253, 2, '23');
  buf[255] = 0x31; // TCS: Intended for use
  writeAsciiPadded(buf, 256, 8, '00000000');
  const firstIn = events.length > 0 ? msToEbuTimecode(events[0].start * 1000, fpsNum) : [0, 0, 0, 0];
  writeAsciiPadded(buf, 264, 8, firstIn.map((n) => String(n).padStart(2, '0')).join(''));
  buf[272] = 0x31; // TND
  buf[273] = 0x31; // DSN

  // TTI Blocks (128 bytes each)
  const encoder = new TextEncoder();
  events.forEach((sub, idx) => {
    const off = 1024 + idx * 128;
    const style = styleMap.get((sub.style || 'Default').toLowerCase());
    const align = style?.alignment ?? 2;
    const jc = ((align - 1) % 3) + 1; // 1=L, 2=C, 3=R
    const vpos = align >= 7 ? 2 : align >= 4 ? 12 : 22;
    const [ih, im, is, iff] = msToEbuTimecode(sub.start * 1000, fpsNum);
    const [oh, om, os, offF] = msToEbuTimecode(sub.end * 1000, fpsNum);
    const sn = idx + 1;

    buf[off + 0] = 0; // SGN
    buf[off + 1] = sn & 0xff;
    buf[off + 2] = (sn >> 8) & 0xff;
    buf[off + 3] = 0xff; // EBN: final block
    buf[off + 4] = 0; // CS: Not cumulative
    buf[off + 5] = ih;
    buf[off + 6] = im;
    buf[off + 7] = is;
    buf[off + 8] = iff;
    buf[off + 9] = oh;
    buf[off + 10] = om;
    buf[off + 11] = os;
    buf[off + 12] = offF;
    buf[off + 13] = vpos;
    buf[off + 14] = jc;
    buf[off + 15] = 0; // CF: dialogue

    buf.fill(0x8f, off + 16, off + 128); // unused space padding
    // Convert basic ASS italic/underline tags to EBU Tech 3264 control bytes before stripping remaining tags
    const withEbuTags = sub.text
      .replace(/\{\\i1\}/gi, '\u0001')
      .replace(/\{\\i0\}/gi, '\u0002')
      .replace(/\{\\u1\}/gi, '\u0003')
      .replace(/\{\\u0\}/gi, '\u0004');
    const cleanText = stripAssTags(withEbuTags).replace(/\\N/gi, '\n');
    const bytes: number[] = [];
    for (const ch of cleanText) {
      if (ch === '\n') {
        bytes.push(0x8a);
      } else if (ch === '\u0001') {
        bytes.push(0x81); // Start italic
      } else if (ch === '\u0002') {
        bytes.push(0x80); // End italic
      } else if (ch === '\u0003') {
        bytes.push(0x83); // Start underline
      } else if (ch === '\u0004') {
        bytes.push(0x82); // End underline
      } else {
        const enc = encoder.encode(ch);
        for (const b of enc) {
          if (b < 0x80) bytes.push(b);
          else bytes.push(0x3f); // '?' fallback for non-ASCII in basic STL table
        }
      }
      if (bytes.length >= 112) break;
    }
    buf.set(bytes.slice(0, 112), off + 16);
  });

  return buf;
}

export function importEBU3264(buffer: ArrayBuffer): { subtitles: Subtitle[]; fps: number; title: string } {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 1024 + 128) {
    throw new Error('Invalid EBU-3264 (.stl) file: too short.');
  }
  const dfc = new TextDecoder('ascii').decode(bytes.slice(3, 11));
  const fps = dfc.includes('30') ? 30 : 25;
  const title = new TextDecoder('ascii').decode(bytes.slice(16, 48)).trim();
  const blockCount = Math.floor((bytes.length - 1024) / 128);
  const subtitles: Subtitle[] = [];

  for (let i = 0; i < blockCount; i++) {
    const off = 1024 + i * 128;
    const cf = bytes[off + 15];
    if (cf !== 0) continue; // skip comment blocks
    const ih = bytes[off + 5], im = bytes[off + 6], is = bytes[off + 7], iff = bytes[off + 8];
    const oh = bytes[off + 9], om = bytes[off + 10], os = bytes[off + 11], offF = bytes[off + 12];
    const startSec = ih * 3600 + im * 60 + is + iff / fps;
    const endSec = oh * 3600 + om * 60 + os + offF / fps;

    let text = '';
    for (let j = 0; j < 112; j++) {
      const b = bytes[off + 16 + j];
      if (b === 0x8f) break;
      if (b === 0x8a) text += '\\N';
      else if (b === 0x81) text += '{\\i1}';
      else if (b === 0x80) text += '{\\i0}';
      else if (b === 0x83) text += '{\\u1}';
      else if (b === 0x82) text += '{\\u0}';
      else if (b >= 0x20 && b < 0x80) text += String.fromCharCode(b);
    }
    if (text.trim()) {
      subtitles.push(makeSub(subtitles.length + 1, startSec, endSec, text.trim()));
    }
  }
  return { subtitles, fps, title };
}

// ---------- 7. Plain Text (subtitle_format_txt.cpp) ----------
export function exportPlainText(subtitles: Subtitle[], includeActors = true, stripTags = true): string {
  return subtitles
    .map((sub) => {
      const body = (stripTags ? stripAssTags(sub.text) : sub.text).replace(/\\N/gi, ' ');
      return includeActors && sub.actor ? `${sub.actor}: ${body}` : body;
    })
    .join('\r\n');
}

export function importPlainText(content: string, lineDurationSec = 2.5): Subtitle[] {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.map((line, i) => {
    const colon = line.match(/^([^:]{1,28}):\s+(.*)$/);
    const actor = colon ? colon[1].trim() : '';
    const text = colon ? colon[2].trim() : line;
    return makeSub(i + 1, i * lineDurationSec, (i + 1) * lineDurationSec, text, 'Default', actor);
  });
}

// ---------- 8. WebVTT (.vtt) ----------
function formatVttTimeMs(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const rem = clamped % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

export function exportWebVTT(subtitles: Subtitle[], stripTags = false): string {
  const events = prepareCleanEvents(subtitles);
  const out: string[] = ['WEBVTT', ''];
  events.forEach((sub, i) => {
    const start = formatVttTimeMs(sub.start * 1000);
    const end = formatVttTimeMs(Math.max(sub.start + 0.05, sub.end) * 1000);
    let body = sub.text;
    if (stripTags) {
      body = stripAssTags(body);
    } else {
      body = body
        .replace(/\{\\i1\}/gi, '<i>')
        .replace(/\{\\i0\}/gi, '</i>')
        .replace(/\{\\b1\}/gi, '<b>')
        .replace(/\{\\b0\}/gi, '</b>')
        .replace(/\{\\u1\}/gi, '<u>')
        .replace(/\{\\u0\}/gi, '</u>');
      body = stripAssTags(body);
    }
    body = assLinebreaksTo(body, '\n');
    out.push(`${i + 1}`);
    out.push(`${start} --> ${end}`);
    out.push(body);
    out.push('');
  });
  return out.join('\r\n');
}

export function importWebVTT(content: string): Subtitle[] {
  const blocks = content.replace(/^WEBVTT[^\n]*\n*/i, '').split(/\r?\n\r?\n/);
  const subtitles: Subtitle[] = [];
  const timeRe = /(\d{1,2}:)?(\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{1,2}:)?(\d{2}:\d{2}\.\d{3})/;
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => timeRe.test(l));
    if (timeIdx === -1) continue;
    const m = lines[timeIdx].match(timeRe);
    if (!m) continue;
    const startStr = `${m[1] || '00:'}${m[2]}`;
    const endStr = `${m[3] || '00:'}${m[4]}`;
    const startSec = parseAssTimeMs(startStr) / 1000;
    const endSec = parseAssTimeMs(endStr) / 1000;
    const body = lines
      .slice(timeIdx + 1)
      .join('\\N')
      .replace(/<i>/gi, '{\\i1}')
      .replace(/<\/i>/gi, '{\\i0}')
      .replace(/<b>/gi, '{\\b1}')
      .replace(/<\/b>/gi, '{\\b0}')
      .replace(/<u>/gi, '{\\u1}')
      .replace(/<\/u>/gi, '{\\u0}')
      .replace(/<[^>]+>/g, '');
    if (body.trim()) {
      subtitles.push(makeSub(subtitles.length + 1, startSec, endSec, body));
    }
  }
  return subtitles;
}

export function downloadFormatArtifact(
  filename: string,
  payload: string | Uint8Array,
  mimeType: string
): void {
  const blobPart: BlobPart =
    typeof payload === 'string'
      ? payload
      : new Uint8Array(payload).buffer;
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
