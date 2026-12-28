/**
 * Official Aegisub Desktop Dialog Engines (TypeScript ports)
 * Grounded directly in uploaded C++ sources:
 *  - dialog_timing_processor.cpp (lead-in/out collision clamping, adjacent bias, keyframe snap)
 *  - dialog_paste_over.cpp (11-field selective paste over)
 *  - dialog_kara_timing_copy.cpp (Kanji Timer using autoMatchKaraoke from libaegisubKaraoke.ts)
 *  - dialog_fonts_collector.cpp (project font usage & override audit)
 *  - dialog_selection.cpp (regex/text/style/actor/effect line selection)
 */

import { ASSStyle, Subtitle } from './subtitleUtils';
import { Framerate } from './libaegisubMedia';
import { autoMatchKaraoke } from './libaegisubKaraoke';

// ---------------------------------------------------------------------------
// 1. Timing Post-Processor (dialog_timing_processor.cpp)
// ---------------------------------------------------------------------------

export interface TimingProcessorOptions {
  enableLeadIn: boolean;
  leadInMs: number;
  enableLeadOut: boolean;
  leadOutMs: number;
  enableAdjacent: boolean;
  adjGapMs: number;
  adjOverlapMs: number;
  adjBiasPercent: number; // 0 = move previous end, 100 = move next start
  enableKeyframes: boolean;
  kfBeforeStartMs: number;
  kfAfterStartMs: number;
  kfBeforeEndMs: number;
  kfAfterEndMs: number;
  keyframes: number[]; // frame indices
  fps: number;
  allowedStyles: string[]; // empty = all styles
  onlySelectedIndices?: number[];
}

export interface TimingProcessorResult {
  subtitles: Subtitle[];
  changedCount: number;
  leadAdjusted: number;
  adjacentAdjusted: number;
  keyframeSnapped: number;
  error?: string;
}

function getClosestKeyframe(kf: number[], frame: number): number {
  if (kf.length === 0) return frame;
  let lo = 0;
  let hi = kf.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (kf[mid] <= frame) lo = mid + 1;
    else hi = mid;
  }
  if (lo === kf.length) return kf[kf.length - 1];
  if (lo === 0) return kf[0];
  return kf[lo] - frame < frame - kf[lo - 1] ? kf[lo] : kf[lo - 1];
}

