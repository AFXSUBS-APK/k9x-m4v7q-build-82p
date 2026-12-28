/**
 * Subtitle Utilities for ASS and SRT formats
 */

export interface ASSStyle {
  name: string;
  fontName: string;
  fontSize: number;
  primaryColor: string;
  primaryAlpha: number;
  secondaryColor: string;
  secondaryAlpha: number;
  outlineColor: string;
  outlineAlpha: number;
  backColor: string;
  backAlpha: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeout: boolean;
  scaleX: number;
  scaleY: number;
  spacing: number;
  angle: number;
  borderStyle: number;
  outline: number;
  shadow: number;
  alignment: number;
  marginL: number;
  marginR: number;
  marginV: number;
  encoding: number;
}

export interface Subtitle {
  id: string;
  index: number;
  start: number; // in seconds
  end: number;   // in seconds
  text: string;
  style: string;
  layer: number;
  marginL: number;
  marginR: number;
  marginV: number;
  effect: string;
  actor?: string;
  gender?: 'male' | 'female' | 'other';
  originalText?: string;
  sourceText?: string;
}

export interface Project {
  id: string;
  name: string;
  lastModified: number;
  createdAt?: number;
  subtitleCount: number;
  readyCount: number;
}

export interface ASSTagAnimation {
  start: number; // relative to subtitle start in ms
  end: number;   // relative to subtitle start in ms
  accel: number;
  tags: string;
}

export interface ParsedText {
  text: string;
  styles: {
    fontSize?: number;
    fontName?: string;
    primaryColor?: string;
    secondaryColor?: string;
    outlineColor?: string;
    backColor?: string;
    primaryAlpha?: number;
    secondaryAlpha?: number;
    outlineAlpha?: number;
    backAlpha?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikeout?: boolean;
    position?: { x: number; y: number };
    move?: { x1: number; y1: number; x2: number; y2: number; t1?: number; t2?: number };
    org?: { x: number; y: number };
    alignment?: number;
    spacing?: number;
    angleZ?: number;
    angleX?: number;
    angleY?: number;
    scaleX?: number;
    scaleY?: number;
    border?: number;
    xBorder?: number;
    yBorder?: number;
    shadow?: number;
    xShadow?: number;
    yShadow?: number;
    blur?: number;
    edgeBlur?: number;
    fade?: { t1: number; t2: number } | { a1: number; a2: number; a3: number; t1: number; t2: number; t3: number; t4: number };
    animations?: ASSTagAnimation[];
    clip?: { x1: number; y1: number; x2: number; y2: number; inverse: boolean };
  };
  segments?: { text: string; styles: any }[];
}

