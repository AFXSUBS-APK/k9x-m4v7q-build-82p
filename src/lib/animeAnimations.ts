export interface AnimeAnimationPreset {
  id: string;
  name: string;
  animeTag?: string;
  description: string;
  accentColor: string;
  applyToText: (plainText: string) => string;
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
  const parts = plainText.split(/(\\N|\\n|\r?\n)/g);
  return parts
    .map((part) => {
      if (part === '\\N' || part === '\\n' || /^\r?\n$/.test(part)) {
        return '\\N';
      }
      return Array.from(part)
        .map((ch) => `${charTag}${ch}`)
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
    applyToText: (rawText: string) => {
      const clean = stripOverrideTagsForAnim(rawText);
      const header = '{\\fad(200,300)\\1c&HB8006A&}{\\fscx100\\fscy100\\t(0,1000,\\fscx110\\fscy110)}';
      const body = wrapCharactersWithTag(clean, '{\\alpha&H00&\\1c&Hf5f5F5&}');
      return `${header}${body}`;
    },
  },
  {
    id: 'gallus-impact-pop',
    name: 'Gallus Impact Pop',
    animeTag: 'Preset #2 · Black Clover Style',
    description: 'Punchy 120% -> 100% elastic pop bounce with soft blur, 2px black border, and crisp fade.',
    accentColor: '#38BDF8',
    applyToText: (rawText: string) => {
      const existingPos = rawText.match(/\\pos\([^)]*\)/)?.[0] || '\\pos(325,336)';
      const clean = stripOverrideTagsForAnim(rawText);
      return `{${existingPos}\\blur1.5\\3c&H000000&\\bord2\\t(0,250,\\fscx120\\fscy120)\\t(250,500,\\fscx100\\fscy100)\\fad(100,200)\\1c&HFFFFFF&}${clean}`;
    },
  },
];

