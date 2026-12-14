#!/usr/bin/env python3
"""EEE3102 Module 2 (PLC programming) and Module 3 (DAS and SCADA) diagrams, plus the
tutorial-worksheet ladder solutions. Run from the repository root:
    python3 tools/eee3102_diagrams_m23.py
Writes assets/img/diagrams/fia-*.svg. Not part of the website.
"""
import math
from eee3102_diagrams import D, caption, INK, PINK, BLUE, ORANGE, MUTED, GREEN, RED, SOFT
from ladder_svg import ladder

XIC = lambda l, a: ('NO', l, a)
XIO = lambda l, a: ('NC', l, a)
OTE = lambda l, a: ('OTE', l, a)
P = lambda *b: ('P', list(b))


def timing(name, title, sigs, T, marks=(), cap=None, w=720, unit='s'):
    """sigs: list of (label, [(t, level), ...], colour). Levels 0/1 step at t."""
    rowh = 52
    h = 40 + rowh * len(sigs) + 40 + (24 if cap else 0)
    d = D(w, h, title)
    x0, x1 = 150, w - 30
    X = lambda t: x0 + (x1 - x0) * t / T
    for k, (lab, ev, c) in enumerate(sigs):
        yb = 40 + rowh * (k + 1) - 12
        d.text(x0 - 12, yb - 8, lab, INK, 12.5, 'end', b=True)
        pts = []
        lv = ev[0][1]
        pts.append((X(0), yb - 26 * lv))
        for t, l in ev[1:]:
            pts.append((X(t), yb - 26 * lv))
            pts.append((X(t), yb - 26 * l))
            lv = l
        pts.append((X(T), yb - 26 * lv))
        d.line(pts, c, False, 2.5)
        d.line([(x0, yb), (x1, yb)], '#cbd5e1' if False else MUTED, False, 0.6)
    yb = 40 + rowh * len(sigs) + 6
    for t, s in marks:
        d.line([(X(t), 30), (X(t), yb)], MUTED, False, 1, True)
        d.text(X(t), yb + 16, s, MUTED, 11)
    if cap:
        caption(d, cap)
    d.save(name)


# =============================== Module 2 =================================
def symbols():
    d = D(720, 360, 'Ladder symbols for common field devices: push buttons, selector and limit switches, pressure, temperature, level and proximity switches, and output coils, lamps, solenoids and motors.')
    items = [('Push button NO', 'pbno'), ('Push button NC', 'pbnc'), ('Limit switch NO', 'lsno'), ('Limit switch NC', 'lsnc'),
             ('Pressure switch', 'ps'), ('Temperature switch', 'ts'), ('Level (float) switch', 'fs'), ('Proximity sensor', 'prox'),
             ('Relay / starter coil', 'coil'), ('Pilot lamp', 'lamp'), ('Solenoid', 'sol'), ('Motor', 'mot')]
    for k, (s, kind) in enumerate(items):
        col, row = k % 4, k // 4
        cx, cy = 90 + col * 180, [66, 160, 290][row]
        c = BLUE if row < 2 else ORANGE
        if kind in ('pbno', 'pbnc'):
            d.line([(cx - 40, cy), (cx - 22, cy)], c, False)
            d.line([(cx + 22, cy), (cx + 40, cy)], c, False)
            d.circle(cx - 20, cy, 3, c, '#fff')
            d.circle(cx + 20, cy, 3, c, '#fff')
            yb = cy - 10 if kind == 'pbno' else cy + 6
            d.line([(cx - 22, yb), (cx + 22, yb)], c, False, 2.5)
            d.line([(cx, yb), (cx, cy - 26)], c, False, 2)
            d.line([(cx - 8, cy - 26), (cx + 8, cy - 26)], c, False, 2)
        elif kind in ('lsno', 'lsnc', 'ps', 'ts', 'fs'):
            d.line([(cx - 40, cy), (cx - 22, cy)], c, False)
            d.line([(cx + 22, cy), (cx + 40, cy)], c, False)
            d.circle(cx - 20, cy, 3, c, '#fff')
            d.circle(cx + 20, cy, 3, c, '#fff')
            if kind == 'lsnc':
                d.line([(cx - 17, cy), (cx + 22, cy + 6)], c, False, 2.5)
            else:
                d.line([(cx - 17, cy), (cx + 18, cy - 14)], c, False, 2.5)
            if kind in ('lsno', 'lsnc'):
                d.add(f'<path d="M{cx} {cy-7} l -6 10 l 12 0 z" fill="none" stroke="{c}" stroke-width="1.6"/>')
            elif kind == 'ps':
                d.add(f'<path d="M{cx-9} {cy+20} q 9 -16 18 0 z" fill="none" stroke="{c}" stroke-width="1.6"/>')
                d.line([(cx, cy + 12), (cx, cy - 4)], c, False, 1.5, True)
            elif kind == 'ts':
                d.add(f'<path d="M{cx-12} {cy+20} q 6 -8 12 0 t 12 0" fill="none" stroke="{c}" stroke-width="1.6"/>')
                d.line([(cx, cy + 14), (cx, cy - 4)], c, False, 1.5, True)
            else:
                d.circle(cx, cy + 22, 7, c, '#fff', 1.6)
                d.line([(cx, cy + 15), (cx, cy - 4)], c, False, 1.5, True)
        elif kind == 'prox':
            d.add(f'<path d="M{cx-30} {cy-14} h 60 v 28 h -60 z" fill="none" stroke="{c}" stroke-width="2"/>')
            d.add(f'<path d="M{cx-18} {cy+6} l 8 -12 l 8 12 l 8 -12 l 8 12" fill="none" stroke="{c}" stroke-width="1.6"/>')
        elif kind == 'coil':
            d.circle(cx, cy, 16, c, '#fff', 2.5, 'CR', 12)
        elif kind == 'lamp':
            d.circle(cx, cy, 16, c, '#fff', 2.5)
            d.line([(cx - 11, cy - 11), (cx + 11, cy + 11)], c, False, 2)
            d.line([(cx - 11, cy + 11), (cx + 11, cy - 11)], c, False, 2)
        elif kind == 'sol':
            d.line([(cx - 30, cy), (cx - 18, cy)], c, False)
            for j in range(4):
                d.add(f'<path d="M{cx-18+j*9} {cy} a 4.5 6 0 0 1 9 0" fill="none" stroke="{c}" stroke-width="2"/>')
            d.line([(cx + 18, cy), (cx + 30, cy)], c, False)
        else:
            d.circle(cx, cy, 16, c, '#fff', 2.5, 'M', 13)
        d.text(cx, cy + 46, s, INK, 12.5)
    d.text(30, 26, 'Inputs (sensing devices)', BLUE, 13, 'start', b=True)
    d.text(30, 254, 'Outputs (actuating devices)', ORANGE, 13, 'start', b=True)
    d.line([(20, 232), (700, 232)], MUTED, False, 1, True)
    d.save('fia-symbols.svg')


def examine():
    d = D(720, 250, 'Examine-if-closed and examine-if-open: how the state of the field device sets the input bit, and whether each instruction is true.')
    hdr = ['Field device', 'Input bit', 'XIC  -| |-', 'XIO  -|/|-']
    xs = [110, 270, 430, 590]
    for x, s in zip(xs, hdr):
        d.box(x - 75, 30, 150, 36, s, INK, 13, fill=SOFT[INK], b=True)
    rows = [('open (no voltage)', '0', 'FALSE', 'TRUE'), ('closed (voltage)', '1', 'TRUE', 'FALSE')]
    for k, r in enumerate(rows):
        y = 100 + k * 56
        for j, (x, s) in enumerate(zip(xs, r)):
            c = INK if j < 2 else (GREEN if s == 'TRUE' else RED)
            d.box(x - 75, y - 20, 150, 40, s, c, 13, b=(j >= 2))
    caption(d, 'The instruction asks a question about the bit; it does not care whether the field device is NO or NC')
    d.save('fia-examine.svg')


def seal_in():
    ladder('fia-seal-in.svg', 'Start/stop seal-in rung: the stop push button (wired NC, programmed examine-if-closed) in series with the start button, which has the motor output contact in parallel to seal it in.',
           [{'c': 'Stop is wired NC, so its input bit is 1 until it is pressed', 'i': [XIC('Stop PB (NC)', 'I:1/1'), P([XIC('Start PB', 'I:1/0')], [XIC('Seal-in', 'O:2/0')]), XIC('Overload (NC)', 'I:1/2')],
             'o': [OTE('Motor starter', 'O:2/0')]}],
           cap='Press Start: the output turns on and its own contact holds the rung true after Start is released')


def latch():
    ladder('fia-latch.svg', 'Latch and unlatch: one rung with OTL sets the output and keeps it set; a second rung with OTU resets it.',
           [{'i': [XIC('Start PB', 'I:1/0')], 'o': [('OTL', 'Pump', 'O:2/0')]},
            {'i': [XIC('Stop PB', 'I:1/1')], 'o': [('OTU', 'Pump', 'O:2/0')]}],
           cap='A latched output stays ON through a power loss (retentive) until the unlatch rung goes true')


