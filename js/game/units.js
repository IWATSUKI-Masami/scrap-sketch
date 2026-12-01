// 機体（自機・敵機）の生成と移動。
// 機体は buildMech の 3D モデルに、位置・速度・HP・武装の状態などを足したオブジェクト。

import * as THREE from 'three';
import { rnd, clamp, wrapA } from '../util.js';
import { ARMS, LEFTS, SHOULDERS, spec } from '../data/parts.js';
import { buildMech, animLegs } from '../mech/buildMech.js';
import { battleScene, ARENA, obstacles } from '../world/arena.js';
import { puff } from './effects.js';

/**
 * 機体を作って闘技場に置く。
 * @param cfg    パーツの選択 { core, legs, arm, left, sh }
 * @param team   'player' | 'enemy'
 * @param hpMul  装甲の倍率（敵の強さの調整に使う）
 * @param accent 旗の色（勢力の色）
 */
export function makeUnit(cfg, team, hpMul, accent) {
  const m = buildMech(cfg, team, accent),
    s = spec(cfg);
  Object.assign(m, {
    cfg,
    team,
    spec: s,
    arm: ARMS[cfg.arm],
    la: LEFTS[cfg.left || 0],
    sh: SHOULDERS[cfg.sh || 0],
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    yaw: 0, // 脚の向き（進行方向）
    aim: 0, // 上半身の向き（照準）
    cd: 0, // 主武装の次弾までの時間
    lcd: 0, // 副機銃の次弾までの時間
    acd: 0, // ロケットの再装填時間
    rq: 0,
    rt: 0, // 連射中のロケットの残り数と間隔
    lastHit: -99, // 最後に被弾した時刻（修理ボイラー用）
    hp: s.hp * hpMul,
    max: s.hp * hpMul,
    alive: true,
    flash: 0,
    ai: { t: 0, str: 1 },
  });
  battleScene.add(m.g);
  return m;
}

const tmp = new THREE.Vector3();

/** (mx, mz) の方向へ機体を動かし、壁や障害物にめり込まないよう押し戻す */
export function moveUnit(m, dt, mx, mz) {
  const len = Math.hypot(mx, mz),
    sp = m.spec.spd * (m.isPlayer ? 1 : (m.speedMul ?? 0.75)); // 敵は AI が speedMul で速さを変える
  const tx = len > 0.05 ? (mx / len) * sp * Math.min(1, len) : 0;
  const tz = len > 0.05 ? (mz / len) * sp * Math.min(1, len) : 0;
  // 急に止まらず、なめらかに加減速する
  m.vel.x += (tx - m.vel.x) * Math.min(1, dt * 6);
  m.vel.z += (tz - m.vel.z) * Math.min(1, dt * 6);
  m.pos.x += m.vel.x * dt;
  m.pos.z += m.vel.z * dt;

  // 闘技場の外に出ない・障害物から押し戻す（円と長方形の判定）
  const r = m.r;
  m.pos.x = clamp(m.pos.x, -ARENA + r, ARENA - r);
  m.pos.z = clamp(m.pos.z, -ARENA + r, ARENA - r);
  for (const b of obstacles) {
    const cx = clamp(m.pos.x, b.x0, b.x1),
      cz = clamp(m.pos.z, b.z0, b.z1);
    const dx = m.pos.x - cx,
      dz = m.pos.z - cz,
      d = Math.hypot(dx, dz);
    if (d < r && d > 1e-4) {
      m.pos.x += (dx / d) * (r - d);
      m.pos.z += (dz / d) * (r - d);
    }
  }

  // 脚は進行方向へ、上半身は照準の方向へ向ける
  const v = Math.hypot(m.vel.x, m.vel.z),
    moving = v > 0.4;
  if (moving) m.yaw += wrapA(Math.atan2(m.vel.x, m.vel.z) - m.yaw) * Math.min(1, dt * 7);
  m.g.position.copy(m.pos);
  m.g.rotation.y = m.yaw;
  m.torso.rotation.y = wrapA(m.aim - m.yaw);
  animLegs(m, dt, moving, v);

  // 煙突の煙と、被弾時の揺れ
  if (m.smoke && Math.random() < dt * 6) {
    m.smoke.getWorldPosition(tmp);
    puff(tmp, 0x5c544c, 0.4, 1.2, new THREE.Vector3(rnd(-0.3, 0.3), 2.2, rnd(-0.3, 0.3)));
  }
  const shaking = m.flash > 0;
  m.flash -= dt;
  m.body.position.x = shaking ? rnd(-0.08, 0.08) : 0;
}

/** 敵機どうしが重ならないよう押し離す */
export function separate(units) {
  for (let i = 0; i < units.length; i++)
    for (let j = i + 1; j < units.length; j++) {
      const a = units[i],
        b = units[j];
      if (!a.alive || !b.alive) continue;
      const dx = a.pos.x - b.pos.x,
        dz = a.pos.z - b.pos.z,
        d = Math.hypot(dx, dz),
        r = a.r + b.r;
      if (d < r && d > 0) {
        const push = (r - d) / 2;
        a.pos.x += (dx / d) * push;
        a.pos.z += (dz / d) * push;
        b.pos.x -= (dx / d) * push;
        b.pos.z -= (dz / d) * push;
      }
    }
}
