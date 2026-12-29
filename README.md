<h1 align="center">Claude 3D Horror Shorts</h1>

<p align="center"><b>A free Claude skill: give it one line of story, get a finished 3D horror short.</b><br>
Script, sculpted characters, voices, lip sync, captions, sound, cover, title and tags.<br>
For YouTube Shorts, Instagram Reels and TikTok, and as landscape films for YouTube. English, Hindi and other languages.</p>

<p align="center">
<a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-ffd21f"></a>
<img alt="Claude skill" src="https://img.shields.io/badge/Claude-skill-c4161c">
<img alt="three.js" src="https://img.shields.io/badge/made_with-three.js-111">
<br><a href="#हिंदी-में">हिंदी में देखो और पढ़ो</a>
</p>

<p align="center"><a href="https://vermarishi-lab.github.io/claude-3d-horror-shorts/"><img alt="The Salt Line: an old hand strews salt, grandmother gives a warning, two feet stand in the light under a door, the salt is brushed away, she stands behind the boy, the door opens" src="docs/media/stills.jpg" width="900"></a></p>

**The Salt Line**, 43 seconds, is the example that comes with the skill. Every picture is real 3D, drawn by code in your own browser. No AI video, no AI images, so the same person looks the same in every shot. The voices and sound effects in this clip were made with ElevenLabs, which works with your own key. The skill also has a free offline voice: [hear the same story with it](https://vermarishi-lab.github.io/claude-3d-horror-shorts/#voice).

https://github.com/user-attachments/assets/4378aeea-0f4d-4be9-98f7-7067a7e5a33b

You make your own with one line:

```
/horror-shorts every night my grandmother draws a line of salt across her own door
```

## Install

```bash
npx skills add vermarishi-lab/claude-3d-horror-shorts
```

(this line needs [Git](https://git-scm.com/downloads) and Node.js) or as a plugin, inside Claude Code:

```
/plugin marketplace add vermarishi-lab/claude-3d-horror-shorts
/plugin install horror-shorts@claude-3d-horror-shorts
```

or by hand: download this repository as a ZIP and copy the folder `skills/horror-shorts` to `~/.claude/skills/` (on Windows `C:\Users\<you>\.claude\skills\`).

You also need [Node.js](https://nodejs.org) 18 or newer, [Python](https://www.python.org/downloads/) 3.9 or newer (3.10 to 3.13 for the free voice), [ffmpeg](https://ffmpeg.org/download.html) and Google Chrome or Edge. Claude checks this for you and says what is missing. It works in Claude Code (terminal, desktop app, editor), because the pictures are drawn on your computer; the claude.ai website alone is not enough.

Then say what you want in your own words, or start with `/horror-shorts` (installed as a plugin: `/horror-shorts:horror-shorts`):

- "Make a horror short about a well that calls names."
- "Write three hooks for a ghost story in a school."
- "Make a series of seven parts, in Hindi, and a long film out of it."
- "Turn part 2 darker, and let the ghost come later."

## What comes out

| | |
|---|---|
| **Video** | 1080x1920 at 30 frames, and the same story in 1920x1080 for a long film |
| **Story** | hook, rule, plants, twist, open question, checked by a tool before a voice is made |
| **People** | 9 ready characters from 8 faces, with real eyes, lids, lips and fingers that hold things; ghosts that crawl |
| **Places** | a village house and a yard with a pond, each in six kinds of light |
| **Voice** | free and offline, or ElevenLabs, or your own recording; lips and captions follow it by themselves |
| **Sound** | a sound list per part, mixed under the voice to about -14.5 LUFS |
| **Cover and texts** | a cover in 4K, title, caption, description and tags with copy buttons |

<p align="center"><img alt="Boy, girl, mother, grandmother, headman, priest, witch, ghoul" src="docs/media/cast.jpg" width="820"></p>
<p align="center"><img alt="The house at night and by day, the yard at dusk, by day, at night, in mist, at dawn and under clouds" src="docs/media/places.jpg" width="820"></p>

## Try it without Claude

The engine also runs on its own. This makes The Salt Line on your computer:

```bash
cd skills/horror-shorts/template
node new_reel.mjs ../../../my-first-short          # --lang hi for the Hindi one
cd ../../../my-first-short
python -m pip install -r requirements.txt
python -m pip install -r requirements-voice.txt    # the free voice
python tools/voice_free.py download                # once, 340 MB
python tools/voice_free.py p1 x1
node make.mjs p1v
```

The finished video is `out/shorts/part_1.mp4`. The first start also installs three.js, Playwright and two fonts, about 50 MB on the disk.

## How it works

1. **Story.** The [story guide](skills/horror-shorts/references/STORY_GUIDE.md) holds what 62 popular horror reels have in common: one rule per video, the odd fact in the first five seconds, a ghost that is held back, numbers that match the picture.
2. **Voice.** Every line is one sound file. From here on all timing comes from the voice.
3. **Shots.** A shot is a few lines of code that end on a word, not on a second. So the same shots work in every language.
4. **Looking.** Everything is a function of time. Claude draws one still per shot in less than a second, looks at it, repairs it and draws it again. Tools find arms inside clothes, fingers that go through a bowl and people who are cut off.
5. **Film.** One command renders, mixes, joins and checks the result.

More in [ENGINE.md](skills/horror-shorts/references/ENGINE.md).

## What it costs

The skill is free, for paid videos too. With the free voice and the built-in stand-in sounds a short costs nothing but electricity. With ElevenLabs you pay ElevenLabs: The Salt Line has 413 characters of text, and its 21 sound effects take 144 seconds, which is about 5,760 credits through the API (40 for a second, December 2026). The tools tell you the cost before they spend anything, and a sound is paid for only once. If your videos earn money, look at which ElevenLabs plan allows that.

On a Windows desktop PC with an NVIDIA card the 43 seconds took 30 seconds to render, in four pieces at once (`--parts 4`). Without a graphics card it works, but expect it to be many times slower. It was made and tested on Windows 11; the tools are plain Node.js, Python and ffmpeg and should run on macOS and Linux. If something does not, please [open an issue](https://github.com/vermarishi-lab/claude-3d-horror-shorts/issues).

## Free and Pro

| | Free, MIT | Pro pack |
|---|---|---|
| Engine, all tools, story guides, example | yes | yes |
| Characters | 9, from 8 faces | 21, from 16 faces |
| Places | house, yard with pond | also a classroom and the bottom of a pond |
| Character builder: sculpt new faces from a recipe | | yes |
| Library of 300 finished shots, with covers and sound lists, from an 8-part series | | yes |
| Use in monetised videos | yes | yes |

The free part stays free. The Pro pack pays for the time that goes into it: [plans and prices](https://vermarishi-lab.github.io/claude-3d-horror-shorts/#plans).

## Questions

**May I earn money with the videos?** Yes. The licence allows it, and no credit is needed in a video. What YouTube, Instagram and TikTok pay for is decided by their own rules, which change; original stories are always the safer way.

**Do I have to name you?** Only if you pass on the code: then the licence files have to stay with it.

**Why are the sound effects not in the box?** ElevenLabs allows its effects inside your videos, but not to be handed on as single files. The 65 prompts are here, so one command makes them with your own key. Without a key simple stand-ins are made by code.

**Can I use other languages?** The labels are ready in English and Hindi, another language is one line in two files. ElevenLabs speaks more than 70 languages; the free voice does English and Hindi here.

**Other styles than Indian village horror?** Yes. Clothes, colours and places are short pieces of code, and Claude writes new ones. The faces, the light, the captions and the story tools stay.

## Help to make it better

New places, costumes, languages, sounds under CC0, repairs: all welcome as a pull request. You made a short with it? [Show it](https://github.com/vermarishi-lab/claude-3d-horror-shorts/issues/new?template=show.yml). A star helps others to find the skill.

## हिंदी में

**एक लाइन की कहानी दो, तैयार 3D हॉरर शॉर्ट लो।** यह Claude का मुफ़्त skill है। कहानी, किरदार, आवाज़, चलते होंठ, कैप्शन, साउंड, कवर, टाइटल और टैग, सब बनता है: YouTube Shorts, Instagram Reels और लंबी YouTube फ़िल्म के लिए।

नमूना, "नमक की लकीर", 45 सेकंड, ElevenLabs की आवाज़ों के साथ। skill की मुफ़्त आवाज़ कैसी लगती है, वह [वेब पेज पर सुनो](https://vermarishi-lab.github.io/claude-3d-horror-shorts/#hindi)।

https://github.com/user-attachments/assets/499fa3ac-e768-4821-bc78-2011282389e3

1. **इंस्टॉल:** `npx skills add vermarishi-lab/claude-3d-horror-shorts` (या ZIP डाउनलोड करके `skills/horror-shorts` फ़ोल्डर को `~/.claude/skills/` में रखो)। साथ में Git, Node.js, Python, ffmpeg और Chrome चाहिए।
2. **बोलो:** Claude Code में लिखो `/horror-shorts दादी हर रात अपने ही दरवाज़े पर नमक की लकीर खींचती थी`।
3. **आवाज़:** मुफ़्त हिंदी आवाज़ आपके कंप्यूटर पर ही बनती है। असली अभिनय चाहिए तो अपनी ElevenLabs key या अपनी रिकॉर्डिंग लगाओ।
4. **कहानी कैसे लिखें:** पूरी गाइड हिंदी में है: [STORY_GUIDE_HI.md](skills/horror-shorts/references/STORY_GUIDE_HI.md)।

MIT लाइसेंस है: वीडियो से कमाओ, कोड बदलो, दूसरों को दो। बस कोड आगे देते समय लाइसेंस की फ़ाइलें साथ रखो। ज़्यादा किरदार, ज़्यादा जगहें और नया चेहरा बनाने का औज़ार [Pro पैक](https://vermarishi-lab.github.io/claude-3d-horror-shorts/hi/#pro) में है। सवाल हिंदी में भी [यहाँ](https://github.com/vermarishi-lab/claude-3d-horror-shorts/issues) पूछ सकते हो।

## Licence and thanks

[MIT](LICENSE), Copyright (c) 2026 vermarishi-lab. The animation helpers and the first version of the renderer come from [claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) by Artem Novitckii (MIT). The heads and hands were sculpted from the CC0 base mesh of [MakeHuman](http://www.makehumancommunity.org/). All of it is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This is an independent project, not made or endorsed by Anthropic. All stories are fiction.
