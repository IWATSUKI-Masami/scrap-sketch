// エントリーポイント：保存データを読み込み、画面を用意して、毎フレームのループを回す。
//
// モジュールの構成
//   data/      パーツと世界観のデータ（数値の調整はここ）
//   state.js   共有する状態と保存
//   render/    描画（スケッチ風シェーダー、材質）
//   mech/      機体の 3D モデルの組み立て
//   world/     ガレージと闘技場のシーン、当たり判定
//   game/      戦闘の流れ、射撃、AI、演出、効果音
//   ui/        部品表、HUD、引き出し線、物語
//   input.js   キーボード・マウス・タッチ

import { S, applySave, saveData, loadLocal } from './state.js';
import { CORES } from './data/parts.js';
import { PROLOGUE } from './data/story.js';
import { render, resize } from './render/renderer.js';
import { garageScene, rebuildPreview, updateGarage } from './world/garageScene.js';
import { battleScene } from './world/arena.js';
import { updateBattle } from './game/battle.js';
import { updateShots } from './game/combat.js';
import { updateEffects, updateEmitters } from './game/effects.js';
import { updateSalvage } from './game/salvage.js';
import { renderGarage, initReset } from './ui/garageUI.js';
import { drawCallouts } from './ui/callouts.js';
import { showStory, initStory } from './ui/story.js';
import { initInput } from './input.js';

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); // 処理落ちしても 1 フレーム最大 0.05 秒
  last = now;
  S.clock += dt;

  let scene;
  if (S.mode === 'garage') {
    updateGarage(dt);
    drawCallouts();
    scene = garageScene;
  } else {
    if (S.mode === 'battle') updateBattle(dt);
    // 結果画面の間も、弾と爆発は最後まで動かす
    updateShots(dt);
    updateEmitters(dt);
    updateEffects(dt);
    updateSalvage(dt);
    scene = battleScene;
  }
  render(scene, S.clock);
  requestAnimationFrame(frame);
}

function boot(data) {
  applySave(data);
  S.lastDesc = CORES[S.sel.core].desc;
  initInput();
  initStory();
  initReset();
  rebuildPreview();
  renderGarage();
  resize();
  addEventListener('resize', resize);
  requestAnimationFrame(frame);
  if (!S.seenIntro) showStory(PROLOGUE, '序章');
}

// claude.ai の Artifact として開いたときは、ページ更新をまたいで状態を引き継ぐ
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(saveData);
const saved = loadLocal();
if (hot && hot.ready) hot.ready((d) => boot(d && d.sel ? d : saved));
else boot(hot && hot.data && hot.data.sel ? hot.data : saved);
