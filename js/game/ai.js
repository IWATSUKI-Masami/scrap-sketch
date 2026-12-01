// 敵機の AI。射程の 65% くらいの距離を保ちながら、左右に回り込んで撃ってくる。
// 1.2〜3 秒ごとに「回り込む向き」と「一時停止するか」を選び直す。

import { S } from '../state.js';
import { rnd, wrapA } from '../util.js';
import { moveUnit } from './units.js';
import { fire, aux, ability } from './combat.js';

export function aiThink(e, dt) {
  const P = S.player;
  const dx = P.pos.x - e.pos.x,
    dz = P.pos.z - e.pos.z,
    d = Math.hypot(dx, dz) || 1;

  e.ai.t -= dt;
  if (e.ai.t < 0) {
    e.ai.t = rnd(1.2, 3);
    e.ai.str = Math.random() < 0.5 ? -1 : 1; // 回り込む向き
    e.ai.pause = Math.random() < 0.25;
  }

  // 近づく / 離れる成分と、横に回り込む成分を合成する
  const want = e.arm.range * 0.65;
  const f = d > want + 2 ? 1 : d < want - 3 ? -0.7 : 0;
  let mx = (dx / d) * f + (-dz / d) * e.ai.str * 0.55;
  let mz = (dz / d) * f + (dx / d) * e.ai.str * 0.55;
  if (e.ai.pause) {
    mx *= 0.2;
    mz *= 0.2;
  }

  // 照準は少し遅れて追従する（避ける余地を残すため）
  const ty = Math.atan2(dx, dz);
  e.aim += wrapA(ty - e.aim) * Math.min(1, dt * 2.5);
  e.tgt = P.pos;

  moveUnit(e, dt, mx, mz);
  fire(e, dt, P.alive && d < e.arm.range + 1 && Math.abs(wrapA(ty - e.aim)) < 0.25, [P]);
  aux(e, dt, [P]);
  if (e.sh.id === 'rocket' && P.alive && d < 26 && Math.random() < dt * 0.6) ability(e);
}