export function parseASSTags(text: string, wrapStyle: number = 0): ParsedText {
  const styles: any = {};

  const parseColor = (bgr: string) => {
    const r = bgr.substring(4, 6);
    const g = bgr.substring(2, 4);
    const b = bgr.substring(0, 2);
    return `#${r}${g}${b}`;
  };

  const parseAlpha = (hex: string) => {
    return 1 - (parseInt(hex, 16) / 255);
  };

  // Convert \h to non-breaking spaces before any other tag parsing
  text = text.replace(/\\h/g, '\u00A0');

  // Replace \N and \n properly
  text = text.replace(/\\N/g, '\n');
  text = text.replace(/\\[Nn]/g, (match) => {
    if (match === '\\n') {
      return wrapStyle === 2 ? '\n' : ' ';
    }
    return '\n'; // \N is always newline, but we already handled it above for safety just in case. Wait, regex covers both.
  });

  // Since we replaced \N and \n before tags, they might affect things if they are inside {}, but Aegisub specification says they are outside tags only. However doing it before {} parsing avoids issues.


  // Extract all tags inside {} - improved to handle nested/malformed blocks
  const tagBlocks: string[] = [];
  let depth = 0;
  let currentBlock = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) currentBlock = "";
      depth++;
      currentBlock += text[i];
    } else if (text[i] === '}') {
      if (depth > 0) {
        currentBlock += text[i];
        depth--;
        if (depth === 0) tagBlocks.push(currentBlock);
      }
    } else if (depth > 0) {
      currentBlock += text[i];
    }
  }
  // Handle unclosed block at end
  if (depth > 0) tagBlocks.push(currentBlock + '}');

  tagBlocks.forEach(block => {
    let content = block.slice(1, -1);
    
    // Animations \t(start,end,accel,tags)
    const tMatches = [...content.matchAll(/\\t\s*\((?:\s*(\d+)\s*,\s*(\d+)\s*,\s*)?(?:\s*([\d.]+)\s*,\s*)?([^)]*)\)?/g)];
    for (const tMatch of tMatches) {
      if (!styles.animations) styles.animations = [];
      styles.animations.push({
        start: tMatch[1] ? parseInt(tMatch[1]) : 0,
        end: tMatch[2] ? parseInt(tMatch[2]) : 0,
        accel: tMatch[3] ? parseFloat(tMatch[3]) : 1,
        tags: tMatch[4] ? tMatch[4].trim() : ''
      });
    }

    // Strip out \t tags completely before parsing static attributes
    content = content.replace(/\\t\s*\((?:\s*(\d+)\s*,\s*(\d+)\s*,\s*)?(?:\s*([\d.]+)\s*,\s*)?([^)]*)\)?/g, '');
    
    // Position \pos(x,y)
    const posMatch = content.match(/\\pos\s*\(([\d.-]+)\s*,\s*([\d.-]+)\s*\)?/);
    if (posMatch) styles.position = { x: parseFloat(posMatch[1]), y: parseFloat(posMatch[2]) };

    // Move \move(x1,y1,x2,y2,t1,t2)
    const moveMatch = content.match(/\\move\s*\(([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)(?:\s*,\s*(\d+)\s*,\s*(\d+))?\s*\)?/);
    if (moveMatch) {
      styles.move = {
        x1: parseFloat(moveMatch[1]), y1: parseFloat(moveMatch[2]),
        x2: parseFloat(moveMatch[3]), y2: parseFloat(moveMatch[4]),
        t1: moveMatch[5] ? parseInt(moveMatch[5]) : undefined,
        t2: moveMatch[6] ? parseInt(moveMatch[6]) : undefined
      };
    }

    // Origin \org(x,y)
    const orgMatch = content.match(/\\org\s*\(([\d.-]+)\s*,\s*([\d.-]+)\s*\)?/);
    if (orgMatch) styles.org = { x: parseFloat(orgMatch[1]), y: parseFloat(orgMatch[2]) };

    // Font size \fs<size>
    const fsMatch = content.match(/\\fs(\d+)/);
    if (fsMatch) styles.fontSize = parseInt(fsMatch[1]);

    // Font name \fn<name>
    const fnMatch = content.match(/\\fn([^\\}]+)/);
    if (fnMatch) styles.fontName = fnMatch[1].trim();

    // Spacing \fsp<n>
    const fspMatch = content.match(/\\fsp([\d.-]+)/);
    if (fspMatch) styles.spacing = parseFloat(fspMatch[1]);

    // Alignment \an<n>
    const anMatches = [...content.matchAll(/\\an([1-9])/g)];
    if (anMatches.length > 0) {
      styles.alignment = parseInt(anMatches[anMatches.length - 1][1]);
    }

    // Colors
    const c1Match = content.match(/\\(?:1)?c&H([0-9A-Fa-f]{6})&?/);
    if (c1Match) styles.primaryColor = parseColor(c1Match[1]);
    const c2Match = content.match(/\\2c&H([0-9A-Fa-f]{6})&?/);
    if (c2Match) styles.secondaryColor = parseColor(c2Match[1]);
    const c3Match = content.match(/\\[39]c&H([0-9A-Fa-f]{6})&?/);
    if (c3Match) styles.outlineColor = parseColor(c3Match[1]);
    const c4Match = content.match(/\\4c&H([0-9A-Fa-f]{6})&?/);
    if (c4Match) styles.backColor = parseColor(c4Match[1]);

    // Alpha
    const alphaMatches = [...content.matchAll(/\\alpha&H([0-9A-Fa-f]{2})&?/g)];
    if (alphaMatches.length > 0) {
      const alpha = parseAlpha(alphaMatches[alphaMatches.length - 1][1]);
      styles.primaryAlpha = alpha;
      styles.secondaryAlpha = alpha;
      styles.outlineAlpha = alpha;
      styles.backAlpha = alpha;
    }
    const a1Matches = [...content.matchAll(/\\1a&H([0-9A-Fa-f]{2})&?/g)];
    if (a1Matches.length > 0) styles.primaryAlpha = parseAlpha(a1Matches[a1Matches.length - 1][1]);
    const a2Matches = [...content.matchAll(/\\2a&H([0-9A-Fa-f]{2})&?/g)];
    if (a2Matches.length > 0) styles.secondaryAlpha = parseAlpha(a2Matches[a2Matches.length - 1][1]);
    const a3Matches = [...content.matchAll(/\\3a&H([0-9A-Fa-f]{2})&?/g)];
    if (a3Matches.length > 0) styles.outlineAlpha = parseAlpha(a3Matches[a3Matches.length - 1][1]);
    const a4Matches = [...content.matchAll(/\\4a&H([0-9A-Fa-f]{2})&?/g)];
    if (a4Matches.length > 0) styles.backAlpha = parseAlpha(a4Matches[a4Matches.length - 1][1]);

    // Bold, Italic, Underline, Strikeout
    if (content.includes('\\b1')) styles.bold = true;
    else if (content.includes('\\b0')) styles.bold = false;
    if (content.includes('\\i1')) styles.italic = true;
    else if (content.includes('\\i0')) styles.italic = false;
    if (content.includes('\\u1')) styles.underline = true;
    else if (content.includes('\\u0')) styles.underline = false;
    if (content.includes('\\s1')) styles.strikeout = true;
    else if (content.includes('\\s0')) styles.strikeout = false;

    // Rotations
    const frzMatch = content.match(/\\frz([\d.-]+)/);
    if (frzMatch) styles.angleZ = parseFloat(frzMatch[1]);
    const frxMatch = content.match(/\\frx([\d.-]+)/);
    if (frxMatch) styles.angleX = parseFloat(frxMatch[1]);
    const fryMatch = content.match(/\\fry([\d.-]+)/);
    if (fryMatch) styles.angleY = parseFloat(fryMatch[1]);

    // Scaling
    const fscxMatch = content.match(/\\fscx([\d.-]+)/);
    if (fscxMatch) styles.scaleX = parseFloat(fscxMatch[1]) / 100;
    const fscyMatch = content.match(/\\fscy([\d.-]+)/);
    if (fscyMatch) styles.scaleY = parseFloat(fscyMatch[1]) / 100;

    // Border & Shadow
    const bordMatch = content.match(/\\bord([\d.-]+)/);
    if (bordMatch) styles.border = parseFloat(bordMatch[1]);
    const xbordMatch = content.match(/\\xbord([\d.-]+)/);
    if (xbordMatch) styles.xBorder = parseFloat(xbordMatch[1]);
    const ybordMatch = content.match(/\\ybord([\d.-]+)/);
    if (ybordMatch) styles.yBorder = parseFloat(ybordMatch[1]);
    const shadMatch = content.match(/\\shad([\d.-]+)/);
    if (shadMatch) styles.shadow = parseFloat(shadMatch[1]);
    const xshadMatch = content.match(/\\xshad([\d.-]+)/);
    if (xshadMatch) styles.xShadow = parseFloat(xshadMatch[1]);
    const yshadMatch = content.match(/\\yshad([\d.-]+)/);
    if (yshadMatch) styles.yShadow = parseFloat(yshadMatch[1]);

    // Blur
    const blurMatch = content.match(/\\blur([\d.-]+)/);
    if (blurMatch) styles.blur = parseFloat(blurMatch[1]);
    const beMatch = content.match(/\\be([\d.-]+)/);
    if (beMatch) styles.edgeBlur = parseFloat(beMatch[1]);

    // Fades
    const fadMatch = content.match(/\\fad\((\d+),(\d+)\)/);
    if (fadMatch) styles.fade = { t1: parseInt(fadMatch[1]), t2: parseInt(fadMatch[2]) };
    const fadeMatch = content.match(/\\fade\((\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\)/);
    if (fadeMatch) {
      styles.fade = {
        a1: parseAlpha(fadeMatch[1]), a2: parseAlpha(fadeMatch[2]), a3: parseAlpha(fadeMatch[3]),
        t1: parseInt(fadeMatch[4]), t2: parseInt(fadeMatch[5]), t3: parseInt(fadeMatch[6]), t4: parseInt(fadeMatch[7])
      };
    }

    // Clipping
    const clipMatch = content.match(/\\(i)?clip\((\d+),(\d+),(\d+),(\d+)\)/);
    if (clipMatch) {
      styles.clip = {
        inverse: !!clipMatch[1],
        x1: parseInt(clipMatch[2]), y1: parseInt(clipMatch[3]),
        x2: parseInt(clipMatch[4]), y2: parseInt(clipMatch[5])
      };
    }
  });

  // Clean text from tags but keep \N as newline, and also build segments
  let resultText = "";
  const segments: { text: string; styles: any }[] = [];
  let currentSegmentStyles: any = {};
  let currentTextSegment = "";
  let cumulativeKaraokeMs = 0;

  const flushSegment = () => {
    if (currentTextSegment) {
      segments.push({
        text: currentTextSegment,
        styles: { ...currentSegmentStyles }
      });
      // Karaoke tags apply only to the immediately following text segment
      delete currentSegmentStyles.karaokeStartMs;
      delete currentSegmentStyles.karaokeDurationMs;
      delete currentSegmentStyles.karaokeType;
      currentTextSegment = "";
    }
  };

  let i = 0;
  while (i < text.length) {
    if (text[i] === '{') {
      const closingIndex = text.indexOf('}', i);
      if (closingIndex !== -1) {
        flushSegment();
        const block = text.slice(i + 1, closingIndex);
        
        // Extract inline styles for the incoming segments
        const blockContent = block.replace(/\\t\s*\((?:\s*(\d+)\s*,\s*(\d+)\s*,\s*)?(?:\s*([\d.]+)\s*,\s*)?([^)]*)\)?/g, '');
        
        const c1Matches = [...blockContent.matchAll(/\\(?:1)?c&H([0-9A-Fa-f]{6})&?/g)];
        if (c1Matches.length > 0) currentSegmentStyles.primaryColor = parseColor(c1Matches[c1Matches.length - 1][1]);
        const c2Matches = [...blockContent.matchAll(/\\2c&H([0-9A-Fa-f]{6})&?/g)];
        if (c2Matches.length > 0) currentSegmentStyles.secondaryColor = parseColor(c2Matches[c2Matches.length - 1][1]);
        const c3Matches = [...blockContent.matchAll(/\\[39]c&H([0-9A-Fa-f]{6})&?/g)];
        if (c3Matches.length > 0) currentSegmentStyles.outlineColor = parseColor(c3Matches[c3Matches.length - 1][1]);
        
        const alphaMatchesSeg = [...blockContent.matchAll(/\\alpha&H([0-9A-Fa-f]{2})&?/g)];
        if (alphaMatchesSeg.length > 0) currentSegmentStyles.primaryAlpha = parseAlpha(alphaMatchesSeg[alphaMatchesSeg.length - 1][1]);
        const a1MatchesSeg = [...blockContent.matchAll(/\\1a&H([0-9A-Fa-f]{2})&?/g)];
        if (a1MatchesSeg.length > 0) currentSegmentStyles.primaryAlpha = parseAlpha(a1MatchesSeg[a1MatchesSeg.length - 1][1]);
        
        if (blockContent.includes('\\b1')) currentSegmentStyles.bold = true;
        else if (blockContent.includes('\\b0')) currentSegmentStyles.bold = false;
        if (blockContent.includes('\\i1')) currentSegmentStyles.italic = true;
        else if (blockContent.includes('\\i0')) currentSegmentStyles.italic = false;
        
        const fsMatch = blockContent.match(/\\fs(\d+)/);
        if (fsMatch) currentSegmentStyles.fontSize = parseInt(fsMatch[1]);

        // Karaoke timing tags: \kf<cs>, \K<cs> (fill sweep), \ko<cs> (outline), \k<cs> (instant)
        const kMatches = [...blockContent.matchAll(/\\(kf|ko|K|k)(\d+)/g)];
        if (kMatches.length > 0) {
          let totalCs = 0;
          let kType: 'fill' | 'instant' | 'outline' = 'instant';
          for (const km of kMatches) {
            totalCs += parseInt(km[2], 10) || 0;
            if (km[1] === 'kf' || km[1] === 'K') kType = 'fill';
            else if (km[1] === 'ko') kType = 'outline';
            else kType = 'instant';
          }
          const kDurMs = Math.max(10, totalCs * 10);
          currentSegmentStyles.karaokeStartMs = cumulativeKaraokeMs;
          currentSegmentStyles.karaokeDurationMs = kDurMs;
          currentSegmentStyles.karaokeType = kType;
          cumulativeKaraokeMs += kDurMs;
        }

        i = closingIndex + 1;
        continue;
      } else {
        // If no closing brace is found, treat the rest of the line as tags
        break;
      }
    }
    resultText += text[i];
    currentTextSegment += text[i];
    i++;
  }
  flushSegment();
  
  // resultText is now clean since \n was handled earlier.
  
  return { text: resultText, styles, segments };
}

