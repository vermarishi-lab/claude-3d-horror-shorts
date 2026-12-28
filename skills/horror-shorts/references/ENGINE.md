# The engine

Everything is a function of time: `renderAt(t)` draws the same picture every time, so any frame can be checked as a still and the video can be rendered in parallel pieces. The voice comes first, the picture hangs on its words.

Contents: 1 files, 2 `series.json`, 3 a part (`src/p1.js`), 4 people, 5 places, 6 light and camera, 7 sound list, 8 voices and effects, 9 covers, 10 texts for the upload, 11 series and films, 12 other languages, 13 traps.

All commands are started from the project folder. `python` may be called `python3` or `py` on the computer you are on.

## 1. Files

| File | What it is |
|---|---|
| `series.json` | the whole script: speakers, lines, coloured words, pauses, films |
| `src/p1.js`, `p2.js` … | the shots of one part, used by the short and by the film |
| `sound/p1.txt` | the sound list of one part |
| `src/covers.js`, `posts.json` | covers; titles, captions, descriptions, tags |
| `STORY.md` | the truth of the story, counts, plants, how the ghost is revealed, full script |
| `src/kit.js` | wardrobe (`COST`) and helpers for shots |
| `src/cast.js`, `src/human.js` | the people: faces, arms, walking, crawling |
| `src/sets.js` | places `house()` and `yard()`, and things to hold |
| `src/world.js` | a simple room and a simple village, props such as `diya()` (oil lamp), `lantern()`, `door()`, `pot()` |
| `src/overlay.js` | captions, part label, channel bar, title cards, end card, and the words of the language |
| `audio/takes/`, `audio/lines/`, `audio/times.json` | long recordings, one file per line, word times |
| `audio/sfx/` | sounds, and `recipes.json` with 65 prompts |
| `assets/brand/logo.jpg` | the picture of the channel, square. Replace it |
| `build/<job>/`, `out/` | everything the tools make; finished files are in `out/` |

| Tool | Use |
|---|---|
| `python tools/story.py` | makes `STORY.md`; later it writes the script from `series.json` into it, your own text above stays |
| `python tools/check_script.py [p1]` | hook, length, sentence length, last line, every spoken number, plants |
| `python tools/plan.py p1v p1h` | puts the lines in time: `timing.json`, `vo.wav` |
| `python tools/voice_free.py`, `voice_api.py`, `voice.py` | voices, section 8 |
| `python tools/make_sfx.py list / free / cost / api` | sounds, section 8 |
| `python tools/mix.py p1v` | voice and effects, about -14.5 LUFS, no peak above -1.5 dB |
| `python tools/finish.py p1v out.mp4` | sound under the picture, contact sheet, checks for black, frozen and silent places |
| `python tools/film.py 1`, `cover.py`, `posts.py`, `phone.py` | film, covers, texts, a small copy for a phone |
| `python tools/sheet.py`, `strip.py` | many stills on one sheet, a few side by side |
| `node tools/check_shots.mjs p1v p1h` | shots that depend on the shots before them, arms inside a robe, fingers through a bowl, surfaces turned inside out |
| `node render_all.mjs p1v --parts 3` | the silent picture, rendered in three pieces at once |
| `node make.mjs p1v` | all of it, from the plan to the texts |

A **job** is a part and a format: `p1v` = part 1 vertical 1080x1920, `p1h` = chapter 1 landscape 1920x1080, `p0v` = test pictures of the places.

```
node render.mjs p1v shots build/p1v/look                      one still per shot, from its middle
node render.mjs p1v shots build/p1v/look 0.1,0.9 hand,face    two moments of two shots
node render.mjs p1v stills 1.1,24.6 build/p1v/look            exact seconds
```

## 2. `series.json`

```json
{ "series": "The Salt Line", "lang": "en", "channel": "Your Channel", "yt": "@yourchannel", "insta": "@yourhandle", "total": 1,
  "films": [{ "parts": ["p1"], "title": "A horror story", "outro": "x1" }],
  "speakers": { "me": { "name": "Narrator", "color": "#FFF3DC", "voice": "am_onyx", "speed": 0.87, "pitch": 0.96 },
                "grandma": { "name": "Grandmother", "color": "#9BE3B4", "voice": "bf_emma", "voice_id": "…" } },
  "plants": [{ "what": "the salt", "plant": "p1.2", "payoff": "p1.9" }],
  "parts": { "p1": { "part": 1, "title": "The Salt Line", "lines": [ { "who": "me", "text": "…", "hot": ["salt"], "warm": ["door"], "gap": 0.4 } ] } } }
```

