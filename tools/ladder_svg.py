#!/usr/bin/env python3
"""Tiny ladder-diagram renderer used for the EEE3102 lesson and tutorial figures.

A rung is a dict:  {'c': 'comment', 'i': [inputs in series], 'o': [outputs]}
Input elements:    ('NO', label, address)   examine if closed  -| |-
                   ('NC', label, address)   examine if open    -|/|-
                   ('P', [branch, branch, ...])  parallel branches, each a list of elements
                   ('LBL', 'Q2')            label for a jump
Output elements:   ('OTE'|'OTL'|'OTU'|'RES'|'MCR'|'JMP'|'RET', label, address)
                   ('TON'|'TOF'|'RTO', 'T4:1', 'preset 15 s', label)
                   ('CTU'|'CTD', 'C5:1', 'preset 10', label)
                   ('JSR', 'U:3', '', label)
Example: ladder('fia-x.svg', 'title', [{'i': [('NO', 'Start', 'I:1/0')], 'o': [('OTE', 'Motor', 'O:2/0')]}])
"""
import os
from eee3102_diagrams import D, INK, BLUE, ORANGE, MUTED, GREEN, PINK, RED, SOFT

LINE = 52          # wire height inside a row
CW = 104           # contact / coil cell width
BW = 172           # instruction box width
RH = 92            # row height for contacts and coils
BH = 106           # row height for boxes
PAD = 14           # padding on each side of a parallel block
BOXES = ('TON', 'TOF', 'RTO', 'CTU', 'CTD', 'JSR')
BOXNAME = {'TON': 'Timer on-delay', 'TOF': 'Timer off-delay', 'RTO': 'Retentive timer',
           'CTU': 'Count up', 'CTD': 'Count down', 'JSR': 'Jump to subroutine'}


def size(e):
    k = e[0]
    if k == 'P':
        ws, hs = zip(*[size_series(b) for b in e[1]])
        return max(ws) + 2 * PAD, sum(hs)
    if k in BOXES:
        return BW, BH
    if k == 'LBL':
        return 80, RH
    return CW, RH


def size_series(s):
    if not s:
        return 30, RH
    ws, hs = zip(*[size(e) for e in s])
    return sum(ws), max(hs)


def lab(d, x, y, label):
    if not label:
        return
    if '|' not in label and len(label) > 15 and ' ' in label:
        sp = [i for i, ch in enumerate(label) if ch == ' ']
        i = min(sp, key=lambda i: abs(i - len(label) / 2))
        label = label[:i] + '|' + label[i + 1:]
    ls = label.split('|')
    y0 = y - 30 - (len(ls) - 1) * 13
    for k, s in enumerate(ls):
        d.text(x, y0 + k * 13, s, MUTED, 11)


