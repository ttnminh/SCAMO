import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

const endpoint = new URL(process.env.SCAMO_ASSESS_URL || 'https://scamo.ttpemc.workers.dev/assess');
if (endpoint && (endpoint.protocol !== 'https:' || endpoint.pathname !== '/assess' || endpoint.username
    || endpoint.password || endpoint.search || endpoint.hash)) throw new Error('Expected an HTTPS /assess URL');

const manifest = JSON.parse(await readFile('extension/manifest.json', 'utf8'));
if (endpoint) manifest.host_permissions = [endpoint.origin + '/*'];
const out = 'dist/scamo-extension-' + manifest.version;
await mkdir(out, { recursive: true });
await build({
  entryPoints: ['extension/zalo.mjs', 'extension/sample.mjs'],
  outdir: out, bundle: true, format: 'iife', target: 'chrome120', loader: { '.css': 'text' }
});
await build({
  entryPoints: ['extension/worker.mjs'], outfile: out + '/worker.mjs', bundle: true, format: 'esm',
  define: { __SCAMO_ENDPOINT__: JSON.stringify(endpoint?.href ?? '') }, target: 'chrome120'
});
await build({ entryPoints: ['extension/vision.mjs'], outfile: out + '/vision.js', bundle: true, format: 'iife', target: 'chrome120' });
await mkdir(out + '/ocr', { recursive: true });
await cp('node_modules/tesseract.js/dist/worker.min.js', out + '/ocr/worker.min.js');
for (const name of ['tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm']) await cp('node_modules/tesseract.js-core/' + name, out + '/ocr/' + name);
for (const lang of ['vie', 'eng']) await cp('node_modules/@tesseract.js-data/' + lang + '/4.0.0/' + lang + '.traineddata.gz', out + '/ocr/' + lang + '.traineddata.gz');
await cp('extension/vision.html', out + '/vision.html');
for (const file of ['popup.html', 'popup.mjs', 'sample.html']) await cp('extension/' + file, out + '/' + file);
await cp('app/style.css', out + '/style.css');
await writeFile(out + '/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
const packagedFiles = ['manifest.json', 'popup.html', 'popup.mjs', 'popup.css', 'sample.html', 'sample.js', 'style.css', 'worker.mjs', 'zalo.js', 'vision.html', 'vision.js', 'ocr', 'brand', 'icons'];
await cp('extension/icons', out + '/icons', { recursive: true });
await writeFile(out + '/popup.css', await readFile('public/brand/scrollbar.css', 'utf8') + '\n' + await readFile('extension/popup.css', 'utf8'));
await cp('public/brand', out + '/brand', { recursive: true });
execFileSync('zip', ['-q', '-r', '-FS', '../scamo-extension-' + manifest.version + '.zip', ...packagedFiles], { cwd: out });
await mkdir('public/downloads', { recursive: true });
await cp(out + '.zip', 'public/downloads/scamo-extension.zip');
console.log(out + '.zip');
