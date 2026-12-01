// 戦闘中の表示：自機・敵のカード、頭上の HP バー、ミニマップ、大見出し、敵の台詞。

import * as THREE from 'three';
import { S } from '../state.js';
import { $, clamp } from '../util.js';
import { FACTIONS } from '../data/story.js';
import { camera, view } from '../render/renderer.js';
import { ARENA, obstacles } from '../world/arena.js';
import { isTouch } from '../input.js';

/** 画面中央の大見出し（「第2波」など）を 2 秒出す */
export function banner(title, sub) {
  const el = $('banner');
  el.innerHTML = '';
  el.append(title);
  const s = document.createElement('small');
  s.textContent = sub;
  el.append(s);
  el.style.opacity = 1;
  S.bannerT = 2;
}

/** 敵の台詞を紋章付きで 4.5 秒出す */
export function talk(fk, speaker, line) {
  const F = FACTIONS[fk],
    el = $('talk');
  $('tkE').innerHTML =
    `<svg viewBox="0 0 60 60" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${F.emb}</svg>`;
  $('tkS').textContent = `${F.name} ・ ${speaker}`;
  $('tkL').textContent = `「${line}」`;
  el.style.borderLeftColor = F.css;
  el.style.opacity = 1;
  S.talkT = 4.5;
}

export function hideTalk() {
  $('talk').style.opacity = 0;
}

/** 大見出しと台詞の表示時間を減らし、切れたら消す */
export function tickOverlays(dt) {
  if (S.bannerT > 0) {
    S.bannerT -= dt;
    if (S.bannerT <= 0) $('banner').style.opacity = 0;
  }
  if (S.talkT > 0) {
    S.talkT -= dt;
    if (S.talkT <= 0) hideTalk();
  }
}

const mini = $('mini').getContext('2d');

/** 左上の円形ミニマップ。画面の向きに合わせて上下左右を反転して描く */
function drawMini() {
  const SZ = 232,
    k = SZ / 2 / (ARENA + 4),
    c = mini,
    P = S.player;
  c.clearRect(0, 0, SZ, SZ);
  c.save();
  c.beginPath();
  c.arc(SZ / 2, SZ / 2, SZ / 2 - 2, 0, 7);
  c.clip();
  c.fillStyle = '#e8dfc8';
  c.fillRect(0, 0, SZ, SZ);
  c.translate(SZ / 2, SZ / 2);
  c.scale(-1, -1);
  c.strokeStyle = '#2f261e';
  c.lineWidth = 3;
  c.strokeRect(-ARENA * k, -ARENA * k, ARENA * 2 * k, ARENA * 2 * k);
  c.fillStyle = '#9c8e74';
  obstacles.forEach((b) => {
    if (b.x1 - b.x0 < 10 && b.z1 - b.z0 < 10) c.fillRect(b.x0 * k, b.z0 * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
  });
  S.enemies.forEach((e) => {
    if (!e.alive) return;
    c.fillStyle = e.fcss || '#a8402c';
    c.beginPath();
    c.arc(e.pos.x * k, e.pos.z * k, e.boss ? 7 : 5, 0, 7);
    c.fill();
  });
  c.save();
  c.translate(P.pos.x * k, P.pos.z * k);
  c.rotate(-P.aim);
  c.fillStyle = '#2f261e';
  c.beginPath();
  c.moveTo(0, 10);
  c.lineTo(-6, -6);
  c.lineTo(6, -6);
  c.fill();
  c.restore();
  c.restore();
}

const tmp = new THREE.Vector3();

export function hud() {
  const P = S.player;
  // 肩装備の状態
  if (P.sh.id === 'rocket') {
    const reloading = P.acd > 0;
    $('pAb').textContent = reloading
      ? `ロケット 再装填中 ${P.acd.toFixed(1)}秒`
      : isTouch
        ? 'ロケット 発射可能'
        : 'ロケット 発射可能（右クリック / E）';
    $('ab').classList.toggle('cd', reloading);
  } else if (P.sh.id === 'repair') {
    $('pAb').textContent =
      P.hp >= P.max
        ? '修理ボイラー 待機中'
        : S.clock - P.lastHit > 2.5
          ? '修理ボイラー 修理中'
          : '修理ボイラー 被弾中は停止';
  }
  $('pHp').style.width = clamp((P.hp / P.max) * 100, 0, 100) + '%';
  $('pHpT').textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.max | 0}`;
  $('pScrap').textContent = `拾った鉄屑 ${S.earned}`;

  // 最後に攻撃した敵の情報
  const t = S.target && S.target.alive ? S.target : null;
  $('ecard').hidden = !t;
  if (t) {
    $('eName').textContent = t.facName ? `${t.facName}｜${t.name}` : t.name;
    $('eHpT').textContent = `${Math.ceil(t.hp)} / ${t.max | 0}`;
    $('eHp').style.width = (t.hp / t.max) * 100 + '%';
    $('eCode').textContent = t.spec.name;
  }

  // 敵の頭上の HP バー：3D の位置を画面の座標に変換して置く
  S.enemies.forEach((e) => {
    if (!e.alive) return;
    tmp.set(e.pos.x, e.height * e.g.scale.y + 0.8, e.pos.z).project(camera);
    e.tag.style.left = (tmp.x * 0.5 + 0.5) * view.W + 'px';
    e.tag.style.top = (-tmp.y * 0.5 + 0.5) * view.H + 'px';
    e.tag.hidden = tmp.z > 1;
    e.tag.firstChild.style.width = (e.hp / e.max) * 100 + '%';
  });
  drawMini();
}