def iec_languages():
    d = D(720, 320, 'The same logic, Motor equals Start or Motor, and not Stop, written in ladder diagram, function block diagram and structured text.')
    d.text(130, 28, 'Ladder diagram (LD)', GREEN, 13, b=True)
    d.line([(20, 50), (20, 170)], INK, False, 3)
    d.line([(240, 50), (240, 170)], INK, False, 3)
    y = 90
    d.line([(20, y), (44, y)], INK, False)
    for xx in (44, 68):
        d.line([(xx, y - 11), (xx, y + 11)], BLUE, False, 2.5)
    d.text(56, y - 20, 'Start', MUTED, 10)
    d.line([(68, y), (110, y)], INK, False)
    for xx in (110, 134):
        d.line([(xx, y - 11), (xx, y + 11)], BLUE, False, 2.5)
    d.line([(106, y + 12), (138, y - 12)], BLUE, False, 2)
    d.text(122, y - 20, 'Stop', MUTED, 10)
    d.line([(134, y), (190, y)], INK, False)
    d.circle(202, y, 12, ORANGE, '#fff', 2.5)
    d.text(202, y - 20, 'Motor', MUTED, 10)
    d.line([(214, y), (240, y)], INK, False)
    d.line([(32, y), (32, 140), (44, 140)], INK, False)
    for xx in (44, 68):
        d.line([(xx, 129), (xx, 151)], BLUE, False, 2.5)
    d.text(56, 165, 'Motor', MUTED, 10)
    d.line([(68, 140), (90, 140), (90, y)], INK, False)
    d.text(360, 28, 'Function block diagram (FBD)', PINK, 13, b=True)
    d.box(330, 70, 60, 70, '≥1', PINK, 15, b=True)
    d.box(420, 80, 60, 70, '&', PINK, 15, b=True)
    d.line([(280, 90), (330, 90)], INK, False)
    d.text(276, 94, 'Start', INK, 12, 'end')
    d.line([(280, 120), (330, 120)], INK, False)
    d.text(276, 124, 'Motor', INK, 12, 'end')
    d.line([(390, 105), (420, 105)], INK, False)
    d.line([(280, 165), (400, 165), (400, 140), (408, 140)], INK, False)
    d.circle(414, 140, 5, PINK, '#fff', 2)
    d.text(276, 169, 'Stop', INK, 12, 'end')
    d.line([(480, 115), (520, 115)], INK)
    d.text(526, 119, 'Motor', INK, 12, 'start')
    d.text(620, 28, 'Structured text (ST)', BLUE, 13, b=True)
    d.box(568, 66, 144, 74, None, BLUE, fill=SOFT[BLUE])
    d.text(578, 90, 'Motor := (Start', INK, 11, 'start', mono=True)
    d.text(578, 107, '  OR Motor)', INK, 11, 'start', mono=True)
    d.text(578, 124, '  AND NOT Stop;', INK, 11, 'start', mono=True)
    rows = [('LD', 'Ladder diagram: graphical, relay style'), ('FBD', 'Function block diagram: graphical, logic gates and blocks'),
            ('ST', 'Structured text: textual, like Pascal'), ('IL', 'Instruction list: textual, like assembly (now deprecated)'),
            ('SFC', 'Sequential function chart: steps and transitions for sequences')]
    for k, (a, b) in enumerate(rows):
        y = 224 + k * 18
        d.text(40, y, a, GREEN, 12, 'start', b=True)
        d.text(90, y, b, INK, 12, 'start')
    d.text(40, 202, 'The five IEC 61131-3 languages', MUTED, 13, 'start', b=True)
    d.save('fia-iec-languages.svg')


def relay_cr():
    d = D(720, 340, 'Hard-wired relay control circuit: start, stop and limit switch energize control relay CR; CR contacts switch a red stop lamp, a green run lamp and the motor starter.')
    L1, L2 = 50, 670
    d.line([(L1, 40), (L1, 310)], INK, False, 3)
    d.line([(L2, 40), (L2, 310)], INK, False, 3)
    d.text(L1, 30, 'L1', INK, 13, b=True)
    d.text(L2, 30, 'L2', INK, 13, b=True)

    def contact(x, y, nc=False, lab=None, c=BLUE):
        d.line([(x - 12, y - 12), (x - 12, y + 12)], c, False, 2.5)
        d.line([(x + 12, y - 12), (x + 12, y + 12)], c, False, 2.5)
        if nc:
            d.line([(x - 17, y + 13), (x + 17, y - 13)], c, False, 2)
        if lab:
            d.text(x, y + 30, lab, MUTED, 11)

    y = 80
    d.line([(L1, y), (110, y)], INK, False)
    d.circle(112, y, 3, BLUE, '#fff'); d.circle(148, y, 3, BLUE, '#fff')
    d.line([(108, y - 10), (152, y - 10)], BLUE, False, 2.5); d.line([(130, y - 10), (130, y - 24)], BLUE, False, 2)
    d.text(130, y - 32, 'PB1 Start', MUTED, 11)
    d.line([(151, y), (230, y)], INK, False)
    d.circle(232, y, 3, BLUE, '#fff'); d.circle(268, y, 3, BLUE, '#fff')
    d.line([(228, y + 6), (272, y + 6)], BLUE, False, 2.5); d.line([(250, y + 6), (250, y - 20)], BLUE, False, 2)
    d.text(250, y - 32, 'PB2 Stop', MUTED, 11)
    d.line([(271, y), (350, y)], INK, False)
    d.circle(352, y, 3, BLUE, '#fff'); d.circle(388, y, 3, BLUE, '#fff')
    d.line([(355, y), (390, y + 6)], BLUE, False, 2.5)
    d.add(f'<path d="M370 {y-6} l -6 10 l 12 0 z" fill="none" stroke="{BLUE}" stroke-width="1.6"/>')
    d.text(370, y - 32, 'LS limit switch', MUTED, 11)
    d.line([(391, y), (585, y)], INK, False)
    d.circle(600, y, 15, ORANGE, '#fff', 2.5, 'CR', 11)
    d.text(600, y - 26, 'Control relay', MUTED, 11)
    d.line([(615, y), (L2, y)], INK, False)
    d.line([(80, y), (80, 130), (98, 130)], INK, False)
    contact(110, 130, False, 'CR-1')
    d.line([(122, 130), (190, 130), (190, y)], INK, False)
    d.dot(80, y); d.dot(190, y)
    rows = [(185, True, 'CR-2', 'PL1 red', 'Stop lamp', RED), (240, False, 'CR-3', 'PL2 green', 'Run lamp', GREEN), (295, False, 'CR-4', 'M', 'Motor starter', ORANGE)]
    for yy, nc, cl, s, t, c in rows:
        d.line([(L1, yy), (98, yy)], INK, False)
        contact(110, yy, nc, cl)
        d.line([(122, yy), (585, yy)], INK, False)
        d.circle(600, yy, 15, c, '#fff', 2.5, 'M' if s == 'M' else None, 12)
        if s != 'M':
            d.line([(589, yy - 11), (611, yy + 11)], c, False, 2); d.line([(589, yy + 11), (611, yy - 11)], c, False, 2)
        d.text(560, yy - 18, t, MUTED, 11, 'end')
        d.line([(615, yy), (L2, yy)], INK, False)
    d.add('<rect x="505" y="290" width="30" height="10" fill="#fff"/>')
    contact(520, 295, True, 'OL', BLUE)
    d.save('fia-relay-cr.svg')


def converted_cr():
    ladder('fia-converted-cr.svg', 'The relay circuit converted to a PLC program: an internal bit B3:0/0 replaces the control relay, and its contacts drive the lamps and the motor.',
           [{'c': 'Internal control relay (no output terminal used)', 'i': [XIC('PB2 Stop (NC)', 'I:1/1'), P([XIC('PB1 Start', 'I:1/0')], [XIC('CR-1', 'B3:0/0')]), XIC('LS (NC)', 'I:1/2')], 'o': [OTE('CR', 'B3:0/0')]},
            {'i': [XIO('CR-2', 'B3:0/0')], 'o': [OTE('PL1 red Stop', 'O:2/0')]},
            {'i': [XIC('CR-3', 'B3:0/0')], 'o': [OTE('PL2 green Run', 'O:2/1')]},
            {'i': [XIC('CR-4', 'B3:0/0'), XIC('OL (NC)', 'I:1/3')], 'o': [OTE('Motor starter', 'O:2/2')]}],
           cap='Every relay contact becomes an instruction; the control relay becomes a bit in memory')


def ton_timing():
    timing('fia-ton-timing.svg', 'TON timing: EN follows the rung; TT is on while timing; DN turns on when the accumulated time reaches the preset and stays on while the rung is true.',
           [('Rung (input)', [(0, 0), (1, 1), (4, 0), (5, 1), (10, 0)], BLUE), ('EN bit', [(0, 0), (1, 1), (4, 0), (5, 1), (10, 0)], GREEN),
            ('TT bit', [(0, 0), (1, 1), (4, 0), (5, 1), (9, 0)], ORANGE), ('DN bit', [(0, 0), (9, 1), (10, 0)], PINK)],
           11, [(1, 'true'), (4, 'false: resets'), (5, 'true'), (9, 'preset reached'), (10, '')],
           cap='Preset 4 s. The first pulse lasts only 3 s, so the timer resets without ever setting DN')


def tof_timing():
    timing('fia-tof-timing.svg', 'TOF timing: DN turns on at once with the rung; when the rung goes false the timer times and DN turns off when the preset is reached.',
           [('Rung (input)', [(0, 0), (1, 1), (4, 0), (6, 1), (7, 0)], BLUE), ('EN bit', [(0, 0), (1, 1), (4, 0), (6, 1), (7, 0)], GREEN),
            ('TT bit', [(0, 0), (4, 1), (6, 0), (7, 1), (10, 0)], ORANGE), ('DN bit', [(0, 0), (1, 1), (10, 0)], PINK)],
           11, [(1, 'true'), (4, 'false: timing'), (6, 'true again'), (7, 'false'), (10, 'preset 3 s')],
           cap='Use DN for "keep running for a while after the switch opens" (fans, pumps, conveyors run-out)')


def rto_timing():
    timing('fia-rto-timing.svg', 'RTO timing: the accumulated time is held when the rung goes false and continues when it goes true again; only a RES instruction clears it.',
           [('Rung (input)', [(0, 0), (1, 1), (3, 0), (5, 1), (7, 0)], BLUE), ('TT bit', [(0, 0), (1, 1), (3, 0), (5, 1), (6, 0)], ORANGE),
            ('DN bit', [(0, 0), (6, 1), (9, 0)], PINK), ('RES', [(0, 0), (9, 1), (9.6, 0)], RED)],
           11, [(1, 'acc 0'), (3, 'acc 2 s held'), (5, 'resume'), (6, 'DN'), (9, 'reset')],
           cap='Preset 3 s: 2 s in the first period + 1 s in the second. DN stays on until RES')


