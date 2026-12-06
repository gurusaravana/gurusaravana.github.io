/* Live simulations for course pages.
   To add one to any course page, paste ONE of these lines where you want it:
     <div class="sim" data-sim="second-order"></div>
     <div class="sim" data-sim="pid"></div>
     <div class="sim" data-sim="spring"></div>
     <div class="sim" data-sim="pendulum"></div>
     <div class="sim" data-sim="first-order"></div>
     <div class="sim" data-sim="tank"></div>
     <div class="sim" data-sim="frequency"></div>
     <div class="sim" data-sim="rlc"></div>
     <div class="sim" data-sim="rc-ladder"></div>
     <div class="sim" data-sim="two-mass"></div>
     <div class="sim" data-sim="laplace"></div>
   Added in guide section 23:
     steady-state-error, routh, root-locus, nyquist, lead-lag, state-space, state-feedback,
     ball-beam, maglev, cart-pendulum
*/
(function () {
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }

  function slider(box, label, min, max, step, val, unit, onInput) {
    var l = el('label'); var out = el('b', {}, val + (unit || ''));
    l.appendChild(document.createTextNode(label + ': ')); l.appendChild(out);
    var r = el('input', { type: 'range', min: min, max: max, step: step, value: val, 'aria-label': label });
    r.oninput = function () { out.textContent = r.value + (unit || ''); onInput(); };
    l.appendChild(r); box.appendChild(l); return r;
  }

  function canvas(root, h) {
    var c = el('canvas'); c._h = h || 360; root.appendChild(c); return c;
  }
  // Size the canvas to its on-screen width (sharp text on phones and retina screens).
  function fit(c) {
    var dpr = window.devicePixelRatio || 1, w = c.clientWidth || 900;
    var h = typeof c._h === 'function' ? c._h(w) : c._h === 'tank' ? (w < 560 ? 580 : 420) : c._h === 'pendulum' ? (w >= 640 ? Math.min(460, w * 0.48) : Math.max(560, w * 1.5)) : c._h === 'spring' ? Math.max(380, Math.min(440, w * 0.55)) : Math.max(250, Math.min(c._h, w * 0.62));
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.height = h + 'px'; }
    var ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  // Draw one or more series on a time plot inside box {x, y, w, h}.
  function plot(ctx, box, series, opt) {
    var L = box.x + 46, R = box.x + box.w - 12, T = box.y + 28, B = box.y + box.h - 38;
    var tmax = opt.tmax, ymin = opt.ymin, ymax = opt.ymax, ny = opt.ny || 5;
    function X(t) { return L + (t / tmax) * (R - L); }
    function Y(y) { return T + (1 - (y - ymin) / (ymax - ymin)) * (B - T); }
    ctx.font = '12px Inter, system-ui, sans-serif'; ctx.lineWidth = 1;
    ctx.strokeStyle = css('--plotgrid') || css('--line'); ctx.fillStyle = css('--muted');
    for (var i = 0; i <= ny; i++) {
      var yv = ymin + (ymax - ymin) * i / ny, yy = Y(yv);
      ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(+yv.toFixed(2) + '', L - 7, yy + 4);
    }
    for (i = 0; i <= 5; i++) {
      var tv = tmax * i / 5, xx = X(tv);
      ctx.beginPath(); ctx.moveTo(xx, T); ctx.lineTo(xx, B); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(+tv.toFixed(1) + '', xx, B + 16);
    }
    ctx.textAlign = 'center'; ctx.fillText(opt.xlabel || 'time (s)', (L + R) / 2, B + 32);
    ctx.save(); ctx.beginPath(); ctx.rect(L, T - 2, R - L, B - T + 4); ctx.clip();
    series.forEach(function (s) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2.5; ctx.setLineDash(s.dash || []);
      ctx.beginPath();
      s.t.forEach(function (t, k) { var y = Math.max(ymin - 1, Math.min(ymax + 1, s.y[k])); k ? ctx.lineTo(X(t), Y(y)) : ctx.moveTo(X(t), Y(y)); });
      ctx.stroke(); ctx.setLineDash([]);
    });
    ctx.restore();
    var lx = L, ly = box.y + 12;
    series.forEach(function (s) {
      if (!s.name) return;
      var wdt = ctx.measureText(s.name).width + 40;
      if (lx + wdt > R) { lx = L; ly += 16; }
      ctx.fillStyle = s.color; ctx.fillRect(lx, ly - 4, 14, 3);
      ctx.fillStyle = css('--ink'); ctx.textAlign = 'left'; ctx.fillText(s.name, lx + 20, ly);
      lx += wdt;
    });
  }

  var redraws = [];
  window.addEventListener('resize', function () { clearTimeout(window._simR); window._simR = setTimeout(function () { redraws.forEach(function (f) { f(); }); }, 150); });
  function onTheme(f) { redraws.push(f); }
  new MutationObserver(function () { redraws.forEach(function (f) { f(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { redraws.forEach(function (f) { f(); }); });

  var SIMS = {};

  /* 1. Second-order system step response */
  SIMS['second-order'] = function (root) {
    root.appendChild(el('h3', {}, 'Second-order system: step response'));
    root.appendChild(el('p', { 'class': 'desc' }, 'G(s) = &omega;<sub>n</sub>&sup2; / (s&sup2; + 2&zeta;&omega;<sub>n</sub>s + &omega;<sub>n</sub>&sup2;). Move the sliders to see how damping and natural frequency change overshoot and settling time.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var z = slider(box, 'Damping ratio ζ', 0.05, 2, 0.05, 0.3, '', draw);
    var w = slider(box, 'Natural frequency ωn', 0.5, 5, 0.1, 2, ' rad/s', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var zeta = +z.value, wn = +w.value, dt = 0.005, tmax = 10, x = 0, v = 0, t = [], y = [], u = [];
      for (var k = 0; k * dt <= tmax; k++) {
        t.push(k * dt); y.push(x); u.push(1);
        var a = wn * wn * (1 - x) - 2 * zeta * wn * v; v += a * dt; x += v * dt;
      }
      var peak = Math.max.apply(null, y), os = Math.max(0, (peak - 1) * 100), ts = 0;
      for (var i = y.length - 1; i >= 0; i--) if (Math.abs(y[i] - 1) > 0.02) { ts = t[i]; break; }
      var f = fit(c); plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: t, y: u, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Input (unit step)' }, { t: t, y: y, color: css('--accent'), name: 'Output y(t)' }], { tmax: tmax, ymin: 0, ymax: 2, ny: 4 });
      info.textContent = 'Overshoot: ' + os.toFixed(1) + ' %   ·   2% settling time: ' + (ts >= tmax - 0.01 ? '> 10' : ts.toFixed(2)) + ' s   ·   ' + (zeta < 1 ? 'Underdamped' : zeta === 1 ? 'Critically damped' : 'Overdamped');
    }
    draw(); onTheme(draw);
  };

  /* 2. PID control of a first-order process with dead time */
  SIMS['pid'] = function (root) {
    root.appendChild(el('h3', {}, 'PID controller tuning'));
    root.appendChild(el('p', { 'class': 'desc' }, 'Process: G(s) = K e<sup>&minus;Ls</sup> / (&tau;s + 1) with K = 1, &tau; = 5 s. Tune K<sub>p</sub>, K<sub>i</sub> and K<sub>d</sub> to follow a set-point step of 1.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var kp = slider(box, 'Kp', 0, 10, 0.1, 2, '', draw);
    var ki = slider(box, 'Ki', 0, 3, 0.05, 0.4, '', draw);
    var kd = slider(box, 'Kd', 0, 5, 0.1, 0.5, '', draw);
    var L = slider(box, 'Dead time L', 0, 3, 0.1, 1, ' s', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var dt = 0.01, tmax = 40, tau = 5, K = 1, n = Math.round(+L.value / dt), buf = [], y = 0, I = 0, ep = 1, t = [], Y = [], U = [], R = [], iae = 0;
      for (var k = 0; k * dt <= tmax; k++) {
        var e = 1 - y; I += e * dt; var D = k ? (e - ep) / dt : 0; ep = e;
        var u = +kp.value * e + +ki.value * I + +kd.value * D; u = Math.max(-10, Math.min(10, u));
        buf.push(u); var ud = buf.length > n ? buf[buf.length - 1 - n] : 0;
        y += dt * (K * ud - y) / tau; iae += Math.abs(e) * dt;
        t.push(k * dt); Y.push(y); U.push(u); R.push(1);
      }
      var f = fit(c); plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: t, y: R, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Set-point' }, { t: t, y: U, color: css('--gold'), width: 1.5, name: 'Controller output u' }, { t: t, y: Y, color: css('--accent'), name: 'Process output y' }], { tmax: tmax, ymin: -0.5, ymax: 2.5, ny: 6 });
      var peak = Math.max.apply(null, Y);
      info.textContent = 'Overshoot: ' + Math.max(0, (peak - 1) * 100).toFixed(1) + ' %   ·   Integral absolute error (IAE): ' + iae.toFixed(2) + (peak > 2.4 ? '   ·   Unstable or very oscillatory: reduce the gains' : '');
    }
    draw(); onTheme(draw);
  };

  /* 3. Mass-spring-damper animation */
  SIMS['spring'] = function (root) {
    root.appendChild(el('h3', {}, 'Mass–spring–damper animation'));
    root.appendChild(el('p', { 'class': 'desc' }, 'm&#7821; + c&#7819; + kx = 0. The mass is pulled 1 m and released. Press Play and change the values to see free vibration and damping.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var m = slider(box, 'Mass m', 0.5, 5, 0.1, 1, ' kg', reset);
    var k = slider(box, 'Spring stiffness k', 1, 40, 1, 10, ' N/m', reset);
    var cc = slider(box, 'Damping c', 0, 10, 0.1, 0.6, ' N·s/m', reset);
    var btns = el('div', { 'class': 'btns' }); root.insertBefore(btns, root.querySelector('canvas'));
    var play = el('button', { type: 'button' }, '▶ Play'), rs = el('button', { type: 'button' }, '↺ Reset');
    btns.appendChild(play); btns.appendChild(rs);
    var c = canvas(root, 'spring');
    var x, v, t, hist, running = false, last = 0;
    function reset() { x = 1; v = 0; t = 0; hist = { t: [0], y: [1] }; render(); }
    function step(dt) { var h = 0.002; for (var s = 0; s < dt / h; s++) { var a = (-+cc.value * v - +k.value * x) / +m.value; v += a * h; x += v * h; t += h; } hist.t.push(t); hist.y.push(x); }
    function render() {
      var f = fit(c), ctx = f.ctx, W = f.w;
      var wallX = 24, mid = 70, scale = Math.min(150, W * 0.22), home = W / 2 - 30, bx = home + x * scale, bw = Math.min(70, W * 0.14);
      ctx.fillStyle = css('--line'); ctx.fillRect(wallX - 12, 15, 12, 110);
      ctx.strokeStyle = css('--muted'); ctx.lineWidth = 2; ctx.beginPath();
      var coils = 12, sx = wallX, ex = bx, seg = (ex - sx) / (coils + 2);
      ctx.moveTo(sx, mid); ctx.lineTo(sx + seg, mid);
      for (var i = 0; i < coils; i++) ctx.lineTo(sx + seg * (i + 1.5), mid + (i % 2 ? 16 : -16));
      ctx.lineTo(ex - seg, mid); ctx.lineTo(ex, mid); ctx.stroke();
      ctx.fillStyle = css('--accent'); ctx.fillRect(bx, mid - 30, bw, 60);
      ctx.fillStyle = '#fff'; ctx.font = '600 15px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('m', bx + bw / 2, mid + 5);
      ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(home, 12); ctx.lineTo(home, 128); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = css('--muted'); ctx.font = '12px Inter, sans-serif'; ctx.fillText('x = 0', home, 142);
      plot(ctx, { x: 0, y: 150, w: W, h: f.h - 150 }, [{ t: hist.t, y: hist.y, color: css('--accent'), name: 'Displacement x(t) in m' }], { tmax: 15, ymin: -1.5, ymax: 1.5, ny: 6 });
    }
    function loop(ts) { if (!running) return; var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; step(dt); render(); if (t > 15) { running = false; play.textContent = '▶ Play'; return; } requestAnimationFrame(loop); }
    play.onclick = function () { if (t > 15) reset(); running = !running; play.textContent = running ? '❚❚ Pause' : '▶ Play'; if (running) { last = performance.now(); requestAnimationFrame(loop); } };
    rs.onclick = function () { running = false; play.textContent = '▶ Play'; reset(); };
    reset(); onTheme(render);
  };

  /* 4. Damped pendulum with live phase portrait (drag the bob, or click the phase plane) */
  SIMS['pendulum'] = function (root) {
    root.appendChild(el('h3', {}, 'Damped pendulum and phase portrait'));
    root.appendChild(el('p', { 'class': 'desc' }, '&theta;&#776; = &minus;(g/L) sin&theta; &minus; c&theta;&#775;. <b>Drag the bob</b> and let go (a flick gives it speed), or <b>click anywhere on the phase portrait</b> to start from that angle and angular velocity. The grey arrows show the direction of motion everywhere in the phase plane.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var g = slider(box, 'Gravity g', 1, 20, 0.1, 9.8, ' m/s²', field);
    var L = slider(box, 'Length L', 0.5, 20, 0.1, 10, ' m', field);
    var c = slider(box, 'Damping c', 0, 1, 0.01, 0.05, ' 1/s', field);
    var opts = el('label', { style: 'display:flex;align-items:center;gap:8px' });
    var col = el('input', { type: 'checkbox', checked: 'checked' }); opts.appendChild(col); opts.appendChild(document.createTextNode('Colour the trail by speed'));
    box.appendChild(opts);
    var btns = el('div', { 'class': 'btns' }); root.appendChild(btns);
    var play = el('button', { type: 'button' }, '❚❚ Pause'), clr = el('button', { type: 'button' }, 'Clear trail');
    btns.appendChild(play); btns.appendChild(clr);
    var cv = canvas(root, 'pendulum'); cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var th = 2.2, w = 0, trail = [], running = true, drag = false, last = 0, lay = null, bg = null, moved = [];
    function acc(a, v) { return -(+g.value / +L.value) * Math.sin(a) - +c.value * v; }
    function rk4(h) {
      var k1a = w, k1v = acc(th, w), k2a = w + h / 2 * k1v, k2v = acc(th + h / 2 * k1a, w + h / 2 * k1v),
          k3a = w + h / 2 * k2v, k3v = acc(th + h / 2 * k2a, w + h / 2 * k2v), k4a = w + h * k3v, k4v = acc(th + h * k3a, w + h * k3v);
      th += h / 6 * (k1a + 2 * k2a + 2 * k3a + k4a); w += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
    }
    function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
    function wmax() { return 1.25 * 2 * Math.sqrt(+g.value / +L.value); }   // a bit above the separatrix peak
    function layout(W, H) {
      var wide = W >= 640, pw = wide ? W * 0.42 : W, ph = wide ? H : H * 0.4;
      return { wide: wide, pend: { x: 0, y: 0, w: pw, h: ph }, phase: wide ? { x: pw + 16, y: 10, w: W - pw - 26, h: H - 46 } : { x: 46, y: ph + 10, w: W - 58, h: H - ph - 46 } };
    }
    function P(a, v) { var p = lay.phase, m = wmax(); return [p.x + (a + Math.PI) / (2 * Math.PI) * p.w, p.y + (1 - (v + m) / (2 * m)) * p.h]; }
    function field() { bg = null; trail = []; }
    function drawField(ctx) {
      var p = lay.phase, m = wmax();
      ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.35;
      var nx = 21, ny = 13;
      for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
        var a = -Math.PI + (i + 0.5) * 2 * Math.PI / nx, v = -m + (j + 0.5) * 2 * m / ny;
        var da = v, dv = acc(a, v), s = Math.hypot(da / Math.PI, dv / (m * 2)) || 1;
        var q = P(a, v), len = Math.min(p.w / nx, p.h / ny) * 0.42;
        var ux = (da / Math.PI) / s * len, uy = -(dv / (m * 2)) / s * len * (p.h / p.w) * 2;
        var n = Math.hypot(ux, uy) || 1; ux = ux / n * len; uy = uy / n * len;
        ctx.beginPath(); ctx.moveTo(q[0] - ux, q[1] - uy); ctx.lineTo(q[0] + ux, q[1] + uy); ctx.stroke();
        ctx.beginPath(); ctx.arc(q[0] + ux, q[1] + uy, 1.4, 0, 7); ctx.fill && (ctx.fillStyle = css('--muted'), ctx.fill());
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = css('--muted'); ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      [['−π', -Math.PI], ['−π/2', -Math.PI / 2], ['0', 0], ['π/2', Math.PI / 2], ['π', Math.PI]].forEach(function (t) { var q = P(t[1], -m); ctx.fillText(t[0], q[0], p.y + p.h + 15); });
      ctx.fillText('angle θ (rad)', p.x + p.w / 2, p.y + p.h + 31);
      ctx.save(); ctx.translate(p.x - 30, p.y + p.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('angular velocity ω (rad/s)', 0, 0); ctx.restore();
      ctx.textAlign = 'right'; [m, 0, -m].forEach(function (v) { var q = P(-Math.PI, v); ctx.fillText(v.toFixed(1), p.x - 4, q[1] + 4); });
      ctx.strokeStyle = css('--line'); ctx.beginPath(); var z = P(-Math.PI, 0), z2 = P(Math.PI, 0); ctx.moveTo(z[0], z[1]); ctx.lineTo(z2[0], z2[1]); ctx.stroke();
    }
    function render() {
      var f = fit(cv), ctx = f.ctx; lay = layout(f.w, f.h);
      drawField(ctx);
      // trail in phase plane
      ctx.lineWidth = 2.2;
      var m = wmax();
      for (var i = 1; i < trail.length; i++) {
        var a0 = trail[i - 1], a1 = trail[i];
        if (Math.abs(a1[0] - a0[0]) > Math.PI) continue;          // wrapped across ±π
        var q0 = P(a0[0], a0[1]), q1 = P(a1[0], a1[1]);
        ctx.globalAlpha = 0.15 + 0.85 * i / trail.length;
        ctx.strokeStyle = col.checked ? 'hsl(' + (200 - Math.min(1, Math.abs(a1[1]) / m) * 200) + ',75%,50%)' : css('--accent');
        ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      var cur = P(wrap(th), w); ctx.fillStyle = css('--gold'); ctx.beginPath(); ctx.arc(cur[0], cur[1], 5, 0, 7); ctx.fill();
      // pendulum
      var p = lay.pend, ox = p.x + p.w / 2, oy = p.y + p.h * 0.48, r = Math.min(p.w, p.h) * 0.38;
      var bx = ox + r * Math.sin(th), by = oy + r * Math.cos(th);
      ctx.strokeStyle = css('--line'); ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(ox, oy, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = css('--ink'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = css('--ink'); ctx.beginPath(); ctx.arc(ox, oy, 4, 0, 7); ctx.fill();
      ctx.fillStyle = drag ? css('--gold') : css('--accent'); ctx.beginPath(); ctx.arc(bx, by, Math.max(12, r * 0.09), 0, 7); ctx.fill();
      var E = 0.5 * w * w * +L.value + +g.value * (1 - Math.cos(th));
      info.textContent = 'θ = ' + wrap(th).toFixed(2) + ' rad   ·   ω = ' + w.toFixed(2) + ' rad/s   ·   ' + (E > 2 * +g.value ? 'Rotating over the top' : 'Swinging back and forth') + '   ·   Small-angle period ≈ ' + (2 * Math.PI * Math.sqrt(+L.value / +g.value)).toFixed(2) + ' s';
    }
    function tick(ts) {
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
      if (running && !drag) { for (var s = 0; s < 8; s++) rk4(dt / 8); trail.push([wrap(th), w]); if (trail.length > 900) trail.shift(); }
      render(); requestAnimationFrame(tick);
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    cv.addEventListener('pointerdown', function (e) {
      var q = pos(e), p = lay.phase;
      if (q[0] >= p.x && q[0] <= p.x + p.w && q[1] >= p.y && q[1] <= p.y + p.h) {
        var m = wmax(); th = -Math.PI + (q[0] - p.x) / p.w * 2 * Math.PI; w = m - (q[1] - p.y) / p.h * 2 * m; trail = []; return;
      }
      drag = true; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; moved = []; move(e);
    });
    function move(e) {
      if (!drag) return; var q = pos(e), p = lay.pend, ox = p.x + p.w / 2, oy = p.y + p.h * 0.48;
      th = Math.atan2(q[0] - ox, q[1] - oy); w = 0; moved.push([performance.now(), th]); if (moved.length > 6) moved.shift(); trail = [];
    }
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', function () {
      if (!drag) return; drag = false; cv.style.cursor = 'grab';
      if (moved.length > 1) { var a = moved[0], b = moved[moved.length - 1], dt = (b[0] - a[0]) / 1000; if (dt > 0) w = Math.max(-wmax(), Math.min(wmax(), wrap(b[1] - a[1]) / dt)); }
    });
    play.onclick = function () { running = !running; play.textContent = running ? '❚❚ Pause' : '▶ Play'; };
    clr.onclick = function () { trail = []; };
    onTheme(render);
    requestAnimationFrame(tick);
  };


  /* 5. First-order plus dead-time (FOPDT) step response */
  SIMS['first-order'] = function (root) {
    root.appendChild(el('h3', {}, 'First-order process with dead time'));
    root.appendChild(el('p', { 'class': 'desc' }, 'G(s) = K<sub>p</sub> e<sup>&minus;&theta;s</sup> / (&tau;s + 1). A step of size &Delta;u is applied at t = 2 s. The dot marks 63.2 % of the final change, reached at t = 2 + &theta; + &tau;.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var K = slider(box, 'Process gain Kp', 0.2, 3, 0.1, 1.5, '', draw);
    var tau = slider(box, 'Time constant τ', 0.5, 15, 0.5, 5, ' s', draw);
    var th = slider(box, 'Dead time θ', 0, 8, 0.5, 2, ' s', draw);
    var du = slider(box, 'Input step Δu', 0.5, 2, 0.1, 1, '', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var k = +K.value, ta = +tau.value, the = +th.value, d = +du.value, tmax = 40, t = [], y = [], u = [];
      for (var i = 0; i <= 800; i++) { var tt = tmax * i / 800; t.push(tt); u.push(tt >= 2 ? d : 0); var s = tt - 2 - the; y.push(s > 0 ? k * d * (1 - Math.exp(-s / ta)) : 0); }
      var f = fit(c), top = Math.max(3.2, k * d * 1.15);
      plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: t, y: u, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Input u(t)' }, { t: t, y: y, color: css('--accent'), name: 'Output y(t)' }], { tmax: tmax, ymin: 0, ymax: top, ny: 4 });
      var ctx = f.ctx, L = 46, R = f.w - 12, T = 28, B = f.h - 38, t63 = 2 + the + ta, y63 = 0.632 * k * d;
      if (t63 < tmax) { var X = L + t63 / tmax * (R - L), Y = T + (1 - y63 / top) * (B - T); ctx.fillStyle = css('--gold'); ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = css('--gold'); ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, B); ctx.stroke(); ctx.setLineDash([]); }
      info.textContent = 'Final change Δy = Kp·Δu = ' + (k * d).toFixed(2) + '   ·   63.2 % reached at t = ' + t63.toFixed(1) + ' s   ·   ~98 % settled at t ≈ ' + (2 + the + 4 * ta).toFixed(1) + ' s';
    }
    draw(); onTheme(draw);
  };

  /* 6. Gravity-drained tank: animated level, manual or PI level control */
  SIMS['tank'] = function (root) {
    root.appendChild(el('h3', {}, 'Tank level: open loop and level control'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A &middot; dh/dt = q<sub>in</sub> &minus; c<sub>v</sub>&radic;h. In <b>Manual</b> you set the inlet valve yourself. In <b>Auto</b> a PI controller moves the inlet valve to hold the level at the set-point. Try opening the outlet valve (a disturbance) in both modes.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var vin = slider(box, 'Inlet valve (manual)', 0, 100, 1, 50, ' %', function () {});
    var cv = slider(box, 'Outlet valve', 10, 100, 1, 50, ' %', function () {});
    var sp = slider(box, 'Level set-point', 0.5, 4.5, 0.1, 2.5, ' m', function () {});
    var kc = slider(box, 'Controller gain Kc', 1, 60, 1, 20, ' %/m', function () {});
    var ti = slider(box, 'Integral time τI', 2, 60, 1, 15, ' s', function () {});
    var btns = el('div', { 'class': 'btns' }); root.appendChild(btns);
    var mode = el('button', { type: 'button' }, 'Mode: Manual'), play = el('button', { type: 'button' }, '❚❚ Pause'), rs = el('button', { type: 'button' }, '↺ Reset');
    btns.appendChild(mode); btns.appendChild(play); btns.appendChild(rs);
    var c = canvas(root, 'tank'); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var A = 1.0, H = 5, h, I, auto = false, running = true, t, hist, last = 0, vpos = 50, flowPhase = 0;
    function reset() { h = 1.5; I = 0; t = 0; vpos = +vin.value; hist = { t: [], h: [], s: [], v: [] }; }
    function step(dt) {
      var hh = 0.01;
      for (var s = 0; s < dt / hh; s++) {
        if (auto) { var e = +sp.value - h; I += e * hh; vpos = Math.max(0, Math.min(100, 50 + +kc.value * (e + I / +ti.value))); if ((vpos === 0 || vpos === 100)) I -= e * hh; }
        else vpos = +vin.value;
        var qin = 0.004 * vpos, qout = 0.0024 * +cv.value * Math.sqrt(Math.max(h, 0));
        h = Math.max(0, Math.min(H, h + hh * (qin - qout) / A)); t += hh;
      }
      hist.t.push(t); hist.h.push(h); hist.s.push(auto ? +sp.value : NaN); hist.v.push(vpos / 25);
      if (t > 120) { var k0 = hist.t.findIndex(function (x) { return x >= t - 120; }); ['t', 'h', 's', 'v'].forEach(function (k) { hist[k] = hist[k].slice(k0); }); }
    }
    function render() {
      var f = fit(c), ctx = f.ctx, W = f.w, Hc = f.h, narrow = W < 560;
      var tw = narrow ? W * 0.36 : 150, th = narrow ? 170 : Hc - 84, tx = narrow ? (W - tw) / 2 : 70, ty = 44;
      var accent = css('--accent'), ink = css('--ink'), muted = css('--muted'), sig = css('--signal') || css('--gold');
      // inlet pipe + valve
      ctx.strokeStyle = muted; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx - 50, ty - 10); ctx.lineTo(tx + tw * 0.3, ty - 10); ctx.lineTo(tx + tw * 0.3, ty + 4); ctx.stroke();
      ctx.fillStyle = css('--gold'); ctx.beginPath(); ctx.moveTo(tx - 30, ty - 20); ctx.lineTo(tx - 30, ty); ctx.lineTo(tx - 10, ty - 20); ctx.lineTo(tx - 10, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = muted; ctx.font = '11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('inlet ' + vpos.toFixed(0) + '%', tx - 20, ty - 26);
      // falling stream
      if (vpos > 1) { ctx.strokeStyle = accent; ctx.globalAlpha = .7; ctx.lineWidth = 1 + vpos / 25; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -flowPhase; ctx.beginPath(); ctx.moveTo(tx + tw * 0.3, ty + 4); ctx.lineTo(tx + tw * 0.3, ty + th - (h / H) * th); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      // tank
      var lv = (h / H) * th;
      ctx.fillStyle = accent; ctx.globalAlpha = .35; ctx.fillRect(tx, ty + th - lv, tw, lv); ctx.globalAlpha = 1;
      ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath();
      for (var x = 0; x <= tw; x += 4) { var yy = ty + th - lv + Math.sin((x + flowPhase * 2) / 12) * 2; x ? ctx.lineTo(tx + x, yy) : ctx.moveTo(tx, yy); } ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.lineTo(tx + tw, ty); ctx.stroke();
      if (auto) { var sy = ty + th - (+sp.value / H) * th; ctx.strokeStyle = ink; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx - 6, sy); ctx.lineTo(tx + tw + 6, sy); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText('SP', tx + tw + 8, sy + 4); }
      // outlet
      ctx.strokeStyle = muted; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx + tw, ty + th - 8); ctx.lineTo(tx + tw + 50, ty + th - 8); ctx.stroke();
      ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.fillText('outlet ' + cv.value + '%', tx + tw + 30, ty + th + 14);
      ctx.fillStyle = ink; ctx.font = '600 14px Inter, sans-serif'; ctx.fillText('h = ' + h.toFixed(2) + ' m', tx + tw / 2, ty + th + 34);
      if (auto) { ctx.fillStyle = css('--gold'); ctx.font = '600 12px Inter, sans-serif'; ctx.fillText('LC', tx - 30, ty + 60); ctx.strokeStyle = css('--gold'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(tx - 30, ty + 56, 14, 0, 7); ctx.stroke(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(tx - 30, ty + 42); ctx.lineTo(tx - 20, ty - 2); ctx.moveTo(tx - 16, ty + 56); ctx.lineTo(tx, ty + 56); ctx.stroke(); ctx.setLineDash([]); }
      var bx = narrow ? 0 : tx + tw + 90, by = narrow ? th + ty + 48 : 0;
      var t0 = hist.t.length ? hist.t[0] : 0, tt = hist.t.map(function (x) { return x - t0; });
      plot(ctx, { x: bx, y: by, w: W - bx, h: Hc - by }, [{ t: tt, y: hist.s, color: ink, dash: [6, 5], width: 1.5, name: 'Set-point' }, { t: tt, y: hist.v, color: css('--gold'), width: 1.5, name: 'Inlet valve ÷ 25' }, { t: tt, y: hist.h, color: accent, name: 'Level h (m)' }], { tmax: 120, ymin: 0, ymax: 5, ny: 5, xlabel: 'time (s), last 2 minutes' });
      info.textContent = auto ? 'Auto: the controller holds the level. Error = ' + (+sp.value - h).toFixed(2) + ' m' : 'Manual: the level settles where inflow equals outflow, h = (qin / cv)². Steady level for these valves ≈ ' + Math.min(H, Math.pow(0.004 * +vin.value / (0.0024 * +cv.value), 2)).toFixed(2) + ' m';
    }
    function loop(ts) { var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; if (running && root.isConnected) { step(dt * 4); flowPhase += dt * 40; render(); } requestAnimationFrame(loop); }
    mode.onclick = function () { auto = !auto; I = 0; if (!auto) { vin.value = Math.round(vpos); vin.dispatchEvent(new Event('input')); } mode.textContent = 'Mode: ' + (auto ? 'Auto (PI)' : 'Manual'); mode.classList.toggle('on', auto); };
    play.onclick = function () { running = !running; play.textContent = running ? '❚❚ Pause' : '▶ Play'; };
    rs.onclick = function () { reset(); render(); };
    reset(); render(); onTheme(render); requestAnimationFrame(loop);
  };

  /* 7. Frequency response of a first-order process: sine in, sine out */
  SIMS['frequency'] = function (root) {
    root.appendChild(el('h3', {}, 'Frequency response: sine in, sine out'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A sine wave of frequency &omega; enters G(s) = K / (&tau;s + 1). After the start-up transient the output is a sine of the same frequency, smaller by the amplitude ratio AR = K/&radic;(1+&omega;&sup2;&tau;&sup2;) and delayed by the phase lag &phi; = &minus;tan<sup>&minus;1</sup>(&omega;&tau;).'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var w = slider(box, 'Input frequency ω', 0.05, 3, 0.05, 0.4, ' rad/s', draw);
    var tau = slider(box, 'Time constant τ', 0.5, 10, 0.5, 3, ' s', draw);
    var K = slider(box, 'Gain K', 0.5, 2, 0.1, 1, '', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var om = +w.value, ta = +tau.value, k = +K.value, tmax = 40, dt = 0.01, y = 0, T = [], U = [], Y = [];
      for (var i = 0; i * dt <= tmax; i++) { var tt = i * dt, u = Math.sin(om * tt); T.push(tt); U.push(u); Y.push(y); y += dt * (k * u - y) / ta; }
      var f = fit(c); plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: T, y: U, color: css('--muted'), width: 1.5, dash: [6, 5], name: 'Input sin(ωt)' }, { t: T, y: Y, color: css('--accent'), name: 'Output y(t)' }], { tmax: tmax, ymin: -2, ymax: 2, ny: 4 });
      var ar = k / Math.sqrt(1 + om * om * ta * ta), ph = -Math.atan(om * ta) * 180 / Math.PI;
      info.textContent = 'Amplitude ratio AR = ' + ar.toFixed(3) + '   ·   Phase lag φ = ' + ph.toFixed(1) + '°   ·   Corner frequency 1/τ = ' + (1 / ta).toFixed(2) + ' rad/s';
    }
    draw(); onTheme(draw);
  };


  function select(box, label, options, onChange) {
    var l = el('label'); l.appendChild(document.createTextNode(label + ': '));
    var s = el('select', { 'aria-label': label, style: 'display:block;width:100%;margin-top:4px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit' });
    options.forEach(function (o) { var op = el('option', { value: o[0] }, o[1]); s.appendChild(op); });
    s.onchange = onChange; l.appendChild(s); box.appendChild(l); return s;
  }
  function niceMax(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
  function range(arrs, pad) { var lo = Infinity, hi = -Infinity; arrs.forEach(function (a) { a.forEach(function (v) { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); }); if (hi - lo < 1e-9) { hi += 1; lo -= 1; } var p = (hi - lo) * (pad || 0.1); return [lo - p, hi + p]; }
  function r2(v) { return Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2); }

  /* 8. Series RLC circuit: step response of the capacitor, resistor or inductor voltage */
  SIMS['rlc'] = function (root) {
    root.appendChild(el('h3', {}, 'Series RLC circuit: step response'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A 1 V step is applied to a series RLC circuit. V<sub>C</sub>/V = (1/LC) / (s&sup2; + (R/L)s + 1/LC). Change R, L and C and see how &omega;<sub>n</sub> = 1/&radic;(LC) and &zeta; = (R/2)&radic;(C/L) shape the response. Pick which voltage to watch.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var R = slider(box, 'Resistance R', 0.2, 40, 0.2, 4, ' Ω', draw);
    var L = slider(box, 'Inductance L', 0.1, 5, 0.1, 1, ' H', draw);
    var C = slider(box, 'Capacitance C', 0.01, 1, 0.01, 0.25, ' F', draw);
    var out = select(box, 'Output voltage', [['c', 'Capacitor, V_C'], ['r', 'Resistor, V_R'], ['l', 'Inductor, V_L']], draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var r = +R.value, l = +L.value, cc = +C.value, wn = 1 / Math.sqrt(l * cc), z = r / 2 * Math.sqrt(cc / l);
      var tmax = Math.min(60, Math.max(1, 10 / Math.max(z * wn, 0.15 * wn))), n = 4000, dt = tmax / n, q = 0, i = 0, T = [], Y = [], U = [], I = [];
      for (var k = 0; k <= n; k++) {
        var vc = q / cc, vr = r * i, vl = 1 - vr - vc;
        T.push(k * dt); U.push(1); I.push(i); Y.push(out.value === 'c' ? vc : out.value === 'r' ? vr : vl);
        var h = dt / 4; for (var j = 0; j < 4; j++) { var di = (1 - r * i - q / cc) / l; i += di * h; q += i * h; }
      }
      var rg = range([Y, U, I], 0.08), f = fit(c);
      plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: T, y: U, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Input v(t) = 1 V' }, { t: T, y: I, color: css('--gold'), width: 1.5, name: 'Current i(t) (A)' }, { t: T, y: Y, color: css('--accent'), name: out.value === 'c' ? 'V_C(t)' : out.value === 'r' ? 'V_R(t)' : 'V_L(t)' }], { tmax: tmax, ymin: rg[0], ymax: rg[1], ny: 5 });
      var num = out.value === 'c' ? r2(1 / (l * cc)) : out.value === 'r' ? r2(r / l) + 's' : 's²', den = '(s² + ' + r2(r / l) + 's + ' + r2(1 / (l * cc)) + ')';
      info.textContent = 'ωn = ' + r2(wn) + ' rad/s   ·   ζ = ' + z.toFixed(3) + ' (' + (z < 1 ? 'underdamped' : z === 1 ? 'critically damped' : 'overdamped') + ')   ·   ' + (out.value === 'c' ? 'V_C' : out.value === 'r' ? 'V_R' : 'V_L') + '/V = ' + num + ' / ' + den;
    }
    draw(); onTheme(draw);
  };

  /* 9. Two-loop RC ladder: loading effect */
  SIMS['rc-ladder'] = function (root) {
    root.appendChild(el('h3', {}, 'Two-loop RC network: the loading effect'));
    root.appendChild(el('p', { 'class': 'desc' }, 'E<sub>o</sub>/E<sub>i</sub> = 1 / [(R<sub>1</sub>C<sub>1</sub>s + 1)(R<sub>2</sub>C<sub>2</sub>s + 1) + R<sub>1</sub>C<sub>2</sub>s]. The dashed curve is what you would get if the second RC stage did not draw current from the first: just the product of two first-order lags. The extra R<sub>1</sub>C<sub>2</sub>s term is the <b>loading effect</b>. Make R<sub>2</sub> large or C<sub>2</sub> small and the two curves meet.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var R1 = slider(box, 'R1', 0.1, 10, 0.1, 1, ' kΩ', draw), C1 = slider(box, 'C1', 0.1, 10, 0.1, 1, ' mF', draw);
    var R2 = slider(box, 'R2', 0.1, 10, 0.1, 1, ' kΩ', draw), C2 = slider(box, 'C2', 0.1, 10, 0.1, 1, ' mF', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var t1 = +R1.value * +C1.value, t2 = +R2.value * +C2.value, t12 = +R1.value * +C2.value;
      var a2 = t1 * t2, a1 = t1 + t2 + t12, tmax = Math.min(400, Math.max(5, 6 * a1)), n = 3000, dt = tmax / n;
      var x = 0, v = 0, u1 = 0, u2 = 0, T = [], Y = [], Yn = [], U = [];
      for (var k = 0; k <= n; k++) {
        T.push(k * dt); Y.push(x); Yn.push(u2); U.push(1);
        var hh = dt / 4; for (var j = 0; j < 4; j++) { var acc = (1 - a1 * v - x) / a2; v += acc * hh; x += v * hh; u1 += hh * (1 - u1) / t1; u2 += hh * (u1 - u2) / t2; }
      }
      var f = fit(c);
      plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, [{ t: T, y: U, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Input Ei = 1 V' }, { t: T, y: Yn, color: css('--gold'), dash: [4, 4], width: 2, name: 'Without loading' }, { t: T, y: Y, color: css('--accent'), name: 'Actual Eo(t)' }], { tmax: tmax, ymin: 0, ymax: 1.2, ny: 6 });
      info.textContent = 'Eo/Ei = 1 / (' + r2(a2) + 's² + ' + r2(a1) + 's + 1)   ·   R1C1 = ' + r2(t1) + ' s, R2C2 = ' + r2(t2) + ' s, loading term R1C2 = ' + r2(t12) + ' s';
    }
    draw(); onTheme(draw);
  };

  /* 10. Two-mass translational system (animated) */
  SIMS['two-mass'] = function (root) {
    root.appendChild(el('h3', {}, 'Two-mass mechanical system'));
    root.appendChild(el('p', { 'class': 'desc' }, 'M<sub>1</sub> is tied to the wall by K<sub>1</sub> and B<sub>1</sub>, and to M<sub>2</sub> by the coupling spring K and damper B. M<sub>2</sub> has friction B<sub>2</sub> to ground. A step force F pushes M<sub>2</sub> to the right. Press Play, then change the values and watch both masses.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var M1 = slider(box, 'M1', 0.2, 5, 0.1, 1, ' kg', reset), M2 = slider(box, 'M2', 0.2, 5, 0.1, 1, ' kg', reset);
    var K1 = slider(box, 'K1', 0, 40, 1, 10, ' N/m', reset), K = slider(box, 'Coupling K', 1, 40, 1, 10, ' N/m', reset);
    var B1 = slider(box, 'B1', 0, 10, 0.1, 0.5, ' N·s/m', reset), B = slider(box, 'Coupling B', 0, 10, 0.1, 0.5, ' N·s/m', reset);
    var B2 = slider(box, 'B2', 0, 10, 0.1, 0.5, ' N·s/m', reset), F = slider(box, 'Force F', 1, 20, 1, 10, ' N', reset);
    var btns = el('div', { 'class': 'btns' }); root.insertBefore(btns, root.querySelector('canvas'));
    var play = el('button', { type: 'button' }, '▶ Play'), rs = el('button', { type: 'button' }, '↺ Reset');
    btns.appendChild(play); btns.appendChild(rs);
    var c = canvas(root, 'spring'); var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var x1, v1, x2, v2, t, H, running = false, last = 0, TM = 20;
    function reset() { x1 = v1 = x2 = v2 = t = 0; H = { t: [0], a: [0], b: [0] }; render(); }
    function step(dt) {
      var h = 0.001;
      for (var s = 0; s < dt / h; s++) {
        var a1 = (-(+B1.value) * v1 - (+B.value) * (v1 - v2) - (+K1.value) * x1 - (+K.value) * (x1 - x2)) / +M1.value;
        var a2 = (+F.value - (+B2.value) * v2 - (+B.value) * (v2 - v1) - (+K.value) * (x2 - x1)) / +M2.value;
        v1 += a1 * h; v2 += a2 * h; x1 += v1 * h; x2 += v2 * h; t += h;
      }
      H.t.push(t); H.a.push(x1); H.b.push(x2);
    }
    function spring(ctx, xa, xb, y, n) { var seg = (xb - xa) / (n + 2); ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xa + seg, y); for (var i = 0; i < n; i++) ctx.lineTo(xa + seg * (i + 1.5), y + (i % 2 ? 9 : -9)); ctx.lineTo(xb - seg, y); ctx.lineTo(xb, y); ctx.stroke(); }
    function damper(ctx, xa, xb, y) { var m = (xa + xb) / 2; ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(m - 6, y); ctx.moveTo(m - 14, y - 9); ctx.lineTo(m + 4, y - 9); ctx.moveTo(m - 14, y + 9); ctx.lineTo(m + 4, y + 9); ctx.moveTo(m - 14, y - 9); ctx.lineTo(m - 14, y + 9); ctx.moveTo(m - 6, y - 6); ctx.lineTo(m - 6, y + 6); ctx.moveTo(m - 6, y); ctx.lineTo(xb, y); ctx.stroke(); }
    function render() {
      var f = fit(c), ctx = f.ctx, W = f.w, top = 20, bh = 64, gy = top + bh + 8;
      var scale = Math.min(60, W * 0.06), bw = Math.min(64, W * 0.12), gap = Math.min(Math.max(90, W * 0.2), (W - 16 - 2 * bw - 60 - 2.2 * scale) / 1.8);
      var wall = 16, h1 = wall + gap, h2 = h1 + bw + gap * 0.8, p1 = h1 + x1 * scale, p2 = h2 + x2 * scale;
      var ink = css('--ink'), mu = css('--muted');
      ctx.fillStyle = css('--line'); ctx.fillRect(4, top - 6, 12, bh + 18); ctx.fillRect(4, gy, W - 8, 3);
      ctx.strokeStyle = mu; ctx.lineWidth = 1.6;
      spring(ctx, wall, p1, top + 18, 8); damper(ctx, wall, p1, top + 46);
      spring(ctx, p1 + bw, p2, top + 18, 8); damper(ctx, p1 + bw, p2, top + 46);
      ctx.fillStyle = css('--accent'); ctx.fillRect(p1, top, bw, bh); ctx.fillStyle = css('--gold'); ctx.fillRect(p2, top, bw, bh);
      ctx.fillStyle = '#fff'; ctx.font = '600 14px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('M1', p1 + bw / 2, top + bh / 2 + 5); ctx.fillText('M2', p2 + bw / 2, top + bh / 2 + 5);
      ctx.fillStyle = mu; ctx.font = '11px Inter, sans-serif'; ctx.fillText('K1, B1', (wall + p1) / 2, top - 2); ctx.fillText('K, B', (p1 + bw + p2) / 2, top - 2); ctx.fillText('B2 (friction)', p2 + bw / 2, gy + 16);
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2; var ax = p2 + bw + 6; ctx.beginPath(); ctx.moveTo(ax, top + bh / 2); ctx.lineTo(ax + 36, top + bh / 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax + 42, top + bh / 2); ctx.lineTo(ax + 32, top + bh / 2 - 6); ctx.lineTo(ax + 32, top + bh / 2 + 6); ctx.fill(); ctx.textAlign = 'left'; ctx.fillText('F', ax + 14, top + bh / 2 - 8);
      var rg = range([H.a, H.b, [0]], 0.15);
      plot(ctx, { x: 0, y: gy + 24, w: W, h: f.h - gy - 24 }, [{ t: H.t, y: H.a, color: css('--accent'), name: 'x1(t), M1 (m)' }, { t: H.t, y: H.b, color: css('--gold'), name: 'x(t), M2 (m)' }], { tmax: TM, ymin: Math.min(0, rg[0]), ymax: Math.max(0.1, rg[1]), ny: 4 });
      var k1 = +K1.value, k = +K.value, fv = +F.value;
      info.textContent = k1 > 0 ? 'Final positions: x1 = F/K1 = ' + (fv / k1).toFixed(2) + ' m, x = F/K1 + F/K = ' + (fv / k1 + fv / k).toFixed(2) + ' m (dampers do not change where the masses settle, only how they get there)' : 'K1 = 0: nothing holds the masses to the wall, so they keep moving under the force.';
    }
    function loop(ts) { if (!running) return; var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; step(dt); render(); if (t > TM) { running = false; play.textContent = '▶ Play'; return; } requestAnimationFrame(loop); }
    play.onclick = function () { if (t > TM) reset(); running = !running; play.textContent = running ? '❚❚ Pause' : '▶ Play'; if (running) { last = performance.now(); requestAnimationFrame(loop); } };
    rs.onclick = function () { running = false; play.textContent = '▶ Play'; reset(); };
    reset(); onTheme(render);
  };

  /* 11. Partial fractions explorer: the three root cases */
  SIMS['laplace'] = function (root) {
    root.appendChild(el('h3', {}, 'Partial fractions explorer'));
    root.appendChild(el('p', { 'class': 'desc' }, 'Pick a case and move the poles. The page expands F(s) into partial fractions, and the plot shows f(t) (solid) and each term of the expansion (dashed). Real poles give exponentials; complex poles give a damped sinusoid.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var mode = select(box, 'Case', [['d', '1: real and distinct roots'], ['r', '2: real and repeated roots'], ['c', '3: complex-conjugate roots']], draw);
    var A = slider(box, 'a (or α)', 0.2, 4, 0.1, 1, '', draw), B = slider(box, 'b (or β)', 0.2, 6, 0.1, 2, '', draw);
    var c = canvas(root); var info = el('div', { 'class': 'readout', style: 'white-space:pre-wrap' }); root.appendChild(info);
    function draw() {
      var a = +A.value, b = +B.value, m = mode.value, tmax = 8, T = [], Fs = [], t1 = [], t2 = [], t3 = [], txt;
      if (m === 'd' && Math.abs(a - b) < 0.05) b = a + 0.1;
      for (var k = 0; k <= 600; k++) {
        var t = tmax * k / 600, f1, f2, f3 = NaN;
        if (m === 'd') { var K1 = 1 / (b - a), K2 = 1 / (a - b); f1 = K1 * Math.exp(-a * t); f2 = K2 * Math.exp(-b * t); }
        else if (m === 'r') { var D = b - a; if (Math.abs(D) < 0.05) D = 0.1; f1 = t * Math.exp(-a * t) / D; f2 = -Math.exp(-a * t) / (D * D); f3 = Math.exp(-b * t) / (D * D); }
        else { f1 = Math.exp(-a * t) * Math.sin(b * t) / b; f2 = NaN; }
        T.push(t); t1.push(f1); t2.push(f2); t3.push(f3); Fs.push(f1 + (isNaN(f2) ? 0 : f2) + (isNaN(f3) ? 0 : f3));
      }
      if (m === 'd') txt = 'F(s) = 1 / ((s + ' + a.toFixed(1) + ')(s + ' + b.toFixed(1) + '))  =  ' + (1 / (b - a)).toFixed(3) + '/(s + ' + a.toFixed(1) + ')  +  ' + (1 / (a - b)).toFixed(3) + '/(s + ' + b.toFixed(1) + ')\nf(t) = ' + (1 / (b - a)).toFixed(3) + ' e^(−' + a.toFixed(1) + 't) + ' + (1 / (a - b)).toFixed(3) + ' e^(−' + b.toFixed(1) + 't)     (residues Ki = lim (s + pi)F(s))';
      else if (m === 'r') { var D2 = Math.abs(b - a) < 0.05 ? 0.1 : b - a; txt = 'F(s) = 1 / ((s + ' + a.toFixed(1) + ')² (s + ' + b.toFixed(1) + '))  =  ' + (1 / D2).toFixed(3) + '/(s + ' + a.toFixed(1) + ')²  +  ' + (-1 / (D2 * D2)).toFixed(3) + '/(s + ' + a.toFixed(1) + ')  +  ' + (1 / (D2 * D2)).toFixed(3) + '/(s + ' + b.toFixed(1) + ')\nThe repeated pole gives a t·e^(−at) term; K2 needs the derivative formula.'; }
      else txt = 'F(s) = 1 / ((s + ' + a.toFixed(1) + ')² + ' + b.toFixed(1) + '²)  →  f(t) = (1/' + b.toFixed(1) + ') e^(−' + a.toFixed(1) + 't) sin(' + b.toFixed(1) + 't)\nα = ' + a.toFixed(1) + ' sets the decay, β = ' + b.toFixed(1) + ' rad/s sets the oscillation (poles at −α ± jβ).';
      var rg = range([Fs, t1, t2.filter(isFinite), t3.filter(isFinite)], 0.1), f = fit(c);
      var series = [{ t: T, y: t1, color: css('--gold'), dash: [5, 4], width: 1.6, name: m === 'c' ? 'Damped sinusoid' : 'Term 1' }];
      if (m !== 'c') series.push({ t: T, y: t2, color: css('--signal') || css('--muted'), dash: [2, 4], width: 1.6, name: 'Term 2' });
      if (m === 'r') series.push({ t: T, y: t3, color: css('--muted'), dash: [8, 4], width: 1.6, name: 'Term 3' });
      series.push({ t: T, y: Fs, color: css('--accent'), name: 'f(t)' });
      plot(f.ctx, { x: 0, y: 0, w: f.w, h: f.h }, series, { tmax: tmax, ymin: rg[0], ymax: rg[1], ny: 4 });
      info.textContent = txt;
    }
    draw(); onTheme(draw);
  };


  /* ===================================================================
     Analysis simulations added for Lessons 9, 11, 12, 14, 15, 17, 18
     and PID application rigs (ball and beam, magnetic levitation,
     inverted pendulum on a cart). Guide section 23.
     =================================================================== */

  // ---- polynomials (highest power first) and complex numbers ----
  function ptrim(p) { var i = 0; while (i < p.length - 1 && Math.abs(p[i]) < 1e-12) i++; return p.slice(i); }
  function pmul(a, b) { var r = [], i, j; for (i = 0; i < a.length + b.length - 1; i++) r.push(0); for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; return r; }
  function padd(a, b) { var n = Math.max(a.length, b.length), r = [], i; for (i = 0; i < n; i++) r.push((a[i - n + a.length] || 0) + (b[i - n + b.length] || 0)); return r; }
  function pscale(a, k) { return a.map(function (x) { return x * k; }); }
  function pmulAll(list) { return list.reduce(function (a, b) { return pmul(a, b); }, [1]); }
  function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function cdiv(a, b) { var d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
  function csub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function cabs(a) { return Math.hypot(a[0], a[1]); }
  function pevalc(p, s) { var r = [0, 0]; for (var i = 0; i < p.length; i++) { r = cmul(r, s); r[0] += p[i]; } return r; }
  // Roots by the Durand–Kerner method. guess (optional) = previous roots, for smooth root-locus branches.
  function roots(p, guess) {
    p = ptrim(p); var n = p.length - 1, out = [], i, j, k;
    if (n < 1) return [];
    var a = p.map(function (c) { return c / p[0]; });
    while (n > 0 && Math.abs(a[n]) < 1e-13) { a.pop(); n--; out.push([0, 0]); }
    if (n === 0) return out;
    var R = 1; for (i = 1; i <= n; i++) R = Math.max(R, Math.pow(Math.abs(a[i]), 1 / i) * 2);
    var z = [];
    for (i = 0; i < n; i++) {
      if (guess && guess.length === n + out.length && guess[i]) z.push([guess[i][0] + 1e-7 * (i + 1), guess[i][1] + 1.3e-7 * (i + 2)]);
      else z.push([R * Math.cos(2 * Math.PI * i / n + 0.4), R * Math.sin(2 * Math.PI * i / n + 0.4)]);
    }
    for (k = 0; k < 600; k++) {
      var dmax = 0;
      for (i = 0; i < n; i++) {
        var den = [1, 0];
        for (j = 0; j < n; j++) if (j !== i) { var df = csub(z[i], z[j]); if (cabs(df) < 1e-14) df = [1e-10, 1e-10]; den = cmul(den, df); }
        var d = cdiv(pevalc(a, z[i]), den);
        if (!isFinite(d[0]) || !isFinite(d[1])) d = [1e-3, 1e-3];
        z[i] = csub(z[i], d); dmax = Math.max(dmax, Math.abs(d[0]) + Math.abs(d[1]));
      }
      if (dmax < 1e-13 * (1 + R)) break;
    }
    z.forEach(function (r) { if (Math.abs(r[1]) < 1e-6 * (1 + Math.abs(r[0]))) r[1] = 0; out.push(r); });
    return out;
  }
  function maxRe(rs) { return rs.reduce(function (m, r) { return Math.max(m, r[0]); }, -Infinity); }
  function fmtC(r) { var re = r2(r[0]), im = Math.abs(r[1]); if (im < 1e-6) return re; return re + (r[1] < 0 ? ' − j' : ' + j') + r2(im); }
  function fmtRoots(rs) { var seen = [], out = []; rs.slice().sort(function (a, b) { return b[0] - a[0] || b[1] - a[1]; }).forEach(function (r) { if (r[1] < -1e-6) return; out.push(Math.abs(r[1]) > 1e-6 ? r2(r[0]) + ' ± j' + r2(Math.abs(r[1])) : r2(r[0])); }); return out.join(',  '); }
  function polyStr(p) {
    p = ptrim(p); var n = p.length - 1, s = '';
    p.forEach(function (c, i) {
      var pw = n - i; if (Math.abs(c) < 1e-12) return;
      var a = Math.abs(c), sg = c < 0 ? ' − ' : (s ? ' + ' : '');
      if (!s && c < 0) sg = '−';
      var cs = (Math.abs(a - 1) < 1e-12 && pw > 0) ? '' : r2(a);
      s += sg + cs + (pw > 1 ? 's' + ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'][pw] : pw === 1 ? 's' : '');
    });
    return s || '0';
  }

  // Simulate a proper transfer function num/den (controllable canonical form, RK4).
  function simTF(num, den, u, tmax, N) {
    den = ptrim(den); var n = den.length - 1, a0 = den[0];
    var a = den.map(function (c) { return c / a0; }), b = ptrim(num).map(function (c) { return c / a0; });
    while (b.length < n + 1) b.unshift(0);
    var cc = [], j; for (j = 0; j < n; j++) cc.push(b[n - j] - a[n - j] * b[0]);
    var x = [], T = [], Y = [], h = tmax / N, dead = false; for (j = 0; j < n; j++) x.push(0);
    function f(x, uu) { var d = [], s = uu, j; for (j = 0; j < n - 1; j++) d.push(x[j + 1]); for (j = 0; j < n; j++) s -= a[n - j] * x[j]; d.push(s); return d; }
    function out(x, uu) { var y = b[0] * uu; for (var j = 0; j < n; j++) y += cc[j] * x[j]; return y; }
    function add(x, k, s) { return x.map(function (v, i) { return v + s * k[i]; }); }
    for (var k = 0; k <= N; k++) {
      var t = k * h, y = dead ? NaN : out(x, u(t));
      if (!dead && (!isFinite(y) || Math.abs(y) > 1e4)) { dead = true; y = NaN; }   // unstable: stop the trace once it is far off the plot
      T.push(t); Y.push(y);
      if (dead || n === 0) continue;
      var k1 = f(x, u(t)), k2 = f(add(x, k1, h / 2), u(t + h / 2)), k3 = f(add(x, k2, h / 2), u(t + h / 2)), k4 = f(add(x, k3, h), u(t + h));
      x = x.map(function (v, i) { return v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); });
    }
    return { t: T, y: Y };
  }
  function stepInfo(T, Y) {
    var yf = Y[Y.length - 1], pk = Math.max.apply(null, Y), ts = 0;
    for (var i = Y.length - 1; i >= 0; i--) if (Math.abs(Y[i] - yf) > 0.02 * Math.abs(yf || 1)) { ts = T[i]; break; }
    return { os: yf > 1e-9 ? Math.max(0, (pk - yf) / yf * 100) : 0, ts: ts, yf: yf };
  }

  // General x–y plot (linear or log x). opt: xmin, xmax, ymin, ymax, logx, xlabel, ylabel, ny, marks [{x, color, label}]
  function plotXY(ctx, box, series, opt) {
    var L = box.x + 50, R = box.x + box.w - 12, T = box.y + (opt.title ? 34 : 26), B = box.y + box.h - 36;
    if (!opt.exact) {   // round the y range out to tidy tick values
      var ys = niceMax((opt.ymax - opt.ymin) / (opt.ny || 4) * 0.999); opt = Object.assign({}, opt, { ymin: Math.floor(opt.ymin / ys + 1e-9) * ys, ymax: Math.ceil(opt.ymax / ys - 1e-9) * ys }); opt.ny = Math.round((opt.ymax - opt.ymin) / ys);
    }
    var lx = opt.logx, x0 = lx ? Math.log10(opt.xmin) : opt.xmin, x1 = lx ? Math.log10(opt.xmax) : opt.xmax;
    function X(v) { var u = lx ? Math.log10(v) : v; return L + (u - x0) / (x1 - x0) * (R - L); }
    function Y(v) { return T + (1 - (v - opt.ymin) / (opt.ymax - opt.ymin)) * (B - T); }
    ctx.font = '12px Inter, system-ui, sans-serif'; ctx.lineWidth = 1; ctx.strokeStyle = css('--plotgrid') || css('--line'); ctx.fillStyle = css('--muted');
    var ny = opt.ny || 4, i;
    for (i = 0; i <= ny; i++) { var yv = opt.ymin + (opt.ymax - opt.ymin) * i / ny, yy = Y(yv); ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(+yv.toFixed(2) + '', L - 6, yy + 4); }
    if (lx) { for (var d = Math.ceil(x0); d <= x1; d++) { var xx = X(Math.pow(10, d)); ctx.beginPath(); ctx.moveTo(xx, T); ctx.lineTo(xx, B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(Math.pow(10, d) >= 1 ? Math.pow(10, d) + '' : Math.pow(10, d).toFixed(-d), xx, B + 15); } }
    else { var xs = niceMax((x1 - x0) / 6); for (var xv = Math.ceil(x0 / xs - 1e-9) * xs; xv <= x1 + 1e-9; xv += xs) { var xp = X(xv); ctx.beginPath(); ctx.moveTo(xp, T); ctx.lineTo(xp, B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(+xv.toFixed(3) + '', xp, B + 15); } }
    ctx.textAlign = 'center'; ctx.fillText(opt.xlabel || '', (L + R) / 2, B + 30);
    if (opt.title) { ctx.fillStyle = css('--ink'); ctx.textAlign = 'left'; ctx.font = '600 13px Inter, system-ui, sans-serif'; ctx.fillText(opt.title, L, box.y + 13); ctx.font = '12px Inter, system-ui, sans-serif'; }
    ctx.save(); ctx.beginPath(); ctx.rect(L, T - 1, R - L, B - T + 2); ctx.clip();
    (opt.marks || []).forEach(function (m) { if (!(m.x > 0) && lx) return; var xm = X(m.x); ctx.strokeStyle = m.color; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(xm, T); ctx.lineTo(xm, B); ctx.stroke(); ctx.setLineDash([]); });
    (opt.hmarks || []).forEach(function (m) { var ym = Y(m.y); ctx.strokeStyle = m.color; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(L, ym); ctx.lineTo(R, ym); ctx.stroke(); ctx.setLineDash([]); });
    series.forEach(function (s) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2.2; ctx.setLineDash(s.dash || []); ctx.beginPath(); var pen = false;
      for (var k = 0; k < s.x.length; k++) { var yv = s.y[k]; if (!isFinite(yv)) { pen = false; continue; } yv = Math.max(opt.ymin - (opt.ymax - opt.ymin), Math.min(opt.ymax + (opt.ymax - opt.ymin), yv)); if (pen) ctx.lineTo(X(s.x[k]), Y(yv)); else ctx.moveTo(X(s.x[k]), Y(yv)); pen = true; }
      ctx.stroke(); ctx.setLineDash([]);
    });
    ctx.restore();
    var lgx = L + (opt.title ? ctx.measureText(opt.title).width + 24 : 0), lgy = box.y + 13;
    series.forEach(function (s) { if (!s.name) return; var wd = ctx.measureText(s.name).width + 34; if (lgx + wd > R) { lgx = L; lgy += 15; } ctx.fillStyle = s.color; ctx.fillRect(lgx, lgy - 4, 13, 3); ctx.fillStyle = css('--ink'); ctx.textAlign = 'left'; ctx.fillText(s.name, lgx + 18, lgy); lgx += wd; });
    if (opt.ylabel) { ctx.save(); ctx.fillStyle = css('--muted'); ctx.translate(box.x + 11, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(opt.ylabel, 0, 0); ctx.restore(); }
    return { X: X, Y: Y, L: L, R: R, T: T, B: B };
  }

  // Complex-plane panel with equal scales on both axes. Returns mapping functions.
  function cplane(ctx, box, xr, yr, opt) {
    opt = opt || {};
    var L = box.x + 34, R = box.x + box.w - 10, T = box.y + (opt.title ? 30 : 12), B = box.y + box.h - 26;
    var sx = (R - L) / (xr[1] - xr[0]), sy = (B - T) / (yr[1] - yr[0]), s = Math.min(sx, sy);
    var cx = (xr[0] + xr[1]) / 2, cy = (yr[0] + yr[1]) / 2, hw = (R - L) / s / 2, hh = (B - T) / s / 2;
    var X0 = cx - hw, X1 = cx + hw, Y0 = cy - hh, Y1 = cy + hh;
    function X(v) { return L + (v - X0) * s; } function Y(v) { return B - (v - Y0) * s; }
    var step = niceMax((X1 - X0) / 8);
    ctx.font = '11px Inter, system-ui, sans-serif'; ctx.lineWidth = 1; ctx.strokeStyle = css('--plotgrid') || css('--line'); ctx.fillStyle = css('--muted');
    for (var g = Math.ceil(X0 / step) * step; g <= X1; g += step) { ctx.beginPath(); ctx.moveTo(X(g), T); ctx.lineTo(X(g), B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(+g.toFixed(3) + '', X(g), B + 13); }
    for (g = Math.ceil(Y0 / step) * step; g <= Y1; g += step) { ctx.beginPath(); ctx.moveTo(L, Y(g)); ctx.lineTo(R, Y(g)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(+g.toFixed(3) + '', L - 4, Y(g) + 4); }
    ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1.3;
    if (X0 < 0 && X1 > 0) { ctx.beginPath(); ctx.moveTo(X(0), T); ctx.lineTo(X(0), B); ctx.stroke(); }
    if (Y0 < 0 && Y1 > 0) { ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(R, Y(0)); ctx.stroke(); }
    ctx.fillStyle = css('--muted'); ctx.textAlign = 'right'; ctx.fillText(opt.xl || 'Re', R - 2, Y(0) - 5 > T + 10 ? Y(0) - 5 : T + 10);
    ctx.textAlign = 'left'; ctx.fillText(opt.yl || 'Im', X(0) + 5 < R - 20 ? X(0) + 5 : L + 4, T + 10);
    if (opt.title) { ctx.fillStyle = css('--ink'); ctx.font = '600 13px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(opt.title, L, box.y + 14); }
    if (opt.shadeRHP && X1 > 0) { ctx.fillStyle = 'rgba(220,60,60,0.07)'; ctx.fillRect(Math.max(L, X(0)), T, R - Math.max(L, X(0)), B - T); }
    return { X: X, Y: Y, L: L, R: R, T: T, B: B, x0: X0, x1: X1, y0: Y0, y1: Y1, clip: function () { ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip(); } };
  }
  function markPole(ctx, x, y, col, sz) { sz = sz || 6; ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x - sz, y - sz); ctx.lineTo(x + sz, y + sz); ctx.moveTo(x - sz, y + sz); ctx.lineTo(x + sz, y - sz); ctx.stroke(); }
  function markZero(ctx, x, y, col) { ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.stroke(); }
  function dot(ctx, x, y, col, r) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r || 5, 0, 2 * Math.PI); ctx.fill(); }
  function logSlider(box, label, lo, hi, val, unit, onInput) {
    var r = slider(box, label, Math.log10(lo), Math.log10(hi), 'any', Math.log10(val), '', function () { show(); onInput(); });
    var out = r.parentNode.querySelector('b');
    function show() { out.textContent = r2(Math.pow(10, +r.value)) + (unit || ''); }
    show();
    return { get: function () { return Math.pow(10, +r.value); }, set: function (v) { r.value = Math.log10(v); show(); }, el: r };
  }
  function setSlider(r, v, unit) { r.value = v; r.parentNode.querySelector('b').textContent = r.value + (unit || ''); }
  function twoCol(w) { return w >= 720; }
  function panels(f, n) {   // n panels, side by side on wide screens, stacked on narrow ones
    var out = [], i;
    if (twoCol(f.w)) for (i = 0; i < n; i++) out.push({ x: i * f.w / n, y: 0, w: f.w / n, h: f.h });
    else for (i = 0; i < n; i++) out.push({ x: 0, y: i * f.h / n, w: f.w, h: f.h / n });
    return out;
  }
  function hFor(n, wide, narrow) { return function (w) { return twoCol(w) ? wide : narrow * n; }; }

  /* 12. Steady-state error: system type and test input (Lesson 9) */
  SIMS['steady-state-error'] = function (root) {
    root.appendChild(el('h3', {}, 'Steady-state error: system type and test input'));
    root.appendChild(el('p', { 'class': 'desc' }, 'Unity feedback around the open-loop G(s) chosen below. Pick a test input and change K. The top plot shows the input r(t) and output y(t); the bottom plot shows the error e(t) = r(t) &minus; y(t). The readout compares the simulated error with the value predicted by the static error constants K<sub>p</sub>, K<sub>v</sub> and K<sub>a</sub>.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PL = {
      '0': { num: [1], den: pmulAll([[1, 1], [1, 2], [1, 5]]), name: 'Type 0', kc: 126 },
      '1': { num: [1], den: pmulAll([[1, 0], [1, 2], [1, 5]]), name: 'Type 1', kc: 70 },
      '2': { num: [1, 0.5], den: pmulAll([[1, 0], [1, 0], [1, 4]]), name: 'Type 2', kc: Infinity }
    };
    var plant = select(box, 'Open-loop G(s)', [['0', 'Type 0: K / ((s + 1)(s + 2)(s + 5))'], ['1', 'Type 1: K / (s(s + 2)(s + 5))'], ['2', 'Type 2: K(s + 0.5) / (s²(s + 4))']], draw);
    plant.value = '1';
    var inp = select(box, 'Test input r(t)', [['step', 'Unit step, r = 1'], ['ramp', 'Unit ramp, r = t'], ['par', 'Unit parabola, r = t²/2']], draw);
    inp.value = 'ramp';
    var K = slider(box, 'Gain K', 1, 150, 1, 20, '', draw);
    var c = canvas(root); c._h = function (w) { return w < 560 ? 480 : 440; };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var P = PL[plant.value], k = +K.value, num = pscale(P.num, k), den = P.den, cl = padd(den, num), tmax = 20;
      var u = inp.value === 'step' ? function () { return 1; } : inp.value === 'ramp' ? function (t) { return t; } : function (t) { return t * t / 2; };
      var s = simTF(num, cl, u, tmax, 2000), R = s.t.map(u), E = R.map(function (r, i) { return r - s.y[i]; });
      var stable = maxRe(roots(cl)) < -1e-9, type = +plant.value;
      var g0 = pevalc(num, [0, 0])[0], kp = type === 0 ? g0 / den[den.length - 1] : Infinity;
      var kv = type === 0 ? 0 : type === 1 ? g0 / den[den.length - 2] : Infinity;
      var ka = type < 2 ? 0 : g0 / den[den.length - 3];
      var pred = inp.value === 'step' ? 1 / (1 + kp) : inp.value === 'ramp' ? 1 / kv : 1 / ka;
      var f = fit(c), half = f.h / 2, rmax = Math.max.apply(null, R);
      var lo = Math.min(0, Math.min.apply(null, s.y.filter(isFinite))), hi = Math.max(rmax * 1.25, 1.2);
      lo = Math.max(lo, -0.3 * hi);
      plotXY(f.ctx, { x: 0, y: 0, w: f.w, h: half }, [{ x: s.t, y: R, color: css('--muted'), dash: [6, 5], width: 1.6, name: 'Input r(t)' }, { x: s.t, y: s.y, color: css('--accent'), name: 'Output y(t)' }], { xmin: 0, xmax: tmax, ymin: lo, ymax: hi, xlabel: 'time (s)' });
      var er = range([E.slice(200)], 0.15), em = Math.max(Math.abs(er[0]), Math.abs(er[1]), 0.2);
      em = Math.min(em, Math.max(2, rmax));
      plotXY(f.ctx, { x: 0, y: half, w: f.w, h: half }, [{ x: s.t, y: E, color: css('--gold'), name: 'Error e(t) = r − y' }], { xmin: 0, xmax: tmax, ymin: Math.min(0, -em * 0.25), ymax: em, xlabel: 'time (s)', hmarks: isFinite(pred) && stable ? [{ y: pred, color: css('--signal') || css('--muted') }] : [] });
      function kf(v) { return v === Infinity ? '∞' : r2(v); }
      var txt = P.name + ' system   ·   Kp = ' + kf(kp) + ',  Kv = ' + kf(kv) + ',  Ka = ' + kf(ka) + '   ·   ';
      if (!stable) txt += 'The closed loop is UNSTABLE at this K (it is stable only for K < ' + P.kc + '). The error formulas do not apply: reduce K.';
      else txt += 'Predicted e(∞) = ' + (isFinite(pred) ? r2(pred) : '∞ (the error grows without bound)') + '   ·   Simulated e at t = 20 s: ' + r2(E[E.length - 1]);
      info.textContent = txt;
    }
    draw(); onTheme(draw);
  };

  /* 13. Routh–Hurwitz table with a gain K (Lesson 11) */
  function routhTable(p) {
    p = ptrim(p); var n = p.length - 1, w = Math.floor(n / 2) + 1, rows = [], notes = [], i, j;
    var scale = Math.max.apply(null, p.map(Math.abs)), tol = 1e-9 * scale, eps = 1e-6 * scale;
    var r0 = [], r1 = [];
    for (j = 0; j < w; j++) { r0.push(p[2 * j] || 0); r1.push(p[2 * j + 1] || 0); }
    rows.push(r0); rows.push(r1); notes.push(''); notes.push('');
    for (i = 1; i <= n; i++) {
      var A = rows[i - 1], Bv = rows[i];
      if (Bv.every(function (v) { return Math.abs(v) < tol; }) && i < n) {
        var pw = n - (i - 1);
        for (j = 0; j < w; j++) Bv[j] = A[j] * (pw - 2 * j);
        notes[i] = 'row of zeros: replaced by dP/ds of the row above';
      }
      if (Math.abs(Bv[0]) < tol && i < n) { Bv[0] = eps; notes[i] = notes[i] || 'zero in the first column: replaced by a small ε > 0'; }
      if (i === n) break;
      var C = [];
      for (j = 0; j < w; j++) C.push((Bv[0] * (A[j + 1] || 0) - A[0] * (Bv[j + 1] || 0)) / Bv[0]);
      rows.push(C); notes.push('');
    }
    rows = rows.slice(0, n + 1);
    var first = rows.map(function (r) { return r[0]; }), changes = 0, zeroRow = notes.some(function (s) { return /row of zeros/.test(s); });
    for (i = 1; i < first.length; i++) if (first[i] * first[i - 1] < 0) changes++;
    return { rows: rows, notes: notes, n: n, changes: changes, zeroRow: zeroRow, eps: eps };
  }
  SIMS['routh'] = function (root) {
    root.appendChild(el('h3', {}, 'Routh–Hurwitz table: find the range of K'));
    root.appendChild(el('p', { 'class': 'desc' }, 'Unity feedback with the open-loop G(s) chosen below. The characteristic equation 1 + G(s) = 0 is built for the current K, the Routh table is filled in live, and the number of sign changes in the first column is counted. The plots check the answer: closed-loop poles in the s-plane and the step response.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PR = {
      a: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 2]]), kmax: 20, step: 0.1, k0: 3 },
      b: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 2], [1, 3]]), kmax: 250, step: 1, k0: 200 },
      c: { num: [1, 1], den: pmulAll([[1, 0], [1, -1], [1, 6]]), kmax: 30, step: 0.1, k0: 4 },
      d: { num: [1], den: [2, 3, 2, 3, 2, 0], kmax: 5, step: 0.05, k0: 1 },
      e: { num: [1], den: [1, 3, 10, 24, 48, 96, 128, 192, 0], kmax: 300, step: 1, k0: 128 }
    };
    var pre = select(box, 'Open-loop G(s)', [['a', 'K / (s(s + 1)(s + 2))'], ['b', 'K / (s(s + 1)(s + 2)(s + 3)): practice problem 1'], ['c', 'K(s + 1) / (s(s − 1)(s + 6)): unstable open loop'], ['d', 'K / (2s⁵ + 3s⁴ + 2s³ + 3s² + 2s): practice problem 2'], ['e', 'K / (s⁸ + 3s⁷ + … + 192s): practice problem 3']], function () { var P = PR[pre.value]; K.min = P.step; K.max = P.kmax; K.step = P.step; setSlider(K, P.k0); findRange(); draw(); });
    var K = slider(box, 'Gain K', 0.1, 20, 0.1, 3, '', draw);
    var tbl = el('div', { 'class': 'routh-wrap' }); root.appendChild(tbl);
    var c = canvas(root); c._h = hFor(2, 330, 300);
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var rangeTxt = '';
    function stableAt(k) { var P = PR[pre.value]; return maxRe(roots(padd(P.den, pscale(P.num, k)))) < -1e-7; }
    function findRange() {
      var P = PR[pre.value], N = 300, prev = null, edges = [], ks = [], i;
      for (i = 1; i <= N; i++) ks.push(P.kmax * 1.5 * i / N);
      ks.forEach(function (k) {
        var s = stableAt(k);
        if (prev !== null && s !== prev.s) { var a = prev.k, b = k; for (var it = 0; it < 40; it++) { var m = (a + b) / 2; if (stableAt(m) === prev.s) a = m; else b = m; } edges.push({ k: (a + b) / 2, to: s }); }
        prev = { k: k, s: s };
      });
      var s0 = stableAt(ks[0]), parts = [], lo = s0 ? 0 : null;
      edges.forEach(function (e) { if (e.to) lo = e.k; else { parts.push(r2(lo) + ' < K < ' + r2(e.k)); lo = null; } });
      if (lo !== null) parts.push('K > ' + r2(lo));
      rangeTxt = parts.length ? 'Stable for ' + parts.join(' and ') : 'Not stable for any K in this range';
    }
    function draw() {
      var P = PR[pre.value], k = +K.value, ch = padd(P.den, pscale(P.num, k)), rt = routhTable(ch), i, j;
      var h = '<p class="routh-eq">1 + G(s) = 0 &nbsp;⇒&nbsp; <b>' + polyStr(ch) + ' = 0</b></p><table class="routh"><tbody>';
      rt.rows.forEach(function (r, i) {
        var pw = rt.n - i;
        h += '<tr><th>s<sup>' + pw + '</sup></th>';
        r.forEach(function (v, j) {
          var isEps = Math.abs(v - rt.eps) < 1e-12 * (1 + rt.eps) && j === 0 && /ε/.test(rt.notes[i]);
          var txt = isEps ? 'ε' : (Math.abs(v) < 1e-9 ? '0' : r2(v));
          h += '<td' + (j === 0 ? ' class="first ' + (v < 0 ? 'neg' : 'pos') + '"' : '') + '>' + txt + '</td>';
        });
        h += '<td class="rnote">' + (rt.notes[i] || '') + '</td></tr>';
      });
      h += '</tbody></table>';
      tbl.innerHTML = h;
      var rs = roots(ch), mr = maxRe(rs), rhp = rs.filter(function (r) { return r[0] > 1e-6; }).length, jw = rs.filter(function (r) { return Math.abs(r[0]) <= 1e-6; }).length;
      var f = fit(c), pn = panels(f, 2), span = Math.max(3, Math.min(20, Math.max.apply(null, rs.map(cabs)) * 1.2));
      var cp = cplane(f.ctx, pn[0], [-span, span * 0.6], [-span * 0.8, span * 0.8], { title: 'Closed-loop poles', shadeRHP: true });
      cp.clip(); rs.forEach(function (r) { dot(f.ctx, cp.X(r[0]), cp.Y(r[1]), r[0] > 1e-6 ? '#d64545' : css('--accent'), 5.5); }); f.ctx.restore();
      var tmax = 20, sim = simTF(pscale(P.num, k), ch, function () { return 1; }, tmax, 3000);
      var yr = mr < 0 ? range([sim.y], 0.1) : [-2, 3];
      plotXY(f.ctx, pn[1], [{ x: sim.t, y: sim.y, color: mr < 0 ? css('--accent') : '#d64545', name: 'Closed-loop step response' }], { xmin: 0, xmax: tmax, ymin: Math.min(0, yr[0]), ymax: Math.max(1.2, yr[1]), xlabel: 'time (s)' });
      var v = rt.changes > 0 ? rt.changes + ' sign change' + (rt.changes > 1 ? 's' : '') + ' in the first column → ' + rt.changes + ' closed-loop pole' + (rt.changes > 1 ? 's' : '') + ' in the right half plane: UNSTABLE.'
        : rt.zeroRow ? 'No sign changes, but a row of zeros: poles on the jω axis → MARGINALLY STABLE (sustained oscillation).'
        : 'No sign changes in the first column → all closed-loop poles in the left half plane: STABLE.';
      info.textContent = v + '   ·   Poles found numerically: ' + rhp + ' in the RHP' + (jw ? ', ' + jw + ' on the jω axis' : '') + '.   ·   ' + rangeTxt + '.';
    }
    findRange(); draw(); onTheme(draw);
  };

  /* 14. Root locus explorer (Lesson 12) */
  SIMS['root-locus'] = function (root) {
    root.appendChild(el('h3', {}, 'Root locus: move K and watch the closed-loop poles'));
    root.appendChild(el('p', { 'class': 'desc' }, 'The solid curves are the root locus of 1 + KG(s) = 0 for K from 0 to &infin;: they start at the open-loop poles (&times;) and end at the zeros (&#9675;) or go to infinity along the dashed asymptotes. The filled dots are the closed-loop poles for the current K, and the second plot is the step response they produce. The dotted rays are the constant-&zeta; lines for the overshoot you ask for.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PR = {
      ex1: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 5]]), k0: 3 },
      ex2: { num: [1, 2], den: [1, 2, 2], k0: 1 },
      why: { num: [1], den: [1, 3, 0], k0: 4 },
      ex3: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 2]]), k0: 1 },
      ex4: { num: [1, 3], den: pmulAll([[1, 1], [1, 2]]), k0: 1 },
      cpx: { num: [1], den: pmulAll([[1, 0], [1, 4], [1, 4, 20]]), k0: 40 }
    };
    var pre = select(box, 'Open-loop KG(s)', [['ex1', 'K / (s(s + 1)(s + 5)): worked example 1'], ['ex2', 'K(s + 2) / (s² + 2s + 2): worked example 2'], ['why', 'K / (s(s + 3)): why the root locus'], ['ex3', 'K / (s(s + 1)(s + 2)): worked example 3'], ['ex4', 'K(s + 3) / ((s + 1)(s + 2)): worked example 4'], ['cpx', 'K / (s(s + 4)(s² + 4s + 20)): complex poles']], function () { build(); Ks.set(PR[pre.value].k0); draw(); });
    var Ks = logSlider(box, 'Gain K', 0.01, 3000, 3, '', draw);
    var OS = slider(box, 'Overshoot target', 1, 60, 1, 10, ' %', draw);
    var c = canvas(root); c._h = hFor(2, 400, 340);
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var B = null;
    function build() {
      var P = PR[pre.value], ks = [], i, g = roots(P.den), br = [];
      for (i = 0; i <= 700; i++) ks.push(Math.pow(10, -4 + 9 * i / 700));
      g.forEach(function () { br.push([]); });
      ks.forEach(function (k) { g = roots(padd(P.den, pscale(P.num, k)), g); g.forEach(function (r, j) { br[j].push(r); }); });
      var ol = roots(P.den), zs = roots(P.num), n = ol.length, m = zs.length;
      var cen = n > m ? (ol.reduce(function (a, r) { return a + r[0]; }, 0) - zs.reduce(function (a, r) { return a + r[0]; }, 0)) / (n - m) : 0;
      var ext = 1.5; ol.concat(zs).forEach(function (r) { ext = Math.max(ext, Math.abs(r[0]), Math.abs(r[1])); });
      ext = Math.max(ext, Math.abs(cen)) * 1.6;
      // gain at the jω crossing and K for the target ζ are found later from the branches
      B = { br: br, ks: ks, ol: ol, zs: zs, n: n, m: m, cen: cen, ext: ext };
    }
    function zetaOf(r) { var wn = cabs(r); return wn > 0 ? -r[0] / wn : 1; }
    function draw() {
      var P = PR[pre.value], k = Ks.get(), ctx, f = fit(c), pn = panels(f, 2), e = B.ext;
      var os = +OS.value / 100, lz = Math.log(os), zt = -lz / Math.sqrt(Math.PI * Math.PI + lz * lz), th = Math.acos(zt);
      var cp = cplane(f.ctx, pn[0], [-e, e * 0.55], [-e * 0.85, e * 0.85], { title: 'Root locus (s-plane)', shadeRHP: true });
      ctx = f.ctx; cp.clip();
      ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1.2; ctx.setLineDash([2, 4]);
      [1, -1].forEach(function (sg) { ctx.beginPath(); ctx.moveTo(cp.X(0), cp.Y(0)); ctx.lineTo(cp.X(-3 * e * Math.cos(th)), cp.Y(sg * 3 * e * Math.sin(th))); ctx.stroke(); });
      if (B.n > B.m) { ctx.setLineDash([7, 5]); for (var q = 0; q < B.n - B.m; q++) { var ang = (2 * q + 1) * Math.PI / (B.n - B.m); ctx.beginPath(); ctx.moveTo(cp.X(B.cen), cp.Y(0)); ctx.lineTo(cp.X(B.cen + 4 * e * Math.cos(ang)), cp.Y(4 * e * Math.sin(ang))); ctx.stroke(); } }
      ctx.setLineDash([]); ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2.4;
      B.br.forEach(function (b) { ctx.beginPath(); b.forEach(function (r, i) { var X = cp.X(r[0]), Y = cp.Y(r[1]); if (i && Math.abs(r[0] - b[i - 1][0]) + Math.abs(r[1] - b[i - 1][1]) > e) ctx.moveTo(X, Y); else if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); });
      B.ol.forEach(function (r) { markPole(ctx, cp.X(r[0]), cp.Y(r[1]), css('--ink')); });
      B.zs.forEach(function (r) { markZero(ctx, cp.X(r[0]), cp.Y(r[1]), css('--ink')); });
      var cl = padd(P.den, pscale(P.num, k)), rs = roots(cl);
      rs.forEach(function (r) { dot(ctx, cp.X(r[0]), cp.Y(r[1]), css('--gold'), 6); });
      ctx.restore();
      var mr = maxRe(rs), slow = rs.reduce(function (a, r) { return r[0] < 0 ? Math.min(a, -r[0]) : a; }, Infinity);
      var tmax = mr < 0 ? Math.min(40, Math.max(4, 6 / slow)) : 15, sim = simTF(pscale(P.num, k), cl, function () { return 1; }, tmax, 3000);
      var yr = mr < 0 ? range([sim.y], 0.1) : [-2, 3];
      plotXY(ctx, pn[1], [{ x: sim.t, y: sim.y, color: mr < 0 ? css('--accent') : '#d64545', name: 'Closed-loop step response' }], { xmin: 0, xmax: tmax, ymin: Math.min(0, yr[0]), ymax: Math.max(1.2, yr[1]), xlabel: 'time (s)', title: ' ' });
      // jω crossing: first K where a branch enters the RHP
      var kc = null, kz = null, best = 1e9;
      for (var i = 1; i < B.ks.length && kc === null; i++) for (var j = 0; j < B.br.length; j++) if (B.br[j][i][0] > 1e-6 && B.br[j][i - 1][0] <= 1e-6 && B.ks[i] > 1e-3) { kc = B.ks[i]; break; }
      for (i = 0; i < B.ks.length; i++) B.br.forEach(function (b) { var r = b[i]; if (r[1] > 1e-3 && r[0] < 0) { var d = Math.abs(zetaOf(r) - zt); if (d < best && d < 0.01) { best = d; kz = B.ks[i]; } } });
      var dom = rs.filter(function (r) { return r[1] >= -1e-9; }).sort(function (a, b) { return b[0] - a[0]; })[0];
      var txt = 'K = ' + r2(k) + '   ·   Closed-loop poles: ' + fmtRoots(rs) + '   ·   ';
      if (mr >= 0) txt += 'UNSTABLE: a pole is in the right half plane.';
      else if (dom && Math.abs(dom[1]) > 1e-6) { var zd = zetaOf(dom); txt += 'Dominant pair: ζ = ' + zd.toFixed(2) + ', ωn = ' + r2(cabs(dom)) + ' rad/s, predicted overshoot ≈ ' + (100 * Math.exp(-zd * Math.PI / Math.sqrt(1 - zd * zd))).toFixed(1) + ' %.'; }
      else txt += 'The pole nearest the jω axis is real (s = ' + r2(dom[0]) + '), so it dominates: little or no overshoot.';
      txt += '   ·   Target ' + OS.value + ' % → ζ = ' + zt.toFixed(2) + (kz ? ': the ζ line cuts the locus at K ≈ ' + r2(kz) + '.' : ': the locus does not cross this ζ line.');
      if (kc) txt += '   ·   Locus crosses the jω axis at K ≈ ' + r2(kc) + '.';
      info.textContent = txt;
    }
    build(); draw(); onTheme(draw);
  };

  /* 15. Nyquist plot and the criterion Z = N + P (Lesson 14) */
  SIMS['nyquist'] = function (root) {
    root.appendChild(el('h3', {}, 'Nyquist plot: count the encirclements of −1'));
    root.appendChild(el('p', { 'class': 'desc' }, 'The solid curve is KG(j&omega;) for &omega; from 0<sup>+</sup> to &infin;; the dashed curve is its mirror image for negative &omega;. The red cross is the critical point &minus;1 + j0 and the dashed circle is |G| = 1. Raise K and the whole plot grows until it wraps around &minus;1. The readout applies Z = N + P and checks it against the closed-loop poles.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PR = {
      a: { num: [1], den: pmulAll([[1, 1], [1, 2], [1, 3]]), kmax: 120, k0: 20 },
      b: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 2]]), kmax: 15, k0: 2 },
      c: { num: [1], den: pmulAll([[1, 0], [1, 1], [1, 5]]), kmax: 60, k0: 10 },
      d: { num: [1, 1], den: pmulAll([[1, 0], [1, -1], [1, 6]]), kmax: 40, k0: 15 }
    };
    var pre = select(box, 'Open-loop G(s)', [['a', 'K / ((s + 1)(s + 2)(s + 3)): stable open loop'], ['b', 'K / (s(s + 1)(s + 2)): pole at the origin'], ['c', 'K / (s(s + 1)(s + 5))'], ['d', 'K(s + 1) / (s(s − 1)(s + 6)): one RHP pole, P = 1']], function () { var P = PR[pre.value]; K.max = P.kmax; setSlider(K, P.k0); draw(); });
    var K = slider(box, 'Gain K', 0.1, 120, 0.1, 20, '', draw);
    var c = canvas(root); c._h = function (w) { return Math.max(320, Math.min(480, w * 0.62)); };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function G(P, k, w) { return cmul([k, 0], cdiv(pevalc(P.num, [0, w]), pevalc(P.den, [0, w]))); }
    function draw() {
      var P = PR[pre.value], k = +K.value, ws = [], pts = [], i;
      for (i = 0; i <= 1500; i++) ws.push(Math.pow(10, -2.5 + 5.5 * i / 1500));
      ws.forEach(function (w) { pts.push(G(P, k, w)); });
      var cross = null, wpc = null, gc = null, wgc = null;
      for (i = 1; i < pts.length; i++) {
        if (pts[i][1] * pts[i - 1][1] < 0 && pts[i][0] < 0 && cross === null) { var t = pts[i - 1][1] / (pts[i - 1][1] - pts[i][1]); cross = pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]); wpc = ws[i - 1] + t * (ws[i] - ws[i - 1]); }
        if ((cabs(pts[i]) - 1) * (cabs(pts[i - 1]) - 1) < 0 && gc === null) { gc = pts[i]; wgc = ws[i]; }
      }
      var Rv = 1.6; if (cross !== null) Rv = Math.max(Rv, -cross * 1.3);
      var g0 = pts[0]; if (cabs(g0) < 50) Rv = Math.max(Rv, Math.abs(g0[0]) * 0.8);
      Rv = Math.min(Rv, 40);
      var f = fit(c), ctx = f.ctx;
      var cp = cplane(ctx, { x: 0, y: 0, w: f.w, h: f.h }, [-Rv, Math.max(Rv * 0.5, cabs(g0) < 50 ? g0[0] * 1.15 : Rv * 0.5)], [-Rv * 0.9, Rv * 0.9], { title: 'Nyquist plot of KG(jω)' });
      cp.clip();
      ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(cp.X(0), cp.Y(0), cp.X(1) - cp.X(0), 0, 2 * Math.PI); ctx.stroke();
      [[-1, css('--muted'), [6, 5], 1.6], [1, css('--accent'), [], 2.5]].forEach(function (o) {
        ctx.strokeStyle = o[1]; ctx.setLineDash(o[2]); ctx.lineWidth = o[3]; ctx.beginPath(); var pen = false;
        pts.forEach(function (p) { var X = cp.X(p[0]), Y = cp.Y(o[0] * p[1]); if (Math.abs(p[0]) > 1e4 || Math.abs(p[1]) > 1e4) { pen = false; return; } if (pen) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); pen = true; }); ctx.stroke();
      });
      ctx.setLineDash([]);
      // direction arrows on the ω > 0 branch
      [0.25, 0.5, 0.75].forEach(function (fr) {
        var i0 = Math.floor(fr * (pts.length - 2)), a = pts[i0], b = pts[i0 + 6] || pts[pts.length - 1];
        if (cabs(a) > 1e4) return; var X1 = cp.X(a[0]), Y1 = cp.Y(a[1]), X2 = cp.X(b[0]), Y2 = cp.Y(b[1]), an = Math.atan2(Y2 - Y1, X2 - X1);
        if (Math.hypot(X2 - X1, Y2 - Y1) < 0.5) return;
        ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.moveTo(X1 + 8 * Math.cos(an), Y1 + 8 * Math.sin(an)); ctx.lineTo(X1 - 6 * Math.cos(an - 0.5), Y1 - 6 * Math.sin(an - 0.5)); ctx.lineTo(X1 - 6 * Math.cos(an + 0.5), Y1 - 6 * Math.sin(an + 0.5)); ctx.fill();
      });
      if (cross !== null) dot(ctx, cp.X(cross), cp.Y(0), css('--gold'), 4.5);
      if (gc) dot(ctx, cp.X(gc[0]), cp.Y(gc[1]), css('--gold'), 4.5);
      ctx.restore();
      markPole(ctx, cp.X(-1), cp.Y(0), '#d64545', 7);
      var Pn = roots(P.den).filter(function (r) { return r[0] > 1e-9; }).length;
      var Z = roots(padd(P.den, pscale(P.num, k))).filter(function (r) { return r[0] > 1e-9; }).length, N = Z - Pn;
      var txt = 'P = ' + Pn + ' open-loop RHP pole' + (Pn === 1 ? '' : 's') + '   ·   N = ' + N + (N > 0 ? ' (clockwise)' : N < 0 ? ' (counter-clockwise)' : '') + ' encirclement' + (Math.abs(N) === 1 ? '' : 's') + ' of −1   ·   Z = N + P = ' + Z + (Z === 0 ? ' → closed loop STABLE.' : ' → closed loop UNSTABLE (' + Z + ' RHP pole' + (Z > 1 ? 's' : '') + ').');
      if (cross !== null) txt += '   ·   Crosses the negative real axis at ' + r2(cross) + ' (ω = ' + r2(wpc) + ' rad/s): gain margin = ' + r2(-1 / cross) + ' = ' + (20 * Math.log10(-1 / cross)).toFixed(1) + ' dB.';
      if (gc) { var pm = 180 + Math.atan2(gc[1], gc[0]) * 180 / Math.PI; if (pm > 180) pm -= 360; txt += '   ·   Phase margin = ' + pm.toFixed(1) + '° at ω = ' + r2(wgc) + ' rad/s.'; }
      if (Math.abs(P.den[P.den.length - 1]) < 1e-12) txt += '   ·   The pole at s = 0 is skirted by a small semicircle, which maps to a large clockwise arc at infinity (not drawn) closing the plot on the right.';
      info.textContent = txt;
    }
    draw(); onTheme(draw);
  };

  /* 16. Lead and lag compensation on the Bode plot (Lesson 15) */
  function margins(num, den, ws) {
    var zs = roots(num), ps = roots(den), k0 = ptrim(num)[0] / ptrim(den)[0], mag = [], ph = [];
    ws.forEach(function (w) {
      var s = [0, w], m = Math.abs(k0), a = k0 < 0 ? 180 : 0;
      zs.forEach(function (z) { var d = csub(s, z); m *= cabs(d); a += Math.atan2(d[1], d[0]) * 180 / Math.PI; });
      ps.forEach(function (p) { var d = csub(s, p); m /= cabs(d); a -= Math.atan2(d[1], d[0]) * 180 / Math.PI; });
      mag.push(20 * Math.log10(m)); ph.push(a);
    });
    var pm = null, wgc = null, gm = null, wpc = null;
    for (var i = 1; i < ws.length; i++) {
      if (wgc === null && mag[i - 1] >= 0 && mag[i] < 0) { var t = mag[i - 1] / (mag[i - 1] - mag[i]); wgc = ws[i - 1] * Math.pow(ws[i] / ws[i - 1], t); pm = 180 + ph[i - 1] + t * (ph[i] - ph[i - 1]); }
      if (wpc === null && (ph[i - 1] + 180) * (ph[i] + 180) <= 0 && ph[i] < ph[i - 1]) { var u = (ph[i - 1] + 180) / (ph[i - 1] - ph[i]); wpc = ws[i - 1] * Math.pow(ws[i] / ws[i - 1], u); gm = -(mag[i - 1] + u * (mag[i] - mag[i - 1])); }
    }
    return { mag: mag, ph: ph, pm: pm, wgc: wgc, gm: gm, wpc: wpc };
  }
  SIMS['lead-lag'] = function (root) {
    root.appendChild(el('h3', {}, 'Lead and lag compensators: Bode plot and step response'));
    root.appendChild(el('p', { 'class': 'desc' }, 'The compensator G<sub>c</sub>(s) = K<sub>c</sub>(s + z)/(s + p) is placed in series with the plant, with unity feedback. It is a lead when z &lt; p and a lag when z &gt; p. Dashed curves are the plant alone; solid curves include the compensator. Watch the phase margin, the crossover frequency, the overshoot and K<sub>v</sub> as you move the sliders, or load one of the example designs.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PL = { a: { num: [10], den: [1, 1, 0] }, b: { num: [20], den: pmulAll([[1, 0], [1, 1], [1, 5]]) } };
    var plant = select(box, 'Plant G(s)', [['a', '10 / (s(s + 1)): PM about 18°'], ['b', '20 / (s(s + 1)(s + 5))']], draw);
    var Kc = logSlider(box, 'Compensator gain Kc', 0.01, 100, 1, '', draw);
    var Z = logSlider(box, 'Zero at s = −z, z', 0.01, 50, 1, '', draw);
    var Pp = logSlider(box, 'Pole at s = −p, p', 0.005, 100, 1, '', draw);
    var btns = el('div', { 'class': 'btns' }); root.appendChild(btns);
    [['No compensator', 1, 1, 1], ['Lead example', 5, 2, 10], ['Lag example', 0.1, 0.1, 0.01]].forEach(function (b) {
      var bt = el('button', { type: 'button' }, b[0]); bt.onclick = function () { if (b[0] !== 'No compensator') plant.value = 'a'; Kc.set(b[1]); Z.set(b[2]); Pp.set(b[3]); draw(); }; btns.appendChild(bt);
    });
    var c = canvas(root); c._h = function (w) { return twoCol(w) ? 470 : 760; };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    function draw() {
      var P = PL[plant.value], kc = Kc.get(), z = Z.get(), p = Pp.get(), ws = [], i;
      for (i = 0; i <= 800; i++) ws.push(Math.pow(10, -3 + 5 * i / 800));
      var nC = pscale(pmul(P.num, [1, z]), kc), dC = pmul(P.den, [1, p]);
      var m0 = margins(P.num, P.den, ws), m1 = margins(nC, dC, ws);
      var f = fit(c), ctx = f.ctx, wide = twoCol(f.w), bw = wide ? f.w * 0.55 : f.w;
      var bm = { x: 0, y: 0, w: bw, h: wide ? f.h / 2 : f.h * 0.32 }, bp = { x: 0, y: bm.h, w: bw, h: bm.h }, st = wide ? { x: bw, y: 0, w: f.w - bw, h: f.h } : { x: 0, y: bm.h * 2, w: f.w, h: f.h - bm.h * 2 };
      var gm = range([m0.mag, m1.mag], 0.05), mlo = Math.max(-80, gm[0]), mhi = Math.min(100, gm[1]);
      mlo = Math.floor(mlo / 20) * 20; mhi = Math.ceil(mhi / 20) * 20;
      plotXY(ctx, bm, [{ x: ws, y: m0.mag, color: css('--muted'), dash: [6, 5], width: 1.6, name: 'Plant' }, { x: ws, y: m1.mag, color: css('--accent'), name: 'With Gc' }], { xmin: 1e-3, xmax: 100, logx: true, ymin: mlo, ymax: mhi, ny: Math.min(8, (mhi - mlo) / 20), ylabel: 'magnitude (dB)', hmarks: [{ y: 0, color: css('--muted') }], marks: m1.wgc ? [{ x: m1.wgc, color: css('--gold') }] : [] });
      var pr = range([m0.ph, m1.ph], 0.05), plo = Math.floor(Math.max(-360, pr[0]) / 45) * 45, phi = Math.ceil(Math.min(90, pr[1]) / 45) * 45;
      plotXY(ctx, bp, [{ x: ws, y: m0.ph, color: css('--muted'), dash: [6, 5], width: 1.6 }, { x: ws, y: m1.ph, color: css('--accent') }], { xmin: 1e-3, xmax: 100, logx: true, ymin: plo, ymax: phi, ny: Math.min(8, (phi - plo) / 45), xlabel: 'ω (rad/s)', ylabel: 'phase (°)', hmarks: [{ y: -180, color: '#d64545' }], marks: m1.wgc ? [{ x: m1.wgc, color: css('--gold') }] : [] });
      var cl0 = padd(P.den, P.num), cl1 = padd(dC, nC), s0r = roots(cl0), s1r = roots(cl1), tmax = 12;
      var lagSlow = s1r.reduce(function (a, r) { return r[0] < 0 ? Math.min(a, -r[0]) : a; }, Infinity);
      if (lagSlow < 0.5) tmax = Math.min(60, 5 / lagSlow);
      var y0 = simTF(P.num, cl0, function () { return 1; }, tmax, 3000), y1 = simTF(nC, cl1, function () { return 1; }, tmax, 3000);
      var st1 = maxRe(s1r) < 0, yr = range([y0.y, st1 ? y1.y : []], 0.08);
      plotXY(ctx, st, [{ x: y0.t, y: y0.y, color: css('--muted'), dash: [6, 5], width: 1.6, name: 'Plant only' }, { x: y1.t, y: y1.y, color: st1 ? css('--accent') : '#d64545', name: 'With Gc' }], { xmin: 0, xmax: tmax, ymin: Math.min(0, yr[0]), ymax: Math.max(1.6, Math.min(2.5, yr[1])), xlabel: 'time (s)', title: 'Closed-loop step response', hmarks: [{ y: 1, color: css('--muted') }] });
      function d(m, sr, num, den) { var i0 = stepInfo(sr.t, sr.y), kv = pevalc(num, [0, 0])[0] / den[den.length - 2]; return 'PM = ' + (m.pm === null ? '—' : m.pm.toFixed(1) + '°') + ' at ωgc = ' + (m.wgc ? r2(m.wgc) : '—') + ' rad/s, overshoot ' + i0.os.toFixed(1) + ' %, settling ' + r2(i0.ts) + ' s, Kv = ' + r2(kv); }
      var kind = Math.abs(z - p) < 1e-3 * p ? 'no dynamics (z = p): a pure gain' : z < p ? 'a LEAD: max phase lead φm = ' + (Math.asin((1 - z / p) / (1 + z / p)) * 180 / Math.PI).toFixed(1) + '° at ωm = √(zp) = ' + r2(Math.sqrt(z * p)) + ' rad/s' : 'a LAG: high-frequency gain cut by p/z = ' + r2(p / z) + ' (' + (20 * Math.log10(z / p)).toFixed(1) + ' dB) with low-frequency gain kept';
      info.textContent = 'Gc is ' + kind + '.   ·   Plant only: ' + d(m0, y0, P.num, P.den) + '.   ·   With Gc: ' + (st1 ? d(m1, y1, nC, dC) + '.' : 'closed loop UNSTABLE.');
    }
    draw(); onTheme(draw);
  };

  /* 17. Phase portrait of x' = Ax and the state transition matrix (Lesson 17) */
  function eig2(A) {
    var tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0], disc = tr * tr - 4 * det;
    return disc >= 0 ? { tr: tr, det: det, disc: disc, l: [[(tr + Math.sqrt(disc)) / 2, 0], [(tr - Math.sqrt(disc)) / 2, 0]] } : { tr: tr, det: det, disc: disc, l: [[tr / 2, Math.sqrt(-disc) / 2], [tr / 2, -Math.sqrt(-disc) / 2]] };
  }
  function expm2(A, t) {
    var M = [[A[0][0] * t, A[0][1] * t], [A[1][0] * t, A[1][1] * t]], s = 0, nrm = Math.abs(M[0][0]) + Math.abs(M[0][1]) + Math.abs(M[1][0]) + Math.abs(M[1][1]);
    while (nrm > 0.5) { nrm /= 2; s++; }
    var sc = Math.pow(2, -s), X = [[M[0][0] * sc, M[0][1] * sc], [M[1][0] * sc, M[1][1] * sc]], E = [[1, 0], [0, 1]], T = [[1, 0], [0, 1]];
    function mm(P, Q) { return [[P[0][0] * Q[0][0] + P[0][1] * Q[1][0], P[0][0] * Q[0][1] + P[0][1] * Q[1][1]], [P[1][0] * Q[0][0] + P[1][1] * Q[1][0], P[1][0] * Q[0][1] + P[1][1] * Q[1][1]]]; }
    for (var k = 1; k < 18; k++) { T = mm(T, X); T = [[T[0][0] / k, T[0][1] / k], [T[1][0] / k, T[1][1] / k]]; E = [[E[0][0] + T[0][0], E[0][1] + T[0][1]], [E[1][0] + T[1][0], E[1][1] + T[1][1]]]; }
    for (k = 0; k < s; k++) E = mm(E, E);
    return E;
  }
  function classify(e) {
    if (Math.abs(e.det) < 1e-9) return 'a line of equilibria (det A = 0: one eigenvalue at zero)';
    if (e.det < 0) return 'a SADDLE: unstable (one positive and one negative eigenvalue)';
    if (e.disc < -1e-9) return Math.abs(e.tr) < 1e-9 ? 'a CENTRE: undamped oscillation (eigenvalues on the jω axis)' : e.tr < 0 ? 'a STABLE FOCUS: decaying oscillation (complex eigenvalues, Re < 0)' : 'an UNSTABLE FOCUS: growing oscillation (complex eigenvalues, Re > 0)';
    if (Math.abs(e.disc) <= 1e-9) return e.tr < 0 ? 'a STABLE DEGENERATE NODE (repeated eigenvalue)' : 'an UNSTABLE DEGENERATE NODE (repeated eigenvalue)';
    return e.tr < 0 ? 'a STABLE NODE: both eigenvalues real and negative' : 'an UNSTABLE NODE: both eigenvalues real and positive';
  }
  SIMS['state-space'] = function (root) {
    root.appendChild(el('h3', {}, 'State space: phase portrait of x′ = Ax'));
    root.appendChild(el('p', { 'class': 'desc' }, 'Set the four entries of A. Arrows show the direction of x&prime; = Ax at each state; the thin curves are free (zero-input) responses x(t) = &phi;(t)x(0) from several starting states. The eigenvalues of A decide the shape: node, focus, saddle or centre. <b>Click or tap the portrait</b> to choose a new initial state x(0); its response is drawn as the thick curve and plotted against time in the second plot.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PR = { ex: [[0, 1], [-2, -3]], msd: [[0, 1], [-2, -0.6]], cen: [[0, 1], [-1, 0]], sad: [[0, 1], [1, 0]], uf: [[0.2, 1], [-1, 0.2]], dn: [[-1, 0], [0, -1]] };
    var pre = select(box, 'Example matrix', [['ex', 'Lesson example: [0 1; −2 −3]'], ['msd', 'Mass–spring–damper: [0 1; −2 −0.6]'], ['cen', 'Centre: [0 1; −1 0]'], ['sad', 'Saddle: [0 1; 1 0]'], ['uf', 'Unstable focus: [0.2 1; −1 0.2]'], ['dn', 'Star node: [−1 0; 0 −1]']], function () { var A = PR[pre.value]; setSlider(a11, A[0][0]); setSlider(a12, A[0][1]); setSlider(a21, A[1][0]); setSlider(a22, A[1][1]); draw(); });
    var a11 = slider(box, 'a11', -3, 3, 0.1, 0, '', draw), a12 = slider(box, 'a12', -3, 3, 0.1, 1, '', draw);
    var a21 = slider(box, 'a21', -3, 3, 0.1, -2, '', draw), a22 = slider(box, 'a22', -3, 3, 0.1, -3, '', draw);
    var c = canvas(root); c._h = function (w) { return twoCol(w) ? 420 : w + 300; };
    var info = el('div', { 'class': 'readout', style: 'white-space:pre-wrap' }); root.appendChild(info);
    var x0 = [1.5, 0.5], map = null;
    c.addEventListener('click', function (ev) {
      if (!map) return; var r = c.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      if (px < map.L || px > map.R || py < map.T || py > map.B) return;
      x0 = [map.x0 + (px - map.L) / (map.R - map.L) * (map.x1 - map.x0), map.y1 - (py - map.T) / (map.B - map.T) * (map.y1 - map.y0)]; draw();
    });
    function traj(A, s, tmax, dir) {
      var x = s.slice(), out = [x.slice()], h = 0.01 * dir;
      for (var k = 0; k * 0.01 < tmax; k++) {
        var f = function (v) { return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]; };
        var k1 = f(x), k2 = f([x[0] + h / 2 * k1[0], x[1] + h / 2 * k1[1]]), k3 = f([x[0] + h / 2 * k2[0], x[1] + h / 2 * k2[1]]), k4 = f([x[0] + h * k3[0], x[1] + h * k3[1]]);
        x = [x[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
        out.push(x.slice()); if (Math.abs(x[0]) > 20 || Math.abs(x[1]) > 20) break;
      }
      return out;
    }
    function draw() {
      var A = [[+a11.value, +a12.value], [+a21.value, +a22.value]], e = eig2(A), f = fit(c), ctx = f.ctx, wide = twoCol(f.w);
      var pb = wide ? { x: 0, y: 0, w: f.w * 0.5, h: f.h } : { x: 0, y: 0, w: f.w, h: f.w }, tb = wide ? { x: f.w * 0.5, y: 0, w: f.w * 0.5, h: f.h } : { x: 0, y: f.w, w: f.w, h: f.h - f.w };
      var cp = cplane(ctx, pb, [-2.2, 2.2], [-2.2, 2.2], { xl: 'x₁', yl: 'x₂', title: 'Phase portrait' }); map = cp;
      cp.clip();
      var n = 15, i, j;
      ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1;
      for (i = 0; i <= n; i++) for (j = 0; j <= n; j++) {
        var px = cp.x0 + (cp.x1 - cp.x0) * (i + 0.5) / (n + 1), py = cp.y0 + (cp.y1 - cp.y0) * (j + 0.5) / (n + 1), dx = A[0][0] * px + A[0][1] * py, dy = A[1][0] * px + A[1][1] * py, L = Math.hypot(dx, dy);
        if (L < 1e-9) continue; var X = cp.X(px), Y = cp.Y(py), ux = dx / L, uy = -dy / L, s = 7;
        ctx.beginPath(); ctx.moveTo(X - ux * s, Y - uy * s); ctx.lineTo(X + ux * s, Y + uy * s); ctx.lineTo(X + ux * s - 3.5 * (ux + 0.6 * uy), Y + uy * s - 3.5 * (uy - 0.6 * ux)); ctx.stroke();
      }
      if (e.disc > 1e-9) {
        ctx.strokeStyle = css('--signal') || css('--gold'); ctx.setLineDash([7, 5]); ctx.lineWidth = 1.6;
        e.l.forEach(function (l) { var v = Math.abs(A[0][1]) > 1e-9 ? [A[0][1], l[0] - A[0][0]] : Math.abs(A[1][0]) > 1e-9 ? [l[0] - A[1][1], A[1][0]] : (Math.abs(l[0] - A[0][0]) < 1e-9 ? [1, 0] : [0, 1]); var L = Math.hypot(v[0], v[1]); ctx.beginPath(); ctx.moveTo(cp.X(-5 * v[0] / L), cp.Y(-5 * v[1] / L)); ctx.lineTo(cp.X(5 * v[0] / L), cp.Y(5 * v[1] / L)); ctx.stroke(); });
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4;
      for (i = 0; i < 12; i++) { var an = 2 * Math.PI * i / 12 + 0.2, tr = traj(A, [2 * Math.cos(an), 2 * Math.sin(an)], 12, 1); ctx.beginPath(); tr.forEach(function (p, k) { k ? ctx.lineTo(cp.X(p[0]), cp.Y(p[1])) : ctx.moveTo(cp.X(p[0]), cp.Y(p[1])); }); ctx.stroke(); }
      ctx.globalAlpha = 1;
      var main = traj(A, x0, 12, 1); ctx.strokeStyle = css('--gold'); ctx.lineWidth = 2.6; ctx.beginPath(); main.forEach(function (p, k) { k ? ctx.lineTo(cp.X(p[0]), cp.Y(p[1])) : ctx.moveTo(cp.X(p[0]), cp.Y(p[1])); }); ctx.stroke();
      dot(ctx, cp.X(x0[0]), cp.Y(x0[1]), css('--gold'), 5.5);
      ctx.restore();
      var T = main.map(function (p, k) { return k * 0.01; }), tmax = Math.max(1, T[T.length - 1]);
      var y1 = main.map(function (p) { return p[0]; }), y2 = main.map(function (p) { return p[1]; }), rg = range([y1, y2], 0.1);
      plotXY(ctx, tb, [{ x: T, y: y1, color: css('--accent'), name: 'x₁(t)' }, { x: T, y: y2, color: css('--gold'), name: 'x₂(t)' }], { xmin: 0, xmax: tmax, ymin: Math.max(-20, rg[0]), ymax: Math.min(20, rg[1]), xlabel: 'time (s)', title: 'Free response' });
      var P1 = expm2(A, 1);
      info.textContent = 'Eigenvalues of A: ' + fmtC(e.l[0]) + ' and ' + fmtC(e.l[1]) + '   (trace = ' + r2(e.tr) + ', det = ' + r2(e.det) + ')\nThe origin is ' + classify(e) + '.\nState transition matrix at t = 1 s:  φ(1) = e^(A·1) = [ ' + P1[0][0].toFixed(3) + '  ' + P1[0][1].toFixed(3) + ' ;  ' + P1[1][0].toFixed(3) + '  ' + P1[1][1].toFixed(3) + ' ]     x(0) = (' + x0[0].toFixed(2) + ', ' + x0[1].toFixed(2) + ')  →  x(1) = φ(1)x(0) = (' + (P1[0][0] * x0[0] + P1[0][1] * x0[1]).toFixed(3) + ', ' + (P1[1][0] * x0[0] + P1[1][1] * x0[1]).toFixed(3) + ')';
    }
    draw(); onTheme(draw);
  };

  /* 18. Controllability, observability and pole placement (Lesson 18) */
  SIMS['state-feedback'] = function (root) {
    root.appendChild(el('h3', {}, 'Controllability test and pole placement by state feedback'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A two-state plant x&prime; = Ax + Bu, y = Cx. Change B and C and watch the Kalman tests: det Q<sub>c</sub> = det[B AB] and det Q<sub>o</sub> = det[C; CA]. When the plant is controllable, the state feedback u = &minus;Kx (gains from Ackermann&rsquo;s formula) moves both poles to the place you choose with &zeta; and &omega;<sub>n</sub>. When it is not, one mode cannot be moved, whatever K you pick.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var PR = { ex: { A: [[0, 1], [-2, -3]], B: [0, 1], C: [1, 0] }, two: { A: [[-1, 0], [0, 1]], B: [1, 1], C: [1, 1] }, dint: { A: [[0, 1], [0, 0]], B: [0, 1], C: [1, 0] }, unc: { A: [[-1, 0], [0, 1]], B: [1, 0], C: [1, 1] } };
    var pre = select(box, 'Plant A', [['ex', 'Lesson example: A = [0 1; −2 −3]'], ['two', 'Two separate modes: A = [−1 0; 0 1] (unstable)'], ['dint', 'Double integrator: A = [0 1; 0 0]'], ['unc', 'Uncontrollable case: A = [−1 0; 0 1], B = [1; 0]']], function () { var P = PR[pre.value]; setSlider(b1, P.B[0]); setSlider(b2, P.B[1]); setSlider(c1, P.C[0]); setSlider(c2, P.C[1]); draw(); });
    var b1 = slider(box, 'b1', -2, 2, 0.1, 0, '', draw), b2 = slider(box, 'b2', -2, 2, 0.1, 1, '', draw);
    var c1 = slider(box, 'c1', -2, 2, 0.1, 1, '', draw), c2 = slider(box, 'c2', -2, 2, 0.1, 0, '', draw);
    var zt = slider(box, 'Desired ζ', 0.1, 1.5, 0.05, 0.7, '', draw), wn = slider(box, 'Desired ωn', 0.5, 5, 0.1, 2, ' rad/s', draw);
    var c = canvas(root); c._h = hFor(2, 360, 320);
    var info = el('div', { 'class': 'readout', style: 'white-space:pre-wrap' }); root.appendChild(info);
    function sim(A, x, tmax) {
      var T = [], X1 = [], X2 = [], h = tmax / 2000;
      for (var k = 0; k <= 2000; k++) { T.push(k * h); X1.push(x[0]); X2.push(x[1]); var d = function (v) { return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]; }; var k1 = d(x), k2 = d([x[0] + h / 2 * k1[0], x[1] + h / 2 * k1[1]]), k3 = d([x[0] + h / 2 * k2[0], x[1] + h / 2 * k2[1]]), k4 = d([x[0] + h * k3[0], x[1] + h * k3[1]]); x = [x[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; if (Math.abs(x[0]) > 1e4) x = [1e4 * Math.sign(x[0]), x[1]]; }
      return { t: T, x1: X1, x2: X2 };
    }
    function draw() {
      var A = PR[pre.value].A, B = [+b1.value, +b2.value], C = [+c1.value, +c2.value];
      var AB = [A[0][0] * B[0] + A[0][1] * B[1], A[1][0] * B[0] + A[1][1] * B[1]], dc = B[0] * AB[1] - B[1] * AB[0];
      var CA = [C[0] * A[0][0] + C[1] * A[1][0], C[0] * A[0][1] + C[1] * A[1][1]], dob = C[0] * CA[1] - C[1] * CA[0];
      var e = eig2(A), ctrl = Math.abs(dc) > 1e-6, obs = Math.abs(dob) > 1e-6;
      var z = +zt.value, w = +wn.value, a1 = 2 * z * w, a0 = w * w, K = null, Acl = null;
      if (ctrl) {
        var A2 = [[A[0][0] * A[0][0] + A[0][1] * A[1][0], A[0][0] * A[0][1] + A[0][1] * A[1][1]], [A[1][0] * A[0][0] + A[1][1] * A[1][0], A[1][0] * A[0][1] + A[1][1] * A[1][1]]];
        var ph = [[A2[0][0] + a1 * A[0][0] + a0, A2[0][1] + a1 * A[0][1]], [A2[1][0] + a1 * A[1][0], A2[1][1] + a1 * A[1][1] + a0]];
        // last row of Qc^-1, Qc = [B AB]: inverse = (1/dc)[AB1 -AB0; -B1 B0]
        var r = [-B[1] / dc, B[0] / dc];
        K = [r[0] * ph[0][0] + r[1] * ph[1][0], r[0] * ph[0][1] + r[1] * ph[1][1]];
        Acl = [[A[0][0] - B[0] * K[0], A[0][1] - B[0] * K[1]], [A[1][0] - B[1] * K[0], A[1][1] - B[1] * K[1]]];
      }
      var f = fit(c), pn = panels(f, 2), ctx = f.ctx, tmax = 8, x0 = [1, 0];
      var ol = sim(A, x0, tmax), series = [{ x: ol.t, y: ol.x1, color: css('--muted'), dash: [6, 5], width: 1.6, name: 'x₁ open loop (u = 0)' }], ys = [ol.x1];
      if (Acl) { var cl = sim(Acl, x0, tmax); series.push({ x: cl.t, y: cl.x1, color: css('--accent'), name: 'x₁ with u = −Kx' }, { x: cl.t, y: cl.x2, color: css('--gold'), width: 1.8, name: 'x₂ with u = −Kx' }); ys.push(cl.x1, cl.x2); }
      var rg = range(ys, 0.1);
      plotXY(ctx, pn[1], series, { xmin: 0, xmax: tmax, ymin: Math.max(-3, rg[0]), ymax: Math.min(3, rg[1]), xlabel: 'time (s), starting from x(0) = (1, 0)' });
      var span = Math.max(3, w * 1.3, Math.abs(e.l[0][0]) * 1.3, Math.abs(e.l[1][0]) * 1.3);
      var cp = cplane(ctx, pn[0], [-span, span * 0.6], [-span * 0.8, span * 0.8], { title: '× open-loop poles   ● closed-loop poles', shadeRHP: true });
      cp.clip(); e.l.forEach(function (l) { markPole(ctx, cp.X(l[0]), cp.Y(l[1]), css('--ink')); });
      var ecl = Acl ? eig2(Acl) : null; if (ecl) ecl.l.forEach(function (l) { dot(ctx, cp.X(l[0]), cp.Y(l[1]), css('--accent'), 6); });
      ctx.restore();
      var stuck = '';
      if (!ctrl) e.l.forEach(function (l) { if (Math.abs(l[1]) > 1e-9) return; var m11 = l[0] - A[0][0], m12 = -A[0][1], m21 = -A[1][0], m22 = l[0] - A[1][1]; var mins = [m11 * m22 - m12 * m21, m11 * B[1] - m21 * B[0], m12 * B[1] - m22 * B[0]]; if (mins.every(function (v) { return Math.abs(v) < 1e-6; })) stuck = r2(l[0]); });
      var num1 = C[0] * B[0] + C[1] * B[1], num0 = -C[0] * B[0] * A[1][1] + C[0] * A[0][1] * B[1] + C[1] * A[1][0] * B[0] - C[1] * B[1] * A[0][0];
      var tf = 'G(s) = C(sI − A)⁻¹B = (' + polyStr([num1, num0]) + ') / (' + polyStr([1, -e.tr, e.det]) + ')';
      var cancel = ''; if (Math.abs(num1) > 1e-9) { var zr = -num0 / num1; e.l.forEach(function (l) { if (Math.abs(l[1]) < 1e-9 && Math.abs(l[0] - zr) < 1e-6) cancel = '  → the zero cancels the pole at s = ' + r2(zr) + ': that mode is hidden.'; }); }
      var t = 'Qc = [B  AB] = [' + r2(B[0]) + '  ' + r2(AB[0]) + ' ; ' + r2(B[1]) + '  ' + r2(AB[1]) + '],  det Qc = ' + r2(dc) + (ctrl ? '  → CONTROLLABLE' : '  → NOT controllable (rank 1)') + '\n';
      t += 'Qo = [C ; CA] = [' + r2(C[0]) + '  ' + r2(C[1]) + ' ; ' + r2(CA[0]) + '  ' + r2(CA[1]) + '],  det Qo = ' + r2(dob) + (obs ? '  → OBSERVABLE' : '  → NOT observable (rank 1)') + '\n' + tf + cancel + '\n';
      if (ctrl) t += 'Desired s² + ' + r2(a1) + 's + ' + r2(a0) + ' = 0  →  K = [' + r2(K[0]) + '  ' + r2(K[1]) + ']  places the poles at ' + fmtC(ecl.l[0]) + (Math.abs(ecl.l[0][1]) > 1e-9 || Math.abs(ecl.l[0][0] - ecl.l[1][0]) > 1e-9 ? ' and ' + fmtC(ecl.l[1]) : ' (double)') + '.';
      else t += 'State feedback cannot place both poles: ' + (stuck ? 'the mode at s = ' + stuck + ' is not reached by B and stays where it is' : 'B and AB are parallel') + '. Change b1 or b2 to make the plant controllable.';
      info.textContent = t;
    }
    draw(); onTheme(draw);
  };

  /* ---- PID application rigs: shared real-time loop ---- */
  // cfg: { tmax, h (integration step), speed (sim seconds per real second), reset(), step(h), draw(f), done() -> message or '' }
  function rig(root, cfg) {
    var btns = el('div', { 'class': 'btns' }); root.insertBefore(btns, root.querySelector('canvas'));
    var play = el('button', { type: 'button' }, '▶ Play'), rs = el('button', { type: 'button' }, '↺ Reset'); btns.appendChild(play); btns.appendChild(rs);
    (cfg.extraButtons || []).forEach(function (b) { var bt = el('button', { type: 'button' }, b[0]); bt.onclick = function () { b[1](); if (!running) render(); }; btns.appendChild(bt); });
    var running = false, last = 0, st = { t: 0, msg: '' };
    function render() { cfg.draw(st); }
    function reset() { st = { t: 0, msg: '' }; cfg.reset(st); render(); }
    function loop(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016) * (cfg.speed || 1); last = ts;
      var n = Math.max(1, Math.round(dt / cfg.h));
      for (var i = 0; i < n && !st.msg; i++) { cfg.step(st, cfg.h); st.t += cfg.h; }
      if (cfg.record) cfg.record(st);
      if (st.t >= cfg.tmax && !st.msg) st.msg = 'done';
      render();
      if (st.msg) { running = false; play.textContent = '▶ Play'; return; }
      requestAnimationFrame(loop);
    }
    play.onclick = function () { if (st.msg) reset(); running = !running; play.textContent = running ? '❚❚ Pause' : '▶ Play'; if (running) { last = performance.now(); requestAnimationFrame(loop); } };
    rs.onclick = function () { running = false; play.textContent = '▶ Play'; reset(); };
    return { reset: reset, render: render, state: function () { return st; }, playing: function () { return running; } };
  }
  function pidCtl() { return { I: 0, eprev: null, D: 0 }; }
  // PID with derivative on the measurement y (no kick when the set-point jumps), a first-order
  // derivative filter (time constant Tf) and simple anti-windup (stop integrating while saturated).
  // e = r − y for a direct-acting loop; the derivative term uses −dy/dt.
  function pidOut(c, e, h, kp, ki, kd, Tf, lo, hi, y) {
    var dr = c.eprev === null ? 0 : -(y - c.eprev) / h; c.eprev = y;
    c.D += (dr - c.D) * Math.min(1, h / Tf);
    var u = kp * e + ki * c.I + kd * c.D, us = Math.max(lo, Math.min(hi, u));
    if (us === u || (u > hi && e < 0) || (u < lo && e > 0)) c.I += e * h;
    return us;
  }
  function hist() { return { t: [], a: [], b: [], c: [] }; }
  function push(H, t, a, b, c) { H.t.push(t); H.a.push(a); H.b.push(b); H.c.push(c); if (H.t.length > 4000) { H.t.shift(); H.a.shift(); H.b.shift(); H.c.shift(); } }

  /* 19. Ball and beam (PID application) */
  SIMS['ball-beam'] = function (root) {
    root.appendChild(el('h3', {}, 'Ball and beam: PID position control'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A ball rolls on a 1 m beam. The controller measures the ball position r and tilts the beam (angle &theta;, limited to &plusmn;15&deg;) to bring the ball to the set-point. For a solid ball rolling without slipping, r&Prime; = (5/7) g sin &theta;, so the plant from &theta; to r is a double integrator, G(s) &asymp; 7.0/s&sup2;: it is unstable in open loop, and P control alone only makes it oscillate. Press Play, then try the experiments below the simulation.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var kp = slider(box, 'Kp (rad/m)', 0, 5, 0.05, 1.2, '', upd), ki = slider(box, 'Ki (rad/(m·s))', 0, 2, 0.05, 0.1, '', upd), kd = slider(box, 'Kd (rad·s/m)', 0, 3, 0.05, 0.8, '', upd);
    var sp = slider(box, 'Set-point', -30, 30, 1, 20, ' cm', upd);
    var c = canvas(root); c._h = function (w) { return w < 560 ? 520 : 460; };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var g = 9.81, H, ctl, R;
    function upd() { if (!R.playing()) R.render(); }
    R = rig(root, {
      tmax: 20, h: 0.002, speed: 1,
      extraButtons: [['Push the ball', function () { var s = R.state(); s.v = (s.v || 0) + 0.4; }]],
      reset: function (s) { s.r = -0.3; s.v = 0; s.th = 0; s.thc = 0; ctl = pidCtl(); H = hist(); push(H, 0, s.r * 100, +sp.value, 0); },
      step: function (s, h) {
        var e = +sp.value / 100 - s.r, lim = 15 * Math.PI / 180;
        s.thc = pidOut(ctl, e, h, +kp.value, +ki.value, +kd.value, 0.02, -lim, lim, s.r);
        s.th += (s.thc - s.th) * h / 0.04;                       // beam servo, time constant 40 ms
        var a = 5 / 7 * g * Math.sin(s.th); s.v += a * h; s.r += s.v * h;
        if (Math.abs(s.r) > 0.5) s.msg = 'The ball rolled off the end of the beam. Press Play to try again.';
      },
      record: function (s) { push(H, s.t, s.r * 100, +sp.value, s.th * 180 / Math.PI); },
      draw: function (s) {
        var f = fit(c), ctx = f.ctx, ah = f.h * 0.42, cx = f.w / 2, cy = ah * 0.55, Lp = Math.min(f.w * 0.8, 620), sc = Lp;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-s.th);
        ctx.fillStyle = css('--muted'); ctx.fillRect(-Lp / 2, 0, Lp, 8);
        ctx.strokeStyle = css('--muted'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(+sp.value / 100 * sc, -4); ctx.lineTo(+sp.value / 100 * sc, 16); ctx.stroke();
        var br = 13; ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(s.r * sc, -br, br, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; var ang = -s.r * sc / br; ctx.beginPath(); ctx.moveTo(s.r * sc, -br); ctx.lineTo(s.r * sc + br * 0.8 * Math.cos(ang), -br + br * 0.8 * Math.sin(ang)); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = css('--muted'); ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx - 16, ah - 6); ctx.lineTo(cx + 16, ah - 6); ctx.fill();
        ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = css('--ink');
        ctx.fillText('t = ' + s.t.toFixed(1) + ' s   r = ' + (s.r * 100).toFixed(1) + ' cm   θ = ' + (s.th * 180 / Math.PI).toFixed(1) + '°', 12, 18);
        plotXY(ctx, { x: 0, y: ah, w: f.w, h: f.h - ah }, [{ x: H.t, y: H.b, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Set-point (cm)' }, { x: H.t, y: H.a, color: css('--accent'), name: 'Ball position r (cm)' }, { x: H.t, y: H.c, color: css('--gold'), width: 1.5, name: 'Beam angle θ (°)' }], { xmin: 0, xmax: 20, ymin: -50, ymax: 50, xlabel: 'time (s)' });
        var kpv = +kp.value * 7, kdv = +kd.value * 7, wn = Math.sqrt(kpv), z = kpv > 0 ? kdv / (2 * wn) : 0;
        info.textContent = (s.msg && s.msg !== 'done' ? s.msg + '   ·   ' : '') + 'PD design check (ignoring the servo): closed loop s² + 7Kd·s + 7Kp → ωn = ' + wn.toFixed(2) + ' rad/s, ζ = ' + z.toFixed(2) + (+kd.value === 0 ? '   ·   With Kd = 0 the loop has no damping: the ball oscillates forever.' : '');
      }
    });
    R.reset();
    onTheme(R.render);
  };

  /* 20. Magnetic levitation (PID application) */
  SIMS['maglev'] = function (root) {
    root.appendChild(el('h3', {}, 'Magnetic levitation: PID control of an unstable plant'));
    root.appendChild(el('p', { 'class': 'desc' }, 'An electromagnet holds a 50 g steel ball in the air. The magnetic force k i&sup2;/x&sup2; grows as the gap x shrinks, so if the ball rises a little it is pulled up harder, and if it drops it falls away: an open-loop unstable system. Linearised at a 10 mm gap with 1 A, the plant is G(s) = &minus;19.6 / (s&sup2; &minus; 1962), with poles at &plusmn;44.3 rad/s. A gap sensor feeds the PID controller, which sets the coil current (0 to 3 A). The simulation runs at quarter speed so you can see it.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var kp = slider(box, 'Kp (A/mm)', 0, 1, 0.01, 0.3, '', upd), ki = slider(box, 'Ki (A/(mm·s))', 0, 10, 0.1, 2, '', upd), kd = slider(box, 'Kd (A·ms/mm)', 0, 15, 0.1, 6, '', upd);
    var sp = slider(box, 'Gap set-point', 6, 14, 0.5, 10, ' mm', upd), nz = slider(box, 'Sensor noise', 0, 0.2, 0.01, 0, ' mm', upd);
    var c = canvas(root); c._h = function (w) { return w < 560 ? 540 : 460; };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var m = 0.05, g = 9.81, x0 = 0.01, i0 = 1, k = m * g * x0 * x0 / (i0 * i0), H, ctl, R;
    function upd() { if (!R.playing()) R.render(); }
    R = rig(root, {
      tmax: 3, h: 0.0002, speed: 0.25,
      extraButtons: [['Tap the ball', function () { var s = R.state(); s.v = (s.v || 0) + 0.08; }]],
      reset: function (s) { s.x = 0.012; s.v = 0; s.i = 0; ctl = pidCtl(); H = hist(); push(H, 0, s.x * 1000, +sp.value, 0); },
      step: function (s, h) {
        var meas = s.x * 1000 + (+nz.value) * (Math.random() * 2 - 1) * 1.7;
        var e = meas - +sp.value;                                    // ball too low (gap too big) → more current
        var ff = Math.sqrt(m * g / k) * (+sp.value / 1000);          // current that holds the ball at the set-point
        s.i = ff + pidOut(ctl, e, h, +kp.value, +ki.value, +kd.value / 1000, 0.002, -ff, 3 - ff, -meas);
        var a = g - k * s.i * s.i / (s.x * s.x) / m; s.v += a * h; s.x += s.v * h;
        if (s.x <= 0.002) { s.x = 0.002; s.msg = 'The ball snapped up to the magnet. Press Play to try again.'; }
        if (s.x >= 0.03) { s.msg = 'The ball dropped. Press Play to try again.'; }
      },
      record: function (s) { push(H, s.t, s.x * 1000, +sp.value, s.i); },
      draw: function (s) {
        var f = fit(c), ctx = f.ctx, ah = f.h * 0.42, cx = f.w / 2, top = 30, mmpx = (ah - top - 40) / 30;
        ctx.fillStyle = css('--muted'); ctx.fillRect(cx - 55, top - 24, 110, 24);
        ctx.strokeStyle = css('--gold'); ctx.lineWidth = 3; for (var q = 0; q < 6; q++) { ctx.beginPath(); ctx.ellipse(cx, top - 12, 46 - q * 3, 9, 0, 0, Math.PI); ctx.stroke(); }
        var rad = 14, by = top + s.x * 1000 * mmpx + rad;
        ctx.strokeStyle = css('--muted'); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; var sy = top + +sp.value * mmpx + rad; ctx.beginPath(); ctx.moveTo(cx - 80, sy); ctx.lineTo(cx + 80, sy); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(cx, by, rad, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = css('--muted'); ctx.fillRect(cx + 90, by - 4, 22, 8); ctx.font = '11px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('gap sensor', cx + 116, by + 4);
        ctx.font = '12px Inter, system-ui, sans-serif'; ctx.fillStyle = css('--ink');
        ctx.fillText('t = ' + s.t.toFixed(2) + ' s   gap = ' + (s.x * 1000).toFixed(2) + ' mm   i = ' + s.i.toFixed(2) + ' A', 12, 18);
        plotXY(ctx, { x: 0, y: ah, w: f.w, h: f.h - ah }, [{ x: H.t, y: H.b, color: css('--muted'), dash: [6, 5], width: 1.5, name: 'Set-point (mm)' }, { x: H.t, y: H.a, color: css('--accent'), name: 'Gap x (mm)' }, { x: H.t, y: H.c.map(function (v) { return v * 5; }), color: css('--gold'), width: 1.3, name: 'Coil current × 5 (A)' }], { xmin: 0, xmax: 3, ymin: 0, ymax: 20, xlabel: 'time (s)' });
        var a = 19.62, kpS = +kp.value * 1000, kdS = +kd.value, c0 = a * kpS - 1962, c1 = a * kdS;
        info.textContent = (s.msg && s.msg !== 'done' ? s.msg + '   ·   ' : '') + 'PD check (linear model): s² + ' + c1.toFixed(0) + 's + ' + c0.toFixed(0) + ' = 0 → ' + (c0 <= 0 ? 'UNSTABLE: Kp must exceed 0.1 A/mm to beat the magnetic "negative spring".' : c1 <= 0 ? 'no damping: add Kd.' : 'ωn = ' + Math.sqrt(c0).toFixed(1) + ' rad/s, ζ = ' + (c1 / (2 * Math.sqrt(c0))).toFixed(2) + '.') + (+nz.value > 0 ? '   ·   Noise is amplified by Kd: watch the current trace.' : '');
      }
    });
    R.reset();
    onTheme(R.render);
  };

  /* 21. Inverted pendulum on a cart (PID application) */
  SIMS['cart-pendulum'] = function (root) {
    root.appendChild(el('h3', {}, 'Inverted pendulum on a cart: PID balance control'));
    root.appendChild(el('p', { 'class': 'desc' }, 'A pendulum is hinged on a cart that a motor pushes with force F (limited to &plusmn;40 N). The PID controller measures the pendulum angle &theta; from upright and pushes the cart under the pendulum to hold it up. The full nonlinear equations are simulated (cart 0.5 kg, pendulum 0.2 kg, pivot-to-centre 0.3 m, cart friction 0.1 N&middot;s/m). One PID on the angle balances the pendulum but cannot hold the cart still; tick the outer loop to add a second (PD) controller on the cart position.'));
    var box = el('div', { 'class': 'controls' }); root.appendChild(box);
    var kp = slider(box, 'Kp (N/rad)', 0, 200, 1, 100, '', upd), ki = slider(box, 'Ki (N/(rad·s))', 0, 50, 0.5, 1, '', upd), kd = slider(box, 'Kd (N·s/rad)', 0, 40, 0.5, 20, '', upd);
    var th0 = slider(box, 'Initial angle θ(0)', -15, 15, 0.5, 6, '°', upd);
    var outerL = el('label'); var outer = el('input', { type: 'checkbox' }); outerL.appendChild(outer); outerL.appendChild(document.createTextNode(' Outer loop on cart position (target x = 0.5 m)')); box.appendChild(outerL); outer.onchange = upd;
    var c = canvas(root); c._h = function (w) { return w < 560 ? 540 : 470; };
    var info = el('div', { 'class': 'readout' }); root.appendChild(info);
    var M = 0.5, mp = 0.2, b = 0.1, I = 0.006, l = 0.3, g = 9.81, H, ctl, R;
    function upd() { if (!R.playing()) { if (R.state().t === 0) R.reset(); else R.render(); } }
    R = rig(root, {
      tmax: 15, h: 0.001, speed: 1,
      extraButtons: [['Tap the pendulum', function () { var s = R.state(); s.w = (s.w || 0) + 0.8; }]],
      reset: function (s) { s.x = 0; s.v = 0; s.th = +th0.value * Math.PI / 180; s.w = 0; s.F = 0; ctl = pidCtl(); H = hist(); push(H, 0, s.th * 180 / Math.PI, s.x * 100, 0); },
      step: function (s, h) {
        var ref = outer.checked ? Math.max(-0.2, Math.min(0.2, -(0.3 * (s.x - 0.5) + 0.4 * s.v))) : 0;
        s.F = pidOut(ctl, s.th - ref, h, +kp.value, +ki.value, +kd.value, 0.005, -40, 40, -s.th);
        var cth = Math.cos(s.th), sth = Math.sin(s.th);
        var a11 = M + mp, a12 = mp * l * cth, a22 = I + mp * l * l, r1 = s.F - b * s.v + mp * l * s.w * s.w * sth, r2v = mp * g * l * sth, d = a11 * a22 - a12 * a12;
        var xdd = (r1 * a22 - a12 * r2v) / d, thdd = (a11 * r2v - a12 * r1) / d;
        s.v += xdd * h; s.x += s.v * h; s.w += thdd * h; s.th += s.w * h;
        if (Math.abs(s.th) > Math.PI / 2) s.msg = 'The pendulum fell over. Press Play to try again.';
        else if (Math.abs(s.x) > 1.5) s.msg = 'The cart hit the end of the 3 m track. Press Play to try again.';
      },
      record: function (s) { push(H, s.t, s.th * 180 / Math.PI, s.x * 100, s.F); },
      draw: function (s) {
        var f = fit(c), ctx = f.ctx, ah = f.h * 0.44, sc = Math.min((f.w - 40) / 3.2, 260), cx = f.w / 2, ty = ah - 22;
        ctx.strokeStyle = css('--muted'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 1.5 * sc - 20, ty); ctx.lineTo(cx + 1.5 * sc + 20, ty); ctx.stroke();
        ctx.font = '11px Inter, system-ui, sans-serif'; ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
        for (var q = -1.5; q <= 1.5; q += 0.5) { ctx.fillRect(cx + q * sc - 0.5, ty, 1, 6); ctx.fillText(q.toFixed(1), cx + q * sc, ty + 17); }
        if (outer.checked) { ctx.fillStyle = css('--gold'); ctx.fillRect(cx + 0.5 * sc - 1, ty - 8, 2, 14); }
        var px = cx + s.x * sc, cw = 64, chh = 26, cyy = ty - chh - 8;
        ctx.fillStyle = css('--accent'); ctx.fillRect(px - cw / 2, cyy, cw, chh);
        ctx.fillStyle = css('--ink'); [-18, 18].forEach(function (o) { ctx.beginPath(); ctx.arc(px + o, ty - 5, 6, 0, 2 * Math.PI); ctx.fill(); });
        var Lpx = Math.min(2 * l * sc * 0.9, ah - 70), tipx = px + Lpx * Math.sin(s.th), tipy = cyy - Lpx * Math.cos(s.th);
        ctx.strokeStyle = css('--ink'); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, cyy); ctx.lineTo(tipx, tipy); ctx.stroke(); ctx.lineCap = 'butt';
        dot(ctx, tipx, tipy, css('--gold'), 9);
        if (Math.abs(s.F) > 0.5) { var dir = Math.sign(s.F), alen = Math.min(60, Math.abs(s.F) * 1.5); ctx.strokeStyle = '#d64545'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px - dir * (cw / 2 + alen), cyy + chh / 2); ctx.lineTo(px - dir * cw / 2, cyy + chh / 2); ctx.stroke(); }
        ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = css('--ink');
        ctx.fillText('t = ' + s.t.toFixed(1) + ' s   θ = ' + (s.th * 180 / Math.PI).toFixed(2) + '°   x = ' + (s.x * 100).toFixed(0) + ' cm   F = ' + s.F.toFixed(1) + ' N', 12, 18);
        plotXY(ctx, { x: 0, y: ah, w: f.w, h: f.h - ah }, [{ x: H.t, y: H.a, color: css('--accent'), name: 'Angle θ (°)' }, { x: H.t, y: H.b.map(function (v) { return v / 10; }), color: css('--gold'), width: 1.6, name: 'Cart position x (×10 cm)' }], { xmin: 0, xmax: 15, ymin: -16, ymax: 16, ny: 4, xlabel: 'time (s)', hmarks: [{ y: 0, color: css('--muted') }] });
        info.textContent = (s.msg && s.msg !== 'done' ? s.msg + '   ·   ' : '') + (outer.checked ? 'Cascade control: the outer PD loop asks for a small lean toward the target, the inner PID loop holds that lean, and the cart walks to x = 0.5 m.' : 'Angle-only PID: θ settles to 0 but the cart keeps drifting, because nothing measures x. Watch the cart position trace.');
      }
    });
    R.reset();
    onTheme(R.render);
  };

  document.querySelectorAll('.sim[data-sim]').forEach(function (root) {
    var f = SIMS[root.getAttribute('data-sim')];
    if (f) f(root); else root.textContent = 'Unknown simulation: ' + root.getAttribute('data-sim');
  });
})();
