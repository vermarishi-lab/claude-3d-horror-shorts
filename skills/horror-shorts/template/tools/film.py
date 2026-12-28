"""Joins finished landscape chapters into one long film, without a gap in the picture or in the sound.

  python tools/film.py 1                                      the first film of "films" in series.json -> out/films/film_1.mp4
  python tools/film.py film_1 out.mp4 p1h p2h p3h p4h         the same, everything named

Needs build/<job>/silent.mp4 (render_all.mjs) and build/<job>/mix.wav (mix.py) of every chapter.
Writes the film, build/<name>.json (chapter times for the description) and build/<name>.jpg (contact sheet), and checks the result.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SER = json.load(open("series.json", encoding="utf-8"))
if len(sys.argv) == 2: name = "film_" + sys.argv[1]; out = f"out/films/{name}.mp4"; jobs = [p + "h" for p in SER["films"][int(sys.argv[1]) - 1]["parts"]]
else: name, out, jobs = sys.argv[1], sys.argv[2], sys.argv[3:]
run = lambda *a: subprocess.run(a, capture_output=True, text=True, encoding="utf-8", errors="replace"); FPS = 30
titles = {k: v["title"] for k, v in SER["parts"].items()}
frames, chapters, at = [], [], 0.0
for j in jobs:
    T = json.load(open(f"build/{j}/timing.json", encoding="utf-8")); want = int(T["duration"] * FPS + 1e-6)
    n = int(re.sub(r"\D", "", run("ffprobe", "-v", "error", "-select_streams", "v", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f"build/{j}/silent.mp4").stdout) or 0)
    if abs(n - want) > 1: sys.exit(f"{j}: silent.mp4 has {n} frames, expected {want}. Render it again.")
    frames.append(n); s = int(at); chapters.append({"job": j, "start": at, "stamp": f"{s // 60}:{s % 60:02d}", "title": titles[j[:-1]]}); at += n / FPS
open(f"build/{name}.txt", "w", encoding="ascii", newline="\n").write("\n".join(f"file '{j}/silent.mp4'" for j in jobs)); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
snd = [x for j in jobs for x in ("-i", f"build/{j}/mix.wav")]; f = ";".join(f"[{i + 1}:a]aresample=48000,apad,atrim=end_sample={n * 48000 // FPS},asetpts=N/SR/TB[a{i}]" for i, n in enumerate(frames)) + ";" + "".join(f"[a{i}]" for i in range(len(jobs))) + f"concat=n={len(jobs)}:v=0:a=1,alimiter=limit=0.70:attack=1:release=60:level=disabled[a]"  # AAC adds up to 2 dB to the hardest hits: keep room for it
r = run("ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", f"build/{name}.txt", *snd, "-filter_complex", f, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out)
if r.returncode: sys.exit(r.stderr)
json.dump({"name": name, "duration": at, "chapters": chapters}, open(f"build/{name}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
p = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", out).stdout); v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = next(s for s in p["streams"] if s["codec_type"] == "audio")
print(f"{out}: {v['width']}x{v['height']} {v['r_frame_rate']} fps, picture {float(v['duration']):.2f} s, sound {float(a['duration']):.2f} s (planned {at:.2f}), {int(v['nb_frames'])} frames (planned {sum(frames)}), {os.path.getsize(out) / 1e6:.0f} MB")
with ThreadPoolExecutor(2) as ex:  # picture (with the contact sheet) and sound at the same time
    f = f"[0:v]scale=240:-2,split=2[x][y];[x]blackdetect=d=0.3:pix_th=0.05,freezedetect=n=-62dB:d=0.8[c];[y]fps={72 / at:.5f},tile=8x9[s]"
    q = "".join(r.stderr for r in ex.map(lambda a: run("ffmpeg", "-y", "-hwaccel", "auto", "-i", out, *a), [("-filter_complex", f, "-map", "[c]", "-f", "null", "-", "-map", "[s]", "-frames:v", "1", "-q:v", "3", f"build/{name}.jpg"), ("-vn", "-af", "ebur128=peak=true,silencedetect=n=-50dB:d=0.5", "-f", "null", "-")]))
for k in re.findall(r"(black_start.*|freeze_start.*|freeze_duration.*|silence_start.*|silence_end.*)", q): print("CHECK", k)
print("loudness", re.findall(r"I:\s+(-?[\d.]+) LUFS", q)[-1], "LUFS, true peak", re.findall(r"Peak:\s+(-?[\d.]+) dBFS", q)[-1], "dBFS")
for c in chapters: print(c["stamp"], c["title"])
