// 出撃から結果画面までの流れ：章の闘技場の準備、波の出現、自機の操作、カメラ、勝敗。
// 1 回の出撃 = 1 章（2 波）。制覇すると次の章が開く。

import * as THREE from 'three';
import { S, save, isOpen } from '../state.js';
import { $, rnd, pick, wrapA } from '../util.js';
import { SLOTS } from '../data/parts.js';
import { FACTIONS, FAC_ORDER, CHAPTERS, EPILOGUE } from '../data/story.js';
import { camera, resize } from '../render/renderer.js';
import { battleScene, setArena } from '../world/arena.js';
import { rebuildPreview } from '../world/garageScene.js';
import { makeUnit, moveUnit, separate } from './units.js';
import { fire, aux, aimPt, clearShots } from './combat.js';
import { clearEffects } from './effects.js';
import { clearSalvage, collectAll } from './salvage.js';
import { aiThink, hideAiBeams, removeAiBeams } from './ai.js';
import { keys, mouse, isTouch } from '../input.js';
import { banner, talk, hud, tickOverlays, hideTalk } from '../ui/hud.js';
import { renderGarage } from '../ui/garageUI.js';
import { clearCallouts } from '../ui/callouts.js';

// 自機の足元の赤い射程リング
const ringMat = new THREE.MeshBasicMaterial({
  color: 0xb2452f,
  transparent: true,
  opacity: 0.8,
  side: THREE.DoubleSide,
});
const rings = new THREE.Group();
battleScene.add(rings);
function makeRings() {
  rings.clear();
  const r = S.player.arm.range;
  [
    [r - 0.15, r + 0.15, 0, Math.PI * 1.4],
    [2.4, 2.7, 0, Math.PI * 2],
    [3.4, 3.6, 0.4, Math.PI * 1.1],
  ].forEach(([a, b, s, l]) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 64, 1, s, l), ringMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.05;
    rings.add(m);
  });
}

const SPAWN_SPOTS = [
  [-24, 24],
  [24, 24],
  [0, 26],
  [-26, 0],
  [26, 0],
  [-24, -10],
  [24, -10],
];

const chapter = () => CHAPTERS[S.chapter];

/** 次の波の敵を出す。勢力ごとの好みのパーツから機体を組む */
function spawnWave() {
  S.wave++;
  S.level = S.chapter * 2 + S.wave; // 通算の難しさ 1〜8
  const ch = chapter(),
    W = ch.waves[S.wave - 1],
    boss = !!W.boss;
  for (let i = 0; i < W.n; i++) {
    const fk = W.fac === 'mix' ? FAC_ORDER[i % 3] : W.fac,
      F = FACTIONS[fk],
      pr = F.pref;
    S.met[fk] = 1;
    const cfg = {
      core: pick(pr.core),
      legs: pick(pr.legs),
      arm: pick(pr.arm),
      left: S.level >= 2 ? pick(pr.left) : 0, // 左腕は第 1 章の第 2 波から
      sh: S.level >= 3 ? pick(pr.sh) : 0, // 肩は第 2 章から
    };
    const isBoss = boss && i === 0;
    if (isBoss) Object.assign(cfg, { core: 3, legs: 2, arm: 1, left: 1, sh: 3 });
    const e = makeUnit(cfg, 'enemy', isBoss ? 1.6 : 0.45 + S.level * 0.06, F.color);
    const sp = SPAWN_SPOTS[(i + S.level) % SPAWN_SPOTS.length];
    e.pos.set(sp[0] + rnd(-2, 2), 0, sp[1] + rnd(-2, 2));
    Object.assign(e, {
      name: isBoss ? '鉄屑王バルガ' : pick(F.pilots),
      boss: isBoss,
      fac: fk,
      facName: F.name,
      fcss: F.css,
    });
    if (isBoss) {
      e.g.scale.setScalar(1.3);
      e.r *= 1.3;
    }
    // 頭上の HP バー
    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.innerHTML = '<i></i>';
    tag.firstChild.style.background = F.css;
    $('tags').appendChild(tag);
    e.tag = tag;
    S.enemies.push(e);
  }
  save();
  const label = W.fac === 'mix' ? '三勢力連合' : FACTIONS[W.fac].name;
  if (S.wave === 1) banner(`第${S.chapter + 1}章 ${ch.name}`, `${ch.title} ・ 敵機 ${W.n}`);
  else banner(boss ? '鉄屑王 来襲' : `第${S.wave}波`, `${label} ・ 敵機 ${W.n}`);
  talk(W.fac === 'mix' ? 'wadachi' : W.fac, W.sp, W.line);
  $('wave').textContent = `第${S.chapter + 1}章 ${ch.name} ・ 第${S.wave}波 / ${ch.waves.length}`;
}

/** ガレージから出撃する */
export function startBattle() {
  // 前回の機体と、置き去りの光線を片付ける
  [...S.enemies, S.player].forEach((m) => {
    if (!m) return;
    battleScene.remove(m.g);
    if (m.beam) battleScene.remove(m.beam);
    removeAiBeams(m);
  });
  setArena(chapter().arena);
  clearShots();
  clearEffects();
  clearSalvage();
  Object.assign(S, { enemies: [], wave: 0, earned: 0, target: null, firing: false, talkT: 0 });
  $('tags').innerHTML = '';
  clearCallouts();
  hideTalk();

  S.player = makeUnit(S.sel, 'player', 1);
  S.player.pos.set(0, 0, -20);
  S.player.isPlayer = true;
  makeRings();
  $('pCode').textContent = S.player.spec.name;

  S.mode = 'battle';
  $('garage').hidden = true;
  $('title').hidden = true;
  $('hud').hidden = false;
  $('tags').hidden = false;
  $('result').hidden = true;
  $('stick').hidden = $('fire').hidden = !isTouch;
  $('ab').hidden = !(isTouch && S.player.sh.id === 'rocket');
  $('pAb').hidden = !['rocket', 'repair'].includes(S.player.sh.id);
  resize();
  S.waveTimer = 1.2;
}

