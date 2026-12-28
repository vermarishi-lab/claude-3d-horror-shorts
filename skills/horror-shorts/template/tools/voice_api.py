"""ElevenLabs voices with your own key, one call per line: audio/lines/p1.00.wav, p1.01.wav ... and the exact time of every word. Needs no Whisper and no graphics card.

  python tools/voice_api.py voices [word ...]     the voices of your account to choose from: name, id, description
  python tools/voice_api.py cost p1 [p2 ...]      how many characters that would be. Asks nobody, costs nothing
  python tools/voice_api.py p1 [p2 ...] --yes     speaks every line that has no file yet, so nothing is paid for twice. Without --yes it only counts
  python tools/voice_api.py p1 --only 2,4 --yes   speaks these lines again

The key is read from the environment variable ELEVENLABS_API_KEY and is never written anywhere.
Who speaks stands in series.json: "speakers": {"grandma": {"voice_id": "...", "settings": {"stability": 0.4, "speed": 0.95}}}   (settings may be left out)
Another model than eleven_v4: "voice_model" at the top of series.json. How a line is acted goes into its key "say": "[whispers] Whatever you hear… never move the salt."
"""
import base64, json, os, subprocess, sys, urllib.error, urllib.parse, urllib.request
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SER = json.load(open("series.json", encoding="utf-8")); URL = os.environ.get("ELEVENLABS_URL", "https://api.elevenlabs.io"); MODEL = SER.get("voice_model", "eleven_v4")


def ask(path, body=None):
    key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("put your ElevenLabs key into the environment variable ELEVENLABS_API_KEY first")
    try: return json.load(urllib.request.urlopen(urllib.request.Request(URL + path, json.dumps(body).encode() if body else None, {"xi-api-key": key, "Content-Type": "application/json"}), timeout=180))
    except urllib.error.HTTPError as e: sys.exit(f"ElevenLabs says {e.code}: {e.read().decode(errors='replace')[:400]}\nstopped here, nothing is asked twice")


def word_times(al, n):  # letters with their times -> words with their times. What stands in [brackets] is acting, not a word
    out, w, tag = [], None, False
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        tag = tag or c == "["
        if tag or c.isspace(): out += [w] if w else []; w = None
        else: w = [a if w is None else w[0], b]
        tag = tag and c != "]"
    out += [w] if w else []; return [[round(a, 3), round(b, 3)] for a, b in out] if len(out) == n else None


def lines(parts, only=None):  # what has to be spoken: no line that borrows the voice of another one
    for p in parts:
        if p not in SER["parts"]: sys.exit(f"there is no part {p} in series.json")
        for i, x in enumerate(SER["parts"][p]["lines"]):
            f = f"audio/lines/{p}.{i:02d}.wav"
            if "use" not in x and (i in only if only else not os.path.exists(f)): yield f"{p}.{i}", f, x


def speak(todo):
    os.makedirs("audio/lines", exist_ok=True); T = json.load(open("audio/times.json")) if os.path.exists("audio/times.json") else {}
    for k, f, x in todo:
        who = SER["speakers"][x["who"]]; vid = who.get("voice_id") or sys.exit(f"speaker \"{x['who']}\" has no \"voice_id\" in series.json. Choose one:  python tools/voice_api.py voices")
        q = {"text": x.get("say", x["text"]), "model_id": MODEL, **({"voice_settings": who["settings"]} if who.get("settings") else {}), **({"language_code": SER["lang"]} if SER.get("lang") and "multilingual_v2" not in MODEL else {})}
        r = ask(f"/v1/text-to-speech/{urllib.parse.quote(vid)}/with-timestamps?output_format=mp3_44100_128", q)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "-", "-ac", "1", "-ar", "48000", f], input=base64.b64decode(r["audio_base64"]), check=True)
        t = word_times(r["alignment"], len(x["text"].split())) if r.get("alignment") else None; T.pop(k, None)
        if t: T[k] = t
        json.dump(T, open("audio/times.json", "w")); print(f"{f}   {len(q['text']):4d} characters  {x['who']:10s} {'' if t else '(no word times) '}{x['text']}")


if __name__ == "__main__":
    yes = "--yes" in sys.argv; A = [a for a in sys.argv[1:] if a != "--yes"]; only = set(map(int, A.pop(A.index("--only") + 1).split(","))) if "--only" in A else None; A = [a for a in A if a != "--only"]
    if not A: sys.exit(__doc__)
    if A[0] == "voices":
        for v in ask("/v1/voices")["voices"]:
            s = f"{v['voice_id']}  {v['name']:44.44s} {', '.join(str(x) for x in (v.get('labels') or {}).values())}"
            if all(w.lower() in s.lower() for w in A[1:]): print(s)
    elif A[0] == "cost":
        n = [(x["who"], len(x.get("say", x["text"]))) for _, _, x in lines(A[1:], only)]
        for w in sorted({w for w, _ in n}): print(f"{w:12s} {sum(1 for a, _ in n if a == w):3d} lines {sum(c for a, c in n if a == w):6d} characters")
        print(f"together     {len(n):3d} lines {sum(c for _, c in n):6d} characters with {MODEL}")
    else:
        todo = list(lines(A, only)); print(f"{len(todo)} lines to speak, {sum(len(x.get('say', x['text'])) for _, _, x in todo)} characters with {MODEL}")
        if todo: speak(todo) if yes else print("add --yes to make them:  python tools/voice_api.py", *A, *(["--only", ",".join(map(str, sorted(only)))] if only else []), "--yes")