`total` is the number of parts. With `"total": 1` there is no part number on the label, the cover and the end card.

| Key of a line | Meaning |
|---|---|
| `who`, `text` | speaker and words |
| `hot`, `warm` | words shown red or yellow, spelled as in the text, without punctuation |
| `gap` | silence after the line in seconds. 0.3 to 0.5 is normal, 0.7 to 2 before and after a shock |
| `cta` | only in the short, left out of the film: the line that asks to follow. `card`: number of the word at which the end card comes in |
| `keep` | a `cta` line that stays in the film |
| `hcard` | in the film the title card follows this line, for so many seconds |
| `id`, `use` | `use` plays the recorded voice of another line again (`"p1.2"` or its `id`), so it costs nothing |
| `echo` | remembered words: thin and far away |
| `fx` | sound of the voice: `door` (from another room), `drowned`, `drowned_soft`, `demon`, `echo`. A speaker can carry it too, then all his lines have it |
| `say` | another spelling or acting for the voice: `"[whispers] Whatever you hear… never move the salt."` |

A line is called `p1.5` = line 5 of part 1, counted from 0. Two or three speakers are enough. The colour of a speaker is the colour of his captions.

The words of a ghost must stay clear, they are the most important ones. Only the first layer of an effect carries the words, everything added is cut above 400 to 900 Hz. New effects go into `FX` in `tools/plan.py`.

Without recorded voice `plan.py` puts a hum of the right length in place of every missing line and says so. All times move when the real voice comes; the shots follow by themselves, because they are tied to words.

## 3. A part: `src/p1.js`

```js
import { yard } from './sets.js';
import { chain, clock, models, people, at, sit, eye, arr, headAt, smooth, range, blinkAt, V } from './kit.js';
export const MODELS = models('boy', 'grandma');                    // which faces to load
export function makeShots({ timing, wide }) {
  const T = clock(timing), { s, e, w, we } = T;                    // s(3) start of line 3, e(3) its end, w(3,1) start of its 2nd word, w(3,-1) of the last one
  const sets = { yard: () => people(yard(), 'boy', 'grandma') };   // built once; the people are S.p.boy, S.p.grandma
  return { sets, duration: T.end, shots: chain([
    { name: 'doorstep', set: 'yard', to: w(0, 7), update({ k, lt, t, S }) {   // k 0..1 through the shot, lt seconds in it, t seconds in the part
      const b = at(S.p.boy, 0.6, 0.12, -1.3, 0); b.face({ wide: 0.6, blink: blinkAt(t), open: T.say('boy', t) * 0.55 }); const E = eye(b);
      return { ...S.mood('night', [0.6, 0, -1]), face: 2, faceAt: arr(E), facePos: [E.x + 0.8, E.y + 0.4, E.z + 1],
               cam: { pos: [E.x + 0.1, E.y, E.z + 0.9 - 0.1 * k], look: arr(E), fov: 30 } };
    } },
  ]) };
}
```

- Every shot has only an end, `to`. It begins where the one before ends. Ends are always moments of the voice, never typed seconds. That is why the same file works for every language and every voice.
- At the start of every frame all people are hidden and at rest and all lamps are out. A shot shows what it needs with `at()`, `sit()`, `sleep()`, `stroll()`.
- `wide: { pos, look, fov }` next to `cam` changes the landscape picture only. Without it the film takes the same camera, cut a little tighter.
- A short of 40 s needs about 15 to 20 shots, one of 90 s 35 to 50. Start from the closest shot in `src/p1.js` and change it.
- `T.say(who, t)` moves the lips of that speaker only, `T.mouth(t)` is the plain level of the voice.
- 1 unit = 1 m, y is up, +z is the front of a person (`ry` 0 looks toward +z).