export function formatTime(seconds: number, format: 'ass' | 'srt' | 'vtt' = 'ass'): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  if (format === 'ass') {
    // H:MM:SS.CC
    const cc = Math.floor(ms / 10);
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cc.toString().padStart(2, '0')}`;
  } else if (format === 'vtt') {
    // HH:MM:SS.mmm
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  } else {
    // HH:MM:SS,mmm
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
  }
}

export function parseTime(timeStr: string): number {
  const parts = timeStr.replace(',', '.').split(':');
  if (parts.length !== 3) return 0;
  const h = parseInt(parts[0]);
  const m = parseInt(parts[1]);
  const s = parseFloat(parts[2]);
  return h * 3600 + m * 60 + s;
}

export function parseASSStyles(stylesSection: string): ASSStyle[] {
  const styles: ASSStyle[] = [];
  const lines = stylesSection.split('\n');
  let format: string[] = [];

  const parseColor = (hex: string | undefined) => {
    if (!hex) return { color: '#ffffff', alpha: 1 };
    const match = hex.match(/&H([0-9A-Fa-f]{2})?([0-9A-Fa-f]{6})/);
    if (match) {
      const alphaHex = match[1];
      const bgr = match[2];
      const color = `#${bgr.substring(4, 6)}${bgr.substring(2, 4)}${bgr.substring(0, 2)}`;
      const alpha = alphaHex ? 1 - parseInt(alphaHex, 16) / 255 : 1;
      return { color, alpha };
    }
    return { color: '#ffffff', alpha: 1 };
  };

  lines.forEach(line => {
    if (line.startsWith('Format:')) {
      format = line.substring(7).split(',').map(s => s.trim().toLowerCase());
    } else if (line.startsWith('Style:')) {
      const values = line.substring(6).split(',').map(s => s.trim());
      const styleData: any = {};
      format.forEach((key, idx) => {
        styleData[key] = values[idx];
      });

      const pColor = parseColor(styleData.primarycolour || styleData.primarycolor);
      const sColor = parseColor(styleData.secondarycolour || styleData.secondarycolor);
      const oColor = parseColor(styleData.outlinecolour || styleData.outlinecolor);
      const bColor = parseColor(styleData.backcolour || styleData.backcolor);

      styles.push({
        name: styleData.name || 'Default',
        fontName: styleData.fontname || 'Arial',
        fontSize: parseFloat(styleData.fontsize || '20'),
        primaryColor: pColor.color,
        primaryAlpha: pColor.alpha,
        secondaryColor: sColor.color,
        secondaryAlpha: sColor.alpha,
        outlineColor: oColor.color,
        outlineAlpha: oColor.alpha,
        backColor: bColor.color,
        backAlpha: bColor.alpha,
        bold: styleData.bold === '1' || styleData.bold === '-1',
        italic: styleData.italic === '1' || styleData.italic === '-1',
        underline: styleData.underline === '1' || styleData.underline === '-1',
        strikeout: styleData.strikeout === '1' || styleData.strikeout === '-1',
        scaleX: parseFloat(styleData.scalex || '100') / 100,
        scaleY: parseFloat(styleData.scaley || '100') / 100,
        spacing: parseFloat(styleData.spacing || '0'),
        angle: parseFloat(styleData.angle || '0'),
        borderStyle: parseInt(styleData.borderstyle || '1'),
        outline: parseFloat(styleData.outline || '2'),
        shadow: parseFloat(styleData.shadow || '2'),
        alignment: parseInt(styleData.alignment || '2'),
        marginL: parseInt(styleData.marginl || '10'),
        marginR: parseInt(styleData.marginr || '10'),
        marginV: parseInt(styleData.marginv || '10'),
        encoding: parseInt(styleData.encoding || '1'),
      });
    }
  });

  return styles;
}