function collidesMs(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function runTimingProcessor(
  subtitles: Subtitle[],
  opts: TimingProcessorOptions
): TimingProcessorResult {
  const styleSet = new Set(opts.allowedStyles.map((s) => s.toLowerCase()));
  const hasStyleFilter = styleSet.size > 0;
  const selSet =
    opts.onlySelectedIndices && opts.onlySelectedIndices.length > 0
      ? new Set(opts.onlySelectedIndices)
      : null;

  const working = subtitles.map((sub, idx) => ({
    idx,
    startMs: Math.round(sub.start * 1000),
    endMs: Math.round(sub.end * 1000),
    origStartMs: Math.round(sub.start * 1000),
    origEndMs: Math.round(sub.end * 1000),
    style: (sub.style || 'Default').toLowerCase(),
  }));

  const active = working
    .filter((w) => {
      if (selSet && !selSet.has(w.idx)) return false;
      if (hasStyleFilter && !styleSet.has(w.style)) return false;
      return true;
    })
    .sort((a, b) => a.startMs - b.startMs);

  for (const row of active) {
    if (row.startMs > row.endMs) {
      return {
        subtitles,
        changedCount: 0,
        leadAdjusted: 0,
        adjacentAdjusted: 0,
        keyframeSnapped: 0,
        error: `Line #${row.idx + 1} has negative duration. Fix it before running Timing Processor.`,
      };
    }
  }

  let leadAdjusted = 0;
  let adjacentAdjusted = 0;
  let keyframeSnapped = 0;

  // Lead-in (exact safe_time collision clamp from dialog_timing_processor.cpp)
  if (opts.enableLeadIn && opts.leadInMs > 0) {
    for (let i = 0; i < active.length; i++) {
      const cur = active[i];
      let target = Math.max(0, cur.startMs - opts.leadInMs);
      for (let j = i - 1; j >= 0; j--) {
        const prev = active[j];
        if (!collidesMs(cur.startMs, cur.endMs, prev.startMs, prev.endMs)) {
          target = Math.max(target, prev.endMs);
        }
      }
      if (target !== cur.startMs) {
        cur.startMs = target;
        leadAdjusted++;
      }
    }
  }

  // Lead-out
  if (opts.enableLeadOut && opts.leadOutMs > 0) {
    for (let i = 0; i < active.length; i++) {
      const cur = active[i];
      let target = cur.endMs + opts.leadOutMs;
      for (let j = i + 1; j < active.length; j++) {
        const next = active[j];
        if (!collidesMs(cur.startMs, cur.endMs, next.startMs, next.endMs)) {
          target = Math.min(target, next.startMs);
        }
      }
      if (target !== cur.endMs) {
        cur.endMs = target;
        leadAdjusted++;
      }
    }
  }

  // Make adjacent times continuous
  if (opts.enableAdjacent) {
    const bias = Math.max(0, Math.min(1, opts.adjBiasPercent / 100));
    for (let i = 1; i < active.length; i++) {
      const prev = active[i - 1];
      const cur = active[i];
      const dist = cur.startMs - prev.endMs;
      if ((dist < 0 && -dist <= opts.adjOverlapMs) || (dist > 0 && dist <= opts.adjGapMs)) {
        const setPos = prev.endMs + Math.trunc(dist * bias);
        cur.startMs = Math.max(0, setPos);
        prev.endMs = Math.max(prev.startMs + 10, setPos);
        adjacentAdjusted++;
      }
    }
  }

  // Keyframe snapping
  if (opts.enableKeyframes && opts.keyframes.length > 0 && opts.fps > 0) {
    const kfSorted = [...opts.keyframes].sort((a, b) => a - b);
    const fr = Framerate.fromFps(opts.fps);
    for (const cur of active) {
      const startF = fr.frameAtTime(cur.startMs);
      const endF = fr.frameAtTime(cur.endMs);

      const closestStart = getClosestKeyframe(kfSorted, startF);
      const startTime = fr.timeAtFrame(closestStart);
      if (
        (closestStart > startF && startTime - cur.startMs <= opts.kfBeforeStartMs) ||
        (closestStart < startF && cur.startMs - startTime <= opts.kfAfterStartMs)
      ) {
        if (startTime !== cur.startMs && startTime < cur.endMs) {
          cur.startMs = Math.max(0, startTime);
          keyframeSnapped++;
        }
      }

      const closestEnd = Math.max(0, getClosestKeyframe(kfSorted, endF) - 1);
      const endTime = fr.timeAtFrame(closestEnd);
      if (
        (closestEnd > endF && endTime - cur.endMs <= opts.kfBeforeEndMs) ||
        (closestEnd < endF && cur.endMs - endTime <= opts.kfAfterEndMs)
      ) {
        if (endTime !== cur.endMs && endTime > cur.startMs) {
          cur.endMs = endTime;
          keyframeSnapped++;
        }
      }
    }
  }

  let changedCount = 0;
  const nextSubtitles = subtitles.map((sub, idx) => {
    const w = working[idx];
    if (w.startMs !== w.origStartMs || w.endMs !== w.origEndMs) {
      changedCount++;
      return {
        ...sub,
        start: Number((w.startMs / 1000).toFixed(3)),
        end: Number((Math.max(w.startMs + 10, w.endMs) / 1000).toFixed(3)),
      };
    }
    return sub;
  });

  return {
    subtitles: nextSubtitles,
    changedCount,
    leadAdjusted,
    adjacentAdjusted,
    keyframeSnapped,
  };
}

// ---------------------------------------------------------------------------
// 2. Paste Over (dialog_paste_over.cpp)
// ---------------------------------------------------------------------------

export interface PasteOverFields {
  layer: boolean;
  start: boolean;
  end: boolean;
  style: boolean;
  actor: boolean;
  marginL: boolean;
  marginR: boolean;
  marginV: boolean;
  effect: boolean;
  text: boolean;
}

export const PASTE_OVER_PRESETS: Record<'all' | 'none' | 'times' | 'text', PasteOverFields> = {
  all: {
    layer: true,
    start: true,
    end: true,
    style: true,
    actor: true,
    marginL: true,
    marginR: true,
    marginV: true,
    effect: true,
    text: true,
  },
  none: {
    layer: false,
    start: false,
    end: false,
    style: false,
    actor: false,
    marginL: false,
    marginR: false,
    marginV: false,
    effect: false,
    text: false,
  },
  times: {
    layer: false,
    start: true,
    end: true,
    style: false,
    actor: false,
    marginL: false,
    marginR: false,
    marginV: false,
    effect: false,
    text: false,
  },
  text: {
    layer: false,
    start: false,
    end: false,
    style: false,
    actor: false,
    marginL: false,
    marginR: false,
    marginV: false,
    effect: false,
    text: true,
  },
};

export function applyPasteOver(
  target: Subtitle,
  source: Subtitle,
  fields: PasteOverFields
): Subtitle {
  return {
    ...target,
    layer: fields.layer ? source.layer : target.layer,
    start: fields.start ? source.start : target.start,
    end: fields.end ? source.end : target.end,
    style: fields.style ? source.style : target.style,
    actor: fields.actor ? source.actor : target.actor,
    marginL: fields.marginL ? source.marginL : target.marginL,
    marginR: fields.marginR ? source.marginR : target.marginR,
    marginV: fields.marginV ? source.marginV : target.marginV,
    effect: fields.effect ? source.effect : target.effect,
    text: fields.text ? source.text : target.text,
  };
}

// ---------------------------------------------------------------------------
// 3. Kanji Timer / Karaoke Timing Copy (dialog_kara_timing_copy.cpp)
// ---------------------------------------------------------------------------

export interface KaraokeSyllableToken {
  tag: string; // e.g. \k, \kf, \ko, \K
  durationCs: number;
  text: string;
}

export function parseKaraokeSyllablesRaw(text: string): KaraokeSyllableToken[] {
  const tokens: KaraokeSyllableToken[] = [];
  const re = /\{[^}]*\\(kf|ko|K|k)(\d+)[^}]*\}([^{]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    tokens.push({
      tag: `\\${m[1]}`,
      durationCs: parseInt(m[2], 10) || 0,
      text: m[3] || '',
    });
  }
  return tokens;
}

