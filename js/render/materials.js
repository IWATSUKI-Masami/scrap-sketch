// 材質（色）と、形を手早く置くための補助関数。
// メカも闘技場も、画像素材を使わず箱と円柱の組み合わせだけで作っている。

import * as THREE from 'three';

export const lambert = (c) => new THREE.MeshLambertMaterial({ color: c });

/** よく使う色。後処理で淡彩になるので、実際の画面より濃いめにしてある */
export const MAT = {
  rust: lambert(0x8f5a37),
  iron: lambert(0x77716a),
  dark: lambert(0x3b3530),
  brass: lambert(0xb08e48),
  teal: lambert(0x5d8f87),
  red: lambert(0xa3402c),
  cream: lambert(0xd8cba6),
  olive: lambert(0x737a48),
  glass: lambert(0x9fc3bd),
};

/** 勢力の旗などに使う色。同じ色の材質は使い回す */
const accentCache = {};
export const accentMat = (c) => accentCache[c] || (accentCache[c] = lambert(c));

/** 形状 geo を材質 m で作り、位置 (x, y, z) に置いて親 p に追加する */
export function mesh(geo, m, x, y, z, p) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x || 0, y || 0, z || 0);
  if (p) p.add(o);
  return o;
}
export const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
export const cyl = (rTop, rBottom, h, m, x, y, z, p, seg) =>
  mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg || 12), m, x, y, z, p);

/** 半球ライト＋平行光源。どのシーンも同じ光で照らす */
export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x6b5a48, 0.75));
  const d = new THREE.DirectionalLight(0xffffff, 0.75);
  d.position.set(-20, 40, -12);
  scene.add(d);
}

/** canvas に描いた絵をテクスチャにする（床や壁の石組み用） */
export function texCanvas(draw, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size || 256;
  draw(c.getContext('2d'), c.width);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** 石組みの模様を描く。offset を true にすると段ごとに半分ずらす（レンガ積み） */
export function stones(ctx, S, rows, cols, tones, offset) {
  const h = S / rows,
    w = S / cols;
  for (let r = 0; r < rows; r++)
    for (let c = -1; c <= cols; c++) {
      const x = c * w + (offset && r % 2 ? w / 2 : 0),
        y = r * h;
      ctx.fillStyle = tones[(Math.random() * tones.length) | 0];
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = `rgba(60,45,30,${Math.random() * 0.12})`;
        ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3);
      }
      ctx.strokeStyle = 'rgba(55,42,30,.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
}
