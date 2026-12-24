// てがき にんしき：かいた線と、かん字の線データを くらべて にている順に ならべる。
// 画面(DOM)には さわらない。書き順・線の向き・画数が ちがっていても さがせるようにしている。

const POINTS_PER_STROKE = 16;
const CLOUD_SPACING = 0.1; // 字ぜんたいを 1 としたときの 点の間かく
const UNMATCHED_COST = 0.4; // 線が 多い・足りない ときの 1本あたりの 減点
const REVERSED_COST = 0.02; // 線の向きが 逆のときの 減点（小さめ）
const STROKE_WEIGHT = 0.5;
const CLOUD_WEIGHT = 1;

// Math.hypot は おそいので つかわない。
const distance = (a, b) => {
  const x = a[0] - b[0];
  const y = a[1] - b[1];
  return Math.sqrt(x * x + y * y);
};

/** SVG の path（M/C/S と その小文字だけ）を 点の列に する。 */
export function pathToPoints(d, stepsPerCurve = 12) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) || [];
  const points = [];
  let i = 0;
  let command = '';
  let x = 0;
  let y = 0;
  let controlX = 0;
  let controlY = 0;
  const next = () => Number(tokens[i++]);

  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    const relative = command === command.toLowerCase();
    const baseX = relative ? x : 0;
    const baseY = relative ? y : 0;
    const type = command.toUpperCase();

    if (type === 'M') {
      x = baseX + next();
      y = baseY + next();
      controlX = x;
      controlY = y;
      points.push([x, y]);
    } else if (type === 'C' || type === 'S') {
      let x1 = 2 * x - controlX;
      let y1 = 2 * y - controlY;
      if (type === 'C') {
        x1 = baseX + next();
        y1 = baseY + next();
      }
      const x2 = baseX + next();
      const y2 = baseY + next();
      const endX = baseX + next();
      const endY = baseY + next();
      for (let step = 1; step <= stepsPerCurve; step++) {
        const t = step / stepsPerCurve;
        const u = 1 - t;
        points.push([
          u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * endX,
          u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * endY,
        ]);
      }
      controlX = x2;
      controlY = y2;
      x = endX;
      y = endY;
    } else {
      throw new Error(`使えない path の命令です: ${command}`);
    }
  }
  return points;
}

function strokeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i]);
  return total;
}

/** 線の上に 同じ間かくで count こ の点を おく。 */
function resample(points, count) {
  const total = strokeLength(points);
  if (total === 0) return Array.from({ length: count }, () => points[0]);
  const result = [points[0]];
  let walked = 0;
  let segment = 1;
  for (let k = 1; k < count; k++) {
    const target = (total * k) / (count - 1);
    while (
      segment < points.length - 1 &&
      walked + distance(points[segment - 1], points[segment]) < target
    ) {
      walked += distance(points[segment - 1], points[segment]);
      segment++;
    }
    const from = points[segment - 1];
    const to = points[segment];
    const length = distance(from, to);
    const t = length === 0 ? 0 : Math.min(1, (target - walked) / length);
    result.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
  }
  return result;
}

/** 大きさと 場所を そろえて、くらべやすい形に する。 */
export function prepare(strokes) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const stroke of strokes) {
    for (const [x, y] of stroke) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  // 「一」のような 平たい字を のばしすぎないように、たて横の比は 半分までに おさえる。
  const longest = Math.max(maxX - minX, maxY - minY) || 1;
  const width = Math.max(maxX - minX, longest / 2);
  const height = Math.max(maxY - minY, longest / 2);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const scaled = strokes.map((stroke) =>
    stroke.map(([x, y]) => [(x - centerX) / width, (y - centerY) / height]),
  );

  const cloud = [];
  for (const stroke of scaled) {
    const count = Math.max(2, Math.round(strokeLength(stroke) / CLOUD_SPACING) + 1);
    const points = resample(stroke, count);
    points.forEach((point, i) => {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const length = distance(a, b) || 1;
      cloud.push([point[0], point[1], (b[0] - a[0]) / length, (b[1] - a[1]) / length]);
    });
  }
  return { strokes: scaled.map((stroke) => resample(stroke, POINTS_PER_STROKE)), cloud };
}

