// ボタンと 書き順の 効果音。音のファイルは つかわず、その場で 作る。

// [はじまる時間(秒), はじめの高さ(Hz), おわりの高さ(Hz), 長さ(秒), 大きさ（はぶくと VOLUME）]
const VOLUME = 0.16;
const SOUNDS = {
  pop: [[0, 420, 860, 0.09]], // ぽこっ
  back: [[0, 620, 300, 0.11]], // ぽよっ（もどす・けす・もどる）
  pick: [[0, 784, 784, 0.1], [0.08, 1175, 1175, 0.2]], // ぴろん（漢字を えらんだ）
  // シャラララーン（さいごの画まで 書けた）。高い音を かけ上がらせ、さいごの音を のばす
  finish: [1047, 1319, 1568, 1760, 2093, 2637, 3136, 3520]
    .map((height, i) => [i * 0.055, height, height, 0.35 + i * 0.03, 0.06])
    .concat([[0.44, 4186, 4186, 1.1, 0.05], [0.44, 2093, 2093, 1.1, 0.06], [0.52, 5274, 5274, 0.8, 0.025]]),
};

/** context に 音を ならべる。 */
export function schedule(context, name, at = context.currentTime) {
  for (const [delay, from, to, length, loudness = VOLUME] of SOUNDS[name]) {
    const start = at + delay;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(from, start);
    tone.frequency.exponentialRampToValueAtTime(to, start + length);
    // 「プツッ」と いわないように、なめらかに 出して 消す。
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(loudness, start + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + length + 0.02);
  }
}

let context = null;

/** ボタンを 押したときに よぶ（さいしょの1回は、押したときでないと 鳴らせない）。 */
export function playSound(name) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    context = context || new Context();
    if (context.state === 'running') schedule(context, name);
    else context.resume().then(() => schedule(context, name)).catch(console.error);
  } catch (error) {
    // 音が出なくても、アプリは そのまま つかえる。
    console.error(error);
  }
}
