// 案内の声。

const FILES = {
  start: 'audio/start.m4a', // 漢字辞典！四角に漢字を書いてね！
  pick: 'audio/pick.m4a', // さがしている漢字をおしてね！
};

/** onChange(playing) は、鳴りはじめと おわりに よばれる。 */
export function createVoice(onChange) {
  // iPhone は「ボタンを押したときに鳴らした Audio」だけ、あとから じどうで鳴らせる。
  // そのため 1つの Audio を つかいまわす。
  const audio = new Audio();
  const urls = {};
  let playing = false;

  function change(next) {
    if (playing === next) return;
    playing = next;
    onChange(playing);
  }
  function stop() {
    audio.pause();
    change(false);
  }
  audio.addEventListener('ended', () => change(false));

  return {
    // Safari は オフライン用に保存した音声を そのままだと鳴らせないので、先に ぜんぶ読みこむ。
    load: () =>
      Promise.all(
        Object.entries(FILES).map(async ([name, file]) => {
          const response = await fetch(file);
          if (!response.ok) throw new Error(`${file}: ${response.status}`);
          urls[name] = URL.createObjectURL(await response.blob());
        }),
      ),
    stop,
    isPlaying: () => playing,
    /** 鳴らせなくても アプリは そのまま つかえる。 */
    play(name) {
      if (!urls[name]) return;
      audio.src = urls[name];
      change(true);
      audio.play().catch((error) => {
        // AbortError は、つぎの声に かわったり 止めたり しただけ。
        if (error.name === 'AbortError') return;
        console.error(error);
        change(false);
      });
    },
  };
}
