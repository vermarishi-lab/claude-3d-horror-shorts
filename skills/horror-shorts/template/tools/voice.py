"""Cuts long ElevenLabs takes into one file per script line and checks every line with Whisper.

  python tools/voice.py text me_p1 grandma ...  the words of a take, to put the acting in and give to ElevenLabs
  python tools/voice.py cut me_p1 grandma ...   audio/takes/<name>.mp3 -> audio/lines/p1.00.wav ... + audio/times.json
  python tools/voice.py check [p1 p2 ...]         what does Whisper hear in each cut line?
  python tools/voice.py final p1v [p1h ...]       is every word still heard in the finished mix (build/<job>/mix.wav)?

Take names: me_p1, me_p2 ... = the lines of speaker "me" in that part; grandma, mother ... = all lines of that speaker, part after part.
A take may also be a repair: "grandma+2" holds only the lines listed in audio/takes/<name>.txt (one id per line, e.g. p4.7).
One file per line needs none of this: save them as audio/lines/p1.00.wav, p1.01.wav ... and go on with plan.py.
Needs torch, transformers and accelerate (requirements-whisper.txt). The first run downloads Whisper large-v3-turbo, about 1.6 GB.
"""
import difflib, json, os, re, subprocess, sys, unicodedata
sys.stdout.reconfigure(encoding="utf-8")
import numpy as np, soundfile as sf

SR = 48000; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
SER = json.load(open("series.json", encoding="utf-8")); S = SER["parts"]; LANG = {"hi": "hindi", "en": "english", "ur": "urdu", "bn": "bengali", "ta": "tamil", "te": "telugu", "mr": "marathi", "es": "spanish", "pt": "portuguese", "id": "indonesian"}.get(SER.get("lang", "en"), SER.get("lang")); TXT = {f"{p}.{i}": x for p, q in S.items() for i, x in enumerate(q["lines"])}
norm = lambda s: "".join(c for c in unicodedata.normalize("NFD", s).lower().replace("\u093c", "").replace("\u0901", "\u0902") if unicodedata.category(c)[0] in "LMN")  # letters, vowel signs and digits; no nukta, one kind of nasal sign
pcm = lambda f, sr: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
fid = lambda k: "%s.%02d" % (k.split(".")[0], int(k.split(".")[1]))
asr = None
if sys.argv[1:2] != ["text"]:
    import torch
    from transformers import pipeline
    gpu = torch.cuda.is_available(); asr = pipeline("automatic-speech-recognition", model=os.environ.get("REEL_WHISPER", "openai/whisper-large-v3-turbo"), dtype=torch.float16 if gpu else torch.float32, device="cuda" if gpu else "cpu")


def ids(name):
    t = f"audio/takes/{name}.txt"
    if os.path.exists(t): return [x.strip() for x in open(t, encoding="utf-8") if x.strip()]
    who, _, part = name.partition("_"); return [k for k, x in TXT.items() if x["who"] == who and "use" not in x and (not part or k.split(".")[0] == part)]


def text(name):
    K = ids(name); q = [TXT[k].get("say", TXT[k]["text"]) for k in K]; print(f"\n=== {name}: {len(K)} lines, {sum(map(len, q))} characters\n" + " [long pause]\n\n".join(q))


