// 書き順アニメーション。1画ずつ すすめたり もどしたり できる。

const NAMESPACE = 'http://www.w3.org/2000/svg';
const SPEED = 0.06; // 1ミリ秒に すすむ長さ（字は 109 四方）
const MIN_TIME = 600; // みじかい線も 見えるように、1画に かける さいていの時間
const PAUSE_TIME = 450; // 画と画の あいだ
const FIRST_WAIT = 400; // カードを ひらいた音が おわってから、1画目を はじめる

function element(name, attributes) {
  const node = document.createElementNS(NAMESPACE, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

/**
 * onChange({ stroke, total, playing, finished }) は 表示が かわるたびに よばれる。
 * onSound(name) は、画の 書きはじめ（'pop'）と、さいごまで 書けたとき（'finish'）に よばれる。
 */
export function createStrokeOrder(container, onChange, onSound) {
  let lines = [];
  let dot = null;
  let done = 0; // 書きおわった画の数
  let progress = 0; // いま書いている画の すすみ（0〜1）
  let rest = 0; // つぎの画までの のこり時間
  let playing = false;
  let sounded = false; // いまの画の 書きはじめの音を 鳴らしたか
  let onlyOne = false; // 「つぎ」で 1画だけ うごかすとき
  let frame = 0;
  let lastTime = 0;

  function render() {
    const finished = done === lines.length;
    const current = progress > 0 ? done : done - 1;
    lines.forEach(({ path, length }, i) => {
      const part = i < done ? 1 : i === done ? progress : 0;
      path.style.visibility = part > 0 ? 'visible' : 'hidden';
      path.style.strokeDashoffset = String(length * (1 - part));
      path.setAttribute('class', i === current && !(finished && !onlyOne) ? 'stroke now' : 'stroke');
    });
    const active = progress > 0 ? lines[done] : null;
    dot.style.visibility = active ? 'visible' : 'hidden';
    if (active) {
      const point = active.path.getPointAtLength(active.length * progress);
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
    }
    onChange({ stroke: current + 1, total: lines.length, playing, finished });
  }

  function tick(time) {
    const elapsed = Math.min(100, lastTime ? time - lastTime : 0);
    lastTime = time;
    if (rest > 0) {
      rest -= elapsed;
    } else {
      const { length } = lines[done];
      if (!sounded) onSound('pop');
      sounded = true;
      progress = Math.min(1, progress + elapsed / Math.max(MIN_TIME, length / SPEED));
      if (progress === 1) {
        done++;
        progress = 0;
        sounded = false;
        rest = PAUSE_TIME;
        if (onlyOne || done === lines.length) playing = false;
        if (done === lines.length) onSound('finish');
      }
    }
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }

  function start(single, wait = 0) {
    onlyOne = single;
    playing = true;
    rest = wait;
    sounded = wait === 0; // ボタンで うごかしたときは、ボタンの音が 1画目の音になる
    lastTime = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
    render();
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    if (lines.length) render();
  }

  return {
    show(kanji) {
      cancelAnimationFrame(frame);
      const svg = element('svg', { viewBox: '0 0 109 109', class: 'kanji order', 'aria-hidden': 'true' });
      for (const d of kanji.paths) svg.appendChild(element('path', { d, class: 'ghost' }));
      const paths = kanji.paths.map((d) => svg.appendChild(element('path', { d })));
      dot = svg.appendChild(element('circle', { r: 4.5, class: 'brush' }));
      container.replaceChildren(svg);
      lines = paths.map((path) => {
        const length = path.getTotalLength();
        path.style.strokeDasharray = `${length} ${length + 10}`;
        return { path, length };
      });
      done = 0;
      progress = 0;
      playing = false;
      onlyOne = false;
      render();
    },
    /** カードを ひらいたとき、じどうで うごかす。 */
    play() {
      start(false, FIRST_WAIT);
    },
    /** うごいていれば とめる。とまっていれば うごかす（おわっていれば さいしょから）。 */
    toggle() {
      if (playing) {
        pause();
        return;
      }
      if (done === lines.length) done = 0;
      start(false);
    },
    next() {
      if (done === lines.length) return;
      // うごいている とちゅうなら、その画を さいごまで 書いて とまる。
      start(true);
    },
    back() {
      onlyOne = true;
      if (progress > 0) progress = 0;
      else if (done > 0) done--;
      pause();
    },
    pause,
  };
}
