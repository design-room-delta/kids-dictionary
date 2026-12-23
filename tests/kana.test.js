import { toHiragana, simplify, findByReading, nextKana } from '../js/kana.js';

const kanji = JSON.parse(read('data/kanji.json')).kanji;
const chars = (typed) => findByReading(kanji, typed).map((found) => found.kanji.char).join('');
let failed = 0;
function same(name, actual, expected) {
  const ok = actual === expected;
  if (!ok) failed++;
  print(`${ok ? 'OK' : 'NG'}  ${name}${ok ? '' : `: ${actual} / 正しくは ${expected}`}`);
}

same('カタカナを ひらがなに', toHiragana('ニュウ'), 'にゅう');
same('てんてん・小さい字を なくす', simplify('ジュウ') + simplify('みっ-つ') + simplify('ガツ'), 'しゆうみつつかつ');
same('「や」で 山', chars('や'), '山');
same('「はい」で 入', chars('はい'), '入');
same('「か」で てんてんの読みも', chars('か'), '日月火金川');
same('まだ 1文字も おしていない', chars(''), '');
same('「や」の つぎは「ま」', [...nextKana(kanji, 'や')].join(''), 'ま');
same(
  'どの字も 読みで さがせる',
  kanji.filter((k) => [...k.on, ...k.kun].every((r) => chars(simplify(r)).includes(k.char))).length,
  kanji.length,
);
if (failed) throw new Error(`${failed}件 しっぱい`);
