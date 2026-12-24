import { createRecognizer } from './recognizer.js';
import { createStrokeOrder } from './stroke-order.js';
import { createBrowse } from './browse.js';
import { $, span, button, kanjiSvg } from './dom.js';
import { toHiragana } from './kana.js';
import { createVoice } from './voice.js';
import { playSound } from './sound.js';
import { keepSteady } from './steady.js';

const pad = $('pad');
const pen = pad.getContext('2d');
const MIN_MOVE = 0.004; // 書く場所の はばを 1 としたとき、これより近い点は はぶく
const MIN_STROKE = 0.02; // これより短い線は さわっただけと みなす

let strokes = []; // 点は 書く場所の はば・高さを 1 とした [x, y]
let current = null;
let activePointer = null;
let recognize = null;
let openedFrom = null;

const PICK_WAIT = 1800; // 書くのをやめてから 案内の声が 鳴るまでの時間
let soundOn = false; // 「おとなし」では、効果音も じどうの声も 鳴らさない（スピーカーを押せば 声は鳴る）
let pickGuided = false;
let pickTimer = 0;
const voice = createVoice((playing) => $('speak').setAttribute('aria-pressed', String(playing)));
const voiceReady = voice.load();

function draw() {
  const size = pad.width;
  pen.clearRect(0, 0, size, size);

  pen.strokeStyle = '#9fd0f0';
  pen.lineWidth = size / 250;
  pen.setLineDash([size / 50, size / 50]);
  pen.beginPath();
  pen.moveTo(size / 2, 0);
  pen.lineTo(size / 2, size);
  pen.moveTo(0, size / 2);
  pen.lineTo(size, size / 2);
  pen.stroke();

  pen.setLineDash([]);
  pen.strokeStyle = '#22304a';
  pen.lineWidth = size / 30;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  for (const stroke of current ? [...strokes, current] : strokes) {
    pen.beginPath();
    stroke.forEach(([x, y], i) => (i ? pen.lineTo(x * size, y * size) : pen.moveTo(x * size, y * size)));
    pen.stroke();
  }
}

function resize() {
  // 100vh だと、ブラウザによっては タブや アドレス欄の下に かくれる分も 入ってしまう。
  document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
  const size = Math.round(pad.clientWidth * (window.devicePixelRatio || 1));
  if (size && size !== pad.width) {
    pad.width = size;
    pad.height = size;
  }
  draw();
  if (!$('card').hidden) fitCard();
}

function update() {
  draw();
  const empty = strokes.length === 0;
  $('undo').disabled = empty;
  $('clear').disabled = empty;
  $('message').textContent = empty
    ? 'しかくの なかに かんじを かいてね'
    : 'さがしている かんじを おしてね';
  $('hint').hidden = empty;
  $('candidates').replaceChildren(
    ...(recognize ? recognize(strokes) : []).map(({ kanji }) => {
      const item = button('candidate', '', () => openCard(kanji, item));
      item.setAttribute('aria-label', kanji.char);
      item.appendChild(kanjiSvg(kanji));
      return item;
    }),
  );
}

function onReading(reading) {
  const item = span('reading', reading);
  item.appendChild(span('hiragana', `（${toHiragana(reading)}）`));
  return item;
}

function kunReading(reading) {
  const [stem, okurigana] = reading.split('-');
  const item = span('reading', stem);
  if (okurigana) item.appendChild(span('okurigana', okurigana));
  return item;
}

const strokeOrder = createStrokeOrder($('card-kanji'), ({ stroke, total, playing, finished }) => {
  $('order-count').textContent = stroke > 0 ? `${stroke}かくめ` : 'かきじゅん';
  const [icon, label] = playing ? ['pause', 'とめる'] : finished ? ['again', 'もういちど'] : ['play', 'うごかす'];
  $('order-toggle').dataset.icon = icon;
  $('order-toggle').setAttribute('aria-label', label);
  $('order-back').disabled = stroke === 0;
  $('order-next').disabled = finished;
  $('card-strokes').textContent = `${total}かく`;
}, (name) => soundOn && playSound(name));

function openCard(kanji, from) {
  openedFrom = from;
  // 漢字を えらべたので、もう 案内は いらない。
  pickGuided = true;
  voice.stop();
  $('card-on').replaceChildren(...kanji.on.map(onReading));
  if (kanji.onLater.length) {
    const later = span('later', '');
    later.append(...kanji.onLater.map(onReading), 'ちゅうがくせいで ならうよ');
    $('card-on').appendChild(later);
  } else if (!kanji.on.length) {
    $('card-on').appendChild(span('later', 'しょうがっこうで ならう おんよみは ないよ'));
  }
  $('card-kun').replaceChildren(...kanji.kun.map(kunReading));
  if (!kanji.kun.length) {
    $('card-kun').appendChild(span('later', 'しょうがっこうで ならう くんよみは ないよ'));
  }
  $('card').hidden = false;
  $('card').scrollTop = 0;
  strokeOrder.show(kanji);
  fitCard();
  // うごきを へらす設定の端末では、じどうで うごかさない。
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) strokeOrder.play();
  $('card-close').focus({ preventScroll: true });
}

/** 読みが多い字では、「もどる」が かくれないように、字の絵を 小さくする。 */
function fitCard() {
  const card = $('card');
  card.style.setProperty('--shrink', '0px');
  const over = card.scrollHeight - card.clientHeight;
  if (over > 0) card.style.setProperty('--shrink', `${over}px`);
}

function closeCard() {
  strokeOrder.pause();
  $('card').hidden = true;
  if (openedFrom) openedFrom.focus();
}

