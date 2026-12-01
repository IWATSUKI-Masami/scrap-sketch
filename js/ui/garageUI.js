// ガレージの部品表パネル：パーツのカード、仕様書、解放ボタン、勢力録。

import { S, save, isOpen, lockedSel, resetSave } from '../state.js';
import { $, clamp } from '../util.js';
import { CORES, LEGS, ARMS, LEFTS, SHOULDERS, SLOTS, spec } from '../data/parts.js';
import { FACTIONS, FAC_ORDER, CHAPTERS, PROLOGUE, chaptersOf } from '../data/story.js';
import { rebuildPreview } from '../world/garageScene.js';
import { sfx } from '../game/audio.js';
import { ICON, svgIcon } from './icons.js';
import { showStory } from './story.js';
import { renderMap } from './mapUI.js';

/** 部品番号の頭文字（C-01, LG-02 など） */
const PREFIX = { core: 'C', legs: 'LG', arm: 'RA', left: 'LA', sh: 'SH' };

/** カードに出す主な数値 */
function keyStat(k, p) {
  if (k === 'core') return [`装甲 ${p.hp}`, `重量 ${p.wt}`];
  if (k === 'legs') return [`速度 ${p.spd}`, `積載 ${p.cap}`];
  if (k === 'arm') return [`火力 ${p.dps}`, `射程 ${p.range}m`, `重量 ${p.wt}`];
  const effect = {
    none: '空き枠',
    shield: '被弾 −45%',
    sub: '火力 +90',
    saw: '火力 +220',
    armor: '装甲 +500',
    repair: '回復 30/秒',
    rocket: '110×4発',
  }[p.id];
  return p.id === 'none' ? [effect] : [effect, `重量 ${p.wt}`];
}

/** 文字列の配列を、折り返さないかたまり（span）にして el に入れる */
function chips(el, arr) {
  arr.forEach((t) => {
    const sp = document.createElement('span');
    sp.textContent = t;
    el.append(sp);
  });
}

/** 1 つの装備枠のカードを並べる */
function partBtns(el, list, key) {
  el.innerHTML = '';
  list.forEach((p, i) => {
    const b = document.createElement('button'),
      open = isOpen(key, p),
      on = S.sel[key] === i;
    b.className = 'part' + (open ? '' : ' locked' + (S.scrap >= p.cost ? ' afford' : ''));
    b.setAttribute('aria-pressed', on);
    b.innerHTML = `${svgIcon(ICON[p.id] || ICON.none, 1.7)}<div><b></b><small class="no en"></small><small class="st"></small></div>`;
    b.querySelector('b').textContent = p.name;
    chips(
      b.querySelector('.no'),
      [`${PREFIX[key]}-${String(i + 1).padStart(2, '0')}`].concat(p.id === 'none' ? [] : [p.en]),
    );
    chips(b.querySelector('.st'), keyStat(key, p));
    // 選択中なら「採用」、未解放なら「未調達」の判子
    if (!open || on) {
      const st = document.createElement('span');
      st.className = 'stamp' + (open ? ' ok' : '');
      st.textContent = open ? '採用' : `未調達 ${p.cost}`;
      b.append(st);
    }
    b.onclick = () => {
      S.sel[key] = i;
      S.lastDesc = p.desc;
      S.lastSlot = key;
      save();
      rebuildPreview();
      renderGarage();
    };
    el.appendChild(b);
  });
}

/** 勢力録：出会った勢力だけ名前と説明を見せる */
function renderCodex() {
  const el = $('codex');
  el.innerHTML = '';
  FAC_ORDER.forEach((k) => {
    const F = FACTIONS[k],
      met = !!S.met[k];
    const d = document.createElement('div');
    d.className = 'fac' + (met ? '' : ' unmet');
    d.innerHTML = `${svgIcon(F.emb, 2)}<div><b></b><small class="en"></small><p></p></div>`;
    d.querySelector('b').textContent = met ? F.name : '？？？';
    d.querySelector('b').style.color = met ? F.css : '';
    d.querySelector('small').textContent = `${met ? F.en : 'Unknown'} ・ 第${chaptersOf(k).join('・')}章に出現`;
    d.querySelector('p').textContent = met ? F.desc : '未遭遇。闘技場で出会うと記録される。';
    el.appendChild(d);
  });
}

