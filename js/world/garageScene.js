// ガレージ（工房）のシーン：ターンテーブルに選択中の機体を載せて回して見せる。

import * as THREE from 'three';
import { S } from '../state.js';
import { MAT, lambert, mesh, box, cyl, addLights } from '../render/materials.js';
import { camera, view } from '../render/renderer.js';
import { buildMech, animLegs } from '../mech/buildMech.js';

export const garageScene = new THREE.Scene();
garageScene.background = new THREE.Color(0xe6dcc4);
addLights(garageScene);

// ターンテーブルと工房の小道具
cyl(4.2, 4.4, 0.4, MAT.cream, 0, -0.2, 0, garageScene, 40);
for (let i = 1; i <= 3; i++) {
  const ring = mesh(
    new THREE.RingGeometry(i * 1.3 - 0.04, i * 1.3 + 0.04, 48),
    new THREE.MeshBasicMaterial({ color: 0x6e604f }),
    0,
    0.02,
    0,
    garageScene,
  );
  ring.rotation.x = -Math.PI / 2;
}
mesh(new THREE.PlaneGeometry(60, 60), lambert(0xd2c6aa), 0, -0.4, 0, garageScene).rotation.x = -Math.PI / 2;
cyl(0.5, 0.5, 1.1, MAT.rust, -5.5, 0.15, 1.5, garageScene);
cyl(0.5, 0.5, 1.1, MAT.olive, -6.4, 0.15, 0.8, garageScene);
box(1.4, 1, 1.4, MAT.cream, 5.6, 0.1, -1.5, garageScene);
box(1, 0.7, 1, MAT.iron, 5.9, 0.95, -1.6, garageScene).rotation.y = 0.4;
const crane = new THREE.Group();
crane.position.set(-4.5, 0, -5);
garageScene.add(crane);
box(0.3, 9, 0.3, MAT.dark, 0, 4.1, 0, crane);
box(6, 0.3, 0.3, MAT.dark, 2.8, 8.5, 0, crane);
cyl(0.03, 0.03, 3, MAT.dark, 5.4, 7, 0, crane, 4);

/** turn: 回転台, preview: 表示中の機体, spinV: 回転の速さ（ドラッグすると 0 になり、徐々に戻る） */
export const garage = { turn: new THREE.Group(), preview: null, spinV: 0.25 };
garageScene.add(garage.turn);

/** 選択中のパーツで機体を組み直す */
export function rebuildPreview() {
  if (garage.preview) garage.turn.remove(garage.preview.g);
  garage.preview = buildMech(S.sel, 'player');
  garage.turn.add(garage.preview.g);
}

export function updateGarage(dt) {
  garage.turn.rotation.y += dt * garage.spinV;
  garage.spinV += (0.25 - garage.spinV) * dt * 0.5;
  if (garage.preview) animLegs(garage.preview, dt, false, 0);
  const k = view.camK;
  camera.position.set(9.5 * k, 2.2 + 4.3 * k, 11 * k);
  camera.lookAt(0, 2.2, 0);
}
