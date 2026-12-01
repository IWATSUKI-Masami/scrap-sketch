// パーツの定義データ。数値を調整するときはこのファイルだけを触ればよい。
//   hp: 装甲 / wt: 重量 / cost: 解放に必要な鉄屑（0 は初期パーツ）
//   脚部の spd: 速度, cap: 積載量, r: 当たり判定の半径, hip: 腰の高さ
//   武装の dps: 毎秒の火力, range: 射程

export const CORES = [
  {
    id: 'can',
    name: 'ドラム缶コア',
    en: 'Tin-Can C1',
    hp: 900,
    wt: 30,
    cost: 0,
    desc: 'ドラム缶を溶接しただけの軽量コア。被弾には弱い。',
  },
  {
    id: 'box',
    name: '金庫コア',
    en: 'Strongbox C3',
    hp: 1400,
    wt: 50,
    cost: 150,
    desc: '古い金庫を丸ごと流用。ダイヤル錠は今も開かない。',
  },
  {
    id: 'boiler',
    name: 'ボイラーコア',
    en: 'Boiler C5',
    hp: 2000,
    wt: 75,
    cost: 400,
    desc: '蒸気ボイラー改。煙突から黒煙を吐く重装甲。',
  },
  {
    id: 'loco',
    name: '機関車コア',
    en: 'Locomotive C7',
    hp: 2700,
    wt: 85,
    cost: 900,
    desc: '廃線の機関車を半分に切って載せた。最も硬く、最も重い。',
  },
];

export const LEGS = [
  {
    id: 'biped',
    name: '二脚',
    en: 'Stilt L2',
    spd: 7,
    cap: 100,
    hp: 200,
    cost: 0,
    r: 1.4,
    hip: 2.5,
    desc: '標準的な二脚。速さと積載の釣り合いが良い。',
  },
  {
    id: 'spider',
    name: '四脚',
    en: 'Crawler L4',
    spd: 8.5,
    cap: 85,
    hp: 120,
    cost: 200,
    r: 1.8,
    hip: 1.7,
    desc: '蜘蛛型の多脚。軽快だが積載は控えめ。',
  },
  {
    id: 'tread',
    name: '無限軌道',
    en: 'Tracker T1',
    spd: 5,
    cap: 150,
    hp: 500,
    cost: 350,
    r: 1.8,
    hip: 1.3,
    desc: 'トラクターの足回り。遅いが何でも載る。',
  },
  {
    id: 'wheel',
    name: '四輪',
    en: 'Jalopy W4',
    spd: 11,
    cap: 70,
    hp: 60,
    cost: 250,
    r: 1.6,
    hip: 1.2,
    desc: '廃車の車台。最速だが重い物は積めない。',
  },
  {
    id: 'hex',
    name: '六脚',
    en: 'Hexapod L6',
    spd: 8,
    cap: 130,
    hp: 320,
    cost: 800,
    r: 1.9,
    hip: 1.8,
    desc: '六本脚の重装多脚。速さと積載量を両立した上物。',
  },
];

export const ARMS = [
  {
    id: 'gat',
    name: '回転機銃',
    en: 'Rattler G6',
    wt: 25,
    dps: 200,
    cost: 0,
    range: 28,
    desc: '六連装の回転銃身。弾幕で削る。',
  },
  {
    id: 'mortar',
    name: '臼砲',
    en: 'Thumper M2',
    wt: 35,
    dps: 150,
    cost: 250,
    range: 34,
    desc: '放物線を描く榴弾。爆風で周囲も巻き込む。',
  },
  {
    id: 'beam',
    name: '溶接光線',
    en: 'Welder B4',
    wt: 30,
    dps: 170,
    cost: 400,
    range: 24,
    desc: '溶接機を改造した光線。照射し続けて焼き切る。',
  },
  {
    id: 'flame',
    name: '火炎放射',
    en: 'Kettle F3',
    wt: 20,
    dps: 280,
    cost: 300,
    range: 10,
    desc: 'やかん型の燃料タンク。至近距離で最強。',
  },
  {
    id: 'nail',
    name: '釘打ち散弾',
    en: 'Nailer S8',
    wt: 28,
    dps: 290,
    cost: 700,
    range: 16,
    desc: '業務用の釘打ち機を束ねた散弾。中距離まで釘の雨を浴びせる。',
  },
];

export const LEFTS = [
  { id: 'none', name: 'なし', en: 'Empty', wt: 0, dps: 0, cost: 0, desc: '左腕は空けておく。軽さが取り柄。' },
  {
    id: 'shield',
    name: '鉄板シールド',
    en: 'Plate S1',
    wt: 18,
    dps: 0,
    cost: 200,
    desc: 'マンホールの蓋を重ねた盾。正面からの被弾を45%減らす。',
  },
  {
    id: 'sub',
    name: '副機銃',
    en: 'Twin P2',
    wt: 15,
    dps: 90,
    cost: 250,
    desc: '小型の二連機銃。主武装と同時に撃つ。',
  },
  {
    id: 'saw',
    name: '回転ノコ',
    en: 'Buzzsaw K3',
    wt: 22,
    dps: 220,
    cost: 350,
    desc: '製材所の丸ノコ。正面の近くにいる敵を自動で切りつける。',
  },
];

export const SHOULDERS = [
  { id: 'none', name: 'なし', en: 'Empty', wt: 0, hp: 0, cost: 0, desc: '肩には何も載せない。' },
  {
    id: 'armor',
    name: 'ドラム缶装甲',
    en: 'Barrel A1',
    wt: 25,
    hp: 500,
    cost: 250,
    desc: '中身を詰めたドラム缶を背負う。装甲 +500。',
  },
  {
    id: 'repair',
    name: '修理ボイラー',
    en: 'Mender R2',
    wt: 15,
    hp: 0,
    cost: 450,
    desc: '2.5秒被弾しないと、蒸気で装甲を毎秒30ずつ直す。',
  },
  {
    id: 'rocket',
    name: 'ロケット箱',
    en: 'Pepperbox R4',
    wt: 20,
    hp: 0,
    cost: 500,
    desc: '右クリックか E で4連ロケットを発射。敵を追尾する。再装填8秒。',
  },
];

/** 装備枠のキーとパーツ一覧の対応。選択状態 sel は { core: 0, legs: 1, ... } の形 */
export const SLOTS = [
  ['core', CORES],
  ['legs', LEGS],
  ['arm', ARMS],
  ['left', LEFTS],
  ['sh', SHOULDERS],
];

/** 選んだパーツの組み合わせから、機体全体の性能を計算する */
export function spec(c) {
  const co = CORES[c.core],
    lg = LEGS[c.legs],
    ar = ARMS[c.arm],
    la = LEFTS[c.left || 0],
    sh = SHOULDERS[c.sh || 0];
  const load = co.wt + ar.wt + la.wt + sh.wt,
    cap = lg.cap,
    over = load > cap;
  return {
    hp: co.hp + lg.hp + sh.hp,
    load,
    cap,
    over,
    // 過積載なら速度が落ちる（最低 45%）
    spd: lg.spd * (over ? Math.max(0.45, cap / load) : 1),
    dps: ar.dps + la.dps,
    range: ar.range,
    name:
      `${co.en} / ${lg.en} / ${ar.en}` +
      [la, sh]
        .filter((p) => p.id !== 'none')
        .map((p) => ' + ' + p.en)
        .join(''),
  };
}
