// 戦闘の計算：ダメージ、主武装の射撃、左腕・肩の装備、飛んでいる弾の処理。

import * as THREE from 'three';
import { S } from '../state.js';
import { rnd, clamp, wrapA } from '../util.js';
import { MAT } from '../render/materials.js';
import { battleScene, castRay, inBox } from '../world/arena.js';
import { boom, puff, sphereG } from './effects.js';
import { sfx } from './audio.js';
import { endBattle } from './battle.js';
import { dropScrap, dropCrate, checkShed, shedAll } from './salvage.js';

/** 自機の照準が地面と交わる点（battle.js が毎フレーム更新する） */
export const aimPt = new THREE.Vector3(0, 0, 10);

/** 敵の攻撃力の倍率。自機と同じ火力だと敵が多いぶん厳しすぎるため */
const ENEMY_DMG = 0.42;
const dmgMul = (m) => (m.team === 'enemy' ? ENEMY_DMG : 1);

const tmp = new THREE.Vector3(),
  tmp2 = new THREE.Vector3();

/** 機体 m に d のダメージ。src は撃った機体（盾の向きの判定に使う） */
export function damage(m, d, src) {
  if (!m.alive) return;
  // 鉄板シールド：正面（±約70°）からの攻撃を 45% 減らす
  if (m.la && m.la.id === 'shield' && src && src.pos && src !== m) {
    const a = Math.atan2(src.pos.x - m.pos.x, src.pos.z - m.pos.z);
    if (Math.abs(wrapA(a - m.aim)) < 1.2) d *= 0.55;
  }
  m.lastHit = S.clock;
  m.hp -= d;
  m.flash = 0.08;
  if (m.team === 'enemy' && src === S.player) S.target = m;
  if (m.hp > 0) {
    checkShed(m); // HP が減ると装備が外れる
    return;
  }

  // 撃破：残りの装備がはじけ飛び、敵なら鉄屑と部品箱を落とす
  m.alive = false;
  boom(m.pos.x, m.height * 0.6, m.pos.z, m.boss ? 3 : 2);
  shedAll(m);
  if (m.team === 'enemy') {
    dropScrap(m.pos, m.boss ? 400 : 50 + S.level * 15);
    dropCrate(m);
    battleScene.remove(m.g);
    m.tag.remove();
    if (S.target === m) S.target = null;
  } else {
    S.shake = 1;
    setTimeout(() => endBattle(false), 1400);
  }
}

/** 直進する弾を 1 発出す */
function bullet(pos, yaw, speed, dmg, color, owner, foes, range, len) {
  const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len || 0.7), new THREE.MeshBasicMaterial({ color }));
  sh.position.copy(pos);
  sh.rotation.y = yaw;
  battleScene.add(sh);
  S.shots.push({
    mesh: sh,
    vx: Math.sin(yaw) * speed,
    vy: 0,
    vz: Math.cos(yaw) * speed,
    life: range / speed,
    dmg,
    owner,
    foes,
  });
}

const beamG = new THREE.CylinderGeometry(0.12, 0.12, 1, 6);
beamG.rotateX(Math.PI / 2);
beamG.translate(0, 0, 0.5);

/**
 * 主武装（右腕）の射撃。want が true の間、武器ごとの間隔で撃つ。
 * foes は攻撃対象の機体の配列（自機なら敵全員、敵なら [自機]）。
 */
