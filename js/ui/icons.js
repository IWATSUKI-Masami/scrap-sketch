// 部品表の図面アイコン（60×60 の SVG）。
// fill="url(#ht)" は index.html に定義した斜線の模様で、図面の陰影を表す。

const H = 'fill="url(#ht)"';
const P = 'fill="var(--card)"';

// 回転ノコの歯（12 枚の三角形）
const SAW_TEETH = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2,
    b = a + 0.26;
  const pt = (r, t) => `${(30 + r * Math.cos(t)).toFixed(1)} ${(30 + r * Math.sin(t)).toFixed(1)}`;
  return `M${pt(17, a)}L${pt(22, a + 0.13)}L${pt(17, b)}`;
}).join('');

export const ICON = {
  can: `<rect x="18" y="9" width="24" height="42" rx="4" ${H}/><path d="M18 17h24M18 43h24"/><rect x="23" y="23" width="14" height="7" ${P}/><path d="M37 9V3"/>`,
  box: `<rect x="11" y="13" width="38" height="34" ${H}/><circle cx="30" cy="30" r="8" ${P}/><path d="M30 30l4-4M15 17h3M42 17h3M15 43h3M42 43h3M20 9h20"/>`,
  boiler: `<path d="M14 17h30M14 43h30"/><ellipse cx="14" cy="30" rx="5" ry="13" ${P}/><ellipse cx="44" cy="30" rx="5" ry="13" ${H}/><path d="M24 17V6h7v11"/><circle cx="14" cy="30" r="3"/>`,
  loco: `<rect x="6" y="14" width="16" height="26" ${H}/><rect x="9" y="18" width="10" height="7" ${P}/><path d="M22 21h22v15H22M44 21a4 7.5 0 0 1 0 15M35 21V10h6v11M22 40h27l6 7H18z"/><circle cx="29" cy="47" r="3"/><circle cx="41" cy="47" r="3"/>`,
  biped: `<rect x="19" y="7" width="22" height="11" ${H}/><path d="M24 18l-4 14 4 12M36 18l4 14-4 12M17 48h11M32 48h11"/><circle cx="20" cy="32" r="2.2"/><circle cx="40" cy="32" r="2.2"/>`,
  spider: `<rect x="21" y="23" width="18" height="11" ${H}/><path d="M21 25l-8-9-6 28M21 32l-7-1-4 18M39 25l8-9 6 28M39 32l7-1 4 18"/>`,
  tread: `<rect x="19" y="11" width="22" height="13" ${H}/><rect x="7" y="28" width="46" height="18" rx="9"/><circle cx="16" cy="37" r="5"/><circle cx="30" cy="37" r="5"/><circle cx="44" cy="37" r="5"/>`,
  wheel: `<path d="M7 33h46l-5-11H13z" ${H}/><circle cx="18" cy="41" r="8" ${P}/><circle cx="18" cy="41" r="2"/><circle cx="42" cy="41" r="8" ${P}/><circle cx="42" cy="41" r="2"/>`,
  hex: `<rect x="21" y="21" width="18" height="13" ${H}/><path d="M21 23l-9-8-5 28M21 28h-8l-4 20M21 32l-4 4-1 14M39 23l9-8 5 28M39 28h8l4 20M39 32l4 4 1 14"/>`,
  gat: `<rect x="5" y="19" width="19" height="22" ${H}/><path d="M24 23h28M24 30h31M24 37h28M45 20v20"/>`,
  mortar: `<rect x="7" y="34" width="22" height="15" ${H}/><path d="M17 37l20-23 9 8-20 23z"/><path d="M35 12l12 10"/>`,
  beam: `<rect x="5" y="23" width="15" height="14" ${H}/><path d="M20 28h30M20 32h30"/><ellipse cx="27" cy="30" rx="2.2" ry="6"/><ellipse cx="33" cy="30" rx="2.2" ry="6"/><ellipse cx="39" cy="30" rx="2.2" ry="6"/><circle cx="52" cy="30" r="3.5" ${P}/>`,
  flame: `<ellipse cx="16" cy="30" rx="10" ry="15" ${H}/><path d="M16 15V9M26 27h14l8-3v12l-8-3H26"/><path d="M51 24c4 2 4 10 0 12"/>`,
  nail: `<rect x="5" y="19" width="22" height="22" ${H}/><rect x="27" y="23" width="16" height="14" ${P}/><path d="M45 26h9M45 30h9M45 34h9M13 41v10h8V41"/>`,
  none: `<circle cx="30" cy="30" r="15" stroke-dasharray="4 4"/><path d="M24 30h12"/>`,
  shield: `<path d="M13 9h34v28c0 9-9 13-17 15-8-2-17-6-17-15z" ${H}/><path d="M30 11v39"/><circle cx="20" cy="17" r="1.6"/><circle cx="40" cy="17" r="1.6"/><circle cx="20" cy="35" r="1.6"/><circle cx="40" cy="35" r="1.6"/>`,
  sub: `<rect x="7" y="21" width="19" height="18" ${H}/><path d="M26 25h25M26 35h25M44 23v14"/>`,
  saw: `<circle cx="30" cy="30" r="17" ${P}/><path d="${SAW_TEETH}"/><circle cx="30" cy="30" r="5" ${H}/><path d="M30 30L8 52"/>`,
  armor: `<rect x="9" y="11" width="18" height="38" rx="3" ${H}/><rect x="33" y="11" width="18" height="38" rx="3" ${H}/><path d="M9 21h18M9 39h18M33 21h18M33 39h18"/>`,
  repair: `<rect x="20" y="17" width="19" height="32" rx="8" ${H}/><circle cx="29.5" cy="30" r="5.5" ${P}/><path d="M29.5 30l2.5-3M39 23h8v-9M13 14c2-4 6-4 8 0M9 7c2-3 5-3 7 0"/>`,
  rocket: `<rect x="9" y="15" width="42" height="30" ${H}/><path d="M7 13h46"/><circle cx="21" cy="24" r="4.5" ${P}/><circle cx="39" cy="24" r="4.5" ${P}/><circle cx="21" cy="37" r="4.5" ${P}/><circle cx="39" cy="37" r="4.5" ${P}/>`,
};

/** アイコンの中身を、線画の SVG 要素の文字列にする */
export const svgIcon = (inner, width) =>
  `<svg viewBox="0 0 60 60" fill="none" stroke="var(--ink)" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
