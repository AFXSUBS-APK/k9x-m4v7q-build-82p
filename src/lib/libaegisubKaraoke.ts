/**
 * TypeScript port of libaegisub kana_table.cpp + karaoke_matcher.cpp (#8).
 * Hiragana/Katakana <-> Romaji lookup and kanji lookahead karaoke syllable auto-matcher.
 */

export interface KanaPair {
  kana: string;
  romaji: string;
}

const KANA_PAIRS: KanaPair[] = [
  ['ぁ', 'a'], ['あ', 'a'], ['ぃ', 'i'], ['い', 'i'], ['ぅ', 'u'], ['う', 'u'], ['ぇ', 'e'], ['え', 'e'], ['ぉ', 'o'], ['お', 'o'],
  ['か', 'ka'], ['が', 'ga'], ['き', 'ki'], ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'],
  ['ぎ', 'gi'], ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'], ['く', 'ku'], ['ぐ', 'gu'],
  ['け', 'ke'], ['げ', 'ge'], ['こ', 'ko'], ['ご', 'go'], ['さ', 'sa'], ['ざ', 'za'],
  ['し', 'shi'], ['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho'],
  ['じ', 'ji'], ['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo'], ['す', 'su'], ['ず', 'zu'],
  ['せ', 'se'], ['ぜ', 'ze'], ['そ', 'so'], ['ぞ', 'zo'], ['た', 'ta'], ['だ', 'da'],
  ['ち', 'chi'], ['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho'],
  ['ぢ', 'ji'], ['ぢゃ', 'ja'], ['ぢゅ', 'ju'], ['ぢょ', 'jo'],
  ['っ', 'c'], ['っ', 'k'], ['っ', 'p'], ['っ', 's'], ['っ', 't'],
  ['つ', 'tsu'], ['づ', 'zu'], ['て', 'te'], ['で', 'de'], ['と', 'to'], ['ど', 'do'],
  ['な', 'na'], ['に', 'ni'], ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no'],
  ['は', 'ha'], ['は', 'wa'], ['ば', 'ba'], ['ぱ', 'pa'],
  ['ひ', 'hi'], ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'],
  ['び', 'bi'], ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
  ['ぴ', 'pi'], ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo'],
  ['ふ', 'fu'], ['ぶ', 'bu'], ['ぷ', 'pu'], ['へ', 'he'], ['へ', 'e'], ['べ', 'be'], ['ぺ', 'pe'],
  ['ほ', 'ho'], ['ぼ', 'bo'], ['ぽ', 'po'], ['ま', 'ma'],
  ['み', 'mi'], ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'], ['む', 'mu'], ['め', 'me'], ['も', 'mo'],
  ['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo'], ['ら', 'ra'],
  ['り', 'ri'], ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro'],
  ['わ', 'wa'], ['ゐ', 'wi'], ['ゑ', 'we'], ['を', 'wo'], ['ん', 'm'], ['ん', 'n'],
  // Katakana
  ['ァ', 'a'], ['ア', 'a'], ['ィ', 'i'], ['イ', 'i'], ['イェ', 'ye'],
  ['ゥ', 'u'], ['ウ', 'u'], ['ウィ', 'wi'], ['ウェ', 'we'], ['ウォ', 'wo'],
  ['ェ', 'e'], ['エ', 'e'], ['ォ', 'o'], ['オ', 'o'], ['カ', 'ka'], ['ガ', 'ga'],
  ['キ', 'ki'], ['キャ', 'kya'], ['キュ', 'kyu'], ['キョ', 'kyo'],
  ['ギ', 'gi'], ['ギャ', 'gya'], ['ギュ', 'gyu'], ['ギョ', 'gyo'], ['ク', 'ku'], ['グ', 'gu'],
  ['ケ', 'ke'], ['ゲ', 'ge'], ['コ', 'ko'], ['ゴ', 'go'], ['サ', 'sa'], ['ザ', 'za'],
  ['シ', 'shi'], ['シェ', 'she'], ['シャ', 'sha'], ['シュ', 'shu'], ['ショ', 'sho'],
  ['ジ', 'ji'], ['ジェ', 'je'], ['ジャ', 'ja'], ['ジュ', 'ju'], ['ジョ', 'jo'], ['ス', 'su'], ['ズ', 'zu'],
  ['セ', 'se'], ['ゼ', 'ze'], ['ソ', 'so'], ['ゾ', 'zo'], ['タ', 'ta'], ['ダ', 'da'],
  ['チ', 'chi'], ['チェ', 'che'], ['チャ', 'cha'], ['チュ', 'chu'], ['チョ', 'cho'],
  ['ヂ', 'ji'], ['ヂャ', 'ja'], ['ヂュ', 'ju'], ['ヂョ', 'jo'],
  ['ッ', 'c'], ['ッ', 'k'], ['ッ', 'p'], ['ッ', 's'], ['ッ', 't'],
  ['ツ', 'tsu'], ['ツァ', 'tsa'], ['ツィ', 'tsi'], ['ツェ', 'tse'], ['ツォ', 'tso'], ['ヅ', 'zu'],
  ['テ', 'te'], ['ティ', 'ti'], ['テゥ', 'tu'], ['テュ', 'tyu'],
  ['デ', 'de'], ['ディ', 'di'], ['デゥ', 'du'], ['デゥ', 'dyu'], ['ト', 'to'], ['ド', 'do'],
  ['ナ', 'na'], ['ニ', 'ni'], ['ニャ', 'nya'], ['ニュ', 'nyu'], ['ニョ', 'nyo'], ['ヌ', 'nu'], ['ネ', 'ne'], ['ノ', 'no'],
  ['ハ', 'ha'], ['バ', 'ba'], ['パ', 'pa'],
  ['ヒ', 'hi'], ['ヒャ', 'hya'], ['ヒュ', 'hyu'], ['ヒョ', 'hyo'],
  ['ビ', 'bi'], ['ビャ', 'bya'], ['ビュ', 'byu'], ['ビョ', 'byo'],
  ['ピ', 'pi'], ['ピャ', 'pya'], ['ピュ', 'pyu'], ['ピョ', 'pyo'],
  ['フ', 'fu'], ['ファ', 'fa'], ['フィ', 'fi'], ['フェ', 'fe'], ['フォ', 'fo'], ['フュ', 'fyu'],
  ['ブ', 'bu'], ['プ', 'pu'], ['ヘ', 'he'], ['ベ', 'be'], ['ペ', 'pe'], ['ホ', 'ho'], ['ボ', 'bo'], ['ポ', 'po'],
  ['マ', 'ma'], ['ミ', 'mi'], ['ミャ', 'mya'], ['ミュ', 'myu'], ['ミョ', 'myo'], ['ム', 'mu'], ['メ', 'me'], ['モ', 'mo'],
  ['ヤ', 'ya'], ['ユ', 'yu'], ['ヨ', 'yo'], ['ラ', 'ra'],
  ['リ', 'ri'], ['リャ', 'rya'], ['リュ', 'ryu'], ['リョ', 'ryo'], ['ル', 'ru'], ['レ', 're'], ['ロ', 'ro'],
  ['ワ', 'wa'], ['ヰ', 'wi'], ['ヱ', 'we'], ['ヲ', 'wo'], ['ン', 'm'], ['ン', 'n'],
  ['ヴ', 'vu'], ['ヴァ', 'va'], ['ヴィ', 'vi'], ['ヴェ', 've'], ['ヴォ', 'vo'], ['ヴャ', 'vya'], ['ヴュ', 'vyu'], ['ヴョ', 'vyo'],
  ['ー', 'a'], ['ー', 'e'], ['ー', 'i'], ['ー', 'o'], ['ー', 'u'],
].map(([kana, romaji]) => ({ kana, romaji }));

