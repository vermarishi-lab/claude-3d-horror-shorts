"""Titles, captions, descriptions and tags of every video, ready to copy.

  python tools/posts.py        posts.json + series.json + build/film_*.json -> out/post/*.txt and out/post/index.html

Stops when a text is longer than YouTube or Instagram allows. "lang" in series.json picks the language of the page; another one: one more entry in WORDS.
"""
import base64, html, io, json, os, sys
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8"); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, "out"); POST = os.path.join(OUT, "post"); os.makedirs(POST, exist_ok=True)
load = lambda f: json.load(open(os.path.join(ROOT, f), encoding="utf-8")); S, D = load("series.json"), load("posts.json"); YT, IG = "@" + S["yt"].lstrip("@"), "@" + S["insta"].lstrip("@"); bad = []
WORDS = {
    "en": {
        "reel": "Reel", "part": "Part {}", "final": "Last part", "film": "Film {}", "short": ["short", "shorts"], "long": ["long film", "long films"], "and": " and ", "day": "Day {}", "time": "{} min {} s",
        "follow": "▶️ Follow for {}: ", "follow_last": "▶️ Follow for the next story: ", "yt_next": "👉 {} and the whole series: ", "yt_last": "👉 More stories: ", "ears": "🎧 Best with headphones", "chapters": "Chapters:", "no_times": "(the times appear here once the film is joined)",
        "caption": "Instagram caption", "title": "YouTube title", "text": "YouTube description", "tags": "YouTube tags", "video": "Video", "cover": "Cover", "length": "Length", "copy": "Copy", "copied": "Copied", "picked": "Selected, press Ctrl+C",
        "upload": "upload", "intro": "{}. Title, caption, description and tags of every video: copy and paste.", "pick": "Choose a video", "plan": "What to post on which day",
        "tips": [["Cover of a Short", "YouTube Studio on a computer: Content, Shorts, the video, Thumbnail, Upload file. The account has to be verified at youtube.com/verify."],
                 ["Cover of a Reel", "Tap Edit cover while posting and choose the picture of the same part. The words stand in the middle, so the grid of the profile does not cut them."],
                 ["Audience", "Choose No, it is not made for kids. The story is scary, so never write kids or cartoon into the tags."],
                 ["From the Short to the film", "Once the film is public, choose it as Related video in every Short. The channel needs the advanced features for that."]],
    },
    "hi": {
        "reel": "रील", "part": "भाग {}", "final": "आख़िरी भाग", "film": "फ़िल्म {}", "short": ["शॉर्ट", "शॉर्ट्स"], "long": ["लंबी फ़िल्म", "लंबी फ़िल्में"], "and": " और ", "day": "दिन {}", "time": "{} मिनट {} सेकंड",
        "follow": "▶️ {} के लिए फ़ॉलो करो: ", "follow_last": "▶️ अगली कहानी के लिए फ़ॉलो करो: ", "yt_next": "👉 {} और पूरी सीरीज़: ", "yt_last": "👉 और कहानियाँ: ", "ears": "🎧 हेडफ़ोन लगाकर सुनो", "chapters": "अध्याय:", "no_times": "(फ़िल्म जुड़ने के बाद समय यहाँ आएँगे)",
        "caption": "Instagram कैप्शन", "title": "YouTube टाइटल", "text": "YouTube डिस्क्रिप्शन", "tags": "YouTube टैग", "video": "वीडियो", "cover": "कवर", "length": "लंबाई", "copy": "कॉपी करो", "copied": "कॉपी हो गया", "picked": "चुन लिया, अब कॉपी करो",
        "upload": "अपलोड", "intro": "{}। हर वीडियो का टाइटल, कैप्शन, डिस्क्रिप्शन और टैग यहाँ है: कॉपी करो और चिपका दो।", "pick": "वीडियो चुनो", "plan": "किस दिन क्या डालना है",
        "tips": [["Shorts का कवर", "कंप्यूटर पर YouTube Studio खोलो: Content, फिर Shorts, फिर वीडियो, फिर Thumbnail में Upload file। इसके लिए अकाउंट youtube.com/verify पर verified होना चाहिए।"],
                 ["Reel का कवर", "Reel डालते समय Edit cover दबाओ और उसी भाग की तस्वीर चुनो। लिखावट बीच में है, इसलिए प्रोफ़ाइल की ग्रिड में नहीं कटेगी।"],
                 ["Audience", "No, it's not made for kids चुनो। कहानी डरावनी है, इसलिए टैग में kids या cartoon मत लिखना।"],
                 ["Shorts से फ़िल्म तक", "फ़िल्म पब्लिक होने के बाद हर Short में Related video पर वही फ़िल्म लगाओ। इसके लिए चैनल पर advanced features चालू होने चाहिए।"]],
    },
}
X = WORDS.get(S.get("lang"), WORDS["en"])


def check(name, what, n, most):
    if n > most: bad.append(f"{name}: {what} is {n} long, at most {most}")


def tag_len(t):  # YouTube counts the commas, and two quotes round a tag that has a space in it
    x = [a.strip() for a in t.split(",") if a.strip()]; return sum(len(a) + (2 if " " in a else 0) for a in x) + max(0, len(x) - 1)


def picture(name, w):
    f = os.path.join(OUT, "covers", name + ".jpg")
    if not os.path.exists(f): return ""
    im = Image.open(f).convert("RGB"); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); b = io.BytesIO(); im.save(b, "JPEG", quality=80, optimize=True); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


