/* Self-paced (MOOC-style) courses: unit menu, auto-graded quizzes, learner score and certificate.
   Progress is always stored in the learner's own browser (localStorage). If the teacher has filled in
   assets/js/mooc-config.js, assets/js/mooc-cloud.js adds sign-in and also saves it to the cloud (Supabase),
   using the small window.MOOC_API bridge at the end of this file.
   Each course folder (for example mooc/linear-control-systems/) has a course.js file that lists
   its modules and units in window.MOOC_COURSE. This file reads that list.
   How to write quiz questions: see HOW-TO-ADD-TEACHING-CONTENT.md, section 31. */
(function () {
  var C = window.MOOC_COURSE; if (!C) return;
  var PASS = C.pass || 70, KEY = 'mooc:' + C.id;
  var units = []; C.modules.forEach(function (m) { m.units.forEach(function (u) { u.module = m; units.push(u); }); });
  var here = location.pathname.split('/').pop() || 'index.html';

  /* ---------- storage ---------- */
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.units) return d; } catch (e) {} return { units: {}, name: '' }; }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  /* save = keep in this browser, then tell the cloud script (if signed in) */
  function save(d, opt) { store(d); if (window.MOOC_SYNC) try { window.MOOC_SYNC(d, opt || {}); } catch (e) {} }
  var D = load();
  function rec(id) { return D.units[id] || null; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function stats() {
    var passed = 0, sum = 0, tried = 0;
    units.forEach(function (u) { var r = rec(u.id); if (r) { tried++; sum += r.best; if (r.passed) passed++; } });
    var unitAvg = sum / units.length, fin = rec('final'), finBest = fin ? fin.best : 0;
    var score = Math.round(unitAvg * 0.7 + finBest * 0.3);
    /* certificate: every unit quiz and the final submitted, and a course score at or above the pass mark */
    return { passed: passed, tried: tried, total: units.length, unitAvg: Math.round(unitAvg), final: fin, score: score,
      allIn: tried === units.length && !!fin, done: tried === units.length && !!fin && score >= PASS };
  }
  function icon(r) { return !r ? '<i class="st st-0" title="Not started"></i>' : r.passed ? '<i class="st st-2" title="Passed"></i>' : '<i class="st st-1" title="Submitted, below the pass mark"></i>'; }

  /* ---------- unit menu (left side) ---------- */
  var side = document.getElementById('mc-side');
  function drawSide() {
    if (!side) return;
    var wasOpen = side.querySelector('details.units') ? side.querySelector('details.units').open : innerWidth >= 900;
    var h = '<details class="units" open><summary>Course units</summary>';
    C.modules.forEach(function (m) {
      h += '<div class="mod"><div class="modname">Module ' + m.n + ' · ' + esc(m.title) + '</div><ol>';
      m.units.forEach(function (u) { h += '<li' + (u.file === here ? ' class="on"' : '') + '><a href="' + u.file + '">' + icon(rec(u.id)) + '<span class="n">' + u.id + '</span>' + esc(u.title) + '</a></li>'; });
      h += '</ol></div>';
    });
    h += '<div class="mod"><div class="modname">Finish</div><ol><li' + (C.final.file === here ? ' class="on"' : '') + '><a href="' + C.final.file + '">' + icon(rec('final')) + '<span class="n">★</span>' + esc(C.final.title) + '</a></li>' +
      '<li><a href="index.html#progress"><i class="st st-n">★</i><span class="n"></span>My progress and certificate</a></li></ol></div></details>';
    /* keep the "On this page" box (added by mooc-learn.js) above the unit menu */
    var toc = document.getElementById('mc-toc');
    side.innerHTML = h;
    if (toc) side.insertBefore(toc, side.firstChild);
    side.querySelector('details.units').open = wasOpen;
  }
  drawSide();

  /* ---------- previous / next ---------- */
  var pn = document.getElementById('mc-pn');
  if (pn) {
    var seq = units.concat([{ id: '★', file: C.final.file, title: C.final.title }]);
    var i = seq.map(function (u) { return u.file; }).indexOf(here), out = '';
    var prev = seq[i - 1], next = seq[i + 1];
    out += prev ? '<a class="pn prev" href="' + prev.file + '"><small>← Unit ' + prev.id + '</small>' + esc(prev.title) + '</a>' : '<a class="pn prev" href="index.html"><small>← Course home</small>Linear Control Systems</a>';
    out += next ? '<a class="pn next" href="' + next.file + '"><small>' + (next.id === '★' ? 'Finish →' : 'Unit ' + next.id + ' →') + '</small>' + esc(next.title) + '</a>' : '<a class="pn next" href="index.html#progress"><small>Done →</small>My progress and certificate</a>';
    pn.innerHTML = out;
  }

  /* ---------- status line on a unit page ---------- */
  function showStatus() {
    var box = document.getElementById('mc-status'); if (!box) return;
    var id = box.dataset.unit, r = rec(id), s = stats();
    box.innerHTML = '<span>' + icon(r) + (r ? ' Quiz submitted · score ' + r.best + '%' + (r.passed ? ' · passed' : ' · below the pass mark') : ' Quiz not submitted yet') + '</span>' +
      '<span class="mc-bar" title="Unit quizzes submitted"><b style="width:' + Math.round(100 * s.tried / s.total) + '%"></b></span><span>' + s.tried + ' of ' + s.total + ' quizzes submitted</span>' +
      '<a href="#quiz">Go to the quiz ↓</a>';
  }
  showStatus();

  /* ---------- quizzes: ONE submission per quiz ----------
     The learner answers, presses "Submit quiz" (and confirms). The answers and the score are saved and
     locked; there is no retry. Correct answers and worked answers stay hidden until every unit quiz of
     that module has been submitted; for the final assessment they show right after submitting. */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function num(s) {
    s = String(s).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/%$/, '');
    if (!s) return NaN;
    var f = s.match(/^(-?[\d.]+(?:e-?\d+)?)\/(-?[\d.]+(?:e-?\d+)?)$/i); if (f) return parseFloat(f[1]) / parseFloat(f[2]);
    return /^-?[\d.]+(e-?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  }
  function moduleOf(id) { for (var i = 0; i < units.length; i++) if (units[i].id === id) return units[i].module; return null; }
  function todo(id) { var m = moduleOf(id); return m ? m.units.filter(function (u) { return !rec(u.id); }) : []; }
  function revealed(id) { return id === 'final' ? !!rec('final') : !!moduleOf(id) && todo(id).length === 0; }
  function niceDate(d) { return d ? new Date(d + 'T12:00:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }

  var quizzes = [];
  document.querySelectorAll('form.quiz').forEach(function (form, fi) {
    var id = form.dataset.unit, pick = +form.dataset.pick || 0, isFinal = id === 'final';
    var qs = [].slice.call(form.querySelectorAll('.qq'));
    qs.forEach(function (q, qi) {
      var type = q.dataset.type || 'one', name = 'q' + fi + '_' + qi;
      q.dataset.k = qi;
      var head = el('div', 'qhead', '<span class="qn"></span><span class="qmark" aria-live="polite"></span>');
      q.insertBefore(head, q.firstChild);
      if (type === 'tf') { var ol0 = el('ol'); ol0.innerHTML = '<li>True</li><li>False</li>'; q.insertBefore(ol0, q.querySelector('.why')); q.dataset.fixed = '1'; q.dataset.answer = q.dataset.answer === 'true' ? '1' : '2'; }
      if (type === 'num') {
        var w = el('div', 'qnum', '<label>Your answer <input type="text" inputmode="decimal" autocomplete="off" name="' + name + '"></label>' + (q.dataset.unitLabel ? '<span>' + esc(q.dataset.unitLabel) + '</span>' : ''));
        q.insertBefore(w, q.querySelector('.why'));
      } else {
        var ol = q.querySelector('ol'); ol.className = 'qopts';
        [].slice.call(ol.children).forEach(function (li, k) {
          li.dataset.i = k + 1;
          var lab = el('label'), inp = document.createElement('input');
          inp.type = type === 'many' ? 'checkbox' : 'radio'; inp.name = name; inp.value = k + 1;
          lab.appendChild(inp); var sp = el('span'); while (li.firstChild) sp.appendChild(li.firstChild); lab.appendChild(sp); li.appendChild(lab);
        });
        if (type === 'many') q.querySelector('.qt').insertAdjacentHTML('beforeend', ' <em class="qhint">Select all that apply.</em>');
      }
      var why = q.querySelector('.why'); if (why) why.hidden = true;
      var fb = el('div', 'qfb'); fb.hidden = true; q.appendChild(fb);
    });
    var note = el('p', 'qonce', '<b>One attempt only.</b> When you press "Submit quiz" your answers are saved and cannot be changed. ' +
      (isFinal ? 'The correct answers are shown right after you submit.' : 'The correct answers and explanations are shown once you have submitted every quiz in this module.'));
    var bar = el('div', 'qbar', '<button type="submit" class="btn">Submit quiz</button>');
    var res = el('div', 'qres'); res.hidden = true; res.setAttribute('aria-live', 'polite');
    var btn = bar.querySelector('button');
    form.appendChild(res); form.appendChild(note); form.appendChild(bar);

    var active = [];
    function answerOf(q) {
      if ((q.dataset.type || 'one') === 'num') return q.querySelector('input').value.trim();
      return [].filter.call(q.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; });
    }
    function isRight(q, a) {
      if ((q.dataset.type || 'one') === 'num') {
        var v = num(a || ''), want = parseFloat(q.dataset.answer), t = q.dataset.tol || '2%';
        var tol = /%$/.test(t) ? Math.abs(want) * parseFloat(t) / 100 : parseFloat(t);
        return !isNaN(v) && Math.abs(v - want) <= tol + 1e-9;
      }
      return q.dataset.answer.split(',').map(function (x) { return x.trim(); }).sort().join(',') === (a || []).slice().sort().join(',');
    }
    function blankQ(q) { var a = answerOf(q); return typeof a === 'string' ? !a : !a.length; }
    function clearMarks(q) {
      q.classList.remove('ok', 'bad'); q.querySelector('.qmark').textContent = ''; q.querySelector('.qfb').hidden = true;
      var w = q.querySelector('.why'); if (w) w.hidden = true;
      [].forEach.call(q.querySelectorAll('ol.qopts li'), function (li) { li.classList.remove('right', 'wrong'); });
    }
    function number() { active.forEach(function (q, k) { q.querySelector('.qn').textContent = 'Question ' + (k + 1) + ' of ' + active.length; }); }
    function show(list) { qs.forEach(function (q) { q.hidden = list.indexOf(q) < 0; }); if (pick) list.forEach(function (q) { form.insertBefore(q, res); }); }

    /* a fresh, open quiz */
    function open() {
      form.dataset.state = 'open'; disarm();
      active = pick ? shuffle(qs.slice()).slice(0, pick) : qs.slice();
      show(active); number();
      active.forEach(function (q) {
        clearMarks(q);
        q.querySelectorAll('input').forEach(function (inp) { inp.checked = false; inp.disabled = false; if (inp.type === 'text') inp.value = ''; });
        var ol = q.querySelector('ol.qopts'); if (ol && !q.dataset.fixed) shuffle([].slice.call(ol.children)).forEach(function (li) { ol.appendChild(li); });
      });
      res.hidden = true; note.hidden = false; bar.hidden = false;
    }
    /* a submitted quiz: the learner's saved answers, locked; marks and answers only once revealed */
    function locked(r) {
      form.dataset.state = 'locked';
      if (r.picked) active = r.picked.map(function (k) { return qs[k]; }).filter(Boolean);
      else active = pick ? [] : qs.slice();
      show(active); number();
      var rv = revealed(id), ans = r.ans || null;
      active.forEach(function (q) {
        clearMarks(q);
        var k = q.dataset.k, a = ans ? ans[k] : null, type = q.dataset.type || 'one';
        q.querySelectorAll('input').forEach(function (inp) {
          inp.disabled = true;
          if (inp.type === 'text') inp.value = a || ''; else inp.checked = !!(a && a.indexOf(inp.value) > -1);
        });
        if (!rv) { q.querySelector('.qmark').textContent = ans ? 'Answer saved' : ''; return; }
        if (ans) { var ok = isRight(q, a); q.classList.add(ok ? 'ok' : 'bad'); q.querySelector('.qmark').textContent = ok ? '✓ Correct' : '✗ Not correct'; }
        var w = q.querySelector('.why'); if (w) w.hidden = false;
        if (type === 'num') { var f = q.querySelector('.qfb'); f.hidden = false; f.innerHTML = 'Correct answer: <b>' + esc(q.dataset.show || q.dataset.answer) + (q.dataset.unitLabel ? ' ' + esc(q.dataset.unitLabel) : '') + '</b>'; }
        else {
          var want = q.dataset.answer.split(',');
          [].forEach.call(q.querySelectorAll('ol.qopts li'), function (li) {
            if (want.indexOf(li.dataset.i) > -1) li.classList.add('right');
            else if (li.querySelector('input').checked) li.classList.add('wrong');
          });
        }
      });
      var left = todo(id), m = moduleOf(id), nextA = document.querySelector('#mc-pn .next');
      res.hidden = false; res.className = 'qres ' + (r.passed ? 'pass' : 'fail');
      res.innerHTML = '<b>Submitted' + (r.at ? ' on ' + niceDate(r.at) : '') + ' · ' + (r.total ? r.right + ' / ' + r.total + ' · ' : '') + r.best + '%</b> ' +
        (r.passed ? (isFinal ? 'You passed the final assessment.' : 'Unit passed. Well done.') : 'Below the pass mark of ' + PASS + '%.') +
        '<small>' + (rv ? 'The correct answers and explanations are shown below each question.' + (!ans && active.length ? ' (Your own answers from before were not saved.)' : '')
          : (ans ? 'Your answers are saved. ' : '') + 'The correct answers will be shown when you have submitted all ' + m.units.length + ' quizzes in Module ' + m.n + '. Still to do: ' +
            left.map(function (u) { return '<a href="' + u.file + '">Unit ' + u.id + '</a>'; }).join(', ') + '.') + '</small>' +
        (!isFinal && nextA ? '<a class="btn" href="' + nextA.getAttribute('href') + '">Next →</a>' : '') +
        (isFinal ? '<a class="btn" href="index.html#cert">See my certificate →</a>' : '');
      note.hidden = true; bar.hidden = true;
    }
    function refresh() { var r = rec(id); if (r) locked(r); else if (form.dataset.state !== 'open') open(); }

    function disarm() { if (form.dataset.state === 'open') note.hidden = false; delete form.dataset.armed; btn.textContent = 'Submit quiz'; btn.classList.remove('warn'); if (res.classList.contains('warn')) res.hidden = true; }
    form.addEventListener('change', function () { if (form.dataset.armed) disarm(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.dataset.state !== 'open' || rec(id)) return refresh();
      if (!form.dataset.armed) {
        var blank = active.filter(blankQ);
        form.dataset.armed = '1'; btn.textContent = 'Yes, submit my answers'; btn.classList.add('warn');
        res.hidden = false; res.className = 'qres warn';
        res.innerHTML = '<span>' + (blank.length ? '<span class="qem">' + blank.length + (blank.length > 1 ? ' questions are' : ' question is') + ' not answered yet.</span> ' : '') +
          'You can submit only once, and your answers cannot be changed afterwards. Press <span class="qem">Yes, submit my answers</span> to submit, or change an answer first.</span>';
        note.hidden = true;
        (blank[0] || res).scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      var right = 0, ans = {};
      active.forEach(function (q) { var a = answerOf(q); ans[q.dataset.k] = a; if (isRight(q, a)) right++; });
      var pct = Math.round(100 * right / active.length), passed = pct >= PASS, now = Date.now();
      var r = { best: pct, last: pct, tries: 1, passed: passed, right: right, total: active.length, first: today(), at: today(), ts: now, sub: now, ans: ans };
      if (passed) r.passedOn = today();
      if (pick) r.picked = active.map(function (q) { return +q.dataset.k; });
      D.units[id] = r; save(D, { unit: id });
      locked(r); showStatus(); drawSide();
      res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    quizzes.push({ refresh: refresh });
    refresh();
  });

  /* ---------- course home: dashboard, unit list, certificate ---------- */
  var dash = document.getElementById('mc-dash');
  function drawHome() {
    var s = stats();
    if (dash) {
      var next = units.filter(function (u) { return !rec(u.id); })[0];
      var ring = 2 * Math.PI * 52, frac = (s.tried + (s.final ? 1 : 0)) / (s.total + 1);
      dash.innerHTML =
        '<div class="mc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg"' + (frac ? '' : ' style="display:none"') + ' stroke-dasharray="' + (ring * frac).toFixed(1) + ' ' + ring.toFixed(1) + '"/></svg><div><b>' + Math.round(frac * 100) + '%</b><small>complete</small></div></div>' +
        '<div class="mc-kpis"><div><b>' + s.score + '</b><small>course score / 100</small></div><div><b>' + s.passed + '<span>/' + s.total + '</span></b><small>units passed</small></div><div><b>' + s.unitAvg + '%</b><small>average unit score</small></div><div><b>' + (s.final ? s.final.best + '%' : '–') + '</b><small>final assessment</small></div></div>' +
        '<div class="mc-next">' + (s.tried === 0 ? '<a class="btn" href="' + units[0].file + '">Start Unit 1.1 →</a>' : next ? '<a class="btn" href="' + next.file + '">Continue with Unit ' + next.id + ' →</a>' : s.allIn ? '<a class="btn" href="#cert">View my certificate →</a>' : !s.final ? '<a class="btn" href="' + C.final.file + '">Take the final assessment →</a>' : '<a class="btn ghost" href="#mc-table">See my results →</a>') +
        '<p class="note">Each quiz can be submitted once. Course score = 70% from your unit quiz scores (quizzes not yet submitted count as 0) + 30% from the final assessment.</p></div>';
      var badges = '';
      C.modules.forEach(function (m) {
        var some = m.units.filter(function (u) { return !!rec(u.id); }).length, all = some === m.units.length;
        badges += '<div class="mc-badge' + (all ? ' on' : '') + '" title="' + (all ? 'Module completed: answers revealed' : some + ' of ' + m.units.length + ' quizzes submitted') + '"><span>' + (all ? '★' : m.n) + '</span><small>' + esc(m.title) + '</small></div>';
      });
      var b = document.getElementById('mc-badges'); if (b) b.innerHTML = badges;
    }
    var list = document.getElementById('mc-units');
    if (list) {
      var h = '';
      C.modules.forEach(function (m) {
        h += '<div class="modcard"><div class="mhead"><span class="mcode">' + m.n + '</span><div><h3>' + esc(m.title) + '</h3><p>' + esc(m.blurb || '') + '</p></div></div><ul class="lessons mc-ulist">';
        m.units.forEach(function (u) {
          var r = rec(u.id);
          h += '<li><a href="' + u.file + '">' + icon(r) + '<span class="n">' + u.id + '</span><span class="t">' + esc(u.title) + '</span><span class="mc-sc">' + (r ? r.best + '%' : u.mins + ' min') + '</span></a></li>';
        });
        h += '</ul></div>';
      });
      var f = rec('final');
      h += '<div class="modcard mc-final"><div class="mhead"><span class="mcode">★</span><div><h3>' + esc(C.final.title) + '</h3><p>' + esc(C.final.blurb || '') + '</p></div></div><ul class="lessons mc-ulist"><li><a href="' + C.final.file + '">' + icon(f) + '<span class="n">★</span><span class="t">' + esc(C.final.title) + '</span><span class="mc-sc">' + (f ? f.best + '%' : C.final.mins + ' min') + '</span></a></li></ul></div>';
      list.innerHTML = h;
    }
    var tbl = document.getElementById('mc-table');
    if (tbl) {
      var t = '<table class="tbl mc-tbl"><thead><tr><th>Unit</th><th>Score</th><th>Submitted on</th><th>Result</th><th>Answers</th></tr></thead><tbody>';
      units.concat([{ id: 'final', title: C.final.title, file: C.final.file }]).forEach(function (u) {
        var r = rec(u.id);
        t += '<tr><td><a href="' + u.file + '">' + (u.id === 'final' ? '★' : u.id) + ' ' + esc(u.title) + '</a></td><td>' + (r ? r.best + '%' : '–') + '</td><td>' + (r ? niceDate(r.at) : '–') + '</td><td>' + (r ? (r.passed ? '✓ Passed' : 'Below pass mark') : 'Not submitted') + '</td><td>' + (r ? (revealed(u.id) ? '<a href="' + u.file + '#quiz">Shown</a>' : 'After module') : '–') + '</td></tr>';
      });
      tbl.innerHTML = t + '</tbody></table>';
    }
    var cert = document.getElementById('mc-cert');
    if (cert) {
      /* The certificate is issued as soon as ONE module is completed (all its unit quizzes submitted).
         It states how many modules were completed (e.g. 5 of 6), the score in each, and the final assessment
         if taken. All 6 modules + the final = "Certificate of completion"; otherwise "Certificate of progress". */
      var mods = C.modules.map(function (m) {
        var rs = m.units.map(function (u) { return rec(u.id); }), done = rs.every(Boolean);
        var avg = done ? Math.round(rs.reduce(function (a, r) { return a + r.best; }, 0) / rs.length) : null;
        var last = done ? rs.map(function (r) { return r.at || ''; }).sort().pop() : '';
        return { m: m, done: done, avg: avg, last: last, n: rs.filter(Boolean).length };
      });
      var got = mods.filter(function (x) { return x.done; }), full = got.length === mods.length && !!s.final;
      if (!got.length) {
        var near = mods.slice().sort(function (a, b) { return (b.n / b.m.units.length) - (a.n / a.m.units.length); })[0];
        cert.innerHTML = '<div class="mc-locked"><span>🔒</span><div><b>Certificate not available yet</b><br>Complete one module (submit all its unit quizzes) to get a certificate. It will show how many of the ' + mods.length + ' modules you have completed and your score in each.' +
          (near && near.n ? ' Closest: Module ' + near.m.n + ', ' + near.n + ' of ' + near.m.units.length + ' quizzes submitted.' : '') + '</div></div>';
      } else {
        var name = D.name ? esc(D.name) : '<span class="mc-noname">Type your name above</span>';
        var modAvg = Math.round(got.reduce(function (a, x) { return a + x.avg; }, 0) / got.length);
        var on = got.map(function (x) { return x.last; }).concat(s.final ? [s.final.at || ''] : []).sort().pop() || today();
        var code = (C.id + '-' + hash((D.name || '') + '|' + got.length + '|' + modAvg + '|' + on)).toUpperCase();
        var rows = mods.map(function (x) {
          return '<tr' + (x.done ? '' : ' class="no"') + '><td>Module ' + x.m.n + ' · ' + esc(x.m.title) + '</td><td>' + (x.done ? x.avg + '%' : 'not completed') + '</td></tr>';
        }).join('') + '<tr' + (s.final ? '' : ' class="no"') + '><td>★ Final assessment</td><td>' + (s.final ? s.final.best + '%' : 'not taken') + '</td></tr>';
        cert.innerHTML = '<div class="mc-certcard" id="mc-print">' + (C.logo ? '<div class="mc-clogo"><img src="' + esc(C.logo) + '" alt="' + esc(C.logoAlt || '') + '"></div>' : '') +
          '<div class="mc-ctop">' + (full ? 'Certificate of completion' : 'Certificate of progress') + ' · Self-paced course</div><p>This certifies that</p><h3>' + name + '</h3>' +
          '<p>has completed <b class="mc-cmods">' + got.length + ' of ' + mods.length + ' modules</b>' + (s.final ? ' and the final assessment' : '') + ' of</p><h4>' + esc(C.title) + (C.code ? ' (' + esc(C.code) + ')' : '') + '</h4>' +
          '<div class="mc-crow"><div><b>' + got.length + '/' + mods.length + '</b><small>modules completed</small></div><div><b>' + modAvg + '%</b><small>score in completed modules</small></div>' +
          (full ? '<div><b>' + s.score + '/100</b><small>course score</small></div>' : '') + '<div><b>' + on + '</b><small>date</small></div></div>' +
          '<table class="mc-ctbl"><tbody>' + rows + '</tbody></table>' +
          '<p class="mc-sig">Dr. Saravanakumar Gurusamy · course author</p><p class="mc-fine"><b>Self Learning purpose only.</b> Record ' + code + '.</p></div>' +
          '<div class="qbar"><button type="button" class="btn" id="mc-printbtn">Print or save as PDF</button></div>' +
          (full ? '' : '<p class="note" style="text-align:center">Complete more modules and the final assessment, then print again: the certificate updates itself.</p>');
        document.getElementById('mc-printbtn').onclick = function () { document.documentElement.classList.add('mc-printing'); window.print(); setTimeout(function () { document.documentElement.classList.remove('mc-printing'); }, 500); };
      }
    }
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  drawHome();

  var nm = document.getElementById('mc-name');
  if (nm) { nm.value = D.name || ''; nm.addEventListener('input', function () { D.name = nm.value.slice(0, 80); D.nameTs = Date.now(); save(D, { name: true }); drawHome(); }); }

  /* download / restore / reset progress */
  var dl = document.getElementById('mc-export');
  if (dl) dl.onclick = function () {
    var blob = new Blob([JSON.stringify({ course: C.id, saved: new Date().toISOString(), data: D }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-progress-' + C.id + '.json'; document.body.appendChild(a); a.click(); a.remove();
  };
  var up = document.getElementById('mc-import'), msg = document.getElementById('mc-datamsg');
  if (up) up.onchange = function () {
    var f = up.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () {
      try {
        var j = JSON.parse(rd.result); if (j.course !== C.id || !j.data || !j.data.units) throw 0;
        for (var k in j.data.units) { var a = j.data.units[k], b = D.units[k]; if (!b || a.best > b.best || (a.passed && !b.passed)) D.units[k] = a; }
        if (j.data.name && !D.name) D.name = j.data.name;
        save(D); if (nm) nm.value = D.name || ''; drawHome(); msg.textContent = 'Progress restored from the file.';
      } catch (e) { msg.textContent = 'That file is not a progress file for this course.'; }
      up.value = '';
    }; rd.readAsText(f);
  };
  var rs = document.getElementById('mc-reset');
  if (rs) rs.onclick = function () {
    if (!rs.dataset.armed) { rs.dataset.armed = '1'; rs.textContent = 'Press again to erase all progress'; setTimeout(function () { delete rs.dataset.armed; rs.textContent = 'Reset my progress'; }, 4000); return; }
    D = { units: {}, name: '', owner: D.owner }; save(D, { reset: true }); if (nm) nm.value = ''; drawSide(); drawHome(); delete rs.dataset.armed; rs.textContent = 'Reset my progress';
    msg.textContent = window.MOOC_USER ? 'Progress erased on this device and in your account.' : 'Progress erased on this device.';
  };

  /* ---------- bridge for the cloud script (assets/js/mooc-cloud.js) ---------- */
  window.MOOC_API = {
    course: C, units: units, pass: PASS, key: KEY,
    data: function () { return D; },
    stats: stats,
    /* replace the progress shown on the page (after merging with the cloud copy) and redraw everything */
    replace: function (d) {
      D = d && d.units ? d : { units: {}, name: '' }; store(D);
      drawSide(); showStatus(); drawHome(); if (nm && document.activeElement !== nm) nm.value = D.name || '';
      quizzes.forEach(function (q) { q.refresh(); });
    }
  };
  document.dispatchEvent(new Event('mooc:ready'));
})();
