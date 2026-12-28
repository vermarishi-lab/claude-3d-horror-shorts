"""Measures every sound in audio/sfx (start, loudest moment, length, level, brightness) and draws all spectrograms on one sheet, for whoever cannot listen.
Judge by it: does a single sound start late, is a loop even from end to end (join near 0), is a deep sound really dark.

  python tools/sfx_sheet.py [out.jpg] [name ...]
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SR = 48000; EXT = ("mp3", "wav", "ogg", "flac")
pcm = lambda f: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()


def look(n):
    a = pcm(next(f"audio/sfx/{n}.{e}" for e in EXT if os.path.exists(f"audio/sfx/{n}.{e}"))); h = 480; e = np.sqrt(np.mean(a[: len(a) // h * h].reshape(-1, h) ** 2, axis=1)); pk = float(np.abs(a).max()); on = np.where(e > max(0.004, e.max() * 0.12))[0]; loud = e[e > e.max() * 0.1]
    w = 2048; k = max(1, (len(a) - w) // 300); fr = np.stack([a[i:i + w] * np.hanning(w) for i in range(0, max(1, len(a) - w), k)][:300]); S = np.abs(np.fft.rfft(fr, axis=1)); f = np.fft.rfftfreq(w, 1 / SR); cen = float((S.mean(0) * f).sum() / max(1e-9, S.mean(0).sum()))
    fq = np.geomspace(40, 16000, 110); M = np.stack([S[:, min(len(f) - 1, int(x / SR * w))] for x in fq], 1); D = np.clip((20 * np.log10(M + 1e-4) + 45) / 85, 0, 1); im = Image.fromarray((np.flipud(D.T) * 255).astype(np.uint8)).resize((300, 110))
    # does a loop join cleanly? step between the last and first 20 ms, in dB
    j = 20 * np.log10((np.sqrt(np.mean(a[-960:] ** 2)) + 1e-5) / (np.sqrt(np.mean(a[:960] ** 2)) + 1e-5))
    return n, {"sec": round(len(a) / SR, 2), "start": round(float(on[0]) / 100, 2), "peakAt": round(float(e.argmax()) / 100, 2), "end": round(float(on[-1]) / 100, 2), "peak": round(pk, 3), "rms": round(float(np.sqrt(np.mean(loud ** 2))), 4), "bright": round(cen), "join": round(float(j), 1)}, im, e


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "audio/sfx_sheet.jpg"; N = sys.argv[2:] or sorted({f.rsplit(".", 1)[0] for f in os.listdir("audio/sfx") if f.rsplit(".", 1)[-1] in EXT}); R = list(ThreadPoolExecutor(6).map(look, N))
    c = 6; W, H = 310, 168; sh = Image.new("RGB", (c * W, -(-len(R) // c) * H), (18, 18, 22)); d = ImageDraw.Draw(sh)
    for i, (n, m, im, e) in enumerate(R):
        x, y = i % c * W + 5, i // c * H + 4; sh.paste(Image.merge("RGB", [im, im.point(lambda v: int(v * .8)), im.point(lambda v: int(v * .45))]), (x, y + 14)); d.text((x, y), f"{n}  {m['sec']}s start {m['start']} peak {m['peakAt']}", fill=(255, 230, 160)); q = np.interp(np.linspace(0, len(e) - 1, 300), np.arange(len(e)), e / max(1e-6, e.max())); d.line([(x + k, y + 158 - int(v * 28)) for k, v in enumerate(q)], fill=(120, 220, 255))
        print(f"{n:12s} {m['sec']:5.2f}s start {m['start']:5.2f} peak {m['peakAt']:5.2f} end {m['end']:5.2f} level {m['rms']:.3f} max {m['peak']:.2f} bright {m['bright']:5d} join {m['join']:+.0f}")
    sh.save(out, quality=88)
