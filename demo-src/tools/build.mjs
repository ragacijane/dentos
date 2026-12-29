// Spaja src/ i biblioteke u jedan samostalan dist/index.html
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'src');
const files = readdirSync(src, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.tsx?$/.test(f.name)).map((f) => relative(src, join(f.parentPath, f.name)));
const order = [/^main/, /^App/, /^views/, /^components\/odontogram/, /^components\/(patient|exam|appointments)/, /^components/, /^store/, /^lib/, /^theme/, /^types/, /^data/];
const rank = (f) => order.findIndex((r) => r.test(f));
files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

const used = { '@mui/material': new Set(), '@mui/icons-material': new Set() };
for (const f of files) for (const m of readFileSync(join(src, f), 'utf8').matchAll(/import \{([^}]+)\} from '(@mui\/(?:icons-)?material)'/g)) m[1].split(',').forEach((n) => n.trim() && used[m[2]].add(n.trim()));

const entry = `
import * as React from 'react'; import * as jsx from 'react/jsx-runtime'; import * as dom from 'react-dom'; import * as client from 'react-dom/client';
import { createTheme } from '@mui/material/styles'; import { ${[...used['@mui/material']].join(',')} } from '@mui/material';
${[...used['@mui/icons-material']].map((n) => `import ${n} from '@mui/icons-material/${n}';`).join('\n')}
import { transform } from 'sucrase';
window.DENTOS_VENDOR = { transform, modules: { react: React, 'react/jsx-runtime': jsx, 'react-dom': dom, 'react-dom/client': client, '@mui/material/styles': { createTheme }, '@mui/material': { ${[...used['@mui/material']].join(',')} }, '@mui/icons-material': { ${[...used['@mui/icons-material']].join(',')} } } };`;
const vendor = (await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none' })).outputFiles[0].text;

const font = (n) => readFileSync(join(root, `node_modules/@fontsource-variable/figtree/files/figtree-${n}-wght-normal.woff2`)).toString('base64');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const blocks = files.map((f) => {
  const code = readFileSync(join(src, f), 'utf8');
  if (/<\/script|<!--/i.test(code)) throw new Error(`${f} sadrži HTML oznaku koja prekida blok`);
  return `<!-- ==================== src/${f} ==================== -->\n<script type="text/tsx" data-file="${f}">\n${code}</script>\n`;
}).join('\n');

writeFileSync(join(root, 'dist/index.html'), `<!DOCTYPE html>
<html lang="sr-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>DentOS demo</title>
<meta name="description" content="Demo aplikacije za stomatološku ordinaciju: karton, odontogram, termini i finansije.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0C2F35">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230C2F35'/%3E%3Cpath transform='translate(4 4) scale(.75)' d='M9 3.5C4.5 3.5 3 8 4 12.5c.8 3.5 2 5 2.5 9 .5 4 1.2 7 3.3 7 2.7 0 2.2-8.5 6.2-8.5s3.5 8.5 6.2 8.5c2.1 0 2.8-3 3.3-7 .5-4 1.7-5.5 2.5-9C29 8 27.5 3.5 23 3.5c-3 0-4.5 1.7-7 1.7S12 3.5 9 3.5Z' fill='%237FD9C8'/%3E%3C/svg%3E">
<!--
  DentOS, demo aplikacija. Ceo projekat je u ovom fajlu i radi bez servera i bez interneta.

  Kako je fajl složen:
    1. Izvorni kod: React komponente u TypeScript-u sa MUI bibliotekom.
       Svaki blok <script type="text/tsx" data-file="..."> je jedan fajl iz src/ foldera.
    2. Biblioteke (React, MUI, Sucrase), minifikovane, pri dnu fajla.
    3. Kratak učitavač na samom dnu, koji blokove prevodi i pokreće u pregledaču.

  Prelazak na Next.js:
    - blokovi se prekopiraju u src/ pod istim imenima (alias "@/" je isti kao u Next.js)
    - komponente koje koriste hook-ove dobijaju "use client" na vrhu
    - lib/router.tsx zamenjuju next/navigation i next/link
    - store/DemoStore.tsx zamenjuju pozivi ka API-ju, svaka akcija je jedna ruta
    - components/layout/DemoBar.tsx i data/seed.ts se uklanjaju
-->
<style>
@font-face{font-family:"Figtree Variable";font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${font('latin-ext')}) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}
@font-face{font-family:"Figtree Variable";font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${font('latin')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+2122}
html{-webkit-text-size-adjust:100%}body{margin:0;background:#F1F5F5}
#splash{min-height:100vh;display:grid;place-items:center;font:600 18px "Figtree Variable",system-ui,sans-serif;color:#0C2F35;padding:16px;text-align:center}
</style>
</head>
<body>
<div id="root"><div id="splash">DentOS se učitava</div></div>
<noscript>Za rad aplikacije uključite JavaScript.</noscript>

${blocks}
<!-- ==================== Biblioteke (ne menjati) ==================== -->
<script>${safe(vendor)}</script>

<!-- ==================== Učitavač ==================== -->
<script>
(function () {
  var vendor = window.DENTOS_VENDOR, sources = {}, cache = {};
  document.querySelectorAll('script[type="text/tsx"]').forEach(function (block) {
    sources['@/' + block.dataset.file.replace(/\\.tsx?$/, '')] = block;
  });
  function load(name) {
    if (vendor.modules[name]) return vendor.modules[name];
    if (cache[name]) return cache[name].exports;
    var block = sources[name];
    if (!block) throw new Error('Nema modula: ' + name);
    var module = (cache[name] = { exports: {} });
    var code = vendor.transform(block.textContent, { transforms: ['typescript', 'jsx', 'imports'], jsxRuntime: 'automatic', production: true, filePath: block.dataset.file }).code;
    new Function('require', 'module', 'exports', code + '\\n//# sourceURL=dentos/src/' + block.dataset.file)(load, module, module.exports);
    return module.exports;
  }
  try {
    load('@/main');
  } catch (error) {
    console.error(error);
    document.getElementById('root').innerHTML = '<div id="splash">Aplikacija nije mogla da se pokrene. Osvežite stranu ili koristite noviji pregledač.</div>';
  }
})();
</script>
</body>
</html>
`);
console.log(files.length, 'fajlova');