## 4. People

`people(set, 'boy', 'boy2:boy', 't_boy:boy')` puts people into a set; `name:who` gives a second body with the same costume, a name with `t_` is a twin that only throws a shadow. `shadow(p, false)` removes the real shadow: together they make a shadow with a will of its own.

| Move | Call |
|---|---|
| stand, sit, walk | `at(p, x, y, z, ry)`, `sit(p, x, z, ry, y)`, `stroll(p, [x, z], [x, z], k)` |
| lie in bed under the quilt (in `house()`) | `sleep(S, p, { bed: 'bed', roll: -0.9 })`, roll below 0 = face to the room |
| face | `p.face({ look: [x, y], blink, open, smile, grin, scream, wide, squint, brow, angry, pucker })`, each 0 to 1; brow +1 worried, -1 angry |
| look at something | `headAt(p, point, k)`; `p.head.rotation` by hand |
| hand | `p.hand('R', point, { curl, hint, pole })`: wrist at the point, `hint` = where the palm looks, `pole` = where the elbow goes. `p.lap()`, `p.rest('L')` |
| point | `p.touch('R', point)`: the fingertip lands exactly there |
| hold something thin | `p.pinch('R', point, { hint, pole })`: thumb and first finger meet there (salt, match, needle) |
| hold a bar or a ring | `p.clasp('R', point, { palm, pole })`: the fist closes round it (lantern, window bar, stick) |
| points on the body | `eye(p)`, `lips(p)`, `ear(p, 1)`, `off(p, x, y, z)` |
| put the eyes or the lips on a point | `put(p, eye, [x, y, z])` |
| only one part of a body | `only(p, 'RSh')` = just the right arm |
| ghosts | `p.crawl(phase)` on all fours, `p.lie(…)`, `p.clay(0..1)` skin turns to cracked mud, `p.soot('R', 1)` black fingertip; options `wet`, `dead`, `feetBackward` |

Ready people (see `gallery.jpg`): `boy`, `girl`, `girl2` (the same girl in other clothes), `mother`, `grandma`, `headman`, `priest`, `witch`, `ghoul`. Their clothes and colours are lines in `COST` in `src/kit.js`; one more line is one more person:

```js
aunt: { model: 'amma', robe: 0x24506a, veil: 0x2c6080, border: 0xe6c070, pattern: 'buta', accent: 0xf0d8a0, seed: 31, bangles: 0xc0c4cc },
```

Look at them from the front, afraid, from the ear and in full (set the two variables the way your shell does it):

```
REEL_GALLERY=1 REEL_ONLY=aunt,witch node render.mjs p1v shots build/gallery
```

## 5. Places

| Set | What is in it | Moods |
|---|---|---|
| `house()` | one room: door, barred window, two cots with quilts, water pot with stone lid, trunk, grain bin, clay stove, floor drawing | night, dawn, day, badal (clouds), dusk, mist |
| `yard()` | house front with porch, path, pond that mirrors the sky, steps, boat, banyan, other houses, far shore | night, dusk, mist, dawn, day, badal |
| `room()`, `village()` in `world.js` | a simple room, a simple village with a lantern | set the lights yourself |

`node render.mjs p0v shots build/places` draws them without any voice (test shots in `src/p0.js`).

Props are in `S.props`, all switched back by `S.reset` before every frame:

- `house()`: `door` (`door.leaf.rotation.y` opens it), `diya` (oil lamp), `lantern`, `matka` (water pot), `stone` (its lid), `sandook` (trunk, `.lid.rotation.x`), `kothi` (grain bin), `bed`, `bed2`, `chulha` (stove), `dibbi` (small tin), `marks` (height marks beside the door), `mist`, `water`
- `yard()`: `door`, `diya`, `lantern`, `saankal` and `kundi` (door chain and the two eyes it hangs in: show both or neither), `boat`, `diyas`, `mela` (lights of a fair on the far shore), `wet`, `water`, `far`. The light inside the house is `S.inside.intensity`.
- Things to hold, from `sets.js`: `katori()` (bowl), `spoon()`, `lota()` (water jug), `photo(texture)`. Water: `S.drops.set(i => [x, y, z, size, stretch])`, `S.ripples([[x, z, radius, height]])` in the yard, `puddle(parent)` for the floor.

