// 機体の 3D モデルを、選んだパーツの組み合わせから組み立てる。
// 座標系：機体の正面は +z、右腕は -x 側（後ろから見て右）、左腕は +x 側。
//
// 返す値の主な中身
//   g       : 機体全体（位置と向きをこれで動かす）
//   torso   : 上半身（照準の向きに旋回する）
//   legs    : 脚のアニメーション用の情報
//   muzzle  : 右腕の銃口（弾の発射位置）
//   lmuzzle / saw / shMount : 左腕・肩の装備の取り付け位置
//   coreA / legA / mount / lm : ガレージの引き出し線の基点
//   lm / shG : 左腕・肩の装備のグループ（被弾で外れるときに丸ごと切り離す）

import * as THREE from 'three';
import { CORES, LEGS, ARMS, LEFTS, SHOULDERS } from '../data/parts.js';
import { MAT, accentMat, mesh, box, cyl } from '../render/materials.js';

export function buildMech(cfg, team, accent) {
  const co = CORES[cfg.core],
    lg = LEGS[cfg.legs],
    ar = ARMS[cfg.arm];
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const legs = { hip: lg.hip, parts: [], kind: lg.id, phase: 0 };
  const flagMat = accent != null ? accentMat(accent) : team === 'enemy' ? MAT.red : MAT.cream;

  // ---- 脚部 ----
  if (lg.id === 'biped') {
    [-1, 1].forEach((s) => {
      const th = new THREE.Group();
      th.position.set(0.75 * s, lg.hip, 0);
      body.add(th);
      box(0.55, 1.3, 0.6, MAT.iron, 0, -0.6, 0, th);
      cyl(0.32, 0.32, 0.6, MAT.dark, 0, 0, 0, th).rotation.z = Math.PI / 2;
      const kn = new THREE.Group();
      kn.position.y = -1.25;
      th.add(kn);
      cyl(0.22, 0.3, 1.2, MAT.rust, 0, -0.55, 0, kn);
      box(0.75, 0.25, 1.1, MAT.dark, 0, -1.15, 0.15, kn);
      legs.parts.push({ th, kn, s });
    });
  } else if (lg.id === 'spider' || lg.id === 'hex') {
    const hex = lg.id === 'hex',
      ang = hex ? [45, 90, 135, -45, -90, -135] : [45, 135, -45, -135];
    box(hex ? 2 : 1.6, 0.55, hex ? 2.2 : 1.6, hex ? MAT.olive : MAT.dark, 0, lg.hip, 0, body);
    ang.forEach((a, i) => {
      const r = (a * Math.PI) / 180,
        p = new THREE.Group();
      p.position.set(Math.sin(r) * 0.8, lg.hip, Math.cos(r) * 0.8);
      p.rotation.y = r;
      body.add(p);
      const up = box(0.3, 0.3, 1.5, MAT.iron, 0, 0.35, 0.65, p);
      up.rotation.x = -0.5;
      const lo = box(0.25, lg.hip + 0.25, 0.25, hex ? MAT.dark : MAT.rust, 0, -0.45, 1.45, p);
      lo.rotation.x = 0.25;
      if (hex) cyl(0.2, 0.2, 0.3, MAT.brass, 0, 0.5, 0, p, 8);
      legs.parts.push({ p, base: r, i, off: hex ? (i % 2) * Math.PI : i === 0 || i === 3 ? 0 : Math.PI });
    });
  } else if (lg.id === 'tread') {
    [-1, 1].forEach((s) => {
      box(0.8, 0.9, 3.4, MAT.dark, 1.05 * s, 0.45, 0, body);
      for (let k = 0; k < 4; k++) {
        const w = cyl(0.33, 0.33, 0.85, MAT.iron, 1.05 * s, 0.42, -1.2 + k * 0.8, body, 10);
        w.rotation.z = Math.PI / 2;
        legs.parts.push(w);
      }
    });
    box(1.4, 0.5, 2.4, MAT.olive, 0, 1.05, 0, body);
  } else {
    box(2, 0.45, 3.2, MAT.rust, 0, 0.95, 0, body);
    box(1.6, 0.35, 0.5, MAT.iron, 0, 1.1, 1.6, body);
    [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ].forEach(([sx, sz]) => {
      const w = cyl(0.55, 0.55, 0.4, MAT.dark, 1.15 * sx, 0.55, 1.15 * sz, body, 12);
      w.rotation.z = Math.PI / 2;
      legs.parts.push(w);
    });
  }

  // ---- コア（胴体）。cw は幅、ch は高さの目安で、腕や肩の取り付け位置に使う ----
  const torso = new THREE.Group();
  torso.position.y = lg.hip + (lg.id === 'biped' ? 0.1 : 0.25);
  body.add(torso);
  let cw = 2,
    ch = 1.8,
    smoke = null;
  if (co.id === 'can') {
    cw = 1.9;
    ch = 1.8;
    cyl(0.95, 0.95, 1.8, MAT.rust, 0, 0.9, 0, torso, 14);
    [0.3, 1.5].forEach((y) => cyl(0.99, 0.99, 0.12, MAT.dark, 0, y, 0, torso, 14));
    box(0.9, 0.4, 0.3, MAT.glass, 0, 1.15, 0.86, torso);
    cyl(0.05, 0.05, 1.6, MAT.dark, 0.5, 2.5, -0.3, torso, 4);
    box(0.5, 0.35, 0.03, flagMat, 0.76, 3.05, -0.3, torso);
  } else if (co.id === 'box') {
    cw = 2.2;
    ch = 1.9;
    box(2.1, 1.8, 1.8, MAT.olive, 0, 0.9, 0, torso);
    cyl(0.35, 0.35, 0.15, MAT.brass, 0, 0.9, 0.95, torso).rotation.x = Math.PI / 2;
    box(1.2, 0.12, 0.12, MAT.dark, 0, 1.6, 0.95, torso);
    box(1.6, 0.3, 0.3, MAT.glass, 0, 1.45, 0.86, torso);
    for (let i = 0; i < 4; i++)
      box(0.12, 0.12, 0.06, MAT.brass, i % 2 ? 0.85 : -0.85, i < 2 ? 0.25 : 1.55, 0.92, torso);
    cyl(0.05, 0.05, 1.4, MAT.dark, -0.6, 2.4, -0.5, torso, 4);
    box(0.5, 0.35, 0.03, flagMat, -0.34, 2.85, -0.5, torso);
  } else if (co.id === 'boiler') {
    cw = 2.6;
    ch = 2.2;
    const b = cyl(1.1, 1.1, 2.4, MAT.iron, 0, 1.1, -0.1, torso, 14);
    b.rotation.x = Math.PI / 2;
    cyl(1.13, 1.13, 0.15, MAT.brass, 0, 1.1, 0.7, torso, 14).rotation.x = Math.PI / 2;
    box(1.3, 0.5, 0.4, MAT.glass, 0, 1.5, 1.05, torso);
    cyl(0.3, 0.38, 1.6, MAT.dark, 0.4, 2.6, -0.7, torso, 8);
    cyl(0.25, 0.25, 0.1, MAT.cream, -0.55, 1, 1.15, torso, 10).rotation.x = Math.PI / 2;
    smoke = new THREE.Object3D();
    smoke.position.set(0.4, 3.5, -0.7);
    torso.add(smoke);
    box(0.5, 0.35, 0.03, flagMat, -0.9, 2.6, -0.4, torso);
    cyl(0.05, 0.05, 1.2, MAT.dark, -0.65, 2.3, -0.4, torso, 4);
  } else if (co.id === 'loco') {
    cw = 2.4;
    ch = 2.3;
    const b = cyl(0.95, 0.95, 2.6, MAT.dark, 0, 1, 0.35, torso, 14);
    b.rotation.x = Math.PI / 2;
    [-0.4, 0.5, 1.3].forEach((z) => (cyl(0.99, 0.99, 0.14, MAT.brass, 0, 1, z, torso, 14).rotation.x = Math.PI / 2));
    cyl(0.7, 0.7, 0.12, MAT.iron, 0, 1, 1.68, torso, 14).rotation.x = Math.PI / 2;
    cyl(0.2, 0.2, 0.1, new THREE.MeshBasicMaterial({ color: 0xf3d27a }), 0, 1.25, 1.75, torso, 10).rotation.x =
      Math.PI / 2;
    const cc = box(1.8, 0.5, 0.6, MAT.red, 0, 0.25, 1.75, torso);
    cc.rotation.x = 0.5;
    box(2, 1.9, 1.3, MAT.red, 0, 1.15, -1.3, torso);
    box(2.2, 0.18, 1.5, MAT.dark, 0, 2.15, -1.3, torso);
    box(1.4, 0.5, 0.05, MAT.glass, 0, 1.55, -0.64, torso);
    cyl(0.28, 0.4, 1.1, MAT.dark, 0, 2.3, 1.1, torso, 8);
    cyl(0.42, 0.42, 0.15, MAT.dark, 0, 2.85, 1.1, torso, 8);
    smoke = new THREE.Object3D();
    smoke.position.set(0, 3, 1.1);
    torso.add(smoke);
    cyl(0.05, 0.05, 1.2, MAT.dark, 0.8, 2.8, -1.6, torso, 4);
    box(0.5, 0.35, 0.03, flagMat, 1.05, 3.25, -1.6, torso);
  }

  // ---- 左腕と肩 ----
  const la = LEFTS[cfg.left || 0],
    sh = SHOULDERS[cfg.sh || 0];
  let lmuzzle = null,
    saw = null,
    shMount = null,
    shG = null,
    lmG = null;
  const coreA = new THREE.Object3D();
  coreA.position.set(0, ch * 0.5, 0);
  torso.add(coreA);
  const legA = new THREE.Object3D();
  legA.position.set(0, lg.hip * 0.4, 0);
  body.add(legA);
  if (la.id === 'none') box(0.9, 0.5, 1, MAT.rust, cw / 2 + 0.35, ch * 0.8, 0, torso).rotation.z = -0.3;
  else {
    const lm = new THREE.Group();
    lmG = lm;
    lm.position.set(cw / 2 + 0.5, ch * 0.55, 0);
    torso.add(lm);
    box(0.5, 0.5, 0.6, MAT.dark, -0.2, 0, 0, lm);
    if (la.id === 'shield') {
      const sg = new THREE.Group();
      sg.position.set(0.25, -0.1, 0.5);
      sg.rotation.y = -0.3;
      lm.add(sg);
      box(0.16, 1.9, 1.5, MAT.iron, 0, 0, 0, sg);
      box(0.2, 1.6, 0.16, MAT.rust, 0.05, 0, 0.45, sg);
      for (let i = 0; i < 6; i++)
        cyl(0.07, 0.07, 0.08, MAT.brass, 0.1, ((i % 3) - 1) * 0.7, i < 3 ? -0.55 : 0.55, sg, 6).rotation.z =
          Math.PI / 2;
    } else if (la.id === 'sub') {
      box(0.5, 0.5, 0.9, MAT.olive, 0, 0, 0.4, lm);
      [-0.12, 0.12].forEach((x) => (cyl(0.07, 0.07, 1, MAT.dark, x, 0.05, 1.2, lm, 6).rotation.x = Math.PI / 2));
      lmuzzle = new THREE.Object3D();
      lmuzzle.position.set(0, 0.05, 1.8);
      lm.add(lmuzzle);
    } else {
      box(0.3, 0.3, 1.3, MAT.iron, 0, 0, 0.55, lm);
      box(0.45, 0.55, 0.45, MAT.rust, 0, 0.05, 1.2, lm);
      saw = new THREE.Group();
      saw.position.set(0.05, 0, 1.55);
      lm.add(saw);
      cyl(0.8, 0.8, 0.06, MAT.cream, 0, 0, 0, saw, 18).rotation.z = Math.PI / 2;
      cyl(0.18, 0.18, 0.12, MAT.dark, 0, 0, 0, saw, 8).rotation.z = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
          t = box(0.06, 0.18, 0.18, MAT.iron, 0, Math.cos(a) * 0.84, Math.sin(a) * 0.84, saw);
        t.rotation.x = a;
      }
    }
  }
  // 肩の装備はひとまとめのグループにして、被弾で丸ごと外せるようにする
  if (sh.id !== 'none') {
    shG = new THREE.Group();
    torso.add(shG);
    shMount = new THREE.Object3D();
    shG.add(shMount);
    if (sh.id === 'armor') {
      [-0.45, 0.45].forEach((x) => {
        cyl(0.42, 0.42, 1.2, MAT.olive, x, ch * 0.55, -(cw / 2 + 0.3), shG, 12);
        [0.25, -0.25].forEach((y) => cyl(0.44, 0.44, 0.08, MAT.dark, x, ch * 0.55 + y, -(cw / 2 + 0.3), shG, 12));
      });
      shMount.position.set(0, ch, -(cw / 2 + 0.3));
    } else if (sh.id === 'rocket') {
      const pod = new THREE.Group();
      pod.position.set(cw * 0.28, ch + 0.42, -0.2);
      shG.add(pod);
      box(1, 0.78, 0.95, MAT.red, 0, 0, 0, pod);
      box(1.05, 0.1, 1, MAT.dark, 0, 0.42, 0, pod);
      for (let i = 0; i < 4; i++)
        cyl(0.15, 0.15, 0.12, MAT.dark, ((i % 2) - 0.5) * 0.45, i < 2 ? 0.17 : -0.17, 0.47, pod, 8).rotation.x =
          Math.PI / 2;
      shMount.position.set(cw * 0.28, ch + 0.42, 0.5);
    } else {
      cyl(0.35, 0.35, 0.95, MAT.brass, cw * 0.28, ch + 0.48, -0.35, shG, 10);
      cyl(0.36, 0.36, 0.1, MAT.dark, cw * 0.28, ch + 0.95, -0.35, shG, 10);
      cyl(0.06, 0.06, 0.9, MAT.iron, cw * 0.28 - 0.3, ch + 0.5, 0.1, shG, 5).rotation.x = 0.9;
      box(0.28, 0.28, 0.08, MAT.glass, cw * 0.28, ch + 0.5, 0.0, shG);
      shMount.position.set(cw * 0.28, ch + 1.05, -0.35);
    }
  }

  // ---- 右腕武装 ----
  const mount = new THREE.Group();
  mount.position.set(-(cw / 2 + 0.5), ch * 0.55, 0);
  torso.add(mount);
  box(0.5, 0.5, 0.6, MAT.dark, 0.2, 0, 0, mount);
  const muzzle = new THREE.Object3D();
  let spin = null;
  if (ar.id === 'gat') {
    box(0.7, 0.7, 1.1, MAT.iron, 0, 0, 0.3, mount);
    spin = new THREE.Group();
    spin.position.z = 0.9;
    mount.add(spin);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(0.08, 0.08, 1.6, MAT.dark, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.8, spin, 6).rotation.x = Math.PI / 2;
    }
    cyl(0.32, 0.32, 0.12, MAT.brass, 0, 0, 1.4, spin).rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0, 2.4);
  } else if (ar.id === 'mortar') {
    box(0.8, 0.8, 0.9, MAT.olive, 0, 0, 0, mount);
    const t = cyl(0.42, 0.5, 1.5, MAT.iron, 0, 0.35, 0.65, mount);
    t.rotation.x = Math.PI / 2 - 0.5;
    cyl(0.46, 0.46, 0.12, MAT.dark, 0, 0.68, 1.3, mount).rotation.x = Math.PI / 2 - 0.5;
    muzzle.position.set(0, 0.7, 1.4);
  } else if (ar.id === 'beam') {
    box(0.6, 0.6, 1, MAT.dark, 0, 0, 0, mount);
    cyl(0.14, 0.14, 2.2, MAT.iron, 0, 0, 1.3, mount, 8).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++)
      mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 12), MAT.brass, 0, 0, 0.7 + i * 0.45, mount);
    cyl(0.2, 0.12, 0.2, MAT.glass, 0, 0, 2.4, mount).rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0, 2.5);
  } else if (ar.id === 'nail') {
    box(0.75, 0.8, 1.2, MAT.olive, 0, 0, 0.2, mount);
    box(0.9, 0.35, 1.3, MAT.iron, 0, 0.05, 1.3, mount);
    for (let i = -1; i <= 1; i++) cyl(0.07, 0.07, 0.4, MAT.brass, i * 0.25, 0.05, 2, mount, 6).rotation.x = Math.PI / 2;
    box(0.3, 0.9, 0.5, MAT.rust, 0, -0.6, 0.1, mount);
    cyl(0.05, 0.05, 0.7, MAT.dark, 0, 0.6, 0.2, mount, 4);
    muzzle.position.set(0, 0.05, 2.1);
  } else {
    cyl(0.42, 0.42, 1, MAT.red, 0, 0, 0, mount, 12).rotation.x = Math.PI / 2;
    cyl(0.42, 0.42, 0.1, MAT.dark, 0, 0, 0.5, mount, 12).rotation.x = Math.PI / 2;
    cyl(0.08, 0.08, 0.8, MAT.brass, 0, 0.5, 0, mount, 6);
    const n = cyl(0.12, 0.2, 1.2, MAT.iron, 0, 0, 1.1, mount, 8);
    n.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0, 1.8);
  }
  mount.add(muzzle);

  return {
    g,
    body,
    torso,
    legs,
    muzzle,
    spin,
    smoke,
    lmuzzle,
    saw,
    shMount,
    coreA,
    legA,
    mount,
    lm: lmG,
    shG,
    r: lg.r,
    height: torso.position.y + ch,
  };
}

