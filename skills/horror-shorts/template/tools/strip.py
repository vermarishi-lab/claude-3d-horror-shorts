"""A few stills side by side at a readable size, to compare or to look closely.

  python tools/strip.py stills strip.jpg name1,name2,name3 [height] [columns]     names = parts of file names
"""
import glob, sys
from PIL import Image

folder, out, keys = sys.argv[1], sys.argv[2], sys.argv[3].split(","); h = int(sys.argv[4]) if len(sys.argv) > 4 else 900; ims = []
for k in keys:
    f = sorted(glob.glob(f"{folder}/*{k}*"))
    if not f: print("missing", k); continue
    im = Image.open(f[0]).convert("RGB"); ims.append(im.resize((int(im.width * h / im.height), h), Image.LANCZOS))
if not ims: sys.exit("nothing to show")
cols = int(sys.argv[5]) if len(sys.argv) > 5 else len(ims); w = max(i.width for i in ims); S = Image.new("RGB", (w * cols, h * -(-len(ims) // cols)))
for n, i in enumerate(ims): S.paste(i, (n % cols * w, n // cols * h))
S.save(out, quality=90); print(out, S.size)
