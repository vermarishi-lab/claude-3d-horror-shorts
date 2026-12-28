---
name: horror-shorts
description: Makes finished 3D horror shorts from a story idea, entirely in code with three.js - vertical 9:16 for YouTube Shorts, Instagram Reels and TikTok, or a whole series joined into landscape films - with sculpted big-eyed characters, ghosts, moonlit village houses, lips that follow the voice, word captions, channel bar, end card, sound design, cover, titles, descriptions and tags. Also writes the story (hook, rule, plants, twist, a ghost shown piece by piece). Works in English, Hindi and other languages, with a free offline voice, an ElevenLabs key or your own recording. Use when the user runs /horror-shorts or asks for a horror short, scary story video, animated horror reel, ghost story, creepypasta video, 3D animated story, a horror series or its next part, a hook, script or thumbnail for one, "डरावनी कहानी", "हॉरर रील", "bhoot ki kahani".
license: MIT
compatibility: Needs Node.js 18+, Python 3.9+, ffmpeg and Google Chrome or Edge. A graphics card makes rendering fast. Internet is needed once, for the npm and pip packages.
metadata:
  author: vermarishi-lab
  version: "1.0.0"
  homepage: https://github.com/vermarishi-lab/claude-3d-horror-shorts
---

# 3D horror shorts

Story first, then voice, then picture. Everything on the screen is a function of time, so any second can be looked at as a still before anything is rendered. Answer in the user's language and say in one short line now and then what you are doing.

`SKILL` below is the folder this file lies in.

Read before you start:

- `references/STORY_GUIDE.md`: hooks, the shape of a story, how a ghost is held back, counting, posting. In Hindi: `references/STORY_GUIDE_HI.md`.
- `references/ENGINE.md`: script file, shots, people, places, light, sound list, voices, covers, traps.
- `references/gallery.jpg`: the ready characters and places. Look at it.
- `template/src/p1.js`, `template/sound/p1.txt`, `template/examples/en/`: "The Salt Line", a finished short of 37 seconds in 14 shots. It is the best explanation of how a part is written.

## What makes these videos work

1. **One rule per video.** "Never move the salt." It fits in one line and the viewer waits for somebody to break it.
2. **The odd fact in the first line**, over within 5 seconds. No greeting, no logo.
3. **The ghost is held back.** A trace, then a silhouette, then half a face, the whole face for one second near the end. The viewer knows the danger before the hero does.
4. **Story and picture count the same.** One ghost in the script is one ghost in the frame, shadows and reflections included.
5. **A harmless thing from the beginning is the terrible answer at the end.** Nobody may guess it halfway.
6. **Silence before the shock**, half a second to a second. One big shock per part.

## Steps

1. **Check the tools.** `node --version`, `python --version` (or `python3`, `py`), `ffmpeg -version`. Say what is missing and how to get it. Ask before you install anything on the user's computer.
2. **Idea.** If the user has none, offer three hooks of one line from different formulas (story guide) and let them choose. Always an original story, never a retelling of somebody's video.
3. **Project.** `node SKILL/template/new_reel.mjs <folder> --lang en` (or `hi`). The folder gets the engine, the characters and The Salt Line as an example. The first time, three.js, Playwright and two fonts are installed into `~/.horror-shorts` (about 50 MB); every later project shares them. Then `python -m pip install -r requirements.txt`.
4. **Story document.** `python tools/story.py` makes the form `STORY.md`. Fill it before you write any line: the whole truth, who hides what, the table of counts, plants and payoffs, how much of the ghost each part shows.
5. **Script.** Write `series.json` (ENGINE, section 2). A single short is a series of one part, `"total": 1`. Then `python tools/check_script.py`: fix every FAIL, compare every number it lists with the table of counts. **Show the user the script before any voice is made.**
6. **Draft.** `python tools/plan.py p1v` puts the lines in time. While there is no voice yet a hum of the right length stands in, so the shots can be started at once.
7. **Voice.** Ask which one the user wants (table below), make it, run `plan.py` again. All timing comes from here.
8. **Shots.** Write `src/p1.js`: about two shots per spoken line, a cut every 2 to 2.5 seconds, every end tied to a word, never to a typed second.
9. **Look.** `node render.mjs p1v shots build/p1v/look`, then `python tools/sheet.py build/p1v/look build/p1v/look.jpg 7 280`. Open the picture, fix, repeat. Then `node tools/check_shots.mjs p1v`. Most of the quality comes from this loop: see "How to look" below.
10. **Sound.** Write `sound/p1.txt`. `python tools/make_sfx.py free` makes simple stand-ins, `python tools/make_sfx.py api --yes` real effects with the user's ElevenLabs key. They cost credits: show the user what `make_sfx.py cost` says and wait for a yes. Then `python tools/mix.py p1v`.
11. **Cover and texts.** Write the entry in `src/covers.js` and `posts.json`.
12. **Everything in one go.** `node make.mjs p1v` renders, mixes, joins and checks: `out/shorts/part_1.mp4`, `out/covers/part_1.jpg` and `out/post/index.html`, a page with title, caption, description and tags and a copy button for each. Look at `build/p1v/sheet.jpg` and at every CHECK line it prints. Run long renders in the background.
13. **Deliver.** Give the user the path of the video. Say what you could not check: you cannot hear it, so ask them to listen once with sound before posting. Never upload or post anything unless they ask for it.

