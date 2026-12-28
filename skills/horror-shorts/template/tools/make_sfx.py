"""Fills audio/sfx with the sounds a horror short needs. audio/sfx/recipes.json holds 65 names with a prompt, a length and loop yes or no.

  python tools/make_sfx.py list [names]       which sounds are there, and the prompts of those that are not
  python tools/make_sfx.py free [names]       simple stand-ins made by code: costs nothing, good enough to cut a film with
  python tools/make_sfx.py cost [names]       what the real ones would cost. ElevenLabs takes 40 credits for every second of sound
  python tools/make_sfx.py api [names] --yes  makes the real ones with your own key in ELEVENLABS_API_KEY. Without --yes it only says what it would cost
  python tools/make_sfx.py fetch answer.json  downloads finished sounds from a saved answer of the ElevenLabs connector (creative_get_flow_run_status)

Without names it takes every sound that sound/*.txt uses and that is not there yet; "all" takes all 65. A real sound is never replaced by a stand-in.
Why the sounds are not in the box: ElevenLabs lets you use its effects inside your films, but not hand them on as single files. Your own films are fine.
Any other sound works too (CC0 libraries, your own recorder): save it as audio/sfx/<name>.mp3 or .wav.
"""
import glob, json, os, sys, urllib.error, urllib.request
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REC = json.load(open("audio/sfx/recipes.json", encoding="utf-8")); SR = 48000; EXT = ("mp3", "wav", "ogg", "flac")
have = lambda n: next((f for f in (f"audio/sfx/{n}.{e}" for e in EXT) if os.path.exists(f)), None)


def used():  # every sound named in the sound lists, and the two that the mixer adds by itself
    n = {"whoosh", "impact", "rumble"}
    for f in glob.glob("sound/*.txt"):
        for l in open(f, encoding="utf-8"):
            w = l.split("#")[0].split()
            if len(w) > 3: n.add(w[1] if w[0] == "bed" else w[2])
    return sorted(n)


