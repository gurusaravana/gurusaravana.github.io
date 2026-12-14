/* EEE3102 Fundamentals of Industrial Automation: small interactive widgets for Module 1.
   Put one of these in a lesson page and load this script:
     <div class="sim plcw" data-widget="scan"></div>   scan-cycle stepper (mixer example)
     <div class="sim plcw" data-widget="adc"></div>    analog input / ADC resolution calculator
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

  var W = { scan: scanWidget, adc: adcWidget };
  function init() {
    document.querySelectorAll('.plcw[data-widget]').forEach(function (el) { var f = W[el.getAttribute('data-widget')]; if (f) f(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