In the yard the door stands at x 0.6, z -2.02, the porch is 0.12 high from z -2.0 to -0.85, the pond begins near z 9.

**A new place** is one function that returns `{ scene, props, lights, reset, tick, mood }`. Copy `room()` for something small, `yard()` for something with a sky. Rules that save time: real sizes in metres, every surface a drawn texture (`src/tex.js`), one warm lamp and cold light from one side, things that stand on the ground reach 5 cm into it, equal things in a row get their own small turn and distance.

## 6. Light and camera: what a shot may return

`cam { pos, look, fov, roll }`, `wide { … }` · `key keyPos keyColor keyFar` (flame) · `moon moonPos moonAt` (main light with shadows) · `hemi` (fills everything) · `rim rimPos` (edge) · `face facePos faceAt faceColor` (spot for a face) · `shaft shaftColor` (window light) · `exposure vig bloom` · `red` 0..1 shock tint · `cold` 0..1 colour drains away · `dof [distance, aperture]` · `shake` (1 = hand-held, 6 = shock, 0 = still) · `fade` 0..1 black · `nocap` no caption · `capTop` caption at so many percent from the top.

Start from `...S.mood('night', [x, 0, z])` (in the house `S.mood('night')`) or `...LT.night` and change little. Mean brightness 40 to 60 of 255, dark scenes not under 30: `tools/sheet.py` writes the number on every still.

## 7. Sound list: `sound/p1.txt`

```text
bed amb_night   0          @hand.e     -25  in=.3        # lies under the scene, dB against the voice
hit @opens*.90  impact     -1                            # its loudest moment lands here
go  @opens+.35  door_creak -5  len=2.6 fade=.3           # begins here
hit 7.s-.16     impact     -10 lp=220
```

When: `3.s` `3.e` (start, end of line 3), `3.w4` `3.f4` (start, end of its 5th word), `@shot`, `@shot.e`, `@shot*.5` (half way), seconds, each with `+.2` or `-.2`. Options: `rate len fade pan lp hp rev skip duck in out`. What does not exist in a job is left out, so one list serves the short and the film. The mixer names every line in which the effects come closer than 9 dB to the voice.

Three layers are enough: the place (`bed`), the things people touch, and one shock. End the `bed` half a second to a second before the biggest shock. A deep hit on a spoken word hides it: `lp=240`, or 0.15 s earlier.

## 8. Voices and effects

**Free voice** (Kokoro, Apache 2.0, runs offline): `python tools/voice_free.py download` once, then `python tools/voice_free.py p1`, single lines with `--only 2,4`. `voice`, `speed` and `pitch` stand with the speaker in `series.json`; the names of the voices are in the head of the tool. It reads well but does not act: short sentences and `…` help it.

**ElevenLabs with a key**: the user sets `ELEVENLABS_API_KEY`, chooses a voice (`python tools/voice_api.py voices`) and puts its id into `voice_id` of the speaker. `cost p1` counts the characters, `p1 --yes` speaks the lines that are missing and saves the exact time of every word. Acting goes into `say`: `[whispers]`, `[low tense voice]`, `[trembling voice]`, `[childlike voice, slow, cold and empty]`, `[ancient, slow, raspy whisper]`.

**ElevenLabs connector, website, or a person with a microphone**: one long take per speaker keeps the acting together.

1. `python tools/voice.py text me_p1 grandma` prints the words of each take, with `[long pause]` between the lines. Keep the pauses, the cutter needs them.
2. Save the recordings as `audio/takes/me_p1.mp3`, `grandma.mp3` …
3. `python -m pip install -r requirements-whisper.txt` once, then `python tools/voice.py cut me_p1 grandma` and `check p1`. A line under 0.80 is wrong or only whispered: read what was heard. Repair several lines in one new take named `me+1`, with their ids in `audio/takes/me+1.txt`.
4. After the mix `python tools/voice.py final p1v` listens to every line in the finished sound. Under 0.75 the effects cover the words.

With the ElevenLabs connector in Claude: first `estimate_only: true`, one take per call, never repeat a call as a retry, because every call is charged.

