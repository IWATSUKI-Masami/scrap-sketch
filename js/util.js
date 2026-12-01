// 汎用の小さな関数群。どのモジュールからも使う。

/** id で DOM 要素を取得する */
export const $ = (id) => document.getElementById(id);

/** a 以上 b 未満の乱数 */
export const rnd = (a, b) => a + Math.random() * (b - a);

/** v を [a, b] の範囲に収める */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 配列から 1 つをランダムに選ぶ */
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/** 角度を -π〜π に正規化する（向きの差を求めるときに使う） */
export function wrapA(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
