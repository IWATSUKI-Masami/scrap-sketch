// ゲーム全体で共有する状態。
// モジュール間で値を書き換える必要があるものは、すべてこの S オブジェクトに集める。
// （ES モジュールの export した変数は、読み込んだ側からは代入できないため）

import { SLOTS } from './data/parts.js';
import { CHAPTERS } from './data/story.js';

export const S = {
  // ---- 保存されるデータ ----
  sel: { core: 0, legs: 0, arm: 0, left: 0, sh: 0 }, // 選択中のパーツ番号
  scrap: 0, // 手持ちの鉄屑
  chapter: 0, // 地図で選んでいる章（0 始まり）
  cleared: {}, // 制覇した章 { junk: 1, ... }
  unlocked: {}, // 解放済みパーツ { 'core:box': 1, ... }
  met: {}, // 出会った勢力 { wadachi: 1, ... }
  seenIntro: false, // プロローグを読んだか
  seenScrapHint: false, // 「鉄屑を拾え」の案内を見たか

  // ---- ガレージ画面 ----
  lastSlot: 'core', // 最後に触った装備枠
  lastDesc: '', // 仕様書に表示する説明文

  // ---- 実行中の状態 ----
  mode: 'garage', // 'garage' | 'battle' | 'result'
  clock: 0, // 経過時間（秒）
  player: null,
  enemies: [],
  shots: [], // 飛んでいる弾
  drops: [], // 落ちている鉄屑の破片と部品箱
  debris: [], // 被弾で外れた部品
  pops: [], // 回収時に浮かぶ文字
  salvaged: [], // この出撃で回収した部品の名前
  fx: [], // 爆発・煙などの演出
  wave: 0, // 章の中で何波目か
  level: 0, // 通算の難しさ（章 × 2 + 波）。敵の強さと報酬に使う
  waveTimer: 0, // 次の波までの待ち時間
  earned: 0, // この出撃で得た鉄屑
  shake: 0, // 画面の揺れの強さ
  target: null, // 敵情報カードに表示する敵
  firing: false, // 射撃ボタンを押しているか
  touchMove: { x: 0, y: 0 }, // バーチャルスティックの入力
  bannerT: 0, // 大見出しの残り表示時間
  talkT: 0, // 台詞の残り表示時間
};

const KEY = 'scrapSketch';

/** 保存データを S に読み込む（不正な値は初期値に戻す） */
export function applySave(d) {
  d = d || {};
  Object.assign(S.sel, d.sel || {});
  SLOTS.forEach(([k, list]) => {
    if (!(S.sel[k] >= 0 && S.sel[k] < list.length)) S.sel[k] = 0;
  });
  S.scrap = d.scrap || 0;
  S.cleared = { ...(d.cleared || {}) };
  // 章立て以前の保存データで全波を突破していたら、全章制覇として引き継ぐ
  if (!d.cleared && d.best > 5) CHAPTERS.forEach((c) => (S.cleared[c.id] = 1));
  S.chapter = d.chapter >= 0 && d.chapter < CHAPTERS.length && chapterOpen(d.chapter) ? d.chapter : 0;
  S.unlocked = { ...(d.unlocked || {}) };
  S.met = { ...(d.met || {}) };
  S.seenIntro = !!d.seenIntro;
  S.seenScrapHint = !!d.seenScrapHint;
}

/** 保存対象だけを取り出す */
export function saveData() {
  const { sel, scrap, chapter, cleared, unlocked, met, seenIntro, seenScrapHint } = S;
  return { sel, scrap, chapter, cleared, unlocked, met, seenIntro, seenScrapHint };
}

/** 保存データを消して、最初の状態に戻す */
export function resetSave() {
  applySave({ sel: { core: 0, legs: 0, arm: 0, left: 0, sh: 0 } });
  S.lastSlot = 'core';
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
}

/** ブラウザに保存する（プライベートモードなどで失敗しても止まらない） */
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saveData()));
  } catch (e) {}
}

export function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

/** 章 i に挑めるか（第 1 章か、前の章を制覇済み） */
export const chapterOpen = (i) => i === 0 || !!S.cleared[CHAPTERS[i - 1].id];

/** パーツが使える状態か（初期パーツか、解放済みか） */
export const isOpen = (k, p) => !p.cost || !!S.unlocked[k + ':' + p.id];

/** 選択中のパーツのうち、未解放のものがある装備枠の一覧 */
export const lockedSel = () => SLOTS.filter(([k, list]) => !isOpen(k, list[S.sel[k]]));