export function parseASS(content: string): { header: string; styles: string; stylesList: ASSStyle[]; subtitles: Subtitle[]; playResX: number; playResY: number; layoutResX: number; layoutResY: number; wrapStyle: number } {
  const lines = content.split(/\r?\n/);
  let header = '';
  let styles = '';
  const subtitles: Subtitle[] = [];
  let section = '';
  let eventFormat: string[] = [];
  let playResX = 1280; // Default
  let playResY = 720; // Default
  let layoutResX = 0; // 0 means not set
  let layoutResY = 0;
  let wrapStyle = 0; // Default wrap style

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('[Script Info]')) {
      section = 'info';
      header += line + '\n';
      continue;
    } else if (line.startsWith('[V4+ Styles]')) {
      section = 'styles';
      styles += line + '\n';
      continue;
    } else if (line.startsWith('[Events]')) {
      section = 'events';
      continue;
    }

    if (section === 'info') {
      header += line + '\n';
      if (line.startsWith('PlayResX:')) {
        playResX = parseInt(line.substring(9).trim()) || 1280;
      } else if (line.startsWith('PlayResY:')) {
        playResY = parseInt(line.substring(9).trim()) || 720;
      } else if (line.startsWith('LayoutResX:')) {
        layoutResX = parseInt(line.substring(11).trim()) || 0;
      } else if (line.startsWith('LayoutResY:')) {
        layoutResY = parseInt(line.substring(11).trim()) || 0;
      } else if (line.startsWith('WrapStyle:')) {
        wrapStyle = parseInt(line.substring(10).trim());
        if (isNaN(wrapStyle)) wrapStyle = 0;
      }
    } else if (section === 'styles') {
      styles += line + '\n';
    } else if (section === 'events') {
      if (line.startsWith('Format:')) {
        eventFormat = line.substring(7).split(',').map(s => s.trim().toLowerCase());
      } else if (line.startsWith('Dialogue:')) {
        const values = line.substring(9).split(',');
        // The last value (Text) might contain commas, so we join the rest
        const text = values.slice(eventFormat.length - 1).join(',');
        const data: any = {};
        eventFormat.forEach((key, idx) => {
          if (idx < eventFormat.length - 1) {
            data[key] = values[idx]?.trim();
          }
        });

        subtitles.push({
          id: Math.random().toString(36).substr(2, 9),
          index: subtitles.length + 1,
          start: parseTime(data.start || '0:00:00.00'),
          end: parseTime(data.end || '0:00:00.00'),
          text: text,
          style: data.style || 'Default',
          actor: (data.name || data.actor || '').trim() || undefined,
          layer: parseInt(data.layer || '0'),
          marginL: parseInt(data.marginl || '0'),
          marginR: parseInt(data.marginr || '0'),
          marginV: parseInt(data.marginv || '0'),
          effect: data.effect || '',
          sourceText: text,
        });
      }
    }
  }

  const stylesList = parseASSStyles(styles);
  if (layoutResX === 0) layoutResX = playResX;
  if (layoutResY === 0) layoutResY = playResY;
  return { header, styles, stylesList, subtitles, playResX, playResY, layoutResX, layoutResY, wrapStyle };
}

export function parseSRT(content: string): Subtitle[] {
  const normalized = content.replace(/^\uFEFF/, '').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\r?\n(?:[ \t]*\r?\n)+/);
  const subs: Subtitle[] = [];
  
  blocks.forEach((block, idx) => {
    const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return;
    
    // Find timing line (contains -->)
    const timeLineIdx = lines.findIndex(l => l.includes('-->'));
    if (timeLineIdx === -1) return;
    
    const times = lines[timeLineIdx].split('-->').map(t => t.trim());
    if (times.length < 2) return;
    
    const start = parseTime(times[0]);
    const end = parseTime(times[1]);
    const text = lines.slice(timeLineIdx + 1).join('\\N');
    
    subs.push({
      id: `srt_${idx + 1}_${Math.random().toString(36).substr(2, 5)}`,
      index: idx + 1,
      start,
      end,
      text,
      style: 'Default',
      layer: 0,
      marginL: 10,
      marginR: 10,
      marginV: 10,
      effect: '',
      sourceText: text
    });
  });
  
  return subs;
}

