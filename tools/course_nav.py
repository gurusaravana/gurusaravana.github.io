#!/usr/bin/env python3
"""Build the shared navigation bar for the Control System Engineering pages.

Every EEE2510 page (course home, 19 lessons, syllabus, schedule, formula sheet,
simulation pages, Julia pages) and the two EEE2563 lab pages get the same
header: site links on the first row and a "course bar" on the second row with
menus for Lessons, Simulations, Formula sheet, Lab and Course info.

The bar is plain HTML between these two comments in each page:
    <!-- COURSE NAV START -->  ...  <!-- COURSE NAV END -->
To add a page or a lesson, edit the lists below and run, from the repo root:
    python3 tools/course_nav.py
(The tools/ folder is not published with the website.)
"""
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = "courses/control-system-engineering"          # theory course folder
LAB = "courses/control-system-engineering-laboratory"

MODULES = [
    ("Module 1", "System components and their representation", [
        ("01-introduction.html", "Introduction to control systems"),
        ("02-laplace-and-partial-fractions.html", "Laplace transform and partial fractions"),
        ("03-electrical-systems.html", "Models of electrical systems"),
        ("04-mechanical-systems.html", "Models of mechanical systems"),
        ("05-block-diagrams.html", "Block diagram reduction"),
        ("06-signal-flow-graphs.html", "Signal flow graphs and Mason's gain formula"),
    ]),
    ("Module 2", "Time response analysis", [
        ("07-first-order-response.html", "Test signals and first-order response"),
        ("08-second-order-response.html", "Second-order response and specifications"),
        ("09-steady-state-errors.html", "Steady-state errors and error constants"),
        ("10-p-pi-pid-controllers.html", "P, PI and PID controllers"),
    ]),
    ("Module 3", "Stability analysis", [
        ("11-routh-stability.html", "Stability and the Routh criterion"),
        ("12-root-locus.html", "Root locus"),
        ("13-bode-plots.html", "Frequency response and Bode plots"),
        ("14-nyquist.html", "Nyquist stability criterion"),
        ("15-compensation.html", "Lead, lag and lead-lag compensation"),
    ]),
    ("Module 4", "State space analysis", [
        ("16-state-space-models.html", "State variables and state models"),
        ("17-state-equation-solution.html", "State diagrams and the state equation"),
        ("18-controllability-observability.html", "Controllability and observability"),
        ("19-nonlinear-systems.html", "Introduction to nonlinear systems"),
    ]),
]
LESSONS = [(f, t) for _, _, ls in MODULES for f, t in ls]

# (page path from repo root, label, short description) for each menu
SIMS = [
    (C + ".html#sims", "Lesson simulations", "Live models used inside the lessons"),
    (C + "/pid-applications.html", "PID applications", "Ball and beam, maglev, pendulum on a cart"),
    (C + "/industrial-simulations.html", "Industrial simulations", "Tank level, temperature, conveyor, PID tuning"),
    (C + "/julia-simulations.html", "Julia simulations", "Code and interactive plots"),
    (C + "/julia-notebook.html", "Julia notebook", "The same examples as a Jupyter notebook"),
]
LABMENU = [
    (LAB + ".html", "Lab course home", "EEE2563: materials and simulations"),
    (LAB + "/experiments.html", "Lab experiments", "All 12 experiments with diagrams and sims"),
]
INFO = [
    (C + "/syllabus.html", "Syllabus", "Aims, outcomes, books and grading"),
    (C + "/schedule.html", "Schedule", "Week-by-week plan"),
    (C + ".html#map", "Course map", "Topics linked to course outcomes"),
    (C + ".html#figures", "Figures and worked problems", "Thumbnails of the main figures"),
]
FORMULAS = C + "/formula-sheet.html"

# Sections listed under "On this page" for pages that have them
ON_PAGE = {
    C + ".html": [("#start", "Start here"), ("#map", "Course map"), ("#lessons", "Lessons"),
                  ("#figures", "Figures"), ("#sims", "Simulations"), ("#about-course", "About this course")],
    C + "/formula-sheet.html": [("#m1", "Module 1"), ("#m2", "Module 2"), ("#m3", "Module 3"), ("#m4", "Module 4")],
    C + "/industrial-simulations.html": [("#tank", "Tank level"), ("#two-tank", "Two tanks"),
                                         ("#temperature", "Temperature"), ("#conveyor", "Conveyor"),
                                         ("#tuning", "PID tuning"), ("#references", "References")],
    C + "/pid-applications.html": [("#ball-beam", "Ball and beam"), ("#maglev", "Magnetic levitation"),
                                   ("#cart-pendulum", "Pendulum on a cart"), ("#pid-notes", "The PID used here"),
                                   ("#references", "References")],
    C + "/julia-simulations.html": [("#setup", "Set up Julia"), ("#first-order", "1 · First order"),
                                    ("#second-order", "2 · Second order"), ("#pid", "3 · PID"),
                                    ("#root-locus", "4 · Root locus"), ("#bode", "5 · Bode"), ("#tank", "6 · Tank level")],
    LAB + ".html": [("#experiments", "Lab experiments"), ("#materials", "Materials"), ("#simulations", "Simulations")],
    LAB + "/experiments.html": [("#exp1", "Cycle 1 (Exp 1-5)"), ("#exp6", "Cycle 2 (Exp 6-10)"),
                                ("#exp11", "Additional (Exp 11-12)")],
}

CHEV = '<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'


def rel(target, page):
    """Relative link from page (repo path) to target (repo path, may hold #anchor)."""
    path, _, frag = target.partition("#")
    r = os.path.relpath(path, os.path.dirname(page)).replace(os.sep, "/")
    return r + ("#" + frag if frag else "")