function strokeDistance(a, b) {
  let forward = 0;
  let backward = 0;
  for (let i = 0; i < a.length; i++) {
    forward += distance(a[i], b[i]);
    backward += distance(a[i], b[b.length - 1 - i]);
  }
  return Math.min(forward / a.length, backward / a.length + REVERSED_COST);
}

/** 線どうしの いちばんよい組み合わせの 合計（ハンガリアン法）。cost は 正方行列。 */
export function bestAssignment(cost) {
  const n = cost.length;
  const u = new Array(n + 1).fill(0);
  const v = new Array(n + 1).fill(0);
  const match = new Array(n + 1).fill(0);
  const way = new Array(n + 1).fill(0);
  for (let row = 1; row <= n; row++) {
    match[0] = row;
    let column = 0;
    const smallest = new Array(n + 1).fill(Infinity);
    const used = new Array(n + 1).fill(false);
    do {
      used[column] = true;
      const currentRow = match[column];
      let delta = Infinity;
      let nextColumn = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const reduced = cost[currentRow - 1][j - 1] - u[currentRow] - v[j];
        if (reduced < smallest[j]) {
          smallest[j] = reduced;
          way[j] = column;
        }
        if (smallest[j] < delta) {
          delta = smallest[j];
          nextColumn = j;
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[match[j]] += delta;
          v[j] -= delta;
        } else {
          smallest[j] -= delta;
        }
      }
      column = nextColumn;
    } while (match[column] !== 0);
    do {
      const previous = way[column];
      match[column] = match[previous];
      column = previous;
    } while (column !== 0);
  }
  return -v[0];
}

function strokesScore(a, b) {
  const n = Math.max(a.length, b.length);
  const cost = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) =>
      i < a.length && j < b.length ? strokeDistance(a[i], b[j]) : UNMATCHED_COST,
    ),
  );
  return bestAssignment(cost) / n;
}

/** 点の集まりどうしの ちがい。合計が limit を こえると わかったら、とちゅうで やめて Infinity を かえす。 */
function oneWayCloud(from, to, limit) {
  const stopAt = limit * from.length;
  let total = 0;
  for (let i = 0; i < from.length; i++) {
    const [x, y, dx, dy] = from[i];
    let best = Infinity;
    for (let j = 0; j < to.length; j++) {
      const point = to[j];
      const moveX = x - point[0];
      const moveY = y - point[1];
      const value =
        Math.sqrt(moveX * moveX + moveY * moveY) + 0.12 * (1 - Math.abs(dx * point[2] + dy * point[3]));
      if (value < best) best = value;
    }
    total += best;
    if (total > stopAt) return Infinity;
  }
  return total / from.length;
}

function cloudScore(a, b, limit) {
  const there = oneWayCloud(a, b, limit * 2);
  if (there === Infinity) return Infinity;
  return (there + oneWayCloud(b, a, limit * 2 - there)) / 2;
}

/** kanjiList: [{ char, paths }]。かえり値の関数に 線の列 [[[x, y], ...], ...] を わたす。 */
export function createRecognizer(kanjiList) {
  const templates = kanjiList.map((kanji) => ({
    kanji,
    shape: prepare(kanji.paths.map((d) => pathToPoints(d))),
  }));
  return function recognize(strokes, limit = 6) {
    const drawn = strokes.filter((stroke) => stroke.length > 1);
    if (drawn.length === 0) return [];
    const shape = prepare(drawn);
    // 線の組み合わせで にている順に しらべ、もう limit 番目までに 入れない字は 計算を はぶく。
    const waiting = templates
      .map(({ kanji, shape: template }) => ({
        kanji,
        cloud: template.cloud,
        score: STROKE_WEIGHT * strokesScore(shape.strokes, template.strokes),
      }))
      .sort((a, b) => a.score - b.score);
    const found = [];
    for (const { kanji, cloud, score } of waiting) {
      const worst = found.length < limit ? Infinity : found[limit - 1].score;
      if (score >= worst) break;
      const total = score + CLOUD_WEIGHT * cloudScore(shape.cloud, cloud, (worst - score) / CLOUD_WEIGHT);
      if (total >= worst) continue;
      found.push({ kanji, score: total });
      found.sort((a, b) => a.score - b.score);
      if (found.length > limit) found.pop();
    }
    return found;
  };
}
