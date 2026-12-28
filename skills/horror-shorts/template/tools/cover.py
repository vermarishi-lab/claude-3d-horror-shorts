"""The covers of src/covers.js as finished pictures.

  python tools/cover.py p1v p1h        p1v -> out/covers/part_1.jpg (1080x1920)      p1h -> out/covers/film_1.jpg (1920x1080), the film that starts with part 1

Drawn in 4K and made smaller, so the edges are clean. Every picture stays below the 2 MB that YouTube takes from any account.
"""
import io, json, os, re, subprocess, sys
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FILMS = json.load(open("series.json", encoding="utf-8")).get("films") or []; os.makedirs("out/covers", exist_ok=True); fail = 0
for job in sys.argv[1:]:
    part, mode = re.fullmatch(r"(p\d+)([vh])", job).groups(); film = next((i + 1 for i, f in enumerate(FILMS) if f["parts"][0] == part), int(part[1:])); out = f"out/covers/part_{part[1:]}.jpg" if mode == "v" else f"out/covers/film_{film}.jpg"
    os.makedirs(f"build/{job}", exist_ok=True); png = f"build/{job}/cover.png"; r = subprocess.run(["node", "render.mjs", job, "poster", png], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode or not os.path.exists(png): print(f"{job}: no cover.", (re.findall(r"no cover for .*", r.stdout) or [(r.stdout + r.stderr).strip()[-300:]])[0]); fail = 1; continue
    im = Image.open(png).convert("RGB").resize((1080, 1920) if mode == "v" else (1920, 1080), Image.LANCZOS)
    for q in range(94, 60, -4):
        b = io.BytesIO(); im.save(b, "JPEG", quality=q, subsampling=0, optimize=True)
        if b.tell() < 1_950_000: break
    open(out, "wb").write(b.getvalue()); os.remove(png); print(f"{out}  {im.width}x{im.height}, {b.tell() / 1e6:.2f} MB")
sys.exit(fail)
