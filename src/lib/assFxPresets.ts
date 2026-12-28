import { Subtitle, splitLeadingASSTags } from './subtitleUtils';

export type AssFxCategory = 'fade' | 'motion' | 'bounce' | 'glow' | 'karaoke';

export interface AssFxApplyOptions {
  playResX: number;
  playResY: number;
  speedMultiplier: number; // 0.7 = fast, 1.0 = normal, 1.4 = slow
  accentHex: string;       // e.g. "#22d3ee"
  secondaryHex: string;    // un-sung karaoke color e.g. "#e4e4e7"
}

export interface AssFxPreset {
  id: string;
  name: string;
  category: AssFxCategory;
  shortDesc: string;
  tagSummary: string;
  usesAccentColor?: boolean;
  isKaraoke?: boolean;
  apply: (sub: Subtitle, options: AssFxApplyOptions) => string;
}

/**
 * Converts #RRGGBB to ASS BGR hex string (&HBBGGRR&)
 */
export function hexToAssBGR(hex: string): string {
  const clean = (hex || '#ffffff').replace('#', '').trim();
  if (clean.length !== 6) return '&HFFFFFF&';
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  return `&H${b}${g}${r}&`;
}

/**
 * Extracts preserved structural tags (like \an, \pos, \fn, \fs, \b, \i) while stripping animation/karaoke FX tags
 * so applying a new preset never stacks duplicate \fad, \move, \t, or \k tags.
 */
export function stripAnimationFxTags(text: string): string {
  if (!text) return '';

  // Remove inline karaoke tags from the body: {\kf40}, {\k25}, {\K30}, {\ko20}
  const withoutInlineKaraoke = text.replace(/\{([^{}]*)\}/g, (_match, inner: string) => {
    let cleaned = inner;
    // Strip \t(...) animation transforms
    cleaned = cleaned.replace(/\\t\s*\([^)]*\)/g, '');
    // Strip \fad(...) and \fade(...)
    cleaned = cleaned.replace(/\\fad\s*\([^)]*\)/g, '');
    cleaned = cleaned.replace(/\\fade\s*\([^)]*\)/g, '');
    // Strip \move(...)
    cleaned = cleaned.replace(/\\move\s*\([^)]*\)/g, '');
    // Strip karaoke \kf, \ko, \K, \k
    cleaned = cleaned.replace(/\\(?:kf|ko|K|k)\d+/g, '');
    // Strip motion/fx scale/rotation/blur/spacing overrides
    cleaned = cleaned.replace(/\\(?:fscx|fscy|frx|fry|frz|fsp|blur|be|bord|shad)[\d.-]+/g, '');
    cleaned = cleaned.replace(/\\(?:1|2|3|4)?c&H[0-9A-Fa-f]{6}&?/g, '');
    cleaned = cleaned.replace(/\\(?:alpha|1a|2a|3a|4a)&H[0-9A-Fa-f]{2}&?/g, '');
    cleaned = cleaned.replace(/\\+/g, '\\').replace(/^\\$/, '').trim();
    return cleaned ? `{${cleaned}}` : '';
  });

  return withoutInlineKaraoke.replace(/\{\}/g, '');
}

/**
 * Merges a new FX override tag string into the line's leading tag block (after stripping conflicting FX tags).
 */
function applyLeadingFxTags(rawText: string, fxTags: string, stripPos = false): string {
  let base = stripAnimationFxTags(rawText);
  if (stripPos) {
    base = base.replace(/\\pos\s*\([^)]*\)/g, '').replace(/\{\}/g, '');
  }
  const { prefixTags, body } = splitLeadingASSTags(base);
  const existingInner = prefixTags ? prefixTags.slice(1, -1) : '';
  const combined = `${existingInner}${fxTags}`.replace(/\\+/g, '\\');
  return `{${combined}}${body}`;
}

/**
 * Reads an existing \pos(x,y) or computes default anchor coordinates from \an alignment + script resolution.
 */
