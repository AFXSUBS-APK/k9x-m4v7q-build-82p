export interface AnimeAnimationPreset {
  id: string;
  name: string;
  animeTag?: string;
  description: string;
  accentColor: string;
  applyToText: (plainText: string, customAssColor?: string) => string;
}

export function hexToAssBgr(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '&HFFFFFF&';
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  return `&H${b}${g}${r}&`;
}

/**
 * Strips existing ASS override blocks `{...}` while preserving `\N` line breaks.
 */
function stripOverrideTagsForAnim(raw: string): string {
  return raw.replace(/\{[^}]*\}/g, '');
}

/**
 * Wraps each visible character (excluding `\N` / `\n` line breaks) with a per-character ASS tag.
 */
function wrapCharactersWithTag(plainText: string, charTag: string): string {
  return mapCharactersStaggered(plainText, (ch) => `${charTag}${ch}`);
}

function mapCharactersStaggered(
  plainText: string,
  renderChar: (ch: string, charIdx: number) => string
): string {
  const parts = plainText.split(/(\\N|\\n|\r?\n)/g);
  let charIdx = 0;
  return parts
    .map((part) => {
      if (part === '\\N' || part === '\\n' || /^\r?\n$/.test(part)) {
        return '\\N';
      }
      return Array.from(part)
        .map((ch) => {
          const out = renderChar(ch, charIdx);
          charIdx += 1;
          return out;
        })
        .join('');
    })
    .join('');
}

