import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import firebaseConfig from "./firebase-applet-config.json";
import { registerFFmpegRoutes } from "./server-ffmpeg";

dotenv.config();

// In-memory server cache for instant gender conversion responses
const genderConversionCache = new Map<string, string>();

const MALE_EXACT_PAIRS: [string, string][] = [
  // Multi-word phrases with specific subject context
  ['pavitra hasti thi', 'pavitra hasti tha'],
  ['hasti thi', 'hasti tha'],
  ['rahi hoon', 'raha hoon'],
  ['rahi hu', 'raha hu'],
  ['rahi hai', 'raha hai'],
  ['rahi ho', 'raha ho'],
  ['rahi thi', 'raha tha'],
  ['rahi thhi', 'raha tha'],
  ['bol rahi', 'bol raha'],
  ['dekh rahi', 'dekh raha'],
  ['soch rahi', 'soch raha'],
  ['kar rahi', 'kar raha'],
  ['aa rahi', 'aa raha'],
  ['ja rahi', 'ja raha'],
  ['karti thi', 'karta tha'],
  ['karti thhi', 'karta tha'],

  // Subject-specific Present/Habitual phrases (Female -> Male)
  ['tum chahti', 'tum chahte'],
  ['tum karti', 'tum karte'],
  ['tum dekhti', 'tum dekhte'],
  ['tum sunti', 'tum sunte'],
  ['tum jaati', 'tum jaate'],
  ['tum bolti', 'tum bolte'],
  ['tum sochti', 'tum sochte'],
  ['tum rehti', 'tum rehte'],

  ['main chahti', 'main chahta'],
  ['main karti', 'main karta'],
  ['main dekhti', 'main dekhta'],
  ['main sunti', 'main sunta'],
  ['main jaati', 'main jaata'],
  ['main bolti', 'main bolta'],
  ['main sochti', 'main sochta'],
  ['main rehti', 'main rehta'],

  ['woh chahti', 'woh chahta'],
  ['woh karti', 'woh karta'],
  ['woh dekhti', 'woh dekhta'],
  ['woh sunti', 'woh sunta'],
  ['woh jaati', 'woh jaata'],
  ['woh bolti', 'woh bolta'],
  ['woh sochti', 'woh sochta'],
  ['woh rehti', 'woh rehta'],

  // Present/Habitual Verbs default singular male (-ta)
  ['chahti', 'chahta'],
  ['karti', 'karta'],
  ['dekhti', 'dekhta'],
  ['sunti', 'sunta'],
  ['jaati', 'jaata'],
  ['sochti', 'sochta'],
  ['manti', 'manta'],
  ['kehti', 'kehta'],
  ['rehti', 'rehta'],
  ['bolti', 'bolta'],
  ['sakti', 'sakta'],

  // Future tense verbs (Female -> Male)
  ['lungi', 'lunga'], ['loongi', 'loonga'], ['lungii', 'lungaa'],
  ['karungi', 'karunga'], ['karoongi', 'karoonga'],
  ['jaungi', 'jaunga'], ['jaaoongi', 'jaaoonga'],
  ['dungi', 'dunga'], ['doongi', 'doonga'],
  ['aungi', 'aunga'], ['aoongi', 'aaoonga'],
  ['bataungi', 'bataunga'], ['bataoongi', 'bataoonga'],
  ['dikhaungi', 'dikhaunga'], ['dikhaoongi', 'dikhaoonga'],
  ['sunungi', 'sununga'], ['sunoongi', 'sunooonga'],
  ['dekhungi', 'dekhunga'], ['dekhoongi', 'dekhoonga'],
  ['samjhaungi', 'samjhaunga'], ['samjhaoongi', 'samjhaoonga'],
  ['marungi', 'marunga'], ['maroongi', 'maroonga'],
  ['bachaungi', 'bachaunga'], ['bachaoongi', 'bachaoonga'],
  ['chhodungi', 'chhodunga'], ['chhodoongi', 'chhodoonga'],
  ['sikhaungi', 'sikhaunga'], ['sikhaoongi', 'sikhaoonga'],
  ['banungi', 'banunga'], ['banoongi', 'banoonga'],
  ['kehungi', 'kehunga'], ['kehoongi', 'kehoonga'],
  ['rahungi', 'rahunga'], ['rahoongi', 'rahoonga'],
  ['rakhungi', 'rakhunga'], ['rakhoongi', 'rakhoonga'],
  ['laungi', 'launga'], ['laoongi', 'laaoonga'],
  ['khaungi', 'khaunga'], ['khaoongi', 'khaoonga'],
  ['sochungi', 'sochunga'], ['sochoongi', 'sochoonga'],
  ['pitungi', 'pitunga'], ['jeetungi', 'jeetunga'], ['harungi', 'harunga'],

  // Single words / pronouns / adjectives
  ['thodi si', 'thoda sa'],
  ['thodi', 'thoda'],
  ['thode', 'thoda'],
  ['meri', 'mera'],
  ['uski', 'uska'],
  ['iski', 'iska'],
  ['kaisi', 'kaisa'],
  ['aisi', 'aisa'],
  ['waisi', 'waisa'],
  ['aagayi', 'aagaya'],
  ['aagai', 'aagaya'],
  ['aayi', 'aaya'],
  ['layi', 'laya'],
  ['baithi', 'baitha'],
  ['chalti', 'chalta'],
  ['chali', 'chala'],
  ['soi', 'soya'],
  ['gayi', 'gaya'],
  ['gai', 'gaya'],
  ['ladki', 'ladka'],
  ['achhi', 'achha'],
  ['achi', 'acha'],
  ['chhoti', 'chhota'],
  ['badi', 'bada'],
  ['pyaari', 'pyaara'],
  ['akeli', 'akela'],
  ['thi', 'tha'],
  ['thhi', 'tha'],
  ['thiin', 'the'],
  ['rahi', 'raha'],
  ['rhi', 'raha']
];

