// 「部品は拾え」：撃破した機体の鉄屑と部品箱の回収、被弾で外れた部品の落下。
//
//   鉄屑の破片  撃破すると周りに飛び散る。近づくと吸い寄せられて回収できる（25 秒で消える）
//   部品箱      敵が自分の未解放パーツを積んでいたら落とすことがある。拾うとそのパーツを解放
//   脱落        HP が 60%・30% を切ると、肩 → 左腕の順に装備が外れて機能を失う

import * as THREE from 'three';
import { S, save, isOpen } from '../state.js';
import { $, rnd, clamp, pick } from '../util.js';
import { SLOTS, LEFTS, SHOULDERS, spec } from '../data/parts.js';
import { MAT, box } from '../render/materials.js';
import { camera, view } from '../render/renderer.js';
import { battleScene, ARENA } from '../world/arena.js';
import { puff } from './effects.js';
import { sfx } from './audio.js';
import { banner } from '../ui/hud.js';

const GRAVITY = 22;
const MAGNET = 5; // この距離まで近づくと吸い寄せ始める
const GRAB = 1.4; // この距離で回収
const SCRAP_LIFE = 25;
const CRATE_LIFE = 30;
const CRATE_CHANCE = 0.2; // 部品箱を落とす確率（ボスは必ず）
const MAX_DEBRIS = 30;

// 鉄屑の破片の形と色（使い回す）
const CHUNK_GEOS = [
  new THREE.BoxGeometry(0.45, 0.18, 0.6),
  new THREE.CylinderGeometry(0.32, 0.32, 0.14, 8),
  new THREE.BoxGeometry(0.2, 0.2, 0.7),
  new THREE.TorusGeometry(0.22, 0.08, 5, 8),
];
const CHUNK_MATS = [MAT.rust, MAT.iron, MAT.brass, MAT.dark, MAT.olive];
const markerMat = new THREE.MeshBasicMaterial({ color: 0x4f7f78, side: THREE.DoubleSide });

/** 落ちている物を 1 つ登録する（重力で跳ねてから止まる） */
function addDrop(mesh, kind, extra) {
  battleScene.add(mesh);
  const a = rnd(0, Math.PI * 2),
    sp = rnd(3, 7);
  S.drops.push({
    mesh,
    kind,
    vel: new THREE.Vector3(Math.cos(a) * sp, rnd(5, 9), Math.sin(a) * sp),
    spin: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)),
    ...extra,
  });
}

/** 撃破した位置に、合計 value の鉄屑を破片にしてばらまく */
export function dropScrap(pos, value) {
  const n = clamp(Math.round(value / 20), 3, 12),
    each = Math.floor(value / n);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(pick(CHUNK_GEOS), pick(CHUNK_MATS));
    m.scale.setScalar(1.4); // 鉛筆画の中でも見つけやすい大きさに
    m.position.set(pos.x, 1.5, pos.z);
    addDrop(m, 'scrap', { value: each + (i === 0 ? value - each * n : 0), life: SCRAP_LIFE, floor: 0.12 });
  }
  if (!S.seenScrapHint) {
    S.seenScrapHint = true;
    save();
    banner('鉄屑を拾え', '撃破した機体の残骸に近づくと回収できる');
  }
}

/** 敵が積んでいた未解放パーツの箱を落とす（ボスは必ず、それ以外は 20%） */
export function dropCrate(m) {
  const candidates = SLOTS.map(([k, list]) => [k, list[m.cfg[k] || 0]]).filter(
    ([k, p]) => p && p.id !== 'none' && !isOpen(k, p) && !S.drops.some((d) => d.part === p),
  );
  if (!candidates.length || (!m.boss && Math.random() > CRATE_CHANCE)) return;
  const [slot, part] = pick(candidates);
  const g = new THREE.Group();
  box(1.1, 0.8, 0.8, MAT.cream, 0, 0, 0, g);
  box(1.14, 0.84, 0.14, MAT.dark, 0, 0, 0, g);
  box(0.14, 0.84, 0.84, MAT.dark, 0.3, 0, 0, g);
  // 頭上でくるくる回る目印
  const marker = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 6, 16), markerMat);
  marker.position.y = 1.4;
  g.add(marker);
  g.position.set(m.pos.x, 1.5, m.pos.z);
  addDrop(g, 'part', { slot, part, marker, life: CRATE_LIFE, floor: 0.4 });
}

