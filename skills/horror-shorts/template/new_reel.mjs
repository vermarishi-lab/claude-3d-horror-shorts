// Starts a new story (one reel, or a series) from this template.
//   node new_reel.mjs <folder> [--lang en|hi]
// The folder gets the engine, the characters and a small finished example, "The Salt Line". Replace series.json, src/p1.js, sound/p1.txt, src/covers.js and posts.json with your own story.
// three.js, Playwright and the fonts are installed once into ~/.horror-shorts (about 50 MB) and shared by all projects. HORROR_SHORTS_KIT names another place.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), li = A.indexOf('--lang'), lang = li < 0 ? 'en' : A.splice(li, 2)[1], KIT = process.env.HORROR_SHORTS_KIT || path.join(os.homedir(), '.horror-shorts');
const stop = m => { console.log(m); process.exit(1); };
if (A.length !== 1 || !fs.existsSync(path.join(HERE, 'examples', String(lang)))) stop('How to call it:  node new_reel.mjs <folder> [--lang ' + fs.readdirSync(path.join(HERE, 'examples')).join('|') + ']');
const DEST = path.resolve(A[0]); if (fs.existsSync(DEST) && fs.readdirSync(DEST).length) stop(DEST + ' is not empty');

// the shared packages
const need = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8')).dependencies, missing = Object.keys(need).filter(n => !fs.existsSync(path.join(KIT, 'node_modules', n)));
if (missing.length) {
  fs.mkdirSync(KIT, { recursive: true }); fs.copyFileSync(path.join(HERE, 'package.json'), path.join(KIT, 'package.json')); console.log(`installing ${missing.join(', ')} into ${KIT} ...`);
  const r = spawnSync('npm install --no-audit --no-fund', { cwd: KIT, stdio: 'inherit', shell: true }); if (r.status !== 0) stop('npm install did not work, see above');
}

const skip = new Set(['examples', 'node_modules', 'new_reel.mjs', 'build', 'out']);
fs.mkdirSync(DEST, { recursive: true });
for (const f of fs.readdirSync(HERE)) if (!skip.has(f)) fs.cpSync(path.join(HERE, f), path.join(DEST, f), { recursive: true });
fs.cpSync(path.join(HERE, 'examples', lang), DEST, { recursive: true });
for (const d of ['audio/takes', 'audio/lines', 'build']) fs.mkdirSync(path.join(DEST, d), { recursive: true });
fs.symlinkSync(path.join(KIT, 'node_modules'), path.join(DEST, 'node_modules'), 'junction');
console.log(`${DEST}\nready. Next, in that folder:   node make.mjs p1v   draws and mixes the example, with a hum where the voice will be`);