export function fire(m, dt, want, foes) {
  m.wantFire = !!want && m.alive;
  m.cd -= dt;
  if (m.beam) m.beam.visible = false;
  if (!want || !m.alive) return;
  const a = m.arm,
    mul = dmgMul(m),
    yaw = m.aim;
  m.muzzle.getWorldPosition(tmp);

  if (a.id === 'gat') {
    // 回転機銃：毎秒 10 発、わずかにばらつく
    if (m.cd > 0) return;
    m.cd = 1 / 10;
    bullet(tmp, yaw + rnd(-0.05, 0.05), 55, 20 * mul, 0xffd27a, m, foes, a.range, 0.9);
    if (m.spin) m.spin.rotation.z += 0.6;
    if (m.isPlayer) sfx('shot');
  } else if (a.id === 'mortar') {
    // 臼砲：狙った地点に落ちるよう、放物線の初速を逆算する
    if (m.cd > 0) return;
    m.cd = 1 / 0.9;
    const tx = m.isPlayer ? aimPt.x : m.tgt.x,
      tz = m.isPlayer ? aimPt.z : m.tgt.z;
    let dx = tx - tmp.x,
      dz = tz - tmp.z;
    const dist = Math.hypot(dx, dz),
      D = clamp(dist, 4, a.range);
    dx /= dist || 1;
    dz /= dist || 1;
    const T = clamp(D / 20, 0.6, 1.6),
      G = 24; // 飛行時間と重力
    const sh = new THREE.Mesh(sphereG, MAT.dark);
    sh.scale.setScalar(0.32);
    sh.position.copy(tmp);
    battleScene.add(sh);
    S.shots.push({
      mesh: sh,
      vx: (dx * D) / T,
      vz: (dz * D) / T,
      vy: 0.5 * G * T - tmp.y / T,
      g: G,
      life: T + 0.5,
      dmg: 170 * mul,
      splash: 4.5,
      owner: m,
      foes,
    });
    puff(tmp, 0xffc070, 0.6, 0.15);
    if (m.isPlayer) sfx('thump');
  } else if (a.id === 'beam') {
    // 溶接光線：最初に当たった相手に、照射している間ダメージ
    const r = castRay(tmp.x, tmp.z, yaw, a.range, foes);
    if (!m.beam) {
      m.beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: 0xbff5ea }));
      battleScene.add(m.beam);
    }
    m.beam.visible = true;
    m.beam.position.copy(tmp);
    m.beam.rotation.y = yaw;
    m.beam.scale.set(1 + Math.random() * 0.6, 1 + Math.random() * 0.6, r.t);
    if (r.hit) damage(r.hit, a.dps * mul * dt, m);
    if (Math.random() < 0.5) puff(new THREE.Vector3(r.x, tmp.y, r.z), 0xffffff, 0.35, 0.12);
    if (m.isPlayer && m.cd <= 0) {
      m.cd = 0.12;
      sfx('zap');
    }
  } else if (a.id === 'nail') {
    // 釘打ち散弾：7 発を扇状に
    if (m.cd > 0) return;
    m.cd = 1 / 1.6;
    for (let k = 0; k < 7; k++)
      bullet(tmp, yaw + rnd(-0.22, 0.22), rnd(36, 44), 26 * mul, 0xd9c27a, m, foes, a.range, 0.6);
    puff(tmp, 0xffd27a, 0.5, 0.12);
    if (m.isPlayer) sfx('thump');
  } else {
    // 火炎放射：炎は見た目だけで、ダメージは前方の扇形の範囲で判定する
    if (m.cd <= 0) {
      m.cd = 1 / 30;
      const y = yaw + rnd(-0.18, 0.18),
        sp = rnd(14, 18);
      puff(
        tmp,
        Math.random() < 0.5 ? 0xff9a3a : 0xffc45a,
        0.35,
        0.55,
        new THREE.Vector3(Math.sin(y) * sp, rnd(0.5, 2), Math.cos(y) * sp),
      );
      if (m.isPlayer && Math.random() < 0.3) sfx('flame');
    }
    for (const f of foes) {
      if (!f.alive) continue;
      const dx = f.pos.x - m.pos.x,
        dz = f.pos.z - m.pos.z,
        d = Math.hypot(dx, dz);
      if (d < a.range + f.r && Math.abs(wrapA(Math.atan2(dx, dz) - yaw)) < 0.4) damage(f, a.dps * mul * dt, m);
    }
  }
}

/** 肩装備の発動（ロケット箱のみ）。右クリック・E キー・敵 AI から呼ぶ */
export function ability(m) {
  if (m && m.alive && m.sh.id === 'rocket' && m.acd <= 0) {
    m.acd = 8; // 再装填 8 秒
    m.rq = 4; // 4 連射
    m.rt = 0;
  }
}

