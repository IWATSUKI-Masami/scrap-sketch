// 効果音。音声ファイルは使わず、ホワイトノイズをフィルターで加工して鳴らす。
// ブラウザの制限で、最初のクリックやタップのあとでないと音を出せない（initAudio を呼ぶ）。

let ctx = null,
  noise = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) {
    ctx = null;
  }
}

/** 効果音の設定：[長さ(秒), フィルター周波数, フィルターの種類, 音量] */
const SOUNDS = {
  shot: [0.05, 2400, 'highpass', 0.08],
  thump: [0.25, 500, 'lowpass', 0.3],
  boom: [0.8, 350, 'lowpass', 0.5],
  zap: [0.1, 3000, 'bandpass', 0.05],
  flame: [0.15, 900, 'bandpass', 0.06],
  pick: [0.06, 1800, 'bandpass', 0.12],
};

export function sfx(name) {
  if (!ctx) return;
  try {
    const [len, freq, type, vol] = SOUNDS[name];
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = noise;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + len);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(0, Math.random() * 0.5, len);
  } catch (e) {}
}
