#!/usr/bin/env python3
"""Draws the EEE3102 Module 1 (PLC hardware) diagrams as SVG files.

Run from the repository root:  python3 tools/eee3102_diagrams.py
Writes assets/img/diagrams/fia-*.svg. This script is not part of the website.
Every figure is drawn from scratch for the course (no copied images).
"""
import math, os
from html import escape

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img', 'diagrams')
INK, PINK, BLUE, ORANGE, MUTED, GREEN, RED = '#0f172a', '#db2777', '#0077b6', '#ea7a1f', '#64748b', '#059669', '#dc2626'
SOFT = {BLUE: '#e0f2fe', GREEN: '#d1fae5', ORANGE: '#ffedd5', PINK: '#fce7f3', INK: '#f1f5f9', MUTED: '#f1f5f9', RED: '#fee2e2'}
MK = {INK: 'ak', PINK: 'ap', BLUE: 'ab', ORANGE: 'ao', MUTED: 'am', GREEN: 'ag', RED: 'ar'}


class D:
    def __init__(self, w, h, title):
        self.w, self.h, self.title, self.p = w, h, title, []

    def add(self, s):
        self.p.append(s)

    def text(self, x, y, s, c=INK, fs=14, a='middle', b=False, i=False, mono=False):
        fam = ' font-family="JetBrains Mono, Consolas, monospace"' if mono else ''
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{fs}" text-anchor="{a}" fill="{c}"'
                 f'{" font-weight=\"600\"" if b else ""}{" font-style=\"italic\"" if i else ""}{fam}>{escape(str(s))}</text>')

    def lines(self, x, y, ls, c=INK, fs=14, a='middle', b=False, lh=None, i=False, mono=False):
        lh = lh or fs * 1.25
        y0 = y - (len(ls) - 1) * lh / 2 + fs * 0.35
        for k, s in enumerate(ls):
            self.text(x, y0 + k * lh, s, c, fs, a, b, i, mono)

    def box(self, x, y, w, h, label=None, c=INK, fs=14, fill=None, rx=6, b=False, dash=False, sw=2, lc=None):
        f = fill if fill is not None else '#fff'
        d = ' stroke-dasharray="6 4"' if dash else ''
        self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{f}" stroke="{c}" stroke-width="{sw}"{d}/>')
        if label is not None:
            ls = label if isinstance(label, list) else [label]
            self.lines(x + w / 2, y + h / 2, ls, lc or c, fs, b=b)

    def line(self, pts, c=INK, arrow=True, sw=2, dash=False, start=False):
        d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
        m = f' marker-end="url(#{MK[c]})"' if arrow else ''
        if start:
            m += f' marker-start="url(#{MK[c]})"'
        ds = ' stroke-dasharray="6 4"' if dash else ''
        self.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}"{m}{ds}/>')

    def dot(self, x, y, c=INK, r=4):
        self.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}"/>')

    def circle(self, x, y, r, c=INK, fill='#fff', sw=2, label=None, fs=14):
        self.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{c}" stroke-width="{sw}"/>')
        if label:
            self.lines(x, y, label if isinstance(label, list) else [label], c, fs)

    # ladder symbols -------------------------------------------------------
    def contact(self, x, y, nc=False, c=INK, label=None, addr=None, w=14):
        self.line([(x - w, y - 14), (x - w, y + 14)], c, False, 2.5)
        self.line([(x + w, y - 14), (x + w, y + 14)], c, False, 2.5)
        if nc:
            self.line([(x - w - 6, y + 16), (x + w + 6, y - 16)], c, False, 2)
        if label:
            ls = label if isinstance(label, list) else [label]
            self.lines(x, y - 30 - (len(ls) - 1) * 7, ls, MUTED, 12)
        if addr:
            self.text(x, y + 32, addr, BLUE, 12, mono=True)

    def coil(self, x, y, c=INK, label=None, addr=None, r=15):
        self.add(f'<path d="M{x-4:.1f} {y-r:.1f} A{r} {r} 0 0 0 {x-4:.1f} {y+r:.1f}" fill="none" stroke="{c}" stroke-width="2.5"/>')
        self.add(f'<path d="M{x+4:.1f} {y-r:.1f} A{r} {r} 0 0 1 {x+4:.1f} {y+r:.1f}" fill="none" stroke="{c}" stroke-width="2.5"/>')
        if label:
            ls = label if isinstance(label, list) else [label]
            self.lines(x, y - 30 - (len(ls) - 1) * 7, ls, MUTED, 12)
        if addr:
            self.text(x, y + 32, addr, BLUE, 12, mono=True)

    def save(self, name):
        defs = ''.join(f'<marker id="{m}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" '
                       f'orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{c}"/></marker>' for c, m in MK.items())
        t = escape(self.title)
        s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-label="{t}">\n'
             f'<title>{t}</title>\n<defs>{defs}</defs>\n<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>\n'
             f'<g font-family="Inter, Arial, sans-serif" stroke-linecap="round" stroke-linejoin="round">\n' + '\n'.join(self.p) + '\n</g>\n</svg>\n')
        with open(os.path.join(OUT, name), 'w') as f:
            f.write(s)


def caption(d, s):
    d.text(d.w / 2, d.h - 12, s, MUTED, 12, i=True)


# ============================ Lesson 1 ====================================
def plc_concept():
    d = D(720, 280, 'A PLC reads input devices, runs a stored program and drives output devices.')
    ins = ['Push buttons', 'Limit switches', 'Sensors']
    outs = ['Motor starters', 'Solenoid valves', 'Pilot lamps']
    for k, s in enumerate(ins):
        y = 60 + k * 64
        d.box(20, y - 20, 150, 40, s, BLUE, 13)
        d.line([(170, y), (250, 70 + k * 50 + 20)], BLUE)
    d.box(250, 50, 220, 180, None, GREEN, fill=SOFT[GREEN])
    d.text(360, 78, 'PLC', GREEN, 18, b=True)
    d.box(272, 94, 80, 52, ['Input', 'module'], BLUE, 12)
    d.box(368, 94, 80, 52, ['Output', 'module'], ORANGE, 12)
    d.box(272, 160, 176, 52, ['CPU + memory', '(user program)'], GREEN, 13)
    d.line([(312, 146), (312, 160)], BLUE)
    d.line([(408, 160), (408, 146)], ORANGE)
    for k, s in enumerate(outs):
        y = 60 + k * 64
        d.box(550, y - 20, 150, 40, s, ORANGE, 13)
        d.line([(470, 70 + k * 50 + 20), (550, y)], ORANGE)
    d.text(95, 26, 'Inputs (field devices)', BLUE, 13, b=True)
    d.text(625, 26, 'Outputs (actuators)', ORANGE, 13, b=True)
    caption(d, 'Change the program, not the wiring, to change what the machine does')
    d.save('fia-plc-concept.svg')


def pyramid():
    d = D(720, 330, 'Automation pyramid: where the PLC sits between field devices and the enterprise network.')
    lv = [('Enterprise', 'planning, ERP, business network', MUTED),
          ('Supervisory', 'SCADA, HMI, operator stations', PINK),
          ('Control', 'PLCs on a control network', GREEN),
          ('Field bus / sensor bus', 'remote I/O, gateways, smart devices', BLUE),
          ('Field devices', 'sensors, switches, valves, motors', ORANGE)]
    n = len(lv)
    top, bot, cx = 24, 290, 250
    for k, (a, b, c) in enumerate(lv):
        y0 = top + (bot - top) * k / n
        y1 = top + (bot - top) * (k + 1) / n
        h0 = 30 + 200 * k / n
        h1 = 30 + 200 * (k + 1) / n
        d.add(f'<path d="M{cx-h0:.1f} {y0:.1f} L{cx+h0:.1f} {y0:.1f} L{cx+h1:.1f} {y1:.1f} L{cx-h1:.1f} {y1:.1f}Z" fill="{SOFT[c]}" stroke="{c}" stroke-width="2"/>')
        d.text(cx, (y0 + y1) / 2 + 5, a, c, 13, b=True)
        d.line([(cx + (h0 + h1) / 2 + 8, (y0 + y1) / 2), (500, (y0 + y1) / 2)], MUTED, False, 1, True)
        d.text(508, (y0 + y1) / 2 + 5, b, INK, 12, 'start')
    caption(d, 'Lower levels: fast, many devices, simple data. Upper levels: slower, fewer nodes, more information')
    d.save('fia-pyramid.svg')


