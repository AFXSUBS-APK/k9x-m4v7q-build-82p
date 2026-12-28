/**
 * Anime Tone & Dialect Utilities powered by Gemini 3.8 Flash
 */

export type AnimeTone = 'casual' | 'formal' | 'tapori' | 'chibi' | 'dramatic';

export interface ToneOption {
  id: AnimeTone;
  label: string;
  badge: string;
  icon: string;
  description: string;
  example: string;
}

export const ANIME_TONE_OPTIONS: ToneOption[] = [
  {
    id: 'casual',
    label: 'Casual Hinglish',
    badge: 'Standard Dub',
    icon: '💬',
    description: 'Natural Anime dub style balance of English & Roman Hindi',
    example: 'Main tumse milne aa raha hu.'
  },
  {
    id: 'formal',
    label: 'Formal & Respectful',
    badge: 'Aap / Ji',
    icon: '🎩',
    description: 'Polite, honorific tone with respectful verbs',
    example: 'Aapka swagat hai, Kripya padhariye.'
  },
  {
    id: 'tapori',
    label: 'Tapori / Action Slang',
    badge: 'Bambaiya',
    icon: '🔥',
    description: 'Bambaiya street anime dub style (Apun / Bole toh / Bhai)',
    example: 'Apun idharich hai, bole toh kya scene hai?'
  },
  {
    id: 'chibi',
    label: 'Cute / Soft Chibi',
    badge: 'Sweet Anime',
    icon: '🌸',
    description: 'Enthusiastic, gentle and cute anime voice',
    example: 'Aww, main bhi aapke sath chalungi na!'
  },
  {
    id: 'dramatic',
    label: 'Epic Villain / Dramatic',
    badge: 'Dark Royalty',
    icon: '👑',
    description: 'Intense, dark, royal anime dialogue tone',
    example: 'Meri shakti ke aage tumhara vinash nishchit hai!'
  }
];

const TONE_CONVERSION_CACHE = new Map<string, string>();

export async function convertTextToneWithAI(
  text: string,
  targetTone: AnimeTone
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;

  const cacheKey = `${targetTone}::${trimmed}`;
  if (TONE_CONVERSION_CACHE.has(cacheKey)) {
    return TONE_CONVERSION_CACHE.get(cacheKey)!;
  }

  try {
    const res = await fetch('/api/convert-tone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed, targetTone })
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.convertedText && typeof data.convertedText === 'string') {
        const result = data.convertedText;
        TONE_CONVERSION_CACHE.set(cacheKey, result);
        return result;
      }
    }
  } catch (err) {
    console.warn("Tone conversion request failed:", err);
  }

  return text;
}