const FEMALE_EXACT_PAIRS: [string, string][] = [
  // Multi-word phrases
  ['pavitra hasti tha', 'pavitra hasti thi'],
  ['hasti tha', 'hasti thi'],
  ['raha hoon', 'rahi hoon'],
  ['raha hu', 'rahi hu'],
  ['raha hai', 'rahi hai'],
  ['raha ho', 'rahi ho'],
  ['raha tha', 'rahi thi'],
  ['bol raha', 'bol rahi'],
  ['dekh raha', 'dekh rahi'],
  ['soch raha', 'soch rahi'],
  ['kar raha', 'kar rahi'],
  ['aa raha', 'aa rahi'],
  ['ja raha', 'ja rahi'],
  ['karta tha', 'karti thi'],

  // Present/Habitual Verbs (Male Singular -ta & Plural -te -> Female -ti)
  ['chahte', 'chahti'], ['chahta', 'chahti'],
  ['karte', 'karti'], ['karta', 'karti'],
  ['dekhte', 'dekhti'], ['dekhta', 'dekhti'],
  ['sunte', 'sunti'], ['sunta', 'sunti'],
  ['jaate', 'jaati'], ['jaata', 'jaati'],
  ['sochte', 'sochti'], ['sochta', 'sochti'],
  ['mante', 'manti'], ['manta', 'manti'],
  ['kehte', 'kehti'], ['kehta', 'kehti'],
  ['rehte', 'rehti'], ['rehta', 'rehti'],
  ['bolte', 'bolti'], ['bolta', 'bolti'],
  ['sakte', 'sakti'], ['sakta', 'sakti'],

  // Future verbs (Male -> Female)
  ['lunga', 'lungi'], ['loonga', 'loongi'], ['lungaa', 'lungii'],
  ['karunga', 'karungi'], ['karoonga', 'karoongi'],
  ['jaunga', 'jaungi'], ['jaaoonga', 'jaoongi'],
  ['dunga', 'dungi'], ['doonga', 'doongi'],
  ['aunga', 'aungi'], ['aaoonga', 'aoongi'],
  ['bataunga', 'bataungi'], ['bataoonga', 'bataoonga'],
  ['dikhaunga', 'dikhaungi'], ['dikhaoongi', 'dikhaoongi'],
  ['sununga', 'sunungi'], ['sunooonga', 'sunoongi'],
  ['dekhunga', 'dekhungi'], ['dekhoonga', 'dekhoongi'],
  ['samjhaunga', 'samjhaungi'], ['samjhaoonga', 'samjhaoongi'],
  ['marunga', 'marungi'], ['maroongi', 'maroongi'],
  ['bachaunga', 'bachaungi'], ['bachaoonga', 'bachaoongi'],
  ['chhodunga', 'chhodungi'], ['chhodoongi', 'chhodoongi'],
  ['sikhaunga', 'sikhaungi'], ['sikhaoonga', 'sikhaoongi'],
  ['banunga', 'banungi'], ['banoonga', 'banoongi'],
  ['kehunga', 'kehungi'], ['kehoonga', 'kehoongi'],
  ['rahunga', 'rahungi'], ['rahoonga', 'rahoongi'],
  ['rakhunga', 'rakhungi'], ['rakhoonga', 'rakhoongi'],
  ['launga', 'laungi'], ['laaoonga', 'laoongi'],
  ['khaunga', 'khaungi'], ['khaoongi', 'khaoongi'],
  ['sochunga', 'sochungi'], ['sochoongi', 'sochoongi'],
  ['pitunga', 'pitungi'], ['jeetunga', 'jeetungi'], ['harunga', 'harungi'],

  // Single words / pronouns / adjectives
  ['thoda sa', 'thodi si'],
  ['thode se', 'thodi si'],
  ['thoda', 'thodi'],
  ['thode', 'thodi'],
  ['mera', 'meri'],
  ['uska', 'uski'],
  ['iska', 'iski'],
  ['kaisa', 'kaisi'],
  ['aisa', 'aisi'],
  ['waisa', 'waisi'],
  ['aagaya', 'aagayi'],
  ['aaya', 'aayi'],
  ['laya', 'layi'],
  ['baitha', 'baithi'],
  ['chalta', 'chalti'],
  ['chala', 'chali'],
  ['soya', 'soi'],
  ['gaya', 'gayi'],
  ['gai', 'gayi'],
  ['ladka', 'ladki'],
  ['achha', 'achhi'],
  ['acha', 'achi'],
  ['chhota', 'chhoti'],
  ['bada', 'badi'],
  ['pyaara', 'pyaari'],
  ['akela', 'akeli'],
  ['tha', 'thi'],
  ['thha', 'thi'],
  ['the', 'thiin'],
  ['raha', 'rahi']
];