// ---- 回収 ----

let lastScrapPop = null;

/** 回収したものの上に、浮かび上がって消える文字を出す */
function popup(pos, text, cls) {
  const el = document.createElement('div');
  el.className = 'pop' + (cls ? ' ' + cls : '');
  el.textContent = text;
  $('tags').appendChild(el);
  const p = { el, pos: pos.clone(), t: 0, value: 0 };
  S.pops.push(p);
  return p;
}

function collect(d) {
  const at = d.mesh.position;
  if (d.kind === 'scrap') {
    S.earned += d.value;
    // 続けて拾った分は 1 つの表示にまとめる
    if (lastScrapPop && lastScrapPop.t < 0.5 && lastScrapPop.el.isConnected) {
      lastScrapPop.value += d.value;
      lastScrapPop.t = 0;
      lastScrapPop.pos.copy(at);
    } else {
      lastScrapPop = popup(at, '', '');
      lastScrapPop.value = d.value;
    }
    lastScrapPop.el.textContent = `鉄屑 +${lastScrapPop.value}`;
    sfx('pick');
  } else {
    S.unlocked[d.slot + ':' + d.part.id] = 1;
    S.salvaged.push(d.part.name);
    save();
    popup(at.clone().setY(at.y + 1.2), `${d.part.name} 回収`, 'part'); // 鉄屑の表示と重ならないよう上に
    banner('部品を回収', `${d.part.name}（${d.part.en}）を解放した`);
    sfx('thump');
  }
}

function removeDrop(i) {
  battleScene.remove(S.drops[i].mesh);
  S.drops.splice(i, 1);
}

/** 勝利したとき、残っている鉄屑と部品箱をまとめて回収する */
export function collectAll() {
  while (S.drops.length) {
    collect(S.drops[0]);
    removeDrop(0);
  }
}

// ---- 部品の脱落 ----

/** 機体 m の左腕（'left'）か肩（'sh'）を外して落とす。外せたら true */
function shedPart(m, slot) {
  const grp = slot === 'left' ? m.lm : m.shG;
  if (!grp) return false;
  // 見た目の位置を保ったまま、機体から闘技場へ付け替える
  battleScene.attach(grp);
  S.debris.push({
    obj: grp,
    t: 0,
    vel: new THREE.Vector3(rnd(-4, 4), rnd(4, 7), rnd(-4, 4)),
    spin: new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)),
  });
  if (S.debris.length > MAX_DEBRIS) battleScene.remove(S.debris.shift().obj);
  const at = grp.getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < 6; i++) puff(at, 0xffd27a, 0.3, 0.35, new THREE.Vector3(rnd(-5, 5), rnd(1, 5), rnd(-5, 5)));
  sfx('thump');

  if (slot === 'left') {
    m.la = LEFTS[0];
    m.lm = m.lmuzzle = m.saw = null;
  } else {
    if (m.sh.id === 'armor') {
      m.max -= 500;
      m.hp = Math.min(m.hp, m.max);
    }
    m.sh = SHOULDERS[0];
    m.shG = m.shMount = null;
    m.rq = 0;
  }
  if (m.isPlayer) {
    popup(at, slot === 'left' ? '左腕が脱落' : '肩装備が脱落', 'lost');
    $('pAb').hidden = !['rocket', 'repair'].includes(m.sh.id);
    $('ab').hidden = $('ab').hidden || m.sh.id !== 'rocket';
    const now = { ...m.cfg, left: LEFTS.indexOf(m.la), sh: SHOULDERS.indexOf(m.sh) };
    $('pCode').textContent = spec(now).name;
  }
  return true;
}

/** HP の割合に応じて装備を外す。damage() から呼ぶ */
export function checkShed(m) {
  const r = m.hp / m.max;
  if (!m.shed1 && r < 0.6) {
    m.shed1 = true;
    shedPart(m, 'sh') || shedPart(m, 'left');
  }
  if (!m.shed2 && r < 0.3) {
    m.shed2 = true;
    shedPart(m, 'sh') || shedPart(m, 'left');
  }
}

