"""Contact sheet of stills, so a whole part can be judged in one look.

  python tools/sheet.py stills sheet.jpg [cols] [width] [only]     only = parts of file names: a,b,c
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont



def font(size):
    for n in ("arial.ttf", "Arial.ttf", "DejaVuSans.ttf", "/System/Library/Fonts/Helvetica.ttc"):
        try: return ImageFont.truetype(n, size)
        except OSError: pass
    return ImageFont.load_default(size)


src, out = sys.argv[1:3]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6; w = int(sys.argv[4]) if len(sys.argv) > 4 else 330; only = sys.argv[5] if len(sys.argv) > 5 else ""
f = [x for x in sorted(glob.glob(f"{src}/t_*.jpg")) if any(o in x for o in only.split(","))]; I = [Image.open(p) for p in f]; h = w * I[0].height // I[0].width; S = Image.new("RGB", (cols * w, -(-len(f) // cols) * h)); d = ImageDraw.Draw(S); F = font(max(12, w // 16))
for i, (p, im) in enumerate(zip(f, I)):
    x, y = i % cols * w, i // cols * h; S.paste(im.resize((w, h), Image.LANCZOS), (x, y)); g = np.asarray(im.convert("L").resize((64, 64))); t = os.path.basename(p)[2:-4].lstrip("0"); d.text((x + 5, y + 3), f"{t}  {g.mean():.0f}", fill=(255, 235, 120), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
S.save(out, quality=88); print(out, len(f), "stills")
