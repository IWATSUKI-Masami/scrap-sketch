// 闘技場のシーンと、当たり判定（壁・柱・木箱）の計算。
// 当たり判定は真上から見た 2 次元で行う。障害物は軸に沿った長方形、機体は円として扱う。
//
// 外壁・塔・門は全章で共通。床・障害物・旗の色・煙や火花の発生源は、
// 章ごとの「テーマ」（ARENAS）として作り、出撃のたびに setArena() で差し替える。

import * as THREE from 'three';
import { MAT, lambert, mesh, box, cyl, addLights, texCanvas, stones } from '../render/materials.js';

export const battleScene = new THREE.Scene();
battleScene.background = new THREE.Color(0xd9cfb8);
battleScene.fog = new THREE.Fog(0xd9cfb8, 60, 140);
addLights(battleScene);

/** 闘技場の半径（-ARENA〜ARENA の正方形） */
export const ARENA = 30;
/** 障害物の一覧 { x0, x1, z0, z1 }。共通の壁 + 今のテーマの障害物 */
export const obstacles = [];
/** 煙や火花を出し続ける場所 { pos, kind: 'smoke' | 'spark', rate } */
export const emitters = [];

const wallObstacles = [];
let themeGroup = null;

/** 当たり判定付きの箱を置く（list に判定を、parent に見た目を足す） */
function block(w, h, d, m, x, z, parent, list, y) {
  const b = box(w, h, d, m, x, (y || 0) + h / 2, z, parent);
  list.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return b;
}

// 石組みの壁の材質（繰り返し回数 k ごとに作る）
const wallTex = texCanvas((c, S) => stones(c, S, 8, 4, ['#a89a80', '#9c8e74', '#b3a68b', '#928469'], true));
const wallMat = (k) => {
  const t = wallTex.clone();
  t.needsUpdate = true;
  t.repeat.set(k, 2);
  return new THREE.MeshLambertMaterial({ map: t });
};

// 門の左右に下がる旗。色はテーマごとに変える
const bannerMat = lambert(0xa3402c);

// ---- 全章で共通の外壁・塔・門 ----
{
  const H = 7;
  block(ARENA * 2 + 4, H, 2, wallMat(12), 0, ARENA + 1, battleScene, wallObstacles);
  block(ARENA * 2 + 4, H, 2, wallMat(12), 0, -ARENA - 1, battleScene, wallObstacles);
  block(2, H, ARENA * 2, wallMat(12), ARENA + 1, 0, battleScene, wallObstacles);
  block(2, H, ARENA * 2, wallMat(12), -ARENA - 1, 0, battleScene, wallObstacles);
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
    cyl(3, 3.3, 12, wallMat(3), sx * (ARENA + 1), 6, sz * (ARENA + 1), battleScene, 10);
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
    box(3, 4.5, 0.1, bannerMat, x, 4, ARENA - 0.02, battleScene);
    box(3, 4.5, 0.1, bannerMat, x, 4, -ARENA + 0.02, battleScene);
  });
}

// ---- テーマで使う小道具 ----

const glowMat = new THREE.MeshBasicMaterial({ color: 0xf3d27a });
const emberMat = new THREE.MeshBasicMaterial({ color: 0xe0783a });

/** 床を置く。tones は石の色、rows/cols は 1 枚のテクスチャの区切り、rep は繰り返し回数 */
function floor(g, tones, rows, cols, rep) {
  const t = texCanvas((c, S) => stones(c, S, rows, cols, tones, false));
  t.repeat.set(rep, rep);
  mesh(
    new THREE.PlaneGeometry(ARENA * 2 + 20, ARENA * 2 + 20),
    new THREE.MeshLambertMaterial({ map: t }),
    0,
    0,
    0,
    g,
  ).rotation.x = -Math.PI / 2;
}

/** 廃車（車体・運転席・タイヤ）。along が 'x' なら東西向き */
function wreck(g, list, x, z, along, mat) {
  const L = 4.4,
    W = 2.2,
    [w, d] = along === 'x' ? [L, W] : [W, L];
  block(w, 1.3, d, mat, x, z, g, list, 0.35);
  const cab = box(along === 'x' ? 1.8 : 1.9, 0.9, along === 'x' ? 1.9 : 1.8, MAT.iron, x, 2.1, z, g);
  cab.rotation.y = 0.15;
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const [wx, wz] = along === 'x' ? [x + t * 1.4, z + s * 1.1] : [x + s * 1.1, z + t * 1.4];
      const wh = cyl(0.5, 0.5, 0.35, MAT.dark, wx, 0.5, wz, g, 10);
      wh.rotation.z = along === 'x' ? 0 : Math.PI / 2;
      wh.rotation.x = along === 'x' ? Math.PI / 2 : 0;
    }
}

