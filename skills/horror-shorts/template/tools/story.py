"""Writes the script of all parts from series.json into STORY.md, so that the story document says exactly what the videos say.

  python tools/story.py

Everything above the marker is written by hand and is kept: what really happened, who knows what, the table of counts, the plants.
"""
import json, os, re, sys
sys.stdout.reconfigure(encoding="utf-8"); os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = json.load(open("series.json", encoding="utf-8")); P = S["parts"]; NAME = {k: v["name"].split(" (")[0] for k, v in S["speakers"].items()}
MARK = "<!-- everything below this line is written by tools/story.py -->"
HEAD = f"""# {S['series']}

## What really happened

(The whole truth from beginning to end. The viewer learns it only in the last part.)

## Who knows what

| Person | Wants | Hides |
|---|---|---|

## Counts: the same in the words and in the picture

| What | How many | Said in line | Seen in shot |
|---|---|---|---|

## Plants and payoffs

| Plant (part, line) | Payoff (part, line) |
|---|---|

## How much of the ghost is seen

| Part | What the viewer sees |
|---|---|

"""
old = open("STORY.md", encoding="utf-8").read() if os.path.exists("STORY.md") else ""
if old and MARK not in old: sys.exit("STORY.md has no marker line. Put this line where the script begins:\n" + MARK)
out = [(old[:old.index(MARK)] if old else HEAD) + MARK]
for k, p in P.items():
    out.append(f"\n## Part {p['part']}: {p['title']}\n" if re.fullmatch(r"p\d+", k) else f"\n## {p['title']} (only in the long film)\n")
    out += [("- *(only in the short)* " if l.get("cta") and not l.get("keep") else "- ") + f"**{NAME[l['who']]}:** {l['text']}" for l in p["lines"]]
open("STORY.md", "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n"); print("STORY.md:", sum(len(p["lines"]) for p in P.values()), "lines")