/** 撃破されたときは、残っている装備も全部はじけ飛ぶ */
export function shedAll(m) {
  shedPart(m, 'sh');
  shedPart(m, 'left');
}

// ---- 毎フレームの処理 ----

const tmp = new THREE.Vector3();

/** 跳ねて転がり、地面で止まる簡単な物理 */
function fall(obj, vel, spin, floor, dt) {
  vel.y -= GRAVITY * dt;
  obj.position.addScaledVector(vel, dt);
  if (obj.position.y < floor) {
    obj.position.y = floor;
    vel.y *= -0.35;
    vel.x *= 0.6;
    vel.z *= 0.6;
    spin.multiplyScalar(0.6);
    if (Math.abs(vel.y) < 1) vel.y = 0;
  }
  obj.position.x = clamp(obj.position.x, -ARENA + 1, ARENA - 1);
  obj.position.z = clamp(obj.position.z, -ARENA + 1, ARENA - 1);
  obj.rotation.x += spin.x * dt;
  obj.rotation.y += spin.y * dt;
  obj.rotation.z += spin.z * dt;
}

export function updateSalvage(dt) {
  const P = S.player,
    canGrab = P && P.alive && S.mode === 'battle';

  for (let i = S.drops.length - 1; i >= 0; i--) {
    const d = S.drops[i],
      m = d.mesh;
    d.life -= dt;
    let pulled = false;
    if (canGrab) {
      const dx = P.pos.x - m.position.x,
        dz = P.pos.z - m.position.z,
        dist = Math.hypot(dx, dz);
      if (dist < GRAB) {
        collect(d);
        removeDrop(i);
        continue;
      }
      const R = d.kind === 'part' ? MAGNET + 1 : MAGNET;
      if (dist < R) {
        // 近いほど速く吸い寄せる
        pulled = true;
        const sp = 8 + (R - dist) * 6;
        m.position.x += (dx / dist) * sp * dt;
        m.position.z += (dz / dist) * sp * dt;
        m.position.y += (1 - m.position.y) * Math.min(1, dt * 6);
      }
    }
    if (!pulled) {
      if (d.kind === 'part') d.spin.set(0, 0, 0); // 箱は回さない
      fall(m, d.vel, d.spin, d.floor, dt);
    }
    if (d.marker) {
      d.marker.rotation.y += dt * 2.5;
      d.marker.position.y = 1.4 + Math.sin(S.clock * 3) * 0.15;
    }
    // 消える直前は点滅
    m.visible = d.life > 4 || Math.floor(d.life * 6) % 2 === 0;
    if (d.life <= 0) removeDrop(i);
  }

  // 外れた部品：落ちて止まり、8 秒たったら地面に沈んで消える
  for (let i = S.debris.length - 1; i >= 0; i--) {
    const d = S.debris[i];
    d.t += dt;
    if (d.t < 8) fall(d.obj, d.vel, d.spin, 0.3, dt);
    else {
      d.obj.position.y -= dt * 0.6;
      if (d.obj.position.y < -2) {
        battleScene.remove(d.obj);
        S.debris.splice(i, 1);
      }
    }
  }

  // 浮かび上がる文字
  for (let i = S.pops.length - 1; i >= 0; i--) {
    const p = S.pops[i];
    p.t += dt;
    tmp
      .copy(p.pos)
      .add({ x: 0, y: 2 + p.t * 1.6, z: 0 })
      .project(camera);
    p.el.style.left = (tmp.x * 0.5 + 0.5) * view.W + 'px';
    p.el.style.top = (-tmp.y * 0.5 + 0.5) * view.H + 'px';
    p.el.style.opacity = String(1 - Math.max(0, p.t - 0.6) / 0.8);
    if (p.t > 1.4) {
      p.el.remove();
      S.pops.splice(i, 1);
    }
  }
}

/** 出撃のたびに全部片付ける */
export function clearSalvage() {
  S.drops.forEach((d) => battleScene.remove(d.mesh));
  S.debris.forEach((d) => battleScene.remove(d.obj));
  S.pops.forEach((p) => p.el.remove());
  S.drops = [];
  S.debris = [];
  S.pops = [];
  S.salvaged = [];
  lastScrapPop = null;
}
