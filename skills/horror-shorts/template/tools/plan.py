"""series.json + audio/lines -> build/<job>/timing.json and vo.wav

  python tools/plan.py p1v p1h ...        v = vertical short (with the follow line), h = chapter of the landscape film (without it)

A line of the landscape version may ask for a title card after it ("hcard": seconds). Chapters start with a card of LEADH seconds.
Which parts make a film, its title and its closing line stand in series.json: "films": [{"parts": ["p1", "p2"], "title": "...", "outro": "x1"}]
A line without a recorded voice gets a hum of the right length, so the shots can be drafted before any credits are spent.
Voices: every line is trimmed, set to the same loudness, gets the sound of its speaker and keeps its own gap.
A speaker in series.json may carry "fx" (a name from FX below) and "gain" (1 = normal); one line may carry its own "fx".
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 48000; LEADH = 2.6
FX = {  # how a voice sounds in the story. Only the first layer carries the words, everything added is cut above 400 to 900 Hz, so a ghost stays understandable
    "drowned": "[0:a]aresample=48000,asplit=3[a][b][c];[b]asetrate=42000,aresample=48000,atempo=1.142857,volume=0.55[d];[c]lowpass=f=900,adelay=26,volume=0.40[e];[a][d][e]amix=inputs=3:normalize=0,highpass=f=90,aecho=0.8:0.45:58|117|203:0.30|0.20|0.12[o]",  # water in the chest
    "drowned_soft": "[0:a]aresample=48000,asplit=2[a][b];[b]asetrate=42000,aresample=48000,atempo=1.142857,lowpass=f=700,volume=0.45[d];[a][d]amix=inputs=2:normalize=0,highpass=f=80,aecho=0.8:0.35:70|150:0.10|0.06[o]",  # the same for a line of two or three words
    "demon": "[0:a]aresample=48000,asplit=4[a][b][c][w];[b]asetrate=36000,aresample=48000,atempo=1.3333,lowpass=f=700,volume=0.80[d];[c]asetrate=30000,aresample=48000,atempo=1.6,lowpass=f=420,volume=0.70[e];[w]adelay=95,highpass=f=2500,volume=0.12[x];[a]volume=1.15[p];[p][d][e][x]amix=inputs=4:normalize=0,aecho=0.8:0.55:150|310|520:0.16|0.11|0.07[o]",  # old and huge
    "echo": "[0:a]aresample=48000,highpass=f=260,lowpass=f=3400,aecho=0.8:0.7:160|330|520:0.42|0.30|0.20[o]",  # remembered words
    "door": "[0:a]aresample=48000,lowpass=f=2400,highpass=f=140,aecho=0.8:0.4:40|85:0.25|0.15[o]",  # from another room
}
fid = lambda k: "%s.%02d" % (k.split(".")[0], int(k.split(".")[1]))
SER = json.load(open("series.json", encoding="utf-8")); P = SER["parts"]; WHO = SER["speakers"]; TIMES = json.load(open("audio/times.json")) if os.path.exists("audio/times.json") else {}; DRAFT = set(); IDS = {x["id"]: f"{p}.{i}" for p, q in P.items() for i, x in enumerate(q["lines"]) if "id" in x}


def film_of(part):
    F = SER.get("films") or [{"parts": [k for k in P if re.fullmatch(r"p\d+", k)]}]; f = next((f for f in F if part in f["parts"]), {"parts": [part]}); n = f["parts"].index(part)
    return {"title": f.get("title", ""), "place": n, "first": n == 0, "last": n == len(f["parts"]) - 1, "outro": f.get("outro")}


def load(p, fx=None):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, *(["-filter_complex", FX[fx], "-map", "[o]"] if fx else []), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).copy()


def voice(src, text):  # the recorded line, or a hum of the right length while there is no voice yet
    f = f"audio/lines/{fid(src)}.wav"
    if os.path.exists(f): return load(f)
    DRAFT.add(src); t = np.arange(int(len(text.split()) / 2.4 * SR)) / SR; return (.05 * np.sin(t * 2 * np.pi * 110) * np.clip(np.sin(t * 2 * np.pi * 2.4), .15, 1)).astype(np.float32)


def level(a):  # loudness of the voiced part
    h = 480; e = np.sqrt(np.mean(a[: len(a) // h * h].reshape(-1, h) ** 2, axis=1)); return float(np.sqrt(np.mean(e[e > np.percentile(e, 95) * 0.15] ** 2)))


def words(W, heard, t, d, cut):  # exact times where Whisper heard the word, shared out by letters in between
    n = np.array([max(2, len(w)) + (4 if "…" in w or "," in w else 0) for w in W], float); E = t + np.concatenate([[0], np.cumsum(n)]) / n.sum() * d
    fix = [(k, t + h[0] - cut, t + h[1] - cut) for k, h in enumerate(heard or []) if h] if heard and len(heard) == len(W) else []
    if fix:
        X = [0] + [x for k, _, _ in fix for x in (k + .001, k + .999)] + [len(W)]; Y = [t] + [y for _, s, e in fix for y in (s, max(s + .05, e))] + [max(fix[-1][2] + .05, t if fix[-1][0] == len(W) - 1 else t + d)]; Y = np.maximum.accumulate(Y)
        st, en = np.interp(np.arange(len(W)), X, Y), np.interp(np.arange(len(W)) + .999, X, Y); E = np.maximum.accumulate(np.append(np.maximum(st, t), min(t + d, en[-1])))
    return E


def plan(job):
    part, mode = re.fullmatch(r"(p\d+)([vh])", job).groups(); F = film_of(part); L = [(f"{part}.{i}", x) for i, x in enumerate(P[part]["lines"]) if mode == "v" or not x.get("cta") or x.get("keep")]
    if mode == "h" and F["last"] and F["outro"]: L += [(f'{F["outro"]}.{i}', x) for i, x in enumerate(P[F["outro"]]["lines"])]
    first, last = F["first"], F["last"]; cards = []; t = 0.10
    if mode == "h" and not first: cards.append({"s": 0, "e": LEADH - 0.25, "kind": "chapter"}); t = LEADH
    lines, W, buf = [], [], []
    for i, (k, x) in enumerate(L):
        src = x.get("use", k); src = IDS.get(src, src); who = x["who"]; fx = "echo" if x.get("echo") else x.get("fx") or WHO.get(who, {}).get("fx")
        raw = voice(src, x["text"]); fx = None if src in DRAFT else fx; q = np.where(np.abs(raw) > max(0.006, np.abs(raw).max() * 0.02))[0]; a0, a1 = max(0, q[0] - int(.03 * SR)), min(len(raw), q[-1] + int(.10 * SR)); d = (a1 - a0) / SR
        seg = load(f"audio/lines/{fid(src)}.wav", fx)[a0:] if fx else raw[a0:a1]; g = WHO.get(who, {}).get("gain", 1.0) * 0.115 / max(1e-4, level(raw[a0:a1]) if not fx else level(seg)); seg = np.tanh(seg * g * 1.05) / 1.05; buf.append((t, seg))
        E = words(x["text"].split(), TIMES.get(src), t, d, a0 / SR); lines.append({"i": i, "id": k, "who": who, "s": round(t, 3), "e": round(t + d, 3)}); W += [{"i": i, "w": w, "s": round(float(E[n]), 3), "e": round(float(E[n + 1]), 3)} for n, w in enumerate(x["text"].split())]
        t += d + x.get("gap", .25)
        if mode == "h" and x.get("hcard"): cards.append({"s": round(t - .15, 3), "e": round(t + x["hcard"] - .15, 3), "kind": "title"}); t += x["hcard"]
    end = 0.9 if mode == "v" else 9.0 if last else 0.4; dur = round(t + end, 2); n = int(dur * SR); vo = np.zeros(n + 4 * SR, np.float32); mouth = np.zeros(n + 4 * SR, np.float32)
    for s, seg in buf: p = int(s * SR); vo[p:p + len(seg)] += seg; mouth[p:p + len(seg)] += seg / max(1e-6, np.abs(seg).max())
    h = SR // 30; e = np.sqrt(np.mean(mouth[: n // h * h].reshape(-1, h) ** 2, axis=1)); e = np.convolve(e, [.25, .5, .25], "same"); env = [round(float(v), 2) for v in np.clip(e / max(1e-6, np.percentile(e[e > .01], 90)), 0, 1)]
    os.makedirs(f"build/{job}", exist_ok=True); sf.write(f"build/{job}/vo.wav", vo[:n], SR); json.dump({"job": job, "part": part, "mode": mode, "film": F, "draft": any(IDS.get(u, u) in DRAFT for u in (x.get("use", k) for k, x in L)), "duration": dur, "endSec": end, "cards": cards, "lines": lines, "words": W, "env": env}, open(f"build/{job}/timing.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if "-q" not in sys.argv:
        for l, (_, x) in zip(lines, L): print(f"{l['i']:2d} {l['s']:7.2f}-{l['e']:7.2f} {l['who']:8s} {x['text']}")
    print(f"{job}: {dur} s, {len(lines)} lines, {len(W) / sum(l['e'] - l['s'] for l in lines):.2f} words/s")


if __name__ == "__main__":
    for j in sys.argv[1:]:
        if j != "-q": plan(j)
    if DRAFT: print("DRAFT, a hum stands in for the voice of", len(DRAFT), "lines:", ", ".join(sorted(DRAFT, key=lambda k: (k.split(".")[0], int(k.split(".")[1])))))