export interface KanjiCopyResult {
  outputText: string;
  syllableCount: number;
  matchedGroups: number;
  pairs: Array<{ source: string; dest: string; durationCs: number; tag: string }>;
}

/**
 * Direct port of Aegisub's Kanji Timer matcher (`dialog_kara_timing_copy.cpp`)
 * powered by `autoMatchKaraoke` from `libaegisubKaraoke.ts`.
 */
export function copyKaraokeTiming(
  sourceKaraokeLine: string,
  destPlainText: string,
  defaultTag: '\\k' | '\\kf' | '\\ko' = '\\kf'
): KanjiCopyResult {
  const srcTokens = parseKaraokeSyllablesRaw(sourceKaraokeLine);
  const cleanDest = destPlainText.replace(/\{[^}]*\}/g, '').trim();

  if (srcTokens.length === 0 || !cleanDest) {
    return { outputText: cleanDest, syllableCount: 0, matchedGroups: 0, pairs: [] };
  }

  let srcIdx = 0;
  let dstRemaining = cleanDest;
  const pairs: Array<{ source: string; dest: string; durationCs: number; tag: string }> = [];

  while (srcIdx < srcTokens.length && dstRemaining.length > 0) {
    const remainingTexts = srcTokens.slice(srcIdx).map((t) => t.text);
    const match = autoMatchKaraoke(remainingTexts, dstRemaining);
    const takeSrc = Math.max(1, Math.min(match.sourceLength, srcTokens.length - srcIdx));
    const dstChars = Array.from(dstRemaining);
    const takeDst = Math.max(1, Math.min(match.destinationLength, dstChars.length));

    const srcSlice = srcTokens.slice(srcIdx, srcIdx + takeSrc);
    const combinedDur = srcSlice.reduce((sum, s) => sum + s.durationCs, 0);
    const combinedSrc = srcSlice.map((s) => s.text).join('');
    const tag = srcSlice[0]?.tag || defaultTag;
    const dstSegment = dstChars.slice(0, takeDst).join('');

    pairs.push({
      source: combinedSrc,
      dest: dstSegment,
      durationCs: combinedDur,
      tag,
    });

    srcIdx += takeSrc;
    dstRemaining = dstChars.slice(takeDst).join('');
  }

  // Append leftover destination characters onto last syllable (or new 0cs syllable)
  if (dstRemaining.length > 0 && pairs.length > 0) {
    pairs[pairs.length - 1].dest += dstRemaining;
  }

  // Distribute leftover source duration evenly onto last syllable
  if (srcIdx < srcTokens.length && pairs.length > 0) {
    const leftoverDur = srcTokens.slice(srcIdx).reduce((sum, s) => sum + s.durationCs, 0);
    pairs[pairs.length - 1].durationCs += leftoverDur;
  }

  const outputText = pairs.map((p) => `{${p.tag}${p.durationCs}}${p.dest}`).join('');
  return {
    outputText,
    syllableCount: srcTokens.length,
    matchedGroups: pairs.length,
    pairs,
  };
}

// ---------------------------------------------------------------------------
// 4. Fonts Collector & Audit (dialog_fonts_collector.cpp)
// ---------------------------------------------------------------------------