export function parseVTT(content: string): Subtitle[] {
  // WEBVTT header cleanup
  const clean = content.replace(/^WEBVTT.*?\n\n/i, '');
  return parseSRT(clean);
}

export function injectAfxDefaults(styles: string, stylesList: ASSStyle[], subtitles: Subtitle[], globalPresets: { styles: ASSStyle[], lines: Subtitle[] } | null = null): { styles: string, stylesList: ASSStyle[], subtitles: Subtitle[] } {
  let newStyles = styles;
  let newStylesList = [...stylesList];

  const presetsToInjectStyles = globalPresets?.styles || [];
  const presetsToInjectLines = globalPresets?.lines || [];

  for (const presetStyle of presetsToInjectStyles) {
    if (!newStylesList.find(s => s.name === presetStyle.name)) {
      newStylesList.push(presetStyle);
    }
  }

  // Ensure newStyles is updated to stringifyASSStyles
  newStyles = stringifyASSStyles(newStylesList);

  let newSubtitles = [...subtitles];
  
  // Extract any existing preset lines from the subtitles
  const presetTexts = presetsToInjectLines.map(l => l.text);
  
  // Keep only the subtitles that are not the preset lines or any of their custom/styled variations
  let remainingSubtitles = newSubtitles.filter(s => {
    if (presetTexts.includes(s.text)) return false;
    
    // Check for distinctive phrases to match variants and avoid duplicate watermarks
    const txt = s.text.toLowerCase();
    
    const isShanksLine = txt.includes("hindi subbed by:") || (txt.includes("hindi subbed by") && txt.includes("shanks"));
    const isSeroxLine = txt.includes("subbed by :") && txt.includes("serox");
    const isUploadLine = txt.includes("anime episodes") && (txt.includes("team_afx") || txt.includes("freedom x") || txt.includes("upload hoga"));
    
    if (isShanksLine || isSeroxLine || isUploadLine) {
      return false;
    }
    return true;
  });
  
  // Bring missing preset lines and existing ones to the top in the correct order
  newSubtitles = [...presetsToInjectLines, ...remainingSubtitles];

  newSubtitles.forEach((sub, i) => {
    sub.index = i + 1;
  });

  return { styles: newStyles, stylesList: newStylesList, subtitles: newSubtitles };
}

export function stringifyASSStyles(styles: ASSStyle[]): string {
  let content = '[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n';
  
  const toAssColor = (hex: string, alpha: number = 1) => {
    // Hex comes as #RRGGBB, ASS wants &HAABBGGRR
    if (!hex || hex.length !== 7) return '&H00FFFFFF';
    const r = hex.substring(1, 3);
    const g = hex.substring(3, 5);
    const b = hex.substring(5, 7);
    const a = Math.round((1 - alpha) * 255).toString(16).padStart(2, '0').toUpperCase();
    return `&H${a}${b}${g}${r}`;
  };

  styles.forEach(s => {
    content += `Style: ${s.name},${s.fontName},${s.fontSize},${toAssColor(s.primaryColor, s.primaryAlpha)},${toAssColor(s.secondaryColor, s.secondaryAlpha)},${toAssColor(s.outlineColor, s.outlineAlpha)},${toAssColor(s.backColor, s.backAlpha)},${s.bold ? '-1' : '0'},${s.italic ? '-1' : '0'},${s.underline ? '-1' : '0'},${s.strikeout ? '-1' : '0'},${Math.round(s.scaleX * 100)},${Math.round(s.scaleY * 100)},${s.spacing},${s.angle},${s.borderStyle},${s.outline},${s.shadow},${s.alignment},${s.marginL},${s.marginR},${s.marginV},${s.encoding || 1}\n`;
  });
  return content;
}

export function stringifyASS(header: string, styles: string, subtitles: Subtitle[], playResX: number, playResY: number, layoutResX: number, layoutResY: number, wrapStyle: number = 0): string {
  let content = header;
  if (!content.includes('[Script Info]')) content = '[Script Info]\n';
  
  // Update PlayRes and LayoutRes in header
  const headerLines = content.split('\n');
  let hasPlayX = false, hasPlayY = false, hasTitle = false, hasWrapStyle = false;
  
  content = headerLines.map(line => {
    if (line.startsWith('Title:')) { hasTitle = true; return `Title: [AFX-SUBS]`; }
    if (line.startsWith('PlayResX:')) { hasPlayX = true; return `PlayResX: ${playResX}`; }
    if (line.startsWith('PlayResY:')) { hasPlayY = true; return `PlayResY: ${playResY}`; }
    if (line.startsWith('WrapStyle:')) { hasWrapStyle = true; return `WrapStyle: ${wrapStyle}`; }
    if (line.startsWith('LayoutResX:') || line.startsWith('LayoutResY:')) return null;
    return line;
  }).filter(line => line !== null).join('\n');
  
  if (!hasTitle) content = content.replace('[Script Info]', `[Script Info]\nTitle: [AFX-SUBS]`);
  if (!hasPlayX) content = content.replace('[Script Info]', `[Script Info]\nPlayResX: ${playResX}`);
  if (!hasPlayY) content = content.replace('[Script Info]', `[Script Info]\nPlayResY: ${playResY}`);
  if (!hasWrapStyle) content = content.replace('[Script Info]', `[Script Info]\nWrapStyle: ${wrapStyle}`);

  content += '\n' + styles;
  if (!content.includes('[V4+ Styles]')) content += '\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1\n';
  
  content += '\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
  
  subtitles.forEach(sub => {
    content += `Dialogue: ${sub.layer},${formatTime(sub.start, 'ass')},${formatTime(sub.end, 'ass')},${sub.style},${sub.actor || ''},${sub.marginL},${sub.marginR},${sub.marginV},${sub.effect},${sub.text}\n`;
  });

  return content;
}

export function stringifySRT(subtitles: Subtitle[]): string {
  return subtitles.map((sub, i) => {
    return `${i + 1}\n${formatTime(sub.start, 'srt')} --> ${formatTime(sub.end, 'srt')}\n${sub.text.replace(/\{.*?\}/g, '')}\n`;
  }).join('\n');
}

