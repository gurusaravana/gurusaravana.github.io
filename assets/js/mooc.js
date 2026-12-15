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
    return { passed: passed, tried: tried, total: units.length, unitAvg: Math.round(unitAvg), final: fin, score: score,
      done: passed === units.length && fin && fin.passed };
  }
  function icon(r) { return !r ? '<i class="st st-0" title="Not started"></i>' : r.passed ? '<i class="st st-2" title="Passed"></i>' : '<i class="st st-1" title="Tried, not passed yet"></i>'; }

  /* ---------- unit menu (left side) ---------- */
  var side = document.getElementById('mc-side');
  function drawSide() {
    if (!side) return;
    var wasOpen = side.querySelector('details') ? side.querySelector('details').open : innerWidth >= 900;
    var h = '<details open><summary>Course units</summary>';
    C.modules.forEach(function (m) {
      h += '<div class="mod"><div class="modname">Module ' + m.n + ' · ' + esc(m.title) + '</div><ol>';
      m.units.forEach(function (u) { h += '<li' + (u.file === here ? ' class="on"' : '') + '><a href="' + u.file + '">' + icon(rec(u.id)) + '<span class="n">' + u.id + '</span>' + esc(u.title) + '</a></li>'; });
      h += '</ol></div>';
    });
    h += '<div class="mod"><div class="modname">Finish</div><ol><li' + (C.final.file === here ? ' class="on"' : '') + '><a href="' + C.final.file + '">' + icon(rec('final')) + '<span class="n">★</span>' + esc(C.final.title) + '</a></li>' +
      '<li><a href="index.html#progress"><i class="st st-n">★</i><span class="n"></span>My progress and certificate</a></li></ol></div></details>';
    side.innerHTML = h;
    side.querySelector('details').open = wasOpen;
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
    box.innerHTML = '<span>' + icon(r) + (r ? (r.passed ? ' Passed · best score ' + r.best + '%' : ' Best score so far ' + r.best + '% (pass mark ' + PASS + '%)') : ' Not started') + '</span>' +
      '<span class="mc-bar" title="Units passed"><b style="width:' + Math.round(100 * s.passed / s.total) + '%"></b></span><span>' + s.passed + ' of ' + s.total + ' units passed</span>' +
      '<a href="#quiz">Go to the quiz ↓</a>';
  }
  showStatus();

  /* ---------- quizzes ---------- */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function num(s) {
    s = String(s).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/%$/, '');
    if (!s) return NaN;
    var f = s.match(/^(-?[\d.]+(?:e-?\d+)?)\/(-?[\d.]+(?:e-?\d+)?)$/i); if (f) return parseFloat(f[1]) / parseFloat(f[2]);
    return /^-?[\d.]+(e-?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  }

  document.querySelectorAll('form.quiz').forEach(function (form, fi) {
    var id = form.dataset.unit, pick = +form.dataset.pick || 0, tries = 0;
    var qs = [].slice.call(form.querySelectorAll('.qq'));
    qs.forEach(function (q, qi) {
      var type = q.dataset.type || 'one', name = 'q' + fi + '_' + qi;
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
      var hint = el('div', 'qfb'); hint.hidden = true; q.appendChild(hint);
    });
    var bar = el('div', 'qbar', '<button type="submit" class="btn">Check my answers</button><button type="button" class="btn ghost qagain" hidden>Try again</button><button type="button" class="btn ghost qshow" hidden>Show worked answers</button>');
    var res = el('div', 'qres'); res.hidden = true; res.setAttribute('aria-live', 'polite');
    form.appendChild(res); form.appendChild(bar);

    var active = [];
    function setup() {
      active = pick ? shuffle(qs.slice()).slice(0, pick) : qs.slice();
      qs.forEach(function (q) { q.hidden = active.indexOf(q) < 0; q.classList.remove('ok', 'bad'); q.querySelector('.qmark').textContent = ''; q.querySelector('.qfb').hidden = true; var w = q.querySelector('.why'); if (w) w.hidden = true; });
      if (pick) active.forEach(function (q) { form.insertBefore(q, res); });
      active.forEach(function (q, k) {
        q.querySelector('.qn').textContent = 'Question ' + (k + 1) + ' of ' + active.length;
        q.querySelectorAll('input').forEach(function (inp) { inp.checked = false; inp.disabled = false; if (inp.type === 'text') inp.value = ''; });
        var ol = q.querySelector('ol.qopts'); if (ol && !q.dataset.fixed) shuffle([].slice.call(ol.children)).forEach(function (li) { ol.appendChild(li); });
        if (ol) [].forEach.call(ol.children, function (li) { li.classList.remove('right', 'wrong'); });
      });
      bar.querySelector('[type=submit]').hidden = false; bar.querySelector('.qagain').hidden = true; bar.querySelector('.qshow').hidden = true; res.hidden = true;
    }
    function grade(q) {
      var type = q.dataset.type || 'one';
      if (type === 'num') {
        var v = num(q.querySelector('input').value), a = parseFloat(q.dataset.answer), t = q.dataset.tol || '2%';
        var tol = /%$/.test(t) ? Math.abs(a) * parseFloat(t) / 100 : parseFloat(t);
        return !isNaN(v) && Math.abs(v - a) <= tol + 1e-9;
      }
      var want = q.dataset.answer.split(',').map(function (x) { return x.trim(); }).sort().join(',');
      var got = [].filter.call(q.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; }).sort().join(',');
      return want === got;
    }
    function reveal() {
      active.forEach(function (q) {
        var w = q.querySelector('.why'); if (w) w.hidden = false;
        if ((q.dataset.type || 'one') === 'num') { q.querySelector('.qfb').hidden = false; q.querySelector('.qfb').innerHTML = 'Answer: <b>' + esc(q.dataset.show || q.dataset.answer) + (q.dataset.unitLabel ? ' ' + esc(q.dataset.unitLabel) : '') + '</b>'; }
        else { var want = q.dataset.answer.split(','); [].forEach.call(q.querySelectorAll('ol.qopts li'), function (li) { if (want.indexOf(li.dataset.i) > -1) li.classList.add('right'); }); }
      });
      bar.querySelector('.qshow').hidden = true;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var blank = active.filter(function (q) { var i = q.querySelectorAll('input'); return ![].some.call(i, function (x) { return x.type === 'text' ? x.value.trim() : x.checked; }); });
      if (blank.length && !form.dataset.warned) { form.dataset.warned = '1'; res.hidden = false; res.className = 'qres warn'; res.innerHTML = blank.length + (blank.length > 1 ? ' questions are' : ' question is') + ' not answered yet. Press "Check my answers" again to submit anyway.'; blank[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      delete form.dataset.warned; tries++;
      var right = 0;
      active.forEach(function (q) {
        var ok = grade(q); if (ok) right++;
        q.classList.add(ok ? 'ok' : 'bad'); q.querySelector('.qmark').textContent = ok ? '✓ Correct' : '✗ Not quite';
        q.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
        [].forEach.call(q.querySelectorAll('ol.qopts li'), function (li) { if (li.querySelector('input').checked && !ok) li.classList.add('wrong'); });
        var fb = q.querySelector('.qfb'); if (!ok && q.dataset.hint) { fb.hidden = false; fb.innerHTML = 'Hint: ' + q.dataset.hint; }
      });
      var pct = Math.round(100 * right / active.length), passed = pct >= PASS, nextA = document.querySelector('#mc-pn .next');
      var r = rec(id) || { best: 0, tries: 0, passed: false, first: today() };
      r.tries++; r.last = pct; r.best = Math.max(r.best, pct); r.passed = r.passed || passed; r.at = today(); if (passed && !r.passedOn) r.passedOn = today();
      r.ts = Date.now(); D.units[id] = r; save(D, { unit: id });
      res.hidden = false; res.className = 'qres ' + (passed ? 'pass' : 'fail');
      res.innerHTML = '<b>' + right + ' / ' + active.length + ' · ' + pct + '%</b> ' + (passed ? (id === 'final' ? 'You passed the final assessment.' : 'Unit passed. Well done.') : 'The pass mark is ' + PASS + '%. Read the hints, look back at the notes and try again.') +
        '<small>Best score ' + r.best + '% · attempt ' + r.tries + (pick ? ' · a new set of questions is drawn each attempt' : '') + '</small>' +
        (passed && id !== 'final' && nextA ? '<a class="btn" href="' + nextA.getAttribute('href') + '">Next →</a>' : '') +
        (passed && id === 'final' ? '<a class="btn" href="index.html#cert">See my certificate →</a>' : '');
      bar.querySelector('[type=submit]').hidden = true; bar.querySelector('.qagain').hidden = false;
      bar.querySelector('.qshow').hidden = !(passed || tries >= 2);
      if (passed && pick === 0) reveal();
      showStatus(); if (side) { var cur = side.querySelector('li.on .st'); if (cur) cur.outerHTML = icon(r); }
      res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    bar.querySelector('.qagain').addEventListener('click', function () { setup(); form.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    bar.querySelector('.qshow').addEventListener('click', reveal);
    setup();
  });

  /* ---------- course home: dashboard, unit list, certificate ---------- */
  var dash = document.getElementById('mc-dash');
  function drawHome() {
    var s = stats();
    if (dash) {
      var next = units.filter(function (u) { var r = rec(u.id); return !r || !r.passed; })[0];
      var ring = 2 * Math.PI * 52, frac = s.passed / s.total;
      dash.innerHTML =
        '<div class="mc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg"' + (frac ? '' : ' style="display:none"') + ' stroke-dasharray="' + (ring * frac).toFixed(1) + ' ' + ring.toFixed(1) + '"/></svg><div><b>' + Math.round(frac * 100) + '%</b><small>complete</small></div></div>' +
        '<div class="mc-kpis"><div><b>' + s.score + '</b><small>course score / 100</small></div><div><b>' + s.passed + '<span>/' + s.total + '</span></b><small>units passed</small></div><div><b>' + s.unitAvg + '%</b><small>average unit quiz</small></div><div><b>' + (s.final ? s.final.best + '%' : '–') + '</b><small>final assessment</small></div></div>' +
        '<div class="mc-next">' + (s.tried === 0 ? '<a class="btn" href="' + units[0].file + '">Start Unit 1.1 →</a>' : next ? '<a class="btn" href="' + next.file + '">Continue with Unit ' + next.id + ' →</a>' : s.done ? '<a class="btn" href="#cert">View my certificate →</a>' : '<a class="btn" href="' + C.final.file + '">Take the final assessment →</a>') +
        '<p class="note">Course score = 70% from your best unit quiz scores (units not yet tried count as 0) + 30% from the final assessment.</p></div>';
      var badges = '';
      C.modules.forEach(function (m) {
        var all = m.units.every(function (u) { var r = rec(u.id); return r && r.passed; }), some = m.units.filter(function (u) { var r = rec(u.id); return r && r.passed; }).length;
        badges += '<div class="mc-badge' + (all ? ' on' : '') + '" title="' + (all ? 'Badge earned' : some + ' of ' + m.units.length + ' units passed') + '"><span>' + (all ? '★' : m.n) + '</span><small>' + esc(m.title) + '</small></div>';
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
      var t = '<table class="tbl mc-tbl"><thead><tr><th>Unit</th><th>Best</th><th>Last</th><th>Attempts</th><th>Status</th></tr></thead><tbody>';
      units.concat([{ id: 'final', title: C.final.title, file: C.final.file }]).forEach(function (u) {
        var r = rec(u.id);
        t += '<tr><td><a href="' + u.file + '">' + (u.id === 'final' ? '★' : u.id) + ' ' + esc(u.title) + '</a></td><td>' + (r ? r.best + '%' : '–') + '</td><td>' + (r ? r.last + '%' : '–') + '</td><td>' + (r ? r.tries : 0) + '</td><td>' + (r ? (r.passed ? '✓ Passed' : 'Not yet') : 'Not started') + '</td></tr>';
      });
      tbl.innerHTML = t + '</tbody></table>';
    }
    var cert = document.getElementById('mc-cert');
    if (cert) {
      if (!s.done) {
        var left = []; if (s.passed < s.total) left.push('pass ' + (s.total - s.passed) + ' more unit quiz' + (s.total - s.passed > 1 ? 'zes' : ''));
        if (!s.final || !s.final.passed) left.push('pass the final assessment');
        cert.innerHTML = '<div class="mc-locked"><span>🔒</span><div><b>Certificate locked</b><br>To unlock it, ' + left.join(' and ') + ' (pass mark ' + PASS + '%).</div></div>';
      } else {
        var name = D.name ? esc(D.name) : '<span class="mc-noname">Type your name above</span>';
        var on = (s.final && s.final.passedOn) || today();
        var code = (C.id + '-' + hash((D.name || '') + '|' + s.score + '|' + on)).toUpperCase();
        cert.innerHTML = '<div class="mc-certcard" id="mc-print">' + (C.logo ? '<div class="mc-clogo"><img src="' + esc(C.logo) + '" alt="' + esc(C.logoAlt || '') + '"></div>' : '') + '<div class="mc-ctop">Certificate of completion · Self-paced course</div><p>This certifies that</p><h3>' + name + '</h3><p>has completed all ' + s.total + ' units and the final assessment of</p><h4>' + esc(C.title) + (C.code ? ' (' + esc(C.code) + ')' : '') + '</h4>' +
          '<div class="mc-crow"><div><b>' + s.score + '/100</b><small>course score</small></div><div><b>' + s.final.best + '%</b><small>final assessment</small></div><div><b>' + on + '</b><small>completed on</small></div></div>' +
          '<p class="mc-sig">Dr. Saravanakumar Gurusamy · course author</p><p class="mc-fine">Record ' + code + '. This is a self-learning record created in the learner\'s browser from their own quiz results. It is not academic credit from any university.</p></div>' +
          '<div class="qbar"><button type="button" class="btn" id="mc-printbtn">Print or save as PDF</button></div>';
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
    }
  };
  document.dispatchEvent(new Event('mooc:ready'));
})();