def draw(d, e, x, top):
    """Draw one element with its row top at `top`; returns width."""
    k = e[0]
    y = top + LINE
    w, h = size(e)
    if k == 'P':
        yy = top
        ends = []
        for b in e[1]:
            bw, bh = size_series(b)
            if x > 50:
                d.line([(x, yy + LINE), (x + PAD, yy + LINE)], INK, False)
            else:
                d.line([(x, yy + LINE), (x + PAD, yy + LINE)], INK, False)
            draw_series(d, b, x + PAD, yy)
            d.line([(x + PAD + bw, yy + LINE), (x + w, yy + LINE)], INK, False)
            ends.append(yy + LINE)
            yy += bh
        d.line([(x, ends[0]), (x, ends[-1])], INK, False)
        d.line([(x + w, ends[0]), (x + w, ends[-1])], INK, False)
        for yb in ends[1:]:
            if x > 50:
                d.dot(x, yb, INK, 3)
            d.dot(x + w, yb, INK, 3)
        return w
    cx = x + w / 2
    if k in ('NO', 'NC'):
        c = BLUE
        d.line([(x, y), (cx - 11, y)], INK, False)
        d.line([(cx + 11, y), (x + w, y)], INK, False)
        d.line([(cx - 11, y - 13), (cx - 11, y + 13)], c, False, 2.5)
        d.line([(cx + 11, y - 13), (cx + 11, y + 13)], c, False, 2.5)
        if k == 'NC':
            d.line([(cx - 16, y + 14), (cx + 16, y - 14)], c, False, 2)
        lab(d, cx, y, e[1])
        if len(e) > 2 and e[2]:
            d.text(cx, y + 30, e[2], BLUE, 11, mono=True)
        return w
    if k == 'LBL':
        d.line([(x, y), (x + 14, y)], INK, False)
        d.box(x + 14, y - 13, 52, 26, 'LBL', PINK, 11)
        d.line([(x + 66, y), (x + w, y)], INK, False)
        d.text(cx, y + 30, e[1], PINK, 11, mono=True)
        return w
    if k in BOXES:
        d.line([(x, y), (x + 10, y)], INK, False)
        d.line([(x + w - 10, y), (x + w, y)], INK, False)
        c = GREEN if k.startswith('T') or k == 'RTO' else (ORANGE if k.startswith('C') else PINK)
        d.box(x + 10, y - 24, w - 20, 82, None, c, fill='#fff')
        d.text(x + 20, y - 7, k, c, 13, 'start', b=True)
        d.text(x + w - 18, y - 7, BOXNAME[k], MUTED, 9.5, 'end')
        d.text(x + 20, y + 12, e[1], INK, 11.5, 'start', mono=True)
        d.text(x + 20, y + 30, e[2], INK, 11.5, 'start')
        if k != 'JSR':
            d.text(x + 20, y + 48, 'accum 0', MUTED, 10.5, 'start')
            tag = {'CTU': '(CU) (DN)', 'CTD': '(CD) (DN)'}.get(k, '(EN) (DN)')
            d.text(x + w - 18, y + 48, tag, c, 10, 'end', mono=True)
        if len(e) > 3 and e[3]:
            d.text(cx, y - 30, e[3], MUTED, 11)
        return w
    # coils
    c = ORANGE
    r = 14
    d.line([(x, y), (cx - r, y)], INK, False)
    d.line([(cx + r, y), (x + w, y)], INK, False)
    d.add(f'<path d="M{cx-4:.1f} {y-r} A{r} {r} 0 0 0 {cx-4:.1f} {y+r}" fill="none" stroke="{c}" stroke-width="2.5"/>')
    d.add(f'<path d="M{cx+4:.1f} {y-r} A{r} {r} 0 0 1 {cx+4:.1f} {y+r}" fill="none" stroke="{c}" stroke-width="2.5"/>')
    inner = {'OTL': 'L', 'OTU': 'U', 'RES': 'RES', 'MCR': 'MCR', 'JMP': 'JMP', 'RET': 'RET'}.get(k)
    if inner:
        d.text(cx, y + 4, inner, c, 9.5 if len(inner) > 1 else 11, b=True)
    lab(d, cx, y, e[1])
    if len(e) > 2 and e[2]:
        d.text(cx, y + 30, e[2], ORANGE, 11, mono=True)
    return w


def draw_series(d, s, x, top):
    if not s:
        d.line([(x, top + LINE), (x + 30, top + LINE)], INK, False)
        return 30
    for e in s:
        x += draw(d, e, x, top)
    return x


def rung_height(r):
    hi = size_series(r.get('i', []))[1]
    ho = sum(size(e)[1] for e in r.get('o', [])) if r.get('o') else RH
    boxed = any(size(e)[1] == BH for e in r.get('o', []))
    return max(hi, ho) + (20 if r.get('c') else 0) + (14 if boxed else 0)


def ladder(path, title, rungs, width=760, cap=None, number=True, start=0):
    L1, L2 = 44, width - 24
    total = sum(rung_height(r) for r in rungs) + 16 + (30 if cap else 0)
    d = D(width, total, title)
    top = 8
    d.line([(L1, top), (L1, total - (34 if cap else 8))], INK, False, 3)
    d.line([(L2, top), (L2, total - (34 if cap else 8))], INK, False, 3)
    for n, r in enumerate(rungs):
        if r.get('c'):
            d.text(L1 + 10, top + 14, r['c'], MUTED, 11.5, 'start', i=True)
            top += 20
        y = top + LINE
        if number:
            d.text(L1 - 12, y + 4, str(n + start), MUTED, 11, 'end', mono=True)
        x_end = draw_series(d, r.get('i', []), L1, top)
        outs = r.get('o', [])
        wo = max(size(e)[0] for e in outs)
        xo = L2 - wo
        xs = xo - 16 if len(outs) > 1 else xo
        if xs < x_end:
            raise ValueError(f'rung {n} of {path} too wide: {x_end} > {xs}')
        d.line([(x_end, y), (xs, y)], INK, False)
        yy = top
        ys = []
        for e in outs:
            ew = size(e)[0]
            ex = L2 - ew
            ye = yy + LINE
            if ex > xs:
                d.line([(xs, ye), (ex, ye)], INK, False)
            draw(d, e, ex, yy)
            ys.append(ye)
            yy += size(e)[1]
        if len(outs) > 1:
            d.line([(xs, ys[0]), (xs, ys[-1])], INK, False)
            for yb in ys[1:]:
                d.dot(xs, yb, INK, 3)
        top += rung_height(r) - (20 if r.get('c') else 0)
    if cap:
        d.text(width / 2, total - 12, cap, MUTED, 12, i=True)
    d.save(path)
    return d
