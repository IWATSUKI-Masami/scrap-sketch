// 爆発・煙・火花などの演出。球を出して、大きくしながら透明にしていくだけの単純なもの。

import * as THREE from 'three';
import { S } from '../state.js';
import { rnd } from '../util.js';
import { battleScene, emitters } from '../world/arena.js';
import { sfx } from './audio.js';

export const sphereG = new THREE.SphereGeometry(1, 10, 8);

/** 爆発（火の玉＋芯＋煙）。s は大きさ */
export function boom(x, y, z, s) {
  const fire = new THREE.Mesh(sphereG, new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true }));
  fire.position.set(x, y, z);
  battleScene.add(fire);
  S.fx.push({ mesh: fire, t: 0, dur: 0.55, kind: 'fire', s });
  const core = new THREE.Mesh(sphereG, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true }));
  core.position.set(x, y, z);
  battleScene.add(core);
  S.fx.push({ mesh: core, t: 0, dur: 0.3, kind: 'fire', s: s * 0.6 });
  for (let i = 0; i < 5; i++) {
    const sm = new THREE.Mesh(
      sphereG,
      new THREE.MeshLambertMaterial({ color: 0x8a8178, transparent: true, opacity: 0.85 }),
    );
    sm.position.set(x + rnd(-s, s) * 0.5, y, z + rnd(-s, s) * 0.5);
    battleScene.add(sm);
    S.fx.push({ mesh: sm, t: -i * 0.06, dur: 1.4, kind: 'smoke', s: s * rnd(0.5, 0.9) });
  }
  S.shake = Math.max(S.shake, 0.25 * s);
  sfx('boom');
}

/** 小さな煙・火花。vel を渡すとその速度で動く */
export function puff(p, col, s, dur, vel) {
  const m = new THREE.Mesh(sphereG, new THREE.MeshBasicMaterial({ color: col, transparent: true }));
  m.position.copy(p);
  battleScene.add(m);
  S.fx.push({ mesh: m, t: 0, dur, kind: 'puff', s, vel });
}

/** 毎フレーム呼ぶ。寿命が来た演出は消す */
export function updateEffects(dt) {
  for (let i = S.fx.length - 1; i >= 0; i--) {
    const f = S.fx[i];
    f.t += dt;
    if (f.t < 0) continue; // 遅れて出る煙
    const k = f.t / f.dur,
      m = f.mesh;
    if (f.kind === 'fire') {
      m.scale.setScalar(f.s * (0.4 + k * 1.2));
      m.material.opacity = 1 - k * k;
    } else if (f.kind === 'smoke') {
      m.scale.setScalar(f.s * (0.6 + k * 1.4));
      m.position.y += dt * 2;
      m.material.opacity = 0.85 * (1 - k);
    } else {
      m.scale.setScalar(f.s * (1 + k * 1.5));
      if (f.vel) m.position.addScaledVector(f.vel, dt);
      m.material.opacity = 1 - k;
    }
    if (k >= 1) {
      battleScene.remove(m);
      m.material.dispose();
      S.fx.splice(i, 1);
    }
  }
}

const SMOKE = 0x4a443e,
  SPARK = 0xffe08a;

/** 闘技場の煙突の黒煙や、溶接台・火格子の火花を出し続ける */
export function updateEmitters(dt) {
  for (const e of emitters) {
    if (Math.random() > e.rate * dt) continue;
    if (e.kind === 'smoke') {
      const p = e.pos.clone().add(new THREE.Vector3(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)));
      puff(p, SMOKE, rnd(0.8, 1.3), 2.4, new THREE.Vector3(rnd(-0.5, 0.5), rnd(2, 3), rnd(-0.5, 0.5)));
    } else {
      puff(e.pos, SPARK, 0.16, 0.45, new THREE.Vector3(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)));
    }
  }
}

/** 全部の演出を消す（出撃のたびに呼ぶ） */
export function clearEffects() {
  S.fx.forEach((f) => battleScene.remove(f.mesh));
  S.fx = [];
}