function resolveAnchorCoords(rawText: string, playResX: number, playResY: number): { x: number; y: number; an: number } {
  const posMatch = rawText.match(/\\pos\s*\(([\d.-]+)\s*,\s*([\d.-]+)\s*\)/);
  const anMatch = rawText.match(/\\an([1-9])/);
  const an = anMatch ? parseInt(anMatch[1], 10) : 2;
  if (posMatch) {
    return {
      x: Math.round(parseFloat(posMatch[1])),
      y: Math.round(parseFloat(posMatch[2])),
      an,
    };
  }

  const pX = playResX || 1280;
  const pY = playResY || 720;
  const x = [1, 4, 7].includes(an) ? Math.round(pX * 0.12) : [3, 6, 9].includes(an) ? Math.round(pX * 0.88) : Math.round(pX * 0.5);
  const y = an >= 7 ? Math.round(pY * 0.1) : an >= 4 ? Math.round(pY * 0.5) : Math.round(pY * 0.9);
  return { x, y, an };
}

/**
 * Splits dialogue text into timed karaoke tokens (words preserving spaces and \N breaks)
 * and distributes centiseconds evenly proportional to character length across the subtitle's duration.
 */
function buildKaraokeBody(
  rawText: string,
  durationMs: number,
  kTag: 'kf' | 'k',
  speedMultiplier: number
): string {
  const cleaned = stripAnimationFxTags(rawText);
  const { body } = splitLeadingASSTags(cleaned);
  const trimmedBody = body.trim();
  if (!trimmedBody) return '';

  // Tokenize keeping \N breaks and word + trailing space chunks intact
  const tokens: string[] = [];
  const parts = trimmedBody.split(/(\\N|\n)/);
  for (const part of parts) {
    if (part === '\\N' || part === '\n') {
      tokens.push('\\N');
    } else {
      const words = part.match(/\S+\s*/g);
      if (words) {
        tokens.push(...words);
      }
    }
  }

  const singableIndices = tokens
    .map((t, i) => (t === '\\N' ? -1 : i))
    .filter((i) => i >= 0);

  if (singableIndices.length === 0) return trimmedBody;

  // Target ~92% of total cue duration (adjusted subtly by speed multiplier) so last word finishes cleanly before fade-out
  const effectiveMs = Math.max(300, Math.min(durationMs * 0.96, (durationMs * 0.92) / Math.max(0.6, Math.min(1.5, speedMultiplier))));
  const totalCs = Math.max(singableIndices.length * 4, Math.round(effectiveMs / 10));

  const weights = singableIndices.map((idx) => Math.max(1, tokens[idx].trim().length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let remainingCs = totalCs;
  const allocated = new Map<number, number>();
  singableIndices.forEach((tokenIdx, pos) => {
    if (pos === singableIndices.length - 1) {
      allocated.set(tokenIdx, Math.max(4, remainingCs));
    } else {
      const share = Math.max(4, Math.round((weights[pos] / totalWeight) * totalCs));
      const clamped = Math.min(share, Math.max(4, remainingCs - (singableIndices.length - 1 - pos) * 4));
      allocated.set(tokenIdx, clamped);
      remainingCs -= clamped;
    }
  });

  return tokens
    .map((tok, i) => {
      if (tok === '\\N') return '\\N';
      const cs = allocated.get(i) ?? 15;
      return `{\\${kTag}${cs}}${tok}`;
    })
    .join('');
}

function ms(baseMs: number, speed: number, minVal = 60, maxVal = 2500): number {
  return Math.max(minVal, Math.min(maxVal, Math.round(baseMs * speed)));
}

export const ASS_FX_PRESETS: AssFxPreset[] = [
  // --- FADE ---
  {
    id: 'op-ed-smooth-fade',
    name: 'Smooth OP/ED Fade',
    category: 'fade',
    shortDesc: 'Silky 350ms fade-in & fade-out for anime opening/ending lyrics.',
    tagSummary: '\\fad(350,350)',
    apply: (sub, opts) => {
      const durMs = Math.max(400, (sub.end - sub.start) * 1000);
      const t = Math.min(Math.floor(durMs * 0.42), ms(350, opts.speedMultiplier));
      return applyLeadingFxTags(sub.text, `\\fad(${t},${t})`);
    },
  },
  {
    id: 'quick-dialogue-fade',
    name: 'Crisp Dialogue Fade',
    category: 'fade',
    shortDesc: 'Subtle 140ms fade so regular dialogue & captions feel softer.',
    tagSummary: '\\fad(140,140)',
    apply: (sub, opts) => {
      const durMs = Math.max(300, (sub.end - sub.start) * 1000);
      const t = Math.min(Math.floor(durMs * 0.35), ms(140, opts.speedMultiplier, 50));
      return applyLeadingFxTags(sub.text, `\\fad(${t},${t})`);
    },
  },
  {
    id: 'dreamy-blur-fade',
    name: 'Dreamy Blur Focus',
    category: 'fade',
    shortDesc: 'Softly blurs into sharp focus and dissolves out — ideal for emotional ED songs.',
    tagSummary: '\\fad + \\blur8 → \\blur1',
    apply: (sub, opts) => {
      const durMs = Math.max(600, Math.round((sub.end - sub.start) * 1000));
      const tIn = Math.min(Math.floor(durMs * 0.45), ms(420, opts.speedMultiplier));
      const tOutStart = Math.max(tIn + 50, durMs - tIn);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${tIn},${tIn})\\blur7\\t(0,${tIn},\\blur0.8)\\t(${tOutStart},${durMs},\\blur7)`
      );
    },
  },

  // --- MOTION & SLIDE ---
  {
    id: 'slide-up-entrance',
    name: 'Slide Up Entrance',
    category: 'motion',
    shortDesc: 'Smooth upward glide with fade-in for OP/ED lines and lower-third signs.',
    tagSummary: '\\fad + \\move(x, y+44 → x, y)',
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const { x, y } = resolveAnchorCoords(sub.text, opts.playResX, opts.playResY);
      const tMove = Math.min(Math.floor(durMs * 0.45), ms(340, opts.speedMultiplier));
      const tFadeOut = Math.min(Math.floor(durMs * 0.3), ms(220, opts.speedMultiplier));
      const offset = Math.round((opts.playResY || 720) * 0.06);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(tMove * 0.85)},${tFadeOut})\\move(${x},${y + offset},${x},${y},0,${tMove})`,
        true
      );
    },
  },
  {
    id: 'slide-left-sign',
    name: 'Slide In Left (Sign)',
    category: 'motion',
    shortDesc: 'Glides in cleanly from the left — great for episode titles and location signs.',
    tagSummary: '\\fad + \\move(x-130, y → x, y)',
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const { x, y } = resolveAnchorCoords(sub.text, opts.playResX, opts.playResY);
      const tMove = Math.min(Math.floor(durMs * 0.45), ms(360, opts.speedMultiplier));
      const offset = Math.round((opts.playResX || 1280) * 0.1);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(tMove * 0.7)},${Math.round(tMove * 0.7)})\\move(${Math.max(20, x - offset)},${y},${x},${y},0,${tMove})`,
        true
      );
    },
  },
  {
    id: 'slide-right-sign',
    name: 'Slide In Right (Sign)',
    category: 'motion',
    shortDesc: 'Glides in from the right edge for credits, banners, and dual signs.',
    tagSummary: '\\fad + \\move(x+130, y → x, y)',
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const { x, y } = resolveAnchorCoords(sub.text, opts.playResX, opts.playResY);
      const tMove = Math.min(Math.floor(durMs * 0.45), ms(360, opts.speedMultiplier));
      const offset = Math.round((opts.playResX || 1280) * 0.1);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(tMove * 0.7)},${Math.round(tMove * 0.7)})\\move(${Math.min((opts.playResX || 1280) - 20, x + offset)},${y},${x},${y},0,${tMove})`,
        true
      );
    },
  },
  {
    id: 'cinema-tracking-expand',
    name: 'Cinema Letter Tighten',
    category: 'motion',
    shortDesc: 'Wide cinematic letter spacing that smoothly tightens into title focus.',
    tagSummary: '\\fad + \\fsp10 → \\fsp1',
    apply: (sub, opts) => {
      const durMs = Math.max(600, Math.round((sub.end - sub.start) * 1000));
      const t = Math.min(Math.floor(durMs * 0.55), ms(520, opts.speedMultiplier));
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(t * 0.65)},${Math.round(t * 0.65)})\\fsp10\\t(0,${t},0.6,\\fsp1)`
      );
    },
  },

  // --- BOUNCE & POP ---
  {
    id: 'anime-pop-in',
    name: 'Anime Pop-In',
    category: 'bounce',
    shortDesc: 'Snappy 65% → 112% → 100% overshoot pop for comedy text and reactions.',
    tagSummary: '\\fscx65\\fscy65 → 112% → 100%',
    apply: (sub, opts) => {
      const durMs = Math.max(450, Math.round((sub.end - sub.start) * 1000));
      const t1 = Math.min(Math.floor(durMs * 0.3), ms(180, opts.speedMultiplier, 80));
      const t2 = Math.min(Math.floor(durMs * 0.55), t1 + ms(140, opts.speedMultiplier, 60));
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(t1 * 0.6)},180)\\fscx65\\fscy65\\t(0,${t1},0.5,\\fscx112\\fscy112)\\t(${t1},${t2},\\fscx100\\fscy100)`
      );
    },
  },
  {
    id: 'elastic-bounce',
    name: 'Elastic Bounce',
    category: 'bounce',
    shortDesc: 'Playful squash-and-stretch rubbery bounce for lively signs and titles.',
    tagSummary: '\\fscx80\\fscy125 → bounce settle',
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const t1 = Math.min(Math.floor(durMs * 0.22), ms(140, opts.speedMultiplier, 70));
      const t2 = Math.min(Math.floor(durMs * 0.42), t1 + ms(120, opts.speedMultiplier, 60));
      const t3 = Math.min(Math.floor(durMs * 0.6), t2 + ms(110, opts.speedMultiplier, 60));
      return applyLeadingFxTags(
        sub.text,
        `\\fad(80,160)\\fscx80\\fscy126\\t(0,${t1},\\fscx116\\fscy88)\\t(${t1},${t2},\\fscx95\\fscy105)\\t(${t2},${t3},\\fscx100\\fscy100)`
      );
    },
  },
  {
    id: '3d-title-flip',
    name: '3D Perspective Flip',
    category: 'bounce',
    shortDesc: 'Tilts flat into view along the X-axis for dramatic episode title cards.',
    tagSummary: '\\frx-78 → \\frx0',
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const t = Math.min(Math.floor(durMs * 0.5), ms(380, opts.speedMultiplier));
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${Math.round(t * 0.55)},220)\\frx-78\\t(0,${t},0.55,\\frx0)`
      );
    },
  },

  // --- GLOW & SIGNS ---
  {
    id: 'neon-glow-pulse',
    name: 'Neon Glow Pulse',
    category: 'glow',
    shortDesc: 'Breathing neon outline glow pulse using your chosen accent color.',
    tagSummary: '\\3c + \\blur3 ↔ \\blur8 pulse',
    usesAccentColor: true,
    apply: (sub, opts) => {
      const durMs = Math.max(600, Math.round((sub.end - sub.start) * 1000));
      const mid = Math.round(durMs * 0.5);
      const tFade = Math.min(Math.floor(durMs * 0.3), ms(260, opts.speedMultiplier));
      const assAccent = hexToAssBGR(opts.accentHex);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${tFade},${tFade})\\1c&HFFFFFF&\\3c${assAccent}\\bord2.8\\shad0\\blur2.5\\t(0,${mid},\\blur7.5\\bord4.2)\\t(${mid},${durMs},\\blur2.5\\bord2.8)`
      );
    },
  },
  {
    id: 'aura-sign-glow',
    name: 'Soft Aura Sign',
    category: 'glow',
    shortDesc: 'Radiant colored halo outline with crisp white core for anime signs & attacks.',
    tagSummary: '\\1c White + \\3c Accent + \\blur4.5',
    usesAccentColor: true,
    apply: (sub, opts) => {
      const durMs = Math.max(400, Math.round((sub.end - sub.start) * 1000));
      const tFade = Math.min(Math.floor(durMs * 0.35), ms(280, opts.speedMultiplier));
      const assAccent = hexToAssBGR(opts.accentHex);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(${tFade},${tFade})\\1c&HFFFFFF&\\3c${assAccent}\\bord3.4\\blur4.5\\shad0`
      );
    },
  },
  {
    id: 'impact-slam',
    name: 'Impact Zoom Slam',
    category: 'glow',
    shortDesc: 'Dramatic 165% → 100% heavy slam with motion blur clearing on impact.',
    tagSummary: '\\fscx165\\blur5 → 100%\\blur0',
    usesAccentColor: true,
    apply: (sub, opts) => {
      const durMs = Math.max(400, Math.round((sub.end - sub.start) * 1000));
      const tSlam = Math.min(Math.floor(durMs * 0.4), ms(200, opts.speedMultiplier, 80));
      const assAccent = hexToAssBGR(opts.accentHex);
      return applyLeadingFxTags(
        sub.text,
        `\\fad(60,180)\\3c${assAccent}\\bord3\\fscx165\\fscy165\\blur5\\t(0,${tSlam},0.4,\\fscx100\\fscy100\\blur0.6)`
      );
    },
  },

  // --- KARAOKE ---
  {
    id: 'karaoke-smooth-sweep',
    name: 'Karaoke Smooth Sweep',
    category: 'karaoke',
    shortDesc: 'Auto-timed \\kf sweep gliding word-by-word across your OP/ED lyric.',
    tagSummary: '\\fad + \\1c Accent + {\\kf..} sweep',
    usesAccentColor: true,
    isKaraoke: true,
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const tFade = Math.min(Math.floor(durMs * 0.2), ms(200, opts.speedMultiplier, 80));
      const base = stripAnimationFxTags(sub.text);
      const { prefixTags } = splitLeadingASSTags(base);
      const existingInner = prefixTags ? prefixTags.slice(1, -1) : '';
      const assPrimary = hexToAssBGR(opts.accentHex);
      const assSecondary = hexToAssBGR(opts.secondaryHex);
      const kBody = buildKaraokeBody(sub.text, durMs, 'kf', opts.speedMultiplier);
      const header = `${existingInner}\\fad(${tFade},${tFade})\\1c${assPrimary}\\2c${assSecondary}`.replace(/\\+/g, '\\');
      return `{${header}}${kBody}`;
    },
  },
  {
    id: 'karaoke-glow-sweep',
    name: 'Karaoke Neon Glow Sweep',
    category: 'karaoke',
    shortDesc: 'OP/ED karaoke \\kf sweep combined with luminous outer glow outline.',
    tagSummary: '\\kf sweep + \\blur3.2 glow',
    usesAccentColor: true,
    isKaraoke: true,
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const tFade = Math.min(Math.floor(durMs * 0.22), ms(240, opts.speedMultiplier, 80));
      const base = stripAnimationFxTags(sub.text);
      const { prefixTags } = splitLeadingASSTags(base);
      const existingInner = prefixTags ? prefixTags.slice(1, -1) : '';
      const assPrimary = hexToAssBGR(opts.accentHex);
      const assSecondary = hexToAssBGR(opts.secondaryHex);
      const kBody = buildKaraokeBody(sub.text, durMs, 'kf', opts.speedMultiplier);
      const header = `${existingInner}\\fad(${tFade},${tFade})\\1c${assPrimary}\\2c${assSecondary}\\3c${assPrimary}\\bord2.6\\blur3.2\\shad0`.replace(/\\+/g, '\\');
      return `{${header}}${kBody}`;
    },
  },
  {
    id: 'karaoke-word-beat',
    name: 'Karaoke Word Beat (\\k)',
    category: 'karaoke',
    shortDesc: 'Crisp beat-by-beat \\k highlight snapping cleanly from word to word.',
    tagSummary: '\\fad + {\\k..} word beat',
    usesAccentColor: true,
    isKaraoke: true,
    apply: (sub, opts) => {
      const durMs = Math.max(500, Math.round((sub.end - sub.start) * 1000));
      const tFade = Math.min(Math.floor(durMs * 0.2), ms(160, opts.speedMultiplier, 60));
      const base = stripAnimationFxTags(sub.text);
      const { prefixTags } = splitLeadingASSTags(base);
      const existingInner = prefixTags ? prefixTags.slice(1, -1) : '';
      const assPrimary = hexToAssBGR(opts.accentHex);
      const assSecondary = hexToAssBGR(opts.secondaryHex);
      const kBody = buildKaraokeBody(sub.text, durMs, 'k', opts.speedMultiplier);
      const header = `${existingInner}\\fad(${tFade},${tFade})\\1c${assPrimary}\\2c${assSecondary}`.replace(/\\+/g, '\\');
      return `{${header}}${kBody}`;
    },
  },
];

export const FX_ACCENT_PALETTE = [
  { name: 'Cyan', hex: '#22d3ee' },
  { name: 'Gold', hex: '#fbbf24' },
  { name: 'Sakura', hex: '#f472b6' },
  { name: 'Crimson', hex: '#f43f5e' },
  { name: 'Emerald', hex: '#34d399' },
  { name: 'Violet', hex: '#a855f7' },
] as const;
