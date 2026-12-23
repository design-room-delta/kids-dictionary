// つかいかた: tests/run.sh（macOS に 入っている jsc で うごく）
// わざと くずした字を つくり、候補の 6つに 正解が 入るかを しらべる。
import { createRecognizer, pathToPoints, bestAssignment } from '../js/recognizer.js';

// 引数: データのファイル、1字あたりの回数、くずし方の番号（0から。はぶくと ぜんぶ）
const [dataFile, repeatText, onlyCase] = globalThis.arguments || [];
const kanji = JSON.parse(read(dataFile || 'data/kanji.json')).kanji;
const repeat = Number(repeatText || 40);
const minimum = 0.95; // 6つの候補に 入る わりあいの 合格ライン

let seed = 20261223;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const spread = (size) => (random() * 2 - 1) * size;

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** 子どもの字らしく：かたむき、のびちぢみ、線ごとのずれ、ふるえ。単位は 109 四方の字。 */
function messy(strokes) {
  const angle = spread(0.14);
  const scaleX = 1 + spread(0.2);
  const scaleY = 1 + spread(0.2);
  const shear = spread(0.12);
  return strokes.map((points) => {
    const moveX = spread(6);
    const moveY = spread(6);
    const size = 1 + spread(0.15);
    const [cx, cy] = points[Math.floor(points.length / 2)];
    const waveX = spread(2.5);
    const waveY = spread(2.5);
    const phase = random() * 6;
    return points.map(([x, y], i) => {
      const px = cx + (x - cx) * size + moveX + waveX * Math.sin(i / 3 + phase);
      const py = cy + (y - cy) * size + moveY + waveY * Math.cos(i / 3 + phase);
      const qx = px * scaleX + py * shear;
      const qy = py * scaleY;
      return [qx * Math.cos(angle) - qy * Math.sin(angle), qx * Math.sin(angle) + qy * Math.cos(angle)];
    });
  });
}

const cases = {
  'ふつうに くずした字': (s) => s,
  '書き順が ばらばら': (s) => shuffle(s),
  '線の向きが 逆のものも': (s) => shuffle(s.map((p) => (random() < 0.4 ? p.slice().reverse() : p))),
  '2本を つなげて書いた': (s) => {
    if (s.length < 2) return s;
    const i = Math.floor(random() * (s.length - 1));
    return [...s.slice(0, i), [...s[i], ...s[i + 1]], ...s.slice(i + 2)];
  },
  '1本を 2回に分けた': (s) => {
    const i = Math.floor(random() * s.length);
    const half = Math.floor(s[i].length / 2);
    return [...s.slice(0, i), s[i].slice(0, half + 1), s[i].slice(half), ...s.slice(i + 1)];
  },
};

let failed = 0;
const check = (name, ok) => {
  if (!ok) failed++;
  print(`${ok ? 'OK' : 'NG'}  ${name}`);
};

check('線の組み合わせの計算', bestAssignment([[4, 1, 3], [2, 0, 5], [3, 2, 2]]) === 5);
const recognize = createRecognizer(kanji);
check('なにも書いていないとき 候補なし', recognize([]).length === 0);
check(
  '手本どおりなら 1番目',
  kanji.every((k) => recognize(k.paths.map((d) => pathToPoints(d)))[0].kanji.char === k.char),
);

const started = Date.now();
let calls = 0;
for (const [name, change] of Object.entries(cases).filter((_, i) => !onlyCase || i === Number(onlyCase))) {
  let first = 0;
  let inSix = 0;
  let total = 0;
  const missed = {};
  for (const k of kanji) {
    for (let n = 0; n < repeat; n++) {
      const result = recognize(change(messy(k.paths.map((d) => pathToPoints(d)))));
      calls++;
      total++;
      if (result[0].kanji.char === k.char) first++;
      if (result.some((r) => r.kanji.char === k.char)) inSix++;
      else missed[k.char] = (missed[k.char] || 0) + 1;
    }
  }
  const percent = (n) => `${((n / total) * 100).toFixed(1)}%`;
  const worst = Object.entries(missed).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => c + n).join(' ');
  check(`${name}: 1番目 ${percent(first)} / 6つの中 ${percent(inSix)} ${worst}`, inSix / total >= minimum);
}
print(`${kanji.length}字、1回あたり ${((Date.now() - started) / calls).toFixed(1)}ms`);
if (failed) throw new Error(`${failed}件 しっぱい`);