def applications():
    d = D(720, 260, 'Bar chart of PLC applications: machine control 87 percent, process control 58, motion control 40, batch control 26, diagnostics 18, other 3.')
    data = [('Machine control', 87), ('Process control', 58), ('Motion control', 40), ('Batch control', 26), ('Diagnostics', 18), ('Other', 3)]
    x0, x1 = 170, 640
    for k, (s, v) in enumerate(data):
        y = 30 + k * 34
        d.text(x0 - 10, y + 17, s, INK, 13, 'end')
        d.add(f'<rect x="{x0}" y="{y+4}" width="{(x1-x0)*v/100:.1f}" height="22" rx="4" fill="{GREEN if k==0 else BLUE}" opacity="{1 if k==0 else .75}"/>')
        d.text(x0 + (x1 - x0) * v / 100 + 8, y + 20, f'{v}%', INK, 13, 'start', b=True)
    caption(d, 'Share of users naming each use (one plant usually has several, so the bars add to more than 100%)')
    d.save('fia-applications.svg')


def timeline():
    d = D(720, 250, 'Timeline of the PLC from relay panels in the 1960s to networked controllers today.')
    ev = [('1960s', ['Relay panels', 'hard-wired logic']), ('1968', ['GM asks for a', 'programmable', 'replacement']),
          ('1969', ['First PLCs', 'installed']), ('1970s', ['Microprocessors,', 'timers, counters']),
          ('1980s', ['Networking,', 'PC software']), ('1993', ['IEC 61131-3', 'languages']), ('2000s+', ['Ethernet, PACs,', 'remote I/O'])]
    y = 110
    d.line([(30, y), (695, y)], INK, True)
    for k, (yr, ls) in enumerate(ev):
        x = 60 + k * 100
        c = ORANGE if k == 0 else (GREEN if k in (1, 2) else BLUE)
        d.circle(x, y, 8, c, c)
        d.text(x, y - 22, yr, c, 14, b=True)
        d.lines(x, y + 46, ls, INK, 12)
    caption(d, '"Five hours to find the fault and five minutes to fix it" was the relay-panel problem PLCs solved')
    d.save('fia-timeline.svg')


def relay():
    d = D(720, 290, 'An electromechanical relay: current in the coil pulls the armature, which moves the contacts; normally open closes and normally closed opens.')
    # coil
    for k in range(6):
        d.add(f'<path d="M110 {80+k*18} q 30 9 0 18" fill="none" stroke="{ORANGE}" stroke-width="2.5"/>')
    d.box(80, 74, 20, 120, None, MUTED, fill='#e2e8f0', rx=2)
    d.line([(110, 80), (40, 80)], ORANGE, False)
    d.line([(110, 188), (40, 188)], ORANGE, False)
    d.text(40, 70, 'Coil (input)', ORANGE, 13, 'start', b=True)
    d.text(110, 220, 'Electromagnet', MUTED, 12)
    # armature pivot
    d.dot(200, 210, INK, 5)
    d.line([(200, 210), (330, 130)], INK, False, 4)
    d.text(240, 235, 'Armature (spring returns it)', MUTED, 12, 'start')
    d.line([(170, 130), (196, 150)], MUTED, True, 1.5, True)
    d.text(150, 120, 'pull', MUTED, 12)
    # contacts
    d.dot(330, 130, INK, 6)
    d.line([(330, 130), (470, 130)], INK, False)
    d.line([(390, 92), (470, 92)], BLUE, False)
    d.dot(390, 92, BLUE, 5)
    d.line([(390, 168), (470, 168)], RED, False)
    d.dot(345, 158, RED, 5)
    d.line([(345, 158), (390, 168)], RED, False)
    d.text(480, 96, 'NO contact: closes when energized', BLUE, 12.5, 'start')
    d.text(480, 134, 'Common', INK, 13, 'start')
    d.text(480, 172, 'NC contact: opens when energized', RED, 12.5, 'start')
    # symbols
    d.contact(520, 236, False, BLUE)
    d.text(560, 241, 'NO', BLUE, 13, 'start', b=True)
    d.contact(630, 236, True, RED)
    d.text(670, 241, 'NC', RED, 13, 'start', b=True)
    caption(d, 'A small coil current switches a separate, possibly much larger, contact circuit')
    d.save('fia-relay.svg')