def esc(s):
    return html.escape(s, quote=True)


def item(target, label, desc, page, cur):
    on = cur and target.split("#")[0] == page and "#" not in target
    a = ' aria-current="page" class="on"' if on else ""
    return (f'<a href="{rel(target, page)}"{a}><b>{esc(label)}</b>'
            f'<small>{esc(desc)}</small></a>')


def menu(key, label, items, page, active, wide=False):
    cls = "dd" + (" wide" if wide else "") + (" on" if active else "")
    return (f'<details class="{cls}" data-dd="{key}"><summary>{label}{CHEV}</summary>'
            f'<div class="ddpanel">{items}</div></details>')


def build(page):
    lesson_files = [C + "/" + f for f, _ in LESSONS]
    in_lesson = page in lesson_files
    here = lambda paths: page in paths

    # Lessons menu: four module columns
    cols = []
    n = 0
    for code, name, ls in MODULES:
        lis = []
        for f, t in ls:
            n += 1
            p = C + "/" + f
            on = ' aria-current="page" class="on"' if p == page else ""
            lis.append(f'<li><a href="{rel(p, page)}"{on}><span class="n">{n}</span>{esc(t)}</a></li>')
        cols.append(f'<div class="ddmod"><div class="modname">{code} · {esc(name)}</div><ol>{"".join(lis)}</ol></div>')
    lessons = menu("lessons", "Lessons", f'<div class="ddmods">{"".join(cols)}</div>', page, in_lesson, wide=True)

    sims = menu("sims", "Simulations", "".join(item(t, l, d, page, True) for t, l, d in SIMS),
                page, here([t.split("#")[0] for t, _, _ in SIMS[1:]]))
    lab = menu("lab", "Lab", "".join(item(t, l, d, page, True) for t, l, d in LABMENU),
               page, here([t for t, _, _ in LABMENU]))
    info = menu("info", "Course info", "".join(item(t, l, d, page, True) for t, l, d in INFO),
                page, here([C + "/syllabus.html", C + "/schedule.html"]))
    home_on = ' aria-current="page" class="home on"' if page == C + ".html" else ' class="home"'
    f_on = ' aria-current="page" class="on"' if page == FORMULAS else ""

    parts = [f'<a href="{rel(C + ".html", page)}"{home_on}><span class="code">EEE2510</span>Course home</a>',
             lessons, sims, f'<a href="{rel(FORMULAS, page)}"{f_on}>Formula sheet</a>', lab, info]

    right = ""
    if in_lesson:
        i = lesson_files.index(page)
        prev = (f'<a class="step" href="{rel(lesson_files[i - 1], page)}" title="Lesson {i}: {esc(LESSONS[i - 1][1])}" '
                f'aria-label="Previous lesson">‹</a>') if i > 0 else '<span class="step off" aria-hidden="true">‹</span>'
        nxt = (f'<a class="step" href="{rel(lesson_files[i + 1], page)}" title="Lesson {i + 2}: {esc(LESSONS[i + 1][1])}" '
               f'aria-label="Next lesson">›</a>') if i < len(lesson_files) - 1 else '<span class="step off" aria-hidden="true">›</span>'
        right = f'<div class="pager">{prev}<span class="pos">Lesson {i + 1} / {len(lesson_files)}</span>{nxt}</div>'
    elif page in ON_PAGE:
        links = "".join(f'<a href="{h}"><b>{esc(t)}</b></a>' for h, t in ON_PAGE[page])
        right = (f'<details class="dd onpage" data-dd="onpage"><summary>On this page{CHEV}</summary>'
                 f'<div class="ddpanel">{links}</div></details>')

    top = os.path.relpath("index.html", os.path.dirname(page)).replace(os.sep, "/")
    return ("<!-- COURSE NAV START (made by tools/course_nav.py: edit the lists there, then run it) -->\n"
            '<header class="nav has-cbar"><div class="wrap">\n'
            f'  <a class="brand" href="{top}">Saravanakumar G</a>\n'
            f'  <nav class="links" aria-label="Site"><a href="{top}">Home</a><a href="{top}#teaching">All courses</a></nav>\n'
            '  <button id="theme" title="Switch light / dark" aria-label="Switch light or dark theme"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>\n'
            '</div>\n'
            f'<nav class="cbar" aria-label="Control System Engineering course"><div class="wrap">'
            f'<div class="cbar-main">{"".join(parts)}</div>{right}</div></nav>\n'
            '</header>\n'
            "<!-- COURSE NAV END -->")


PAGES = ([C + ".html"] + [C + "/" + f for f, _ in LESSONS] +
         [C + "/" + p for p in ("syllabus.html", "schedule.html", "formula-sheet.html", "industrial-simulations.html",
                                "pid-applications.html", "julia-simulations.html", "julia-notebook.html")] +
         [LAB + ".html", LAB + "/experiments.html"])

MARKED = re.compile(r"<!-- COURSE NAV START.*?<!-- COURSE NAV END -->", re.S)
OLD = re.compile(r'<header class="nav">.*?</header>', re.S)


def main():
    for page in PAGES:
        fp = os.path.join(ROOT, page)
        src = open(fp, encoding="utf-8").read()
        new = build(page)
        if MARKED.search(src):
            out = MARKED.sub(lambda m: new, src, count=1)
        elif OLD.search(src):
            out = OLD.sub(lambda m: new, src, count=1)
        else:
            sys.exit(f"no header found in {page}")
        if out != src:
            open(fp, "w", encoding="utf-8").write(out)
            print("updated", page)


if __name__ == "__main__":
    main()
