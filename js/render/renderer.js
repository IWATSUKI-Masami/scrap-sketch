// WebGL の描画まわり：レンダラー、カメラ、スケッチ風の後処理、画面サイズへの追従。
// 描画は 2 段階。まず 3D シーンを画面外のテクスチャ（rt）に描き、
// 次にそのテクスチャを sketchShader で加工して画面に出す。

import * as THREE from 'three';
import { $ } from '../util.js';
import { S } from '../state.js';
import { SKETCH_VERT, SKETCH_FRAG } from './sketchShader.js';

export const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const dpr = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);

// 1 段目の描画先：色と深度の両方を後処理で使う
const rt = new THREE.WebGLRenderTarget(4, 4);
rt.depthTexture = new THREE.DepthTexture(4, 4);
rt.depthTexture.type = THREE.UnsignedIntType;

const post = new THREE.ShaderMaterial({
  uniforms: {
    tC: { value: rt.texture },
    tD: { value: rt.depthTexture },
    res: { value: new THREE.Vector2(1, 1) },
    t: { value: 0 },
    near: { value: 0.5 },
    far: { value: 220 },
    dpr: { value: dpr },
  },
  vertexShader: SKETCH_VERT,
  fragmentShader: SKETCH_FRAG,
  depthTest: false,
  depthWrite: false,
});
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

export const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 220);

/** 描画領域の大きさ（CSS ピクセル）と、ガレージでのカメラの引き具合 */
export const view = { W: 1, H: 1, camK: 1 };

/**
 * 画面サイズに合わせて描画領域とカメラを調整する。
 * ガレージ画面では部品表パネルを避けて機体が中央に来るよう、カメラの中心をずらす。
 * スマホ幅ではパネルが下半分を占めるので、キャンバス自体を上の領域だけにする。
 */
export function resize() {
  const g = $('garage');
  const narrowG = S.mode === 'garage' && innerWidth <= 700;
  view.W = innerWidth;
  view.H = narrowG ? Math.max(160, innerHeight - g.offsetHeight) : innerHeight;
  canvas.style.height = view.H + 'px';
  renderer.setSize(view.W, view.H, false);
  rt.setSize(Math.floor(view.W * dpr), Math.floor(view.H * dpr));
  post.uniforms.res.value.set(view.W * dpr, view.H * dpr);
  camera.aspect = view.W / view.H;
  if (S.mode === 'garage' && !narrowG) {
    const P = g.offsetWidth;
    camera.setViewOffset(view.W, view.H, P * 0.5, 0, view.W, view.H);
    view.camK = Math.max(1, (0.8 * view.H) / Math.max(view.W - P, 1));
  } else {
    camera.clearViewOffset();
    view.camK = narrowG ? Math.max(1, (0.8 * view.H) / view.W) : 1;
  }
  camera.updateProjectionMatrix();
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** scene を描いて、スケッチ風に加工して画面に出す */
export function render(scene, time) {
  post.uniforms.t.value = reduceMotion ? 0 : time;
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}
