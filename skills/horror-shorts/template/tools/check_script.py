"""Checks the script of a part against what holds viewers in short horror videos, and lists every number in it, so that story and picture can be compared.

  python tools/check_script.py p1 [p2 ...]     before the voice the length is estimated, after plan.py it is the real one
  python tools/check_script.py                 all parts

FAIL = fix before the voice is made (every new take costs credits), warn = think about it.
"""
import json, os, re, sys
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = json.load(open("series.json", encoding="utf-8")); P = S["parts"]; bad = 0
NUM = set("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty hundred thousand both twice first second third fourth fifth sixth seventh".split()) | set("दो तीन चार पाँच पांच छह छः सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस तीस चालीस पचास सौ हज़ार दोनों तीनों चारों पाँचों छहों सातों आठों पहला पहली पहले दूसरा दूसरी तीसरा तीसरी चौथा चौथी पाँचवाँ पाँचवीं छठा छठी सातवाँ सातवीं".split())
bare = lambda s: re.sub(r"[,।.?!…—\"“”']", "", s)


def say(ok, msg, hard=True):
    global bad
    bad += not ok and hard; print(("  ok    " if ok else "  FAIL  " if hard else "  warn  ") + msg)


for p in sys.argv[1:] or [k for k in P if re.fullmatch(r"p\d+", k)]:
    L = P[p]["lines"]; story = [x for x in L if not x.get("cta")]; f = f"build/{p}v/timing.json"; T = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else None; real = bool(T) and not T.get("draft")
    words = [len(x["text"].split()) for x in L]; sent = [(len(q.split()), q.strip()) for x in story for q in re.split(r"[।?!…]+", x["text"]) if q.strip()]; hook = T["lines"][0]["e"] if real else words[0] / 2.3
    sec = T["duration"] if real else sum(words) / 2.3 + sum(x.get("gap", .25) for x in L); print(f"\n{p}: {P[p]['title']}, {len(L)} lines, {sum(words)} words, {sec:.0f} s {'(real voice)' if real else '(estimate)'}")
    say(25 <= sec <= 125, f"length {sec:.0f} s (a single reel works from 30 s, a part of a series at 80 to 100 s, nothing over 125)", False)
    say(words[0] <= 13 and hook <= 6, f"first line: {words[0]} words, over at {hook:.1f} s (at most 13 words, 6 s)")
    say(sum(n for n, _ in sent) / len(sent) <= 9, f"average sentence {sum(n for n, _ in sent) / len(sent):.1f} words (at most 9)")
    say(max(sent)[0] <= 14, f"longest sentence {max(sent)[0]} words (at most 14): {max(sent)[1]}")
    say(len({x["who"] for x in L}) <= 4, f"{len({x['who'] for x in L})} voices (at most 4)", False)
    say(any(x.get("cta") for x in L), "a closing line in the story's own words asks to like, follow and subscribe (\"cta\": true)", False)
    say(story[-1]["text"].rstrip().endswith(("?", "…")), f"the story stops on an open question: {story[-1]['text']}", False)
    for i, x in enumerate(L):
        t = [bare(w) for w in x["text"].split()]; miss = [w for w in x.get("hot", []) + x.get("warm", []) if w not in t]
        if miss: say(False, f"line {i}: the coloured words {miss} are not spelled as in the text")
        if x["who"] not in S["speakers"]: say(False, f"line {i}: speaker {x['who']} has no name and colour in \"speakers\"")
    print("  numbers to compare with the picture, shot by shot:")
    for i, x in enumerate(L):
        n = [w for w in map(bare, x["text"].split()) if w.lower() in NUM or re.search(r"\d", w)]
        if n: print(f"    {p}.{i}: {', '.join(n)}   {x['text']}")
ids = {f"{p}.{i}" for p in P for i in range(len(P[p]["lines"]))}; order = lambda k: (int(re.sub(r"\D", "", k.split(".")[0])), int(k.split(".")[1]))
if S.get("plants"):  # {"what": "...", "plant": "p1.5", "payoff": "p3.12"}
    print("\nplants")
    for q in S["plants"]: say(q["plant"] in ids and q["payoff"] in ids and order(q["plant"]) < order(q["payoff"]), f"{q['what']}: {q['plant']} -> {q['payoff']}")
else: print("\n  warn  no \"plants\" in series.json: write down what is planted where and which line pays it off")
print("\nRESULT:", "fix the FAIL lines" if bad else "the script fits the pattern"); sys.exit(1 if bad else 0)