export function transformPlainTextFallback(text: string, targetGender: 'male' | 'female'): string {
  const exactPairs = targetGender === 'male' ? MALE_EXACT_PAIRS : FEMALE_EXACT_PAIRS;
  
  // Split into ASS tags {...}, line breaks (\N, \n), and plain text parts
  const parts = text.split(/(\{.*?\}|\\N|\\n)/g);
  return parts.map(part => {
    if ((part.startsWith('{') && part.endsWith('}')) || part === '\\N' || part === '\\n') {
      return part; // keep tags and line breaks untouched
    }
    let res = part;

    // 1. Exact phrase / word replacements first
    for (const [fromW, toW] of exactPairs) {
      const regex = new RegExp(`\\b${fromW}\\b`, 'gi');
      res = res.replace(regex, (match) => {
        if (match === match.toUpperCase()) return toW.toUpperCase();
        if (match[0] === match[0].toUpperCase()) return toW.charAt(0).toUpperCase() + toW.slice(1);
        return toW.toLowerCase();
      });
    }

    // 2. Context-aware Regex Suffix Rules
    if (targetGender === 'male') {
      // Female -> Male
      // Check if preceded by Tum or Aap -> convert -ti to -te
      if (/\btum\b|\baap\b/i.test(res)) {
        res = res.replace(/\b(\w+)(hti)\b/gi, '$1hte');
        res = res.replace(/\b(\w+)(kti)\b/gi, '$1kte');
        res = res.replace(/\b(\w+)(lti)\b/gi, '$1lte');
        res = res.replace(/\b(\w+)(nti)\b/gi, '$1nte');
        res = res.replace(/\b(\w+)(rti)\b/gi, '$1rte');
      } else {
        // Default singular Male ends in -ta (-a) e.g. dekhta, chahta, karta, jaata, bolta
        res = res.replace(/\b(\w+)(hti)\b/gi, '$1hta');
        res = res.replace(/\b(\w+)(kti)\b/gi, '$1kta');
        res = res.replace(/\b(\w+)(lti)\b/gi, '$1lta');
        res = res.replace(/\b(\w+)(nti)\b/gi, '$1nta');
        res = res.replace(/\b(\w+)(rti)\b/gi, '$1rta');
      }

      // -ogi -> -oge (e.g. uthogi -> uthoge, karogi -> karoge, jaogi -> jaoge)
      res = res.replace(/\b(\w+)(ogi)\b/gi, '$1oge');
      // -ungi / -oongi -> -unga / -oonga
      res = res.replace(/\b(\w+)(oongi)\b/gi, '$1oonga');
      res = res.replace(/\b(\w+)(ungi)\b/gi, '$1unga');
      // -egi / -yegi -> -ega / -yega
      res = res.replace(/\b(\w+)(yegi)\b/gi, '$1yega');
      res = res.replace(/\b(\w+)(egi)\b/gi, '$1ega');
    } else {
      // Male -> Female
      // Both -hte/-hta -> -hti, -kte/-kta -> -kti, etc.
      res = res.replace(/\b(\w+)(hte|hta)\b/gi, '$1hti');
      res = res.replace(/\b(\w+)(kte|kta)\b/gi, '$1kti');
      res = res.replace(/\b(\w+)(lte|lta)\b/gi, '$1lti');
      res = res.replace(/\b(\w+)(nte|nta)\b/gi, '$1nti');
      res = res.replace(/\b(\w+)(rte|rta)\b/gi, '$1rti');

      // -oge -> -ogi
      res = res.replace(/\b(\w+)(oge)\b/gi, '$1ogi');
      // -unga / -oonga -> -ungi / -oongi
      res = res.replace(/\b(\w+)(oonga)\b/gi, '$1oongi');
      res = res.replace(/\b(\w+)(unga)\b/gi, '$1ungi');
      // -ega / -yega -> -egi / -yegi
      res = res.replace(/\b(\w+)(yega)\b/gi, '$1yegi');
      res = res.replace(/\b(\w+)(ega)\b/gi, '$1egi');
    }

    return res;
  }).join('');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Register real FFmpeg / libass backend endpoints
  registerFFmpegRoutes(app);

  // Initialize Gemini API client lazily
  let aiClient: GoogleGenAI | null = null;
  const getAiClient = () => {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
        aiClient = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });
      }
    }
    return aiClient;
  };

  // AI Gender Conversion API Endpoint
  app.post("/api/convert-gender", async (req, res) => {
    try {
      const { text, targetGender } = req.body || {};

      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Text field is required" });
      }

      if (targetGender !== 'male' && targetGender !== 'female') {
        return res.status(400).json({ error: "targetGender must be 'male' or 'female'" });
      }

      // 1. Check in-memory server cache
      const cacheKey = `${targetGender}::${text.trim()}`;
      if (genderConversionCache.has(cacheKey)) {
        return res.json({ 
          convertedText: genderConversionCache.get(cacheKey),
          source: "server_cache"
        });
      }

      const client = getAiClient();

      // 2. If Gemini API Key is available, use Gemini AI
      if (client) {
        try {
          const prompt = `You are a master Anime Subtitle Translator & Editor specializing in Roman Hindi / Hinglish (Hinglish / Romanized Hindi used in Anime dubs and fansubs).

YOUR GOAL:
Detect gendered words in the Roman Hindi anime subtitle line and accurately convert them to target gender: ${targetGender.toUpperCase()} (MALE or FEMALE).

INPUT SUBTITLE LINE:
"${text}"

TARGET GENDER:
${targetGender.toUpperCase()}

ROBUST ROMAN HINDI ANIME GENDER CONVERSION RULES:

1. MALE VERB ENDINGS (Singular vs Plural / Respectful):
   - Singular Male ("Main" / "Woh" / "I" / "He"): Ends in "-a" / "-ta"
     Examples: "Main chahta hu", "Woh dekhta hai", "Main karta hu", "Woh jaata hai", "Main bolta hu", "Woh sochta hai", "Main rehta hu", "Main sunta hu"
   - Plural / Honorific Male ("Tum" / "Aap" / "You" / "We"): Ends in "-e" / "-te" or "-oge"
     Examples: "Tum kya chahte ho", "Tum kya dekhte ho", "Aap kya karte hain", "Tum kab uthoge", "Tum kahan jaoge"

2. FEMALE VERB ENDINGS (Both Singular and Plural):
   - Female Verbs always end in "-i" / "-ti" or "-ogi" / "-ungi"
     Examples: "Main chahti hu", "Woh dekhti hai", "Tum kya chahti ho", "Tum kab uthogi", "Main karungi", "Main badla lungi"

3. FIRST PERSON ("Main" / "Hum" / Speaker):
   - MALE: -unga / -oonga / -raha / -karta / -gaya / -aaya / -tha / -chahta / -dekhta
   - FEMALE: -ungi / -oongi / -rahi / -karti / -gayi / -aayi / -thi / -chahti / -dekhti

4. DEMONSTRATIVES & ADJECTIVES:
   - MALE: kaisa, aisa, waisa, mera, uska, iska, bada, chhota, akela, achha, naya, tha
   - FEMALE: kaisi, aisi, waisi, meri, uski, iski, badi, chhoti, akeli, achhi, nayi, thi

ANIME HINGLISH EXAMPLES FOR FEW-SHOT INFERENCE:
- Input: "Main use dekhna chahti hu" | Target MALE -> "Main use dekhna chahta hu"
- Input: "Woh kya karti hai" | Target MALE -> "Woh kya karta hai"
- Input: "Tum kya chahte ho" | Target FEMALE -> "Tum kya chahti ho"
- Input: "Tum kya chahti ho" | Target MALE -> "Tum kya chahte ho"
- Input: "Main kya karti hu" | Target MALE -> "Main kya karta hu"
- Input: "Tum kab uthogi" | Target MALE -> "Tum kab uthoge"
- Input: "main badla lunga" | Target FEMALE -> "main badla lungi"
- Input: "main badla lungi" | Target MALE -> "main badla lunga"

STRICT FORMATTING CONSTRAINTS:
1. Preserve all ASS tags strictly: {\\pos(...)}, {\\b1}, {\\c&H...&}, {\\fad(...)}, etc.
2. Preserve all linebreaks strictly: \\N, \\n, \\r\\n.
3. Keep exact punctuation, capitalized words, sound effects, and sentence tone.
4. Output ONLY the resulting string. No explanations, no markdown code blocks (\`\`\`), no quote wrapping, no prefix/suffix.`;

          const response = await client.models.generateContent({
            model: "gemini-3.8-flash",
            contents: prompt,
            config: {
              temperature: 0.1,
              maxOutputTokens: 256,
            }
          });

          let transformed = response.text ? response.text.trim() : "";
          if (transformed.startsWith('"') && transformed.endsWith('"')) {
            transformed = transformed.slice(1, -1).trim();
          }

          if (transformed) {
            genderConversionCache.set(cacheKey, transformed);
            return res.json({
              convertedText: transformed,
              source: "gemini_ai"
            });
          }
        } catch (aiErr) {
          console.warn("Gemini AI API call failed, falling back to rule-based converter:", aiErr);
        }
      }

      // 3. Fallback to high-intelligence dynamic pattern converter
      const fallbackResult = transformPlainTextFallback(text, targetGender);
      genderConversionCache.set(cacheKey, fallbackResult);

      return res.json({
        convertedText: fallbackResult,
        source: "rule_fallback"
      });

    } catch (err: any) {
      console.error("Gender conversion error:", err);
      return res.status(500).json({ error: err?.message || "Internal server error" });
    }
  });

  // AI Anime Dialect & Tone Switcher API Endpoint
  app.post("/api/convert-tone", async (req, res) => {
    try {
      const { text, targetTone } = req.body || {};

      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Text field is required" });
      }

      const validTones = ['casual', 'formal', 'tapori', 'chibi', 'dramatic'];
      if (!targetTone || !validTones.includes(targetTone)) {
        return res.status(400).json({ error: `targetTone must be one of: ${validTones.join(', ')}` });
      }

      const client = getAiClient();
      if (!client) {
        return res.status(500).json({ error: "Gemini API client not configured" });
      }

      const toneGuides: Record<string, string> = {
        casual: "Natural Casual Anime Hinglish (e.g., 'Main tumse milne aa raha hu', 'Kya chal raha hai, buddy?'). Balanced, conversational anime dub style.",
        formal: "Polite & Respectful Formal Anime Tone (e.g., 'Aapka swagat hai, Kripya baithiye', 'Kya aap mujhe bata sakte hain?'). Uses 'Aap', 'Ji', respectful verbs.",
        tapori: "Bambaiya Action Slang / Tapori Anime Style (e.g., 'Apun idharich hai, bole toh kya scene hai?', 'Faltu mein mat bhidna'). Cool street anime dub style.",
        chibi: "Cute / Soft Chibi Anime Tone (e.g., 'Aww, kitna pyara hai na!', 'Main bhi chalungi aapke sath!'). Sweet, enthusiastic and gentle.",
        dramatic: "Epic Villain / Dramatic Anime Royalty Tone (e.g., 'Meri shakti ke aage koi nahi tik sakta!', 'Tumhara vinash nishchit hai!'). Dark, powerful, dramatic."
      };

      const prompt = `You are an expert Anime Subtitle Dubbing & Localization Specialist for Romanized Hindi / Hinglish.

YOUR TASK:
Rewrite the given anime subtitle line into the following ANIME DIALECT / TONE:
TARGET TONE: ${targetTone.toUpperCase()}
DESCRIPTION: ${toneGuides[targetTone]}

INPUT SUBTITLE LINE:
"${text.trim()}"

STRICT CONSTRAINTS:
1. Preserve all ASS subtitle formatting tags strictly: {\\pos(...)}, {\\b1}, {\\c&H...&}, {\\fad(...)}, etc.
2. Preserve line breaks: \\N, \\n.
3. Keep exact timing intent and meaning intact while rewriting in the chosen target anime dialect.
4. Output ONLY the rewritten text string. No markdown, no explanations, no wrapping quotes.`;

      const response = await client.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          temperature: 0.3,
          maxOutputTokens: 256,
        }
      });

      let transformed = response.text ? response.text.trim() : "";
      if (transformed.startsWith('"') && transformed.endsWith('"')) {
        transformed = transformed.slice(1, -1).trim();
      }

      return res.json({
        convertedText: transformed || text,
        targetTone,
        source: "gemini_3.8_flash"
      });
    } catch (err: any) {
      console.error("Tone conversion error:", err);
      return res.status(500).json({ error: err?.message || "Internal server error" });
    }
  });

  // Telegram Bot API Proxy (per-user Bot Token support + Owner-only server Secrets fallback)
  let cachedBotInfo: { username: string; firstName: string; checkedAt: number } | null = null;
  const OWNER_EMAILS = [
    "radhamadhav9874@gmail.com",
    "sole.anime.verse@gmail.com",
    "aretdhadas@gmail.com"
  ];

  const getTelegramBotToken = () => {
    const raw = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
    if (!raw || raw === "MY_TELEGRAM_BOT_TOKEN") return "";
    return raw;
  };

  const getDefaultTelegramChannel = () => {
    const raw = (process.env.TELEGRAM_CHANNEL_ID || "").trim();
    if (!raw || raw === "@your_telegram_channel") return "";
    return raw;
  };

  const verifyOwnerFirebaseToken = async (authHeader?: string): Promise<boolean> => {
    try {
      if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
      const idToken = authHeader.slice(7).trim();
      if (!idToken || !firebaseConfig?.apiKey) return false;

      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken })
        }
      );
      if (!lookupRes.ok) return false;
      const lookupData: any = await lookupRes.json();
      const user = lookupData?.users?.[0];
      return (
        typeof user?.email === "string" &&
        OWNER_EMAILS.includes(user.email.trim().toLowerCase()) &&
        user.emailVerified === true
      );
    } catch {
      return false;
    }
  };

  app.get("/api/telegram/status", async (req, res) => {
    const isOwner = await verifyOwnerFirebaseToken(req.headers.authorization);
    if (!isOwner) {
      // Never expose Owner's server bot username or private channel ID to other users
      return res.json({
        botConfigured: false,
        botUsername: null,
        botName: null,
        defaultChannel: "",
        isOwnerServerBot: false
      });
    }

    const botToken = getTelegramBotToken();
    const defaultChannel = getDefaultTelegramChannel();

    if (!botToken) {
      return res.json({
        botConfigured: false,
        botUsername: null,
        botName: null,
        defaultChannel,
        isOwnerServerBot: true
      });
    }

    if (cachedBotInfo && Date.now() - cachedBotInfo.checkedAt < 5 * 60 * 1000) {
      return res.json({
        botConfigured: true,
        botUsername: cachedBotInfo.username,
        botName: cachedBotInfo.firstName,
        defaultChannel,
        isOwnerServerBot: true
      });
    }

    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const tgData: any = await tgRes.json();
      if (tgData?.ok && tgData?.result) {
        cachedBotInfo = {
          username: tgData.result.username || "",
          firstName: tgData.result.first_name || "Telegram Bot",
          checkedAt: Date.now()
        };
        return res.json({
          botConfigured: true,
          botUsername: cachedBotInfo.username,
          botName: cachedBotInfo.firstName,
          defaultChannel,
          isOwnerServerBot: true
        });
      }
      return res.json({
        botConfigured: true,
        botUsername: null,
        botName: null,
        defaultChannel,
        isOwnerServerBot: true,
        warning: tgData?.description || "Bot token verify nahi ho paya"
      });
    } catch {
      return res.json({
        botConfigured: true,
        botUsername: null,
        botName: null,
        defaultChannel,
        isOwnerServerBot: true
      });
    }
  });

  app.post("/api/telegram/test", async (req, res) => {
    try {
      const userBotToken = typeof req.body?.botToken === "string" ? req.body.botToken.trim() : "";
      const rawChatId = typeof req.body?.chatId === "string" ? req.body.chatId.trim() : "";

      let botToken = userBotToken;
      let targetChatId = rawChatId;

      if (!botToken) {
        const isOwner = await verifyOwnerFirebaseToken(req.headers.authorization);
        if (isOwner) {
          botToken = getTelegramBotToken();
          if (!targetChatId) targetChatId = getDefaultTelegramChannel();
        }
      }

      if (!botToken) {
        return res.status(400).json({
          ok: false,
          missingToken: true,
          error: "Kripya apna Telegram Bot Token enter karein (@BotFather se milega)."
        });
      }

      const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const meData: any = await meRes.json();
      if (!meData?.ok) {
        return res.status(400).json({
          ok: false,
          error: meData?.description || "Telegram Bot Token invalid hai. Sahi token check karein."
        });
      }

      const botUsername = meData.result?.username || "";
      const botName = meData.result?.first_name || "Telegram Bot";

      if (!targetChatId) {
        return res.json({
          ok: true,
          botUsername,
          botName,
          chatTitle: null,
          chatId: null,
          message: `Bot @${botUsername} verify ho gaya! Ab apna Channel @username ya Chat ID daalein.`
        });
      }

      const chatRes = await fetch(
        `https://api.telegram.org/bot${botToken}/getChat?chat_id=${encodeURIComponent(targetChatId)}`
      );
      const chatData: any = await chatRes.json();
      if (!chatData?.ok) {
        return res.status(400).json({
          ok: false,
          botUsername,
          error: `Channel "${targetChatId}" access nahi ho raha: ${chatData?.description || "Bot ko channel me Admin banayein"}`
        });
      }

      return res.json({
        ok: true,
        botUsername,
        botName,
        chatTitle: chatData.result?.title || chatData.result?.username || targetChatId,
        chatId: targetChatId
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: err?.message || "Telegram connection test fail hua."
      });
    }
  });

  app.post("/api/telegram/send", async (req, res) => {
    try {
      const { fileName, content, botToken: rawBotToken, chatId, caption } = req.body || {};
      const userBotToken = typeof rawBotToken === "string" ? rawBotToken.trim() : "";
      const rawChatId = typeof chatId === "string" ? chatId.trim() : "";

      let botToken = userBotToken;
      let targetChatId = rawChatId;

      if (!botToken) {
        const isOwner = await verifyOwnerFirebaseToken(req.headers.authorization);
        if (isOwner) {
          botToken = getTelegramBotToken();
          if (!targetChatId) targetChatId = getDefaultTelegramChannel();
        }
      }

      if (!botToken) {
        return res.status(400).json({
          ok: false,
          missingToken: true,
          error: "Pehle apna Telegram Bot Token enter aur save karein."
        });
      }

      if (typeof content !== "string" || content.length === 0) {
        return res.status(400).json({
          ok: false,
          error: "Subtitle file content khali hai."
        });
      }

      if (!targetChatId) {
        return res.status(400).json({
          ok: false,
          missingChannel: true,
          error: "Telegram Channel @username ya Chat ID enter karein."
        });
      }

      const rawName = typeof fileName === "string" && fileName.trim() ? fileName.trim() : "subtitle.ass";
      const safeFileName = rawName.replace(/[\\/:*?"<>|]/g, "_");

      const formData = new FormData();
      formData.append("chat_id", targetChatId);
      formData.append(
        "document",
        new Blob([content], { type: "application/octet-stream" }),
        safeFileName
      );

      if (typeof caption === "string" && caption.trim().length > 0) {
        formData.append("caption", caption.trim().slice(0, 1024));
      }

      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
        method: "POST",
        body: formData
      });
      const tgData: any = await tgRes.json();

      if (!tgData?.ok) {
        return res.status(400).json({
          ok: false,
          error: tgData?.description || "Telegram ne file accept nahi ki. Bot ko channel Admin banaya hai kya check karein."
        });
      }

      return res.json({
        ok: true,
        messageId: tgData.result?.message_id,
        fileName: safeFileName,
        chatId: targetChatId,
        chatTitle: tgData.result?.chat?.title || tgData.result?.chat?.username || targetChatId
      });
    } catch (err: any) {
      console.error("Telegram send error:", err);
      return res.status(500).json({
        ok: false,
        error: err?.message || "Telegram par file send karne mein server error aaya."
      });
    }
  });

  // Serve JASSUB WebAssembly & worker JS files directly before Vite middleware
  // so Vite's /public import guard never rejects dynamic import('/jassub/*.js')
  const jassubDir =
    process.env.NODE_ENV === "production"
      ? path.join(process.cwd(), "dist", "jassub")
      : path.join(process.cwd(), "public", "jassub");
  app.use(
    "/jassub",
    express.static(jassubDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".wasm")) {
          res.setHeader("Content-Type", "application/wasm");
        } else if (filePath.endsWith(".js")) {
          res.setHeader("Content-Type", "text/javascript; charset=utf-8");
        }
      },
    })
  );

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        }
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