export const ANIME_ANIMATION_PRESETS: AnimeAnimationPreset[] = [
  {
    id: 'crimson-scale-pulse',
    name: 'Crimson Scale Pulse',
    animeTag: 'Preset #1 · Black Clover Style',
    description: 'Smooth fade-in/out with 100% -> 110% slow zoom scale and crisp pearl-white character styling.',
    accentColor: '#B8006A',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const c1 = customAssColor || '&HB8006A&';
      const c2 = customAssColor || '&Hf5f5F5&';
      const header = `{\\fad(200,300)\\1c${c1}}{\\fscx100\\fscy100\\t(0,1000,\\fscx110\\fscy110)}`;
      const body = wrapCharactersWithTag(clean, `{\\alpha&H00&\\1c${c2}}`);
      return `${header}${body}`;
    },
  },
  {
    id: 'gallus-impact-pop',
    name: 'Gallus Impact Pop',
    animeTag: 'Preset #2 · Black Clover Style',
    description: 'Punchy 120% -> 100% elastic pop bounce with soft blur, 2px black border, and crisp fade.',
    accentColor: '#38BDF8',
    applyToText: (rawText: string, customAssColor?: string) => {
      const existingPos = rawText.match(/\\pos\([^)]*\)/)?.[0] || '\\pos(325,336)';
      const clean = stripOverrideTagsForAnim(rawText);
      const c = customAssColor || '&HFFFFFF&';
      return `{${existingPos}\\blur1.5\\3c&H000000&\\bord2\\t(0,250,\\fscx120\\fscy120)\\t(250,500,\\fscx100\\fscy100)\\fad(100,200)\\1c${c}}${clean}`;
    },
  },
  {
    id: 'elastic-jelly-wave',
    name: 'Elastic Jelly Wave',
    animeTag: 'Preset #3 · Staggered 40ms',
    description: 'Per-character 40ms staggered squash & stretch elastic bounce reveal with dark-to-white flash.',
    accentColor: '#A855F7',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const startC = customAssColor || '&H1f1a1A&';
      const endC = customAssColor || '&HffffFF&';
      const header = `{\\fad(800,300)\\1c${startC}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 40;
        return `{\\alpha&HFF&\\fscx100\\fscy1\\blur0\\1c${startC}\\fax0\\bord1\\t(${t0},${t0 + 120},\\alpha&H00&\\fscy160\\fscx80)\\t(${t0 + 120},${t0 + 220},\\fscy60\\fscx130\\1c${endC})\\t(${t0 + 220},${t0 + 320},\\fscy115\\fscx92)\\t(${t0 + 320},${t0 + 420},\\fscy100\\fscx100\\1c${endC})}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'mana-zone-flicker',
    name: 'Mana Zone Flicker',
    animeTag: 'Preset #4 · Staggered 40ms',
    description: 'Electric mana-spark flicker reveal per character (40ms stagger) settling into glowing ice-white.',
    accentColor: '#60A5FA',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&HFFF8E8&';
      const header = `{\\fad(200,300)\\1c${customAssColor || '&HFFB76F&'}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 40;
        return `{\\alpha&HFF&\\fscx100\\fscy100\\blur0\\1c${baseC}\\fax0\\bord2\\t(${t0},${t0 + 40},\\alpha&H00&)\\t(${t0 + 40},${t0 + 80},\\alpha&HE6&)\\t(${t0 + 80},${t0 + 120},\\alpha&H00&)\\t(${t0 + 120},${t0 + 170},\\alpha&HCC&)\\t(${t0 + 170},${t0 + 220},\\alpha&H00&)\\t(${t0 + 220},${t0 + 400},\\1c${endC})}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'shadow-blur-reveal',
    name: 'Shadow Blur Reveal',
    animeTag: 'Preset #5 · Staggered 40ms',
    description: 'Blur-to-sharp character reveal (40ms stagger) with 3px border pulse and 800ms fade.',
    accentColor: '#6366F1',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&Hf5f5F5&';
      const header = `{\\fad(800,300)\\1c${customAssColor || '&H32242D&'}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 40;
        return `{\\alpha&HFF&\\fscx100\\fscy100\\blur10\\1c${baseC}\\fax0\\bord1\\t(${t0},${t0 + 200},\\alpha&H00&\\blur0\\bord3)\\t(${t0 + 200},${t0 + 500},\\1c${endC}\\bord1)}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'equus-stretch-snap',
    name: 'Equus Stretch Snap',
    animeTag: 'Preset #6 · Staggered 90ms',
    description: '90ms staggered horizontal stretch-in (1% -> 130% -> 100%) settling into sleek silver.',
    accentColor: '#94A3B8',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&Ha8a8A8&';
      const header = `{\\fad(200,300)\\1c${baseC}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 90;
        return `{\\alpha&HFF&\\fscx1\\fscy100\\blur0\\1c${baseC}\\fax0\\bord1\\t(${t0},${t0 + 160},\\alpha&H00&\\fscx130\\1c${baseC})\\t(${t0 + 160},${t0 + 300},\\fscx100\\1c${endC})}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'shadow-magic-flicker',
    name: 'Shadow Magic Flicker',
    animeTag: 'Preset #7 · Staggered 30ms',
    description: 'Fast 30ms staggered shadow-magic flicker reveal with 800ms fade and crisp 1px outline.',
    accentColor: '#8B5CF6',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&HFFFFFF&';
      const header = `{\\fad(800,300)\\1c${customAssColor || '&H4a463B&'}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 30;
        return `{\\alpha&HFF&\\fscx100\\fscy100\\blur0\\1c${baseC}\\fax0\\bord1\\t(${t0},${t0 + 40},\\alpha&H00&)\\t(${t0 + 40},${t0 + 80},\\alpha&HE6&)\\t(${t0 + 80},${t0 + 120},\\alpha&H00&)\\t(${t0 + 120},${t0 + 170},\\alpha&HCC&)\\t(${t0 + 170},${t0 + 220},\\alpha&H00&)\\t(${t0 + 220},${t0 + 400},\\1c${endC})}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'dark-garden-slash',
    name: 'Dark Garden Slash',
    animeTag: 'Preset #8 · Staggered 40ms',
    description: '40ms staggered tall-stretch drop slam (500% -> 100%) with white flash & deep crimson finish.',
    accentColor: '#E11D48',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&Hb8375E&';
      const flashC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&H9c2836&';
      const header = `{\\fad(200,300)\\1c${baseC}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 40;
        return `{\\alpha&HFF&\\fscx60\\fscy500\\blur8\\1c${baseC}\\fax0\\bord3\\t(${t0},${t0 + 60},\\alpha&H00&\\fscx100\\fscy100\\blur0)\\t(${t0 + 60},${t0 + 100},\\fscx140\\fscy60\\1c${flashC})\\t(${t0 + 100},${t0 + 180},\\fscx100\\fscy100\\1c${endC})}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'devil-union-flash',
    name: 'Devil Union Flash',
    animeTag: 'Preset #9 · Staggered 40ms',
    description: 'Fast 40ms borderless blur-to-sharp white flash settling into deep crimson.',
    accentColor: '#DC2626',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const baseC = customAssColor || '&HffffFF&';
      const endC = customAssColor || '&Hab2232&';
      const header = `{\\fad(200,300)\\1c${customAssColor || '&Hb8375E&'}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const t0 = charIdx * 40;
        return `{\\alpha&HFF&\\fscx100\\fscy100\\blur10\\1c${baseC}\\fax0\\bord0\\t(${t0},${t0 + 40},\\alpha&H00&\\blur0\\bord0)\\t(${t0 + 40},${t0 + 100},\\1c${endC}\\bord0)}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'dual-pulse-strobe',
    name: 'Dual Pulse Strobe',
    animeTag: 'Preset #10 · Alternating 200ms',
    description: 'Checkerboard alternating 200ms color pulse between highlight and charcoal across odd/even letters.',
    accentColor: '#F59E0B',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const lightC = customAssColor || '&HffffFF&';
      const darkC = '&H383838&';
      const header = `{\\fad(200,300)\\1c${darkC}}`;
      const body = mapCharactersStaggered(clean, (ch, charIdx) => {
        const isEven = charIdx % 2 === 0;
        const startC = isEven ? lightC : darkC;
        let steps = '';
        for (let t = 0; t < 3200; t += 200) {
          const nextC = ((t / 200) % 2 === 0) ? (isEven ? darkC : lightC) : (isEven ? lightC : darkC);
          steps += `\\t(${t},${t + 200},\\1c${nextC})`;
        }
        return `{\\alpha&H00&\\1c${startC}${steps}}${ch}`;
      });
      return `${header}${body}`;
    },
  },
  {
    id: 'devil-flame-surge',
    name: 'Devil Flame Surge',
    animeTag: 'Preset #11 · Black Clover Style',
    description: '800ms smooth fade-in with 500ms 110% zoom surge in blazing flame-red.',
    accentColor: '#EF4444',
    applyToText: (rawText: string, customAssColor?: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const headerC = customAssColor || '&H0073FF&';
      const charC = customAssColor || '&H2424FF&';
      const header = `{\\fad(800,300)\\1c${headerC}}{\\fscx100\\fscy100\\t(0,500,\\fscx110\\fscy110)}`;
      const body = wrapCharactersWithTag(clean, `{\\alpha&H00&\\1c${charC}}`);
      return `${header}${body}`;
    },
  },
];

