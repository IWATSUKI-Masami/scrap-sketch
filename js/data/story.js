// 世界観のデータ：勢力・波の構成・プロローグ・エンディング。
// pref は勢力が好んで使うパーツの番号（data/parts.js の配列の添字）。
// emb は勢力の紋章（60×60 の SVG の中身）。

export const FACTIONS = {
  wadachi: {
    name: '轍団',
    en: 'Rut Riders',
    color: 0xc9a227,
    css: '#b8901a',
    pilots: ['轍団の斥候', 'ハンドル握りのロイ', 'パンク屋ミナ', '排気管のトト'],
    desc: '廃車の足回りで荒れ地を走り回る略奪団。速さがすべてで、装甲は二の次。通ったあとにはタイヤの跡しか残らない。',
    pref: { core: [0, 1], legs: [3, 1], arm: [0, 4], left: [0, 2], sh: [0] },
    emb: '<circle cx="30" cy="30" r="20" fill="url(#ht)"/><circle cx="30" cy="30" r="13" fill="var(--card)"/><circle cx="30" cy="30" r="4"/><path d="M30 17v26M17 30h26M21 21l18 18M39 21L21 39"/><path d="M4 54h14M22 54h14M40 54h14" stroke-dasharray="3 3"/>',
  },
  baien: {
    name: '煤煙組',
    en: 'Soot Syndicate',
    color: 0x2f2a26,
    css: '#3a332d',
    pilots: ['煤かぶりのジョー', '火夫のガン', '石炭袋のオルガ', '焚き口の双子'],
    desc: 'ボイラーと火を崇める古い火夫たちの組。黒煙を吐きながら前へ出て、焼いて押し潰す。灯台炉の煙はすべて自分たちのものだと信じている。',
    pref: { core: [2, 1], legs: [0, 2], arm: [3, 1], left: [1, 3], sh: [1, 0] },
    emb: '<rect x="20" y="26" width="20" height="28" fill="url(#ht)"/><path d="M16 54h28M24 26v-6h12v6"/><path d="M30 18c-8-4 2-8-4-14M36 16c6-4-2-8 4-12"/>',
  },
  hakkou: {
    name: '白光会',
    en: 'White Spark Guild',
    color: 0xf0ece0,
    css: '#4f7f78',
    pilots: ['白光会の監督官', '溶接工ハンス', '火花のセツ', '面当てのリー'],
    desc: '溶接工たちの職能組合。規律正しく隊列を組み、光線で装甲の継ぎ目を正確に断つ。壊れたものを直すのも、壊すのも得意。',
    pref: { core: [1, 0], legs: [4, 1, 0], arm: [2, 4], left: [1, 2], sh: [2, 3] },
    emb: '<circle cx="30" cy="30" r="9" fill="url(#ht)"/><path d="M30 6v12M30 42v12M6 30h12M42 30h12M13 13l8 8M39 39l8 8M47 13l-8 8M21 39l-8 8"/>',
  },
  crown: {
    name: '王冠鉄工所',
    en: 'Crown Ironworks',
    color: 0xb08e48,
    css: '#9a7630',
    pilots: ['王冠の親衛兵', '鋳型番のドルフ', '金床のマグダ'],
    desc: '灯台炉を握る鉄屑王バルガの私設工場。街で最上の部品を独占し、親衛兵の機体にだけ回している。',
    pref: { core: [3, 2], legs: [2, 4], arm: [1, 2, 0], left: [1], sh: [3, 1] },
    emb: '<circle cx="30" cy="34" r="16" fill="url(#ht)" stroke-dasharray="5 2.5"/><circle cx="30" cy="34" r="7" fill="var(--card)"/><path d="M14 16l6 8 10-12 10 12 6-8v10H14z" fill="var(--card)"/>',
  },
};

/** 勢力録に並べる順番 */
export const FAC_ORDER = ['wadachi', 'baien', 'hakkou', 'crown'];

/**
 * 章の構成。街の地図から順に挑む。前の章を制覇すると次の章が開く。
 *   arena : 闘技場の種類（world/arena.js の ARENAS）
 *   waves : 波の並び。fac:'mix' は轍団・煤煙組・白光会の連合、boss:true は鉄屑王バルガが出る
 *   clear : 制覇したときの文（最終章はエンディング EPILOGUE を使う）
 *   map   : 地図上の位置（ui/mapUI.js の SVG 座標）
 */
