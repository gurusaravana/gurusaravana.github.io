/* EEE3102 Fundamentals of Industrial Automation: small interactive widgets for Module 1.
   Put one of these in a lesson page and load this script:
     <div class="sim plcw" data-widget="scan"></div>   scan-cycle stepper (mixer example)
     <div class="sim plcw" data-widget="adc"></div>    analog input / ADC resolution calculator
     <div class="sim plcw" data-widget="timer"></div>  TON / TOF / RTO timer trainer (Module 2)
     <div class="sim plcw" data-widget="counter"></div> CTU / CTD up-down counter trainer (Module 2)
     <div class="sim plcw" data-widget="sar"></div>    successive-approximation A/D stepper (Module 3)
*/
(function () {
  'use strict';
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------------- scan-cycle stepper ---------------- */
  function scanWidget(root) {
    var PH = [
      ['Read inputs', 'The input module states are copied into the input image table.'],
      ['Execute program', 'The rung is solved using the input image (not the terminals) and the result goes to the output image.'],
      ['Housekeeping', 'Diagnostics and communication. Nothing changes in the image tables.'],
      ['Update outputs', 'The output image is copied to the output terminals: the motor follows.']
    ];
    var field = [0, 0, 0], img = [0, 0, 0], rung = 0, outImg = 0, motor = 0, phase = -1, scans = 0, timer = null, modified = false;
    var names = ['Level switch', 'Lid switch', 'Jog button'];
    root.innerHTML = '';
    root.appendChild(h('h3', '', 'Step through a PLC scan'));
    root.appendChild(h('p', 'desc', 'Toggle the field switches, then step the scan one phase at a time. Watch when each table changes: the program only sees the inputs as they were at the last <b>Read inputs</b>, and the motor only moves at <b>Update outputs</b>.'));
    var btns = h('div', 'btns'); btns.style.flexWrap = 'wrap';
    var bStep = h('button', '', 'Step ▸'), bRun = h('button', '', 'Run ▶'), bReset = h('button', '', 'Reset'), bMod = h('button', '', 'Use modified program');
    [bStep, bRun, bReset, bMod].forEach(function (b) { b.type = 'button'; btns.appendChild(b); });
    root.appendChild(btns);
    var grid = h('div', 'plcw-grid'); root.appendChild(grid);
    var colF = h('div', 'plcw-col', '<div class="plcw-t">Field (terminals)</div>');
    var colI = h('div', 'plcw-col', '<div class="plcw-t">Input image</div>');
    var colP = h('div', 'plcw-col', '<div class="plcw-t">Program</div>');
    var colO = h('div', 'plcw-col', '<div class="plcw-t">Output image → motor</div>');
    [colF, colI, colP, colO].forEach(function (c) { grid.appendChild(c); });
    var fBtn = [], iCell = [];
    names.forEach(function (n, k) {
      var b = h('button', 'plcw-sw', ''); b.type = 'button';
      b.onclick = function () { field[k] = 1 - field[k]; draw(); };
      fBtn.push(b); colF.appendChild(b);
      var c = h('div', 'plcw-bit', ''); iCell.push(c); colI.appendChild(c);
    });
    var prog = h('div', 'plcw-prog', ''); colP.appendChild(prog);
    var rungOut = h('div', 'plcw-bit', ''); colP.appendChild(rungOut);
    var oCell = h('div', 'plcw-bit', ''); colO.appendChild(oCell);
    var mot = h('div', 'plcw-motor', ''); colO.appendChild(mot);
    var phases = h('div', 'plcw-phases', ''); root.appendChild(phases);
    var pEl = PH.map(function (p, k) { var s = h('span', '', (k + 1) + ' ' + p[0]); phases.appendChild(s); return s; });
    var info = h('div', 'readout', ''); root.appendChild(info);

    function logic(a) { return modified ? (a[0] && (a[1] || a[2])) : ((a[0] && a[1]) || a[2]); }
    function step() {
      phase = (phase + 1) % 4;
      if (phase === 0) { img = field.slice(); scans++; }
      if (phase === 1) { rung = logic(img) ? 1 : 0; outImg = rung; }
      if (phase === 3) { motor = outImg; }
      draw();
    }
    function draw() {
      names.forEach(function (n, k) {
        fBtn[k].innerHTML = n + ' <b>' + (field[k] ? 'closed' : 'open') + '</b>';
        fBtn[k].classList.toggle('on', !!field[k]);
        iCell[k].innerHTML = '<code>I:1/' + k + '</code> = <b>' + img[k] + '</b>';
        iCell[k].classList.toggle('hot', phase === 0 && img[k] === 1);
        iCell[k].classList.toggle('stale', img[k] !== field[k]);
      });
      prog.innerHTML = modified ? '<code>O:2/0 = I:1/0 AND (I:1/1 OR I:1/2)</code>' : '<code>O:2/0 = (I:1/0 AND I:1/1) OR I:1/2</code>';
      rungOut.innerHTML = 'rung is <b>' + (rung ? 'TRUE' : 'false') + '</b>';
      rungOut.classList.toggle('hot', phase === 1);
      oCell.innerHTML = '<code>O:2/0</code> = <b>' + outImg + '</b>';
      oCell.classList.toggle('hot', phase === 1);
      mot.innerHTML = 'Mixer motor: <b>' + (motor ? 'RUNNING' : 'stopped') + '</b>';
      mot.classList.toggle('on', !!motor);
      mot.classList.toggle('hot', phase === 3);
      pEl.forEach(function (s, k) { s.classList.toggle('on', k === phase); });
      bMod.textContent = modified ? 'Use original program' : 'Use modified program';
      var stale = field.some(function (v, k) { return v !== img[k]; });
      info.innerHTML = (phase < 0 ? 'Press Step to start the first scan.' : '<b>' + PH[phase][0] + ':</b> ' + PH[phase][1]) +
        ' &nbsp;·&nbsp; scans completed: ' + scans + (stale ? ' &nbsp;·&nbsp; <span style="color:#db2777">a field input has changed since the last read (shown dashed)</span>' : '');
    }
    bStep.onclick = function () { stop(); step(); };
    function stop() { if (timer) { clearInterval(timer); timer = null; bRun.textContent = 'Run ▶'; } }
    bRun.onclick = function () { if (timer) { stop(); return; } timer = setInterval(step, 700); bRun.textContent = 'Pause ❚❚'; };
    bReset.onclick = function () { stop(); field = [0, 0, 0]; img = [0, 0, 0]; rung = outImg = motor = 0; phase = -1; scans = 0; draw(); };
    bMod.onclick = function () { modified = !modified; draw(); };
    draw();
  }

  /* ---------------- ADC / analog input calculator ---------------- */
  function adcWidget(root) {
    var ranges = { '4-20 mA': [4, 20, 'mA'], '0-20 mA': [0, 20, 'mA'], '0-10 V': [0, 10, 'V'], '±10 V': [-10, 10, 'V'] };
    root.innerHTML = '';
    root.appendChild(h('h3', '', 'Analog input calculator'));
    root.appendChild(h('p', 'desc', 'Pick a signal range and ADC resolution, then move the input. The module turns the signal into a count, and the program scales the count into engineering units (here a 0 to 200 °C temperature transmitter).'));
    var ctr = h('div', 'controls'); root.appendChild(ctr);
    var sel = h('select', '', Object.keys(ranges).map(function (k) { return '<option>' + k + '</option>'; }).join(''));
    var lab0 = h('label', '', 'Signal range '); lab0.appendChild(sel); ctr.appendChild(lab0);
    var lb = h('label', '', ''), tb = h('span', '', ''), bits = h('input', ''); bits.type = 'range'; bits.min = 8; bits.max = 16; bits.value = 12;
    ctr.appendChild(lb); lb.appendChild(tb); lb.appendChild(bits);
    var lx = h('label', '', ''), tx = h('span', '', ''), xin = h('input', ''); xin.type = 'range'; xin.min = 0; xin.max = 1000; xin.value = 500;
    ctr.appendChild(lx); lx.appendChild(tx); lx.appendChild(xin);
    var bar = h('div', 'plcw-bar', '<i></i>'); root.appendChild(bar);
    var out = h('div', 'plcw-adc', ''); root.appendChild(out);
    function upd() {
      var r = ranges[sel.value], n = +bits.value, N = Math.pow(2, n), lo = r[0], hi = r[1], span = hi - lo;
      var x = lo + span * (+xin.value) / 1000;
      var count = Math.round((x - lo) / span * (N - 1));
      var res = span / N;
      var temp = 200 * count / (N - 1);
      tb.innerHTML = 'ADC resolution: <b>' + n + ' bits</b> (' + N.toLocaleString('en') + ' steps)';
      tx.innerHTML = 'Input signal: <b>' + x.toFixed(3) + ' ' + r[2] + '</b>';
      bar.firstChild.style.width = (100 * count / (N - 1)).toFixed(2) + '%';
      var bin = count.toString(2); while (bin.length < n) bin = '0' + bin;
      out.innerHTML =
        '<div><span>Resolution (one count)</span><b>' + (res * 1000).toPrecision(4) + (r[2] === 'mA' ? ' µA' : ' mV') + '</b></div>' +
        '<div><span>Digital count</span><b>' + count + ' of ' + (N - 1) + '</b></div>' +
        '<div><span>Binary</span><b><code>' + bin + '</code></b></div>' +
        '<div><span>Scaled temperature</span><b>' + temp.toFixed(2) + ' °C</b></div>' +
        '<div><span>One count in °C</span><b>' + (200 / (N - 1)).toPrecision(3) + ' °C</b></div>';
    }
    sel.onchange = upd;
    root.addEventListener('input', upd);
    upd();
  }

  /* ---------------- timer trainer (TON / TOF / RTO) ---------------- */
  function timerWidget(root) {
    var type = 'TON', pre = 5.0, acc = 0, inp = 0, rst = 0, dn = 0, last = null, raf = null;
    root.innerHTML = '';
    root.appendChild(h('h3', '', 'Try a timer'));
    root.appendChild(h('p', 'desc', 'Pick a timer type, then hold the rung condition true or false and watch the accumulated value and the EN, TT and DN bits. The preset is 5 s with a 1 s time base.'));
    var btns = h('div', 'btns'); btns.style.flexWrap = 'wrap';
    var sel = h('select', '', '<option>TON</option><option>TOF</option><option>RTO</option>');
    var lab = h('label', '', 'Timer type'); lab.appendChild(sel); btns.appendChild(lab);
    var bIn = h('button', '', ''), bRes = h('button', '', 'RES (reset)');
    [bIn, bRes].forEach(function (b) { b.type = 'button'; btns.appendChild(b); });
    root.appendChild(btns);
    var bar = h('div', 'plcw-bar', '<i></i>'); root.appendChild(bar);
    var out = h('div', 'plcw-adc', ''); root.appendChild(out);
    var note = h('p', 'desc', ''); root.appendChild(note);
    var NOTE = {
      TON: 'TON (on-delay): times while the rung is true; DN turns on when ACC reaches the preset. A false rung resets ACC to 0.',
      TOF: 'TOF (off-delay): DN is on while the rung is true; when the rung goes false it times and DN turns off at the preset.',
      RTO: 'RTO (retentive): times while the rung is true and keeps ACC when the rung goes false. Only the RES instruction clears it.'
    };
    function reset() { acc = 0; dn = (type === 'TOF' && inp) ? 1 : 0; }
    sel.onchange = function () { type = sel.value; inp = 0; reset(); draw(); };
    bIn.onclick = function () { inp = 1 - inp; if (type === 'TON' && !inp) acc = 0; if (type === 'TOF' && inp) { acc = 0; dn = 1; } draw(); };
    bRes.onclick = function () { acc = 0; if (type !== 'TOF') dn = 0; draw(); };
    function tt() { return type === 'TOF' ? (!inp && dn && acc < pre) : (inp && acc < pre); }
    function tick(t) {
      if (last == null) last = t;
      var dt = Math.min(0.1, (t - last) / 1000); last = t;
      if (tt()) { acc = Math.min(pre, acc + dt); if (acc >= pre) dn = type === 'TOF' ? 0 : 1; }
      draw();
      raf = requestAnimationFrame(tick);
    }
    function bit(n, v) { return '<div' + (v ? ' class="on"' : '') + '><span>' + n + ' bit</span><b>' + (v ? '1 (on)' : '0 (off)') + '</b></div>'; }
    function draw() {
      var en = type === 'TOF' ? inp : inp;
      bIn.textContent = inp ? 'Rung TRUE (click to make false)' : 'Rung FALSE (click to make true)';
      bIn.className = inp ? 'on' : '';
      bar.firstChild.style.width = (100 * acc / pre).toFixed(1) + '%';
      out.innerHTML = '<div><span>Preset</span><b>' + pre.toFixed(1) + ' s</b></div><div><span>Accumulated</span><b>' + acc.toFixed(1) + ' s</b></div>' +
        bit('EN', en) + bit('TT', tt()) + bit('DN', dn);
      note.textContent = NOTE[type];
    }
    draw(); raf = requestAnimationFrame(tick);
  }

  /* ---------------- counter trainer (CTU / CTD) ---------------- */
  function counterWidget(root) {
    var acc = 0, pre = 5;
    root.innerHTML = '';
    root.appendChild(h('h3', '', 'Try an up/down counter'));
    root.appendChild(h('p', 'desc', 'A CTU and a CTD share one counter address (C5:1), as in a parking-lot counter. Each click is one false-to-true transition of the rung. DN is on while ACC ≥ preset.'));
    var btns = h('div', 'btns'); btns.style.flexWrap = 'wrap';
    var bU = h('button', '', 'Car in (CU +1)'), bD = h('button', '', 'Car out (CD −1)'), bR = h('button', '', 'RES');
    var inp = h('input', ''); inp.type = 'number'; inp.min = 1; inp.max = 20; inp.value = pre; inp.style.width = '64px';
    var lab = h('label', '', 'Preset '); lab.appendChild(inp);
    [bU, bD, bR].forEach(function (b) { b.type = 'button'; btns.appendChild(b); }); btns.appendChild(lab);
    root.appendChild(btns);
    var out = h('div', 'plcw-adc', ''); root.appendChild(out);
    var cu = 0, cd = 0, un = 0, ov = 0;
    bU.onclick = function () { cu = 1; cd = 0; acc++; if (acc > 32767) { acc = -32768; ov = 1; } draw(); };
    bD.onclick = function () { cd = 1; cu = 0; acc--; if (acc < -32768) { acc = 32767; un = 1; } draw(); };
    bR.onclick = function () { acc = 0; cu = cd = un = ov = 0; draw(); };
    inp.oninput = function () { pre = Math.max(1, +inp.value || 1); draw(); };
    function bit(n, v) { return '<div' + (v ? ' class="on"' : '') + '><span>' + n + '</span><b>' + (v ? '1' : '0') + '</b></div>'; }
    function draw() {
      out.innerHTML = '<div><span>Preset</span><b>' + pre + '</b></div><div><span>Accumulated</span><b>' + acc + '</b></div>' +
        bit('CU bit (last pulse up)', cu) + bit('CD bit (last pulse down)', cd) + bit('DN bit: lot FULL', acc >= pre) +
        '<div><span>Lamp</span><b>' + (acc >= pre ? 'LOT FULL' : 'SPACES: ' + (pre - acc)) + '</b></div>';
    }
    draw();
  }

  /* ---------------- successive approximation stepper ---------------- */
  function sarWidget(root) {
    root.innerHTML = '';
    root.appendChild(h('h3', '', 'Step a successive-approximation converter'));
    root.appendChild(h('p', 'desc', 'A 4-bit converter with a 5 V reference tries each bit from the most significant down, keeps it if the trial voltage is not above the input, and drops it otherwise.'));
    var btns = h('div', 'btns'); btns.style.flexWrap = 'wrap';
    var vin = h('input', ''); vin.type = 'range'; vin.min = 0; vin.max = 4.99; vin.step = 0.01; vin.value = 3.0;
    var lab = h('label', '', ''); lab.appendChild(vin);
    var nb = h('select', '', '<option value="4">4 bits</option><option value="8">8 bits</option>');
    var bS = h('button', '', 'Next bit ▸'), bR = h('button', '', 'Restart');
    btns.appendChild(lab); btns.appendChild(nb); [bS, bR].forEach(function (b) { b.type = 'button'; btns.appendChild(b); });
    root.appendChild(btns);
    var tx = h('p', 'desc', ''); root.appendChild(tx);
    var out = h('div', 'plcw-adc', ''); root.appendChild(out);
    var log = h('ol', '', ''); log.style.fontSize = '14px'; root.appendChild(log);
    var k, code, n;
    function restart() { n = +nb.value; k = 0; code = 0; log.innerHTML = ''; draw(); }
    bR.onclick = restart; nb.onchange = restart; vin.oninput = restart;
    bS.onclick = function () {
      if (k >= n) return;
      var bitv = 1 << (n - 1 - k), trial = (code | bitv) * 5 / (1 << n), v = +vin.value, keep = trial <= v + 1e-9;
      if (keep) code |= bitv;
      log.appendChild(h('li', '', 'Try bit ' + (n - 1 - k) + ': trial ' + trial.toFixed(4) + ' V ' + (keep ? '≤' : '>') + ' ' + v.toFixed(2) + ' V → bit = <b>' + (keep ? 1 : 0) + '</b>'));
      k++; draw();
    };
    function draw() {
      var b = code.toString(2); while (b.length < n) b = '0' + b;
      var shown = b.slice(0, k) + '?'.repeat(n - k);
      tx.innerHTML = 'Input voltage: <b>' + (+vin.value).toFixed(2) + ' V</b>';
      out.innerHTML = '<div><span>Output so far</span><b><code>' + shown + '</code></b></div><div><span>Value</span><b>' + code + ' → ' + (code * 5 / (1 << n)).toFixed(4) + ' V</b></div><div><span>One step (LSB)</span><b>' + (5 / (1 << n)).toPrecision(4) + ' V</b></div><div><span>Steps done</span><b>' + k + ' of ' + n + '</b></div>';
    }
    restart();
  }

  var W = { scan: scanWidget, adc: adcWidget, timer: timerWidget, counter: counterWidget, sar: sarWidget };
  function init() {
    document.querySelectorAll('.plcw[data-widget]').forEach(function (el) { var f = W[el.getAttribute('data-widget')]; if (f) f(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
