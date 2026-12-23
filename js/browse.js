// 「よみ」「かくすう」「がくねん」で さがす画面。
import { $, span, button, kanjiSvg } from './dom.js';
import { findByReading, nextKana, toHiragana } from './kana.js';

// たてに よむ 五十音表。右はしが「あ」の列。
const KANA_COLUMNS = ['わ　を　ん', 'らりるれろ', 'や　ゆ　よ', 'まみむめも', 'はひふへほ', 'なにぬねの', 'たちつてと', 'さしすせそ', 'かきくけこ', 'あいうえお'];
const TITLES = { reading: 'よみで さがす', strokes: 'かくすうで さがす', grade: 'がくねんで さがす' };
const GRADES = [1, 2];

export function createBrowse(kanjiList, openCard) {
  let typed = '';

  function showResults(items, message) {
    $('browse-message').textContent = message;
    $('browse-results').scrollTop = 0;
    $('browse-results').replaceChildren(
      ...items.map(({ kanji, readings = [] }) => {
        const tile = button('tile', '', () => openCard(kanji, tile));
        tile.setAttribute('aria-label', [kanji.char, ...readings].join(' '));
        tile.appendChild(kanjiSvg(kanji));
        if (readings.length) {
          tile.appendChild(span('tile-reading', toHiragana(readings[0]).replace('-', '')));
        }
        return tile;
      }),
    );
  }

  function makeKanaKeys() {
    const keys = $('browse-keys');
    keys.className = 'kana-keys';
    keys.replaceChildren();
    for (let row = 0; row < 5; row++) {
      for (const column of KANA_COLUMNS) {
        const kana = column[row];
        keys.appendChild(
          kana === '　'
            ? span('', '')
            : button('key', kana, () => {
                typed += kana;
                showReading();
              }),
        );
      }
    }
  }

  // ボタンは 作り直さない。作り直すと、はなしたときの うごきが 見えなくなる。
  function showReading() {
    const usable = nextKana(kanjiList, typed);
    for (const key of $('browse-keys').querySelectorAll('.key')) key.disabled = !usable.has(key.textContent);
    $('typed').hidden = false;
    $('typed-text').textContent = typed || '　';
    $('typed-back').disabled = !typed;
    const found = findByReading(kanjiList, typed);
    showResults(found, typed ? `${found.length}こ みつかったよ` : 'よみの さいしょの もじを おしてね');
  }

  function showChoices(choices, matches, label, guide) {
    const keys = $('browse-keys');
    keys.className = 'choice-keys';
    keys.replaceChildren(
      ...choices.map((value) => {
        const found = kanjiList.filter((kanji) => matches(kanji) === value);
        const key = button('key', label(value), () => {
          for (const other of keys.children) other.setAttribute('aria-pressed', String(other === key));
          showResults(found.map((kanji) => ({ kanji })), `${found.length}こ みつかったよ`);
        });
        key.setAttribute('aria-pressed', 'false');
        key.disabled = found.length === 0;
        return key;
      }),
    );
    $('typed').hidden = true;
    showResults([], guide);
  }

  $('typed-back').addEventListener('click', () => {
    typed = typed.slice(0, -1);
    showReading();
  });

  return function open(mode) {
    $('browse-title').textContent = TITLES[mode];
    $('browse').hidden = false;
    if (mode === 'reading') {
      typed = '';
      makeKanaKeys();
      showReading();
    } else if (mode === 'strokes') {
      const most = Math.max(...kanjiList.map((kanji) => kanji.strokes));
      const numbers = Array.from({ length: most }, (_, i) => i + 1);
      showChoices(numbers, (kanji) => kanji.strokes, (n) => `${n}かく`, 'なんかくの かんじかな？');
    } else {
      showChoices(GRADES, (kanji) => kanji.grade, (n) => `${n}ねんせい`, 'がくねんを おしてね');
    }
    $('browse-close').focus({ preventScroll: true });
  };
}
