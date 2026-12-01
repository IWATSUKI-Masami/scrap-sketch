// ガレージの 3D 機体に付ける、設計図風の引き出し線と注記。
// 各部位の 3D 座標を画面座標に変換し、左右の列にラベルを並べて線で結ぶ。

import * as THREE from 'three';
import { S } from '../state.js';
import { $ } from '../util.js';
import { CORES, LEGS, ARMS, LEFTS, SHOULDERS } from '../data/parts.js';
import { camera, view } from '../render/renderer.js';
import { garage } from '../world/garageScene.js';

const svg = $('callouts');
const v = new THREE.Vector3();

export function clearCallouts() {
  if (svg.innerHTML) svg.innerHTML = '';
}

export function drawCallouts() {
  const visW = view.W - $('garage').offsetWidth;
  const pv = garage.preview;
  // 狭い画面では機体が隠れるので出さない
  if (S.mode !== 'garage' || view.W <= 700 || visW < 560 || !pv) return clearCallouts();
  camera.updateMatrixWorld();

  const items = [];
  const add = (obj, letter, key, list, side) => {
    const p = list[S.sel[key]];
    if (!obj || p.id === 'none') return;
    obj.getWorldPosition(v);
    v.project(camera);
    items.push({ x: (v.x * 0.5 + 0.5) * view.W, y: (-v.y * 0.5 + 0.5) * view.H, letter, name: p.name, en: p.en, side });
  };
  add(pv.shMount, 'E', 'sh', SHOULDERS, 'L');
  add(pv.coreA, 'A', 'core', CORES, 'L');
  add(pv.legA, 'B', 'legs', LEGS, 'L');
  add(pv.mount, 'C', 'arm', ARMS, 'R');
  add(pv.lm, 'D', 'left', LEFTS, 'R');

  const colW = 168,
    lx = Math.max(24, visW * 0.05),
    rx = Math.min(visW - colW - 20, visW * 0.7);
  const f = (n) => n.toFixed(1);
  let out = '';
  ['L', 'R'].forEach((side) => {
    let prev = 118; // タイトルの下から並べる
    items
      .filter((i) => i.side === side)
      .sort((a, b) => a.y - b.y)
      .forEach((it) => {
        // ラベル同士が重ならないよう、最低 58px 空ける
        const y = Math.min(Math.max(prev + 58, it.y), view.H - 24);
        prev = y;
        const x0 = side === 'L' ? lx : rx,
          x1 = x0 + colW,
          ex = side === 'L' ? x1 : x0;
        out +=
          `<path d="M${f(it.x)} ${f(it.y)}L${f(ex)} ${f(y)}M${f(x0)} ${f(y)}H${f(x1)}"/>` +
          `<circle class="dot" cx="${f(it.x)}" cy="${f(it.y)}" r="3"/>` +
          `<rect x="${f(x0)}" y="${f(y - 39)}" width="18" height="18"/>` +
          `<text class="lt" x="${f(x0 + 4.5)}" y="${f(y - 25)}">${it.letter}</text>` +
          `<text x="${f(x0 + 25)}" y="${f(y - 24)}">${it.name}</text>` +
          `<text class="en" x="${f(x0)}" y="${f(y - 5)}">${it.en}</text>`;
      });
  });
  svg.innerHTML = out;
}