function position(event) {
  const box = pad.getBoundingClientRect();
  const limit = (value) => Math.min(1, Math.max(0, value));
  return [
    limit((event.clientX - box.left - pad.clientLeft) / pad.clientWidth),
    limit((event.clientY - box.top - pad.clientTop) / pad.clientHeight),
  ];
}

function addPoint(event) {
  const point = position(event);
  const last = current[current.length - 1];
  if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= MIN_MOVE) current.push(point);
}

// 2本目の指や 手のひらは むしする。
pad.addEventListener('pointerdown', (event) => {
  if (activePointer !== null || event.button !== 0) return;
  activePointer = event.pointerId;
  try {
    pad.setPointerCapture(event.pointerId);
  } catch (error) {
    // つかまえられなくても、書く場所の中では そのまま書ける。
  }
  current = [position(event)];
  clearTimeout(pickTimer);
});

pad.addEventListener('pointermove', (event) => {
  if (event.pointerId !== activePointer) return;
  addPoint(event);
  draw();
});

function finish(event) {
  if (event.pointerId !== activePointer) return;
  if (event.type === 'pointerup') addPoint(event);
  const [startX, startY] = current[0];
  if (current.some(([x, y]) => Math.hypot(x - startX, y - startY) >= MIN_STROKE)) strokes.push(current);
  current = null;
  activePointer = null;
  update();
  guideToPick();
}

/** はじめて書いたとき、手が止まってから「さがしている漢字をおしてね」と 1回だけ いう。 */
function guideToPick() {
  if (!soundOn || pickGuided || strokes.length === 0) return;
  clearTimeout(pickTimer);
  pickTimer = setTimeout(() => {
    const busy = strokes.length === 0 || !$('card').hidden || !$('browse').hidden || !$('about').hidden;
    if (busy || pickGuided) return;
    pickGuided = true;
    voice.play('pick');
  }, PICK_WAIT);
}
pad.addEventListener('pointerup', finish);
pad.addEventListener('pointercancel', finish);

$('undo').addEventListener('click', () => {
  strokes.pop();
  update();
});
$('clear').addEventListener('click', () => {
  strokes = [];
  update();
});
$('order-toggle').addEventListener('click', strokeOrder.toggle);
$('order-next').addEventListener('click', strokeOrder.next);
$('order-back').addEventListener('click', strokeOrder.back);
$('card-close').addEventListener('click', closeCard);
$('card').addEventListener('click', (event) => {
  if (event.target === $('card')) closeCard();
});

$('speak').addEventListener('click', () => {
  if (voice.isPlaying()) voice.stop();
  else voice.play(strokes.length ? 'pick' : 'start');
});
function begin(withSound) {
  soundOn = withSound;
  $('start').hidden = true;
  // 声の じゅんびが まだなら、できてから 鳴らす。そのあいだに 書きはじめたら 鳴らさない。
  // iPhone は 押したときに すぐ鳴らさないと 鳴らないので、じゅんびずみなら 待たない。
  if (!withSound) return;
  if (!$('speak').hidden) voice.play('start');
  else voiceReady.then(() => strokes.length || current || voice.play('start')).catch(() => {});
}
$('start-sound').addEventListener('click', () => begin(true));
$('start-silent').addEventListener('click', () => begin(false));

// どのボタンも、ここで まとめて 効果音を 鳴らす。スピーカーは 声が出るので 鳴らさない。
document.addEventListener('click', (event) => {
  const pressed = event.target.closest('button');
  if (!soundOn || !pressed || pressed.id === 'speak') return;
  if (pressed.matches('.candidate, .tile, .start-main')) playSound('pick');
  else if (pressed.matches('.close, #card-close, #undo, #clear, #typed-back, #order-back')) playSound('back');
  else playSound('pop');
});

function closeBrowse() {
  $('browse').hidden = true;
}
function closeAbout() {
  $('about').hidden = true;
}
$('browse-close').addEventListener('click', closeBrowse);
$('about-close').addEventListener('click', closeAbout);
$('about-open').addEventListener('click', () => {
  $('about').hidden = false;
  $('about').querySelector('.scroll').scrollTop = 0;
  $('about-close').focus({ preventScroll: true });
});
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !$('start').hidden) return;
  if (!$('card').hidden) closeCard();
  else if (!$('browse').hidden) closeBrowse();
  else closeAbout();
});
window.addEventListener('resize', resize);

keepSteady(pad);
resize();
fetch('data/kanji.json')
  .then((response) => {
    if (!response.ok) throw new Error(`kanji.json: ${response.status}`);
    return response.json();
  })
  .then(({ kanji }) => {
    recognize = createRecognizer(kanji);
    $('count').textContent = kanji.length;
    const openBrowse = createBrowse(kanji, openCard);
    for (const item of document.querySelectorAll('[data-browse]')) {
      item.addEventListener('click', () => openBrowse(item.dataset.browse));
      item.disabled = false;
    }
    update();
  })
  .catch((error) => {
    console.error(error);
    $('message').textContent = 'よみこめませんでした。もういちど ひらいてね';
  });

// 「はじめる」の画面は、操作の画面が 一瞬 見えないように、HTML で さいしょから 出しておく。
// ボタンに あわせると、押す前から 枠線が 出てしまうので、画面そのものに あわせる。
$('start').focus({ preventScroll: true });
voiceReady
  .then(() => {
    $('speak').hidden = false;
  })
  .catch((error) => {
    // 声が ないときは「はじめる」の画面も いらない。
    console.error(error);
    $('start').hidden = true;
  });

fetch('licenses/font-ofl.txt')
  .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.status))))
  .then((text) => {
    $('font-license').textContent = text;
  })
  .catch(console.error);

// オフライン対応。localhost（開発中と、Fire用アプリの中）では いらないので つかわない。
if ('serviceWorker' in navigator && window.location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}