const KANA_TO_ROMAJI = new Map<string, string[]>();
const ROMAJI_TO_KANA = new Map<string, KanaPair[]>();

for (const pair of KANA_PAIRS) {
  const rList = KANA_TO_ROMAJI.get(pair.kana) ?? [];
  rList.push(pair.romaji);
  KANA_TO_ROMAJI.set(pair.kana, rList);

  const kList = ROMAJI_TO_KANA.get(pair.romaji) ?? [];
  kList.push(pair);
  ROMAJI_TO_KANA.set(pair.romaji, kList);
}

export function kanaToRomaji(kana: string): string[] {
  return KANA_TO_ROMAJI.get(kana) ?? [];
}

export function romajiToKana(romaji: string): KanaPair[] {
  const lower = romaji.toLowerCase();
  for (let len = Math.min(3, lower.length); len > 0; len--) {
    const matches = ROMAJI_TO_KANA.get(lower.slice(0, len));
    if (matches && matches.length > 0) return matches;
  }
  return [];
}

export interface KaraokeMatchResult {
  sourceLength: number;
  destinationLength: number;
}

const isWs = (s: string) => s.trim().length === 0;
const primaryCollator =
  typeof Intl !== 'undefined' ? new Intl.Collator(undefined, { sensitivity: 'base' }) : null;