# ---------------------------------------------------------------- stand-ins
def free(names):
    import numpy as np, soundfile as sf
    from scipy.signal import butter, sosfilt
    R = np.random.default_rng(7); T = lambda d: np.arange(int(d * SR)) / SR; N = lambda d: R.standard_normal(int(d * SR)); pi2 = 2 * np.pi
    bp = lambda x, a, b: sosfilt(butter(2, [max(20, a), min(b, 23000)], "band", fs=SR, output="sos"), x)
    lp = lambda x, f: sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)

    def fade(x, a=.01, b=.05): i, j = min(len(x), int(a * SR)), min(len(x), int(b * SR)); x = x.copy(); x[:i] *= np.linspace(0, 1, i); x[len(x) - j:] *= np.linspace(1, 0, j); return x
    def put(d, parts):
        o = np.zeros(int(d * SR))
        for t, p in parts: i = int(t * SR); m = min(len(p), len(o) - i); o[i:i + m] += p[:m] if m > 0 else 0
        return o
    def slow(d, f, lo=0.): return lo + (1 - lo) * (.5 + .5 * np.sin(pi2 * f * T(d) + R.uniform(0, 6)))
    def loop(d, f): x = f(d + 1); k = np.linspace(0, 1, SR); y = x[:int(d * SR)].copy(); y[:SR] = y[:SR] * np.sqrt(k) + x[int(d * SR):int(d * SR) + SR] * np.sqrt(1 - k); return y  # the end runs into the beginning
    def ping(fs, d=.8, k=9): t = T(d); return sum(np.sin(pi2 * f * t + f) * np.exp(-t * (k + f / 900)) for f in fs) / len(fs)
    def thud(f=60, d=.35, k=16, n=.4): t = T(d); return np.sin(pi2 * (f * t + f * .5 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * k) + n * lp(N(d), 420) * np.exp(-t * k * 1.4)
    def drip(f=900): t = T(.6); return np.sin(pi2 * (f * t + 900 * t ** 2)) * np.exp(-t * 26) + .35 * np.roll(np.sin(pi2 * f * 1.02 * t) * np.exp(-t * 16), int(.11 * SR)) * (t > .11)
    def creak(d, f0=60, lo=260, hi=3400): t = T(d); f = f0 + f0 * .7 * np.sin(np.pi * t / d) + 9 * np.sin(pi2 * 3.1 * t); return fade(bp(np.maximum(0, np.sin(pi2 * np.cumsum(f) / SR)) ** 14 + .02 * N(d), lo, hi) * np.sin(np.pi * t / d) ** .6, .05, .2)
    def crickets(d): t = T(d); return sum(np.sin(pi2 * f * t) * (np.sin(pi2 * 17 * t + p) > .2) * slow(d, r) for f, r, p in ((4300, .4, 0), (4720, .31, 2), (3900, .52, 4)))
    def wind(d, lo=180, hi=700): return bp(N(d), lo, hi) * slow(d, .21, .25)
    def bell(f, d, k=.9): t = T(d); return sum(a * np.sin(pi2 * f * r * t) * np.exp(-t * k * q) for r, a, q in ((.5, .5, .7), (1, 1, 1), (1.19, .6, 1.3), (1.5, .45, 1.7), (2, .5, 2.1), (2.74, .3, 3.3), (4.1, .2, 5)))
    def step(wet): t = T(.35); return thud(80, .35, 24, .8) + wet * bp(N(.35), 500, 4200) * np.exp(-t * 34)
    def water(d, lo=250, hi=3000, b=1.): t = T(d); return bp(N(d), lo, hi) * b + put(d, [(R.uniform(0, max(.01, d - .3)), .5 * drip(R.uniform(350, 900))) for _ in range(int(d * 9))])
    def air(d, lo, hi, k=2): t = T(d); return bp(N(d), lo, hi) * np.sin(np.pi * t / d) ** k
    def voice(d, f, bands): x = 2 * ((np.cumsum(np.broadcast_to(f, int(d * SR))) / SR) % 1) - 1; return sum(g * bp(x, a, b) for a, b, g in bands)
    def crow(): t = T(.45); return voice(.45, 420 + 60 * np.sin(np.pi * t / .45) + 30 * np.sin(pi2 * 60 * t), ((900, 2200, 1), (2500, 4200, .6))) * np.sin(np.pi * t / .45) ** .5
    def chirp(): d = R.uniform(.07, .16); t = T(d); return np.sin(pi2 * (R.uniform(2600, 4600) * t + R.uniform(-6000, 9000) * t ** 2)) * np.sin(np.pi * t / d) ** 2
    def ratt(n, d, fs, gap=.8): p, g, t = [], .32, 0.; [(p.append((t, ping(fs, .35, 14) * (.85 ** i))), None) for i in range(n) for t in [sum(g * gap ** k for k in range(i))]]; return put(d, p)

    S = {
        "amb_night": lambda: loop(20, lambda d: .5 * crickets(d) + .8 * wind(d)), "amb_room": lambda: loop(20, lambda d: .12 * crickets(d) + lp(N(d), 180) * 1.6 + .2 * wind(d)),
        "amb_pond": lambda: loop(20, lambda d: .25 * crickets(d) + .5 * bp(N(d), 200, 900) * slow(d, .45) ** 2), "amb_morning": lambda: loop(20, lambda d: .15 * wind(d) + .5 * put(d, [(R.uniform(0, d - .5) + k * .13, chirp()) for _ in range(26) for k in range(R.integers(2, 6))])),
        "amb_dusk": lambda: loop(20, lambda d: wind(d, 140, 600) + .22 * lp(put(d, [(3.1, crow()), (3.8, crow()), (12.4, crow())]), 1500)), "amb_fire": lambda: loop(12, lambda d: .7 * lp(N(d), 300) + put(d, [(R.uniform(0, d - .1), R.uniform(.3, 1.6) * bp(N(.03), 900, 7000)) for _ in range(170)])),
        "amb_fair": lambda: loop(12, lambda d: sum(bp(N(d), f, f * 1.6) * slow(d, r) for f, r in ((250, 1.7), (480, 2.3), (900, 3.1)))), "amb_class": lambda: loop(12, lambda d: lp(N(d), 220) * 1.3 + .15 * put(d, [(k * 1.5 + .3, creak(.5, 120, 600, 2600)) for k in range(8)])),
        "amb_under": lambda: loop(12, lambda d: 2 * lp(N(d), 110) * slow(d, .2, .4) + .2 * put(d, [(R.uniform(0, d - .7), drip(R.uniform(180, 380))) for _ in range(14)])), "rumble": lambda: loop(12, lambda d: lp(N(d), 70) * 3 * slow(d, .17, .4) + .4 * np.sin(pi2 * 36 * T(d)) * slow(d, .25)),
        "heart": lambda: put(12, [(i * .86 + o, g * thud(f, .28, 15, .05)) for i in range(13) for o, f, g in ((0, 48, 1.3), (.26, 42, .9))]), "whisper": lambda: loop(12, lambda d: sum(bp(N(d), f, f * 1.7) * slow(d, r) ** 2 * slow(d, r * 2.3) for f, r in ((1700, 3.1), (2600, 3.7), (3900, 4.3)))),
        "hum": lambda: fade(voice(12, np.repeat([196, 196, 220, 233, 220, 196, 175, 196], int(1.5 * SR)) * (1 + .008 * np.sin(pi2 * 5.2 * T(12))), ((150, 500, 1), (700, 1100, .2))) * np.repeat([1, .8, 1, 1, .9, 1, .8, .7], int(1.5 * SR)), .3, .8),
        "drips": lambda: put(6, [(.4, drip()), (2.1, drip(840)), (4.2, drip(960))]), "drip": lambda: put(2, [(.05, drip())]), "wetsteps": lambda: put(6, [(.2 + i * .95, step(.9)) for i in range(6)]), "run": lambda: put(4, [(.05 + i * .27, step(.25)) for i in range(14)]),
        "breath": lambda: put(6, [(.1 + i * .62, .8 * air(.5, 700 + 500 * (i % 2), 4200)) for i in range(9)]), "ghostbreath": lambda: put(6, [(.2 + i * 1.9, air(1.7, 260, 1900) * (.5 + .5 * np.sin(pi2 * 23 * T(1.7)))) for i in range(3)]), "gasp": lambda: put(2, [(.05, air(.42, 900, 5200, 1))]),
        "emerge": lambda: fade(water(6) * np.minimum(1, T(6) / 1.5) * np.exp(-T(6) / 4), .2, .6), "surge": lambda: fade(water(6, 60, 900, 1.6) * (T(6) / 6) ** 1.6, .2, .3), "capsize": lambda: put(6, [(.1, creak(1.2, 45)), (1.2, 3 * thud(70, .5, 9, 1)), (1.4, water(3) * np.exp(-T(3) * 1.2) * 2)]),
        "plunge": lambda: fade(water(6, 90, 700, 1.4) * np.exp(-T(6) / 1.8), .02, .8), "splash": lambda: water(2) * np.exp(-T(2) * 3) * 2 + put(2, [(0, 2 * thud(80))]), "pour": lambda: fade(water(4, 500, 5000, .7), .2, .4), "boat": lambda: put(4, [(.2, creak(1.3, 40)), (2.1, creak(1.4, 46))]) + .15 * water(4, 150, 700),
        "anklets": lambda: put(6, [(.2 + i * .95 + o, g * ping(R.uniform(3200, 8200, 9), .5, 11)) for i in range(6) for o, g in ((0, 1), (.05, .6), (.11, .35))]), "bangles": lambda: put(2, [(.05 + o, g * ping(R.uniform(2600, 6800, 7), .5, 12)) for o, g in ((0, 1), (.07, .7), (.16, .4))]),
        "temple": lambda: fade(lp(bell(262, 6, .5), 1500), .002, .8), "bell": lambda: put(4, [(.05 + i * .5, bell(760, 1.6, 2.4)) for i in range(5)]), "thunder": lambda: fade(lp(N(6), 160) * (np.exp(-T(6) / 2.2) * (1 + .8 * np.sin(pi2 * .9 * T(6)))) * 3, .1, 1),
        "riser": lambda: fade(bp(N(6), 300, 5000) * (T(6) / 6) ** 3 + .35 * np.sin(pi2 * np.cumsum(90 + 420 * (T(6) / 6) ** 2) / SR) * (T(6) / 6) ** 2, .1, .015), "impact": lambda: np.tanh((np.sin(pi2 * (38 * T(4) + 46 * (1 - np.exp(-T(4) * 7)) / 7)) * np.exp(-T(4) / .7) * 1.8 + lp(N(4), 240) * np.exp(-T(4) * 6)) * 1.1),
        "sting": lambda: fade(sum(np.sign(np.sin(pi2 * f * T(2) * (1 + .004 * np.sin(pi2 * 6 * T(2))))) * .05 + .16 * np.sin(pi2 * f * T(2)) for f in (311, 330, 466, 494, 698, 740)) * np.exp(-T(2) * 1.9) + .8 * bp(N(2), 1500, 6000) * np.exp(-T(2) * 6), .003, .3), "whoosh": lambda: fade(air(2, 200, 2600), .1, .3),
        "door_creak": lambda: put(4, [(.2, creak(3.4))]), "trunk": lambda: put(4, [(.2, creak(2.8, 95, 500, 5200))]), "cot": lambda: put(4, [(.2, creak(.9, 85, 400, 2600)), (1.4, creak(1.3, 70, 400, 2600)), (3.0, .5 * creak(.7, 90, 400, 2600))]), "stone": lambda: fade(bp(N(4), 250, 1700) * (.4 + .6 * np.abs(np.sin(pi2 * 11 * T(4)))) * slow(4, .5, .3), .1, .4),
        "crack": lambda: put(4, [(R.uniform(0, 3.7), R.uniform(.2, 1) * bp(N(.05), 700, 6000) * np.exp(-T(.05) * 70)) for _ in range(60)]), "grain": lambda: put(4, [(R.uniform(0, 3.9), R.uniform(.1, .6) * bp(N(.02), 2500, 9000)) for _ in range(420)]), "wetcloth": lambda: fade(bp(N(4), 200, 1600) * slow(4, .7, .2), .2, .5) + .3 * put(4, [(1.1, drip()), (2.9, drip(800))]),
        "door_shut": lambda: put(2, [(.05, 3 * thud(75, .5, 11, 1)), (.45, .7 * ping((900, 1700, 2600), .3, 20)), (.62, .5 * ping((1000, 1900, 3100), .3, 22))]), "latch": lambda: put(2, [(.05, ping((1300, 2300, 3700), .3, 22)), (.30, .8 * ping((900, 1800, 3100), .4, 18))]), "tin_open": lambda: put(2, [(.05, .4 * bp(N(.4), 1500, 6000)), (.5, ping((1500, 2700, 4100), .5, 14))]),
        "tin_drop": lambda: ratt(9, 2, (1250, 2300, 3900)), "bowl": lambda: ratt(8, 2, (980, 2100, 3300, 5200)), "spoon": lambda: put(4, [(.1 + i * .42, .7 * ping((1900, 3300, 5100), .6, 9)) for i in range(9)]), "match": lambda: put(2, [(.05, air(.22, 2500, 9000, 1) * 1.6), (.25, fade(bp(N(1.2), 1200, 7000) * np.exp(-T(1.2) * 2.4), .02, .3))]),
        "puff": lambda: put(2, [(.05, bp(N(.7), 150, 1800) * np.exp(-T(.7) * 7) * (1 - np.exp(-T(.7) * 60)))]), "page": lambda: put(2, [(.05, air(.6, 1800, 8000))]), "book": lambda: put(2, [(.05, 3 * thud(95, .4, 18, .9))]), "flour": lambda: put(2, [(.05, .8 * air(.6, 900, 4200, 1))]), "smear": lambda: put(2, [(.05, .6 * air(.9, 500, 2600) * slow(.9, 6, .4))]),
        "hair": lambda: put(2, [(.05, .6 * air(.8, 2600, 9000))]), "blanket": lambda: put(2, [(.05, air(.9, 400, 3600))]), "wings": lambda: fade(bp(N(4), 300, 2600) * (np.sin(pi2 * 11 * T(4)) > 0) * np.exp(-T(4) / 1.6), .02, .4), "chalk": lambda: put(2, [(.05 + i * .4, .8 * bp(N(.26), 1800, 7000) * np.sin(np.pi * T(.26) / .26)) for i in range(4)]),
        "sob": lambda: put(6, [(.15 + i * .62 + .1 * (i % 3), voice(.42, np.linspace(330 - 8 * i, 250 - 8 * i, int(.42 * SR)) * (1 + .02 * np.sin(pi2 * 7 * T(.42))), ((300, 900, 1), (1000, 1900, .35))) * np.sin(np.pi * T(.42) / .42)) for i in range(9)] + [(.5 + i * 1.9, .3 * air(.5, 900, 4200)) for i in range(3)]),
        "crow": lambda: put(2, [(.05, crow()), (.75, crow())]), "owl": lambda: put(2, [(.05 + o, np.sin(pi2 * f * T(.5)) * np.sin(np.pi * T(.5) / .5)) for o, f in ((0, 430), (.7, 400))]), "rooster": lambda: put(2, [(.05, voice(1.6, np.interp(T(1.6), [0, .2, .5, .9, 1.6], [420, 700, 860, 900, 480]), ((700, 1900, 1), (2400, 3900, .5))) * np.sin(np.pi * T(1.6) / 1.6) ** .4)]),
        "giggle": lambda: put(2, [(.05 + i * .19, voice(.14, 520 - i * 18, ((500, 1300, 1), (2300, 3600, .4))) * np.sin(np.pi * T(.14) / .14)) for i in range(7)]), "laugh": lambda: put(4, [(.1 + i * .5, voice(.42, 92 - i * 3, ((250, 700, 1), (900, 1500, .4))) * np.sin(np.pi * T(.42) / .42)) for i in range(7)]),
    }
    for n in names:
        if n not in S: print("no stand-in for", n); continue
        x = S[n](); x = np.asarray(x, float); x = x / max(1e-9, np.abs(x).max()) * .7; sf.write(f"audio/sfx/{n}.wav", x.astype(np.float32), SR); print(f"stand-in  {n:12s} {len(x) / SR:4.1f} s")


# ---------------------------------------------------------------- ElevenLabs
def api(names):
    key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("put your ElevenLabs key into the environment variable ELEVENLABS_API_KEY first"); url = os.environ.get("ELEVENLABS_URL", "https://api.elevenlabs.io") + "/v1/sound-generation?output_format=mp3_44100_128"
    for n in names:
        r = REC[n]; q = {"text": r["prompt"], "duration_seconds": r["seconds"], "loop": r.get("loop", False), "prompt_influence": .5 if r.get("loop") else .6, "model_id": "eleven_text_to_sound_v3"}
        try: b = urllib.request.urlopen(urllib.request.Request(url, json.dumps(q).encode(), {"xi-api-key": key, "Content-Type": "application/json"}), timeout=120).read()
        except urllib.error.HTTPError as e: sys.exit(f"{n}: ElevenLabs says {e.code} {e.read().decode(errors='replace')[:300]}\nstopped here, nothing is asked twice")
        open(f"audio/sfx/{n}.mp3", "wb").write(b); print(f"made      {n:12s} {len(b) // 1000} kB")
        if os.path.exists(f"audio/sfx/{n}.wav"): os.remove(f"audio/sfx/{n}.wav")  # the stand-in goes


def fetch(answer):
    left = []
    for g in json.load(open(answer, encoding="utf-8")).get("generations", []):
        n = next((k for k, r in REC.items() if g.get("prompt") and r["prompt"][:24] == g["prompt"][:24]), None); u = g.get("content_url")
        if not n: print("no name for:", g.get("prompt")); continue
        if g.get("status") != "completed" or not u: left.append(n); continue
        open(f"audio/sfx/{n}.mp3", "wb").write(urllib.request.urlopen(u, timeout=120).read()); print("fetched  ", n)
        if os.path.exists(f"audio/sfx/{n}.wav"): os.remove(f"audio/sfx/{n}.wav")
    print("not finished:", left or "none")


if __name__ == "__main__":
    yes = "--yes" in sys.argv; A = [a for a in sys.argv[1:] if a != "--yes"]; how, names = (A[0] if A else ""), A[1:]
    if how == "fetch" and names: fetch(names[0]); sys.exit()
    if how not in ("list", "free", "cost", "api"): sys.exit(__doc__)
    want = list(REC) if names == ["all"] else names or used(); odd = [n for n in want if n not in REC]
    if odd: print("not in recipes.json, make these yourself or add a prompt:", ", ".join(odd))
    want = [n for n in want if n in REC]
    if how == "list":
        for n in want: print(f"{'there    ' + have(n) if have(n) else 'MISSING'}  {n:12s} {REC[n]['seconds']:>2} s{' loop' if REC[n].get('loop') else ''}   {REC[n]['prompt']}")
    elif how == "free": free([n for n in want if not have(n)] or [])
    else:
        todo = [n for n in want if not (have(n) or "").endswith("mp3")]; sec = sum(REC[n]["seconds"] for n in todo); print(f"{len(todo)} sounds to make, {sec} seconds, about {sec * 40} ElevenLabs credits (40 for a second, December 2026)")
        if how == "api" and todo: api(todo) if yes else print("add --yes to make them:  python tools/make_sfx.py api", *names, "--yes")