function bar(id, v, max, txt) {
  $('b' + id).style.width = clamp((v / max) * 100, 0, 100) + '%';
  $('v' + id).textContent = txt;
}

/** 「最初からやり直す」：押すと確認を出し、「消して最初から」で保存データを消す */
export function initReset() {
  const ask = $('resetAsk'),
    btn = $('resetBtn');
  btn.onclick = () => {
    ask.hidden = false;
    btn.hidden = true;
  };
  $('resetNo').onclick = () => {
    ask.hidden = true;
    btn.hidden = false;
  };
  $('resetYes').onclick = () => {
    ask.hidden = true;
    btn.hidden = false;
    resetSave();
    S.lastDesc = CORES[0].desc;
    rebuildPreview();
    renderGarage();
    $('garage').scrollTop = 0;
    showStory(PROLOGUE, '序章');
  };
}

/** ガレージのパネル全体を描き直す */
export function renderGarage() {
  partBtns($('p-core'), CORES, 'core');
  partBtns($('p-legs'), LEGS, 'legs');
  partBtns($('p-arm'), ARMS, 'arm');
  partBtns($('p-left'), LEFTS, 'left');
  partBtns($('p-sh'), SHOULDERS, 'sh');

  // 表題欄の調達数
  const total = SLOTS.reduce((n, [, l]) => n + l.length, 0);
  const have = SLOTS.reduce((n, [k, l]) => n + l.filter((p) => isOpen(k, p)).length, 0);
  $('tbN').textContent = `調達 ${have}/${total}`;

  // 仕様書
  const s = spec(S.sel);
  $('sName').textContent = s.name;
  $('sDesc').textContent = S.lastDesc;
  bar('Hp', s.hp, 3200, s.hp);
  bar('Load', s.load, s.cap, `${s.load} / ${s.cap}`);
  bar('Spd', s.spd, 11, s.spd.toFixed(1) + ' m/s');
  bar('Dps', s.dps, 500, s.dps + ' /秒');
  bar('Rng', s.range, 34, s.range + ' m');
  $('bLoad').style.background = s.over ? 'var(--red)' : '';
  $('sWarn').textContent = s.over ? `過積載 +${s.load - s.cap}: 速度が落ちている` : '';

  // 解放ボタン：最後に触った枠を優先して表示する
  const locked = lockedSel(),
    ub = $('unlock');
  const focus = locked.find(([k]) => k === S.lastSlot) || locked[0];
  ub.hidden = !focus;
  if (focus) {
    const [k, list] = focus,
      p = list[S.sel[k]];
    ub.disabled = S.scrap < p.cost;
    ub.textContent =
      S.scrap >= p.cost
        ? `${p.name}を解放する（鉄屑 ${p.cost}）`
        : `${p.name}の解放には鉄屑があと ${p.cost - S.scrap} 必要`;
    ub.onclick = () => {
      if (S.scrap < p.cost) return;
      S.scrap -= p.cost;
      S.unlocked[k + ':' + p.id] = 1;
      save();
      sfx('thump');
      renderGarage();
    };
  }
  $('go').disabled = locked.length > 0;
  $('go').textContent = locked.length
    ? '未解放のパーツがある'
    : `第${S.chapter + 1}章「${CHAPTERS[S.chapter].name}」へ出撃 →`;

  renderCodex();
  $('mScrap').textContent = S.scrap;
  const won = CHAPTERS.filter((c) => S.cleared[c.id]).length;
  $('mBest').textContent = won === CHAPTERS.length ? '全章制覇' : `${won} / ${CHAPTERS.length} 章`;
  renderMap(renderGarage);
}
