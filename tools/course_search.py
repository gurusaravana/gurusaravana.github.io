#!/usr/bin/env python3
"""Build the search list for the Control System Engineering course page.

Reads the lessons, simulation pages, formula sheet, lab experiments and slide
decks, and writes assets/js/cse-search.json, which assets/js/course-search.js
loads when a student uses the search box on the course page.

Run it from the top folder of the site after changing a lesson:
    python3 tools/course_search.py
The publish workflow also runs it, so the live search always matches the pages.

It also gives every "###"-size heading (<h3>) inside a lesson's notes an id, so
that a search result can jump straight to that heading. Existing ids are kept.
"""
import html
import json
import os
import re
import sys
import unicodedata
from html.parser import HTMLParser

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from course_nav import C, FORMULAS, LAB, LESSONS, ROOT  # noqa: E402

OUT = "assets/js/cse-search.json"

# Extra words students may type. Key: text in the result title (lower case).
ALSO = {
    "first-order": "time constant lag tau",
    "second-order": "damping ratio zeta natural frequency omega overshoot",
    "mason": "sfg signal flow graph",
    "signal flow": "sfg mason",
    "block diagram": "bd reduction transfer function",
    "routh": "hurwitz rh stability",
    "root locus": "rlocus rl",
    "bode": "frequency response gain margin phase margin gm pm",
    "margins": "gm pm",
    "pid": "proportional integral derivative controller",
    "ziegler": "zn tuning",
    "steady-state error": "sse ess kp kv ka",
    "error constants": "sse ess kp kv ka",
    "state": "statespace",
    "transition matrix": "stm eat",
    "controllability": "kalman",
    "helicopter": "3d propeller beam drone",
    "mass–spring–damper": "msd mass spring damper",
}
# Headings that say nothing on their own: their words go to the heading above.
PLAIN = re.compile(r"^(notes|lecture|by the end of|how to use|interactive simulation|things to try|"
                   r"(open )?questions|try it|problems$|references|lab experiments$)", re.I)
STOP = set("a an and are as at be by can do does each for from has have if in into is it its more not of on one or "
           "so than that the then there these they this to two use used using was we what when where which with you "
           "your show solution hint answer only also but all any both same such".split())
GREEK = ["zeta", "omega", "tau", "alpha", "beta", "gamma", "theta", "phi", "sigma", "lambda"]
SYMBOL = {r"\ge": "≥", r"\le": "≤", r"\zeta": "ζ", r"\omega": "ω", r"\tau": "τ", r"\infty": "∞"}


def clean_title(s):
    for k, v in SYMBOL.items():
        s = re.sub(re.escape(k) + r"(?![a-zA-Z])", v, s)
    s = re.sub(r"[${}\\]", "", s)
    return re.sub(r"\s+", " ", s).strip()


def words(s):
    """The different words of a piece of text, without formulas and very common words."""
    def math(m):
        return " " + " ".join(g for g in GREEK if "\\" + g in m.group(0)) + " "
    s = re.sub(r"\$\$.*?\$\$|\$[^$]*\$", math, s, flags=re.S)
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    seen = []
    for w in re.findall(r"[a-z0-9]+(?:\.[0-9]+)?", s):
        if (len(w) > 2 or w in ("dc", "ac", "pi", "pd", "rc", "rl", "db")) and w not in STOP and w not in seen:
            seen.append(w)
    return " ".join(seen)