def relay_vs_plc():
    d = D(720, 300, 'Hard-wired relay panel versus PLC: the same field devices, but in the PLC the logic is a program.')
    d.text(180, 26, 'Relay panel', ORANGE, 15, b=True)
    d.text(540, 26, 'PLC', GREEN, 15, b=True)
    d.box(30, 40, 300, 200, None, ORANGE, fill=SOFT[ORANGE])
    import random
    random.seed(4)
    pts = [(70 + 60 * (k % 4), 70 + 50 * (k // 4)) for k in range(12)]
    for x, y in pts:
        d.box(x - 16, y - 12, 32, 24, 'CR', ORANGE, 10)
    for k in range(18):
        a, b = random.sample(pts, 2)
        d.line([(a[0] + 16, a[1]), ((a[0] + b[0]) / 2 + 8, a[1]), ((a[0] + b[0]) / 2 + 8, b[1]), (b[0] - 16, b[1])], MUTED, False, 1)
    d.text(180, 262, 'Logic = wiring between relays', INK, 13)
    d.text(180, 280, 'Change = rewire, re-document, re-test', MUTED, 12, i=True)
    d.box(390, 40, 300, 200, None, GREEN, fill=SOFT[GREEN])
    d.box(410, 70, 70, 140, ['Input', 'module'], BLUE, 12)
    d.box(600, 70, 70, 140, ['Output', 'module'], ORANGE, 12)
    d.box(495, 90, 90, 100, None, GREEN)
    for k in range(4):
        y = 108 + k * 20
        d.line([(503, y), (577, y)], GREEN, False, 1.5)
        d.line([(520, y - 6), (520, y + 6)], GREEN, False, 1.5)
        d.line([(526, y - 6), (526, y + 6)], GREEN, False, 1.5)
        d.circle(560, y, 5, GREEN, '#fff', 1.5)
    d.text(540, 225, 'ladder program in memory', GREEN, 12)
    d.text(540, 262, 'Logic = program in memory', INK, 13)
    d.text(540, 280, 'Change = edit and download', MUTED, 12, i=True)
    d.save('fia-relay-vs-plc.svg')


# ============================ Lesson 2 ====================================
def plc_parts():
    d = D(720, 330, 'Parts of a PLC: power supply, CPU (processor and memory), input module, output module and programming device.')
    d.box(190, 40, 340, 190, None, INK, fill=SOFT[INK], dash=True)
    d.text(360, 62, 'PLC rack / housing', MUTED, 12)
    d.box(210, 80, 80, 130, ['Power', 'supply'], RED, 13)
    d.box(305, 80, 100, 130, ['CPU', '', 'processor', '+ memory'], GREEN, 13)
    d.box(420, 80, 45, 130, None, BLUE)
    d.box(470, 80, 45, 130, None, ORANGE)
    d.add(f'<text transform="translate(447 145) rotate(-90)" font-size="12" text-anchor="middle" fill="{BLUE}">Input module</text>')
    d.add(f'<text transform="translate(497 145) rotate(-90)" font-size="12" text-anchor="middle" fill="{ORANGE}">Output module</text>')
    d.line([(210, 220), (515, 220)], MUTED, False, 3)
    d.text(360, 246, 'backplane: data bus and power bus', MUTED, 12)
    d.box(20, 90, 120, 50, ['Input devices'], BLUE, 13)
    d.text(80, 160, 'switches, sensors', MUTED, 12)
    d.line([(140, 115), (180, 115), (180, 30), (442, 30), (442, 80)], BLUE)
    d.box(580, 90, 120, 50, ['Output devices'], ORANGE, 13)
    d.text(640, 160, 'lamps, valves, motors', MUTED, 12)
    d.line([(492, 80), (492, 20), (640, 20), (640, 90)], ORANGE)
    d.box(30, 260, 150, 44, ['Mains 230 V AC'], RED, 13)
    d.line([(180, 282), (250, 282), (250, 210)], RED)
    d.box(560, 260, 140, 44, ['Programming', 'device / PC'], PINK, 12)
    d.line([(560, 282), (355, 282), (355, 210)], PINK, True, 2, False, True)
    d.save('fia-plc-parts.svg')


def fixed_modular():
    d = D(720, 280, 'Fixed I/O PLC in one package versus modular PLC with plug-in modules in a rack.')
    d.text(170, 28, 'Fixed (compact, "brick")', BLUE, 15, b=True)
    d.box(40, 50, 260, 150, None, BLUE, fill=SOFT[BLUE])
    for k in range(10):
        d.circle(62 + k * 24, 68, 6, BLUE, '#fff', 1.5)
        d.circle(62 + k * 24, 182, 6, ORANGE, '#fff', 1.5)
    d.text(170, 92, 'inputs I0 ... I9', BLUE, 11)
    d.text(170, 166, 'outputs Q0 ... Q9', ORANGE, 11)
    d.box(110, 108, 120, 40, ['PSU + CPU + I/O'], GREEN, 12)
    d.lines(170, 238, ['One unit, fixed number of I/O points', 'Cheap, small; a failed point may mean replacing the unit'], INK, 12)
    d.text(530, 28, 'Modular (rack)', GREEN, 15, b=True)
    d.box(380, 50, 310, 150, None, GREEN, fill=SOFT[GREEN])
    labels = [('PS', RED), ('CPU', GREEN), ('DI', BLUE), ('DI', BLUE), ('DO', ORANGE), ('AI', PINK), ('', MUTED)]
    for k, (s, c) in enumerate(labels):
        d.box(392 + k * 42, 62, 36, 126, s, c, 12, dash=(s == ''))
    d.text(659, 210, 'empty slot', MUTED, 11)
    d.lines(535, 238, ['Pick the modules you need, add more later', 'Swap one faulty module without touching the rest'], INK, 12)
    d.save('fia-fixed-modular.svg')


def compact_cost():
    d = D(720, 300, 'Cost against number of I/O points: compact PLCs are cheapest for small systems; modular PLCs or field-bus extension win beyond the local I/O limit.')
    x0, y0, x1, y1 = 80, 250, 680, 30
    d.line([(x0, y0), (x1, y0)], INK)
    d.line([(x0, y0), (x0, y1)], INK)
    d.text(x1, y0 + 30, 'number of I/O points', INK, 13, 'end')
    d.add(f'<text transform="translate(40 140) rotate(-90)" font-size="13" text-anchor="middle" fill="{INK}">cost</text>')
    d.line([(x0, 200), (300, 140)], BLUE, False, 3)
    d.text(140, 158, 'compact PLC', BLUE, 13, 'start', b=True)
    d.text(300, 128, 'fixed I/O maximum', BLUE, 11)
    pts = []
    for k in range(9):
        xa = x0 + 40 + k * 55
        ya = 190 - k * 14
        pts += [(xa, ya), (xa + 55, ya)]
        if k < 8:
            pts.append((xa + 55, ya - 14))
    d.line(pts[:-1], GREEN, False, 3)
    d.text(380, 170, 'modular PLC (add a module at a time)', GREEN, 13, 'start', b=True)
    d.line([(470, y0), (470, y1)], MUTED, False, 1.5, True)
    d.text(470, y1 - 6, 'limit of local I/O', MUTED, 12)
    d.line([(470, 95), (680, 60)], ORANGE, False, 3, True)
    d.text(600, 50, 'field-bus extension', ORANGE, 13, b=True)
    d.save('fia-compact-cost.svg')


def process_relay():
    d = D(720, 300, 'Hard-wired relay ladder for the mixer: the motor starter coil M is energized when the level switch and the lid switch are both closed, or when the jog push button is pressed; an overload contact OL protects it.')
    L1, L2 = 60, 660
    d.line([(L1, 40), (L1, 250)], INK, False, 3)
    d.line([(L2, 40), (L2, 250)], INK, False, 3)
    d.text(L1, 30, 'L1', INK, 14, b=True)
    d.text(L2, 30, 'L2', INK, 14, b=True)
    d.text(360, 30, '230 V AC', MUTED, 12)
    y = 110
    d.line([(L1, y), (176, y)], INK, False)
    d.contact(190, y, False, BLUE, ['Level switch', '(tank full)'])
    d.line([(204, y), (306, y)], INK, False)
    d.contact(320, y, False, BLUE, ['Lid closed', 'switch'])
    d.line([(334, y), (465, y)], INK, False)
    d.circle(480, y, 15, ORANGE, label='M', fs=13)
    d.text(480, y + 34, 'motor starter coil', ORANGE, 12)
    d.line([(495, y), (566, y)], INK, False)
    d.contact(580, y, True, RED, ['Overload', 'OL'])
    d.line([(594, y), (L2, y)], INK, False)
    y2 = 200
    d.line([(L1 + 60, y), (L1 + 60, y2), (176, y2)], INK, False)
    d.dot(L1 + 60, y)
    d.contact(190, y2, False, BLUE, None)
    d.text(190, y2 + 34, 'Jog push button', BLUE, 12)
    d.line([(204, y2), (400, y2), (400, y)], INK, False)
    d.dot(400, y)
    caption(d, 'Every contact and every link here is a physical wire in the panel')
    d.save('fia-process-relay.svg')


def process_wiring():
    d = D(720, 330, 'Wiring the mixer to a PLC: three switches go to input terminals I:1/0, I:1/1 and I:1/2; the motor starter coil is wired to output terminal O:2/0.')
    d.box(250, 40, 220, 250, None, GREEN, fill=SOFT[GREEN])
    d.text(360, 62, 'PLC', GREEN, 16, b=True)
    d.box(262, 80, 90, 190, None, BLUE)
    d.text(307, 98, 'Input slot 1', BLUE, 11)
    d.box(368, 80, 90, 190, None, ORANGE)
    d.text(413, 98, 'Output slot 2', ORANGE, 11)
    ins = ['Level switch', 'Lid switch', 'Jog button']
    d.line([(40, 60), (40, 290)], RED, False, 2)
    d.text(40, 50, 'L1', RED, 13, b=True)
    for k, s in enumerate(ins):
        y = 130 + k * 45
        d.dot(40, y, RED)
        d.line([(40, y), (90, y)], RED, False)
        d.line([(90, y), (115, y - 12)], BLUE, False, 2.5)
        d.dot(90, y, BLUE, 3)
        d.dot(120, y, BLUE, 3)
        d.text(105, y - 18, s, BLUE, 12)
        d.line([(120, y), (272, y)], BLUE, False)
        d.circle(278, y, 6, BLUE, '#fff', 1.5)
        d.text(300, y + 5, str(k), BLUE, 12, mono=True)
        d.text(160, y + 16, f'I:1/{k}', BLUE, 11, mono=True)
    d.circle(278, 260, 6, MUTED, '#fff', 1.5)
    d.text(306, 264, 'COM', MUTED, 11)
    d.line([(272, 260), (200, 260), (200, 300), (680, 300), (680, 60)], MUTED, False, 1.5)
    d.text(690, 50, 'N / L2', MUTED, 12)
    d.circle(452, 130, 6, ORANGE, '#fff', 1.5)
    d.text(430, 134, '0', ORANGE, 12, mono=True)
    d.line([(458, 130), (560, 130)], ORANGE, False)
    d.circle(575, 130, 15, ORANGE, label='M', fs=13)
    d.text(575, 164, 'motor starter', ORANGE, 12)
    d.text(510, 120, 'O:2/0', ORANGE, 11, mono=True)
    d.line([(590, 130), (680, 130)], ORANGE, False)
    d.circle(452, 220, 6, RED, '#fff', 1.5)
    d.text(430, 224, 'L1', RED, 11)
    d.line([(458, 220), (500, 220), (500, 290), (40, 290)], RED, False, 1.5)
    caption(d, 'The wiring only connects devices to terminals; it no longer decides the logic')
    d.save('fia-process-wiring.svg')


def ladder(name, title, rungs_fn, h=260, cap=None):
    d = D(720, h, title)
    L1, L2 = 50, 670
    d.line([(L1, 30), (L1, h - 40)], INK, False, 3)
    d.line([(L2, 30), (L2, h - 40)], INK, False, 3)
    rungs_fn(d, L1, L2)
    if cap:
        caption(d, cap)
    d.save(name)


def process_ladder():
    def f(d, L1, L2):
        y = 100
        d.line([(L1, y), (166, y)], INK, False)
        d.contact(180, y, False, BLUE, 'Level switch', 'I:1/0')
        d.line([(194, y), (306, y)], INK, False)
        d.contact(320, y, False, BLUE, 'Lid switch', 'I:1/1')
        d.line([(334, y), (565, y)], INK, False)
        d.coil(580, y, ORANGE, 'Motor starter', 'O:2/0')
        d.line([(595, y), (L2, y)], INK, False)
        y2 = 180
        d.line([(110, y), (110, y2), (166, y2)], INK, False)
        d.dot(110, y)
        d.contact(180, y2, False, BLUE, None, 'I:1/2')
        d.text(250, y2 + 5, 'Jog button', MUTED, 12, 'start')
        d.line([(194, y2), (230, y2)], INK, False)
        d.line([(350, y2), (420, y2), (420, y)], INK, False)
        d.dot(420, y)
    ladder('fia-process-ladder.svg', 'PLC ladder program for the mixer: contacts I:1/0 and I:1/1 in series, in parallel with I:1/2, drive output coil O:2/0.',
           f, 250, 'The same logic, now stored as instructions; the overload stays hard-wired in the starter circuit')


def modified_ladder():
    def f(d, L1, L2):
        y = 100
        d.line([(L1, y), (166, y)], INK, False)
        d.contact(180, y, False, BLUE, 'Level switch', 'I:1/0')
        d.line([(194, y), (306, y)], INK, False)
        d.contact(320, y, False, BLUE, 'Lid switch', 'I:1/1')
        d.line([(334, y), (565, y)], INK, False)
        d.coil(580, y, ORANGE, 'Motor starter', 'O:2/0')
        d.line([(595, y), (L2, y)], INK, False)
        y2 = 180
        d.line([(260, y), (260, y2), (306, y2)], GREEN, False, 2.5)
        d.dot(260, y, GREEN)
        d.contact(320, y2, False, GREEN, None, 'I:1/2')
        d.text(390, y2 + 5, 'Jog button (moved)', GREEN, 12, 'start')
        d.line([(334, y2), (380, y2)], GREEN, False, 2.5)
        d.line([(520, y2), (540, y2), (540, y)], GREEN, False, 2.5)
        d.dot(540, y, GREEN)
    ladder('fia-modified-ladder.svg', 'Modified ladder: the jog button I:1/2 now bypasses only the lid switch, so jogging works only when the tank level switch is closed.',
           f, 250, 'New rule: jog only when the tank is full. Same wiring, two instructions moved')


# ============================ Lesson 3 ====================================


def data_flow():
    d = D(720, 250, 'Data flow in a PLC: input modules write the input image table, the program reads it and writes the output image table, which drives the output modules.')
    bx = [(20, 'Input', 'modules', BLUE), (160, 'Input image', 'table', BLUE), (300, 'User', 'program', GREEN), (440, 'Output image', 'table', ORANGE), (580, 'Output', 'modules', ORANGE)]
    for x, a, b, c in bx:
        d.box(x, 70, 120, 70, [a, b], c, 14, fill=SOFT[c])
    for k in range(4):
        d.line([(bx[k][0] + 120, 105), (bx[k + 1][0], 105)], INK)
    d.text(80, 60, 'field voltages', MUTED, 11)
    d.text(220, 60, 'bits: 1 = ON', MUTED, 11)
    d.text(360, 60, 'examine and compare', MUTED, 11)
    d.text(500, 60, 'bits set by program', MUTED, 11)
    d.text(640, 60, 'switch the loads', MUTED, 11)
    d.line([(80, 170), (80, 200), (220, 200), (220, 140)], BLUE)
    d.text(150, 220, 'input scan', BLUE, 13, b=True)
    d.line([(500, 140), (500, 200), (640, 200), (640, 170)], ORANGE)
    d.text(570, 220, 'output scan', ORANGE, 13, b=True)
    d.text(360, 175, 'program scan', GREEN, 13, b=True)
    caption(d, 'The program never touches the terminals directly; it works on the two image tables')
    d.save('fia-data-flow.svg')


def scan_example():
    d = D(720, 345, 'Following one signal through the scan: a closed push button sets input bit I:3/6, the program sets output bit O:4/7, and the output scan lights the lamp.')
    cols = [(120, 'Input scan', BLUE), (360, 'Program scan', GREEN), (600, 'Output scan', ORANGE)]
    for x, s, c in cols:
        d.text(x, 30, s, c, 15, b=True)
    rows = [('Push button', 70), ('Input image I:3/6', 125), ('Rung  ─┤ I:3/6 ├─( O:4/7 )─', 180), ('Output image O:4/7', 235), ('Lamp', 290)]
    for s, y in rows:
        d.text(20, y + 5, '', INK)
    states = [  # (button, in bit, rung true, out bit, lamp) after each phase
        ('closed', '1', '?', '0', 'off'), ('closed', '1', 'true', '1', 'off'), ('closed', '1', 'true', '1', 'ON')]
    labels = ['Push button', 'I:3/6', 'Rung', 'O:4/7', 'Lamp']
    for k, (x, s, c) in enumerate(cols):
        d.box(x - 105, 45, 210, 265, None, c, fill=SOFT[c], dash=True)
        for j, val in enumerate(states[k]):
            y = 85 + j * 48
            hot = (k == 0 and j == 1) or (k == 1 and j in (2, 3)) or (k == 2 and j == 4)
            d.text(x - 90, y + 5, labels[j], INK, 13, 'start')
            d.box(x + 10, y - 15, 80, 30, val, PINK if hot else MUTED, 13, b=hot)
    for k in range(2):
        d.line([(cols[k][0] + 108, 175), (cols[k + 1][0] - 108, 175)], INK)
    caption(d, 'Pink = what changes in that phase. The lamp lights only at the next output scan')
    d.save('fia-scan-example.svg')


def scan_timing():
    d = D(720, 260, 'Timing diagram: input reads happen once per scan; a pulse shorter than one scan can fall between two reads and is never seen.')
    x0, x1 = 90, 690
    d.text(20, 70, 'Scans', INK, 13, 'start', b=True)
    T = 120
    for k in range(5):
        xa = x0 + k * T
        d.box(xa, 52, 24, 26, 'R', BLUE, 11, fill=SOFT[BLUE])
        d.box(xa + 24, 52, 72, 26, 'program', GREEN, 11, fill=SOFT[GREEN])
        d.box(xa + 96, 52, 24, 26, 'W', ORANGE, 11, fill=SOFT[ORANGE])
    d.text(20, 140, 'Input A', INK, 13, 'start', b=True)
    d.line([(x0, 145), (x0 + 140, 145), (x0 + 140, 115), (x0 + 330, 115), (x0 + 330, 145), (x1, 145)], BLUE, False, 2.5)
    d.text(x0 + 235, 108, 'long pulse: seen', BLUE, 12)
    d.text(20, 210, 'Input B', INK, 13, 'start', b=True)
    d.line([(x0, 215), (x0 + 395, 215), (x0 + 395, 185), (x0 + 450, 185), (x0 + 450, 215), (x1, 215)], RED, False, 2.5)
    d.text(x0 + 422, 178, 'short pulse: missed', RED, 12, b=True)
    for k in range(5):
        xr = x0 + k * T + 12
        d.line([(xr, 80), (xr, 225)], MUTED, False, 1, True)
    caption(d, 'R = read inputs, W = write outputs. A pulse must last longer than one scan to be caught reliably')
    d.save('fia-scan-timing.svg')


# ============================ Lesson 4 ====================================
def cpu_block():
    d = D(720, 300, 'Block diagram of the CPU module: the processor and memory share a bus with the I/O interface and communication ports; the power supply feeds all of them.')
    d.box(170, 40, 380, 200, None, GREEN, fill=SOFT[GREEN])
    d.text(360, 62, 'CPU module', GREEN, 15, b=True)
    d.box(190, 80, 140, 60, ['Microprocessor', '(ALU, registers)'], GREEN, 13)
    d.box(390, 80, 140, 60, ['Memory', 'ROM · RAM · flash'], BLUE, 13)
    d.line([(190, 175), (530, 175)], INK, False, 4)
    d.text(360, 195, 'internal bus: address, data, control', MUTED, 11)
    d.line([(260, 140), (260, 175)], INK, True, 2, False, True)
    d.line([(460, 140), (460, 175)], INK, True, 2, False, True)
    d.box(190, 205, 150, 26, 'Diagnostics / LEDs', MUTED, 11)
    d.box(380, 205, 150, 26, 'Real-time clock', MUTED, 11)
    d.box(20, 150, 120, 50, ['Comms port', 'PC / HMI / network'], PINK, 11)
    d.line([(140, 175), (190, 175)], PINK, True, 2, False, True)
    d.box(590, 120, 110, 110, ['I/O modules', 'via backplane'], ORANGE, 13)
    d.line([(530, 175), (590, 175)], ORANGE, True, 2, False, True)
    d.box(20, 40, 120, 50, ['Power supply', '5 V DC'], RED, 12)
    d.line([(140, 65), (170, 65)], RED)
    d.text(360, 275, 'Many PLCs put the processor, memory and power supply in one module or one housing', MUTED, 12, i=True)
    d.save('fia-cpu-block.svg')


def architecture():
    d = D(720, 340, 'General PLC hardware architecture: CPU, memory and real-time clock on a parallel bus with digital and analog I/O, serial and Ethernet controllers, field-bus controller and an extension bus.')
    d.line([(40, 150), (700, 150)], INK, False, 5)
    d.text(700, 172, 'parallel bus', MUTED, 12, 'end')
    top = [(60, 'CPU', GREEN), (160, 'Real-time', 'clock', MUTED), (260, 'Flash /', 'EPROM', BLUE), (360, 'RAM', None, BLUE), (460, 'Serial', 'controller', PINK), (560, 'Ethernet', 'controller', PINK)]
    for t in top:
        x, a = t[0], t[1]
        if len(t) == 3:
            c = t[2]
            ls = [a]
        else:
            ls = [a, t[2]] if t[2] else [a]
            c = t[3]
        d.box(x, 50, 90, 56, ls, c, 13)
        d.line([(x + 45, 106), (x + 45, 150)], c, True, 2, False, True)
    d.text(505, 36, 'RS-232 / RS-485', PINK, 11)
    d.text(605, 36, 'to network', PINK, 11)
    bot = [(60, ['Digital', 'input'], BLUE, 'buffers, filters'), (160, ['Digital', 'output'], ORANGE, 'relays, transistors'),
           (260, ['ADC'], BLUE, 'signal conditioning'), (360, ['DAC'], ORANGE, 'amplifiers'),
           (460, ['Field-bus', 'controller'], PINK, 'to remote I/O'), (560, ['Extension', 'bus'], MUTED, 'more modules')]
    for x, ls, c, s in bot:
        d.box(x, 190, 90, 56, ls, c, 13)
        d.line([(x + 45, 150), (x + 45, 190)], c, True, 2, False, True)
        d.text(x + 45, 268, s, MUTED, 11)
        d.line([(x + 45, 246), (x + 45, 256)], c, False)
    d.text(210, 300, 'direct inputs and outputs', INK, 13, b=True)
    d.text(560, 300, 'external I/O', INK, 13, b=True)
    caption(d, 'Like a small computer, but built for heat, dust, vibration and electrical noise')
    d.save('fia-architecture.svg')




def modes():
    d = D(720, 280, 'Processor mode key switch with three positions: PROG, REM and RUN, and what each allows.')
    cx, cy = 150, 140
    d.circle(cx, cy, 80, INK, SOFT[INK], 3)
    for ang, s, c in [(-140, 'PROG', BLUE), (-90, 'REM', PINK), (-40, 'RUN', GREEN)]:
        t = math.radians(ang)
        d.text(cx + 104 * math.cos(t), cy + 104 * math.sin(t) + 5, s, c, 15, b=True)
        d.line([(cx + 70 * math.cos(t), cy + 70 * math.sin(t)), (cx + 80 * math.cos(t), cy + 80 * math.sin(t))], c, False, 3)
    d.line([(cx, cy), (cx + 55 * math.cos(math.radians(-40)), cy + 55 * math.sin(math.radians(-40)))], INK, False, 10)
    d.circle(cx, cy, 14, INK, '#fff', 3)
    rows = [('RUN', GREEN, ['Scans the program and drives outputs', 'No editing, no mode change from the PC']),
            ('PROG', BLUE, ['Program not scanned, outputs OFF', 'Enter and edit the program']),
            ('REM', PINK, ['Mode is chosen from the PC / HMI:', 'remote run, remote program or test'])]
    for k, (s, c, ls) in enumerate(rows):
        y = 60 + k * 75
        d.box(300, y - 26, 400, 60, None, c, fill=SOFT[c])
        d.text(320, y + 8, s, c, 15, 'start', b=True)
        d.lines(390, y + 3, ls, INK, 12.5, 'start')
    caption(d, 'Take the key out in RUN to stop anyone changing the program or the mode')
    d.save('fia-modes.svg')


def memory_units():
    d = D(720, 250, 'Memory units: a bit holds 0 or 1, a byte is 8 bits, a word is 16 bits; 1K of memory is 1024 locations.')
    bits = '0110100111001010'
    x0 = 120
    for k, b in enumerate(bits):
        c = PINK if k == 15 else (BLUE if k >= 8 else ORANGE)
        d.box(x0 + k * 32, 70, 30, 36, b, c, 15)
        d.text(x0 + k * 32 + 15, 124, str(15 - k), MUTED, 10)
    d.text(60, 93, 'word', INK, 14, b=True)
    d.line([(x0, 145), (x0 + 254, 145)], ORANGE, True, 2, False, True)
    d.text(x0 + 127, 165, 'byte (8 bits)', ORANGE, 12)
    d.line([(x0 + 258, 145), (x0 + 510, 145)], BLUE, True, 2, False, True)
    d.text(x0 + 383, 165, 'byte (8 bits)', BLUE, 12)
    d.line([(x0 + 495, 40), (x0 + 495, 68)], PINK)
    d.text(x0 + 495, 34, 'one bit', PINK, 12)
    d.text(x0 + 255, 205, 'bit numbers 15 ... 0', MUTED, 12)
    caption(d, 'Memory size: 1K = 1024 words. A "4K" PLC holds 4096 words of program and data')
    d.save('fia-memory-units.svg')


def memory_types():
    d = D(720, 290, 'PLC memory types: volatile RAM needs a battery; non-volatile ROM, EPROM, EEPROM and flash keep their contents without power.')
    d.box(290, 20, 140, 40, 'PLC memory', INK, 14, b=True)
    d.box(90, 100, 160, 44, ['Volatile', 'lost without power'], RED, 12)
    d.box(460, 100, 180, 44, ['Non-volatile', 'kept without power'], GREEN, 12)
    d.line([(330, 60), (170, 100)], INK)
    d.line([(390, 60), (550, 100)], INK)
    d.box(100, 190, 140, 60, ['RAM', '(read/write)'], RED, 13)
    d.text(170, 270, 'fast; battery or capacitor back-up', MUTED, 11)
    d.line([(170, 144), (170, 190)], RED)
    nv = [('ROM', ['operating', 'system'], 305), ('EPROM', ['erased by', 'UV light'], 415), ('EEPROM', ['erased', 'electrically'], 525), ('Flash', ['fast', 'EEPROM'], 635)]
    for s, t, x in nv:
        d.box(x - 52, 186, 104, 68, [s] + t, GREEN, 11.5)
        d.line([(550, 144), (x, 190)], GREEN)
    d.save('fia-memory-types.svg')


def power_holdup():
    d = D(720, 240, 'Hold-up time: when the mains drops, the PLC power supply keeps its 5 V DC output for a short time (10 ms to 3 s) before shutting down safely.')
    x0 = 80
    d.text(20, 70, 'Mains', INK, 13, 'start', b=True)
    pts = []
    for k in range(200):
        x = x0 + k * 1.5
        pts.append((x, 70 - 22 * math.sin(k * 0.35)))
    d.line(pts, BLUE, False, 2)
    d.line([(x0 + 300, 70), (680, 70)], BLUE, False, 2)
    d.text(x0 + 300, 100, 'power lost', RED, 12, b=True)
    d.text(20, 170, '5 V DC', INK, 13, 'start', b=True)
    d.line([(x0, 150), (x0 + 430, 150), (x0 + 460, 190), (680, 190)], GREEN, False, 3)
    d.line([(x0 + 300, 40), (x0 + 300, 210)], RED, False, 1.5, True)
    d.line([(x0 + 430, 120), (x0 + 430, 210)], MUTED, False, 1.5, True)
    d.line([(x0 + 302, 205), (x0 + 428, 205)], ORANGE, True, 2, False, True)
    d.text(x0 + 365, 225, 'hold-up time', ORANGE, 13, b=True)
    d.save('fia-power-holdup.svg')


# ============================ Lesson 5 ====================================
def racks():
    d = D(720, 320, 'Master, local and remote racks: the master rack holds the CPU; a local rack sits nearby; a remote rack far away links through a communication module and cable.')
    def rack(x, y, mods, title, c):
        d.box(x, y, len(mods) * 34 + 16, 110, None, c, fill=SOFT[c])
        d.text(x + (len(mods) * 34 + 16) / 2, y - 10, title, c, 14, b=True)
        for k, (s, cc) in enumerate(mods):
            d.box(x + 8 + k * 34, y + 10, 30, 90, s, cc, 10)
    rack(30, 60, [('PS', RED), ('CPU', GREEN), ('I', BLUE), ('O', ORANGE), ('C', PINK)], 'Master rack (CPU)', GREEN)
    rack(270, 60, [('PS', RED), ('IOP', MUTED), ('I', BLUE), ('I', BLUE), ('O', ORANGE)], 'Local rack', BLUE)
    rack(500, 170, [('PS', RED), ('C', PINK), ('I', BLUE), ('O', ORANGE), ('O', ORANGE)], 'Remote rack', ORANGE)
    d.line([(212, 115), (270, 115)], INK, True, 3, False, True)
    d.text(241, 100, 'short cable', MUTED, 11)
    d.line([(178, 160), (178, 235), (500, 235)], PINK, True, 3, True, True)
    d.text(340, 228, 'twisted pair, coax or fibre: up to km', PINK, 12)
    d.lines(490, 70, ['C = communication module', 'IOP = I/O processor', 'PS = power supply'], MUTED, 11, 'start')
    caption(d, 'Remote I/O saves wiring: field devices connect near the machine, one cable runs back to the CPU')
    d.save('fia-racks.svg')




def tag_address():
    d = D(720, 250, 'Tag-based addressing: the program uses descriptive tag names such as Tank_Full and Mixer_Motor, which are linked to physical I/O points in a tag table.')
    d.box(30, 40, 300, 160, None, GREEN, fill=SOFT[GREEN])
    d.text(180, 62, 'Program uses names', GREEN, 13, b=True)
    d.line([(50, 120), (310, 120)], INK, False)
    d.contact(110, 120, False, BLUE, 'Tank_Full')
    d.contact(190, 120, False, BLUE, 'Lid_Closed')
    d.box(250, 112, 0, 0)
    d.coil(270, 120, ORANGE, 'Mixer_Motor')
    d.box(390, 40, 300, 160, None, MUTED, fill='#fff')
    d.text(540, 62, 'Tag table', INK, 13, b=True)
    rows = [('Tag name', 'Type', 'I/O point'), ('Tank_Full', 'BOOL', 'Local:1:I.Data.0'), ('Lid_Closed', 'BOOL', 'Local:1:I.Data.1'), ('Mixer_Motor', 'BOOL', 'Local:2:O.Data.0')]
    for k, (a, b, c) in enumerate(rows):
        y = 92 + k * 26
        bb = k == 0
        d.text(400, y, a, INK, 12, 'start', b=bb)
        d.text(500, y, b, MUTED, 12, 'start', b=bb)
        d.text(550, y, c, BLUE, 11, 'start', b=bb, mono=not bb)
    d.line([(330, 120), (390, 120)], INK, True, 2, True, True)
    caption(d, 'Names make the program readable; the I/O point can be changed in one place')
    d.save('fia-tag-address.svg')


def ac_input():
    d = D(720, 300, 'Discrete AC input module: in the power section a bridge rectifier, RC filter and threshold detector turn the AC field signal into DC; an optical isolator passes it to the logic section.')
    d.box(20, 40, 470, 190, None, RED, fill=SOFT[RED], dash=True)
    d.text(255, 60, 'Power section (field side)', RED, 13, b=True)
    d.box(510, 40, 190, 190, None, GREEN, fill=SOFT[GREEN], dash=True)
    d.text(605, 60, 'Logic section (PLC side)', GREEN, 13, b=True)
    blocks = [(40, ['Field', 'switch'], BLUE), (130, ['Bridge', 'rectifier'], RED), (230, ['RC filter', '(debounce)'], RED), (330, ['Threshold', 'detector'], RED)]
    for x, ls, c in blocks:
        d.box(x, 100, 80, 60, ls, c, 12)
    for k in range(3):
        d.line([(blocks[k][0] + 80, 130), (blocks[k + 1][0], 130)], INK)
    # opto
    d.box(430, 100, 100, 60, None, PINK)
    d.add(f'<path d="M448 118 L468 118 L458 138 Z" fill="{PINK}"/>')
    d.line([(448, 140), (468, 140)], PINK, False)
    d.line([(472, 120), (492, 128)], PINK, True, 1.5)
    d.line([(472, 132), (492, 140)], PINK, True, 1.5)
    d.line([(505, 115), (505, 145)], PINK, False, 2.5)
    d.text(450, 92, 'opto-isolator', PINK, 12, b=True)
    d.line([(410, 130), (430, 130)], INK)
    d.box(560, 100, 110, 60, ['Logic circuit', 'to backplane'], GREEN, 12)
    d.line([(530, 130), (560, 130)], INK)
    d.circle(380, 205, 7, ORANGE, ORANGE)
    d.text(395, 210, 'status LED', ORANGE, 12, 'start')
    d.line([(370, 160), (378, 196)], ORANGE, False, 1.5)
    d.text(80, 85, '120/230 V AC', BLUE, 11)
    caption(d, 'Light, not wire, crosses the isolation barrier: a spike in the field cannot reach the CPU')
    d.save('fia-ac-input.svg')


def ac_output():
    d = D(720, 260, 'Discrete AC output module: the logic circuit drives an optical isolator, which fires a triac switch that connects the load to L1; a status LED shows the output state.')
    d.box(20, 40, 210, 160, None, GREEN, fill=SOFT[GREEN], dash=True)
    d.text(125, 60, 'Logic section', GREEN, 13, b=True)
    d.box(250, 40, 450, 160, None, RED, fill=SOFT[RED], dash=True)
    d.text(475, 60, 'Power section', RED, 13, b=True)
    d.box(40, 95, 90, 60, ['Output bit', 'from CPU'], GREEN, 12)
    d.box(150, 95, 70, 60, ['Logic', 'circuit'], GREEN, 12)
    d.line([(130, 125), (150, 125)], INK)
    d.box(260, 95, 90, 60, ['Optical', 'isolator'], PINK, 12)
    d.line([(220, 125), (260, 125)], INK)
    d.box(380, 95, 100, 60, ['Triac', 'switch'], ORANGE, 12)
    d.line([(350, 125), (380, 125)], INK)
    d.box(510, 95, 70, 60, ['Fuse'], MUTED, 12)
    d.line([(480, 125), (510, 125)], INK)
    d.circle(640, 125, 22, ORANGE, label='Load', fs=11)
    d.line([(580, 125), (618, 125)], INK)
    d.line([(662, 125), (690, 125), (690, 225), (430, 225), (430, 155)], BLUE, False)
    d.text(560, 245, 'L1 / N from the field supply', BLUE, 12)
    d.circle(305, 180, 7, ORANGE, ORANGE)
    d.text(320, 185, 'status LED', ORANGE, 12, 'start')
    d.save('fia-ac-output.svg')


def switching():
    d = D(720, 260, 'Output switching elements: a relay contact (AC or DC, slow), a triac (AC only) and a transistor (DC only, fastest).')
    cols = [(120, 'Relay', 'AC or DC loads', 'slow, wears; fully isolated', ORANGE),
            (360, 'Triac', 'AC loads only', 'no moving parts; small leakage', RED),
            (600, 'Transistor', 'DC loads only', 'fastest; small leakage', BLUE)]
    for x, a, b, c, col in cols:
        d.box(x - 100, 30, 200, 150, None, col, fill=SOFT[col])
        d.text(x, 54, a, col, 15, b=True)
        d.text(x, 200, b, INK, 13, b=True)
        d.text(x, 220, c, MUTED, 12)
    # relay symbol
    d.line([(60, 120), (100, 120), (135, 100)], ORANGE, False, 2.5)
    d.dot(100, 120, ORANGE)
    d.line([(140, 120), (180, 120)], ORANGE, False, 2.5)
    d.dot(140, 120, ORANGE)
    d.box(95, 140, 50, 22, 'coil', ORANGE, 10)
    d.line([(118, 140), (118, 112)], ORANGE, False, 1, True)
    # triac
    x = 360
    d.add(f'<path d="M{x-20} 90 L{x+20} 90 L{x} 120 Z M{x-20} 150 L{x+20} 150 L{x} 120 Z" fill="none" stroke="{RED}" stroke-width="2"/>')
    d.line([(x - 26, 120), (x + 26, 120)], RED, False, 2)
    d.line([(x, 70), (x, 90)], RED, False)
    d.line([(x, 150), (x, 170)], RED, False)
    d.line([(x + 14, 135), (x + 40, 160)], RED, False)
    d.text(x + 50, 165, 'G', RED, 11)
    # transistor
    x = 600
    d.circle(x, 115, 32, BLUE, '#fff')
    d.line([(x - 10, 95), (x - 10, 135)], BLUE, False, 3)
    d.line([(x - 40, 115), (x - 10, 115)], BLUE, False)
    d.line([(x - 10, 105), (x + 14, 88), (x + 14, 70)], BLUE, False)
    d.line([(x - 10, 125), (x + 14, 142)], BLUE, True)
    d.line([(x + 14, 142), (x + 14, 165)], BLUE, False)
    d.save('fia-switching.svg')


def sink_source():
    d = D(720, 320, 'Sinking and sourcing: on the left a sourcing field device sends current into a sinking input module; on the right a sinking field device takes current from a sourcing input module.')
    def panel(x0, title, dev, mod, dev_src):
        d.text(x0 + 165, 28, title, INK, 14, b=True)
        d.box(x0 + 10, 50, 120, 200, None, BLUE, fill=SOFT[BLUE])
        d.lines(x0 + 70, 70, dev, BLUE, 12, b=True)
        d.box(x0 + 200, 50, 120, 200, None, GREEN, fill=SOFT[GREEN])
        d.lines(x0 + 260, 70, mod, GREEN, 12, b=True)
        # supply
        d.text(x0 + 165, 290, '24 V DC supply', RED, 12)
        d.box(x0 + 135, 255, 60, 22, '+    -', RED, 12)
        if dev_src:
            d.line([(x0 + 145, 255), (x0 + 145, 230), (x0 + 120, 230)], RED, False)   # + to device
            d.line([(x0 + 120, 140), (x0 + 210, 140)], PINK, True, 3)  # device out -> module in
            d.line([(x0 + 210, 210), (x0 + 185, 210), (x0 + 185, 255)], MUTED, False)  # module com -> -
            d.text(x0 + 165, 130, 'current', PINK, 11)
            d.text(x0 + 232, 145, 'IN', GREEN, 11, 'start')
            d.text(x0 + 232, 214, 'COM (-)', GREEN, 11, 'start')
            d.text(x0 + 100, 145, 'OUT', BLUE, 11, 'end')
        else:
            d.line([(x0 + 145, 255), (x0 + 145, 230), (x0 + 210, 230)], RED, False)  # + to module com
            d.line([(x0 + 210, 140), (x0 + 120, 140)], PINK, True, 3)  # module in -> device
            d.line([(x0 + 120, 210), (x0 + 185, 210), (x0 + 185, 255)], MUTED, False)
            d.text(x0 + 165, 130, 'current', PINK, 11)
            d.text(x0 + 232, 145, 'IN', GREEN, 11, 'start')
            d.text(x0 + 232, 234, 'COM (+)', GREEN, 11, 'start')
            d.text(x0 + 100, 145, 'OUT', BLUE, 11, 'end')
    panel(10, 'Sourcing device → sinking module', ['Sourcing', 'sensor (PNP)'], ['Sinking', 'input module'], True)
    panel(380, 'Sinking device → sourcing module', ['Sinking', 'sensor (NPN)'], ['Sourcing', 'input module'], False)
    d.line([(360, 40), (360, 300)], MUTED, False, 1, True)
    d.save('fia-sink-source.svg')


# ============================ Lesson 6 ====================================


def adc_staircase():
    d = D(720, 340, 'A 3-bit ADC divides the input range into 8 steps; each step of size V_ref over 2 to the n is one count.')
    x0, y0, x1, y1 = 90, 270, 640, 40
    d.line([(x0, y0), (x1 + 20, y0)], INK)
    d.line([(x0, y0), (x0, y1 - 10)], INK)
    d.text((x0 + x1) / 2, y0 + 36, 'analog input (0 to 10 V)', INK, 13)
    d.add(f'<text transform="translate(30 155) rotate(-90)" font-size="13" text-anchor="middle" fill="{INK}">digital output</text>')
    n = 8
    W = (x1 - x0) / n
    H = (y0 - y1) / n
    pts = [(x0, y0)]
    for k in range(n):
        pts += [(x0 + k * W, y0 - k * H), (x0 + (k + 1) * W, y0 - k * H)]
        d.text(x0 - 8, y0 - k * H + 4, format(k, '03b'), BLUE, 11, 'end', mono=True)
        d.text(x0 + k * W, y0 + 16, f'{10*k/n:g}', MUTED, 10)
    d.line(pts, BLUE, False, 2.5)
    d.line([(x0, y0), (x1, y1 + H)], PINK, False, 1.5, True)
    d.text(x1 - 40, y1 + 20, 'ideal straight line', PINK, 12, 'end')
    d.line([(x0 + 3 * W, y0 - 2 * H + 18), (x0 + 3 * W, y0 - 3 * H - 2)], ORANGE, True, 1.5, False, True)
    d.text(x0 + 3 * W + 8, y0 - 2.5 * H + 14, '1 step = 10 V / 8 = 1.25 V', ORANGE, 12, 'start', b=True)
    caption(d, 'A real module uses 12 to 16 bits: 4096 to 65 536 steps, so the staircase is far finer')
    d.save('fia-adc-staircase.svg')


def scaling():
    d = D(720, 320, 'Linear scaling of a 4 to 20 mA input to ADC counts 0 to 4095 and to a temperature of 0 to 200 degrees C; 12 mA gives about 2048 counts and 100 degrees C.')
    x0, y0, x1, y1 = 100, 250, 620, 40
    d.line([(x0, y0), (x1 + 20, y0)], INK)
    d.line([(x0, y0), (x0, y1 - 10)], INK)
    d.text((x0 + x1) / 2, y0 + 36, 'input current (mA)', INK, 13)
    for k, v in enumerate([4, 8, 12, 16, 20]):
        x = x0 + k * (x1 - x0) / 4
        d.text(x, y0 + 16, str(v), MUTED, 11)
    for k, (c, t) in enumerate([(0, 0), (1024, 50), (2048, 100), (3072, 150), (4095, 200)]):
        y = y0 - k * (y0 - y1) / 4
        d.text(x0 - 8, y + 4, str(c), BLUE, 11, 'end')
        d.text(x1 + 30, y + 4, f'{t} °C', ORANGE, 11, 'start')
    d.line([(x0, y0), (x1, y1)], GREEN, False, 3)
    xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    d.line([(xm, y0), (xm, ym), (x0, ym)], PINK, False, 1.5, True)
    d.dot(xm, ym, PINK, 5)
    d.text(xm + 12, ym + 20, '12 mA → 2048 counts → 100 °C', PINK, 13, 'start', b=True)
    d.text(x0 - 50, y1 - 18, 'counts', BLUE, 12)
    d.text(x1 + 50, y1 - 18, 'temperature', ORANGE, 12)
    caption(d, 'value = low + (input - 4 mA) × (high - low) / 16 mA')
    d.save('fia-scaling.svg')




def scan_cycle():
    d = D(720, 400, 'The PLC scan cycle: read inputs, execute the program, diagnostics and communication, update outputs, then repeat.')
    cx, cy, rx, ry = 360, 190, 235, 130
    steps = [('1  Read inputs', 'terminals → input image table', BLUE, -90),
             ('2  Execute program', 'rung by rung, top to bottom', GREEN, 0),
             ('3  Housekeeping', 'diagnostics and communication', MUTED, 90),
             ('4  Update outputs', 'output image table → terminals', ORANGE, 180)]
    for k, (a, b, c, ang) in enumerate(steps):
        a0, a1 = ang + 30, ang + 90 - 20
        if ang in (0, 180):
            a0, a1 = ang + 20, ang + 90 - 30
        pts = [(cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t))) for t in range(int(a0), int(a1) + 1, 2)]
        d.line(pts, MUTED, True, 3)
        t = math.radians(ang)
        bx, by = cx + rx * math.cos(t), cy + ry * math.sin(t)
        d.box(bx - 100, by - 26, 200, 52, None, c, fill=SOFT[c])
        d.text(bx, by - 4, a, c, 14, b=True)
        d.text(bx, by + 14, b, INK, 11)
    d.text(cx, cy - 4, 'one scan', MUTED, 14, i=True)
    d.text(cx, cy + 16, '= scan time', MUTED, 13, i=True)
    caption(d, 'Repeats for as long as the PLC is in RUN mode; typical scan times are 1 to 100 ms')
    d.save('fia-scan-cycle.svg')


def address_format():
    d = D(720, 260, 'Rack/slot address format: in O:4/7 the letter is the type (O output, I input), 4 is the slot number, and 7 is the bit or terminal number.')
    s = [('O', ORANGE), (':', INK), ('4', GREEN), ('/', INK), ('7', BLUE)]
    x0, dx = 270, 66
    for k, (ch, c) in enumerate(s):
        d.text(x0 + k * dx, 100, ch, c, 54, b=True, mono=True)
    labs = [(0, 'Type', ['O = output', 'I = input'], ORANGE), (2, 'Slot', ['where the', 'module sits'], GREEN), (4, 'Bit (terminal)', ['0 to 15 in', 'one word'], BLUE)]
    for k, a, b, c in labs:
        x = x0 + k * dx
        d.line([(x, 115), (x, 145)], c, False, 2)
        d.text(x, 165, a, c, 14, b=True)
        d.lines(x, 196, b, INK, 12)
    d.text(16, 60, 'Examples', MUTED, 13, 'start', b=True)
    d.lines(16, 104, ['I:1/3   input slot 1, bit 3', 'O:2/0   output slot 2, bit 0', 'I:1.1/2 slot 1, word 1, bit 2'], INK, 11, 'start', mono=True, lh=20)
    d.text(640, 60, 'Separators', MUTED, 13, b=True)
    d.lines(640, 100, [': after the type', '. before a word', '/ before the bit'], INK, 12, lh=20)
    caption(d, 'One discrete module uses one 16-bit word; each terminal is one bit of it')
    d.save('fia-address-format.svg')


def chain(d, bl, labs, y=70, h=64):
    for x, w, ls, c in bl:
        d.box(x, y, w, h, ls, c, 13)
    for k in range(len(bl) - 1):
        x0 = bl[k][0] + bl[k][1]
        x1 = bl[k + 1][0]
        d.line([(x0, y + h / 2), (x1, y + h / 2)], INK)
        if labs[k]:
            xm = (x0 + x1) / 2
            d.line([(xm, y + h / 2 + 6), (xm, y + h + 18)], PINK, False, 1, True)
            d.text(xm, y + h + 34, labs[k], PINK, 12, b=True)


def analog_chain():
    d = D(720, 230, 'Analog input chain: a physical quantity is sensed by a transducer, a transmitter converts it to a standard 4 to 20 mA signal, and the analog input module digitizes it for the processor.')
    bl = [(15, 110, ['Process', 'temperature'], ORANGE), (155, 110, ['Transducer', '(e.g. RTD)'], BLUE), (295, 110, ['Transmitter'], BLUE),
          (435, 125, ['Analog input', 'module (ADC)'], GREEN), (590, 115, ['Processor'], GREEN)]
    chain(d, bl, ['', 'ohms / mV', '4-20 mA', '0-4095 counts'])
    caption(d, 'Standard ranges: 4-20 mA, 0-20 mA, 0-10 V, ±10 V. With 4-20 mA a broken wire reads 0 mA, so it is easy to detect')
    d.save('fia-analog-chain.svg')


def analog_output():
    d = D(720, 220, 'Analog output chain: the processor writes a number, the DAC in the analog output module turns it into 4 to 20 mA, which positions a control valve.')
    bl = [(20, 130, ['Processor', 'writes a number'], GREEN), (200, 140, ['Analog output', 'module (DAC)'], GREEN), (390, 140, ['I/P converter', '+ actuator'], BLUE), (580, 125, ['Control valve', 'or drive'], ORANGE)]
    chain(d, bl, ['0-4095', '4-20 mA', 'air 0.2-1 bar'])
    caption(d, 'The reverse of the input chain: a count becomes a current that moves something')
    d.save('fia-analog-output.svg')


def signal_chain():
    d = D(720, 280, 'Signal chain inside a PLC: an analog input is filtered, scaled and converted by an ADC; a binary input is filtered and sampled; results drive a DAC or a transistor/relay output.')
    xs = [10, 120, 238, 356, 474, 592]
    w = 102
    def row(y, title, tc, first, blocks, last_label=None):
        d.text(10, y - 28, title, tc, 14, 'start', b=True)
        d.lines(xs[0] + 40, y, [first], tc, 13, b=True)
        for k, (ls, c) in enumerate(blocks):
            d.box(xs[k + 1], y - 25, w, 50, ls, c, 13)
        d.line([(xs[0] + 80, y), (xs[1], y)], INK)
        for k in range(1, len(blocks)):
            d.line([(xs[k] + w, y), (xs[k + 1], y)], INK)
        if last_label:
            d.line([(xs[len(blocks)] + w, y), (xs[len(blocks)] + w + 20, y)], INK)
            d.text(xs[len(blocks)] + w + 28, y + 5, last_label, tc, 13, 'start', b=True)
    row(95, 'Analog', PINK, '4-20 mA', [(['Filter +', 'scaling'], BLUE), (['ADC'], BLUE), (['Processing'], GREEN), (['DAC'], ORANGE)], '±10 V out')
    row(215, 'Binary', ORANGE, '0-24 V', [(['Filter'], ORANGE), (['Sampling'], ORANGE), (['Processing'], GREEN), (['Amplifier'], ORANGE), (['Transistor', 'or relay'], ORANGE)])
    d.line([(xs[3] + w / 2, 120), (xs[3] + w / 2, 190)], GREEN, True, 2, True, True)
    caption(d, 'Every value the program uses has been sampled; nothing is seen between samples')
    d.save('fia-signal-chain.svg')


ALL = [plc_concept, pyramid, applications, timeline, relay, relay_vs_plc,
       plc_parts, fixed_modular, compact_cost, process_relay, process_wiring, process_ladder, modified_ladder,
       scan_cycle, data_flow, scan_example, scan_timing,
       cpu_block, architecture, signal_chain, modes, memory_units, memory_types, power_holdup,
       racks, address_format, tag_address, ac_input, ac_output, switching, sink_source,
       analog_chain, adc_staircase, scaling, analog_output]

if __name__ == '__main__':
    for f in ALL:
        f()
    print(len(ALL), 'diagrams written to', os.path.abspath(OUT))
