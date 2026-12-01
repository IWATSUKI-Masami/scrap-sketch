// 1 ファイル版をつくるビルドスクリプト：dist/scrap-sketch.html
// js/ 以下のモジュールと three.js を 1 本にまとめ、CSS と一緒に HTML へ埋め込む。
// できたファイルはサーバーなしで、ダブルクリックだけで遊べる。
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const result = await build({
  entryPoints: ['js/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
  legalComments: 'none',
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = await readFile('css/style.css', 'utf8');
let html = await readFile('index.html', 'utf8');

html = html
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}</style>`)
  .replace(/<script type="importmap">.*?<\/script>\n/s, '')
  .replace('<script type="module" src="js/main.js"></script>\n', '')
  .replace('</body>', () => `<script>\n${js}</script>\n</body>`);

await mkdir('dist', { recursive: true });
await writeFile('dist/scrap-sketch.html', html);
console.log(`dist/scrap-sketch.html (${(html.length / 1024).toFixed(0)} KB)`);
