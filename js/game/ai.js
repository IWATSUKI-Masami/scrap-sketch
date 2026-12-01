// 敵機の AI。勢力ごとに「どう動くか」を変え、照準と射撃は共通の処理で行う。
//
//   轍団   raider    一撃離脱：全速で自機の脇を走り抜けながら撃ち、回り込んでまた突っ込む
//   煤煙組 brawler   正面突撃：退かずに距離を詰め、ジグザグに揺れながら押してくる
//   白光会 formation 隊列：自機に対して横一列に並び、壊れた仲間を溶接光線で直す
//   王冠   guard     護衛：親衛兵はボスと自機の間に立ちはだかる。ボスはゆっくり前進
//
// 各関数は移動の向き [mx, mz] と、照準を回す速さ turn を返す。

import * as THREE from 'three';
import { S } from '../state.js';
import { rnd, wrapA } from '../util.js';
import { battleScene } from '../world/arena.js';
import { moveUnit } from './units.js';
import { fire, aux, ability } from './combat.js';

/** これまでの汎用の動き：射程の 65% を保ちつつ左右に回り込む */
function skirmish(e, dt, c) {
  const A = e.ai;
  A.t -= dt;
  if (A.t < 0) {
    A.t = rnd(1.2, 3);
    A.str = Math.random() < 0.5 ? -1 : 1;
    A.pause = Math.random() < 0.25;
  }
  const want = e.arm.range * 0.65;
  const f = c.d > want + 2 ? 1 : c.d < want - 3 ? -0.7 : 0;
  let mx = c.ux * f - c.uz * A.str * 0.55,
    mz = c.uz * f + c.ux * A.str * 0.55;
  if (A.pause) {
    mx *= 0.2;
    mz *= 0.2;
  }
  e.speedMul = 0.75;
  return [mx, mz, 2.5];
}

/** 轍団：走り抜け（run）と回り込み（loop）を繰り返す */
function raider(e, dt, c) {
  const A = e.ai;
  A.t -= dt;
  if (A.mode !== 'run' && A.mode !== 'loop') A.mode = 'loop';
  if (A.mode === 'run') {
    e.speedMul = 1.15;
    // 自機を追い越して 8m 以上離れたか、時間切れで回り込みへ
    const behind = A.dx * c.ux + A.dz * c.uz < 0;
    if (A.t <= 0 || (behind && c.d > 8)) {
      A.mode = 'loop';
      A.t = rnd(1.2, 2);
      A.side = Math.random() < 0.5 ? -1 : 1;
    }
    return [A.dx, A.dz, 4];
  }
  // 回り込み：自機の周りを大きく回りながら少し離れる
  e.speedMul = 0.9;
  if (A.t <= 0) {
    // 自機の少し横をかすめる向きに突っ込む
    A.mode = 'run';
    A.t = 2.6;
    const a = Math.atan2(c.ux, c.uz) + (Math.random() < 0.5 ? -1 : 1) * 0.3;
    A.dx = Math.sin(a);
    A.dz = Math.cos(a);
  }
  const s = A.side || 1;
  return [-c.uz * s - c.ux * 0.4, c.ux * s - c.uz * 0.4, 4];
}

/** 煤煙組：退かずに距離を詰める。火炎や回転ノコなら密着する */
function brawler(e, dt, c) {
  if (e.seed === undefined) e.seed = rnd(0, 6);
  e.speedMul = 0.8;
  const want = Math.min(e.arm.range * 0.5, 7);
  const f = c.d > want ? 1 : c.d < want - 3 ? -0.4 : 0;
  const weave = Math.sin(S.clock * 1.3 + e.seed) * 0.3;
  return [c.ux * f - c.uz * weave, c.uz * f + c.ux * weave, 2.2];
}

/** 白光会：仲間と横一列に並ぶ位置へ向かう */
function formation(e, dt, c) {
  e.speedMul = 0.7;
  const P = S.player;
  const squad = S.enemies.filter((u) => u.alive && u.fac === 'hakkou');
  const n = squad.length,
    idx = squad.indexOf(e);
  // 隊の重心から自機への向き
  let cx = 0,
    cz = 0;
  squad.forEach((u) => {
    cx += u.pos.x / n;
    cz += u.pos.z / n;
  });
  let vx = cx - P.pos.x,
    vz = cz - P.pos.z;
  const vl = Math.hypot(vx, vz) || 1;
  vx /= vl;
  vz /= vl;
  // 自機から射程の 80% 離れた所に、5m 間隔で横に並ぶ
  const want = e.arm.range * 0.8,
    off = (idx - (n - 1) / 2) * 5;
  const sx = P.pos.x + vx * want - vz * off,
    sz = P.pos.z + vz * want + vx * off;
  const mx = sx - e.pos.x,
    mz = sz - e.pos.z,
    dist = Math.hypot(mx, mz);
  if (dist < 1) return [0, 0, 3];
  const k = Math.min(1, dist / 3) / dist;
  return [mx * k, mz * k, 3];
}