export function stringifyVTT(subtitles: Subtitle[]): string {
  let content = "WEBVTT\n\n";
  subtitles.forEach((sub, i) => {
    content += `${i + 1}\n${formatTime(sub.start, 'vtt')} --> ${formatTime(sub.end, 'vtt')}\n${sub.text.replace(/\{.*?\}/g, '')}\n\n`;
  });
  return content;
}

/**
 * Safely injects or updates an ASS override tag (e.g. \an2, \fs40, \pos, etc.) into subtitle text.
 * Automatically removes any conflicting old alignment tags (\an1-\an9, \a1-\a11) when a new alignment tag is set.
 */
export function injectOverrideTag(text: string, tagContent: string): string {
  if (!tagContent) return text;

  // Standardize tag content string (ensure leading backslash for individual tag string)
  let cleanTag = tagContent.trim();
  if (!cleanTag.startsWith('\\')) {
    cleanTag = `\\${cleanTag}`;
  }

  // Check if tagContent is an alignment tag like \an1 ... \an9 or legacy \a1 ... \a11
  const isAlignmentTag = /^\\[a]*n?[1-9]\b|^\\[a]1[01]\b/.test(cleanTag);

  const tagsMatch = text.match(/^(\{.*?\})+/);

  if (tagsMatch) {
    const fullBlock = tagsMatch[0];
    let interior = fullBlock.slice(1, -1);

    if (isAlignmentTag) {
      // Strips ALL existing alignment tags (\an1-\an9 and legacy \a1-\a11) from anywhere inside the block
      interior = interior.replace(/\\an[1-9]/g, '').replace(/\\a([1-9]|1[01])\b/g, '');
    } else {
      // Check if tagContent starts with a parenthesized command e.g. \fad(...), \move(...), \pos(...), \t(...)
      const parenMatch = cleanTag.match(/^\\([a-zA-Z0-9]+)\s*\(/);
      if (parenMatch) {
        const cmd = parenMatch[1];
        // Strip any existing \cmd(...) tag from interior (e.g. \fad(300,300) or \move(...))
        const parenRegex = new RegExp('\\\\' + cmd + '\\s*\\([^)]*\\)', 'g');
        interior = interior.replace(parenRegex, '');
      } else {
        // Extract tag prefix for standard single-value tag stripping (e.g. \fs40, \1c&HFFFFFF&, \b1)
        const generalPrefixMatch = cleanTag.match(/^\\[a-zA-Z1-9]+/);
        const tagPrefix = generalPrefixMatch ? generalPrefixMatch[0] : '';
        if (tagPrefix) {
          const baseName = tagPrefix.substring(1);
          const alphaPrefix = baseName.match(/^[a-zA-Z0-9]+/)?.[0] || baseName;
          const replaceRegex = new RegExp('\\\\' + alphaPrefix + '[a-zA-Z0-9.&H-]*', 'g');
          interior = interior.replace(replaceRegex, '');
        }
      }
    }

    // Deduplicate any pre-existing stacked alignment tags in interior
    const anMatches = interior.match(/\\an[1-9]/g);
    if (anMatches && anMatches.length > 1) {
      const lastAn = anMatches[anMatches.length - 1];
      interior = interior.replace(/\\an[1-9]/g, '');
      if (!isAlignmentTag) {
        interior = `${interior}${lastAn}`;
      }
    }

    // Clean up double slashes and empty trailing/leading slashes
    interior = interior.replace(/\\+/g, '\\').replace(/^\\/, '').replace(/\\$/, '');
    const newInterior = interior ? `\\${interior}${cleanTag}` : cleanTag;
    const textPart = text.slice(fullBlock.length);
    return `{${newInterior}}${textPart}`;
  } else {
    return `{${cleanTag}}${text}`;
  }
}

export function stripASSTags(text: string): string {
  if (!text) return '';
  return text
    .replace(/\{[^}]*\}/g, '')
    .replace(/\\h/g, ' ')
    .replace(/\\N/g, '\n')
    .replace(/\\n/g, '\n')
    .trim();
}

export function splitLeadingASSTags(text: string): { prefixTags: string; body: string } {
  if (!text) return { prefixTags: '', body: '' };
  const match = text.match(/^(\{[^}]*\})+/);
  if (!match) return { prefixTags: '', body: text };
  return {
    prefixTags: match[0],
    body: text.slice(match[0].length),
  };
}

export function parseAnySubtitleFile(content: string, fileName = ''): Subtitle[] {
  const lower = fileName.toLowerCase();
  const trimmed = content.trim();
  if (
    lower.endsWith('.ass') ||
    lower.endsWith('.ssa') ||
    trimmed.includes('[Events]') ||
    /^Dialogue:/m.test(trimmed)
  ) {
    return parseASS(content).subtitles;
  }
  if (lower.endsWith('.vtt') || /^WEBVTT/i.test(trimmed)) {
    return parseVTT(content);
  }
  return parseSRT(content);
}

export interface ReferenceMatchResult {
  text: string;
  start?: number;
  end?: number;
  matchedCount: number;
  source: 'file' | 'snapshot' | 'none';
}