def timer_ladder():
    ladder('fia-timer-ladder.svg', 'Using the timer bits: TON T4:1 with a 10 s preset; its DN bit turns on a lamp, its TT bit a timing lamp, and an XIO DN contact keeps a second lamp on until the time is up.',
           [{'i': [XIC('Switch', 'I:1/0')], 'o': [('TON', 'T4:1', 'preset 10 s (base 1 s)', 'Delay')]},
            {'i': [XIC('Done', 'T4:1/DN')], 'o': [OTE('Lamp 1 (after 10 s)', 'O:2/0')]},
            {'i': [XIC('Timing', 'T4:1/TT')], 'o': [OTE('Lamp 2 (while timing)', 'O:2/1')]},
            {'i': [XIO('Not done', 'T4:1/DN')], 'o': [OTE('Lamp 3 (until done)', 'O:2/2')]}],
           cap='Timer address T4:1. Words: preset (.PRE) and accumulated (.ACC). Bits: EN, TT, DN')


def cascade_timers():
    ladder('fia-cascade-timers.svg', 'Cascaded timers: the DN bit of T4:1 enables T4:2, so the total delay is the sum of the two presets.',
           [{'i': [XIC('Start switch', 'I:1/0')], 'o': [('TON', 'T4:1', 'preset 30 000 s', 'First delay')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 12 000 s', 'Second delay')]},
            {'i': [XIC('T4:2 done', 'T4:2/DN')], 'o': [OTE('Output after 42 000 s', 'O:2/0')]}],
           cap='Use cascading when one timer cannot hold the delay (a 16-bit preset tops out at 32 767)')


def oscillator():
    ladder('fia-oscillator.svg', 'Oscillator (flasher) from two timers: T4:1 is enabled while T4:2 is not done; T4:1 done starts T4:2; T4:2 done resets T4:1, and the cycle repeats.',
           [{'i': [XIO('T4:2 not done', 'T4:2/DN')], 'o': [('TON', 'T4:1', 'preset 0.5 s (base 0.01)', 'OFF time')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 0.5 s (base 0.01)', 'ON time')]},
            {'i': [XIC('Alarm', 'I:1/0'), XIC('T4:1 done', 'T4:1/DN')], 'o': [OTE('Flashing lamp', 'O:2/0')]}],
           cap='T4:1/DN is ON for T4:2\'s preset and OFF for T4:1\'s preset: a 1 Hz flash here')


def ctu_timing():
    timing('fia-ctu-timing.svg', 'Up-counter timing: each false-to-true transition of the rung adds one to the accumulated count; DN turns on when the count reaches the preset of 3; RES clears it.',
           [('Count input', [(0, 0), (1, 1), (1.6, 0), (2.6, 1), (3.2, 0), (4.2, 1), (4.8, 0), (5.8, 1), (6.4, 0)], BLUE),
            ('DN bit', [(0, 0), (4.2, 1), (8, 0)], PINK), ('RES', [(0, 0), (8, 1), (8.6, 0)], RED)],
           10, [(1, 'acc 1'), (2.6, 'acc 2'), (4.2, 'acc 3 = preset'), (5.8, 'acc 4'), (8, 'reset: acc 0')],
           cap='The counter keeps counting past the preset; DN means "accumulated ≥ preset"')


def counter_ladder():
    ladder('fia-counter-ladder.svg', 'Counter example: a sensor counts parts with CTU C5:1 preset 10; DN turns on a full lamp; a reset push button clears the counter with RES.',
           [{'i': [XIC('Part sensor', 'I:1/0')], 'o': [('CTU', 'C5:1', 'preset 10', 'Count parts')]},
            {'i': [XIC('Count done', 'C5:1/DN')], 'o': [OTE('Box full lamp', 'O:2/0')]},
            {'i': [XIC('Reset PB', 'I:1/1')], 'o': [('RES', 'Reset', 'C5:1')]}],
           cap='Counter address C5:1. Bits: CU (count-up enable), DN (done), OV (overflow). Words: .PRE, .ACC')


def updown():
    ladder('fia-updown.svg', 'Up/down counter for a car park: an entry sensor counts up and an exit sensor counts down on the same counter address; DN lights the FULL sign.',
           [{'i': [XIC('Entry sensor', 'I:1/0')], 'o': [('CTU', 'C5:1', 'preset 150', 'Cars in')]},
            {'i': [XIC('Exit sensor', 'I:1/1')], 'o': [('CTD', 'C5:1', 'preset 150', 'Cars out')]},
            {'i': [XIC('Car park full', 'C5:1/DN')], 'o': [OTE('FULL sign', 'O:2/0')]},
            {'i': [XIO('Not full', 'C5:1/DN')], 'o': [OTE('SPACES sign', 'O:2/1')]}],
           cap='Both instructions share C5:1, so the accumulated value is the number of cars inside')


def clock24():
    ladder('fia-clock24.svg', 'A 24-hour clock from a timer and two cascaded counters: T4:1 makes a pulse every minute, C5:1 counts minutes to 60, C5:2 counts hours to 24.',
           [{'i': [XIC('Run', 'B3:0/0'), XIO('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:1', 'preset 60 s', 'One minute')]},
            {'i': [XIC('Minute pulse', 'T4:1/DN')], 'o': [('CTU', 'C5:1', 'preset 60', 'Minutes')]},
            {'i': [XIC('60 minutes', 'C5:1/DN')], 'o': [('CTU', 'C5:2', 'preset 24', 'Hours'), ('RES', 'Reset minutes', 'C5:1')]},
            {'i': [XIC('24 hours', 'C5:2/DN')], 'o': [('RES', 'Reset hours', 'C5:2')]}],
           cap='The timer resets itself each minute; each counter resets the one below it')


def mcr():
    ladder('fia-mcr.svg', 'Master control reset: rungs between a conditional MCR rung and an unconditional MCR rung run normally only when the MCR rung is true; otherwise their non-retentive outputs are turned off.',
           [{'c': 'Start of the MCR zone', 'i': [XIC('Zone enable', 'I:1/0')], 'o': [('MCR', 'MCR', '')]},
            {'i': [XIC('Button A', 'I:1/1')], 'o': [OTE('Valve A', 'O:2/0')]},
            {'i': [XIC('Button B', 'I:1/2')], 'o': [OTE('Valve B', 'O:2/1')]},
            {'c': 'End of the MCR zone (no conditions)', 'i': [], 'o': [('MCR', 'MCR', '')]}],
           cap='MCR is a software zone control. It is not a substitute for a hard-wired emergency stop')


def jump():
    ladder('fia-jump.svg', 'Jump and label: when the jump rung is true the processor skips the rungs up to the matching label, and their outputs stay as they were.',
           [{'i': [XIC('Skip section', 'I:1/0')], 'o': [('JMP', 'Jump to Q2:1', '')]},
            {'i': [XIC('Button', 'I:1/1')], 'o': [OTE('Lamp (frozen while skipped)', 'O:2/0')]},
            {'i': [('LBL', 'Q2:1'), XIC('Button', 'I:1/2')], 'o': [OTE('Always scanned', 'O:2/1')]}],
           cap='Skipped outputs are not turned off: they keep their last state')


def subroutine():
    d = D(720, 270, 'Subroutines: the main program calls file 3 with JSR; the processor runs the subroutine from SBR to RET and then returns to the rung after the JSR.')
    d.box(40, 40, 260, 190, None, GREEN, fill=SOFT[GREEN])
    d.text(170, 62, 'Main program (file 2)', GREEN, 13, b=True)
    for k, s in enumerate(['rung 0', 'rung 1: JSR file 3', 'rung 2', 'rung 3 ...']):
        d.box(60, 76 + k * 36, 220, 28, s, PINK if 'JSR' in s else INK, 12)
    d.box(420, 40, 260, 190, None, PINK, fill=SOFT[PINK])
    d.text(550, 62, 'Subroutine (file 3)', PINK, 13, b=True)
    for k, s in enumerate(['SBR (start)', 'rungs of the routine', '...', 'RET (return)']):
        d.box(440, 76 + k * 36, 220, 28, s, PINK if k in (0, 3) else INK, 12)
    d.line([(280, 126), (440, 90)], PINK)
    d.text(360, 96, 'call', PINK, 12)
    d.line([(440, 198), (280, 162)], PINK)
    d.text(360, 200, 'return', PINK, 12)
    caption(d, 'Write a routine once and call it from many places; the main program stays short and readable')
    d.save('fia-subroutine.svg')


def safety():
    d = D(720, 280, 'Hard-wired safety circuit: emergency stop push buttons in series drop out a master control relay, which removes power from the output modules regardless of the PLC program.')
    L1, L2 = 50, 670
    d.line([(L1, 40), (L1, 250)], RED, False, 3)
    d.line([(L2, 40), (L2, 250)], RED, False, 3)
    d.text(L1, 30, 'L1', RED, 13, b=True)
    d.text(L2, 30, 'L2', RED, 13, b=True)
    y = 90
    d.line([(L1, y), (90, y)], INK, False)
    xs = [110, 200]
    for x, s in zip(xs, ['E-stop 1', 'E-stop 2']):
        d.circle(x - 18, y, 3, RED, '#fff'); d.circle(x + 18, y, 3, RED, '#fff')
        d.line([(x - 20, y + 6), (x + 20, y + 6)], RED, False, 2.5); d.line([(x, y + 6), (x, y - 20)], RED, False, 2)
        d.circle(x, y - 24, 6, RED, RED)
        d.text(x, y - 38, s, RED, 11, b=True)
        d.line([(x + 21, y), (x + 70, y)], INK, False)
    d.text(330, y - 38, 'Start', MUTED, 11)
    d.circle(312, y, 3, BLUE, '#fff'); d.circle(348, y, 3, BLUE, '#fff')
    d.line([(308, y - 10), (352, y - 10)], BLUE, False, 2.5)
    d.line([(351, y), (585, y)], INK, False)
    d.circle(600, y, 15, ORANGE, '#fff', 2.5, 'MCR', 9)
    d.line([(615, y), (L2, y)], INK, False)
    d.line([(290, y), (290, 140), (318, 140)], INK, False)
    d.line([(318, 129), (318, 151)], ORANGE, False, 2.5); d.line([(342, 129), (342, 151)], ORANGE, False, 2.5)
    d.line([(342, 140), (370, 140), (370, y)], INK, False)
    d.text(330, 168, 'MCR', MUTED, 11)
    y2 = 215
    d.line([(L1, y2), (150, y2)], INK, False)
    d.line([(150, y2 - 11), (150, y2 + 11)], ORANGE, False, 2.5); d.line([(174, y2 - 11), (174, y2 + 11)], ORANGE, False, 2.5)
    d.text(162, y2 + 32, 'MCR contact', MUTED, 11)
    d.line([(174, y2), (420, y2)], INK, False)
    d.box(420, y2 - 22, 180, 44, ['Power to output', 'modules (L1 side)'], ORANGE, 12)
    d.line([(600, y2), (L2, y2)], INK, False)
    d.box(160, 40, 0, 0)
    caption(d, 'Pressing any E-stop removes output power in hardware, even if the PLC or its program has failed')
    d.save('fia-safety.svg')


# =============================== Module 3 =================================
def das_block():
    d = D(720, 250, 'Generalized data acquisition system: transducers, signal conditioners, multiplexer, sample-and-hold, A/D converter, then computer, display and storage.')
    bl = [(10, ['Transducers'], ORANGE), (130, ['Signal', 'conditioners'], BLUE), (250, ['Multiplexer'], PINK), (370, ['Sample', 'and hold'], BLUE), (480, ['A/D', 'converter'], GREEN), (590, ['Computer,', 'display, store'], INK)]
    for x, ls, c in bl:
        d.box(x, 90, 100 if x != 590 else 120, 64, ls, c, 13, fill=SOFT.get(c, '#fff'))
    for k in range(5):
        d.line([(bl[k][0] + 100, 122), (bl[k + 1][0], 122)], INK)
    for j in range(3):
        d.line([(60, 40 + j * 14), (60, 90)], ORANGE, False, 1.2, True) if False else None
    d.lines(62, 50, ['temperature,', 'pressure, flow ...'], MUTED, 11)
    d.lines(180, 186, ['scale, offset, filter,', 'linearize, isolate'], MUTED, 11)
    d.lines(300, 186, ['one channel', 'at a time'], MUTED, 11)
    d.lines(420, 186, ['freeze the value', 'during conversion'], MUTED, 11)
    d.lines(530, 186, ['analog to', 'binary number'], MUTED, 11)
    caption(d, 'Data acquisition: collecting input data in digital form as rapidly, accurately and economically as necessary')
    d.save('fia-das-block.svg')


def mux_configs():
    d = D(720, 380, 'Three multi-channel configurations: analog multiplexing before one shared S/H and ADC; multiplexed sample-and-hold outputs; and an ADC per channel with digital multiplexing.')
    rows = [('A  Analog multiplexing', [('SC', BLUE)], ['S/H', 'ADC'], 'cheapest, slowest'),
            ('B  Multiplexed S/H outputs', [('SC', BLUE), ('S/H', BLUE)], ['ADC'], 'all channels sampled at the same instant'),
            ('C  Digital (post-A/D) multiplexing', [('SC', BLUE), ('ADC', GREEN)], [], 'most hardware, best in noisy plants')]
    for k, (t, per, shared, note) in enumerate(rows):
        y0 = 30 + k * 120
        d.text(20, y0, t, INK, 13, 'start', b=True)
        d.text(700, y0, note, MUTED, 12, 'end', i=True)
        for j in range(3):
            y = y0 + 22 + j * 30
            d.circle(40, y, 9, ORANGE, '#fff', 2)
            x = 56
            d.line([(49, y), (x + 6, y)], INK, False, 1.5)
            for s, c in per:
                d.box(x + 6, y - 11, 56, 22, s, c, 11)
                d.line([(x + 62, y), (x + 76, y)], INK, False, 1.5)
                x += 70
            d.line([(x + 6, y), (300, y)], INK, False, 1.5)
        d.box(300, y0 + 10, 40, 84, None, PINK, fill=SOFT[PINK])
        d.add(f'<text transform="translate(324 {y0+52}) rotate(-90)" font-size="11" text-anchor="middle" fill="{PINK}">MUX</text>')
        x = 340
        d.line([(x, y0 + 52), (x + 20, y0 + 52)], INK)
        x += 20
        for s in shared:
            d.box(x, y0 + 38, 60, 28, s, GREEN if s == 'ADC' else BLUE, 12)
            d.line([(x + 60, y0 + 52), (x + 80, y0 + 52)], INK)
            x += 80
        d.box(x, y0 + 36, 90, 32, 'Computer', INK, 12)
    d.save('fia-mux-configs.svg')


def ratiometric():
    d = D(720, 260, 'Ratiometric conversion: the same excitation voltage that powers the strain-gauge bridge is used as the A/D converter reference, so changes in excitation cancel.')
    cx, cy = 200, 130
    pts = [(cx, cy - 60), (cx + 60, cy), (cx, cy + 60), (cx - 60, cy)]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        d.line([a, (mx - (b[0]-a[0])*0.15, my - (b[1]-a[1])*0.15)], INK, False)
        d.add(f'<rect x="{mx-9}" y="{my-9}" width="18" height="18" fill="#fff" stroke="{BLUE}" stroke-width="2" transform="rotate(45 {mx} {my})"/>')
        d.line([(mx + (b[0]-a[0])*0.15, my + (b[1]-a[1])*0.15), b], INK, False)
    d.text(cx, cy + 5, 'bridge', MUTED, 11)
    d.line([(cx, cy - 60), (cx, 40), (60, 40), (60, 220), (cx, 220), (cx, cy + 60)], RED, False)
    d.box(40, 110, 40, 40, 'V', RED, 13, b=True)
    d.text(66, 172, 'excitation', RED, 11, 'start')
    d.line([(cx + 60, cy), (330, cy - 12)], INK, False)
    d.line([(cx - 60, cy), (cx - 60, cy + 80), (300, cy + 80), (300, cy + 12), (330, cy + 12)], INK, False)
    d.add(f'<path d="M330 {cy-40} L330 {cy+40} L400 {cy} Z" fill="#fff" stroke="{GREEN}" stroke-width="2"/>')
    d.text(352, cy + 5, 'IA', GREEN, 12, b=True)
    d.line([(400, cy), (460, cy)], INK)
    d.box(460, cy - 32, 110, 64, ['A/D', 'converter'], GREEN, 13)
    d.line([(cx, 40), (515, 40), (515, cy - 32)], RED, True, 2, True)
    d.text(525, 78, 'reference = same V', RED, 12, 'start', b=True)
    d.line([(570, cy), (620, cy)], INK)
    d.text(630, cy + 5, 'N', INK, 15, 'start', b=True)
    caption(d, 'Output count N ∝ (bridge output) / V. If V drifts by 2 %, both change by 2 % and N stays the same')
    d.save('fia-ratiometric.svg')


def sar():
    d = D(720, 300, 'Successive approximation conversion of 3.0 V with a 5 V, 4-bit converter: compare with 2.5 V (keep, bit 1), 1.25 V (too big, bit 0), 0.625 V (too big, bit 0), 0.3125 V (keep, bit 1); result 1001.')
    steps = [('2.5', 3.0, 1, 0.5), ('1.25', 0.5, 0, 0.5), ('0.625', 0.5, 0, 0.5), ('0.3125', 0.5, 1, 0.1875)]
    for k, (w, rin, bit, rem) in enumerate(steps):
        y = 50 + k * 56
        d.box(150, y - 18, 220, 36, f'remainder {rin:g} V ≥ {w} V ?', INK, 12.5)
        d.box(400, y - 16, 70, 32, 'YES' if bit else 'NO', GREEN if bit else RED, 12, b=True)
        d.box(500, y - 16, 90, 32, f'bit {3-k} = {bit}', PINK, 12, b=True)
        d.text(610, y + 5, f'left: {rem:g} V', MUTED, 11.5, 'start')
        d.line([(370, y), (400, y)], INK)
        d.line([(470, y), (500, y)], INK)
        d.text(100, y + 5, 'step %d' % (k + 1), MUTED, 12, 'end')
    d.box(250, 262, 220, 32, 'result 1001 = 9 × 0.3125 = 2.8125 V', GREEN, 12.5, b=True)
    d.save('fia-sar.svg')


def scada_levels():
    d = D(720, 330, 'The five hierarchical levels of SCADA hardware: field devices, RTUs and marshalling, communications, master stations, and commercial data processing.')
    lv = [('5', 'Commercial data processing', 'corporate IT: reports, planning, billing', MUTED),
          ('4', 'Master stations (MTU)', 'operator HMI, alarms, database, sub-masters', PINK),
          ('3', 'Communications', 'wire, fibre, radio, microwave, satellite', BLUE),
          ('2', 'RTUs and marshalling', 'collect field data, execute commands', GREEN),
          ('1', 'Field devices', 'sensors, transmitters, valves, motors, IEDs', ORANGE)]
    for k, (n, a, b, c) in enumerate(lv):
        y = 24 + k * 58
        indent = (4 - k) * 0 + k * 22
        d.box(110 - indent, y, 520 + 2 * indent - 40, 48, None, c, fill=SOFT[c])
        d.text(130 - indent, y + 30, 'Level ' + n, c, 14, 'start', b=True)
        d.text(240, y + 22, a, INK, 13.5, 'start', b=True)
        d.text(240, y + 39, b, MUTED, 12, 'start')
    d.line([(690, 300), (690, 30)], INK, True, 2.5)
    d.add(f'<text transform="translate(705 165) rotate(-90)" font-size="12" text-anchor="middle" fill="{INK}">data flows up, commands flow down</text>')
    d.save('fia-scada-levels.svg')


def scada_system():
    d = D(720, 330, 'A SCADA system: the master terminal unit with operator stations communicates by radio, telephone line and fibre with remote terminal units at distant sites, each wired to field devices.')
    d.box(270, 30, 180, 70, ['Master terminal', 'unit (MTU)'], PINK, 14, fill=SOFT[PINK], b=True)
    for k in range(3):
        d.box(470 + k * 80, 40, 66, 44, 'HMI', PINK, 11)
    d.line([(450, 62), (470, 62)], PINK, False)
    d.box(60, 40, 150, 44, ['Corporate IT', '(level 5)'], MUTED, 12)
    d.line([(270, 62), (210, 62)], MUTED, True, 2, True, True)
    links = [(110, 'radio', BLUE, (220, 140, 'end')), (360, 'leased line / modem', BLUE, (368, 160, 'start')), (610, 'fibre / Ethernet', BLUE, (505, 140, 'start'))]
    for x, s, c, (tx, ty, an) in links:
        d.line([(360, 100), (x, 200)], c, True, 2, s == 'radio')
        d.text(tx, ty, s, c, 12, an)
    for k, x in enumerate([110, 360, 610]):
        d.box(x - 60, 200, 120, 44, f'RTU {k+1}', GREEN, 13, fill=SOFT[GREEN], b=True)
        for j, s in enumerate(['FT', 'M', 'V']):
            xx = x - 40 + j * 40
            d.line([(xx, 244), (xx, 270)], ORANGE, False, 1.5)
            d.circle(xx, 284, 14, ORANGE, '#fff', 2, s, 10)
    caption(d, 'One master station supervises sites that may be tens or hundreds of kilometres apart')
    d.save('fia-scada-system.svg')


def rtu_block():
    d = D(720, 280, 'Inside an RTU: communications interface (modem), CPU with protocol driver, program, configuration and field-data memory, and output and input conditioners connected to the field.')
    d.box(110, 30, 500, 210, None, GREEN, fill=SOFT[GREEN], dash=True)
    d.text(360, 50, 'Remote terminal unit', GREEN, 13, b=True)
    d.box(130, 80, 110, 130, ['Comms', 'interface', '(modem)'], BLUE, 12.5)
    d.box(270, 70, 150, 50, ['CPU', 'protocol driver'], GREEN, 12.5)
    d.box(270, 135, 150, 85, None, BLUE)
    d.text(345, 152, 'Memory', BLUE, 12.5, b=True)
    for k, s in enumerate(['program', 'configuration', 'field data']):
        d.text(345, 172 + k * 16, s, INK, 11.5)
    d.box(450, 70, 140, 60, ['Output', 'conditioners'], ORANGE, 12.5)
    d.box(450, 150, 140, 60, ['Input', 'conditioners'], ORANGE, 12.5)
    d.line([(20, 145), (130, 145)], PINK, True, 2, False, True)
    d.text(65, 135, 'to / from MTU', PINK, 11.5)
    d.line([(240, 120), (270, 100)], INK, True, 2, False, True)
    d.line([(345, 120), (345, 135)], INK, True, 2, False, True)
    d.line([(420, 95), (450, 100)], INK)
    d.line([(450, 180), (420, 170)], INK)
    d.line([(590, 100), (700, 100)], ORANGE)
    d.line([(700, 180), (590, 180)], ORANGE)
    d.text(650, 90, 'to actuators', ORANGE, 11)
    d.text(650, 200, 'from sensors', ORANGE, 11)
    caption(d, 'The protocol driver recognizes messages addressed to this RTU and stores them in memory')
    d.save('fia-rtu-block.svg')


def mtu_address():
    d = D(720, 290, 'MTU addressing: each RTU has an address; inside an RTU each point type and each point has its own number, so a message can name exactly one field device.')
    d.box(310, 20, 100, 36, 'MTU', PINK, 14, b=True)
    rtus = [(160, 'RTU 1', '0000 0001'), (360, 'RTU 2', '0000 0010'), (560, 'RTU 3', '0000 0011')]
    for x, a, b in rtus:
        d.line([(360, 56), (x, 80)], INK, False)
        d.box(x - 60, 80, 120, 44, None, GREEN, fill=SOFT[GREEN])
        d.text(x, 98, a, GREEN, 13, b=True)
        d.text(x, 115, b, INK, 11, mono=True)
    types = [(70, 'Discrete out', '001'), (160, 'Discrete in', '010'), (250, 'Analog in', '011')]
    for x, a, b in types:
        d.line([(160, 124), (x, 150)], INK, False)
        d.box(x - 44, 150, 88, 40, None, BLUE)
        d.text(x, 166, a, BLUE, 11.5, b=True)
        d.text(x, 182, b, INK, 11, mono=True)
    pts = [(30, 'Pump 1', '0001'), (90, 'Pump 2', '0010'), (150, 'Valve', '0100')]
    for x, a, b in pts:
        d.line([(70, 190), (x, 215)], INK, False)
        d.box(x - 28, 215, 56, 38, None, ORANGE)
        d.text(x, 230, a, ORANGE, 10.5, b=True)
        d.text(x, 246, b, INK, 10, mono=True)
    d.box(330, 160, 370, 90, None, MUTED, fill='#fff')
    d.text(345, 182, 'Command "turn off RTU 1, discrete output, valve":', INK, 12, 'start')
    d.text(345, 208, '0000 0001 | 001 | 0100 | OFF', PINK, 14, 'start', b=True, mono=True)
    d.text(345, 232, 'the MTU database links each code to a plant name', MUTED, 11.5, 'start')
    d.save('fia-mtu-address.svg')


def rtu_analog_in():
    d = D(720, 240, 'RTU analog input: a level transmitter sends 4 to 20 mA through a 250 ohm resistor, giving 1 to 5 V, which an 8-bit ADC converts to a count from 0 to 255.')
    bl = [(20, ['Level', 'transmitter'], ORANGE), (190, ['250 Ω', 'resistor'], BLUE), (360, ['8-bit', 'ADC'], GREEN), (530, ['RTU register', '1100 0000 = 192'], GREEN)]
    for x, ls, c in bl:
        d.box(x, 70, 170 if x == 530 else 110, 64, ls, c, 13)
    labs = ['4-20 mA', '1-5 V', '0-255']
    for k in range(3):
        x0, x1 = bl[k][0] + 110, bl[k + 1][0]
        d.line([(x0, 102), (x1, 102)], INK)
        d.text((x0 + x1) / 2, 92, labs[k], PINK, 12, b=True)
    d.lines(360, 175, ['V = I × R: 4 mA × 250 Ω = 1 V, 20 mA × 250 Ω = 5 V', 'One count = 4 V / 256 ≈ 15.6 mV ≈ 0.4 % of span'], INK, 12.5)
    d.save('fia-rtu-analog-in.svg')


def rtu_analog_out():
    d = D(720, 300, 'RTU analog output: an 8-bit register drives a weighted digital-to-analog converter; 1100 0000 gives 5 V plus 2.5 V equals 7.5 V, 75 percent of full scale, which becomes 16 mA to position a valve 75 percent open.')
    wts = [5, 2.5, 1.25, 0.625, 0.3125, 0.15625, 0.078125, 0.0390625]
    bits = [1, 1, 0, 0, 0, 0, 0, 0]
    for k, (w, b) in enumerate(zip(wts, bits)):
        y = 34 + k * 30
        d.box(30, y - 12, 28, 24, str(b), PINK if b else MUTED, 13, b=bool(b))
        d.text(70, y + 4, f'bit {7-k}', MUTED, 10.5, 'start')
        d.line([(110, y), (160, y)], INK if b else MUTED, False, 2 if b else 1)
        d.box(160, y - 11, 90, 22, f'{w:g} V', BLUE if b else MUTED, 11)
        d.line([(250, y), (330, 150)], BLUE if b else '#cbd5e1', False, 2 if b else 1)
    d.box(330, 110, 100, 80, 'Adder', GREEN, 14, b=True)
    d.line([(430, 150), (500, 150)], INK)
    d.text(465, 140, '7.5 V', PINK, 13, b=True)
    d.add(f'<path d="M500 115 L500 185 L560 150 Z" fill="#fff" stroke="{ORANGE}" stroke-width="2"/>')
    d.line([(560, 150), (610, 150)], ORANGE)
    d.lines(660, 150, ['16 mA', 'valve', '75 % open'], ORANGE, 13, b=True)
    d.text(520, 210, 'V-to-I amplifier', ORANGE, 11)
    caption(d, '1100 0000 = 192 = 75 % of 256 → 4 mA + 0.75 × 16 mA = 16 mA')
    d.save('fia-rtu-analog-out.svg')


def volume_balance():
    d = D(720, 390, 'Volume balance leak detection: every scan the MTU averages the last five inflow and outflow readings, computes the difference as a percentage, and raises a leak alarm if it exceeds the limit.')
    steps = ['Scan all RTUs (e.g. every 10 min)', 'Average inflow (last 5 readings)', 'Average outflow (last 5 readings)',
             'Difference = inflow - outflow', 'Error % = difference / inflow × 100']
    for k, s in enumerate(steps):
        y = 20 + k * 46
        d.box(200, y, 320, 34, s, BLUE if k else PINK, 12.5)
        if k:
            d.line([(360, y - 12), (360, y)], INK)
    y = 270
    d.line([(360, 254), (360, y - 26)], INK)
    d.add(f'<path d="M360 {y-26} L470 {y} L360 {y+26} L250 {y} Z" fill="#fff" stroke="{ORANGE}" stroke-width="2"/>')
    d.text(360, y + 4, 'error % > alarm limit?', ORANGE, 12, b=True)
    d.line([(250, y), (150, y), (150, 37), (200, 37)], MUTED)
    d.text(160, y - 8, 'no', MUTED, 12, 'start')
    d.line([(470, y), (560, y), (560, y + 40)], INK)
    d.text(500, y - 8, 'yes', INK, 12, 'start')
    d.box(470, y + 40, 180, 40, ['difference positive:', 'possible LEAK alarm'], RED, 11.5, b=True)
    d.box(250, y + 70, 200, 40, ['difference negative:', 'meter error, recalibrate'], MUTED, 11.5)
    d.line([(560, y + 26), (560, y + 30), (350, y + 30), (350, y + 70)], MUTED, False, 1.5, True)
    d.save('fia-volume-balance.svg')


def scada_loop():
    d = D(720, 330, 'The SCADA control loop in six phases: a physical event, perception by the RTU, transmission when polled, cognition at the MTU, a command back to the RTU, and execution in the field.')
    ph = [('1 Event', 'pipeline pressure drops', ORANGE), ('2 Perception', 'RTU ADC reads 4-20 mA', GREEN), ('3 Transmission', 'MTU polls, RTU replies', BLUE),
          ('4 Cognition', 'MTU logic finds a leak', PINK), ('5 Command', 'MTU sends CLOSE valve', BLUE), ('6 Execution', 'RTU latches relay, valve shuts', GREEN)]
    cx, cy, rx, ry = 360, 160, 250, 110
    for k, (a, b, c) in enumerate(ph):
        t = math.radians(90 - k * 60 + 180)
        t = math.radians(150 - k * 60)
        x, y = cx + rx * math.cos(t), cy - ry * math.sin(t)
        d.box(x - 85, y - 26, 170, 52, None, c, fill=SOFT[c])
        d.text(x, y - 4, a, c, 13.5, b=True)
        d.text(x, y + 14, b, INK, 11)
    for k in range(6):
        t0 = 150 - k * 60 - 22
        t1 = 150 - k * 60 - 38
        pts = [(cx + rx * math.cos(math.radians(t)), cy - ry * math.sin(math.radians(t))) for t in range(int(t0), int(t1) - 1, -2)]
        d.line(pts, MUTED, True, 2.5)
    d.lines(cx, cy, ['the next scan', 'confirms the', 'valve closed'], MUTED, 12, i=True)
    d.save('fia-scada-loop.svg')


def parallel_serial():
    d = D(720, 250, 'Parallel transmission needs one wire per bit; serial transmission sends the bits one after another on a single pair, which is the only practical choice over long distances.')
    d.text(20, 30, 'Parallel: 4 bits, 4 wires (+ ground)', INK, 13, 'start', b=True)
    for k, b in enumerate('1001'):
        y = 50 + k * 22
        d.line([(60, y), (330, y)], MUTED, False, 1.5)
        d.box(180, y - 9, 22, 18, b, PINK, 11, b=True)
    d.text(345, 88, 'fast, but wire cost grows with distance', MUTED, 12, 'start', i=True)
    d.text(20, 170, 'Serial: 4 bits, 1 pair, one after another', INK, 13, 'start', b=True)
    d.line([(60, 205), (680, 205)], ORANGE, False, 2.5)
    for k, b in enumerate('1001'):
        d.box(560 - k * 110, 194, 26, 22, b, PINK, 12, b=True)
    d.text(573, 236, 'MSB first', MUTED, 11)
    d.text(243, 236, 'LSB last', MUTED, 11)
    d.line([(620, 180), (680, 180)], INK)
    d.text(650, 172, 'direction', MUTED, 11)
    d.save('fia-parallel-serial.svg')


def protocol_frame():
    d = D(720, 220, 'A SCADA message frame: synchronization, remote address, function, internal address, modifier, special orders, data, and a 16-bit CRC security code.')
    f = [('Sync', '8', MUTED, 70), ('Remote address', '8', PINK, 80), ('Function', '8', GREEN, 78), ('Internal address', '8', BLUE, 80),
         ('Modifier', '8', BLUE, 72), ('Special orders', '8', BLUE, 74), ('Data', '0-192', ORANGE, 130), ('CRC', '16', RED, 70)]
    x = 20
    for s, n, c, w in f:
        d.box(x, 60, w, 64, None, c, fill=SOFT[c], rx=2)
        ls = s.split(' ')
        d.lines(x + w / 2, 84, ls, c, 11.5, b=True)
        d.text(x + w / 2, 116, n + ' bits', INK, 10.5)
        x += w
    d.line([(20, 140), (100, 140)], MUTED, True, 1.5, False, True)
    d.text(60, 158, 'establish', MUTED, 11)
    d.line([(100, 140), (624, 140)], MUTED, True, 1.5, False, True)
    d.text(360, 158, 'information', MUTED, 11)
    d.line([(624, 140), (694, 140)], MUTED, True, 1.5, False, True)
    d.text(659, 158, 'check', MUTED, 11)
    d.text(360, 40, 'Both ends must use the same protocol, or the bits mean nothing', INK, 13, b=True)
    caption(d, 'The CRC is computed from the whole message by sender and receiver; a mismatch means a transmission error')
    d.save('fia-protocol-frame.svg')


def modulation():
    d = D(720, 280, 'Modulating a carrier with the bits 1 0 1 1 0: amplitude modulation changes the amplitude, frequency shift keying changes the frequency, phase shift keying flips the phase.')
    bits = [1, 0, 1, 1, 0]
    x0, x1 = 120, 700
    W = (x1 - x0) / len(bits)
    rows = [('AM', 70), ('FSK', 150), ('PSK', 230)]
    for k, b in enumerate(bits):
        d.text(x0 + W * (k + .5), 24, str(b), PINK, 14, b=True)
        d.line([(x0 + W * k, 32), (x0 + W * k, 265)], MUTED, False, 0.8, True)
    for name, yc in rows:
        d.text(20, yc + 5, name, INK, 14, 'start', b=True)
        pts = []
        for i in range(0, int(x1 - x0) + 1, 2):
            t = i / W
            k = min(int(t), len(bits) - 1)
            b = bits[k]
            if name == 'AM':
                y = yc - (24 if b else 8) * math.sin(2 * math.pi * 3 * t)
            elif name == 'FSK':
                f = 4 if b else 2
                y = yc - 22 * math.sin(2 * math.pi * f * t)
            else:
                y = yc - 22 * math.sin(2 * math.pi * 3 * t + (0 if b else math.pi))
            pts.append((x0 + i, y))
        d.line(pts, BLUE if name == 'AM' else (ORANGE if name == 'FSK' else GREEN), False, 2)
    d.save('fia-modulation.svg')


def sync_async():
    d = D(720, 230, 'Synchronous transmission sends a separate clock so the receiver samples in step; asynchronous transmission frames each character with start and stop bits.')
    d.text(20, 34, 'Synchronous', INK, 13, 'start', b=True)
    pts = [(140, 70)]
    for k in range(12):
        x = 140 + k * 44
        pts += [(x, 50), (x + 22, 50), (x + 22, 70), (x + 44, 70)]
    d.line(pts, MUTED, False, 1.8)
    d.text(130, 64, 'clock', MUTED, 11, 'end')
    data = '101100111010'
    pts = []
    for k, b in enumerate(data):
        y = 92 if b == '1' else 112
        pts += [(140 + k * 44, y), (184 + k * 44, y)]
    d.line(pts, BLUE, False, 2.2)
    d.text(130, 106, 'data', BLUE, 11, 'end')
    d.text(20, 160, 'Asynchronous', INK, 13, 'start', b=True)
    fr = [('idle', MUTED, 50), ('start', GREEN, 44), ('8 data bits', BLUE, 260), ('stop', RED, 44), ('idle', MUTED, 50)]
    x = 140
    for s, c, w in fr:
        d.box(x, 172, w, 30, s, c, 11.5, fill=SOFT.get(c, '#fff'), rx=2)
        x += w
    caption(d, 'Async needs no clock wire but spends 2 extra bits per character; sync suits long, fast blocks of data')
    d.save('fia-sync-async.svg')


def dte_dce():
    d = D(720, 220, 'DTE and DCE: the MTU and RTU are data terminal equipment; modems (data communication equipment) convert their digital pulses to a carrier wave for the long line and back again.')
    bl = [(20, ['MTU', '(DTE)'], PINK), (170, ['Modem', '(DCE)'], BLUE), (450, ['Modem', '(DCE)'], BLUE), (600, ['RTU', '(DTE)'], GREEN)]
    for x, ls, c in bl:
        d.box(x, 70, 100, 64, ls, c, 13, fill=SOFT[c], b=True)
    for x0, x1 in ((120, 170), (550, 600)):
        pts = [(x0, 112)]
        n = 3
        for k in range(n):
            xa = x0 + (x1 - x0) * k / n
            xb = x0 + (x1 - x0) * (k + .5) / n
            pts += [(xa, 92), (xb, 92), (xb, 112), (x0 + (x1 - x0) * (k + 1) / n, 112)]
        d.line(pts, PINK, False, 2)
    pts = [(270 + i, 102 - 14 * math.sin(i / 9)) for i in range(0, 181, 2)]
    d.line(pts, ORANGE, False, 2.2)
    d.text(145, 60, 'digital', PINK, 11)
    d.text(575, 60, 'digital', PINK, 11)
    d.text(360, 60, 'carrier on the line (analog)', ORANGE, 11.5, b=True)
    caption(d, 'Square pulses are distorted on long lines; a sine carrier of one frequency survives the trip')
    d.save('fia-dte-dce.svg')


def epa_layers():
    d = D(720, 260, 'The three-layer (enhanced performance) model used by SCADA protocols: application, data link and physical layers, with the middle layers of the seven-layer OSI model left out.')
    osi = ['7 Application', '6 Presentation', '5 Session', '4 Transport', '3 Network', '2 Data link', '1 Physical']
    for k, s in enumerate(osi):
        y = 24 + k * 30
        keep = s[0] in '721'
        d.box(60, y, 180, 26, s, GREEN if keep else MUTED, 12, fill=SOFT[GREEN] if keep else '#fff', dash=not keep)
        if keep:
            d.line([(240, y + 13), (330, {'7': 60, '2': 130, '1': 200}[s[0]])], GREEN)
    d.text(150, 245, 'OSI 7-layer model', MUTED, 12)
    rows = [('Application', 'commands, data, alarms (e.g. DNP3, Modbus functions)', 60),
            ('Data link', 'frame: address, control, CRC; error checking', 130),
            ('Physical', 'bits on the medium: RS-232/485, modem, radio, fibre', 200)]
    for a, b, y in rows:
        d.box(330, y - 22, 360, 44, None, GREEN, fill=SOFT[GREEN])
        d.text(345, y - 3, a, GREEN, 13, 'start', b=True)
        d.text(345, y + 14, b, INK, 11.5, 'start')
    d.text(510, 245, 'Enhanced performance architecture', GREEN, 12, b=True)
    d.save('fia-epa-layers.svg')


def media():
    d = D(720, 220, 'Choosing a SCADA communication medium: copper wire, licensed radio and fibre optic compared on data rate, cost and noise immunity.')
    cols = [('Copper (leased line, twisted pair)', ['low to moderate rate', 'cheap where lines exist', 'picks up noise'], ORANGE),
            ('Radio / microwave / satellite', ['moderate rate', 'no cable; licence needed', 'line of sight, weather'], BLUE),
            ('Fibre optic', ['very high rate', 'costly to lay, then cheap', 'immune to EMI, secure'], GREEN)]
    for k, (t, ls, c) in enumerate(cols):
        x = 20 + k * 233
        d.box(x, 30, 216, 160, None, c, fill=SOFT[c])
        d.lines(x + 108, 58, [t], c, 12.5, b=True)
        for j, s in enumerate(ls):
            d.text(x + 108, 100 + j * 26, s, INK, 12.5)
    d.save('fia-media.svg')


# =============================== Tutorials ================================
def tut():
    ladder('fia-tut-q1.svg', 'Question 1 solution: internal relay B3:0/0 sealed in by start, stopped by stop or the limit switch; its contacts drive the red stop lamp, green run lamp and motor starter.',
           [{'i': [XIC('PB2 Stop (NC)', 'I:1/1'), P([XIC('PB1 Start', 'I:1/0')], [XIC('CR-1', 'B3:0/0')]), XIC('LS (NC)', 'I:1/2')], 'o': [OTE('CR', 'B3:0/0')]},
            {'i': [XIO('CR-2', 'B3:0/0')], 'o': [OTE('PL1 red Stop', 'O:2/0')]},
            {'i': [XIC('CR-3', 'B3:0/0')], 'o': [OTE('PL2 green Run', 'O:2/1')]},
            {'i': [XIC('CR-4', 'B3:0/0'), XIC('OL (NC)', 'I:1/3')], 'o': [OTE('Motor starter M', 'O:2/2')]}])
    ladder('fia-tut-q2.svg', 'Question 2 solution: continuous filling. Run bit, run and standby lamps, conveyor motor, fill solenoid and a sealed FULL lamp.',
           [{'c': 'Process running', 'i': [XIC('Stop (NC)', 'I:1/1'), P([XIC('Start', 'I:1/0')], [XIC('Running', 'B3:0/0')])], 'o': [OTE('Running', 'B3:0/0')]},
            {'i': [XIC('Running', 'B3:0/0')], 'o': [OTE('RUN lamp', 'O:2/2')]},
            {'i': [XIO('Running', 'B3:0/0')], 'o': [OTE('STANDBY lamp', 'O:2/3')]},
            {'c': 'Conveyor runs when no box is at the sensor, or the box at the sensor is full', 'i': [XIC('Running', 'B3:0/0'), P([XIO('Photo', 'I:1/2')], [XIC('Full', 'O:2/4')])], 'o': [OTE('Conveyor', 'O:2/0')]},
            {'i': [XIC('Running', 'B3:0/0'), XIC('Photo', 'I:1/2'), XIO('Full', 'O:2/4')], 'o': [OTE('Fill solenoid', 'O:2/1')]},
            {'c': 'FULL is sealed in until the box clears the photosensor', 'i': [XIC('Photo', 'I:1/2'), P([XIC('Level', 'I:1/3')], [XIC('Full', 'O:2/4')])], 'o': [OTE('FULL lamp', 'O:2/4')]}])
    ladder('fia-tut-q3.svg', 'Question 3 solution: lube-oil pump sealed in by start, main drive starts on oil pressure with a 15 second timer, feed motor starts when the timer is done.',
           [{'i': [XIC('Stop (NC)', 'I:1/1'), P([XIC('Start', 'I:1/0')], [XIC('Lube pump', 'O:2/0')])], 'o': [OTE('Lube-oil pump', 'O:2/0')]},
            {'i': [XIC('Lube pump', 'O:2/0'), XIC('PS1 oil pressure', 'I:1/2')], 'o': [OTE('Main drive', 'O:2/1'), ('TON', 'T4:1', 'preset 15 s', 'Feed delay')]},
            {'i': [XIC('Main drive', 'O:2/1'), XIC('15 s done', 'T4:1/DN')], 'o': [OTE('Feed motor', 'O:2/2')]}])
    ladder('fia-tut-q4.svg', 'Question 4 solution: three off-delay timers on one switch; each motor runs while its TOF done bit is on, so they stop 5, 10 and 15 seconds after the switch opens.',
           [{'i': [XIC('Control switch', 'I:1/0')], 'o': [('TOF', 'T4:1', 'preset 5 s', 'M1'), ('TOF', 'T4:2', 'preset 10 s', 'M2'), ('TOF', 'T4:3', 'preset 15 s', 'M3')]},
            {'i': [XIC('T4:1 DN', 'T4:1/DN')], 'o': [OTE('Motor M1', 'O:2/0')]},
            {'i': [XIC('T4:2 DN', 'T4:2/DN')], 'o': [OTE('Motor M2', 'O:2/1')]},
            {'i': [XIC('T4:3 DN', 'T4:3/DN')], 'o': [OTE('Motor M3', 'O:2/2')]}])
    ladder('fia-tut-q5.svg', 'Question 5 solution: three chained on-delay timers for red 30 s, green 25 s and amber 5 s; the last timer resets the chain so the cycle repeats.',
           [{'i': [XIC('Run switch', 'I:1/0'), XIO('Amber done', 'T4:3/DN')], 'o': [('TON', 'T4:1', 'preset 30 s', 'Red time')]},
            {'i': [XIC('Red done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 25 s', 'Green time')]},
            {'i': [XIC('Green done', 'T4:2/DN')], 'o': [('TON', 'T4:3', 'preset 5 s', 'Amber time')]},
            {'i': [XIC('Run switch', 'I:1/0'), XIO('Red done', 'T4:1/DN')], 'o': [OTE('RED', 'O:2/0')]},
            {'i': [XIC('Red done', 'T4:1/DN'), XIO('Green done', 'T4:2/DN')], 'o': [OTE('GREEN', 'O:2/1')]},
            {'i': [XIC('Green done', 'T4:2/DN')], 'o': [OTE('AMBER', 'O:2/2')]}])
    ladder('fia-tut-q6.svg', 'Question 6 solution: garage door. Up and down motor rungs with seal-in, stop, limit switches and interlocks, plus open, shut and ajar lamps.',
           [{'c': 'UP: stops at the up limit; locked out while DOWN runs', 'i': [XIC('Stop (NC)', 'I:1/2'), XIC('LS1 up (NC)', 'I:1/3'), P([XIC('OPEN PB', 'I:1/0')], [XIC('Up', 'O:2/0')]), XIO('Down', 'O:2/1')], 'o': [OTE('MOTOR UP', 'O:2/0')]},
            {'c': 'DOWN: stops at the down limit; locked out while UP runs', 'i': [XIC('Stop (NC)', 'I:1/2'), XIC('LS2 down (NC)', 'I:1/4'), P([XIC('CLOSE PB', 'I:1/1')], [XIC('Down', 'O:2/1')]), XIO('Up', 'O:2/0')], 'o': [OTE('MOTOR DOWN', 'O:2/1')]},
            {'i': [XIO('LS1 actuated', 'I:1/3')], 'o': [OTE('OPEN lamp (green)', 'O:2/3')]},
            {'i': [XIO('LS2 actuated', 'I:1/4')], 'o': [OTE('SHUT lamp (yellow)', 'O:2/4')]},
            {'i': [XIC('LS1 (NC)', 'I:1/3'), XIC('LS2 (NC)', 'I:1/4')], 'o': [OTE('AJAR lamp (red)', 'O:2/2')]}])
    ladder('fia-tut-q7.svg', 'Question 7 solution: cascaded timers for 42 000 seconds, an alarm bit from three fault inputs, and a two-timer oscillator that flashes the alarm lamp.',
           [{'c': 'Extended delay: 30 000 s + 12 000 s = 42 000 s', 'i': [XIC('Input switch', 'I:1/0')], 'o': [('TON', 'T4:1', 'preset 30 000 s', 'Delay 1')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 12 000 s', 'Delay 2')]},
            {'i': [XIC('T4:2 done', 'T4:2/DN')], 'o': [OTE('Delayed output', 'O:2/0')]},
            {'c': 'Alarm condition', 'i': [P([XIC('High temp', 'I:1/1')], [XIC('High pressure', 'I:1/2')], [XIC('Limit fault', 'I:1/3')])], 'o': [OTE('Alarm', 'B3:0/0')]},
            {'c': 'Oscillator: 1 s off, 1 s on', 'i': [XIO('T4:4 done', 'T4:4/DN')], 'o': [('TON', 'T4:3', 'preset 1 s', 'Off time')]},
            {'i': [XIC('T4:3 done', 'T4:3/DN')], 'o': [('TON', 'T4:4', 'preset 1 s', 'On time')]},
            {'i': [XIC('Alarm', 'B3:0/0'), XIC('Flash', 'T4:3/DN')], 'o': [OTE('Flashing alarm lamp', 'O:2/1')]}])
    ladder('fia-tut-q9.svg', 'Question 9 solution: four chained timers give a 60 second cycle; north-south green 25 s, amber 5 s, red 30 s, and east-west red 30 s, green 25 s, amber 5 s.',
           [{'i': [XIO('T4:4 done', 'T4:4/DN')], 'o': [('TON', 'T4:1', 'preset 25 s', 'N-S green')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 5 s', 'N-S amber')]},
            {'i': [XIC('T4:2 done', 'T4:2/DN')], 'o': [('TON', 'T4:3', 'preset 25 s', 'E-W green')]},
            {'i': [XIC('T4:3 done', 'T4:3/DN')], 'o': [('TON', 'T4:4', 'preset 5 s', 'E-W amber')]},
            {'i': [XIO('T4:1 done', 'T4:1/DN')], 'o': [OTE('N-S GREEN', 'O:2/0')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN'), XIO('T4:2 done', 'T4:2/DN')], 'o': [OTE('N-S AMBER', 'O:2/1')]},
            {'i': [XIC('T4:2 done', 'T4:2/DN')], 'o': [OTE('N-S RED', 'O:2/2'), OTE('E-W timing', 'B3:0/1')]},
            {'i': [XIO('T4:2 done', 'T4:2/DN')], 'o': [OTE('E-W RED', 'O:2/3')]},
            {'i': [XIC('T4:2 done', 'T4:2/DN'), XIO('T4:3 done', 'T4:3/DN')], 'o': [OTE('E-W GREEN', 'O:2/4')]},
            {'i': [XIC('T4:3 done', 'T4:3/DN')], 'o': [OTE('E-W AMBER', 'O:2/5')]}])
    ladder('fia-tut-q10.svg', 'Question 10 solution: pump sealed in by start with PS1 permissive; 5 s after starting, loss of PS2 or PS3 sets a fault that stops the pump, and an off-delay timer blocks restart for 14 s.',
           [{'i': [XIC('Stop (NC)', 'I:1/1'), XIC('PS1', 'I:1/2'), XIO('Fault', 'B3:0/0'), XIO('Lockout', 'T4:2/DN'), P([XIC('Start', 'I:1/0')], [XIC('Pump', 'O:2/0')])], 'o': [OTE('Pump motor', 'O:2/0')]},
            {'i': [XIC('Pump', 'O:2/0')], 'o': [('TON', 'T4:1', 'preset 5 s', 'Pressure check')]},
            {'i': [XIC('5 s done', 'T4:1/DN'), P([XIO('PS2', 'I:1/3')], [XIO('PS3', 'I:1/4')])], 'o': [OTE('Fault', 'B3:0/0')]},
            {'i': [XIC('Fault', 'B3:0/0')], 'o': [('TOF', 'T4:2', 'preset 14 s', 'Restart lockout')]}])
    ladder('fia-tut-q11.svg', 'Question 11 solution: a run bit set by RESET and held while the pressure switch is closed drives a one-minute timer and minute and hour counters; when the switch opens the clock stops and the trip lamp lights.',
           [{'i': [XIC('Pressure sw', 'I:1/1'), P([XIC('RESET PB', 'I:1/0')], [XIC('Run', 'B3:0/0')])], 'o': [OTE('Run', 'B3:0/0')]},
            {'i': [XIC('Run', 'B3:0/0')], 'o': [OTE('SET lamp', 'O:2/0')]},
            {'i': [XIO('Run', 'B3:0/0')], 'o': [OTE('TRIP lamp', 'O:2/1')]},
            {'i': [XIC('Run', 'B3:0/0'), XIO('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:1', 'preset 60 s', 'Minute pulse')]},
            {'i': [XIC('Minute', 'T4:1/DN')], 'o': [('CTU', 'C5:1', 'preset 60', 'Minutes')]},
            {'i': [XIC('60 min', 'C5:1/DN')], 'o': [('CTU', 'C5:2', 'preset 24', 'Hours'), ('RES', 'Reset min', 'C5:1')]},
            {'i': [XIC('24 h', 'C5:2/DN')], 'o': [('RES', 'Reset hours', 'C5:2')]},
            {'i': [XIC('RESET PB', 'I:1/0')], 'o': [('RES', 'Clear min', 'C5:1'), ('RES', 'Clear hours', 'C5:2')]}])
    ladder('fia-tut-q12.svg', 'Question 12 solution: the float switch counts into C5:1 to remember the alarm; an oscillator flashes the lamp until the selector switch resets the counter; after acknowledgement the lamp is steady while the float switch is still closed.',
           [{'i': [XIC('Float switch FS', 'I:1/0')], 'o': [('CTU', 'C5:1', 'preset 1', 'Alarm memory')]},
            {'i': [XIC('Acknowledge SS', 'I:1/1')], 'o': [('RES', 'Acknowledge', 'C5:1')]},
            {'i': [XIO('T4:2 done', 'T4:2/DN')], 'o': [('TON', 'T4:1', 'preset 0.5 s', 'Off time')]},
            {'i': [XIC('T4:1 done', 'T4:1/DN')], 'o': [('TON', 'T4:2', 'preset 0.5 s', 'On time')]},
            {'i': [P([XIC('Unacknowledged', 'C5:1/DN'), XIC('Flash', 'T4:1/DN')], [XIO('Acknowledged', 'C5:1/DN'), XIC('FS still on', 'I:1/0')])], 'o': [OTE('Alarm lamp', 'O:2/0')]}])
    ladder('fia-tut-q13.svg', 'Question 13 solution: C5:1 counts 10 cans and operates the carton closer; a timer holds the closer on for 2 s and then resets C5:1; C5:2 counts cartons for the day; a reset button clears both counters.',
           [{'i': [XIC('Can sensor', 'I:1/0')], 'o': [('CTU', 'C5:1', 'preset 10', 'Cans in carton')]},
            {'i': [XIC('10 cans', 'C5:1/DN')], 'o': [OTE('Carton closer', 'O:2/0'), ('CTU', 'C5:2', 'preset 9999', 'Cartons today'), ('TON', 'T4:1', 'preset 2 s', 'Closing time')]},
            {'i': [XIC('Closed', 'T4:1/DN')], 'o': [('RES', 'Next carton', 'C5:1')]},
            {'i': [XIC('Daily reset PB', 'I:1/1')], 'o': [('RES', 'Clear cans', 'C5:1'), ('RES', 'Clear cartons', 'C5:2')]}])
    ladder('fia-tut-q14.svg', 'Question 14 solution: CTU C5:1 counts products to seven; its done bit turns the red lamp on and the green lamp off; a reset push button clears the count.',
           [{'i': [XIC('Product sensor', 'I:1/0')], 'o': [('CTU', 'C5:1', 'preset 7', 'Products')]},
            {'i': [XIC('7 counted', 'C5:1/DN')], 'o': [OTE('Red lamp', 'O:2/0')]},
            {'i': [XIO('7 counted', 'C5:1/DN')], 'o': [OTE('Green lamp', 'O:2/1')]},
            {'i': [XIC('Reset PB', 'I:1/1')], 'o': [('RES', 'New cycle', 'C5:1')]}])


def tut_q9_chart():
    d = D(720, 160, 'Traffic light timing chart for question 9: north-south red 30 s while east-west is green 25 s then amber 5 s; then north-south green 25 s and amber 5 s while east-west is red 30 s.')
    x0, s = 120, 9.5
    rows = [('North-south', [('GREEN 25 s', 25, GREEN), ('AMBER 5 s', 5, ORANGE), ('RED 30 s', 30, RED)]),
            ('East-west', [('RED 30 s', 30, RED), ('GREEN 25 s', 25, GREEN), ('AMBER 5 s', 5, ORANGE)])]
    for k, (n, segs) in enumerate(rows):
        y = 30 + k * 46
        d.text(x0 - 10, y + 24, n, INK, 13, 'end', b=True)
        x = x0
        for t, dur, c in segs:
            d.box(x, y, dur * s, 36, t.split(' ', 1) if dur < 10 else t, c, 10.5 if dur < 10 else 12, fill=SOFT[c], rx=2, b=True)
            x += dur * s
    for t in (0, 25, 30, 55, 60):
        d.text(x0 + t * s, 138, f'{t} s', MUTED, 11)
    d.save('fia-tut-q9-chart.svg')


ALL = [symbols, examine, seal_in, latch, iec_languages, relay_cr, converted_cr, ton_timing, tof_timing, rto_timing, timer_ladder,
       cascade_timers, oscillator, ctu_timing, counter_ladder, updown, clock24, mcr, jump, subroutine, safety,
       das_block, mux_configs, ratiometric, sar, scada_levels, scada_system, rtu_block, mtu_address, rtu_analog_in, rtu_analog_out,
       volume_balance, scada_loop, parallel_serial, protocol_frame, modulation, sync_async, dte_dce, epa_layers, media, tut, tut_q9_chart]

if __name__ == '__main__':
    for f in ALL:
        f()
    print('done')
