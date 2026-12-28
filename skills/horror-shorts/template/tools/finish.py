"""Puts the mix under the picture and checks the result.

  python tools/finish.py p1v out.mp4        build/<job>/silent.mp4 + build/<job>/mix.wav -> out.mp4, contact sheet build/<job>/sheet.jpg
"""
import json, os, re, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); job, out = sys.argv[1:3]; d = f"build/{job}"
run = lambda *a: subprocess.run(a, capture_output=True, text=True, encoding="utf-8", errors="replace"); T = json.load(open(f"{d}/timing.json", encoding="utf-8")); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
r = run("ffmpeg", "-y", "-v", "error", "-i", f"{d}/silent.mp4", "-i", f"{d}/mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", out)
if r.returncode: print(r.stderr); sys.exit(1)
p = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", out).stdout); v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = next(s for s in p["streams"] if s["codec_type"] == "audio"); L = float(p["format"]["duration"])
print(f"{out}: {v['width']}x{v['height']} {v['r_frame_rate']} fps, picture {float(v['duration']):.2f} s, sound {float(a['duration']):.2f} s (planned {T['duration']}), {os.path.getsize(out) / 1e6:.1f} MB")
q = run("ffmpeg", "-hwaccel", "auto", "-i", out, "-vf", "scale=270:-2,blackdetect=d=0.3:pix_th=0.05,freezedetect=n=-62dB:d=0.8", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
for k in re.findall(r"(black_start.*|freeze_start.*|freeze_duration.*)", q): print("CHECK", k)
print("loudness", re.findall(r"I:\s+(-?[\d.]+) LUFS", q)[-1], "LUFS, true peak", re.findall(r"Peak:\s+(-?[\d.]+) dBFS", q)[-1], "dBFS")
c, w = (10, 200) if v["width"] < v["height"] else (6, 330); n = c * 5; run("ffmpeg", "-y", "-v", "error", "-i", out, "-vf", f"fps={n / L:.5f},scale={w}:-2,tile={c}x5", "-frames:v", "1", "-q:v", "3", f"{d}/sheet.jpg"); print(f"{d}/sheet.jpg")