export function findMatchingReferenceSubtitle(
  sub: Subtitle,
  idx: number,
  referenceSubtitles: Subtitle[],
  matchMode: 'time' | 'index' = 'time'
): ReferenceMatchResult {
  if (referenceSubtitles.length > 0) {
    if (matchMode === 'index') {
      const ref = referenceSubtitles[idx];
      if (!ref) return { text: '', matchedCount: 0, source: 'none' };
      return {
        text: ref.text,
        start: ref.start,
        end: ref.end,
        matchedCount: 1,
        source: 'file',
      };
    }

    const subDur = Math.max(0.05, sub.end - sub.start);
    const subMid = (sub.start + sub.end) / 2;
    const subStyleLower = (sub.style || '').toLowerCase();

    let bestCandidate: { ref: Subtitle; score: number } | null = null;

    for (let i = 0; i < referenceSubtitles.length; i++) {
      const ref = referenceSubtitles[i];
      if (!ref.text || /\\p[1-9]\b/.test(ref.text)) continue;
      const cleanRef = stripASSTags(ref.text);
      if (!cleanRef) continue;

      const overlapStart = Math.max(sub.start, ref.start);
      const overlapEnd = Math.min(sub.end, ref.end);
      const overlap = overlapEnd - overlapStart;
      if (overlap > 0.02) {
        const refDur = Math.max(0.05, ref.end - ref.start);
        const maxDur = Math.max(subDur, refDur);
        const iou = overlap / Math.max(0.05, subDur + refDur - overlap);
        const coverage = overlap / Math.min(subDur, refDur);
        const refStyleLower = (ref.style || '').toLowerCase();
        const sameStyleBonus = refStyleLower === subStyleLower ? 0.35 : 0;
        const dialogueBonus = refStyleLower.includes('default') || refStyleLower.includes('dialog') || refStyleLower.includes('main') ? 0.1 : 0;
        const midDistPenalty = Math.min(0.4, Math.abs(subMid - (ref.start + ref.end) / 2) / maxDur * 0.25);

        const score = iou * 1.4 + coverage * 0.6 + sameStyleBonus + dialogueBonus - midDistPenalty;
        if (!bestCandidate || score > bestCandidate.score) {
          bestCandidate = { ref, score };
        }
      }
    }

    if (bestCandidate) {
      return {
        text: bestCandidate.ref.text,
        start: bestCandidate.ref.start,
        end: bestCandidate.ref.end,
        matchedCount: 1,
        source: 'file',
      };
    }

    // Fallback: nearest midpoint within 0.35s tolerance
    let bestRef: Subtitle | null = null;
    let bestDist = 0.35;
    for (let i = 0; i < referenceSubtitles.length; i++) {
      const ref = referenceSubtitles[i];
      if (!ref.text || /\\p[1-9]\b/.test(ref.text)) continue;
      if (!stripASSTags(ref.text)) continue;
      const refMid = (ref.start + ref.end) / 2;
      const dist = Math.abs(subMid - refMid);
      if (dist < bestDist) {
        bestDist = dist;
        bestRef = ref;
      }
    }
    if (bestRef) {
      return {
        text: bestRef.text,
        start: bestRef.start,
        end: bestRef.end,
        matchedCount: 1,
        source: 'file',
      };
    }

    return { text: '', matchedCount: 0, source: 'none' };
  }

  if (sub.sourceText !== undefined) {
    return {
      text: sub.sourceText,
      start: sub.start,
      end: sub.end,
      matchedCount: 1,
      source: 'snapshot',
    };
  }

  return { text: '', matchedCount: 0, source: 'none' };
}

export type SplitTimingMode = 'proportional' | 'equal' | 'playhead';
export type MergeSeparator = '\\N' | ' ';

/**
 * Smartly splits a subtitle line's dialogue text into two balanced parts while preserving leading ASS override tags.
 */
export function computeSmartSplit(text: string): {
  prefixTags: string;
  part1Body: string;
  part2Body: string;
} {
  const { prefixTags, body } = splitLeadingASSTags(text || '');
  const trimmed = body.trim();
  if (!trimmed) {
    return { prefixTags, part1Body: '', part2Body: '' };
  }

  // 1. Prefer splitting at an existing ASS line break (\N or actual newline) closest to the middle
  const breakMatches = [...trimmed.matchAll(/\\N|\r?\n/g)];
  if (breakMatches.length > 0) {
    const mid = trimmed.length / 2;
    let bestMatch = breakMatches[0];
    let bestDist = Math.abs((bestMatch.index ?? 0) - mid);
    for (const m of breakMatches) {
      const dist = Math.abs((m.index ?? 0) - mid);
      if (dist < bestDist) {
        bestDist = dist;
        bestMatch = m;
      }
    }
    const idx = bestMatch.index ?? 0;
    const part1 = trimmed.slice(0, idx).trim();
    const part2 = trimmed.slice(idx + bestMatch[0].length).trim();
    if (part1 && part2) {
      return { prefixTags, part1Body: part1, part2Body: part2 };
    }
  }

  // 2. Next prefer sentence/clause punctuation near the middle (25% - 75% range)
  const mid = trimmed.length / 2;
  const punctMatches = [...trimmed.matchAll(/([.?!,;:\u2014-]+)\s+/g)];
  let bestPunctIdx = -1;
  let bestPunctDist = Infinity;
  for (const m of punctMatches) {
    const splitPos = (m.index ?? 0) + m[1].length;
    const ratio = splitPos / trimmed.length;
    if (ratio >= 0.25 && ratio <= 0.75) {
      const dist = Math.abs(splitPos - mid);
      if (dist < bestPunctDist) {
        bestPunctDist = dist;
        bestPunctIdx = splitPos;
      }
    }
  }
  if (bestPunctIdx > 0) {
    return {
      prefixTags,
      part1Body: trimmed.slice(0, bestPunctIdx).trim(),
      part2Body: trimmed.slice(bestPunctIdx).trim(),
    };
  }

  // 3. Otherwise split at the whitespace closest to the midpoint (ignoring spaces inside inline {...} tags)
  let inTag = false;
  let bestSpaceIdx = -1;
  let bestSpaceDist = Infinity;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '{') inTag = true;
    else if (ch === '}') inTag = false;
    else if (!inTag && /\s/.test(ch)) {
      const dist = Math.abs(i - mid);
      if (dist < bestSpaceDist) {
        bestSpaceDist = dist;
        bestSpaceIdx = i;
      }
    }
  }
  if (bestSpaceIdx > 0) {
    return {
      prefixTags,
      part1Body: trimmed.slice(0, bestSpaceIdx).trim(),
      part2Body: trimmed.slice(bestSpaceIdx + 1).trim(),
    };
  }

  // 4. Fallback for single unbroken token
  const half = Math.ceil(trimmed.length / 2);
  return {
    prefixTags,
    part1Body: trimmed.slice(0, half),
    part2Body: trimmed.slice(half),
  };
}

/**
 * Computes the split timestamp between start and end based on proportional character count, equal 50/50, or video playhead.
 */