/** 王冠鉄工所：親衛兵はボスと自機の間で盾になる。ボスがいなければ突撃に切り替える */
function guard(e, dt, c) {
  if (e.boss) {
    const [mx, mz] = skirmish(e, dt, c);
    e.speedMul = 0.55;
    return [mx * 0.7, mz * 0.7, 2];
  }
  const boss = S.enemies.find((u) => u.alive && u.boss);
  if (!boss) return brawler(e, dt, c);
  e.speedMul = 0.85;
  const P = S.player;
  let bx = P.pos.x - boss.pos.x,
    bz = P.pos.z - boss.pos.z;
  const bl = Math.hypot(bx, bz) || 1;
  bx /= bl;
  bz /= bl;
  const guards = S.enemies.filter((u) => u.alive && !u.boss && u.fac === 'crown');
  const i = guards.indexOf(e),
    side = i % 2 ? 1 : -1,
    row = Math.floor(i / 2);
  // ボスの前方 5m（2 列目は 8m）、左右 4m に立つ
  const sx = boss.pos.x + bx * (5 + row * 3) - bz * side * 4,
    sz = boss.pos.z + bz * (5 + row * 3) + bx * side * 4;
  const mx = sx - e.pos.x,
    mz = sz - e.pos.z,
    dist = Math.hypot(mx, mz);
  if (dist < 1) return [0, 0, 2.5];
  const k = Math.min(1, dist / 3) / dist;
  return [mx * k, mz * k, 2.5];
}

const BEHAVIOR = { wadachi: raider, baien: brawler, hakkou: formation, crown: guard };

// ---- 白光会の修理 ----

const healGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 5);
healGeo.rotateX(Math.PI / 2);
healGeo.translate(0, 0, 0.5);
const healMat = new THREE.MeshBasicMaterial({ color: 0x9fe3d6 });
const HEAL_RANGE = 10,
  HEAL_RATE = 30;
const from = new THREE.Vector3(),
  to = new THREE.Vector3();

/** 近くでいちばん傷んでいる仲間を、光線をつないで毎秒 30 ずつ直す */
function healAllies(e, dt) {
  let best = null,
    ratio = 1;
  for (const u of S.enemies) {
    if (u === e || !u.alive || u.hp >= u.max) continue;
    if (Math.hypot(u.pos.x - e.pos.x, u.pos.z - e.pos.z) > HEAL_RANGE) continue;
    if (u.hp / u.max < ratio) {
      ratio = u.hp / u.max;
      best = u;
    }
  }
  if (!e.healBeam) {
    e.healBeam = new THREE.Mesh(healGeo, healMat);
    battleScene.add(e.healBeam);
  }
  e.healBeam.visible = !!best;
  if (!best) return;
  best.hp = Math.min(best.max, best.hp + HEAL_RATE * dt);
  e.coreA.getWorldPosition(from);
  best.coreA.getWorldPosition(to);
  e.healBeam.position.copy(from);
  e.healBeam.lookAt(to);
  e.healBeam.scale.set(1, 1, from.distanceTo(to));
}

/** 敵 1 機の毎フレームの思考 */
export function aiThink(e, dt) {
  const P = S.player;
  const dx = P.pos.x - e.pos.x,
    dz = P.pos.z - e.pos.z,
    d = Math.hypot(dx, dz) || 1;
  const c = { d, ux: dx / d, uz: dz / d }; // 自機までの距離と、自機への向き（単位ベクトル）

  const [mx, mz, turn] = (BEHAVIOR[e.fac] || skirmish)(e, dt, c);

  // 照準は少し遅れて追従する（避ける余地を残すため）
  const ty = Math.atan2(dx, dz);
  e.aim += wrapA(ty - e.aim) * Math.min(1, dt * turn);
  e.tgt = P.pos;

  moveUnit(e, dt, mx, mz);
  fire(e, dt, P.alive && d < e.arm.range + 1 && Math.abs(wrapA(ty - e.aim)) < 0.25, [P]);
  aux(e, dt, [P]);
  if (e.sh.id === 'rocket' && P.alive && d < 26 && Math.random() < dt * 0.6) ability(e);
  if (e.fac === 'hakkou') healAllies(e, dt);
}

/** 撃破された敵や、出撃し直したときに光線を片付ける */
export function hideAiBeams(e) {
  if (e.healBeam) e.healBeam.visible = false;
}
export function removeAiBeams(e) {
  if (e.healBeam) battleScene.remove(e.healBeam);
}