function primaryEq(a: string, b: string): boolean {
  return primaryCollator ? primaryCollator.compare(a, b) === 0 : a.toLowerCase() === b.toLowerCase();
}

/**
 * Port of `agi::auto_match_karaoke` from `karaoke_matcher.cpp`.
 */
export function autoMatchKaraoke(
  sourceStrings: string[],
  destString: string
): KaraokeMatchResult {
  if (sourceStrings.length === 0 || !destString) {
    return { sourceLength: 0, destinationLength: 0 };
  }

  let sourceLength = 1;
  let destinationLength = 0;
  let src = sourceStrings[0].toLowerCase();
  const dstChars = Array.from(destString);
  let dstIdx = 0;

  const eatWhitespace = (): boolean => {
    src = src.replace(/^\s+/, '');
    while (dstIdx < dstChars.length && isWs(dstChars[dstIdx])) {
      dstIdx++;
      destinationLength++;
    }
    if (dstIdx >= dstChars.length) {
      sourceLength = sourceStrings.length;
      return true;
    }
    return src.length === 0;
  };

  if (eatWhitespace()) return { sourceLength, destinationLength };

  while (src.length > 0) {
    const firstSrc = Array.from(src)[0];
    if (primaryEq(firstSrc, dstChars[dstIdx])) {
      dstIdx++;
      destinationLength++;
      src = src.slice(firstSrc.length);
      if (eatWhitespace()) return { sourceLength, destinationLength };
      continue;
    }

    const dstTail = dstChars.slice(dstIdx).join('');
    let matched = false;
    for (const kp of romajiToKana(src)) {
      if (dstTail.startsWith(kp.kana)) {
        src = src.slice(kp.romaji.length);
        const consumed = Array.from(kp.kana).length;
        dstIdx += consumed;
        destinationLength += consumed;
        if (eatWhitespace()) return { sourceLength, destinationLength };
        matched = true;
        break;
      }
    }
    if (!matched) break;
  }

  if (dstChars.length - dstIdx === 1) {
    return { sourceLength: sourceStrings.length, destinationLength: destinationLength + 1 };
  }

  const MAX_CHAR_LEN = 5;
  const DST_LOOKAHEAD_MAX = 3;

  for (let lookahead = 0; lookahead < DST_LOOKAHEAD_MAX; lookahead++) {
    dstIdx++;
    if (dstIdx >= dstChars.length) break;

    const translit: string[] = [];
    if (dstIdx + 1 < dstChars.length) {
      translit.push(...kanaToRomaji(dstChars[dstIdx] + dstChars[dstIdx + 1]));
    }
    translit.push(...kanaToRomaji(dstChars[dstIdx]));

    const srcLookaheadMax = (lookahead + 1) * MAX_CHAR_LEN;
    let srcLookaheadPos = 0;

    for (const syl of sourceStrings) {
      if (isWs(syl)) continue;
      if (++srcLookaheadPos === 1) continue;
      if (srcLookaheadPos > srcLookaheadMax) break;

      const lsyl = syl.toLowerCase();
      if (
        !syl.startsWith(dstChars[dstIdx]) &&
        !translit.some((tr) => lsyl.startsWith(tr))
      ) {
        continue;
      }

      if (srcLookaheadPos === 2) {
        return { sourceLength, destinationLength: destinationLength + lookahead + 1 };
      }

      return {
        sourceLength: Math.max(1, Math.round((srcLookaheadPos - 1) / (lookahead + 1))),
        destinationLength: destinationLength + 1,
      };
    }
  }

  return {
    sourceLength,
    destinationLength: Math.max(destinationLength, 1),
  };
}
