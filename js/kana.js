// かなの 変換と、読みでの さがしかた。画面(DOM)には さわらない。

/** サン → さん */
export const toHiragana = (text) =>
  text.replace(/[ァ-ヶ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));

const SMALL = { ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ' };

/** 五十音ボタンだけで さがせるように、゛゜と 小さい字を なくす。ガツ → かつ、ジュウ → しゆう */
export const simplify = (reading) =>
  toHiragana(reading)
    .replace(/-/g, '')
    .normalize('NFD')
    .replace(/[\u3099\u309a]/g, '')
    .replace(/[ぁぃぅぇぉっゃゅょゎ]/g, (letter) => SMALL[letter]);

/** typed で はじまる読みを もつ字。かえり値: [{ kanji, readings }] */
export function findByReading(kanjiList, typed) {
  if (!typed) return [];
  return kanjiList
    .map((kanji) => ({
      kanji,
      readings: [...kanji.on, ...kanji.kun].filter((reading) => simplify(reading).startsWith(typed)),
    }))
    .filter(({ readings }) => readings.length > 0);
}

/** typed の つぎに おすと 字が 見つかる かな。 */
export function nextKana(kanjiList, typed) {
  const result = new Set();
  for (const kanji of kanjiList) {
    for (const reading of [...kanji.on, ...kanji.kun]) {
      const simple = simplify(reading);
      if (simple.startsWith(typed) && simple.length > typed.length) result.add(simple[typed.length]);
    }
  }
  return result;
}
