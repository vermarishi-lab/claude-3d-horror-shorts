// From the script to the finished video in one go: plan, stand-in sounds if some are missing, render, mix, join, check, cover, texts for the upload.
//   node make.mjs p1v [out.mp4] [--parts 3] [--fps 30]          p1v = short of part 1, p1h = landscape chapter of part 1
// Python is looked for as python3, python, py. Another one: PYTHON=/path/to/python
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const D = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), flags = []; for (const f of ['--parts', '--fps']) { const i = A.indexOf(f); if (i >= 0) flags.push(...A.splice(i, 2)); }
const job = A[0]; if (!/^p\d+[vh]$/.test(job || '')) { console.log('How to call it: node make.mjs p1v [out.mp4] [--parts 3] [--fps 30]'); process.exit(1); }
const out = A[1] || (job.endsWith('v') ? `out/shorts/part_${job.slice(1, -1)}.mp4` : `out/chapters/part_${job.slice(1, -1)}.mp4`);
const works = p => { const r = spawnSync(p, ['-c', 'import numpy, scipy, soundfile, PIL'], { cwd: D, encoding: 'utf8' }); return r.error ? null : r.status === 0; }, found = [process.env.PYTHON, 'python3', 'python', 'py'].filter(Boolean).map(p => [p, works(p)]), py = found.find(([, w]) => w)?.[0];
if (!py) { console.log(found.some(([, w]) => w === false) ? 'Python is there, but not its packages:  pip install -r requirements.txt' : 'Python 3.9 or newer is missing'); process.exit(1); }
if (spawnSync('ffmpeg', ['-version']).error || spawnSync('ffprobe', ['-version']).error) { console.log('ffmpeg is missing: https://ffmpeg.org/download.html  (Windows: winget install Gyan.FFmpeg, macOS: brew install ffmpeg)'); process.exit(1); }
const run = (name, c, ...a) => { console.log('\n== ' + name); return spawnSync(c, a, { cwd: D, stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }).status === 0; };
const step = (name, ...a) => { if (!run(name, ...a)) { console.log(`stopped at: ${name}`); process.exit(1); } };
fs.mkdirSync(path.join(D, 'build'), { recursive: true });
step('plan', py, 'tools/plan.py', '-q', job);
step('sounds', py, 'tools/make_sfx.py', 'free');
step('picture', process.execPath, 'render_all.mjs', job, ...flags);
step('sound', py, 'tools/mix.py', '-q', job);
step('film', py, 'tools/finish.py', job, out);
run('cover', py, 'tools/cover.py', job); run('texts for the upload', py, 'tools/posts.py'); // the film is finished, so these two may still be missing
console.log(`\n${path.join(D, out)}`);
