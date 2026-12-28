"""Small copy of a film or short that fits a phone message.   python tools/phone.py in.mp4 out.mp4 [width] [MB]"""
import json, os, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8"); src, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); w = int(sys.argv[3]) if len(sys.argv) > 3 else 854; mb = float(sys.argv[4]) if len(sys.argv) > 4 else 28.5
d = float(json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_format", "-of", "json", src], capture_output=True, text=True).stdout)["format"]["duration"]); a = 64; v = int(mb * 8000 / d - a - 6); log = out + ".pass"; os.makedirs(os.path.dirname(out), exist_ok=True)
for n in (1, 2):
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-hwaccel", "auto", "-i", src, "-vf", f"scale={w}:-2:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-b:v", f"{v}k", "-pass", str(n), "-passlogfile", log, "-pix_fmt", "yuv420p", *(["-an", "-f", "null", "-"] if n == 1 else ["-c:a", "aac", "-b:a", f"{a}k", "-movflags", "+faststart", out])], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode: sys.exit(r.stderr)
for x in (log + "-0.log", log + "-0.log.mbtree"):
    if os.path.exists(x): os.remove(x)
print(f"{out}: {os.path.getsize(out) / 1e6:.1f} MB, {v}k video")
