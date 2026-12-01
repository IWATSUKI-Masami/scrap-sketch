// 入力：キーボード、マウス、タッチ（バーチャルスティックとボタン）。

import * as THREE from 'three';
import { S, lockedSel } from './state.js';
import { $ } from './util.js';
import { canvas, view } from './render/renderer.js';
import { garage } from './world/garageScene.js';
import { ability } from './game/combat.js';
import { startBattle, toGarage } from './game/battle.js';
import { initAudio } from './game/audio.js';

/** 押されているキー（KeyboardEvent.code をキーにする） */
export const keys = {};
/** マウス位置（-1〜1 の正規化座標） */
export const mouse = new THREE.Vector2();
/** タッチ操作の端末か（スマホ・タブレット） */
export const isTouch = matchMedia('(pointer:coarse)').matches;

export function initInput() {
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyE' && S.mode === 'battle') ability(S.player);
  });
  addEventListener('keyup', (e) => (keys[e.code] = false));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    S.firing = false;
  });

  // マウス：ガレージではドラッグで機体を回す。戦闘では左クリックで射撃、右クリックで肩装備
  let dragX = null;
  canvas.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / view.W) * 2 - 1, -(e.clientY / view.H) * 2 + 1);
    if (dragX !== null && S.mode === 'garage') {
      garage.turn.rotation.y += (e.clientX - dragX) * 0.01;
      dragX = e.clientX;
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    initAudio();
    if (S.mode === 'garage') {
      dragX = e.clientX;
      garage.spinV = 0;
    } else if (S.mode === 'battle' && !isTouch) {
      if (e.button === 0) S.firing = true;
      else if (e.button === 2) ability(S.player);
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerup', () => {
    dragX = null;
    if (!isTouch) S.firing = false;
  });

  // タッチ：左下のバーチャルスティック
  const stick = $('stick'),
    knob = stick.firstElementChild;
  let stickId = null;
  const updateStick = (e) => {
    const r = stick.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const l = Math.min(1, Math.hypot(x, y) / (r.width / 2)),
      a = Math.atan2(y, x);
    S.touchMove = { x: Math.cos(a) * l, y: Math.sin(a) * l };
    knob.style.transform = `translate(${S.touchMove.x * 36}px,${S.touchMove.y * 36}px)`;
  };
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId;
    try {
      stick.setPointerCapture(stickId);
    } catch (_) {}
    updateStick(e);
    initAudio();
  });
  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId === stickId) updateStick(e);
  });
  const endStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    S.touchMove = { x: 0, y: 0 };
    knob.style.transform = '';
  };
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);

  // タッチ：射撃ボタン（押している間撃つ）とロケットボタン
  const fb = $('fire');
  fb.addEventListener('pointerdown', (e) => {
    try {
      fb.setPointerCapture(e.pointerId);
    } catch (_) {}
    S.firing = true;
    fb.classList.add('on');
    initAudio();
  });
  const fireEnd = () => {
    S.firing = false;
    fb.classList.remove('on');
  };
  fb.addEventListener('pointerup', fireEnd);
  fb.addEventListener('pointercancel', fireEnd);
  $('ab').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    initAudio();
    ability(S.player);
  });

  // ボタン
  $('go').onclick = () => {
    initAudio();
    if (!lockedSel().length) startBattle();
  };
  $('rB').onclick = toGarage;
}