**Effects**: `python tools/make_sfx.py list` shows which sounds the lists use and which are missing, `free` fills the gaps with simple stand-ins made by code, `cost` counts what the real ones would cost, `api --yes` makes them with the user's key. ElevenLabs takes 40 credits for a second of sound: 5,760 for the 21 sounds of The Salt Line, 15,280 for all 65, once. Through the ElevenLabs connector in Claude it was much cheaper when we tried it (December 2026, 10 credits for a sound of 6 seconds): ask it for an estimate, save the answer of the finished run as a file and use `fetch`. The finished ElevenLabs files are not in this repository because their terms allow them inside a film, not as single files to hand on. Any other sound works as well, CC0 libraries or a phone recording: `audio/sfx/<name>.mp3` or `.wav`.

`python tools/sfx_sheet.py` measures and draws all sounds, for whoever cannot listen.

## 9. Covers

`src/covers.js` holds one entry per job: `p3v` = cover of short 3, `p1h` = thumbnail of the film that starts with part 1. `python tools/cover.py p1v p1h` draws them in 4K and saves them small enough for every platform.

One big face in the upper half, one thing that raises a question, two lines of heavy type of three or four words together. Never the answer. The text can have one version per language.

## 10. Texts for the upload

Fill `posts.json`, then `python tools/posts.py`. It writes one text file per video and `out/post/index.html`, a page with covers, chapter times, copy buttons and a plan by days, and stops when something is too long: title 100, description 5000, tags 500 characters, caption 2200, at most 5 hashtags on Instagram.

## 11. Series and films

One more part = `p2` in `series.json`, `src/p2.js`, `sound/p2.txt`, an entry in `covers.js` and in `posts.json`, `total` one higher. The end card says "Next: part 3" by itself.

Every part also gives a landscape chapter: `node make.mjs p1h`. Then `python tools/film.py 1` joins the chapters of the first film in `"films"` without a gap: a title card after the hook, a chapter card before every other part, no "follow for the next part" in between, one closing line at the end (`"outro": "x1"`, a part that exists only in the film).

## 12. Other languages

`"lang"` in `series.json` picks the words of the labels in `src/overlay.js` (`WORDS`) and in `tools/posts.py`. English and Hindi are there; another language is one more line in both. The caption font Hind covers Latin and Devanagari. For another script put a font from `@fontsource` into `package.json` of the kit folder and one `@font-face` for the family `Cap` into `index.html`. `tools/voice_api.py` and `tools/voice.py` speak and check every language ElevenLabs and Whisper know; the free voice does English and Hindi here.

## 13. Traps

- After every change of `series.json` or of a voice line: `plan.py` again, then mix, then render. Times move.
- `"finger misses by …"` in the log: the point is out of reach. Move the body closer.
- Somebody looks headless or black: the shot forgot `at()`, or the light has no `faceAt`.
- A shot sets everything it needs. People, lamps and lights go back to rest before every frame, but a prop of your own that one shot moved stays that way, and the video is rendered in pieces that start in the middle. Give your prop a line in `S.reset`, as `saltLine` in `src/p1.js` does. `check_shots.mjs` finds such shots.
- Two people face to face: the left hand of one belongs on the right shoulder of the other, otherwise the arms go through the body.
- Somebody who walks toward the camera has the right hand at the left of the picture. Turn the signs of x round when you copy a shot from one that walks away.
- Look at every close-up of a hand at three moments, large: where the wrist goes into the sleeve, whether the fingers reach round the thing.
- A flame or a glow is a flat picture. It must have faded to nothing before its own edge.
- A flat bright patch does not look like water. Water is dark, has a thin bright rim and mirrors something the viewer knows.
- Something that hangs must hang from something, a lamp in the air needs a hand.
- A tube made with `grid()` whose angle runs forward is inside out. Let the angle run backward; `check_shots.mjs` lists such surfaces.
- Windows PowerShell 5.1: no `&&`, and `Out-File` writes a BOM that breaks the first line of `sound/p1.txt`. Write files with your file tool.
- Without a graphics card a frame takes seconds instead of a tenth of one. Check stills first, then render with `--parts 1`.