export interface CollectedFontUsage {
  family: string;
  usedByStyles: string[];
  inlineOverrideCount: number;
  lineCount: number;
  boldUsed: boolean;
  italicUsed: boolean;
  sampleLine?: number;
}

export interface FontsCollectorReport {
  fonts: CollectedFontUsage[];
  missingStyleRefs: Array<{ lineNumber: number; styleName: string }>;
  totalStyles: number;
  totalLines: number;
}

export function collectProjectFonts(
  styles: ASSStyle[],
  subtitles: Subtitle[]
): FontsCollectorReport {
  const styleMap = new Map<string, ASSStyle>();
  for (const s of styles) {
    styleMap.set(s.name.toLowerCase(), s);
  }

  const fontMap = new Map<string, CollectedFontUsage>();
  const ensureFont = (family: string): CollectedFontUsage => {
    const clean = (family || 'Arial').trim();
    const key = clean.toLowerCase();
    let entry = fontMap.get(key);
    if (!entry) {
      entry = {
        family: clean,
        usedByStyles: [],
        inlineOverrideCount: 0,
        lineCount: 0,
        boldUsed: false,
        italicUsed: false,
      };
      fontMap.set(key, entry);
    }
    return entry;
  };

  for (const s of styles) {
    const entry = ensureFont(s.fontName);
    if (!entry.usedByStyles.includes(s.name)) entry.usedByStyles.push(s.name);
    if (s.bold) entry.boldUsed = true;
    if (s.italic) entry.italicUsed = true;
  }

  const missingStyleRefs: Array<{ lineNumber: number; styleName: string }> = [];

  subtitles.forEach((sub, idx) => {
    const st = styleMap.get((sub.style || 'Default').toLowerCase());
    if (!st) {
      missingStyleRefs.push({ lineNumber: idx + 1, styleName: sub.style || '(empty)' });
    } else {
      const entry = ensureFont(st.fontName);
      entry.lineCount++;
      if (!entry.sampleLine) entry.sampleLine = idx + 1;
    }

    // Scan inline \fnFontName, \b1, \i1 override blocks
    const blockRe = /\{([^}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = blockRe.exec(sub.text)) !== null) {
      const body = m[1];
      const fnRe = /\\fn([^\\}]+)/g;
      let fm: RegExpExecArray | null;
      while ((fm = fnRe.exec(body)) !== null) {
        const fam = fm[1].trim();
        if (fam) {
          const entry = ensureFont(fam);
          entry.inlineOverrideCount++;
          if (!entry.sampleLine) entry.sampleLine = idx + 1;
          if (/\\b[1-9]/.test(body)) entry.boldUsed = true;
          if (/\\i1/.test(body)) entry.italicUsed = true;
        }
      }
    }
  });

  const fonts = Array.from(fontMap.values()).sort(
    (a, b) => b.lineCount + b.inlineOverrideCount - (a.lineCount + a.inlineOverrideCount)
  );

  return {
    fonts,
    missingStyleRefs,
    totalStyles: styles.length,
    totalLines: subtitles.length,
  };
}

// ---------------------------------------------------------------------------
// 5. Smart Line Selector (dialog_selection.cpp)
// ---------------------------------------------------------------------------

export type SelectionField = 'text' | 'style' | 'actor' | 'effect';

export interface SelectionQueryOptions {
  pattern: string;
  field: SelectionField;
  useRegex: boolean;
  caseSensitive: boolean;
  invert: boolean;
}

export function selectSubtitlesByQuery(
  subtitles: Subtitle[],
  opts: SelectionQueryOptions
): { indices: number[]; error?: string } {
  if (!opts.pattern) return { indices: [] };

  let regex: RegExp | null = null;
  if (opts.useRegex) {
    try {
      regex = new RegExp(opts.pattern, opts.caseSensitive ? '' : 'i');
    } catch (e) {
      return { indices: [], error: e instanceof Error ? e.message : 'Invalid regex pattern' };
    }
  }

  const needle = opts.caseSensitive ? opts.pattern : opts.pattern.toLowerCase();
  const indices: number[] = [];

  subtitles.forEach((sub, i) => {
    const raw =
      opts.field === 'style'
        ? sub.style || ''
        : opts.field === 'actor'
          ? sub.actor || ''
          : opts.field === 'effect'
            ? sub.effect || ''
            : sub.text || '';
    const matched = regex
      ? regex.test(raw)
      : (opts.caseSensitive ? raw : raw.toLowerCase()).includes(needle);
    if (opts.invert ? !matched : matched) {
      indices.push(i);
    }
  });

  return { indices };
}