/** 勝敗が決まったら結果画面を出す */
export function endBattle(win) {
  S.mode = 'result';
  S.firing = false;
  // 勝てば残骸を落ち着いて拾い集められる。大破したら拾いそこねた分は失う
  if (win) collectAll();
  S.scrap += S.earned;
  const ch = chapter(),
    last = S.chapter === CHAPTERS.length - 1;
  const notes = [];
  if (win) {
    const first = !S.cleared[ch.id];
    S.cleared[ch.id] = 1;
    $('rT').textContent = last ? EPILOGUE[0] : `${ch.name} 制覇`;
    $('rP').textContent = `${last ? EPILOGUE[1] : ch.clear}（鉄屑 ${S.earned} を回収）`;
    // 初めて制覇したら、次の章を選んでおく
    if (first && !last) {
      S.chapter++;
      notes.push(`第${S.chapter + 1}章「${chapter().name}」への道が開いた。`);
    }
  } else {
    $('rT').textContent = '大破';
    $('rP').textContent =
      `${ch.name}の第${S.wave}波で機体は大破した。拾えた鉄屑は ${S.earned}。部品を拾い、組み直してもう一度。`;
  }
  save();
  // 回収した部品と、一番安い未解放パーツが買えるかを知らせる
  if (S.salvaged.length) notes.push(`回収した部品：${S.salvaged.join('、')}（解放済み）`);
  const cheap = SLOTS.flatMap(([k, list]) => list.filter((p) => !isOpen(k, p))).sort((a, b) => a.cost - b.cost)[0];
  if (cheap && S.scrap >= cheap.cost) notes.push(`手持ち鉄屑 ${S.scrap}。ガレージで新しいパーツを解放できます。`);
  const rU = $('rU');
  rU.hidden = !notes.length;
  rU.textContent = notes.join('　');
  $('result').hidden = false;
}

export function toGarage() {
  S.mode = 'garage';
  $('result').hidden = true;
  $('hud').hidden = true;
  $('tags').hidden = true;
  $('garage').hidden = false;
  $('title').hidden = false;
  rebuildPreview();
  renderGarage();
  resize();
}

const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** 自機の入力：移動はキーかスティック、照準はマウス（スマホは最寄りの敵へ自動） */
function controlPlayer(dt) {
  const P = S.player;
  // カメラは +z 方向を向いているので、画面の右は -x
  const mx = (keys.KeyD || keys.ArrowRight ? -1 : 0) + (keys.KeyA || keys.ArrowLeft ? 1 : 0) - S.touchMove.x;
  const mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - S.touchMove.y;
  if (isTouch) {
    let best = null,
      bd = 1e9;
    S.enemies.forEach((e) => {
      if (!e.alive) return;
      const d = e.pos.distanceTo(P.pos);
      if (d < bd) {
        bd = d;
        best = e;
      }
    });
    if (best && bd < P.arm.range + 12) {
      aimPt.copy(best.pos);
      if (!(S.target && S.target.alive)) S.target = best;
    } else if (Math.hypot(mx, mz) > 0.1) aimPt.set(P.pos.x + mx * 10, 0, P.pos.z + mz * 10);
  } else {
    ray.setFromCamera(mouse, camera);
    ray.ray.intersectPlane(ground, aimPt);
  }
  const ty = Math.atan2(aimPt.x - P.pos.x, aimPt.z - P.pos.z);
  P.aim += wrapA(ty - P.aim) * Math.min(1, dt * 10);
  moveUnit(P, dt, mx, mz);
  fire(P, dt, S.firing, S.enemies);
  aux(P, dt, S.enemies);
}

/** 戦闘中の毎フレームの処理 */
export function updateBattle(dt) {
  const P = S.player;

  // 波の進行：全滅させたら突破ボーナス → 少し待って次の波
  if (S.waveTimer > 0) {
    S.waveTimer -= dt;
    if (S.waveTimer <= 0) {
      if (S.wave < chapter().waves.length) spawnWave();
      else endBattle(true);
    }
  } else if (S.enemies.every((e) => !e.alive) && P.alive) {
    const more = S.wave < chapter().waves.length,
      bonus = 40 * S.level;
    S.earned += bonus;
    S.waveTimer = more ? 2.2 : 1.2;
    if (more) banner('撃破', `突破ボーナス 鉄屑+${bonus}`);
  }

  if (P.alive) controlPlayer(dt);
  else if (P.beam) P.beam.visible = false;
  S.enemies.forEach((e) => {
    if (e.alive) aiThink(e, dt);
    else {
      if (e.beam) e.beam.visible = false;
      hideAiBeams(e);
    }
  });
  separate(S.enemies);

  rings.position.set(P.pos.x, 0, P.pos.z);
  rings.rotation.y = P.aim - Math.PI * 0.2;
  rings.visible = P.alive;

  // カメラは自機の斜め後ろ上空から。爆発で揺れる
  const sh = S.shake * 0.6;
  S.shake = Math.max(0, S.shake - dt * 1.8);
  camera.position.set(P.pos.x + rnd(-sh, sh), 14 + rnd(-sh, sh), P.pos.z - 15);
  camera.lookAt(P.pos.x, 1.5, P.pos.z + 5);

  tickOverlays(dt);
  hud();
}
