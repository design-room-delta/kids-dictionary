// ボタンの 効果音。音のファイルは つかわず、その場で 作る。

// [はじまる時間(秒), はじめの高さ(Hz), おわりの高さ(Hz), 長さ(秒)]
const SOUNDS = {
  pop: [[0, 420, 860, 0.09]], // ぽこっ
  back: [[0, 620, 300, 0.11]], // ぽよっ（もどす・けす・もどる）
  pick: [[0, 784, 784, 0.1], [0.08, 1175, 1175, 0.2]], // ぴろん（漢字を えらんだ）
};
const VOLUME = 0.16;

/** context に 音を ならべる。 */
export function schedule(context, name, at = context.currentTime) {
  for (const [delay, from, to, length] of SOUNDS[name]) {
    const start = at + delay;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(from, start);
    tone.frequency.exponentialRampToValueAtTime(to, start + length);
    // 「プツッ」と いわないように、なめらかに 出して 消す。
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(VOLUME, start + 0.008);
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
