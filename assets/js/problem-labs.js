/* Problem labs (Control System Engineering, EEE2510)
   A lab is <div class="plab" data-lab="second-order"></div>. Buttons with
   data-load='{"mode":"rlc","R":4,"L":10,"C":100}' load a problem into the lab
   on the same page.  Labs available: second-order (modes std, rlc, fb). */
(function () {
  'use strict';
  function fmt(x) { if (!isFinite(x)) return '—'; var a = Math.abs(x); return a >= 1000 ? x.toFixed(0) : a >= 100 ? x.toFixed(1) : a >= 10 ? x.toFixed(2) : x.toFixed(3); }
  function sci(x) { if (x < 1e4) return fmt(x); var e = Math.floor(Math.log10(x)); return (x / Math.pow(10, e)).toFixed(2) + '×10' + String(e).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }

  /* ---------- second-order maths ---------- */
  function resp(z, wn) {
    if (z < 1 - 1e-4) { var wd = wn * Math.sqrt(1 - z * z), th = Math.acos(z), k = 1 / Math.sqrt(1 - z * z); return function (t) { return 1 - k * Math.exp(-z * wn * t) * Math.sin(wd * t + th); }; }
    if (z <= 1 + 1e-4) return function (t) { return 1 - (1 + wn * t) * Math.exp(-wn * t); };
    var r = Math.sqrt(z * z - 1), p1 = -wn * (z - r), p2 = -wn * (z + r);
    return function (t) { return 1 + (p2 * Math.exp(p1 * t) - p1 * Math.exp(p2 * t)) / (p1 - p2); };
  }
  function slowRate(z, wn) { return z < 1 ? z * wn : wn * (z - Math.sqrt(z * z - 1)); }
  function measure(z, wn) {
    var f = resp(z, wn), T = 12 / slowRate(z, wn), N = 6000, dt = T / N, mx = -1, tp = NaN, ts = 0, t10 = NaN, t90 = NaN, t100 = NaN;
    for (var i = 0; i <= N; i++) {
      var t = i * dt, y = f(t);
      if (y > mx) { mx = y; tp = t; }
      if (isNaN(t10) && y >= 0.1) t10 = t;
      if (isNaN(t90) && y >= 0.9) t90 = t;
      if (isNaN(t100) && y >= 1) t100 = t;
      if (Math.abs(y - 1) > 0.02) ts = t + dt;
    }
    var under = z < 1 - 1e-4, os = mx > 1 + 1e-6;
    return { tr: under ? t100 : t90 - t10, tp: os ? tp : NaN, mp: os ? (mx - 1) * 100 : NaN, ts: ts, peak: mx };
  }
  function formulas(z, wn) {
    if (!(z < 1 - 1e-4)) return { tr: NaN, tp: NaN, mp: NaN, ts2: NaN, ts5: NaN };
    var wd = wn * Math.sqrt(1 - z * z);
    return { tr: (Math.PI - Math.acos(z)) / wd, tp: Math.PI / wd, mp: 100 * Math.exp(-z * Math.PI / Math.sqrt(1 - z * z)), ts2: 4 / (z * wn), ts5: 3 / (z * wn) };
  }

  var MODES = {
    std: { name: 'Standard form', ctl: [['z', 'Damping ratio ζ', 0.05, 2, 0.01, 0.333], ['wn', 'Natural frequency ωn (rad/s)', 0.5, 20, 0.05, 6]],
      calc: function (p) { return { z: p.z, wn: p.wn }; },
      tf: function (p) { return [fmt(p.wn * p.wn), 's² + ' + fmt(2 * p.z * p.wn) + 's + ' + fmt(p.wn * p.wn)]; },
      der: function () { return ''; } },
    rlc: { name: 'Series RLC circuit', ctl: [['R', 'Resistance R (Ω)', 0.5, 40, 0.1, 4], ['L', 'Inductance L (mH)', 1, 50, 0.5, 10], ['C', 'Capacitance C (µF)', 10, 500, 5, 100]],
      calc: function (p) { var L = p.L / 1e3, C = p.C / 1e6; return { wn: 1 / Math.sqrt(L * C), z: p.R / 2 * Math.sqrt(C / L) }; },
      tf: function (p) { var L = p.L / 1e3, C = p.C / 1e6; return [sci(1 / (L * C)), 's² + ' + fmt(p.R / L) + 's + ' + sci(1 / (L * C))]; },
      der: function (p, s) { return 'ωn = 1/√(LC) = ' + fmt(s.wn) + ' rad/s · ζ = (R/2)√(C/L) = ' + fmt(s.z) + ' · critical damping at R = ' + fmt(2 * Math.sqrt(p.L / 1e3 / (p.C / 1e6))) + ' Ω'; } },
    fb: { name: 'Unity feedback K/s(s+a)', ctl: [['K', 'Gain K', 1, 100, 0.25, 25.75], ['a', 'Plant pole a', 1, 20, 0.5, 6]],
      calc: function (p) { return { wn: Math.sqrt(p.K), z: p.a / (2 * Math.sqrt(p.K)) }; },
      tf: function (p) { return [fmt(p.K), 's² + ' + fmt(p.a) + 's + ' + fmt(p.K)]; },
      der: function (p, s) { return 'ωn = √K = ' + fmt(s.wn) + ' rad/s · ζ = a/(2√K) = ' + fmt(s.z) + ' · under-damped when K > ' + fmt(p.a * p.a / 4); } }
  };

  function secondOrder(root) {
    var st = { mode: 'std', p: { std: {}, rlc: {}, fb: {} }, held: null };
    for (var m in MODES) MODES[m].ctl.forEach(function (c) { st.p[m][c[0]] = c[5]; });
    root.innerHTML =
      '<div class="pl-tabs" role="group" aria-label="System">' + Object.keys(MODES).map(function (m) { return '<button type="button" data-mode="' + m + '">' + MODES[m].name + '</button>'; }).join('') + '</div>' +
      '<div class="pl-grid"><div><div class="pl-tf"></div><div class="pl-fig"><svg class="pl-plot" role="img" aria-label="Unit step response"></svg></div>' +
      '<div class="pl-legend"><span><i class="c1"></i>c(t)</span><span><i class="c2"></i>held trace</span><span><i class="c3"></i>peak and settling time</span><span>shaded: ±2% band</span></div></div>' +
      '<div><div class="pl-ctls"></div><p class="pl-derived"></p><div class="pl-btns"><button type="button" class="pl-hold">Hold this trace</button><button type="button" class="pl-clear">Clear held</button></div></div></div>' +
      '<div class="pl-grid pl-low"><div><b class="pl-kind"></b><div class="pl-scroll"><table class="tbl pl-read"><thead><tr><th>Specification</th><th>Lecture formula</th><th>Measured</th></tr></thead><tbody></tbody></table></div>' +
      '<p class="pl-note">Rise time is 0 to 100% for an under-damped system, $t_r=(\\pi-\\theta)/\\omega_d$, and 10 to 90% otherwise. The formulas apply only when $0&lt;\\zeta&lt;1$.</p></div>' +
      '<div><b>Poles in the s-plane</b><div class="pl-fig pl-sp"><svg class="pl-splane" role="img" aria-label="Closed-loop pole locations"></svg></div><p class="pl-note pl-poles"></p></div></div>';
    var q = function (s) { return root.querySelector(s); };

    function buildCtls() {
      var m = MODES[st.mode], p = st.p[st.mode];
      q('.pl-ctls').innerHTML = m.ctl.map(function (c) {
        var id = (root.id || 'pl') + '-' + c[0];
        return '<div class="pl-ctl"><label for="' + id + '">' + c[1] + '</label><input type="range" id="' + id + '" data-k="' + c[0] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + p[c[0]] + '"><input type="number" data-k="' + c[0] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" value="' + p[c[0]] + '" aria-label="' + c[1] + '"></div>';
      }).join('');
      m.ctl.forEach(function (c) {
        var r = q('input[type=range][data-k="' + c[0] + '"]'), n = q('input[type=number][data-k="' + c[0] + '"]');
        r.addEventListener('input', function () { st.p[st.mode][c[0]] = +r.value; n.value = r.value; draw(); });
        n.addEventListener('change', function () { var v = +n.value; if (!isFinite(v)) return; v = Math.min(c[3], Math.max(c[2], v)); st.p[st.mode][c[0]] = v; n.value = v; r.value = v; draw(); });
      });
      root.querySelectorAll('.pl-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === st.mode); });
    }
    function sys() { var m = MODES[st.mode], p = st.p[st.mode], s = m.calc(p); s.m = m; s.p = p; return s; }

    function draw() {
      var s = sys(), z = s.z, wn = s.wn, me = measure(z, wn), fo = formulas(z, wn), tf = s.m.tf(s.p);
      q('.pl-tf').innerHTML = '<span>C(s)/R(s) =</span><span class="pl-frac"><span>' + tf[0] + '</span><span>' + tf[1] + '</span></span>';
      q('.pl-derived').textContent = s.m.der(s.p, s);
      q('.pl-kind').textContent = (z < 1 - 1e-4 ? 'Under-damped' : z <= 1 + 1e-4 ? 'Critically damped' : 'Over-damped') + ' · ζ = ' + fmt(z) + ', ωn = ' + fmt(wn) + ' rad/s';
      var ms = me.ts < 0.2 ? 1000 : 1, u = ms > 1 ? ' ms' : ' s';
      var T = function (v) { return isFinite(v) ? fmt(v * ms) + u : 'not defined'; };
      var rows = [['Rise time t<sub>r</sub>', T(fo.tr), T(me.tr)], ['Peak time t<sub>p</sub>', T(fo.tp), T(me.tp)],
        ['Peak overshoot M<sub>p</sub>', isFinite(fo.mp) ? fo.mp.toFixed(1) + '%' : 'not defined', isFinite(me.mp) ? me.mp.toFixed(1) + '%' : 'none'],
        ['Settling time t<sub>s</sub> (2%)', T(fo.ts2), T(me.ts)], ['Settling time t<sub>s</sub> (5%)', T(fo.ts5), '']];
      q('.pl-read tbody').innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="m">' + r[2] + '</td></tr>'; }).join('');
      plot(s, me, ms, u); splane(z, wn);
    }
    function plot(s, me, ms, u) {
      var svg = q('.pl-plot'), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
      var sm = W < 520, L = sm ? 36 : 48, R = 12, Tp = 12, B = sm ? 30 : 38, w = W - L - R, h = H - Tp - B;
      var f = resp(s.z, s.wn), tEnd = Math.max(me.ts * 1.35, isFinite(me.tp) ? me.tp * 2.5 : 0), hf = null, hm = null;
      if (st.held) { hf = resp(st.held.z, st.held.wn); hm = measure(st.held.z, st.held.wn); tEnd = Math.max(tEnd, Math.min(hm.ts * 1.35, tEnd * 4)); }
      var yMax = Math.max(1.2, me.peak * 1.08, hm ? hm.peak * 1.08 : 0); yMax = Math.min(yMax, 2.05);
      var X = function (t) { return L + t / tEnd * w; }, Y = function (y) { return Tp + h - (y / yMax) * h; }, N = Math.max(200, Math.round(w));
      var path = function (g) { var d = ''; for (var i = 0; i <= N; i++) { var t = i / N * tEnd; d += (i ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(Math.min(g(t), yMax)).toFixed(1); } return d; };
      var nice = function (x) { var p = Math.pow(10, Math.floor(Math.log10(x))), n = x / p; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p; };
      var step = nice(tEnd * ms / (sm ? 4 : 7)), g = '', v, x, y;
      for (v = 0; v <= tEnd * ms + 1e-9; v += step) { x = X(v / ms); g += '<line x1="' + x + '" x2="' + x + '" y1="' + Tp + '" y2="' + (Tp + h) + '" class="gl"/><text x="' + x + '" y="' + (H - B + 18) + '" text-anchor="middle" class="tk">' + (+v.toPrecision(3)) + '</text>'; }
      for (v = 0; v <= yMax + 1e-9; v += 0.25) { y = Y(v); g += '<line x1="' + L + '" x2="' + (L + w) + '" y1="' + y + '" y2="' + y + '" class="gl"/>' + (sm && v % 0.5 ? '' : '<text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="tk">' + v.toFixed(2).replace(/0$/, '') + '</text>'); }
      g += '<rect x="' + L + '" y="' + Y(1.02) + '" width="' + w + '" height="' + (Y(0.98) - Y(1.02)) + '" class="band2"/><line x1="' + L + '" x2="' + (L + w) + '" y1="' + Y(1) + '" y2="' + Y(1) + '" class="ref"/>';
      if (hf) g += '<path d="' + path(hf) + '" class="held"/>';
      g += '<path d="' + path(f) + '" class="cur"/>';
      if (isFinite(me.tp) && me.peak <= yMax) { x = X(me.tp); y = Y(me.peak); g += '<line x1="' + x + '" x2="' + x + '" y1="' + y + '" y2="' + (Tp + h) + '" class="mk" stroke-dasharray="3 3"/><circle cx="' + x + '" cy="' + y + '" r="4.5" class="dot"/><text x="' + (x + 7) + '" y="' + (y - 7) + '" class="lbl">Mp ' + me.mp.toFixed(1) + '%</text>'; }
      if (me.ts <= tEnd) { x = X(me.ts); g += '<line x1="' + x + '" x2="' + x + '" y1="' + Tp + '" y2="' + (Tp + h) + '" class="mk"/><text x="' + (x + (x > L + w * 0.7 ? -5 : 5)) + '" y="' + (Y(0.98) + 18) + '" text-anchor="' + (x > L + w * 0.7 ? 'end' : 'start') + '" class="lbl">ts ' + fmt(me.ts * ms) + u + '</text>'; }
      g += '<text x="' + (L + w) + '" y="' + (H - 4) + '" text-anchor="end" class="tk">time (' + u.trim() + ')</text>';
      svg.innerHTML = g;
    }
    function splane(z, wn) {
      var svg = q('.pl-splane'), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
      var r = Math.sqrt(Math.abs(z * z - 1)), poles = z < 1 ? [[-z * wn, wn * r], [-z * wn, -wn * r]] : [[-wn * (z - r), 0], [-wn * (z + r), 0]];
      var ext = Math.max(wn, Math.abs(poles[1][0])) * 1.15, cx = W * 0.78, cy = H / 2, sc = Math.min(cx - 14, H / 2 - 14) / ext;
      var P = function (p) { return [cx + p[0] * sc, cy - p[1] * sc]; };
      var g = '<line x1="8" x2="' + (W - 8) + '" y1="' + cy + '" y2="' + cy + '" class="ax"/><line x1="' + cx + '" x2="' + cx + '" y1="8" y2="' + (H - 8) + '" class="ax"/><text x="' + (W - 10) + '" y="' + (cy - 6) + '" text-anchor="end" class="tk">σ</text><text x="' + (cx + 6) + '" y="18" class="tk">jω</text>';
      g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + wn * sc + '" class="circ"/>';
      if (z < 1) { var a = P(poles[0]); g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + a[0] + '" y2="' + a[1] + '" class="ray"/><line x1="' + a[0] + '" x2="' + a[0] + '" y1="8" y2="' + (H - 8) + '" class="mk" opacity=".55"/>'; }
      poles.forEach(function (p) { var c = P(p); g += '<path d="M' + (c[0] - 6) + ',' + (c[1] - 6) + 'L' + (c[0] + 6) + ',' + (c[1] + 6) + 'M' + (c[0] - 6) + ',' + (c[1] + 6) + 'L' + (c[0] + 6) + ',' + (c[1] - 6) + '" class="pole"/>'; });
      svg.innerHTML = g;
      var c = function (p) { return p[1] ? fmt(p[0]) + (p[1] < 0 ? ' − j' : ' + j') + fmt(Math.abs(p[1])) : fmt(p[0]); };
      q('.pl-poles').textContent = 'Poles: ' + c(poles[0]) + ' and ' + c(poles[1]) + '. Dashed circle: radius ωn.' + (z < 1 ? ' Vertical line: real part −ζωn, which sets the settling time.' : '');
    }

    root.querySelectorAll('.pl-tabs button').forEach(function (b) { b.addEventListener('click', function () { st.mode = b.dataset.mode; buildCtls(); draw(); }); });
    q('.pl-hold').addEventListener('click', function () { var s = sys(); st.held = { z: s.z, wn: s.wn }; draw(); });
    q('.pl-clear').addEventListener('click', function () { st.held = null; draw(); });
    root.load = function (d) { st.mode = d.mode; for (var k in d) if (k !== 'mode') st.p[d.mode][k] = d[k]; st.held = null; buildCtls(); draw(); };
    var ro = new ResizeObserver(function () { draw(); }); ro.observe(q('.pl-plot').parentNode); ro.observe(q('.pl-splane').parentNode);
    buildCtls(); draw();
  }

  var LABS = { 'second-order': secondOrder };
  document.querySelectorAll('.plab[data-lab]').forEach(function (r) { if (LABS[r.dataset.lab]) LABS[r.dataset.lab](r); });
  document.querySelectorAll('[data-load]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sec = b.closest('section'), lab = (sec && sec.querySelector('.plab')) || document.querySelector('.plab');
      if (!lab || !lab.load) return;
      lab.load(JSON.parse(b.dataset.load));
      lab.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      lab.classList.remove('pl-flash'); void lab.offsetWidth; lab.classList.add('pl-flash');
    });
  });
})();
