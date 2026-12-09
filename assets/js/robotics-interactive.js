/* Robotics Interactive: page logic (3D view, panels, simulation, plots).
 * Needs: assets/vendor/three/three.min.js and assets/js/robotics-core.js loaded first.
 * Full guide: HOW-TO-ADD-TEACHING-CONTENT.md, section 28.
 */
(function () {
  'use strict';
  var C = window.RoboCore, D = C.D, R2D = 180 / Math.PI;
  var app = document.getElementById('ri-app');
  if (!app || !C) return;
  var $ = function (s, el) { return (el || app).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || app).querySelectorAll(s)); };
  var JC = ['#e4572e', '#2a9d8f', '#4f7cac', '#c77d2e', '#8e5ea2', '#6a994e'];   // joint colours
  var fmt = function (x, n) { n = n === undefined ? 1 : n; var s = (Math.abs(x) < 0.5 * Math.pow(10, -n) ? 0 : x).toFixed(n); return s; };
  var Z6 = function () { return [0, 0, 0, 0, 0, 0]; };

  /* ------------------------------------------------------------ state --- */
  var S = {
    robot: C.ROBOTS[0], q: Z6(), qd: Z6(),
    target: null,            // {R, p} for IK
    sols: [], anim: null,    // kinematic animation
    show: { frames: true, labels: true, ellipsoid: false, trail: true, target: true },
    sim: null                // dynamics simulation
  };

  /* ------------------------------------------------------------ 3D scene --- */
  var view = $('.ri-view'), canvasHost = $('.ri-canvas');
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  canvasHost.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
  camera.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  var sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, -4, 6); scene.add(sun);
  var fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(-4, 3, 2); scene.add(fill);
  var world = new THREE.Group(); scene.add(world);
  var orbit = { az: -55 * D, el: 22 * D, dist: 3, target: new THREE.Vector3(0.4, 0, 0.5) };
  function placeCamera() {
    var o = orbit, ce = Math.cos(o.el);
    camera.position.set(o.target.x + o.dist * ce * Math.cos(o.az), o.target.y + o.dist * ce * Math.sin(o.az), o.target.z + o.dist * Math.sin(o.el));
    camera.lookAt(o.target);
  }
  function resize() {
    var w = canvasHost.clientWidth, h = canvasHost.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  // orbit with mouse / touch
  (function () {
    var el = renderer.domElement, drag = null;
    el.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      if (drag.b === 2 || drag.shift) {   // pan
        var k = orbit.dist * 0.0015, f = new THREE.Vector3(), r = new THREE.Vector3();
        camera.getWorldDirection(f); r.crossVectors(f, camera.up).normalize();
        var u = new THREE.Vector3().crossVectors(r, f).normalize();
        orbit.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k);
      } else {
        orbit.az -= dx * 0.008; orbit.el = Math.max(-0.2, Math.min(1.45, orbit.el + dy * 0.008));
      }
      placeCamera();
    });
    el.addEventListener('pointerup', function () { drag = null; });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('wheel', function (e) { e.preventDefault(); orbit.dist = Math.max(0.3, Math.min(12, orbit.dist * Math.exp(e.deltaY * 0.001))); placeCamera(); }, { passive: false });
  })();

  function mat4(T) { var m = new THREE.Matrix4(); m.set(T[0][0], T[0][1], T[0][2], T[0][3], T[1][0], T[1][1], T[1][2], T[1][3], T[2][0], T[2][1], T[2][2], T[2][3], 0, 0, 0, 1); return m; }
  function cylBetween(a, b, r, mat) {
    var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b), len = A.distanceTo(B);
    var g = new THREE.CylinderGeometry(r, r, len, 28), m = new THREE.Mesh(g, mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  }
  function sphere(p, r, mat) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.position.fromArray(p); return m; }
  function axes(len, thick) {
    var g = new THREE.Group(), cols = [0xe4572e, 0x2bb673, 0x3b82f6];
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (d, i) {
      var a = new THREE.ArrowHelper(new THREE.Vector3().fromArray(d), new THREE.Vector3(), len, cols[i], len * 0.2, len * 0.1);
      [a.line, a.cone].forEach(function (o) { o.material.depthTest = false; o.material.transparent = true; o.renderOrder = 10; });
      g.add(a);
    });
    return g;
  }

  var R3 = {};   // robot scene objects
  function buildRobot() {
    world.clear();
    var r = S.robot, g = r.geo, rad = r.radius;
    var reach = r.reach, size = Math.max(reach, g.d1 + g.a2);
    // floor
    var grid = new THREE.GridHelper(Math.ceil(reach * 3 * 2) / 2 * 2, 24, 0x7a8ca3, 0xb9c4d2);
    grid.rotation.x = Math.PI / 2; grid.material.transparent = true; grid.material.opacity = 0.45; world.add(grid);
    var mBody = new THREE.MeshStandardMaterial({ color: r.color, metalness: 0.15, roughness: 0.45 });
    var mDark = new THREE.MeshStandardMaterial({ color: 0x3a4250, metalness: 0.3, roughness: 0.5 });
    var mLight = new THREE.MeshStandardMaterial({ color: 0xd9dee6, metalness: 0.2, roughness: 0.5 });
    // fixed base
    var base = cylBetween([0, 0, 0], [0, 0, Math.min(0.35 * g.d1, 0.25)], rad * 1.9, mDark); world.add(base);
    R3.frames = []; R3.axes = [];
    for (var i = 0; i <= 6; i++) {
      var f = new THREE.Group(); f.matrixAutoUpdate = false; world.add(f); R3.frames.push(f);
      var ax = axes(Math.max(0.1, size * 0.16)); f.add(ax); R3.axes.push(ax);
    }
    // links: link i lives in frame i; from O_{i-1} along z_{i-1} by d, then along x_i by a
    r.dh.forEach(function (L, k) {
      var i = k + 1, sa = Math.sin(L.alpha), ca = Math.cos(L.alpha);
      var O = [-L.a, -L.d * sa, -L.d * ca], M = [-L.a, 0, 0];
      var rr = rad * [1.3, 1.0, 0.85, 0.75, 0.65, 0.55][k];
      var mat = k === 5 ? mLight : mBody;
      if (Math.abs(L.d) > 1e-6) R3.frames[i].add(cylBetween(O, M, rr, mat));
      if (Math.abs(L.a) > 1e-6) R3.frames[i].add(cylBetween(M, [0, 0, 0], rr, mat));
      if (Math.abs(L.d) > 1e-6 && Math.abs(L.a) > 1e-6) R3.frames[i].add(sphere(M, rr, mat));
      // joint housing for joint i (axis z_{i-1}) drawn in frame i-1
      var h = rad * [1.5, 1.35, 1.15, 0.9, 0.8, 0.6][k], hl = rad * [1.2, 2.8, 2.4, 1.6, 2.0, 0.5][k];
      if (k > 0) R3.frames[k].add(cylBetween([0, 0, -hl / 2], [0, 0, hl / 2], h, k === 4 ? mDark : mBody));
    });
    // flange and tool stub
    R3.frames[6].add(cylBetween([0, 0, -0.01], [0, 0, 0.004], rad * 0.75, mDark));
    // target ghost
    R3.target = axes(Math.max(0.1, size * 0.12)); R3.target.matrixAutoUpdate = false; world.add(R3.target);
    var tm = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.45, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55 }));
    R3.target.add(tm);
    // manipulability ellipsoid
    R3.ell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, depthWrite: false }));
    R3.ell.matrixAutoUpdate = false; world.add(R3.ell);
    // TCP trail
    R3.trailN = 600; R3.trailPos = new Float32Array(R3.trailN * 3); R3.trailCount = 0;
    var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(R3.trailPos, 3)); tg.setDrawRange(0, 0);
    R3.trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xe07a00 })); R3.trail.frustumCulled = false; world.add(R3.trail);
    // labels
    $$('.ri-lab', canvasHost).forEach(function (e) { e.parentNode.removeChild(e); });
    R3.labels = [];
    for (i = 0; i <= 6; i++) { var d = document.createElement('div'); d.className = 'ri-lab'; d.textContent = '{' + i + '}'; canvasHost.appendChild(d); R3.labels.push(d); }
    orbit.target.set(reach * 0.35, 0, (g.d1 + g.a2) * 0.55); orbit.dist = size * 2.6; placeCamera();
  }

  function trailPush(p) {
    var n = R3.trailN, k = R3.trailCount;
    if (k > 0) { var j = (k - 1) * 3; if (Math.hypot(p[0] - R3.trailPos[j], p[1] - R3.trailPos[j + 1], p[2] - R3.trailPos[j + 2]) < 0.002) return; }
    if (k >= n) { R3.trailPos.copyWithin(0, 3); k = n - 1; }
    R3.trailPos[k * 3] = p[0]; R3.trailPos[k * 3 + 1] = p[1]; R3.trailPos[k * 3 + 2] = p[2];
    R3.trailCount = k + 1; R3.trail.geometry.setDrawRange(0, R3.trailCount); R3.trail.geometry.attributes.position.needsUpdate = true;
  }
  function trailClear() { R3.trailCount = 0; R3.trail.geometry.setDrawRange(0, 0); }

  function updateScene() {
    var Ts = C.fk(S.robot, S.q);
    Ts.forEach(function (T, i) { R3.frames[i].matrix.copy(mat4(T)); R3.frames[i].matrixWorldNeedsUpdate = true; R3.axes[i].visible = S.show.frames; });
    var pe = C.posOf(Ts[6]);
    if (S.show.trail) trailPush(pe);
    R3.trail.visible = S.show.trail;
    // target
    R3.target.visible = !!(S.show.target && S.target && activeTab === 'ik');
    if (S.target) { var Tt = S.target.R.map(function (row, i) { return row.concat([S.target.p[i]]); }); R3.target.matrix.copy(mat4(Tt)); }
    // ellipsoid
    R3.ell.visible = S.show.ellipsoid;
    if (S.show.ellipsoid) {
      var A = C.analyseJ(C.jacobian(S.robot, S.q, Ts)).ellipsoid, k = S.robot.reach * 0.25 / Math.max(1e-6, Math.max.apply(null, A.axes));
      var V = A.dirs, m = new THREE.Matrix4();
      m.set(V[0][0] * A.axes[0] * k, V[0][1] * A.axes[1] * k, V[0][2] * A.axes[2] * k, pe[0],
        V[1][0] * A.axes[0] * k, V[1][1] * A.axes[1] * k, V[1][2] * A.axes[2] * k, pe[1],
        V[2][0] * A.axes[0] * k, V[2][1] * A.axes[1] * k, V[2][2] * A.axes[2] * k, pe[2], 0, 0, 0, 1);
      R3.ell.matrix.copy(m); R3.ell.matrixWorldNeedsUpdate = true;
    }
    return Ts;
  }
  function placeLabels(Ts) {
    var w = canvasHost.clientWidth, h = canvasHost.clientHeight, v = new THREE.Vector3();
    R3.labels.forEach(function (d, i) {
      if (!S.show.labels || !S.show.frames) { d.style.display = 'none'; return; }
      v.set(Ts[i][0][3], Ts[i][1][3], Ts[i][2][3]).project(camera);
      if (v.z > 1) { d.style.display = 'none'; return; }
      d.style.display = 'block'; d.style.left = ((v.x + 1) / 2 * w + 6) + 'px'; d.style.top = ((1 - v.y) / 2 * h - 18) + 'px';
    });
  }

  /* ------------------------------------------------------------ panels --- */
  var activeTab = 'fk';
  $$('.ri-tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      activeTab = b.dataset.tab;
      $$('.ri-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $$('.ri-pane').forEach(function (p) { p.hidden = p.dataset.pane !== activeTab; });
      if (activeTab === 'ik' && !S.target) copyPoseToTarget();
      if (activeTab === 'dyn') drawPlots();
      refresh();
    });
  });

  // robot picker
  var pick = $('#ri-robot');
  C.ROBOTS.forEach(function (r, i) { var o = document.createElement('option'); o.value = i; o.textContent = r.vendor + ' ' + r.name + ' (' + r.cls + ')'; pick.appendChild(o); });
  pick.addEventListener('change', function () { setRobot(C.ROBOTS[+pick.value]); });

  // display toggles
  $$('.ri-toggles input').forEach(function (cb) {
    cb.checked = S.show[cb.dataset.show];
    cb.addEventListener('change', function () { S.show[cb.dataset.show] = cb.checked; if (cb.dataset.show === 'trail' && !cb.checked) trailClear(); refresh(); });
  });
  $('#ri-reset-view').addEventListener('click', function () { buildRobot(); refresh(); });
  $('#ri-clear-trail').addEventListener('click', trailClear);

  // joint sliders
  var sliderBox = $('#ri-sliders');
  function buildSliders() {
    var r = S.robot; sliderBox.innerHTML = '';
    for (var i = 0; i < 6; i++) {
      var row = document.createElement('div'); row.className = 'ri-srow';
      row.innerHTML = '<label for="ri-q' + i + '"><b style="color:' + JC[i] + '">q' + (i + 1) + '</b> <small>' + r.jointNames[i] + '</small></label>' +
        '<input type="range" id="ri-q' + i + '" min="' + (r.qmin[i] * R2D) + '" max="' + (r.qmax[i] * R2D) + '" step="0.5" value="0">' +
        '<input type="number" class="ri-num" step="1" min="' + (r.qmin[i] * R2D) + '" max="' + (r.qmax[i] * R2D) + '" value="0" aria-label="q' + (i + 1) + ' in degrees">' +
        '<span class="ri-lim">' + fmt(r.qmin[i] * R2D, 0) + '° … ' + fmt(r.qmax[i] * R2D, 0) + '°</span>';
      sliderBox.appendChild(row);
      (function (j, rng, num) {
        rng.addEventListener('input', function () { manualJoint(j, +rng.value * D); });
        num.addEventListener('change', function () { var v = Math.max(r.qmin[j], Math.min(r.qmax[j], +num.value * D)); manualJoint(j, v); });
      })(i, row.querySelector('input[type=range]'), row.querySelector('.ri-num'));
    }
  }
  function manualJoint(j, v) { stopSim(); S.anim = null; S.q[j] = v; refresh(); }
  function syncSliders() {
    for (var i = 0; i < 6; i++) {
      var rng = $('#ri-q' + i), num = rng.parentNode.querySelector('.ri-num'), deg = S.q[i] * R2D;
      if (document.activeElement !== rng) rng.value = deg;
      if (document.activeElement !== num) num.value = fmt(deg, 1);
      var out = S.q[i] < S.robot.qmin[i] - 1e-6 || S.q[i] > S.robot.qmax[i] + 1e-6;
      rng.parentNode.classList.toggle('bad', out);
    }
  }

  // presets
  function clampJ(r, j, v) { return Math.max(r.qmin[j], Math.min(r.qmax[j], v)); }
  // elbow singularity: th3 + beta = 0 or pi  -> forearm in line with the upper arm
  function elbowStretch(r) { var g = r.geo, beta = Math.atan2(g.d4, g.a3); return [0, 40 * D, clampJ(r, 2, -beta), 0, 30 * D, 0]; }
  // shoulder singularity: wrist centre on axis 1 (solve q2,q3 so that the radial distance is zero)
  function shoulderSing(r) {
    var g = r.geo, L = Math.hypot(g.a3, g.d4);
    // flange pointing straight up, wrist centre on axis 1, at heights from low to high
    for (var h = g.d1 + 0.3 * g.a2; h < g.d1 + g.a2 + L; h += 0.005) {
      var sol = C.ik(r, C.rpyToR(0, 0, 0), [0, 0, h + g.d6], Z6()).filter(function (s) { return s.inLimits; });
      if (sol.length) return sol[0].q;
    }
    return null;
  }
  $$('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = S.robot, k = b.dataset.preset, q;
      if (k === 'zero') q = Z6();
      else if (k === 'ready') q = [0, 15 * D, -15 * D, 0, 45 * D, 0];
      else if (k === 'wrist') q = [20 * D, 15 * D, -20 * D, 30 * D, 0, -30 * D];
      else if (k === 'elbow') q = elbowStretch(r);
      else if (k === 'shoulder') q = shoulderSing(r);
      else if (k === 'random') q = r.qmin.map(function (a, i) { var lo = Math.max(a, -170 * D), hi = Math.min(r.qmax[i], 170 * D); return lo + (hi - lo) * (0.15 + 0.7 * Math.random()); });
      if (!q) { note('No pose of this kind lies inside this robot\'s joint ranges.'); return; }
      stopSim(); animateTo(q, 1.0);
    });
  });
  function note(msg) { var n = $('#ri-note'); n.textContent = msg; n.hidden = !msg; clearTimeout(note.t); if (msg) note.t = setTimeout(function () { n.hidden = true; }, 5000); }

  // kinematic animation (quintic in joint space)
  function animateTo(q1, T) { S.anim = { q0: S.q.slice(), q1: q1.slice(), t0: performance.now(), T: T * 1000 }; }
  function stepAnim(now) {
    var a = S.anim; if (!a) return;
    var s = C.quintic(now - a.t0, a.T).s;
    S.q = a.q0.map(function (x, i) { return x + s * (a.q1[i] - x); });
    if (now - a.t0 >= a.T) S.anim = null;
  }

  /* ---------- forward kinematics pane ---------- */
  var fkSel = $('#ri-fk-i');
  function mtxHTML(M, dec, unitsRowCol) {
    return '<table class="ri-mtx">' + M.map(function (row, i) {
      return '<tr>' + row.map(function (v, j) { var sc = unitsRowCol && unitsRowCol(i, j); return '<td>' + fmt(sc ? v * sc : v, dec) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</table>';
  }
  function renderFK(Ts) {
    var r = S.robot, th = C.thetas(r, S.q);
    $('#ri-dh').innerHTML = '<tr><th>i</th><th>a<sub>i</sub> (mm)</th><th>α<sub>i</sub> (°)</th><th>d<sub>i</sub> (mm)</th><th>θ<sub>i</sub> = q<sub>i</sub> + offset (°)</th></tr>' +
      r.dh.map(function (L, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + fmt(L.a * 1000, 0) + '</td><td>' + fmt(L.alpha * R2D, 0) + '</td><td>' + fmt(L.d * 1000, 0) + '</td><td><b style="color:' + JC[i] + '">' + fmt(th[i] * R2D, 1) + '</b>' + (L.offset ? ' <small>(q' + (i + 1) + ' ' + (L.offset < 0 ? '−' : '+') + ' ' + fmt(Math.abs(L.offset) * R2D, 0) + ')</small>' : '') + '</td></tr>';
      }).join('');
    var i = +fkSel.value, mm = function (r_, c) { return c === 3 && r_ < 3 ? 1000 : 0; };
    $('#ri-Ai').innerHTML = mtxHTML(C.linkA(r, S.q, i - 1), 3, mm);
    $('#ri-T0i').innerHTML = mtxHTML(Ts[i], 3, mm);
    $('#ri-Ai-h').textContent = i - 1; $('#ri-Ai-h2').textContent = i; $('#ri-T0i-h').textContent = i; $('#ri-T0i-h2').textContent = i;
    var p = C.posOf(Ts[6]), R = C.rotOf(Ts[6]), rpy = C.rToRpy(R), qu = C.rToQuat(R);
    var xyz = 'X ' + fmt(p[0] * 1000, 1) + ' · Y ' + fmt(p[1] * 1000, 1) + ' · Z ' + fmt(p[2] * 1000, 1) + ' mm';
    var rows = [
      ['kuka', 'KUKA style', xyz + ' · A ' + fmt(rpy[2] * R2D, 2) + '° · B ' + fmt(rpy[1] * R2D, 2) + '° · C ' + fmt(rpy[0] * R2D, 2) + '°', 'A, B, C: rotations about Z, then the new Y, then the new X'],
      ['abb', 'ABB style', xyz + ' · q1 ' + fmt(qu[0], 4) + ' · q2 ' + fmt(qu[1], 4) + ' · q3 ' + fmt(qu[2], 4) + ' · q4 ' + fmt(qu[3], 4), 'unit quaternion, q1 is the scalar part'],
      ['fanuc', 'FANUC style', xyz + ' · W ' + fmt(rpy[0] * R2D, 2) + '° · P ' + fmt(rpy[1] * R2D, 2) + '° · R ' + fmt(rpy[2] * R2D, 2) + '°', 'W, P, R: rotations about the fixed X, Y, Z axes']
    ];
    $('#ri-pose').innerHTML = rows.map(function (x) { return '<div class="ri-pose' + (x[0] === r.poseStyle ? ' on' : '') + '"><b>' + x[1] + '</b><span>' + x[2] + '</span><small>' + x[3] + '</small></div>'; }).join('');
  }
  fkSel.addEventListener('change', refresh);

  /* ---------- inverse kinematics pane ---------- */
  var tIn = ['x', 'y', 'z', 'roll', 'pitch', 'yaw'].map(function (k) { return $('#ri-t-' + k); });
  function setTargetInputs() {
    var p = S.target.p, rpy = C.rToRpy(S.target.R);
    [p[0] * 1000, p[1] * 1000, p[2] * 1000, rpy[0] * R2D, rpy[1] * R2D, rpy[2] * R2D].forEach(function (v, i) {
      tIn[i].value = fmt(v, i < 3 ? 0 : 1); var rg = $('#ri-tr-' + i); if (rg) rg.value = v;
    });
  }
  function readTarget() {
    var v = tIn.map(function (e) { return +e.value || 0; });
    S.target = { p: [v[0] / 1000, v[1] / 1000, v[2] / 1000], R: C.rpyToR(v[3] * D, v[4] * D, v[5] * D) };
  }
  function copyPoseToTarget() { var T = C.fk(S.robot, S.q)[6]; S.target = { p: C.posOf(T), R: C.rotOf(T) }; setTargetInputs(); solveIK(); }
  function buildTargetSliders() {
    var r = S.robot, lim = [r.reach + r.geo.d6, r.reach + r.geo.d6, r.reach + r.geo.d1];
    tIn.forEach(function (inp, i) {
      var rg = $('#ri-tr-' + i);
      rg.min = i < 3 ? (i === 2 ? -0.3 * lim[2] * 1000 : -lim[i] * 1000) : -180; rg.max = i < 3 ? lim[i] * 1000 : 180; rg.step = i < 3 ? 5 : 1;
    });
  }
  tIn.forEach(function (inp, i) {
    inp.addEventListener('change', function () { readTarget(); setTargetInputs(); solveIK(); refresh(); });
    $('#ri-tr-' + i).addEventListener('input', function () { inp.value = this.value; readTarget(); solveIK(); refresh(); });
  });
  $('#ri-copy-pose').addEventListener('click', function () { copyPoseToTarget(); refresh(); });
  var follow = $('#ri-follow');
  function solveIK() {
    if (!S.target) return;
    S.sols = C.ik(S.robot, S.target.R, S.target.p, S.q);
    var tb = $('#ri-sols');
    if (!S.sols.length) {
      tb.innerHTML = '<tr><td colspan="10" class="ri-warn">The target is out of reach: no solution. The wrist centre is too far from (or too close to) the shoulder.</td></tr>';
    } else {
      tb.innerHTML = S.sols.map(function (s, k) {
        return '<tr class="' + (s.inLimits ? '' : 'out') + '"><td>' + (k + 1) + '</td><td>' + s.shoulder + '<br>' + s.elbow + '<br>' + s.wrist + '</td>' +
          s.q.map(function (x, j) { return '<td>' + fmt(x * R2D, 1) + '</td>'; }).join('') +
          '<td>' + (s.inLimits ? '<button type="button" data-go="' + k + '">Go</button>' : '<small>outside joint range</small>') + (s.singular ? '<br><small class="ri-warn">wrist singular</small>' : '') + '</td></tr>';
      }).join('');
      $$('[data-go]', tb).forEach(function (b) { b.addEventListener('click', function () { stopSim(); animateTo(S.sols[+b.dataset.go].q, 1.2); }); });
    }
    var ok = S.sols.filter(function (s) { return s.inLimits; }).length;
    $('#ri-ik-sum').textContent = S.sols.length ? S.sols.length + ' solutions found, ' + ok + ' inside the joint ranges.' : '';
    if (follow.checked && ok) { var b = closestSol(S.sols, S.q); if (b) { stopSim(); S.anim = null; S.q = b.q.slice(); } }
  }
  function closestSol(sols, q) {
    var best = null, bd = Infinity;
    sols.forEach(function (s) { if (!s.inLimits) return; var d = 0; s.q.forEach(function (x, i) { d += (x - q[i]) * (x - q[i]) * (i < 3 ? 4 : 1); }); if (d < bd) { bd = d; best = s; } });
    return best;
  }
  $('#ri-dls').addEventListener('click', function () {
    if (!S.target) return;
    var t0 = performance.now(), res = C.ikDLS(S.robot, S.target.R, S.target.p, S.q, { lambda: +$('#ri-lambda').value });
    $('#ri-dls-out').innerHTML = (res.converged ? '<b>Converged</b>' : '<b class="ri-warn">Did not converge</b>') + ' after ' + res.iterations + ' iterations (' + fmt(performance.now() - t0, 1) + ' ms), pose error ' + res.error.toExponential(1) + '.<br>q = [' + res.q.map(function (x) { return fmt(x * R2D, 1); }).join(', ') + ']°';
    S.dlsQ = res.q; $('#ri-dls-go').hidden = !res.converged;
  });
  $('#ri-dls-go').addEventListener('click', function () { if (S.dlsQ) { stopSim(); animateTo(S.dlsQ, 1.2); } });
  $('#ri-lambda').addEventListener('input', function () { $('#ri-lambda-v').textContent = this.value; });

  /* ---------- Jacobian pane ---------- */
  function renderJ(Ts) {
    var J = C.jacobian(S.robot, S.q, Ts), A = C.analyseJ(J), sg = C.singularities(S.robot, S.q);
    $('#ri-J').innerHTML = '<tr><th></th>' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<th style="color:' + JC[i - 1] + '">q' + i + '</th>'; }).join('') + '</tr>' +
      J.map(function (row, i) { return '<tr><th>' + ['v<sub>x</sub>', 'v<sub>y</sub>', 'v<sub>z</sub>', 'ω<sub>x</sub>', 'ω<sub>y</sub>', 'ω<sub>z</sub>'][i] + '</th>' + row.map(function (v) { return '<td>' + fmt(v, 3) + '</td>'; }).join('') + '</tr>'; }).join('');
    $('#ri-jdet').textContent = A.det.toExponential(3);
    $('#ri-jw').textContent = A.w.toExponential(3);
    $('#ri-jwv').textContent = fmt(A.wv, 4);
    $('#ri-jsv').textContent = A.sv.map(function (x) { return fmt(x, 3); }).join(', ');
    $('#ri-jcond').textContent = isFinite(A.cond) && A.cond < 1e6 ? fmt(A.cond, 1) : '∞ (singular)';
    [['wrist', '|sin θ5|: axes 4 and 6 line up when θ5 = 0'], ['elbow', 'forearm in line with the upper arm'], ['shoulder', 'wrist centre on axis 1']].forEach(function (x) {
      var v = sg[x[0]], el = $('#ri-sg-' + x[0]);
      el.querySelector('i').style.width = (100 * Math.min(1, v)) + '%';
      el.classList.toggle('near', v < 0.08);
      el.querySelector('em').textContent = v < 0.08 ? 'near singular' : fmt(v, 2);
    });
    return A;
  }
  $('#ri-sweep').addEventListener('click', sweepJ);
  function sweepJ() {
    var j = +$('#ri-sweep-j').value, r = S.robot, xs = [], ys = [];
    for (var k = 0; k <= 240; k++) {
      var q = S.q.slice(); q[j] = r.qmin[j] + (r.qmax[j] - r.qmin[j]) * k / 240;
      xs.push(q[j] * R2D); ys.push(C.analyseJ(C.jacobian(r, q)).w);
    }
    plot($('#ri-sweep-plot'), [{ x: xs, y: ys, color: JC[j] }], { xlabel: 'q' + (j + 1) + ' (°)', ylabel: '|det J|', mark: S.q[j] * R2D });
  }

  /* ---------- dynamics pane ---------- */
  var dynIn = {
    ctrl: $('#ri-ctrl'), wn: $('#ri-wn'), zeta: $('#ri-zeta'), pl: $('#ri-pl'), plHat: $('#ri-plhat'),
    sat: $('#ri-sat'), T: $('#ri-T'), path: $('#ri-path'), goal: $('#ri-goal'), speed: $('#ri-speed')
  };
  ['wn', 'zeta', 'pl', 'plHat', 'T'].forEach(function (k) {
    dynIn[k].addEventListener('input', function () { $('#' + dynIn[k].id + '-v').textContent = dynIn[k].value; if (k === 'pl') updateStatic(); });
  });
  function payloadOpts(est) { return { payload: +(est ? dynIn.plHat.value : dynIn.pl.value), payloadCom: [0, 0, 0.04 + S.robot.geo.d6 * 0.3] }; }
  function goalPose() {
    var r = S.robot, v = dynIn.goal.value, q;
    if (v === 'ik') {
      if (!S.target) copyPoseToTarget();
      var b = closestSol(C.ik(r, S.target.R, S.target.p, S.q), S.q); if (!b) return null; q = b.q;
    } else if (v === 'zero') q = Z6();
    else if (v === 'reach') q = [0, 70 * D, -70 * D, 0, 30 * D, 0].map(function (x, i) { return clampJ(r, i, x); });
    else if (v === 'side') q = [90 * D, 30 * D, -30 * D, 0, 60 * D, 0].map(function (x, i) { return clampJ(r, i, x); });
    else if (v === 'up') q = [0, -20 * D, -60 * D, 0, 30 * D, 0].map(function (x, i) { return clampJ(r, i, x); });
    return q;
  }
  // Build the reference trajectory sampled every dt
  function buildTraj(q0, q1, T, dt, linear) {
    var n = Math.round(T / dt) + 1, Q = [], r = S.robot, warn = '';
    if (!linear) {
      for (var k = 0; k < n; k++) {
        var s = C.quintic(k * dt, T);
        Q.push({ q: q0.map(function (x, i) { return x + s.s * (q1[i] - x); }), qd: q0.map(function (x, i) { return s.sd * (q1[i] - x); }), qdd: q0.map(function (x, i) { return s.sdd * (q1[i] - x); }) });
      }
      return { pts: Q, warn: warn };
    }
    var T0 = C.fk(r, q0)[6], T1 = C.fk(r, q1)[6], p0 = C.posOf(T0), p1 = C.posOf(T1), qa = C.rToQuat(C.rotOf(T0)), qb = C.rToQuat(C.rotOf(T1)), prev = q0.slice(), qs = [];
    for (k = 0; k < n; k++) {
      var ss = C.quintic(k * dt, T).s, p = p0.map(function (x, i) { return x + ss * (p1[i] - x); }), R = C.quatToR(C.slerp(qa, qb, ss));
      var b = closestSol(C.ik(r, R, p, prev), prev);
      if (!b) return { pts: null, warn: 'The straight line leaves the workspace or the joint ranges at ' + fmt(100 * k / n, 0) + ' % of the path. Try a joint move.' };
      qs.push(b.q); prev = b.q;
    }
    var vmax = Z6();
    for (k = 0; k < n; k++) {
      var a = qs[Math.max(0, k - 1)], c = qs[Math.min(n - 1, k + 1)], h = (Math.min(n - 1, k + 1) - Math.max(0, k - 1)) * dt;
      var qd = c.map(function (x, i) { return (x - a[i]) / h; });
      Q.push({ q: qs[k], qd: qd, qdd: Z6() });
      qd.forEach(function (v, i) { vmax[i] = Math.max(vmax[i], Math.abs(v) / r.qdmax[i]); });
    }
    for (k = 0; k < n; k++) {
      var A = Q[Math.max(0, k - 1)].qd, B = Q[Math.min(n - 1, k + 1)].qd, hh = (Math.min(n - 1, k + 1) - Math.max(0, k - 1)) * dt;
      Q[k].qdd = A.map(function (x, i) { return (B[i] - x) / hh; });
    }
    var worst = Math.max.apply(null, vmax);
    if (worst > 1) warn = 'Joint ' + (vmax.indexOf(worst) + 1) + ' would need ' + fmt(worst * 100, 0) + ' % of its rated speed on this straight line (a singularity is near the path). A real controller would slow down or stop here.';
    return { pts: Q, warn: warn };
  }
  function startSim(mode) {
    var r = S.robot, dt = 0.001, q0 = S.q.slice(), traj = null, T = +dynIn.T.value;
    S.anim = null;
    if (mode === 'move') {
      var q1 = goalPose();
      if (!q1) { note('No reachable IK solution inside the joint ranges for the IK target.'); return; }
      var tr = buildTraj(q0, q1, T, dt, dynIn.path.value === 'linear');
      if (!tr.pts) { note(tr.warn); return; }
      if (tr.warn) note(tr.warn);
      traj = tr.pts;
    }
    var Mh = C.massMatrix(r, traj ? traj[traj.length - 1].q : q0, payloadOpts(true));
    S.sim = {
      t: 0, dt: dt, x: q0.slice(), v: S.sim && mode === 'hold' ? Z6() : Z6(), traj: traj, qHold: (traj ? traj[traj.length - 1].q : q0).slice(),
      Tend: traj ? T + 1.5 : 4, ctrl: dynIn.ctrl.value, wn: +dynIn.wn.value, z: +dynIn.zeta.value,
      Mdiag: Mh.map(function (row, i) { return row[i]; }), log: { t: [], e: [[], [], [], [], [], []], tau: [[], [], [], [], [], []], q: [[], [], [], [], [], []], qr: [[], [], [], [], [], []] },
      kick: 0, running: true, sat: dynIn.sat.checked, satHits: 0, optsA: payloadOpts(false), optsM: payloadOpts(true)
    };
    $('#ri-dyn-status').textContent = 'Running…';
  }
  function stopSim() { if (S.sim) { S.sim.running = false; $('#ri-dyn-status').textContent = 'Stopped.'; } }
  function refAt(sim) {
    if (!sim.traj) return { q: sim.qHold, qd: Z6(), qdd: Z6() };
    var k = Math.min(sim.traj.length - 1, Math.round(sim.t / sim.dt));
    if (k >= sim.traj.length - 1) return { q: sim.qHold, qd: Z6(), qdd: Z6() };
    return sim.traj[k];
  }
  function control(sim, x, v, ref) {
    var r = S.robot, n = 6, tau = Z6(), wn = sim.wn, z = sim.z;
    var e = ref.q.map(function (qr, i) { return qr - x[i]; }), ed = ref.qd.map(function (w, i) { return w - v[i]; });
    if (sim.ctrl === 'off') return tau;
    if (sim.ctrl === 'ct') {
      var a = ref.qdd.map(function (acc, i) { return acc + wn * wn * e[i] + 2 * z * wn * ed[i]; });
      tau = C.rne(r, x, v, a, sim.optsM);
    } else {
      for (var i = 0; i < n; i++) tau[i] = sim.Mdiag[i] * (wn * wn * e[i] + 2 * z * wn * ed[i]);
      if (sim.ctrl === 'pdg') { var g = C.gravityTorque(r, x, sim.optsM); for (i = 0; i < n; i++) tau[i] += g[i]; }
    }
    return tau;
  }
  function simStep(sim) {
    var r = S.robot, ref = refAt(sim), x = sim.x, v = sim.v;
    var tau = control(sim, x, v, ref);
    if (sim.sat) tau = tau.map(function (t, i) { var m = r.taumax[i]; if (Math.abs(t) > m) { sim.satHits++; return Math.sign(t) * m; } return t; });
    var tauA = tau.slice(); if (sim.kick > 0) { tauA[1] += 0.35 * r.taumax[1]; tauA[2] += 0.35 * r.taumax[2]; sim.kick -= sim.dt; }
    // RK4 with the torque held over the step (zero-order hold, 1 kHz)
    var f = function (xx, vv) { return C.forwardDyn(r, xx, vv, tauA, sim.optsA); }, dt = sim.dt;
    var a1 = f(x, v), x2 = x.map(function (y, i) { return y + dt / 2 * v[i]; }), v2 = v.map(function (y, i) { return y + dt / 2 * a1[i]; });
    var a2 = f(x2, v2), x3 = x.map(function (y, i) { return y + dt / 2 * v2[i]; }), v3 = v.map(function (y, i) { return y + dt / 2 * a2[i]; });
    var a3 = f(x3, v3), x4 = x.map(function (y, i) { return y + dt * v3[i]; }), v4 = v.map(function (y, i) { return y + dt * a3[i]; });
    var a4 = f(x4, v4);
    sim.x = x.map(function (y, i) { return y + dt / 6 * (v[i] + 2 * v2[i] + 2 * v3[i] + v4[i]); });
    sim.v = v.map(function (y, i) { return y + dt / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]); });
    // mechanical end stops
    for (var i = 0; i < 6; i++) {
      if (sim.x[i] < r.qmin[i]) { sim.x[i] = r.qmin[i]; if (sim.v[i] < 0) sim.v[i] = 0; }
      if (sim.x[i] > r.qmax[i]) { sim.x[i] = r.qmax[i]; if (sim.v[i] > 0) sim.v[i] = 0; }
    }
    sim.t += dt;
    var k = Math.round(sim.t / dt);
    if (k % 5 === 0) {
      var L = sim.log; L.t.push(sim.t);
      for (i = 0; i < 6; i++) { L.e[i].push((ref.q[i] - sim.x[i]) * R2D); L.tau[i].push(tau[i]); L.q[i].push(sim.x[i] * R2D); L.qr[i].push(ref.q[i] * R2D); }
    }
  }
  $('#ri-run').addEventListener('click', function () { startSim('move'); });
  $('#ri-hold').addEventListener('click', function () { startSim('hold'); });
  $('#ri-stop').addEventListener('click', stopSim);
  $('#ri-kick').addEventListener('click', function () { if (!S.sim || !S.sim.running) startSim('hold'); S.sim.kick = 0.1; S.sim.Tend = Math.max(S.sim.Tend, S.sim.t + 3); });
  $('#ri-plot-j').addEventListener('change', drawPlots);

  function updateStatic() {
    var r = S.robot, g = C.gravityTorque(r, S.q, payloadOpts(false)), M = C.massMatrix(r, S.q, payloadOpts(false));
    $('#ri-grav').innerHTML = g.map(function (t, i) {
      var pc = Math.min(100, 100 * Math.abs(t) / r.taumax[i]);
      return '<div class="ri-bar"><span style="color:' + JC[i] + '">' + (i + 1) + '</span><b><i style="width:' + pc + '%;background:' + JC[i] + '"></i></b><em>' + fmt(t, 1) + ' N·m</em></div>';
    }).join('');
    $('#ri-M').innerHTML = mtxHTML(M, 3);
  }
  function drawPlots() {
    var sim = S.sim; if (!sim) { ['#ri-p-e', '#ri-p-tau', '#ri-p-q'].forEach(function (s) { plot($(s), [], {}); }); return; }
    var L = sim.log, r = S.robot, j = +$('#ri-plot-j').value;
    plot($('#ri-p-e'), L.e.map(function (y, i) { return { x: L.t, y: y, color: JC[i] }; }), { ylabel: 'error (°)', xlabel: 't (s)', xmax: sim.Tend });
    plot($('#ri-p-tau'), L.tau.map(function (y, i) { return { x: L.t, y: y.map(function (v) { return 100 * v / r.taumax[i]; }), color: JC[i] }; }), { ylabel: 'τ (% of approx. max)', xlabel: 't (s)', xmax: sim.Tend });
    plot($('#ri-p-q'), [{ x: L.t, y: L.qr[j], color: '#8a96a8', dash: true }, { x: L.t, y: L.q[j], color: JC[j] }], { ylabel: 'q' + (j + 1) + ' (°)', xlabel: 't (s)', xmax: sim.Tend });
    // summary table
    var n = L.t.length; if (!n) return;
    $('#ri-dyn-tab').innerHTML = '<tr><th>Joint</th><th>max |e| (°)</th><th>final e (°)</th><th>peak |τ| (N·m)</th></tr>' + [0, 1, 2, 3, 4, 5].map(function (i) {
      var me = 0, mt = 0; for (var k = 0; k < n; k++) { me = Math.max(me, Math.abs(L.e[i][k])); mt = Math.max(mt, Math.abs(L.tau[i][k])); }
      return '<tr><td style="color:' + JC[i] + '"><b>' + (i + 1) + '</b></td><td>' + fmt(me, 3) + '</td><td>' + fmt(L.e[i][n - 1], 3) + '</td><td>' + fmt(mt, 1) + '</td></tr>';
    }).join('');
  }

  /* ------------------------------------------------------------ plot helper --- */
  function plot(cv, series, o) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 400, H = cv.clientHeight || 180;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    var cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--muted').trim() || '#556', line = cs.getPropertyValue('--line').trim() || '#ddd';
    var l = 52, rgt = 10, t = 10, b = 28, pw = W - l - rgt, ph = H - t - b;
    var xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
    series.forEach(function (s) { s.x.forEach(function (v) { if (v < xmin) xmin = v; if (v > xmax) xmax = v; }); s.y.forEach(function (v) { if (isFinite(v)) { if (v < ymin) ymin = v; if (v > ymax) ymax = v; } }); });
    if (!isFinite(xmin)) { xmin = 0; xmax = 1; ymin = -1; ymax = 1; }
    if (o.xmax) { xmin = 0; xmax = Math.max(xmax, o.xmax); }
    if (ymax - ymin < 1e-9) { ymax += 1; ymin -= 1; }
    var pad = (ymax - ymin) * 0.08; ymin -= pad; ymax += pad;
    var X = function (v) { return l + (v - xmin) / (xmax - xmin) * pw; }, Y = function (v) { return t + (ymax - v) / (ymax - ymin) * ph; };
    c.font = '11px Inter, system-ui, sans-serif'; c.fillStyle = ink; c.strokeStyle = line; c.lineWidth = 1;
    nice(ymin, ymax, 5).forEach(function (v) { c.beginPath(); c.moveTo(l, Y(v)); c.lineTo(l + pw, Y(v)); c.stroke(); c.textAlign = 'right'; c.fillText(+v.toPrecision(4), l - 5, Y(v) + 4); });
    nice(xmin, xmax, 6).forEach(function (v) { c.textAlign = 'center'; c.fillText(+v.toPrecision(4), X(v), H - b + 15); });
    c.strokeRect(l, t, pw, ph);
    if (ymin < 0 && ymax > 0) { c.strokeStyle = ink; c.globalAlpha = 0.4; c.beginPath(); c.moveTo(l, Y(0)); c.lineTo(l + pw, Y(0)); c.stroke(); c.globalAlpha = 1; }
    if (o.mark !== undefined) { c.strokeStyle = '#e07a00'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(o.mark), t); c.lineTo(X(o.mark), t + ph); c.stroke(); c.setLineDash([]); }
    series.forEach(function (s) {
      c.strokeStyle = s.color; c.lineWidth = 1.6; c.setLineDash(s.dash ? [5, 4] : []); c.beginPath();
      for (var k = 0; k < s.x.length; k++) { var px = X(s.x[k]), py = Y(s.y[k]); if (k) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke(); c.setLineDash([]);
    });
    c.fillStyle = ink; c.textAlign = 'left'; if (o.ylabel) c.fillText(o.ylabel, l + 6, t + 13); if (o.xlabel) { c.textAlign = 'right'; c.fillText(o.xlabel, l + pw - 4, t + ph - 6); }
  }
  function nice(a, b, n) {
    var step = Math.pow(10, Math.floor(Math.log10((b - a) / n))), err = (b - a) / n / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var out = []; for (var v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
    return out;
  }

  /* ------------------------------------------------------------ robot info --- */
  function renderInfo() {
    var r = S.robot;
    $('#ri-info').innerHTML = '<h4>' + r.vendor + ' ' + r.name + '</h4><p>' + r.cls + ' · reach ≈ ' + Math.round(r.reach * 1000) + ' mm · mass ≈ ' + r.mass + ' kg.</p>' +
      '<table class="ri-tab"><tr><th>Joint</th><th>range used (°)</th><th>max speed (°/s)</th><th>link mass (kg)</th><th>τ limit used (N·m)</th></tr>' +
      r.dh.map(function (_, i) { return '<tr><td>' + r.jointNames[i] + '</td><td>' + fmt(r.qmin[i] * R2D, 0) + ' … ' + fmt(r.qmax[i] * R2D, 0) + '</td><td>' + fmt(r.qdmax[i] * R2D, 0) + '</td><td>' + fmt(r.links[i].m, 2) + '</td><td>' + r.taumax[i] + '</td></tr>'; }).join('') + '</table>' +
      '<p class="ri-small"><b>Zero pose and pendant angles.</b> ' + r.notes + '</p>';
  }

  /* ------------------------------------------------------------ main loop --- */
  function setRobot(r) {
    S.robot = r; S.q = Z6(); S.sim = null; S.anim = null; S.target = null; S.sols = [];
    buildRobot(); buildSliders(); buildTargetSliders(); renderInfo(); trailClear();
    if (activeTab === 'ik') copyPoseToTarget();
    $('#ri-dyn-tab').innerHTML = ''; $('#ri-dyn-status').textContent = '';
    dynIn.pl.max = Math.round(r.payload * 1.5); dynIn.plHat.max = dynIn.pl.max;
    dynIn.pl.value = 0; dynIn.plHat.value = 0; $('#ri-pl-v').textContent = 0; $('#ri-plhat-v').textContent = 0;
    drawPlots(); refresh();
  }
  var dirty = true;
  function refresh() { dirty = true; }
  var lastPlot = 0, lastT = performance.now();
  function loop(now) {
    var dtw = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (S.anim) { stepAnim(now); dirty = true; }
    var sim = S.sim;
    if (sim && sim.running) {
      var steps = Math.max(1, Math.round(dtw * (+dynIn.speed.value) / sim.dt));
      for (var k = 0; k < Math.min(steps, 60) && sim.t < sim.Tend; k++) simStep(sim);
      S.q = sim.x.slice(); dirty = true;
      if (sim.t >= sim.Tend) {
        sim.running = false;
        $('#ri-dyn-status').textContent = 'Done (' + fmt(sim.t, 2) + ' s simulated)' + (sim.satHits ? '; torque limit reached ' + sim.satHits + ' times' : '') + '.';
        drawPlots();
      }
      if (now - lastPlot > 120 && activeTab === 'dyn') { drawPlots(); lastPlot = now; }
    }
    if (dirty) {
      var Ts = updateScene(); syncSliders();
      if (activeTab === 'fk') renderFK(Ts);
      if (activeTab === 'jac') renderJ(Ts);
      if (activeTab === 'dyn') updateStatic();
      $('#ri-tcp').textContent = 'TCP  x ' + fmt(Ts[6][0][3] * 1000, 0) + '  y ' + fmt(Ts[6][1][3] * 1000, 0) + '  z ' + fmt(Ts[6][2][3] * 1000, 0) + ' mm';
      var sg = C.singularities(S.robot, S.q), names = [];
      if (sg.wrist < 0.05) names.push('wrist'); if (sg.elbow < 0.05) names.push('elbow'); if (sg.shoulder < 0.05) names.push('shoulder');
      var badge = $('#ri-sing'); badge.hidden = !names.length; badge.textContent = 'Near ' + names.join(' + ') + ' singularity';
      dirty = false;
    }
    if (R3.frames) placeLabels(C.fk(S.robot, S.q));
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  // start
  new ResizeObserver(function () { resize(); drawPlots(); }).observe(canvasHost);
  resize();
  setRobot(C.ROBOTS[0]);
  requestAnimationFrame(loop);
  window.RoboUI = { S: S, startSim: startSim, setRobot: setRobot, copyPoseToTarget: copyPoseToTarget };
})();