def cut(name):
    K = ids(name); L = [TXT[k]["text"] for k in K]; n = len(L); f = next(f"audio/takes/{name}.{e}" for e in ("mp3", "wav") if os.path.exists(f"audio/takes/{name}.{e}")); a = pcm(f, SR)
    W = asr({"raw": pcm(f, 16000), "sampling_rate": 16000}, return_timestamps="word", generate_kwargs={"language": LANG, "task": "transcribe"})["chunks"]
    want = [(c, i) for i, x in enumerate(L) for c in norm(x)]; got = [(c, k) for k, w in enumerate(W) for c in norm(w["text"])]; vote = [dict() for _ in W]
    M = difflib.SequenceMatcher(None, "".join(c for c, _ in want), "".join(c for c, _ in got), autojunk=False).get_matching_blocks()
    for x, y, m in M:
        for q in range(m): d = vote[got[y + q][1]]; i = want[x + q][1]; d[i] = d.get(i, 0) + 1
    line = [max(d, key=d.get) if d else None for d in vote]; T = lambda k, e: W[k]["timestamp"][e] if W[k]["timestamp"][e] is not None else len(a) / SR
    h = SR // 100; env = np.sqrt(np.mean(a[: len(a) // h * h].reshape(-1, h) ** 2, axis=1)); loud = np.where(env > max(0.0025, np.percentile(env, 95) * 0.035))[0]
    t0, t1 = loud[0] / 100, (loud[-1] + 1) / 100; sil = [(x / 100, y / 100) for x, y in zip(loud[:-1] + 1, loud[1:]) if y - x >= 5]; A, E, bad = [t0], [], []
    for i in range(n - 1):
        p = [k for k, l in enumerate(line) if l == i]; q = [k for k, l in enumerate(line) if l == i + 1]
        if not p or not q: bad.append(f"{K[i if not p else i + 1]} was not heard"); p = p or [max(0, (q or [1])[0] - 1)]; q = q or [min(len(W) - 1, p[-1] + 1)]
        lo, hi = T(p[-1], 0) + 0.08, T(q[0], 1) - 0.05; c = [z for z in sil if z[1] > lo and z[0] < hi]; mid = (T(p[-1], 1) + T(q[0], 0)) / 2
        if not c: bad.append(f"no silence between {K[i]} and {K[i + 1]} ({lo:.2f}-{hi:.2f})"); c = [(mid, mid)]
        z = max(c, key=lambda z: (z[1] - z[0]) - 0.6 * abs((z[0] + z[1]) / 2 - mid)); E.append(z[0]); A.append(z[1])
    E.append(t1); os.makedirs("audio/lines", exist_ok=True); times = json.load(open("audio/times.json")) if os.path.exists("audio/times.json") else {}; hit = {}
    for x, y, m in M:
        for q in range(m): k = got[y + q][1]; b = next(z for z in range(len(got)) if got[z][1] == k); c = sum(1 for g in got if g[1] == k); hit[x + q] = (T(k, 0) + (T(k, 1) - T(k, 0)) * (y + q - b) / c, T(k, 0) + (T(k, 1) - T(k, 0)) * (y + q - b + 1) / c)
    pos = 0; print(f"\n{name}: {len(a) / SR:.1f} s, {n} lines")
    for i, k in enumerate(K):
        s, e = max(0, A[i] - 0.05), min(len(a) / SR, E[i] + 0.14); sf.write(f"audio/lines/{fid(k)}.wav", a[int(s * SR): int(e * SR)], SR); w8 = []
        for w in L[i].split(): z = [hit[p] for p in range(pos, pos + len(norm(w))) if p in hit]; pos += len(norm(w)); w8.append([round(z[0][0] - s, 3), round(z[-1][1] - s, 3)] if z else None)
        times[k] = w8; print(f"  {k:6s} {A[i]:7.2f}-{E[i]:7.2f} {E[i] - A[i]:5.2f}s {len(L[i].split()) / max(.1, E[i] - A[i]):4.1f} w/s  {L[i]}")
    json.dump(times, open("audio/times.json", "w")); [print("  PROBLEM", b) for b in bad]


def check(parts):
    low = []
    for k, x in TXT.items():
        if "use" in x or (parts and k.split(".")[0] not in parts): continue
        f = f"audio/lines/{fid(k)}.wav"
        if not os.path.exists(f): print("missing", k); continue
        r = asr({"raw": pcm(f, 16000), "sampling_rate": 16000}, generate_kwargs={"language": LANG, "task": "transcribe", "condition_on_prev_tokens": False})["text"]; q = difflib.SequenceMatcher(None, norm(x["text"]), norm(r)).ratio()
        if q < .8: low.append(k)
        print(f"{k:6s} {q:.2f} {'ok   ' if q >= .8 else 'CHECK'} {x['text']}" + ("" if q >= .93 else f"\n                 heard: {r.strip()}"))
    print("\nlisten again:", low or "nothing")


def final(job):  # the words of the mix against the words of the script, line by line
    T = json.load(open(f"build/{job}/timing.json", encoding="utf-8")); a = pcm(f"build/{job}/mix.wav", 16000); low = []
    for l in T["lines"]:
        w = " ".join(x["w"] for x in T["words"] if x["i"] == l["i"]); r = asr({"raw": a[int(max(0, l["s"] - .15) * 16000): int((l["e"] + .2) * 16000)], "sampling_rate": 16000}, generate_kwargs={"language": LANG, "task": "transcribe", "condition_on_prev_tokens": False})["text"]; q = difflib.SequenceMatcher(None, norm(w), norm(r)).ratio()
        if q < .75: low.append(l["id"]); print(f"  {l['id']:6s} {q:.2f} {w}\n              heard: {r.strip()}")
    print(f"{job}: {len(T['lines']) - len(low)} of {len(T['lines'])} lines understood in the mix" + (f", listen to {', '.join(low)}" if low else ""))


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    if sys.argv[1] == "cut": [cut(n) for n in sys.argv[2:]]
    elif sys.argv[1] == "text": [text(n) for n in sys.argv[2:]]
    elif sys.argv[1] == "final": [final(j) for j in sys.argv[2:]]
    else: check(sys.argv[2:])
