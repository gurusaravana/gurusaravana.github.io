/* Teacher view for a self-paced course: lists every signed-in learner's progress from Supabase.
   Needs assets/js/mooc-config.js filled in, and the teacher's account in the mooc_teachers table
   (supabase/make-me-teacher.sql). The database itself only returns other learners' rows to teachers. */
(function () {
  var C = window.MOOC_COURSE, box = document.getElementById('tv-box'); if (!C || !box) return;
  var units = []; C.modules.forEach(function (m) { m.units.forEach(function (u) { units.push(u); }); });
  var all = units.concat([{ id: 'final', title: C.final.title }]);
  var rows = [], sortKey = 'updated_at', sortDir = -1, query = '', openId = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(t) { return t ? new Date(t).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : '–'; }
  function msg(h) { box.innerHTML = '<div class="card mc-tvmsg">' + h + '</div>'; }

  if (!window.MoocCloud) {
    return msg('<b>Cloud sign-in is not set up yet.</b><p>Fill in <code>assets/js/mooc-config.js</code> with your Supabase project URL and key (guide section 33). Until then every learner\'s scores stay in their own browser and cannot be shown here.</p>');
  }
  msg('Connecting…');
  var sb;
  MoocCloud.ready(function (client) { sb = client; });
  MoocCloud.onAuth(function (u) {
    if (!u) return msg('<b>Sign in as the teacher</b><p>Use the same Google account or email you made a teacher in Supabase.</p><div class="qbar"><button type="button" class="btn" id="tv-in">Sign in</button></div>'), document.getElementById('tv-in').onclick = function () { MoocCloud.signIn('signin'); };
    msg('Checking your teacher access…');
    sb.rpc('is_teacher').then(function (r) {
      if (r.error) return msg('<b>The database is not ready.</b><p>' + esc(r.error.message) + '</p><p>Run <code>supabase/setup.sql</code> in the Supabase SQL Editor (guide section 33, step 4).</p>');
      if (!r.data) return msg('<b>This account is not a teacher account.</b><p>Signed in as ' + esc(u.email) + '. To make it the teacher, run <code>supabase/make-me-teacher.sql</code> with this email in the Supabase SQL Editor, then reload this page.</p><div class="qbar"><button type="button" class="btn ghost" id="tv-out">Sign out</button></div>'), document.getElementById('tv-out').onclick = MoocCloud.signOut;
      load();
    });
  });

  function load() {
    sb.from(MoocCloud.table).select('user_id,name,email,score,units_passed,final_best,completed,data,created_at,updated_at').eq('course', C.id).order('updated_at', { ascending: false }).limit(5000)
      .then(function (r) {
        if (r.error) return msg('<b>Could not load scores.</b><p>' + esc(r.error.message) + '</p>');
        rows = r.data.map(function (x) {
          var u = (x.data && x.data.units) || {}, sum = 0, tries = 0;
          units.forEach(function (n) { if (u[n.id]) { sum += u[n.id].best || 0; } });
          all.forEach(function (n) { if (u[n.id]) tries += u[n.id].tries || 0; });
          x.mods = C.modules.filter(function (m) { return m.units.every(function (n) { return !!u[n.id]; }); }).length; x.u = u; x.avg = Math.round(sum / units.length); x.tries = tries; x.name = x.name || (x.email || '').split('@')[0];
          return x;
        });
        draw();
      });
  }

  function draw() {
    var n = rows.length, week = Date.now() - 7 * 864e5;
    var active = rows.filter(function (r) { return new Date(r.updated_at) > week; }).length;
    var done = rows.filter(function (r) { return r.completed; }).length;
    var avg = n ? Math.round(rows.reduce(function (a, r) { return a + (r.score || 0); }, 0) / n) : 0;
    var h = '<div class="mc-kpis tv-kpis"><div><b>' + n + '</b><small>learners signed in</small></div><div><b>' + active + '</b><small>active in the last 7 days</small></div><div><b>' + done + '</b><small>completed the course</small></div><div><b>' + avg + '</b><small>average course score / 100</small></div></div>';

    /* pass rate per unit: one series, so one colour and a value label on each bar */
    h += '<details class="card tv-units" open><summary><b>How the class is doing in each unit</b> <span class="note">(share of learners who passed; hover a bar for details)</span></summary><div class="tv-bars" role="list">';
    all.forEach(function (un) {
      var tried = 0, passed = 0, best = 0;
      rows.forEach(function (r) { var x = r.u[un.id]; if (x) { tried++; best += x.best || 0; if (x.passed) passed++; } });
      var pct = n ? Math.round(100 * passed / n) : 0;
      var tip = (un.id === 'final' ? '' : 'Unit ' + un.id + ' · ') + un.title + ': ' + passed + ' of ' + n + ' passed, ' + tried + ' tried' + (tried ? ', average best score ' + Math.round(best / tried) + '%' : '');
      h += '<div class="tv-bar" role="listitem" title="' + esc(tip) + '"><span class="tv-lab">' + (un.id === 'final' ? '★ Final' : un.id) + '</span><span class="tv-track"><b style="width:' + pct + '%"></b></span><span class="tv-val">' + pct + '%<small> · ' + passed + '/' + n + '</small></span></div>';
    });
    h += '</div></details>';

    h += '<div class="mc-data tv-tools"><input type="text" id="tv-q" placeholder="Search name or email" value="' + esc(query) + '" aria-label="Search learners"><button type="button" class="btn ghost" id="tv-csv">Download CSV</button><button type="button" class="btn ghost" id="tv-re">Refresh</button><button type="button" class="btn ghost" id="tv-out">Sign out</button></div>';

    var cols = [['name', 'Learner'], ['email', 'Email'], ['units_passed', 'Units passed'], ['avg', 'Avg unit'], ['final_best', 'Final'], ['score', 'Course score'], ['updated_at', 'Last active'], ['mods', 'Modules done']];
    var list = rows.filter(function (r) { return !query || ((r.name || '') + ' ' + (r.email || '')).toLowerCase().indexOf(query.toLowerCase()) > -1; })
      .sort(function (a, b) { var x = a[sortKey], y = b[sortKey]; if (x == null) x = -1; if (y == null) y = -1; return (x > y ? 1 : x < y ? -1 : 0) * sortDir; });
    h += '<div class="mc-tblwrap"><table class="tbl mc-tbl tv-tbl"><thead><tr>' + cols.map(function (c) { return '<th><button type="button" data-k="' + c[0] + '">' + c[1] + (sortKey === c[0] ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>'; }).join('') + '</tr></thead><tbody>';
    if (!list.length) h += '<tr><td colspan="' + cols.length + '" class="note">' + (n ? 'No learner matches the search.' : 'No learner has signed in yet. Scores appear here as soon as a signed-in learner takes a quiz.') + '</td></tr>';
    list.forEach(function (r) {
      h += '<tr class="tv-row' + (openId === r.user_id ? ' on' : '') + '" data-id="' + r.user_id + '" tabindex="0"><td><b>' + esc(r.name) + '</b></td><td>' + esc(r.email) + '</td><td>' + (r.units_passed || 0) + ' / ' + units.length + '</td><td>' + r.avg + '%</td><td>' + (r.final_best == null ? '–' : r.final_best + '%') + '</td><td><b>' + (r.score || 0) + '</b></td><td>' + day(r.updated_at) + '</td><td>' + r.mods + ' / ' + C.modules.length + (r.completed ? ' ✓' : '') + '</td></tr>';
      if (openId === r.user_id) {
        h += '<tr class="tv-detail"><td colspan="' + cols.length + '"><div class="tv-grid">' + all.map(function (un) {
          var x = r.u[un.id];
          return '<div class="' + (x ? (x.passed ? 'p' : 't') : '') + '"><b>' + (un.id === 'final' ? '★' : un.id) + '</b> ' + esc(un.title) + '<small>' + (x ? (x.sub ? 'score ' + x.best + '% · submitted ' + (x.at || '') + (x.total ? ' · ' + x.right + '/' + x.total + ' right' : '') : 'best ' + x.best + '% · ' + x.tries + ' attempt' + (x.tries > 1 ? 's' : '') + ' (before one-attempt quizzes)') : 'not submitted') + '</small></div>';
        }).join('') + '</div><p class="note">Signed up ' + day(r.created_at) + '.</p></td></tr>';
      }
    });
    h += '</tbody></table></div><p class="note">Scores are what each learner\'s browser reported. They are for following self-study, not for marked exams.</p>';
    box.innerHTML = h;

    var q = document.getElementById('tv-q');
    q.oninput = function () { query = q.value; var p = q.selectionStart; draw(); var q2 = document.getElementById('tv-q'); q2.focus(); q2.setSelectionRange(p, p); };
    document.getElementById('tv-csv').onclick = csv;
    document.getElementById('tv-re').onclick = function () { msg('Loading…'); load(); };
    document.getElementById('tv-out').onclick = MoocCloud.signOut;
    [].forEach.call(box.querySelectorAll('th button'), function (b) { b.onclick = function () { var k = b.dataset.k; sortDir = sortKey === k ? -sortDir : (k === 'name' || k === 'email' ? 1 : -1); sortKey = k; draw(); }; });
    [].forEach.call(box.querySelectorAll('tr.tv-row'), function (tr) {
      var go = function () { openId = openId === tr.dataset.id ? null : tr.dataset.id; draw(); };
      tr.onclick = go; tr.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
  }

  function csv() {
    var head = ['name', 'email', 'course_score', 'units_passed', 'avg_unit', 'final_best', 'modules_completed', 'completed', 'last_active', 'signed_up'].concat(all.map(function (u) { return 'best_' + u.id; }));
    var lines = [head.join(',')];
    rows.forEach(function (r) {
      var v = [r.name, r.email, r.score, r.units_passed, r.avg, r.final_best, r.mods, r.completed ? 'yes' : 'no', (r.updated_at || '').slice(0, 10), (r.created_at || '').slice(0, 10)]
        .concat(all.map(function (u) { return r.u[u.id] ? r.u[u.id].best : ''; }));
      lines.push(v.map(function (x) { x = x == null ? '' : String(x); if (/^[=+\-@]/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(','));
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }));
    a.download = C.id + '-class-scores-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }
})();
