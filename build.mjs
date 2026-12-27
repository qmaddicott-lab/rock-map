// node build.mjs : packs the app into one file, rock-map.html
import {readFileSync as r, writeFileSync as w} from 'node:fs';
let h = r('index.html', 'utf8').replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g, '');
const css = f => r(f, 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${r(p).toString('base64')})`);
h = h.replace(/<link rel="stylesheet" href="((?!https)[^"]+)">/g, (_, f) => `<style>${css(f)}</style>`)
     .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${r(f, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
w('rock-map.html', h); console.log('rock-map.html', h.length);
