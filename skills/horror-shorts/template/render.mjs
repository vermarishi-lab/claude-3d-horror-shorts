// node render.mjs <job> stills 0.5,3,7.2 <folder>     -> <folder>\t_0.50.jpg ...
// node render.mjs <job> shots <folder> [k,k] [name,name]   -> one still per shot (k = where inside the shot, default 0.5), a contact sheet is made by tools/sheet.py
// node render.mjs <job> video out.mp4 [fps] [from] [to]
// node render.mjs <job> poster out.png                -> thumbnail, 2160x3840 or 3840x2160
// job = p1v (vertical) | p1h (landscape); REEL_GALLERY=1 with REEL_ONLY=boy,witch = test sheet of the characters
// Grown out of the renderer in claude-animation-skills, Copyright (c) 2026 Artem Novitckii, MIT License (see THIRD_PARTY_NOTICES.md)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [job = '', mode, a, b, c, d] = process.argv.slice(2), WIDE = job.endsWith('h'), ROOT = path.dirname(fileURLToPath(import.meta.url)), W = WIDE ? 1920 : 1080, H = WIDE ? 1080 : 1920;
if (!/^p\d+[vh]$/.test(job) || !['stills', 'shots', 'video', 'poster'].includes(mode) || !a || (mode === 'stills' && (!b || a.split(',').some(t => !Number.isFinite(+t))))) { console.log('cannot read that. How to call it:\n' + fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 5).join('\n')); process.exit(1); }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => { // loopback only, and only files inside this folder
  if (req.url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  let p; try { p = path.resolve(ROOT, '.' + path.posix.normalize('/' + decodeURIComponent(req.url.split('?')[0]))); } catch { res.writeHead(400); res.end(); return; }
  if (p.includes('\0') || !p.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0, '127.0.0.1');
if (!server.listening) await new Promise((ok, no) => { server.once('listening', ok); server.once('error', no); });
const args = ['--enable-gpu', '--ignore-gpu-blocklist'], launch = ch => chromium.launch({ ...(ch ? { channel: ch } : {}), args });
const browser = await launch(process.env.REEL_BROWSER || 'chrome').catch(() => launch('msedge')).catch(() => launch()).catch(() => { console.log('no browser found: install Google Chrome, or run  npx playwright install chromium'); process.exit(1); });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: mode === 'poster' ? 2 : 1 }); let bad = 0; const seen = new Set();
page.on('console', m => { const s = m.text(); if (['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(s) && !seen.has(s)) { seen.add(s); console.log('[page]', s.slice(0, 900)); } });
let up = false; page.on('pageerror', e => { bad++; if (!up) setTimeout(() => { console.log('stopped: the page has an error'); process.exit(1); }, 1500); if (!seen.has(e.message)) { seen.add(e.message); console.log('[pageerror]', e.message, e.stack?.split('\n').slice(1, 3).join(' ') || ''); } });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?render=1&job=${job}${mode === 'poster' ? '&poster=1' : ''}${process.env.REEL_GALLERY ? '&gallery=1&only=' + (process.env.REEL_ONLY || '') : ''}`);
await page.waitForFunction(() => window.renderAt && window.ready, null, { timeout: 90000 }).catch(() => { console.log('page never became ready'); process.exit(1); });
await page.evaluate(() => window.ready); up = true;
if (!process.env.REEL_GALLERY && mode !== 'poster') { fs.mkdirSync(path.join(ROOT, 'build', job), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'build', job, 'shots.json'), JSON.stringify(await page.evaluate(() => window.SHOTS), null, 1)); } // tools/mix.py hangs the sounds on these
const shot = (type = 'jpeg') => page.screenshot({ clip: { x: 0, y: 0, width: W, height: H }, type, ...(type === 'jpeg' ? { quality: 95 } : {}) });
const still = async (t, dir, name) => { const T = Date.now(); await page.evaluate(t => { window.renderAt(t); }, t); fs.writeFileSync(path.join(dir, name), await shot()); console.log(name, Date.now() - T, 'ms'); };
if (mode === 'stills') { fs.mkdirSync(b, { recursive: true }); for (const t of a.split(',').map(Number)) await still(t, b, `t_${t.toFixed(2).padStart(6, '0')}.jpg`); }
else if (mode === 'shots') { fs.mkdirSync(a, { recursive: true }); const ks = (b && b !== '-' ? b : '0.5').split(',').map(Number), only = c ? c.split(',') : null; const all = await page.evaluate(() => window.SHOTS); for (const n of only || []) if (!all.some(s => s.name === n)) console.log('no shot called ' + n); for (const s of all) if (!only || only.includes(s.name)) for (const k of ks) { const t = s.start + (s.end - s.start) * k; await still(t, a, `t_${t.toFixed(2).padStart(6, '0')}_${s.name}.jpg`); } }
else if (mode === 'poster') { await page.evaluate(() => { window.renderAt(0); }); fs.writeFileSync(a, await shot('png')); console.log('wrote', a); }
else {
  const fps = +(b || 30), dur = await page.evaluate(() => window.DURATION), n0 = Math.round(+(c || 0) * fps), n1 = Math.floor(Math.min(+(d || dur), dur) * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '20M', '-bufsize', '40M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', a], { stdio: ['pipe', 'inherit', 'inherit'] }), T0 = Date.now();
  for (let n = n0; n < n1; n++) { await page.evaluate(t => { window.renderAt(t); }, n / fps); if (!ff.stdin.write(await shot())) await new Promise(r => ff.stdin.once('drain', r)); if (n % 150 === 0) console.log(`frame ${n}/${n1} ${((Date.now() - T0) / (n - n0 + 1)).toFixed(0)} ms/frame`); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('wrote', a);
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
