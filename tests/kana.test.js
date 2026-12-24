import { toHiragana, simplify, findByReading, nextKana } from '../js/kana.js';

const kanji = JSON.parse(read('data/kanji.json')).kanji;
// 例は、字がふえても 答えが かわらないように、この字だけで しらべる。
const few = kanji.filter((k) => '一二三十日月火水木金土山川田人入口目手大小'.includes(k.char));
const chars = (typed, list = few) => findByReading(list, typed).map((found) => found.kanji.char).join('');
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
same('「か」で てんてんの読みも', chars('か'), '火金月川日');
same('まだ 1文字も おしていない', chars(''), '');
same('「や」の つぎは「ま」', [...nextKana(few, 'や')].join(''), 'ま');
same(
  'どの字も 読みで さがせる',
  kanji.filter((k) => [...k.on, ...k.kun].every((r) => chars(simplify(r), kanji).includes(k.char))).length,
  kanji.length,
);
if (failed) throw new Error(`${failed}件 しっぱい`);