items, text = [], lambda *p: "\n\n".join(x for x in p if x); total = S.get("total") or len(D["parts"])
for i in sorted(int(k[1:]) for k in D["parts"]):
    p, name = D["parts"][f"p{i}"], f"part_{i}"; nxt = p.get("next"); tags = D["yt_tags"] + ", " + p["tags"]
    insta = text(p["hook"], p["body"], p["ask"], (X["follow"].format(nxt) if nxt else X["follow_last"]) + IG, D["note"], D["insta_tags"])
    desc = text(p["hook"] + "\n" + p["body"], p["ask"], (X["yt_next"].format(nxt) if nxt else X["yt_last"]) + YT + f"\n📲 Instagram: {IG}\n{X['ears']}", D["note"], D["yt_hash"] + " #shorts")
    check(name, "YouTube title", len(p["yt"]), 100); check(name, "tags", tag_len(tags), 500); check(name, "Instagram caption", len(insta), 2200); check(name, "hashtags", insta.count("#"), 5); check(name, "description", len(desc.encode()), 5000)
    items.append({"id": f"part-{i}", "name": X["reel"] if total == 1 else X["final"] if i == total else X["part"].format(i), "title": S["parts"][f"p{i}"]["title"], "day": p.get("day", i), "file": f"shorts/{name}.mp4", "cover": f"covers/{name}.jpg", "img": picture(name, 360), "wide": False, "key": name,
                  "copy": [[X["caption"], insta], [X["title"], p["yt"]], [X["text"], desc], [X["tags"], tags]]})
for n in sorted(int(k.split("_")[1]) for k in D.get("films", {})):
    name = f"film_{n}"; p = D["films"][name]; tags = D["yt_tags"] + ", " + p["tags"]; f = os.path.join(ROOT, "build", name + ".json"); ch = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else None
    many = len(ch["chapters"] if ch else S["films"][n - 1]["parts"]) >= 3  # YouTube shows chapters only when there are three or more
    times = "\n".join(f"{c['stamp']} {c['title']}" for c in ch["chapters"]) if ch else X["no_times"]
    desc = text(p["hook"] + "\n" + p["body"], p["ask"], X["chapters"] + "\n" + times if many else "", f"👉 {p['next']}\n📲 Instagram: {IG}\n{X['ears']}", D["note"], D["yt_hash"])
    check(name, "YouTube title", len(p["yt"]), 100); check(name, "tags", tag_len(tags), 500); check(name, "description", len(desc.encode()), 5000)
    d = round(ch["duration"]) if ch else 0; items.append({"id": f"film-{n}", "name": X["film"].format(n), "title": p["label"], "day": p.get("day", n), "file": f"films/{name}.mp4", "cover": f"covers/{name}.jpg", "img": picture(name, 640), "wide": True, "key": name, "long": X["time"].format(d // 60, d % 60) if d else "",
                  "copy": [[X["title"], p["yt"]], [X["text"], desc], [X["tags"], tags]]})
if bad: print("\n".join("TOO LONG  " + b for b in bad)); sys.exit(1)

for x in items:  # one text file for each video
    open(os.path.join(POST, x["key"] + ".txt"), "w", encoding="utf-8-sig", newline="\r\n").write(f"{S['series']} | {x['name']}: {x['title']}\n{X['video']}: out/{x['file']}\n{X['cover']}: out/{x['cover']}\n" + "".join(f"\n\n===== {a} =====\n\n{b}\n" for a, b in x["copy"]))

e = lambda s: html.escape(s, quote=True)
img = lambda x: f'<img src="{x["img"]}" alt="{e(x["name"])}: {e(x["title"])}">' if x["img"] else f'<span class="none">{e(x["name"])}</span>'
count = X["and"].join(f"{n} {w[n != 1]}" for n, w in ((len(D["parts"]), X["short"]), (len(D.get("films", {})), X["long"])) if n)
plan = "".join(f"<li><b>{e(X['day'].format(d))}</b>" + "".join(f'<a href="#{x["id"]}">{e(x["name"])}</a>' for x in items if x["day"] == d) + "</li>" for d in sorted({x["day"] for x in items}))


def block(x):
    rows = "".join(f'<div class="c"><h3>{e(a)}</h3><button type="button" data-c>{e(X["copy"])}</button><p>{e(b)}</p></div>' for a, b in x["copy"])
    return f'<section id="{x["id"]}"{" class=wide" if x["wide"] else ""}><div class="side">{img(x)}<dl><dt>{e(X["video"])}</dt><dd>out/{e(x["file"])}</dd><dt>{e(X["cover"])}</dt><dd>out/{e(x["cover"])}</dd>' + (f'<dt>{e(X["length"])}</dt><dd>{e(x["long"])}</dd>' if x.get("long") else "") + f'</dl></div><div><h2>{e(x["name"])}: {e(x["title"])}</h2>{rows}</div></section>'


page = open(os.path.join(ROOT, "tools", "posts.html"), encoding="utf-8").read()
for k, v in {"LANG": S.get("lang", "en"), "SERIES": e(S["series"]), "UPLOAD": e(X["upload"]), "INTRO": e(X["intro"].format(count)), "PICK": e(X["pick"]), "STRIP": "".join(f'<a href="#{x["id"]}">{img(x)}</a>' for x in items if not x["wide"]), "PLANHEAD": e(X["plan"]), "PLAN": plan,
             "TIPS": "".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in X["tips"]), "ITEMS": "".join(block(x) for x in items), "WORDS": json.dumps([X["copy"], X["copied"], X["picked"]], ensure_ascii=False)}.items(): page = page.replace("{{" + k + "}}", v)
open(os.path.join(POST, "index.html"), "w", encoding="utf-8", newline="\n").write(page)
print(f"out/post: {len(items)} videos, index.html {len(page.encode()) / 1e6:.2f} MB; longest title {max(len(dict(x['copy'])[X['title']]) for x in items)} of 100, tags at most {max(tag_len(dict(x['copy'])[X['tags']]) for x in items)} of 500")