class Page(HTMLParser):
    """Cuts a page into pieces, one per <h2>/<h3>, each with the id nearest to it."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.inside = self.skip = 0
        self.section = ""
        self.head = None
        self.parts = [{"t": "", "id": "", "text": []}]

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "main":
            self.inside = 1
        if not self.inside:
            return
        if tag in ("script", "style", "svg", "aside", "nav"):
            self.skip += 1
        if tag == "section":
            self.section = a.get("id", "")
        if tag in ("h2", "h3") and not self.skip:
            self.head = {"t": "", "id": a.get("id") or self.section, "text": [], "own": bool(a.get("id"))}

    def handle_endtag(self, tag):
        if tag == "main":
            self.inside = 0
        if tag in ("script", "style", "svg", "aside", "nav") and self.skip:
            self.skip -= 1
        if tag in ("h2", "h3") and self.head:
            self.head["t"] = clean_title(self.head["t"])
            if self.head["t"] and not PLAIN.match(self.head["t"]):
                self.parts.append(self.head)
            self.head = None

    def handle_data(self, d):
        if self.inside and not self.skip:
            if self.head is not None:
                self.head["t"] += d
            else:
                self.parts[-1]["text"].append(d)


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def parse(path):
    p = Page()
    p.feed(read(path))
    return p.parts


def add_ids(path):
    """Give each <h3> in the lesson notes an id made from its words."""
    src = read(path)
    start = src.index('<article class="notes">', src.index("<main"))
    end = src.index("</article>", start)
    used = set(re.findall(r'\bid="([^"]+)"', src))

    def fix(m):
        text = clean_title(html.unescape(re.sub(r"<[^>]+>", "", m.group(1))))
        base = "-".join(re.findall(r"[a-z0-9]+", text.lower())[:6]) or "topic"
        name, n = base, 2
        while name in used:
            name, n = f"{base}-{n}", n + 1
        used.add(name)
        return f'<h3 id="{name}">{m.group(1)}</h3>'

    new = src[:start] + re.sub(r"<h3>(.*?)</h3>", fix, src[start:end], flags=re.S) + src[end:]
    if new != src:
        with open(os.path.join(ROOT, path), "w", encoding="utf-8") as f:
            f.write(new)
        print("added heading ids to", path)


def main():
    items, seen = [], set()

    def add(kind, title, where, url, text=""):
        if url in seen:
            return
        seen.add(url)
        extra = " ".join(v for k, v in ALSO.items() if k in title.lower())
        items.append({"k": kind, "t": title, "p": where, "u": url, "w": words(text + " " + extra)})

    def web(path):
        return path[len("courses/"):]

    # Lessons and the headings inside them
    for n, (f, title) in enumerate(LESSONS, 1):
        path = f"{C}/{f}"
        add_ids(path)
        parts = parse(path)
        add("Lesson", title, f"Lesson {n}", web(path), " ".join(parts[0]["text"]) + f" lesson {n}")
        for p in parts[1:]:
            text = " ".join(p["text"])
            if p["id"] == "exercises":
                add("Problems", "Exercises with solutions", f"Lesson {n} · {title}", web(path) + "#exercises", text)
            elif p["id"] == "practice":
                # the introduction gives "Nise 4.24" as an example on every page: not a real problem there
                text = re.sub(r"“Nise [\d.]+” means Chapter \d+, Problem \d+", "", text)
                add("Problems", "Textbook practice problems", f"Lesson {n} · {title}", web(path) + "#practice", text)
            elif p["id"]:
                add("Topic", p["t"], f"Lesson {n} · {title}", web(path) + "#" + p["id"], text)

    # Simulations, slide decks, figures and documents: the links on the course page itself
    page = read(C + ".html")
    for sec, kind in (("sims", "Simulation"), ("slides", "Slides"), ("figures", "Figure"), ("docs", "Document")):
        m = re.search(r'<(section|details)[^>]*\bid="%s".*?</\1>' % sec, page, re.S)
        if not m:
            sys.exit(f'no part with id="{sec}" in {C}.html')
        for href, body in re.findall(r'<a [^>]*?href="([^"]+)"[^>]*>(.*?)</a>', m.group(0), re.S):
            b = re.search(r"<b>(.*?)</b>", body, re.S)
            s = re.search(r"<span>(.*?)</span>", body, re.S)
            if not b and not s:
                continue
            title = html.unescape((b or s).group(1))
            where = html.unescape(s.group(1)) if b and s else ""
            if kind == "Figure":
                n = re.search(r"/(\d\d)-", href)
                where = f"Lesson {int(n.group(1))}" if n else ""
            text = title + " " + where
            if kind == "Slides":
                deck = os.path.join(ROOT, href.replace("../", "", 1).replace(".html", ".qmd"))
                if os.path.exists(deck):
                    text += " " + " ".join(re.findall(r"^#+ (.*)$", open(deck, encoding="utf-8").read(), re.M))
            add(kind, title, where, href, text)

    # Formula sheet, lab experiments and the simulation pages: one result per part
    add("Formulas", "Formula sheet", "All key formulas on one page", web(FORMULAS), "exam equations print")
    part = ""
    for p in parse(FORMULAS)[1:]:
        t = re.sub(r"\s+L\d+$", "", p["t"])
        if p["id"] and not p["own"] and p["id"] != part:
            part = p["id"]
            add("Formulas", re.sub(r"^\d\s+", "", t), "Formula sheet", web(FORMULAS) + "#" + part)
        items[-1]["w"] = " ".join(dict.fromkeys((items[-1]["w"] + " " + words(t + " " + " ".join(p["text"]))).split()))
    lab = LAB + "/experiments.html"
    add("Lab", "Lab experiments (EEE2563)", "All 12 experiments", web(lab), "laboratory manual matlab")
    for p in parse(lab)[1:]:
        m = re.match(r"exp(\d+)$", p["id"])
        if m:
            add("Lab", p["t"], f"Experiment {m.group(1)}", web(lab) + "#" + p["id"], " ".join(p["text"]))
    add("Simulation", "Helicopter trainer in 3D", "3D model with PID control", C.split("/")[1] + "/helicopter-trainer.html",
        "simulation wiring parts motor")
    for name, label, text in (("syllabus", "Syllabus", "aims outcomes textbooks grading marks assessment prerequisite"),
                              ("schedule", "Schedule", "week plan assignments exams midterm dates")):
        body = " ".join(" ".join(p["text"]) + " " + p["t"] for p in parse(f"{C}/{name}.html"))
        add("Course info", label, "", web(f"{C}/{name}.html"), text + " " + body)

    # Check every link that has a #part, so a renamed heading is noticed
    for it in items:
        path, _, frag = it["u"].partition("#")
        if path.startswith("../") or path.endswith(".pdf"):
            continue
        src = read("courses/" + path)
        if frag and f'id="{frag}"' not in src:
            print("warning: no", frag, "in", path)

    with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in items) + "\n]\n")
    print(f"{OUT}: {len(items)} entries, {os.path.getsize(os.path.join(ROOT, OUT)) // 1024} KB")


if __name__ == "__main__":
    main()
