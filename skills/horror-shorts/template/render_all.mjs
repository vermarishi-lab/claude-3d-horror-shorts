// Renders one job in parallel pieces and joins them into build/<job>/silent.mp4
//   node render_all.mjs p1v [--parts 3] [--fps 30]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const D = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), opt = (n, v) => { const i = A.indexOf('--' + n); return i < 0 ? v : +A.splice(i, 2)[1]; }, parts = opt('parts', 3), fps = opt('fps', 30), job = A[0], B = path.join(D, 'build', String(job)), T0 = Date.now();
if (!/^p\d+[vh]$/.test(job || '') || !(parts > 0) || !(fps > 0)) { console.log('How to call it: node render_all.mjs p1v [--parts 3] [--fps 30]'); process.exit(1); }
if (!fs.existsSync(path.join(B, 'timing.json'))) { console.log(`no plan for ${job} yet: python tools/plan.py ${job}`); process.exit(1); }
const total = Math.floor(JSON.parse(fs.readFileSync(path.join(B, 'timing.json'), 'utf8')).duration * fps + 1e-6), step = Math.ceil(total / parts), list = [...Array(parts).keys()].filter(i => i * step < total);
const codes = await Promise.all(list.map(i => new Promise(ok => {
  const p = spawn(process.execPath, ['render.mjs', job, 'video', path.join('build', job, `part${i}.mp4`), String(fps), String(i * step / fps), String(Math.min(total, (i + 1) * step) / fps)], { cwd: D, stdio: ['ignore', 'pipe', 'inherit'] });
  p.stdout.on('data', d => { for (const l of String(d).split('\n')) if (/frame|error|page|browser/i.test(l)) console.log(`[${i + 1}/${list.length}] ${l.trim()}`); }); p.on('close', ok);
})));
if (codes.some(c => c)) { console.log('a piece failed, see above'); process.exit(1); }
fs.writeFileSync(path.join(B, 'parts.txt'), list.map(i => `file 'part${i}.mp4'`).join('\n'));
const run = (c, ...a) => { const r = spawnSync(c, a, { cwd: D, encoding: 'utf8' }); if (r.error || r.status) { console.log(r.error?.message || r.stderr); process.exit(1); } return r.stdout; };
run('ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(B, 'parts.txt'), '-c', 'copy', path.join(B, 'silent.mp4'));
const n = parseInt(run('ffprobe', '-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', path.join(B, 'silent.mp4')).replace(/\D/g, ''), 10);
if (n !== total) { console.log(`silent.mp4 has ${n} frames, expected ${total}`); process.exit(1); }
console.log(`build/${job}/silent.mp4  ${n} frames, complete, ${Math.round((Date.now() - T0) / 1000)} s`);