/** タイヤの山 */
function tires(g, list, x, z, n) {
  block(1.8, 0.4 * n, 1.8, MAT.dark, x, z, g, list).visible = false;
  for (let i = 0; i < n; i++) {
    const t = mesh(new THREE.TorusGeometry(0.75, 0.28, 6, 12), MAT.dark, x + (i % 2) * 0.1, 0.28 + i * 0.4, z, g);
    t.rotation.x = Math.PI / 2;
  }
}

/** ドラム缶の束 */
function drums(g, list, x, z) {
  block(2, 1.2, 2, MAT.rust, x, z, g, list).visible = false;
  [
    [-0.5, -0.5, MAT.rust],
    [0.5, -0.4, MAT.olive],
    [0, 0.5, MAT.rust],
  ].forEach(([dx, dz, m]) => cyl(0.48, 0.48, 1.2, m, x + dx, 0.6, z + dz, g, 10));
}

// ---- 章ごとのテーマ ----

export const ARENAS = {
  // 第 1 章：廃車置き場（轍団）。車の残骸とタイヤの山が散らばる荒れ地
  junk: {
    sky: 0xd9cdb2,
    fog: [55, 130],
    banner: 0xc9a227,
    build(g, list) {
      floor(g, ['#c9b48e', '#bda884', '#d1bf9a', '#b39d78'], 3, 3, 14);
      wreck(g, list, -14, 8, 'x', MAT.rust);
      wreck(g, list, 12, 14, 'z', MAT.olive);
      wreck(g, list, 7, -8, 'x', MAT.rust);
      wreck(g, list, -9, -13, 'z', MAT.cream);
      wreck(g, list, 19, -3, 'z', MAT.rust);
      wreck(g, list, -19, -4, 'x', MAT.olive);
      wreck(g, list, -2, 15, 'x', MAT.cream);
      tires(g, list, -9, 2, 4);
      tires(g, list, 10, 4, 3);
      tires(g, list, 4, 21, 5);
      tires(g, list, -20, 16, 3);
      drums(g, list, 21, 10);
      drums(g, list, -3, -2);
      return [];
    },
  },

  // 第 2 章：ボイラー街（煤煙組）。黒煙を吐く煙突、横倒しのボイラー、石炭の山、赤く焼けた火格子
  boiler: {
    sky: 0xc9c1b2,
    fog: [40, 115],
    banner: 0x2f2a26,
    build(g, list) {
      floor(g, ['#8f8476', '#857a6c', '#998e80', '#7c7265'], 6, 4, 12);
      const out = [];
      // 横倒しのボイラー
      [
        [-12, 10],
        [13, -6],
      ].forEach(([x, z]) => {
        block(6.4, 2.8, 2.8, MAT.iron, x, z, g, list).visible = false;
        const b = cyl(1.4, 1.4, 6, MAT.iron, x, 1.4, z, g, 14);
        b.rotation.z = Math.PI / 2;
        [-2, 0, 2].forEach((o) => (cyl(1.45, 1.45, 0.2, MAT.brass, x + o, 1.4, z, g, 14).rotation.z = Math.PI / 2));
        cyl(0.35, 0.35, 1.6, MAT.dark, x + 2.2, 3.2, z, g, 8);
      });
      // 煙突：上から黒煙が出続ける
      [
        [-16, -12],
        [17, 14],
        [1, 5],
        [-5, 19],
      ].forEach(([x, z]) => {
        block(2.2, 14, 2.2, wallMat(1), x, z, g, list).visible = false;
        cyl(0.9, 1.2, 14, wallMat(1), x, 7, z, g, 10);
        cyl(1.05, 1.05, 0.5, MAT.dark, x, 13.9, z, g, 10);
        out.push({ pos: new THREE.Vector3(x, 14.6, z), kind: 'smoke', rate: 5 });
      });
      // 石炭の山
      [
        [8, 11],
        [-9, -3],
        [21, 3],
      ].forEach(([x, z]) => {
        block(3, 1.6, 3, MAT.dark, x, z, g, list).visible = false;
        mesh(new THREE.ConeGeometry(1.9, 1.8, 7), MAT.dark, x, 0.9, z, g);
      });
      // 焼けた火格子（踏めるが、赤く光って火の粉を上げる）
      [
        [-20, 2],
        [6, -16],
        [20, -18],
      ].forEach(([x, z]) => {
        mesh(new THREE.PlaneGeometry(3, 3), emberMat, x, 0.03, z, g).rotation.x = -Math.PI / 2;
        for (let i = -1; i <= 1; i++) box(3, 0.08, 0.18, MAT.dark, x, 0.08, z + i, g);
        out.push({ pos: new THREE.Vector3(x, 0.3, z), kind: 'spark', rate: 3 });
      });
      return out;
    },
  },

  // 第 3 章：溶接工場（白光会）。鉄骨の櫓、積まれた鋼板、溶接台の火花
  works: {
    sky: 0xd5d6cf,
    fog: [55, 135],
    banner: 0xf0ece0,
    build(g, list) {
      floor(g, ['#a7aba6', '#9da19b', '#b0b3ad', '#959891'], 4, 4, 15);
      const out = [];
      // 鉄骨の櫓と、頭上を渡る梁
      const posts = [
        [-12, -8],
        [-12, 8],
        [12, -8],
        [12, 8],
      ];
      posts.forEach(([x, z]) => {
        block(1.4, 10, 1.4, MAT.dark, x, z, g, list);
        for (let y = 2; y < 10; y += 2.5) box(1.6, 0.2, 1.6, MAT.iron, x, y, z, g);
      });
      box(24, 0.6, 0.8, MAT.dark, 0, 9.6, -8, g);
      box(24, 0.6, 0.8, MAT.dark, 0, 9.6, 8, g);
      box(0.8, 0.6, 16, MAT.dark, -12, 9.4, 0, g);
      box(0.8, 0.6, 16, MAT.dark, 12, 9.4, 0, g);
      cyl(0.04, 0.04, 4, MAT.dark, 0, 7.6, -8, g, 4);
      box(0.6, 0.4, 0.6, MAT.brass, 0, 5.5, -8, g);
      // 積まれた鋼板
      [
        [0, 9, 3.2, 2],
        [-21, -2, 2, 3.2],
        [21, 1, 2, 3.2],
        [5, -12, 3.2, 2],
        [-6, -19, 3.2, 2],
      ].forEach(([x, z, w, d]) => {
        block(w, 1.2, d, MAT.iron, x, z, g, list);
        box(w * 0.9, 0.3, d * 0.9, MAT.teal, x, 1.35, z, g);
      });
      // 溶接台：火花を散らし続ける
      [
        [-6, 15],
        [9, 19],
        [-19, 12],
      ].forEach(([x, z]) => {
        block(2.4, 1.1, 1.4, MAT.olive, x, z, g, list);
        box(0.3, 0.9, 0.3, MAT.dark, x + 0.6, 1.5, z, g);
        out.push({ pos: new THREE.Vector3(x + 0.6, 1.9, z), kind: 'spark', rate: 10 });
      });
      return out;
    },
  },

  // 第 4 章：王冠鉄工所（鉄屑王バルガ）。赤い絨毯の円形闘技場
  crown: {
    sky: 0xd9cfb8,
    fog: [60, 140],
    banner: 0xa3402c,
    build(g, list) {
      floor(g, ['#cbbd9c', '#c2b292', '#d4c7a8', '#b9a888'], 4, 4, 16);
      mesh(new THREE.PlaneGeometry(5, ARENA * 2 - 4), lambert(0xa0503c), 0, 0.02, 0, g).rotation.x = -Math.PI / 2;
      [
        [-12, -12],
        [12, -12],
        [-12, 12],
        [12, 12],
      ].forEach(([x, z]) => {
        block(3, 6, 3, wallMat(1), x, z, g, list);
        box(3.6, 0.6, 3.6, MAT.cream, x, 6.3, z, g);
        box(1.2, 0.8, 1.2, MAT.brass, x, 7, z, g);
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
        block(2.2, 2.2, 2.2, i % 2 ? MAT.olive : MAT.cream, x, z, g, list);
        if (i % 3 === 0) box(1.4, 1.4, 1.4, MAT.rust, x + 0.2, 2.9, z, g);
      });
      [
        [-26, 10],
        [26, -12],
        [10, 26],
        [-12, -26],
      ].forEach(([x, z]) => {
        cyl(0.15, 0.15, 6, MAT.dark, x, 3, z, g, 5);
        box(0.8, 0.8, 0.8, glowMat, x, 6.2, z, g);
      });
      return [];
    },
  },
};

/** 闘技場のテーマを差し替える（出撃のたびに呼ぶ） */
export function setArena(id) {
  const A = ARENAS[id] || ARENAS.crown;
  if (themeGroup) battleScene.remove(themeGroup);
  themeGroup = new THREE.Group();
  battleScene.add(themeGroup);
  const list = [];
  emitters.length = 0;
  emitters.push(...A.build(themeGroup, list));
  obstacles.length = 0;
  obstacles.push(...wallObstacles, ...list);
  bannerMat.color.setHex(A.banner);
  battleScene.background.setHex(A.sky);
  battleScene.fog.color.setHex(A.sky);
  [battleScene.fog.near, battleScene.fog.far] = A.fog;
}
setArena('crown');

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
