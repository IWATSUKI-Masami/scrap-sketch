// 物語の紙芝居（プロローグ）。ページは [見出し, 本文] の配列。

import { S, save } from '../state.js';
import { $ } from '../util.js';
import { PROLOGUE } from '../data/story.js';

let pages = PROLOGUE,
  index = 0,
  tag = '序章';

export function showStory(p, t) {
  pages = p;
  tag = t;
  index = 0;
  $('story').hidden = false;
  renderPage();
}

function renderPage() {
  const [heading, text] = pages[index];
  $('stTag').textContent = tag;
  $('stPg').textContent = `${index + 1} / ${pages.length}`;
  $('stH').textContent = heading;
  $('stText').textContent = text;
  $('stNext').textContent = index < pages.length - 1 ? '次へ' : '工房へ';
}

function close() {
  $('story').hidden = true;
  if (!S.seenIntro) {
    S.seenIntro = true;
    save();
  }
}

export function initStory() {
  $('stNext').onclick = () => {
    if (index < pages.length - 1) {
      index++;
      renderPage();
    } else close();
  };
  $('stSkip').onclick = close;
  $('openStory').onclick = () => showStory(PROLOGUE, '序章');
}