export function computeSplitTime(
  start: number,
  end: number,
  part1Body: string,
  part2Body: string,
  mode: SplitTimingMode = 'proportional',
  playheadTime?: number
): number {
  const duration = end - start;
  if (duration <= 0.02) {
    return Number((start + Math.max(0.01, duration / 2)).toFixed(3));
  }

  if (mode === 'playhead' && typeof playheadTime === 'number' && playheadTime > start + 0.04 && playheadTime < end - 0.04) {
    return Number(playheadTime.toFixed(3));
  }

  if (mode === 'equal') {
    return Number((start + duration / 2).toFixed(3));
  }

  const len1 = Math.max(1, stripASSTags(part1Body).length);
  const len2 = Math.max(1, stripASSTags(part2Body).length);
  const rawRatio = len1 / (len1 + len2);
  const clampedRatio = Math.max(0.2, Math.min(0.8, rawRatio));
  return Number((start + duration * clampedRatio).toFixed(3));
}

/**
 * Merges two or more consecutive subtitle lines into a single line, preserving ASS tags without duplicating identical leading blocks.
 */
export function mergeSubtitleLines(
  lines: Subtitle[],
  separator: MergeSeparator = '\\N'
): Subtitle {
  const first = lines[0];
  const firstSplit = splitLeadingASSTags(first.text || '');
  const basePrefix = firstSplit.prefixTags;

  const mergedBodies = lines
    .map((line, i) => {
      if (i === 0) return firstSplit.body.trim();
      const s = splitLeadingASSTags(line.text || '');
      if (s.prefixTags && s.prefixTags === basePrefix) {
        return s.body.trim();
      }
      return (line.text || '').trim();
    })
    .filter((part) => part.length > 0);

  const mergedText = `${basePrefix}${mergedBodies.join(separator)}`;

  const hasAnySource = lines.some((l) => l.sourceText !== undefined && l.sourceText !== '');
  const mergedSource = hasAnySource
    ? lines
        .map((l) => (l.sourceText !== undefined ? l.sourceText : l.text).trim())
        .filter(Boolean)
        .join(separator)
    : undefined;

  const start = Math.min(...lines.map((l) => l.start));
  const end = Math.max(...lines.map((l) => l.end));

  return {
    ...first,
    start: Number(start.toFixed(3)),
    end: Number(end.toFixed(3)),
    text: mergedText,
    ...(mergedSource !== undefined ? { sourceText: mergedSource } : {}),
  };
}

export interface CopiedSubtitleVisualStyle {
  sourceId: string;
  sourceIndex: number;
  styleName: string;
  visualTags: string;
  fontName: string;
  primaryColor: string;
  outlineColor: string;
  shadow: number;
  border: number;
}

const VISUAL_STYLE_TAG_REGEX =
  /\\(?:fn[^\\}]+|fsp[\d.-]+|fsc[xy][\d.]+|fs[\d.]+|[xy]?bord[\d.]+|[xy]?shad[\d.]+|blur[\d.]+|be[\d.]+|[1-4]?c&H[0-9A-Fa-f]{6}&?|alpha&H[0-9A-Fa-f]{2}&?|[1-4]a&H[0-9A-Fa-f]{2}&?|[bius](?:[1-9]00|0|1)(?![\d]))/g;

function stripVisualTagsFromBlockContent(blockContent: string): string {
  // Temporarily mask \t(...) blocks so we never strip tags inside animations
  const tBlocks: string[] = [];
  const masked = blockContent.replace(/\\t\([^)]*\)/g, (m) => {
    const idx = tBlocks.length;
    tBlocks.push(m);
    return `__TBLOCK_${idx}__`;
  });
  const cleaned = masked.replace(VISUAL_STYLE_TAG_REGEX, '');
  return cleaned.replace(/__TBLOCK_(\d+)__/g, (_, i) => tBlocks[Number(i)] || '');
}

/**
 * Extracts visual styling (ASS style name + inline font, color, border, shadow, blur tags)
 * from a subtitle without copying its text or screen position.
 */
export function extractVisualStyleFromSubtitle(
  subtitle: Subtitle,
  sourceIndex: number,
  stylesList: ASSStyle[]
): CopiedSubtitleVisualStyle {
  const { prefixTags } = splitLeadingASSTags(subtitle.text || '');
  const extractedTags: string[] = [];

  if (prefixTags) {
    const blocks = prefixTags.match(/\{[^}]*\}/g) || [];
    for (const block of blocks) {
      const inner = block.slice(1, -1);
      // Ignore tags inside \t(...)
      const withoutT = inner.replace(/\\t\([^)]*\)/g, '');
      const matches = withoutT.match(VISUAL_STYLE_TAG_REGEX);
      if (matches) {
        extractedTags.push(...matches);
      }
    }
  }

  const parsed = parseASSTags(subtitle.text || '');
  const baseStyle =
    stylesList.find((s) => s.name === subtitle.style) ||
    stylesList.find((s) => s.name === 'Default');

  return {
    sourceId: subtitle.id,
    sourceIndex,
    styleName: subtitle.style || baseStyle?.name || 'Default',
    visualTags: extractedTags.join(''),
    fontName: parsed.styles.fontName || baseStyle?.fontName || 'Arial',
    primaryColor: parsed.styles.primaryColor || baseStyle?.primaryColor || '#ffffff',
    outlineColor: parsed.styles.outlineColor || baseStyle?.outlineColor || '#000000',
    shadow:
      parsed.styles.shadow !== undefined
        ? parsed.styles.shadow
        : baseStyle?.shadow !== undefined
          ? baseStyle.shadow
          : 2,
    border:
      parsed.styles.border !== undefined
        ? parsed.styles.border
        : baseStyle?.outline !== undefined
          ? baseStyle.outline
          : 2,
  };
}

/**
 * Applies a previously copied visual style (ASS style name + inline font/color/shadow tags)
 * onto a target subtitle while preserving its text, timing, position, and animations.
 */
export function applyVisualStyleToSubtitle(
  target: Subtitle,
  copied: CopiedSubtitleVisualStyle
): Subtitle {
  const { prefixTags, body } = splitLeadingASSTags(target.text || '');
  const preservedInnerParts: string[] = [];

  if (prefixTags) {
    const blocks = prefixTags.match(/\{[^}]*\}/g) || [];
    for (const block of blocks) {
      const cleaned = stripVisualTagsFromBlockContent(block.slice(1, -1)).trim();
      if (cleaned) {
        preservedInnerParts.push(cleaned);
      }
    }
  }

  const combinedInner = `${preservedInnerParts.join('')}${copied.visualTags}`;
  const nextText = combinedInner ? `{${combinedInner}}${body}` : body;

  return {
    ...target,
    style: copied.styleName,
    text: nextText,
  };
}



