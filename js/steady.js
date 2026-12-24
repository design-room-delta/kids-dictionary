// 指の動きに、画面が ついてこないようにする。
// position: fixed だけでは、Instagram などの アプリ内ブラウザで 画面ごと 引っぱられることがある。

/** 指の下にある、たてに スクロールできる ところ。なければ null。 */
function findScroller(target) {
  for (let node = target; node instanceof Element && node !== document.body; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) return node;
  }
  return null;
}

export function keepSteady(pad) {
  const options = { passive: false };
  let scroller = null;
  let lastY = 0;

  // 書く場所では、ブラウザの 動き（引っぱる・拡大する・虫めがね）を はじめから とめる。
  pad.addEventListener('touchstart', (event) => event.preventDefault(), options);

  document.addEventListener(
    'touchstart',
    (event) => {
      scroller = findScroller(event.target);
      lastY = event.touches[0].clientY;
    },
    { passive: true },
  );

  // 一覧や 長い文章だけは うごかせる。その はしまで 来たら、画面ごと 引っぱられないように とめる。
  document.addEventListener(
    'touchmove',
    (event) => {
      if (!event.cancelable) return;
      const y = event.touches[0].clientY;
      const down = y - lastY;
      lastY = y;
      const canMove =
        scroller &&
        event.touches.length === 1 &&
        (down > 0
          ? scroller.scrollTop > 0
          : scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1);
      if (!canMove) event.preventDefault();
    },
    options,
  );
}