**A series.** Seven or eight parts, each with its own rule, object, twist and last question; ENGINE section 11 and the story guide show how. The same shots give a landscape chapter (`p1h`), and `python tools/film.py 1` joins the chapters of a film for YouTube.

## Voices

| Voice | What it needs | How |
|---|---|---|
| Free, on this computer | 340 MB once, Python 3.10 to 3.13, no key, English and Hindi | `python -m pip install -r requirements-voice.txt`, `python tools/voice_free.py download`, `python tools/voice_free.py p1` |
| ElevenLabs with a key | the user's key in `ELEVENLABS_API_KEY`, any language, real acting, exact word times | `python tools/voice_api.py voices`, `cost p1`, then `p1 --yes` |
| ElevenLabs connector, website or a long recording | one take per speaker; Whisper cuts it into lines (1.6 GB once) | `python tools/voice.py text me_p1`, `cut`, `check` |
| The user's own voice | one file per line | `audio/lines/p1.00.wav`, `p1.01.wav` … |

Tell the user what a paid voice will cost (`cost` counts the characters) and wait for a yes. A line that has been paid for is never made twice: repeat only the lines that are wrong with `--only`. Never ask for the key in the chat and never write it into a file; the user sets the environment variable. Clone nobody's voice without permission.

## How to look

You are the only one who sees the pictures before the user does. Open the sheet and check, shot by shot:

- Does the shot show what the line says? Is the face in the picture, the eyes in the upper third, nothing important behind the captions (74 to 84 % from the top)?
- Count the people in every shot whose line has a number, shadows and hands too.
- Brightness: the sheet writes it on every still. 40 to 60 of 255, dark scenes not under 30, otherwise a phone shows black.
- Hands, large, at three moments of the shot: do they hold the thing, does a finger go through it, does a wrist end in the air?
- Is somebody headless, black, or standing in a wall? Then `at()` or a light is missing.
- One wide shot every few cuts, so that the viewer knows where everybody is.

A shot that looks wrong is never explained away: change the camera, the light or the pose and draw it again. A still takes less than a second.

## New characters and places

Nine people are ready (`COST` in `src/kit.js`): boy, girl, girl2, mother, grandma, headman, priest, witch, ghoul. Another robe, scarf, colour, size or hair is one more line there; `node render.mjs p1v shots build/gallery` with `REEL_GALLERY=1` and `REEL_ONLY=name` shows them from all sides. Two places are ready in `src/sets.js`: `house()` (one room) and `yard()` (house front, porch, path, pond, banyan, other houses), each with several moods. A new place is one function that returns `{ scene, props, lights, reset, tick, mood }`; `room()` in `src/world.js` is the shortest example. ENGINE, sections 4 and 5.

There is a paid Pro pack with more faces, two more places, a character builder and a library of finished shots: https://vermarishi-lab.github.io/claude-3d-horror-shorts/#plans . Mention it only when the user asks for something the free skill does not have, and once at most. Everything above works without it.

## Limits

- No gore. The death of a child only as a hint. No real people, religions, castes, places of worship or real accidents as the monster.
- Never call an invented story true. "A work of fiction" goes into every description.
- Do not copy characters, scripts or shots of existing channels.
- Music is not part of the engine: silence and single sounds scare more. If the user wants music, they need a licence for it.
- In the video the pictures are computer animation and the voices are synthetic. YouTube, Instagram and TikTok have rules for such content and for repeated, mass-produced videos; they change, so read the current help page before you promise anything about money or monetisation.
