"""Voice + sound effects -> build/<job>/mix.wav   (no music)

  python tools/mix.py p1v [p1h ...]          reads build/<job>/timing.json, shots.json, vo.wav and sound/<part>.txt

sound/p1.txt, one event per line:
  bed  <name> <from> <to> <dB> [in=1] [out=1] [lp=..] [rate=..]      a loop that lies under the scene (dB against the voice)
  hit  <when> <name> <dB> [options]                                  the loudest moment of the sound lands on <when>
  go   <when> <name> <dB> [options]                                  the sound begins at <when>
  options: rate=.8 (slower and deeper)  len=1.2 (stop after)  fade=.3  pan=-.5  lp=1200  hp=200  rev=.3 (room)  skip=1 (start inside the file)  duck (steps back under the voice)
<when>: 3.s 3.e (start, end of line 3)  3.w4 3.f4 (start, end of its 5th word)  @shot  @shot.e  @shot*.5 (half way through it)  12.5   each with +.2 or -.2 behind it
An event whose line or shot is not in this job is left out, so one file serves the short and the long film.
Sounds are audio/sfx/<name>.mp3 (or .wav, .ogg, .flac). A sound that is not there is left out and named at the end: python tools/make_sfx.py makes it.
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 48000; V = 0.115; CACHE = {}; MISSING = set()
FILE = lambda n: next((f for f in (f"audio/sfx/{n}.{e}" for e in ("mp3", "wav", "ogg", "flac")) if os.path.exists(f)), None)
db = lambda x: 20 * np.log10(max(1e-9, x)); lin = lambda d: 10 ** (d / 20)


def raw(name):
    if name not in CACHE:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", FILE(name), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True); CACHE[name] = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
    return CACHE[name]


def marks(name):  # where a sound begins and where it is loudest, in seconds
    a = raw(name).mean(1); h = 480; e = np.sqrt(np.mean(a[: len(a) // h * h].reshape(-1, h) ** 2, axis=1)); on = np.where(e > max(0.004, e.max() * 0.12))[0]; return {"start": float(on[0]) / 100 if len(on) else 0.0, "peakAt": float(e.argmax()) / 100}


def filt(a, lp=None, hp=None):
    for f, k in ((lp, "low"), (hp, "high")):
        if f: a = sosfilt(butter(2, f, k, fs=SR, output="sos"), a, axis=0)
    return a


def speed(a, r):
    if abs(r - 1) < .01: return a
    q = int(round(r * 100)); return resample_poly(a, 100, q, axis=0)


def loud(a, w=.1):  # loudest 100 ms
    n = int(w * SR); m = np.mean(a ** 2, axis=1); c = np.concatenate([[0], np.cumsum(m)]); n = min(n, len(m)); return float(np.sqrt(np.max(c[n:] - c[:-n]) / n))


_ir = None
def room(a, k):
    global _ir
    if _ir is None:
        r = np.random.default_rng(4); n = int(.9 * SR); t = np.arange(n) / SR; _ir = r.standard_normal((n, 2)) * np.exp(-t * 6.5)[:, None]; _ir[: int(.012 * SR)] = 0; _ir = filt(_ir, 4200, 180); _ir /= np.sqrt(np.sum(_ir ** 2) / 2)
    b = np.concatenate([a, np.zeros((len(_ir), 2))]); w = np.stack([fftconvolve(b[:, c], _ir[:, c])[: len(b)] for c in (0, 1)], 1); return b + w * k


def mix(job, quiet=False):
    d = f"build/{job}"; T = json.load(open(f"{d}/timing.json", encoding="utf-8")); shots = {s["name"]: s for s in json.load(open(f"{d}/shots.json", encoding="utf-8"))}; dur = T["duration"]; N = int(round(dur * SR)); part = T["part"]
    L = {l["i"]: l for l in T["lines"]}; W = {i: [w for w in T["words"] if w["i"] == i] for i in L}

    def when(x):
        m = re.fullmatch(r"(@[a-z0-9_]+(?:\.e|\*[\d.]+)?|\d+\.(?:s|e|[wf]-?\d+)|[\d.]+)([+-][\d.]+)?", x)
        if not m: raise SystemExit(f"{part}.txt: cannot read the time '{x}'")
        a, o = m.group(1), float(m.group(2) or 0)
        if a[0] == "@":
            n, e, k = re.fullmatch(r"@([a-z0-9_]+)(\.e)?(?:\*([\d.]+))?", a).groups()
            if n not in shots: return None
            s = shots[n]; return o + (s["end"] if e else s["start"] + (s["end"] - s["start"]) * float(k or 0))
        if re.fullmatch(r"\d+\.(s|e|[wf]-?\d+)", a):
            i, q = a.split(".", 1); i = int(i)
            if i not in L: return None
            if q in "se": return o + L[i][q]
            w = W[i]; n = int(q[1:]); return o + w[max(-len(w), min(n, len(w) - 1))]["s" if q[0] == "w" else "e"]
        return o + float(a)

    vo, _ = sf.read(f"{d}/vo.wav", dtype="float32"); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]; bed = np.zeros((N, 2)); fx = np.zeros((N, 2)); soft = np.zeros((N, 2)); log = []
    ev = [l.split("#")[0].split() for l in open(f"sound/{part}.txt", encoding="utf-8")]; ev = [e for e in ev if e]
    low = None if T["mode"] == "h" and T["film"]["place"] % 2 else next((l["s"] for l in T["lines"] if l["s"] > (14 if T["mode"] == "h" else 9.5)), None)
    if low: ev.append(["go", str(low - .05), "whoosh", "-19", "rate=1.25"])
    for c in T.get("cards", []): ev += [["hit", str(c["s"] + .25), "impact", "-3"], ["go", str(max(0, c["s"])), "rumble", "-14", f"len={c['e'] - c['s'] + .6:.2f}", "fade=.8"]]
    for e in ev:
        n = e[1] if e[0] == "bed" else e[2]
        if not FILE(n): MISSING.add(n); continue
        opt = dict(x.split("=") if "=" in x else (x, "1") for x in e[4 if e[0] != "bed" else 5:]); f = lambda k, v=None: float(opt[k]) if k in opt else v
        if e[0] == "bed":
            _, name, a, b, g = e[:5]; a, b = when(a), when(b)
            if a is None or b is None or b - a < .1: log.append((None, name, "left out")); continue
            s = raw(name); s = filt(speed(s, f("rate", 1)), f("lp"), f("hp")); s = s * V * lin(float(g)) / max(1e-6, np.sqrt(np.mean(s ** 2))); X = min(int(.6 * SR), len(s) // 3); n = int((b - a) * SR); o = np.zeros((n + X, 2)); p = 0; up = np.sqrt(np.linspace(0, 1, X))[:, None]
            while p < n:  # loop with a cross fade
                k = s.copy(); k[:X] *= up if p else 1; k[-X:] *= up[::-1]; m = min(len(k), len(o) - p); o[p:p + m] += k[:m]; p += len(k) - X
            o = o[:n]; i, u = int(min(f("in", .8), (b - a) / 2) * SR), int(min(f("out", .8), (b - a) / 2) * SR); o[:i] *= np.sin(np.linspace(0, np.pi / 2, i))[:, None]; o[n - u:] *= np.cos(np.linspace(0, np.pi / 2, u))[:, None]
            z = int(a * SR); cut = max(0, -z); o = o[cut:]; z += cut; m = min(len(o), N - z); bed[z:z + m] += o[:m]; log.append((a, name, f"bed to {b:.1f}")); continue
        verb, at, name, g = e[:4]; t = when(at)
        if t is None: log.append((None, name, "left out: " + at)); continue
        I = marks(name); r = f("rate", 1); a0 = I["start"] - .02 if "skip" not in opt else f("skip"); a0 = max(0, min(a0, I["peakAt"] - .05) if verb == "hit" and "skip" not in opt else a0); s = raw(name)[int(a0 * SR):]; s = filt(speed(s, r), f("lp"), f("hp")); s = s / max(1e-6, loud(s)) * V * lin(float(g))
        if "len" in opt: s = s[: int(f("len") * SR)]
        fo = min(len(s), int(f("fade", .06) * SR)); s = s.copy(); s[-fo:] *= np.linspace(1, 0, fo)[:, None]; fi = min(len(s), int(.004 * SR)); s[:fi] *= np.linspace(0, 1, fi)[:, None]
        if "rev" in opt: s = room(s, f("rev"))
        if "pan" in opt: p = (f("pan") + 1) * np.pi / 4; m = s.mean(1); s = np.stack([m * np.cos(p), m * np.sin(p)], 1) * 1.2 * .6 + s * .4
        s = np.tanh(s / .8) * .8; z = int((t - ((I["peakAt"] - a0) / r if verb == "hit" else 0)) * SR); cut = max(0, -z); s = s[cut:]; z += cut; m = min(len(s), N - z)
        if m > 0: (soft if "duck" in opt else fx)[z:z + m] += s[:m]; log.append((t, name, f"{g} dB"))
    # the beds step back while somebody speaks
    h = SR // 100; e = np.sqrt(np.mean(vo[: N // h * h].reshape(-1, h) ** 2, axis=1)); g = np.zeros(len(e)); c = 0
    for i, v in enumerate(np.clip(e / (V * .5), 0, 1)): c += (v - c) * (.25 if v > c else .025); g[i] = c
    g = np.interp(np.arange(N) / h, np.arange(len(g)), g)[:, None]; other = bed * (1 - .42 * g) + soft * (1 - .5 * g) + fx * (1 - .28 * g); o = other + vo[:, None]; F = int(.25 * SR)
    if T["mode"] == "v" or T["film"]["last"]: o[-F:] *= np.linspace(1, 0, F)[:, None]
    sf.write(f"{d}/pre.wav", o.astype(np.float32), SR, subtype="FLOAT"); gain = 0
    ff = lambda *a: subprocess.run(["ffmpeg", "-hide_banner", "-y", *a], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr; meas = lambda s: (float(re.findall(r"I:\s+(-?[\d.]+) LUFS", s)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", s)[-1]))
    for _ in range(4):  # gain into a limiter until the target is really met; no pumping
        I, tp = meas(ff("-i", f"{d}/pre.wav", "-af", f"volume={gain:.2f}dB,acompressor=threshold=-16dB:ratio=2.2:attack=12:release=180,alimiter=limit=0.78:attack=3:release=70:level=false,aresample=192000,alimiter=limit=0.80:level=false,aresample=48000,ebur128=peak=true", "-c:a", "pcm_s24le", f"{d}/mix.wav"))
        if abs(I + 14) < .15: break
        gain += -14 - I
    os.remove(f"{d}/pre.wav"); bad = [l for l in log if l[0] is None]
    if not quiet:
        for t, n, w in sorted((x for x in log if x[0] is not None), key=lambda x: x[0]): print(f"  {t:7.2f} {n:12s} {w}")
    for _, n, w in bad: print("  --", n, w)
    m = other.mean(1); weak = []
    for i, l in L.items():
        a, b = int(l["s"] * SR), int(l["e"] * SR); x = db(np.sqrt(np.mean(vo[a:b] ** 2))) - db(np.sqrt(np.mean(m[a:b] ** 2)));  weak += [f"{i} ({x:.0f} dB)"] if x < 9 else []
    print(f"{job}: {len(log) - len(bad)} sounds, {I:.1f} LUFS, true peak {tp:.1f} dB" + (f"; voice close to the effects in line {', '.join(weak)}" if weak else "; the voice is clear in every line"))


if __name__ == "__main__":
    for j in sys.argv[1:]:
        if j != "-q": mix(j, "-q" in sys.argv)
    if MISSING: print("NOT IN audio/sfx, left out:", ", ".join(sorted(MISSING)), "\n  python tools/make_sfx.py free   makes simple stand-ins,   python tools/make_sfx.py list   shows the ElevenLabs prompts")
