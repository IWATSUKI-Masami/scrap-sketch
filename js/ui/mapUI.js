// 出撃先を選ぶ街の地図。4 つの章を道でつなぎ、制覇・未踏・封鎖を描き分ける。

import { S, save, chapterOpen } from '../state.js';
import { $ } from '../util.js';
import { CHAPTERS, FACTIONS } from '../data/story.js';

/** 地図を描き直す。onPick は章を選んだときに呼ぶ */
export function renderMap(onPick) {
  const svg = $('map');
  const pts = CHAPTERS.map((c) => c.map);
  // 章をつなぐ道（なめらかな曲線）
  let road = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1],
      [x1, y1] = pts[i];
    road += ` C${x0 + 40} ${y0} ${x1 - 40} ${y1} ${x1} ${y1}`;
  }
  let out =
    // 街並みの影
    `<path d="M0 182h340" stroke="var(--ink)" stroke-width="1.5"/>` +
    `<g fill="url(#ht)" stroke="var(--soft)" stroke-width="1">` +
    `<path d="M6 182v-16h14v16M26 182v-26h10v26M150 182v-20h18v20M176 182v-30h10v30M250 182v-18h22v18M282 182v-24h10v24"/></g>` +
    // 灯台炉（最終章の奥にそびえる）
    `<path d="M322 96l4-52h10l4 52z" fill="url(#ht)" stroke="var(--ink)" stroke-width="1.5"/>` +
    `<path d="M324 44h14l-2-8h-10z" fill="var(--card)" stroke="var(--ink)" stroke-width="1.5"/>` +
    `<circle cx="331" cy="40" r="3" fill="#e3b04b" stroke="none"/>` +
    `<path d="${road}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>`;

  CHAPTERS.forEach((c, i) => {
    const [x, y] = c.map,
      open = chapterOpen(i),
      done = !!S.cleared[c.id],
      on = S.chapter === i;
    const F = FACTIONS[c.fac];
    out += `<g class="node${open ? '' : ' shut'}${on ? ' on' : ''}" data-i="${i}" transform="translate(${x} ${y})">`;
    if (on) out += `<circle r="27" fill="none" stroke="var(--red)" stroke-width="2.5"/>`;
    out += `<circle r="21" fill="var(--card)" stroke="var(--ink)" stroke-width="2"${open ? '' : ' stroke-dasharray="4 3"'}/>`;
    out += open
      ? `<g transform="translate(-15 -15) scale(.5)" fill="none" stroke="var(--ink)" stroke-width="3">${F.emb}</g>`
      : `<text y="6" text-anchor="middle" class="q">？</text>`;
    out += `<text y="38" text-anchor="middle" class="nm">${i + 1}. ${open ? c.name : '未踏の地'}</text>`;
    if (done) out += `<text x="10" y="-20" class="done" transform="rotate(-10)">制覇</text>`;
    out += `</g>`;
  });
  svg.innerHTML = out;

  // 開いている章だけ選べる
  svg.querySelectorAll('.node').forEach((n) => {
    const i = +n.dataset.i;
    if (!chapterOpen(i)) return;
    n.onclick = () => {
      S.chapter = i;
      save();
      onPick();
    };
  });

  // 地図の下の説明
  const c = CHAPTERS[S.chapter];
  $('chName').textContent = `第${S.chapter + 1}章 ${c.name}`;
  $('chSub').textContent =
    `${c.title} ・ ${c.waves.length}波 ・ ${S.cleared[c.id] ? '制覇済み（鉄屑稼ぎに再挑戦できる）' : '未制覇'}`;
  $('chDesc').textContent = c.desc;
}
