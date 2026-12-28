"""Free voices on your own computer (Kokoro-82M, Apache 2.0): every line of a part -> audio/lines/p1.00.wav, p1.01.wav ...

  pip install -r requirements-voice.txt
  python tools/voice_free.py download              once: the model (310 MB) and its voices (27 MB) into ~/.horror-shorts
  python tools/voice_free.py p1 [p2 ...] [--only 2,4]

Which voice speaks stands in series.json: "speakers": {"grandma": {"voice": "bf_emma", "speed": 0.85, "pitch": 0.94}}
English: am_onyx am_michael am_fenrir bm_george bm_lewis (men), af_nicole (whisper) af_bella bf_emma bf_isabella (women)
Hindi:   hm_omega hm_psi (men), hf_alpha hf_beta (women).      pitch below 1 is deeper and older, above 1 is a child
For a voice that really acts use ElevenLabs or a person: one file per line with the same names, everything else stays the same.
"""
import json, os, subprocess, sys, urllib.request
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KIT = os.environ.get("HORROR_SHORTS_KIT", os.path.join(os.path.expanduser("~"), ".horror-shorts")); URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FILES = [os.path.join(KIT, f) for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin")]


def download():
    os.makedirs(KIT, exist_ok=True)
    for f in FILES:
        if os.path.exists(f): print("there already:", f); continue
        print("downloading", os.path.basename(f), "..."); urllib.request.urlretrieve(URL + os.path.basename(f), f + ".part"); os.replace(f + ".part", f); print("  ", f, os.path.getsize(f) // 1000000, "MB")


def speak(parts, only):
    import soundfile as sf
    from kokoro_onnx import Kokoro
    if not all(map(os.path.exists, FILES)): sys.exit("the voice model is not here yet: python tools/voice_free.py download")
    S = json.load(open("series.json", encoding="utf-8")); K = Kokoro(*FILES); lang = {"en": "en-us", "hi": "hi"}.get(S.get("lang", "en")); names = K.get_voices(); os.makedirs("audio/lines", exist_ok=True)
    if not lang: sys.exit(f"Kokoro has no voice for \"{S['lang']}\" here: record the lines or use another voice tool")
    for p in parts:
        for i, x in enumerate(S["parts"][p]["lines"]):
            if "use" in x or (only and i not in only): continue
            w = S["speakers"].get(x["who"], {}); v = w.get("voice", "am_onyx" if lang == "en-us" else "hm_omega"); pitch = w.get("pitch", 1.0)
            if v not in names: sys.exit(f"no voice called {v}. There are: {', '.join(names)}")
            a, sr = K.create(x["text"].replace("…", ", ").replace("।", "."), voice=v, speed=w.get("speed", 1.0) / pitch, lang="en-gb" if v.startswith("b") else lang)
            f = f"audio/lines/{p}.{i:02d}.wav"; sf.write(f, a, sr)
            if abs(pitch - 1) > .005: t = f + ".wav"; subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f, "-af", f"asetrate={int(sr * pitch)},aresample={sr}", t], check=True); os.replace(t, f)
            print(f"{f}  {len(a) / sr / pitch:5.2f} s  {v:10s} {x['text']}")
    if os.path.exists("audio/times.json"): print("audio/times.json belongs to other recordings: delete it, the words are spaced by their length then")


if __name__ == "__main__":
    A = sys.argv[1:]; only = set()
    if "--only" in A: k = A.index("--only"); only = {int(n) for n in A[k + 1].split(",")}; del A[k:k + 2]
    if A == ["download"]: download()
    elif A: speak(A, only)
    else: print(__doc__)