export const CHAPTERS = [
  {
    id: 'junk',
    arena: 'junk',
    fac: 'wadachi',
    name: '廃車置き場',
    title: '轍団の縄張り',
    map: [48, 126],
    desc: '街の西、錆びた車が山と積まれた荒れ地。轍団はここを根城に、全速で走り抜けながら通りがかりの機体を削っていく。',
    waves: [
      { fac: 'wadachi', n: 2, sp: '轍団の斥候', line: '工房の新入りか。タイヤの跡しか残してやらねえよ！' },
      { fac: 'wadachi', n: 3, sp: 'ハンドル握りのロイ', line: 'うちの斥候をやったのはお前か。全速で轢いてやる！' },
    ],
    clear: '轍団は散り散りに逃げていった。廃車の山の向こうに、煤けた煙突の街が見える。',
  },
  {
    id: 'boiler',
    arena: 'boiler',
    fac: 'baien',
    name: 'ボイラー街',
    title: '煤煙組の火床',
    map: [128, 72],
    desc: '無数の煙突が黒煙を吐く工場街。煤煙組の火夫たちは決して退かず、重い機体で正面から押し潰しにくる。',
    waves: [
      { fac: 'baien', n: 2, sp: '火夫のガン', line: '炉の前に立つなら、焼かれる覚悟をしてきな。' },
      { fac: 'baien', n: 3, sp: '煤かぶりのジョー', line: '灯台炉の煙は全部うちのもんだ。焼け焦げな、見習い。' },
    ],
    clear: '煤煙組の火床が静まった。灰の舞う通りの先で、青白い溶接の光が瞬いている。',
  },
  {
    id: 'works',
    arena: 'works',
    fac: 'hakkou',
    name: '溶接工場',
    title: '白光会の作業場',
    map: [212, 122],
    desc: '鉄骨が林立する組立工場。白光会の溶接工は横一列の隊列を崩さず、壊れた仲間をその場で溶接して直してしまう。',
    waves: [
      { fac: 'hakkou', n: 3, sp: '面当てのリー', line: '作業中だ。邪魔をするなら、君も部品に戻してあげよう。' },
      { fac: 'hakkou', n: 3, sp: '白光会の監督官', line: '溶接は精密作業だ。君の継ぎ目を、ひとつずつ外してあげよう。' },
    ],
    clear: '白光会は道具を置き、道を空けた。その先に、灯台炉を抱く王冠鉄工所がそびえている。',
  },
  {
    id: 'crown',
    arena: 'crown',
    fac: 'crown',
    name: '王冠鉄工所',
    title: '鉄屑王の闘技場',
    map: [278, 58],
    desc: '灯台炉のふもとに築かれた円形闘技場。鉄屑王バルガの親衛兵は、身を挺して王を守る。',
    waves: [
      {
        fac: 'mix',
        n: 4,
        sp: 'ハンドル握りのロイ',
        line: '見習いひとりに三つの看板が並ぶとはな。それだけ灯りが欲しいってことさ。',
      },
      {
        fac: 'crown',
        n: 4,
        boss: true,
        sp: '鉄屑王バルガ',
        line: '灯台炉はわしの王冠だ。錆びた冠でも、譲る気はないぞ。',
      },
    ],
    clear: null,
  },
];

/** 勢力 k が出てくる章の番号（1 始まり） */
export const chaptersOf = (k) =>
  CHAPTERS.map((c, i) => (c.waves.some((w) => w.fac === k || (w.fac === 'mix' && k !== 'crown')) ? i + 1 : 0)).filter(
    Boolean,
  );

/** プロローグ（[見出し, 本文] の配列） */
export const PROLOGUE = [
  ['大停止', '大停止から四十年。街じゅうの工場は止まり、動くものといえば、鉄屑から組み直した機械だけになった。'],
  [
    '灯台炉',
    '街に残る最後の発電炉〈灯台炉〉。その電気の取り分は、錆の円形闘技場での勝ち負けで決まる。それがこの街の、ただひとつの決まりだ。',
  ],
  [
    '四つの看板',
    '荒れ地の略奪団〈轍団〉、火を崇める〈煤煙組〉、溶接工の組合〈白光会〉。そして灯台炉を握る鉄屑王バルガの〈王冠鉄工所〉。',
  ],
  ['鉄屑工房', '君は鉄屑工房の見習い組立屋。親方は言った。「部品は拾え。機体は組め。勝って、灯りを持ち帰れ」'],
];

export const EPILOGUE = [
  '灯りの夜',
  'バルガの機体が崩れ落ち、闘技場に静けさが戻った。その夜、灯台炉の電気は鉄屑工房にも流れ、街外れの窓にひとつ、灯りがともった。',
];