/** 左腕と肩の装備の毎フレームの処理（副機銃・回転ノコ・修理・ロケット） */
export function aux(m, dt, foes) {
  if (!m.alive) return;
  const mul = dmgMul(m);
  m.acd = Math.max(0, m.acd - dt);
  m.lcd -= dt;

  // 副機銃：主武装を撃っている間、一緒に撃つ
  if (m.la.id === 'sub' && m.wantFire && m.lcd <= 0) {
    m.lcd = 1 / 6;
    m.lmuzzle.getWorldPosition(tmp2);
    bullet(tmp2, m.aim + rnd(-0.06, 0.06), 50, 15 * mul, 0xffd27a, m, foes, 24);
  }

  // 回転ノコ：正面の近くにいる敵に自動でダメージ
  if (m.la.id === 'saw') {
    let hit = false;
    for (const f of foes) {
      if (!f.alive) continue;
      const dx = f.pos.x - m.pos.x,
        dz = f.pos.z - m.pos.z,
        d = Math.hypot(dx, dz);
      if (d < 4.2 + f.r && Math.abs(wrapA(Math.atan2(dx, dz) - m.aim)) < 0.65) {
        damage(f, 220 * mul * dt, m);
        hit = true;
      }
    }
    m.saw.rotation.x += dt * (hit ? 40 : 10);
    if (hit && Math.random() < dt * 14) {
      m.saw.getWorldPosition(tmp2);
      puff(tmp2, 0xffe08a, 0.25, 0.2, new THREE.Vector3(rnd(-4, 4), rnd(1, 4), rnd(-4, 4)));
    }
  }

  // 修理ボイラー：2.5 秒被弾しなければ毎秒 30 回復
  if (m.sh.id === 'repair' && m.hp < m.max && S.clock - m.lastHit > 2.5) {
    m.hp = Math.min(m.max, m.hp + 30 * dt);
    if (Math.random() < dt * 4) {
      m.shMount.getWorldPosition(tmp2);
      puff(tmp2, 0xd8ece6, 0.35, 1, new THREE.Vector3(rnd(-0.3, 0.3), 1.6, rnd(-0.3, 0.3)));
    }
  }

  // ロケット：0.14 秒おきに 1 発ずつ発射
  if (m.rq > 0) {
    m.rt -= dt;
    if (m.rt <= 0) {
      m.rt = 0.14;
      m.rq--;
      m.shMount.getWorldPosition(tmp2);
      const y = m.aim + rnd(-0.25, 0.25);
      const r = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.24, 0.8),
        new THREE.MeshBasicMaterial({ color: 0xc9553a }),
      );
      r.position.copy(tmp2);
      r.rotation.y = y;
      battleScene.add(r);
      S.shots.push({
        mesh: r,
        vx: Math.sin(y) * 22,
        vy: 0,
        vz: Math.cos(y) * 22,
        life: 1.8,
        dmg: 110 * mul,
        splash: 3.5,
        rocket: true,
        owner: m,
        foes,
      });
      puff(tmp2, 0xffc070, 0.45, 0.15);
      if (m.isPlayer) sfx('thump');
    }
  }
}

/** 飛んでいる弾を進め、当たり判定をする */
export function updateShots(dt) {
  for (let i = S.shots.length - 1; i >= 0; i--) {
    const s = S.shots[i],
      p = s.mesh.position;
    s.life -= dt;
    if (s.g) s.vy -= s.g * dt; // 臼砲の重力
    p.x += s.vx * dt;
    p.y += s.vy * dt;
    p.z += s.vz * dt;
    let dead = s.life <= 0;

    // ロケット：一番近い敵の方へ少しずつ曲がる
    if (s.rocket) {
      let best = null,
        bd = 30;
      for (const f of s.foes) {
        if (!f.alive) continue;
        const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
        if (d < bd) {
          bd = d;
          best = f;
        }
      }
      const sp = Math.hypot(s.vx, s.vz);
      let h = Math.atan2(s.vx, s.vz);
      if (best) {
        const df = wrapA(Math.atan2(best.pos.x - p.x, best.pos.z - p.z) - h);
        if (Math.abs(df) < 1.4) h += clamp(df, -2.6 * dt, 2.6 * dt);
      }
      s.vx = Math.sin(h) * sp;
      s.vz = Math.cos(h) * sp;
      s.vy = (1.6 - p.y) * 1.5;
      s.mesh.rotation.y = h;
      if (Math.random() < 0.7) puff(p, 0x9a928a, 0.28, 0.5);
      if (s.life <= 0 || s.foes.some((f) => f.alive && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < f.r + 0.3))
        s.blast = true;
    }

    if (s.splash) {
      // 爆発する弾：地面・障害物・敵に触れたら範囲ダメージ（中心ほど強い）
      if (p.y <= 0 || (inBox(p.x, p.z) && p.y < 6) || s.blast) {
        dead = true;
        boom(p.x, Math.max(0.5, p.y), p.z, 1.5);
        [...s.foes].forEach((f) => {
          const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
          if (d < s.splash + f.r) damage(f, s.dmg * (1 - (d / (s.splash + f.r)) * 0.6), s.owner);
        });
      }
    } else if (inBox(p.x, p.z)) {
      dead = true;
      puff(p, 0xffd27a, 0.3, 0.15);
    } else {
      for (const f of s.foes) {
        if (f.alive && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < f.r) {
          damage(f, s.dmg, s.owner);
          dead = true;
          puff(p, 0xffb050, 0.45, 0.15);
          break;
        }
      }
    }

    if (dead) {
      battleScene.remove(s.mesh);
      if (s.mesh.geometry !== sphereG) s.mesh.geometry.dispose();
      S.shots.splice(i, 1);
    }
  }
}

/** 弾を全部消す（出撃のたびに呼ぶ） */
export function clearShots() {
  S.shots.forEach((s) => battleScene.remove(s.mesh));
  S.shots = [];
}
