/* Robotics Interactive: maths core (no drawing).
 * Forward and inverse kinematics, geometric Jacobian, recursive Newton-Euler
 * dynamics and forward dynamics for 6-axis industrial arms described with
 * standard (distal) Denavit-Hartenberg parameters.
 *
 * Units: metres, radians, kilograms, seconds, newton-metres.
 * Joint variable q_i is measured from this page's zero pose (upper arm
 * vertical, forearm horizontal, wrist straight): theta_i = q_i + offset_i.
 *
 * All robot data below are APPROXIMATE teaching values taken or estimated from
 * public datasheets and the literature. They are not manufacturer data and must
 * not be used to program a real robot.
 * Full guide: HOW-TO-ADD-TEACHING-CONTENT.md, section 28.
 */
(function (root) {
  'use strict';
  var D = Math.PI / 180;

  /* ------------------------------------------------------------ robots --- */
  // Every model has the same structure: a1, d1 (shoulder), a2 (upper arm),
  // a3 (elbow offset), d4 (forearm to wrist centre), d6 (wrist centre to flange).
  // alpha = [-90, 0, -90, 90, -90, 0] deg, offset on joint 2 = -90 deg.
  function makeRobot(o) {
    var a1 = o.a1, d1 = o.d1, a2 = o.a2, a3 = o.a3, d4 = o.d4, d6 = o.d6;
    var r = {
      id: o.id, name: o.name, vendor: o.vendor, cls: o.cls, payload: o.payload,
      reach: o.reach, mass: o.mass, color: o.color, radius: o.radius,
      jointNames: o.jointNames, poseStyle: o.poseStyle, notes: o.notes,
      geo: { a1: a1, d1: d1, a2: a2, a3: a3, d4: d4, d6: d6 },
      dh: [
        { a: a1, alpha: -90 * D, d: d1, offset: 0 },
        { a: a2, alpha: 0, d: 0, offset: -90 * D },
        { a: a3, alpha: -90 * D, d: 0, offset: 0 },
        { a: 0, alpha: 90 * D, d: d4, offset: 0 },
        { a: 0, alpha: -90 * D, d: 0, offset: 0 },
        { a: 0, alpha: 0, d: d6, offset: 0 }
      ],
      qmin: o.limits.map(function (l) { return l[0] * D; }),
      qmax: o.limits.map(function (l) { return l[1] * D; }),
      qdmax: o.speeds.map(function (s) { return s * D; }),
      taumax: o.taumax,
      Jm: o.Jm, B: o.B
    };
    // Link inertial data (approximate). Each link is a solid cylinder of mass m,
    // radius rad and length len along axis ax, centred at com (frame i coords).
    var m = o.masses, R0 = o.radius;
    r.links = [
      { m: m[0], com: [-a1 / 2, 0.30 * d1, 0], ax: 1, len: d1 * 0.6, rad: R0 * 1.6 },
      { m: m[1], com: [-a2 / 2, 0, R0 * 0.3], ax: 0, len: a2, rad: R0 * 1.1 },
      { m: m[2], com: [0, 0, 0.30 * d4], ax: 2, len: d4 * 0.8, rad: R0 * 0.9 },
      { m: m[3], com: [0, -0.12 * d4, 0], ax: 1, len: 0.3 * d4, rad: R0 * 0.7 },
      { m: m[4], com: [0, 0, 0.25 * d6], ax: 2, len: d6, rad: R0 * 0.6 },
      { m: m[5], com: [0, 0, -0.15 * d6], ax: 2, len: 0.3 * d6, rad: R0 * 0.5 }
    ];
    r.links.forEach(function (L) { L.I = cylInertia(L.m, L.rad, L.len, L.ax); });
    return r;
  }

  function cylInertia(m, rad, len, ax) {
    var Ia = 0.5 * m * rad * rad, It = m * (3 * rad * rad + len * len) / 12;
    var I = [It, It, It]; I[ax] = Ia;
    return [[I[0], 0, 0], [0, I[1], 0], [0, 0, I[2]]];
  }

  var ROBOTS = [
    makeRobot({
      id: 'kuka', vendor: 'KUKA', name: 'KR 16-2 class', cls: 'Medium payload, 16 kg',
      a1: 0.260, d1: 0.675, a2: 0.680, a3: -0.035, d4: 0.670, d6: 0.115,
      // ranges converted from the datasheet's A1..A6 to this page's zero pose (approx.)
      limits: [[-185, 185], [-65, 125], [-210, 64], [-350, 350], [-130, 130], [-350, 350]],
      speeds: [156, 156, 156, 330, 330, 615],
      payload: 16, reach: 1.611, mass: 235,
      masses: [70, 45, 40, 12, 4, 1],
      radius: 0.11, color: 0x4f7cac,
      taumax: [1800, 2200, 900, 160, 160, 90],
      Jm: [8.0, 8.0, 4.0, 0.6, 0.6, 0.3], B: [20, 20, 12, 3, 3, 1.5],
      jointNames: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], poseStyle: 'kuka',
      notes: 'KUKA pendant zero: A2 = 0 is the upper arm horizontal, so this page\'s zero pose is roughly A2 = -90 deg, A3 = +90 deg. KUKA also counts A1 clockwise seen from above.'
    }),
    makeRobot({
      id: 'abb', vendor: 'ABB', name: 'IRB 120 class', cls: 'Small payload, 3 kg',
      a1: 0.0, d1: 0.290, a2: 0.270, a3: 0.070, d4: 0.302, d6: 0.072,
      limits: [[-165, 165], [-110, 110], [-110, 70], [-160, 160], [-120, 120], [-400, 400]],
      speeds: [250, 250, 250, 320, 320, 420],
      payload: 3, reach: 0.580, mass: 25,
      masses: [3.07, 3.91, 2.94, 1.33, 0.55, 0.14],
      radius: 0.045, color: 0x2a9d8f,
      taumax: [45, 60, 30, 8, 8, 4],
      Jm: [0.25, 0.25, 0.12, 0.02, 0.02, 0.01], B: [1.2, 1.2, 0.6, 0.12, 0.12, 0.06],
      jointNames: ['Axis 1', 'Axis 2', 'Axis 3', 'Axis 4', 'Axis 5', 'Axis 6'], poseStyle: 'abb',
      notes: 'ABB\'s calibration position matches this page\'s zero pose (upper arm vertical, forearm horizontal), so the axis angles here are close to the controller\'s.'
    }),
    makeRobot({
      id: 'fanuc', vendor: 'FANUC', name: 'LR Mate 200iD class', cls: 'Small payload, 7 kg',
      a1: 0.050, d1: 0.330, a2: 0.330, a3: 0.035, d4: 0.335, d6: 0.080,
      limits: [[-170, 170], [-100, 145], [-150, 75], [-190, 190], [-125, 125], [-360, 360]],
      speeds: [450, 380, 520, 550, 545, 1000],
      payload: 7, reach: 0.717, mass: 25,
      masses: [4.0, 4.5, 3.5, 1.5, 0.6, 0.15],
      radius: 0.05, color: 0xc77d2e,
      taumax: [60, 80, 40, 12, 12, 6],
      Jm: [0.3, 0.3, 0.15, 0.03, 0.03, 0.015], B: [1.5, 1.5, 0.8, 0.15, 0.15, 0.08],
      jointNames: ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'], poseStyle: 'fanuc',
      notes: 'FANUC measures J3 from the horizontal (the J2/J3 interaction), so the pendant J3 is roughly -(q2 + q3) in this page\'s angles. This page uses the plain DH angles.'
    })
  ];

  /* ------------------------------------------------------------ linear algebra --- */
  function I4() { return [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]; }
  function mul4(A, B) {
    var C = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var s = 0; for (var k = 0; k < 4; k++) s += A[i][k] * B[k][j]; C[i][j] = s;
    }
    return C;
  }
  function mul3(A, B) {
    var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++)
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    return C;
  }
  function mv3(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
  function mtv3(A, v) { return [A[0][0] * v[0] + A[1][0] * v[1] + A[2][0] * v[2], A[0][1] * v[0] + A[1][1] * v[1] + A[2][1] * v[2], A[0][2] * v[0] + A[1][2] * v[1] + A[2][2] * v[2]]; }
  function tr3(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function rotOf(T) { return [[T[0][0], T[0][1], T[0][2]], [T[1][0], T[1][1], T[1][2]], [T[2][0], T[2][1], T[2][2]]]; }
  function posOf(T) { return [T[0][3], T[1][3], T[2][3]]; }
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  // Solve A x = b (n x n) by Gaussian elimination with partial pivoting.
  function solve(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.slice().concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      var piv = M[c][c]; if (Math.abs(piv) < 1e-14) piv = 1e-14;
      for (r = c + 1; r < n; r++) { var f = M[r][c] / piv; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = M[i][n]; for (var j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / (Math.abs(M[i][i]) < 1e-14 ? 1e-14 : M[i][i]); }
    return x;
  }
  function det(A) {
    var n = A.length, M = A.map(function (r) { return r.slice(); }), d = 1;
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-300) return 0;
      if (p !== c) { var t = M[c]; M[c] = M[p]; M[p] = t; d = -d; }
      d *= M[c][c];
      for (r = c + 1; r < n; r++) { var f = M[r][c] / M[c][c]; for (var k = c; k < n; k++) M[r][k] -= f * M[c][k]; }
    }
    return d;
  }
  // Eigen-decomposition of a symmetric matrix (cyclic Jacobi). Returns {values, vectors(columns)}.
  function symEig(S) {
    var n = S.length, A = S.map(function (r) { return r.slice(); }), V = [];
    for (var i = 0; i < n; i++) { V.push(new Array(n).fill(0)); V[i][i] = 1; }
    for (var sweep = 0; sweep < 60; sweep++) {
      var off = 0; for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-22) break;
      for (var p = 0; p < n; p++) for (var q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        var th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        var t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        var c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (var k = 0; k < n; k++) { var akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (k = 0; k < n; k++) { var apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (k = 0; k < n; k++) { var vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    return { values: A.map(function (r, i) { return r[i]; }), vectors: V };
  }

  /* ------------------------------------------------------------ kinematics --- */
  function dhA(a, alpha, d, th) {
    var ct = Math.cos(th), st = Math.sin(th), ca = Math.cos(alpha), sa = Math.sin(alpha);
    return [[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1]];
  }
  function thetas(robot, q) { return robot.dh.map(function (L, i) { return q[i] + L.offset; }); }
  // Returns [T00, T01, ..., T06] (base to each DH frame).
  function fk(robot, q, tool) {
    var T = I4(), out = [T];
    for (var i = 0; i < 6; i++) {
      var L = robot.dh[i];
      T = mul4(T, dhA(L.a, L.alpha, L.d, q[i] + L.offset));
      out.push(T);
    }
    if (tool) out.push(mul4(T, tool));
    return out;
  }
  function linkA(robot, q, i) { var L = robot.dh[i]; return dhA(L.a, L.alpha, L.d, q[i] + L.offset); }

  // Geometric Jacobian (6x6) of the flange (or of the point T[last]) in the base frame.
  // Rows 0-2: linear velocity, rows 3-5: angular velocity.
  function jacobian(robot, q, Ts) {
    Ts = Ts || fk(robot, q);
    var pe = posOf(Ts[Ts.length - 1]), J = [[], [], [], [], [], []];
    for (var i = 0; i < 6; i++) {
      var T = Ts[i], z = [T[0][2], T[1][2], T[2][2]], p = posOf(T);
      var v = cross(z, sub(pe, p));
      J[0][i] = v[0]; J[1][i] = v[1]; J[2][i] = v[2]; J[3][i] = z[0]; J[4][i] = z[1]; J[5][i] = z[2];
    }
    return J;
  }
  function analyseJ(J) {
    var JT = J[0].map(function (_, c) { return J.map(function (r) { return r[c]; }); });
    var JTJ = JT.map(function (r) { return JT.map(function (c) { var s = 0; for (var k = 0; k < 6; k++) s += r[k] * c[k]; return s; }); });
    var e = symEig(JTJ).values.map(function (v) { return Math.sqrt(Math.max(0, v)); }).sort(function (a, b) { return b - a; });
    var Jv = J.slice(0, 3);
    var JvJvT = Jv.map(function (r) { return Jv.map(function (c) { var s = 0; for (var k = 0; k < 6; k++) s += r[k] * c[k]; return s; }); });
    var ev = symEig(JvJvT);
    return {
      det: det(J), w: Math.abs(det(J)), sv: e, cond: e[5] > 1e-12 ? e[0] / e[5] : Infinity,
      wv: Math.sqrt(Math.max(0, det(JvJvT))), ellipsoid: { axes: ev.values.map(function (v) { return Math.sqrt(Math.max(0, v)); }), dirs: ev.vectors }
    };
  }
  // Which singularity is near? Returns measures in [0,1] (0 = singular).
  function singularities(robot, q) {
    var g = robot.geo, th = thetas(robot, q);
    var Ts = fk(robot, q), pc = posOf(Ts[4]);
    var L = Math.hypot(g.a3, g.d4), beta = Math.atan2(g.d4, g.a3);
    return {
      wrist: Math.abs(Math.sin(th[4])),
      elbow: Math.abs(Math.sin(th[2] + beta)),
      shoulder: Math.min(1, Math.hypot(pc[0], pc[1]) / (0.25 * (g.a2 + L)))
    };
  }

  // Rotations and pose formats
  function rpyToR(roll, pitch, yaw) { // R = Rz(yaw) Ry(pitch) Rx(roll)
    var cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr], [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr], [-sp, cp * sr, cp * cr]];
  }
  function rToRpy(R) {
    var pitch = Math.atan2(-R[2][0], Math.hypot(R[0][0], R[1][0])), roll, yaw;
    if (Math.abs(Math.cos(pitch)) < 1e-9) { yaw = 0; roll = Math.atan2(R[0][1], R[1][1]) * (pitch > 0 ? 1 : -1); }
    else { roll = Math.atan2(R[2][1], R[2][2]); yaw = Math.atan2(R[1][0], R[0][0]); }
    return [roll, pitch, yaw];
  }
  function rToQuat(R) { // [w, x, y, z]
    var t = R[0][0] + R[1][1] + R[2][2], w, x, y, z, s;
    if (t > 0) { s = 0.5 / Math.sqrt(t + 1); w = 0.25 / s; x = (R[2][1] - R[1][2]) * s; y = (R[0][2] - R[2][0]) * s; z = (R[1][0] - R[0][1]) * s; }
    else if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) { s = 2 * Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]); w = (R[2][1] - R[1][2]) / s; x = 0.25 * s; y = (R[0][1] + R[1][0]) / s; z = (R[0][2] + R[2][0]) / s; }
    else if (R[1][1] > R[2][2]) { s = 2 * Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]); w = (R[0][2] - R[2][0]) / s; x = (R[0][1] + R[1][0]) / s; y = 0.25 * s; z = (R[1][2] + R[2][1]) / s; }
    else { s = 2 * Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]); w = (R[1][0] - R[0][1]) / s; x = (R[0][2] + R[2][0]) / s; y = (R[1][2] + R[2][1]) / s; z = 0.25 * s; }
    if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
    return [w, x, y, z];
  }
  function quatToR(qq) {
    var w = qq[0], x = qq[1], y = qq[2], z = qq[3];
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  }
  function slerp(a, b, t) {
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = b.map(function (v) { return -v; }); d = -d; }
    if (d > 0.9995) { var r = a.map(function (v, i) { return v + t * (b[i] - v); }); var n = Math.hypot.apply(null, r); return r.map(function (v) { return v / n; }); }
    var th = Math.acos(d), s = Math.sin(th);
    return a.map(function (v, i) { return (Math.sin((1 - t) * th) * v + Math.sin(t * th) * b[i]) / s; });
  }

  // Closed-form inverse kinematics for the flange pose (R, p).
  // Returns up to 8 solutions: {q, shoulder:'front'|'back', elbow:'up'|'down', wrist:'no flip'|'flip', inLimits, singular}
  function ik(robot, R, p, qref) {
    var g = robot.geo, sols = [];
    var z = [R[0][2], R[1][2], R[2][2]];
    var pc = sub(p, scl(z, g.d6));
    var rho = Math.hypot(pc[0], pc[1]);
    var L = Math.hypot(g.a3, g.d4), beta = Math.atan2(g.d4, g.a3);
    var th1s = rho < 1e-9 ? [qref ? qref[0] : 0, (qref ? qref[0] : 0) + Math.PI] : [Math.atan2(pc[1], pc[0]), Math.atan2(pc[1], pc[0]) + Math.PI];
    for (var s1 = 0; s1 < 2; s1++) {
      var th1 = th1s[s1];
      var u = (s1 === 0 ? rho : -rho) - g.a1, v = -(pc[2] - g.d1);
      var c = (u * u + v * v - g.a2 * g.a2 - L * L) / (2 * g.a2 * L);
      if (c > 1 + 1e-9 || c < -1 - 1e-9) continue;
      c = Math.max(-1, Math.min(1, c));
      for (var s3 = 0; s3 < 2; s3++) {
        var phi = (s3 === 0 ? 1 : -1) * Math.acos(c);    // phi = th3 + beta
        var th2 = Math.atan2(v, u) - Math.atan2(L * Math.sin(phi), g.a2 + L * Math.cos(phi));
        var th3 = phi - beta;
        var q = [th1, th2 + 90 * D, th3, 0, 0, 0];
        var T3 = fk(robot, q)[3];
        var R36 = mul3(tr3(rotOf(T3)), R);
        var c5 = Math.max(-1, Math.min(1, R36[2][2]));
        var s5a = Math.hypot(R36[0][2], R36[1][2]);
        for (var s5 = 0; s5 < 2; s5++) {
          var th4, th5, th6;
          if (s5a < 1e-7) {
            th4 = qref ? qref[3] : 0; th5 = c5 > 0 ? 0 : Math.PI;
            if (c5 > 0) th6 = Math.atan2(R36[1][0], R36[0][0]) - th4;
            else th6 = th4 - Math.atan2(-R36[1][0], -R36[0][0]);
            if (s5 === 1) { th4 += Math.PI; th6 += Math.PI; th5 = -th5; }
          } else if (s5 === 0) {
            th5 = Math.atan2(s5a, c5); th4 = Math.atan2(-R36[1][2], -R36[0][2]); th6 = Math.atan2(-R36[2][1], R36[2][0]);
          } else {
            th5 = Math.atan2(-s5a, c5); th4 = Math.atan2(R36[1][2], R36[0][2]); th6 = Math.atan2(R36[2][1], -R36[2][0]);
          }
          var qq = [wrap(th1), wrap(q[1]), wrap(th3), wrap(th4), wrap(th5), wrap(th6)];
          // use the turn of the multi-turn axes nearest the reference
          if (qref) [3, 5].forEach(function (j) {
            while (qq[j] - qref[j] > Math.PI && qq[j] - 2 * Math.PI >= robot.qmin[j]) qq[j] -= 2 * Math.PI;
            while (qref[j] - qq[j] > Math.PI && qq[j] + 2 * Math.PI <= robot.qmax[j]) qq[j] += 2 * Math.PI;
          });
          var inL = qq.every(function (x, j) { return x >= robot.qmin[j] - 1e-9 && x <= robot.qmax[j] + 1e-9; });
          if (!inL) { // try the other turn on axes 1, 4, 6 and the wrapped forms of axes 2, 3
            qq = qq.map(function (x, j) {
              if (x < robot.qmin[j] && x + 2 * Math.PI <= robot.qmax[j]) return x + 2 * Math.PI;
              if (x > robot.qmax[j] && x - 2 * Math.PI >= robot.qmin[j]) return x - 2 * Math.PI;
              return x;
            });
            inL = qq.every(function (x, j) { return x >= robot.qmin[j] - 1e-9 && x <= robot.qmax[j] + 1e-9; });
          }
          sols.push({
            q: qq, shoulder: s1 === 0 ? 'front' : 'back', elbow: elbowUp(robot, qq) ? 'up' : 'down',
            wrist: s5 === 0 ? 'no flip' : 'flip', inLimits: inL, singular: s5a < 1e-3
          });
        }
      }
    }
    return sols;
  }
  // Elbow above the straight line from the shoulder to the wrist centre?
  function elbowUp(robot, q) {
    var Ts = fk(robot, q), sh = posOf(Ts[1]), el = posOf(Ts[2]), wc = posOf(Ts[4]);
    var sw = sub(wc, sh), se = sub(el, sh), t = dot(se, sw) / Math.max(1e-12, dot(sw, sw));
    return el[2] - (sh[2] + t * sw[2]) >= 0;
  }
  // Damped least-squares numerical IK, from q0 toward pose (R, p).
  function ikDLS(robot, R, p, q0, opts) {
    opts = opts || {};
    var q = q0.slice(), lam = opts.lambda || 0.05, it, err = 1;
    for (it = 0; it < (opts.maxIter || 200); it++) {
      var Ts = fk(robot, q), T = Ts[6];
      var ep = sub(p, posOf(T)), Rc = rotOf(T);
      // orientation error: 0.5 * sum(cross(Rc_i, Rd_i))
      var eo = [0, 0, 0];
      for (var k = 0; k < 3; k++) eo = add(eo, cross([Rc[0][k], Rc[1][k], Rc[2][k]], [R[0][k], R[1][k], R[2][k]]));
      eo = scl(eo, 0.5);
      var e = ep.concat(eo); err = Math.hypot.apply(null, e);
      if (norm(ep) < 1e-6 && norm(eo) < 1e-6) break;
      var J = jacobian(robot, q, Ts);
      // dq = J^T (J J^T + lam^2 I)^-1 e
      var JJT = J.map(function (r) { return J.map(function (c) { var s = 0; for (var k2 = 0; k2 < 6; k2++) s += r[k2] * c[k2]; return s; }); });
      for (k = 0; k < 6; k++) JJT[k][k] += lam * lam;
      var y = solve(JJT, e);
      for (var j = 0; j < 6; j++) { var s = 0; for (k = 0; k < 6; k++) s += J[k][j] * y[k]; q[j] = Math.max(robot.qmin[j], Math.min(robot.qmax[j], q[j] + s)); }
    }
    return { q: q, iterations: it, error: err, converged: err < 1e-5 };
  }

  /* ------------------------------------------------------------ dynamics --- */
  // Recursive Newton-Euler (standard DH, distal frames), as in Luh, Walker and Paul (1980).
  // Returns joint torques for q, qd, qdd. grav = gravity acceleration magnitude (m/s^2).
  // opts.payload: kg point mass at opts.payloadCom (frame 6). opts.noMotor: skip armature and friction.
  function rne(robot, q, qd, qdd, opts) {
    opts = opts || {};
    var grav = opts.grav === undefined ? 9.81 : opts.grav;
    var n = 6, z0 = [0, 0, 1];
    var w = [0, 0, 0], wd = [0, 0, 0], vd = [0, 0, grav];   // base acceleration = -g
    var Rs = [], ps = [], F = [], N = [], links = linksWithPayload(robot, opts.payload || 0, opts.payloadCom);
    for (var i = 0; i < n; i++) {
      var L = robot.dh[i], A = dhA(L.a, L.alpha, L.d, q[i] + L.offset), R = rotOf(A);
      var pstar = [L.a, L.d * Math.sin(L.alpha), L.d * Math.cos(L.alpha)];
      Rs.push(R); ps.push(pstar);
      var wPrev = w;
      w = mtv3(R, add(wPrev, scl(z0, qd[i])));
      wd = mtv3(R, add(add(wd, scl(z0, qdd[i])), cross(wPrev, scl(z0, qd[i]))));
      vd = add(add(cross(wd, pstar), cross(w, cross(w, pstar))), mtv3(R, vd));
      var lk = links[i], s = lk.com;
      var vc = add(add(cross(wd, s), cross(w, cross(w, s))), vd);
      F.push(scl(vc, lk.m));
      N.push(add(mv3(lk.I, wd), cross(w, mv3(lk.I, w))));
    }
    var f = [0, 0, 0], nn = [0, 0, 0], tau = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var pst = ps[i], sc = links[i].com, nNext = nn, fNext = f;
      if (i < n - 1) {
        var Rn = Rs[i + 1];
        nn = add(add(mv3(Rn, add(nNext, cross(mtv3(Rn, pst), fNext))), cross(add(pst, sc), F[i])), N[i]);
        f = add(mv3(Rn, fNext), F[i]);
      } else {
        nn = add(cross(add(pst, sc), F[i]), N[i]);
        f = F[i];
      }
      tau[i] = dot(nn, mtv3(Rs[i], z0));
      if (!opts.noMotor) tau[i] += robot.Jm[i] * qdd[i] + robot.B[i] * qd[i];
    }
    return tau;
  }
  function linksWithPayload(robot, mp, com) {
    if (!mp) return robot.links;
    var out = robot.links.slice(), L = out[5], c = com || [0, 0, 0.05];
    var m = L.m + mp, s = scl(add(scl(L.com, L.m), scl(c, mp)), 1 / m);
    // parallel-axis shift of both bodies to the new centre of mass
    function shift(I, mm, r) {
      var rr = dot(r, r), J = I.map(function (row) { return row.slice(); });
      for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) J[a][b] += mm * ((a === b ? rr : 0) - r[a] * r[b]);
      return J;
    }
    var I1 = shift(L.I, L.m, sub(L.com, s)), I2 = shift([[0, 0, 0], [0, 0, 0], [0, 0, 0]], mp, sub(c, s));
    out[5] = { m: m, com: s, I: I1.map(function (r, a) { return r.map(function (v, b) { return v + I2[a][b]; }); }) };
    return out;
  }
  function gravityTorque(robot, q, opts) {
    var o = Object.assign({}, opts || {}, { noMotor: true });
    return rne(robot, q, [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], o);
  }
  function massMatrix(robot, q, opts) {
    var o = Object.assign({}, opts || {}, { grav: 0 }), M = [], z = [0, 0, 0, 0, 0, 0];
    for (var j = 0; j < 6; j++) { var e = z.slice(); e[j] = 1; M.push(rne(robot, q, z, e, o)); }
    return M[0].map(function (_, r) { return M.map(function (c) { return c[r]; }); });   // columns -> rows
  }
  // Forward dynamics: qdd = M^-1 (tau - h)
  function forwardDyn(robot, q, qd, tau, opts) {
    var M = massMatrix(robot, q, opts);
    var h = rne(robot, q, qd, [0, 0, 0, 0, 0, 0], opts);
    return solve(M, tau.map(function (t, i) { return t - h[i]; }));
  }
  // Potential and kinetic energy (for checks)
  function energy(robot, q, qd, opts) {
    opts = opts || {};
    var links = linksWithPayload(robot, opts.payload || 0, opts.payloadCom), Ts = fk(robot, q), V = 0;
    for (var i = 0; i < 6; i++) { var pc = mv3(rotOf(Ts[i + 1]), links[i].com); V += links[i].m * 9.81 * (pc[2] + Ts[i + 1][2][3]); }
    var M = massMatrix(robot, q, opts), K = 0;
    for (i = 0; i < 6; i++) for (var j = 0; j < 6; j++) K += 0.5 * qd[i] * M[i][j] * qd[j];
    return { V: V, K: K };
  }

  // Quintic time scaling s(t), 0..1
  function quintic(t, T) {
    var x = Math.max(0, Math.min(1, t / T));
    return { s: 10 * x * x * x - 15 * x * x * x * x + 6 * x * x * x * x * x, sd: (30 * x * x - 60 * x * x * x + 30 * x * x * x * x) / T, sdd: (60 * x - 180 * x * x + 120 * x * x * x) / (T * T) };
  }

  var api = {
    D: D, ROBOTS: ROBOTS, fk: fk, linkA: linkA, thetas: thetas, jacobian: jacobian, analyseJ: analyseJ,
    singularities: singularities, ik: ik, ikDLS: ikDLS, rne: rne, gravityTorque: gravityTorque,
    massMatrix: massMatrix, forwardDyn: forwardDyn, energy: energy, quintic: quintic,
    rpyToR: rpyToR, rToRpy: rToRpy, rToQuat: rToQuat, quatToR: quatToR, slerp: slerp,
    mul4: mul4, mul3: mul3, tr3: tr3, rotOf: rotOf, posOf: posOf, solve: solve, det: det, symEig: symEig,
    wrap: wrap, dhA: dhA, linksWithPayload: linksWithPayload
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RoboCore = api;
})(this);