/** 脚の歩行アニメーション。moving が false のときはゆっくり静止姿勢に戻す */
export function animLegs(m, dt, moving, sp) {
  const L = m.legs;
  L.phase += dt * (moving ? sp * 1.1 : 0);
  const p = L.phase;
  if (L.kind === 'biped') {
    L.parts.forEach(({ th, kn, s }) => {
      const a = Math.sin(p + (s > 0 ? 0 : Math.PI));
      th.rotation.x = moving ? a * 0.55 : th.rotation.x * 0.9;
      kn.rotation.x = moving ? Math.max(0, -Math.cos(p + (s > 0 ? 0 : Math.PI))) * 0.7 : kn.rotation.x * 0.9;
    });
    m.torso.position.y = m.legs.hip + 0.1 + (moving ? Math.abs(Math.sin(p)) * 0.12 : 0);
  } else if (L.kind === 'spider' || L.kind === 'hex') {
    L.parts.forEach(({ p: g, base, off }) => {
      const a = Math.sin(p * 1.4 + off);
      g.rotation.y = base + (moving ? a * 0.25 : 0);
      g.position.y = L.hip + (moving ? Math.max(0, a) * 0.25 : 0);
    });
  } else L.parts.forEach((w) => (w.rotation.x += dt * (moving ? sp * 1.6 : 0)));
}
