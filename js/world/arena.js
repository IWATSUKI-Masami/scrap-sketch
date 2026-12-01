// 闘技場のシーンと、当たり判定（壁・柱・木箱）の計算。
// 当たり判定は真上から見た 2 次元で行う。障害物は軸に沿った長方形、機体は円として扱う。

import * as THREE from 'three';
import { MAT, lambert, mesh, box, cyl, addLights, texCanvas, stones } from '../render/materials.js';

export const battleScene = new THREE.Scene();
battleScene.background = new THREE.Color(0xd9cfb8);
battleScene.fog = new THREE.Fog(0xd9cfb8, 60, 140);
addLights(battleScene);

/** 闘技場の半径（-ARENA〜ARENA の正方形） */
export const ARENA = 30;
/** 障害物の一覧 { x0, x1, z0, z1 } */
export const obstacles = [];

/** 当たり判定付きの箱を置く */
function block(w, h, d, m, x, z, y) {
  const b = box(w, h, d, m, x, (y || 0) + h / 2, z, battleScene);
  obstacles.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return b;
}

// ---- 闘技場の組み立て ----
{
  const ft = texCanvas((c, S) => stones(c, S, 4, 4, ['#cbbd9c', '#c2b292', '#d4c7a8', '#b9a888'], false));
  ft.repeat.set(16, 16);
  mesh(
    new THREE.PlaneGeometry(ARENA * 2 + 20, ARENA * 2 + 20),
    new THREE.MeshLambertMaterial({ map: ft }),
    0,
    0,
    0,
    battleScene,
  ).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(5, ARENA * 2 - 4), lambert(0xa0503c), 0, 0.02, 0, battleScene).rotation.x = -Math.PI / 2;
  const wt = texCanvas((c, S) => stones(c, S, 8, 4, ['#a89a80', '#9c8e74', '#b3a68b', '#928469'], true));
  const wm = (k) => {
    const t = wt.clone();
    t.needsUpdate = true;
    t.repeat.set(k, 2);
    return new THREE.MeshLambertMaterial({ map: t });
  };
  const H = 7;
  // 外壁と胸壁
  block(ARENA * 2 + 4, H, 2, wm(12), 0, ARENA + 1);
  block(ARENA * 2 + 4, H, 2, wm(12), 0, -ARENA - 1);
  block(2, H, ARENA * 2, wm(12), ARENA + 1, 0);
  block(2, H, ARENA * 2, wm(12), -ARENA - 1, 0);
  for (let i = -ARENA; i <= ARENA; i += 3)
    [
      [i, ARENA + 1],
      [i, -ARENA - 1],
      [ARENA + 1, i],
      [-ARENA - 1, i],
    ].forEach(([x, z]) => box(1.4, 1, 1.4, MAT.iron, x, H + 0.5, z, battleScene));
  // 四隅の塔
  [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].forEach(([sx, sz]) => {
    cyl(3, 3.3, 12, wm(3), sx * (ARENA + 1), 6, sz * (ARENA + 1), battleScene, 10);
    mesh(new THREE.ConeGeometry(3.6, 3.5, 10), MAT.rust, sx * (ARENA + 1), 13.7, sz * (ARENA + 1), battleScene);
  });
  // 落とし格子の門と旗
  const gate = new THREE.Group();
  gate.position.set(0, 0, ARENA - 0.05);
  battleScene.add(gate);
  box(7, 6, 0.3, MAT.dark, 0, 3, 0, gate);
  for (let i = -3; i <= 3; i++) box(0.18, 5.6, 0.2, MAT.iron, i, 2.8, -0.25, gate);
  for (let j = 1; j < 6; j++) box(7, 0.15, 0.2, MAT.iron, 0, j, -0.25, gate);
  [-14, 14].forEach((x) => {
    box(3, 4.5, 0.1, MAT.red, x, 4, ARENA - 0.02, battleScene);
    box(3, 4.5, 0.1, MAT.red, x, 4, -ARENA + 0.02, battleScene);
  });
  // 柱・木箱・街灯
  [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [12, 12],
  ].forEach(([x, z]) => {
    block(3, 6, 3, wm(1), x, z);
    box(3.6, 0.6, 3.6, MAT.cream, x, 6.3, z, battleScene);
  });
  [
    [-20, 2],
    [19, -4],
    [6, -20],
    [-6, 20],
    [-22, -20],
    [22, 18],
    [0, -6],
  ].forEach(([x, z], i) => {
    block(2.2, 2.2, 2.2, i % 2 ? MAT.olive : MAT.cream, x, z);
    if (i % 3 === 0) box(1.4, 1.4, 1.4, MAT.rust, x + 0.2, 2.9, z, battleScene);
  });
  [
    [-26, 10],
    [26, -12],
    [10, 26],
    [-12, -26],
  ].forEach(([x, z]) => {
    cyl(0.15, 0.15, 6, MAT.dark, x, 3, z, battleScene, 5);
    box(0.8, 0.8, 0.8, new THREE.MeshBasicMaterial({ color: 0xf3d27a }), x, 6.2, z, battleScene);
  });
}

// ---- 当たり判定 ----

/** 点 (x, z) が闘技場の外か障害物の中にあるか */
export function inBox(x, z) {
  return (
    x < -ARENA ||
    x > ARENA ||
    z < -ARENA ||
    z > ARENA ||
    obstacles.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
  );
}

/** 半直線と円の交点までの距離（当たらなければ -1） */
function rayCircle(ox, oz, dx, dz, cx, cz, r) {
  const fx = ox - cx,
    fz = oz - cz,
    b = fx * dx + fz * dz,
    c = fx * fx + fz * fz - r * r,
    h = b * b - c;
  if (h < 0) return -1;
  const t = -b - Math.sqrt(h);
  return t >= 0 ? t : c < 0 ? 0 : -1;
}

/** 半直線と長方形の交点までの距離（スラブ法、当たらなければ -1） */
function rayBox(ox, oz, dx, dz, b) {
  let t0 = 0,
    t1 = 1e9;
  for (const [o, d, a, c] of [
    [ox, dx, b.x0, b.x1],
    [oz, dz, b.z0, b.z1],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (o < a || o > c) return -1;
    } else {
      let u = (a - o) / d,
        v = (c - o) / d;
      if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u);
      t1 = Math.min(t1, v);
      if (t0 > t1) return -1;
    }
  }
  return t0;
}

/** (ox, oz) から向き yaw に長さ len の光線を飛ばし、最初に当たった敵（または障害物）を返す */
export function castRay(ox, oz, yaw, len, foes) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  let best = len,
    hit = null;
  for (const b of obstacles) {
    const t = rayBox(ox, oz, dx, dz, b);
    if (t >= 0 && t < best) {
      best = t;
      hit = null;
    }
  }
  for (const f of foes) {
    if (!f.alive) continue;
    const t = rayCircle(ox, oz, dx, dz, f.pos.x, f.pos.z, f.r);
    if (t >= 0 && t < best) {
      best = t;
      hit = f;
    }
  }
  return { t: best, hit, x: ox + dx * best, z: oz + dz * best };
}
