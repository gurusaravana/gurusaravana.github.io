/* Self-paced courses: optional sign-in and cloud saving of quiz scores (Supabase).
   - Does nothing until assets/js/mooc-config.js has a url and key. Then every course page gets a
     "Sign in" button in the top bar. Learners can sign in with Google or with email + password.
   - Signed in: progress is merged with the copy in the learner's account (best score wins for each
     unit) and saved back after every quiz, so it follows the learner to any device.
   - Not signed in: everything keeps working from this browser only (localStorage), as before.
   - The teacher page (mooc/<course>/teacher.html) uses the same sign-in through window.MoocCloud.
   Database tables and security rules: supabase/setup.sql. Guide: HOW-TO-ADD-TEACHING-CONTENT.md, section 33. */
(function () {
  var CFG = window.MOOC_CLOUD || {};
  var root = document.documentElement;
  if (!CFG.url || !CFG.key || /YOUR|xxxx/i.test(CFG.url)) { root.classList.add('mc-local'); return; }
  root.classList.add('mc-cloud');

  var here = document.currentScript && document.currentScript.src;
  var vendor = (here ? here.replace(/js\/mooc-cloud\.js.*$/, '') : '../../assets/') + 'vendor/supabase/supabase.js';
  var TABLE = 'mooc_progress';
  var sb = null, user = null, readyFns = [], authFns = [], lastSaved = null, state = 'idle';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function displayName(u) { if (!u) return ''; var m = u.user_metadata || {}; return m.full_name || m.name || (u.email || '').split('@')[0]; }
  function hhmm(d) { return d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''; }

  /* ---------- public helper used by the teacher page ---------- */
  window.MoocCloud = {
    ready: function (fn) { if (sb) fn(sb); else readyFns.push(fn); },
    onAuth: function (fn) { authFns.push(fn); if (sb) fn(user); },
    user: function () { return user; },
    signIn: openDialog,
    signOut: function () { return sb && sb.auth.signOut(); },
    table: TABLE
  };

  /* ---------- load the Supabase library, then start ---------- */
  var s = document.createElement('script'); s.src = vendor; s.onload = start;
  s.onerror = function () { root.classList.remove('mc-cloud'); root.classList.add('mc-local'); };
  document.head.appendChild(s);

  function start() {
    try { sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); }
    catch (e) { console.warn('Supabase setup failed', e); return; }
    readyFns.splice(0).forEach(function (fn) { fn(sb); });
    drawChip(); drawCard();
    sb.auth.onAuthStateChange(function (ev, session) {
      var u = session ? session.user : null, changed = (u && u.id) !== (user && user.id);
      user = u; window.MOOC_USER = u; root.classList.toggle('mc-signedin', !!u);
      if (ev === 'PASSWORD_RECOVERY') { openDialog('newpass'); }
      /* Run the database work outside the auth callback (Supabase recommends this). */
      setTimeout(function () {
        if (changed) { if (u) onSignedIn(u); else if (ev === 'SIGNED_OUT') onSignedOut(); }
        drawChip(); drawCard();
        authFns.forEach(function (fn) { try { fn(u); } catch (e) {} });
        if (u && dlg && dlg.open && mode !== 'newpass') dlg.close();
      }, 0);
    });
  }

  /* ---------- merging two copies of the progress (this browser + the account) ---------- */
  function mergeUnit(a, b) {
    if (!a) return b; if (!b) return a;
    /* one-submission quizzes: the earliest submission is the one that counts */
    if (a.sub || b.sub) { if (a.sub && b.sub) return a.sub <= b.sub ? a : b; return a.sub ? a : b; }
    var newer = (a.ts || 0) >= (b.ts || 0) ? a : b, older = newer === a ? b : a, r = {}, k;
    for (k in older) r[k] = older[k]; for (k in newer) r[k] = newer[k];
    r.best = Math.max(a.best || 0, b.best || 0);
    r.passed = !!(a.passed || b.passed);
    r.tries = Math.max(a.tries || 0, b.tries || 0);
    if (a.first && b.first) r.first = a.first < b.first ? a.first : b.first;
    var p = [a.passedOn, b.passedOn].filter(Boolean).sort(); if (p.length) r.passedOn = p[0];
    return r;
  }
  function merge(local, remote) {
    var out = { units: {}, name: '', owner: user && user.id }, k;
    local = local || { units: {} }; remote = remote || { units: {} };
    for (k in remote.units) out.units[k] = remote.units[k];
    for (k in local.units) out.units[k] = mergeUnit(local.units[k], out.units[k]);
    var ln = local.name || '', rn = remote.name || '';
    out.name = ln && rn ? ((local.nameTs || 0) >= (remote.nameTs || 0) ? ln : rn) : (ln || rn);
    out.nameTs = Math.max(local.nameTs || 0, remote.nameTs || 0) || undefined;
    return out;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ---------- reading and writing the learner's row ---------- */
  function api() { return window.MOOC_API; }
  function rowFor(d) {
    var A = api(), st = statsOf(d);
    return { user_id: user.id, course: A.course.id, data: d, name: (d.name || displayName(user) || '').slice(0, 80),
      score: st.score, units_passed: st.passed, final_best: st.finalBest, completed: !!st.done, updated_at: new Date().toISOString() };
  }
  function statsOf(d) {
    var A = api(), passed = 0, sum = 0;
    A.units.forEach(function (u) { var r = d.units[u.id]; if (r) { sum += r.best; if (r.passed) passed++; } });
    var fin = d.units.final, fb = fin ? fin.best : null;
    return { passed: passed, finalBest: fb, score: Math.round((sum / A.units.length) * 0.7 + (fb || 0) * 0.3),
      done: A.units.every(function (u) { return !!d.units[u.id]; }) && !!fin };
  }
  function pull() {
    return sb.from(TABLE).select('data').eq('user_id', user.id).eq('course', api().course.id).maybeSingle()
      .then(function (r) { if (r.error) throw r.error; return r.data ? r.data.data : null; });
  }
  function push(d) {
    return sb.from(TABLE).upsert(rowFor(d), { onConflict: 'user_id,course' })
      .then(function (r) { if (r.error) throw r.error; lastSaved = new Date(); });
  }

  var busy = false, again = null, timer = null, pendingReset = false;
  function sync(opt) {
    if (!user || !api()) return Promise.resolve();
    if (busy) { again = opt || {}; return Promise.resolve(); }
    busy = true; setState('saving');
    var reset = (opt && opt.reset) || pendingReset; pendingReset = false;
    var job = reset ? push(api().data()) : pull().then(function (remote) {
      var local = api().data(), merged = merge(local, remote);
      if (!same(merged, local)) api().replace(merged);
      if (!remote || !same(merged, remote)) return push(merged);
      lastSaved = lastSaved || new Date();
    });
    return job.then(function () { setState('saved'); }, function (e) { console.warn('Cloud save failed', e); setState('error', e); })
      .then(function () { busy = false; if (again) { var o = again; again = null; sync(o); } });
  }
  /* called by mooc.js after every local save */
  function hook(d, opt) {
    if (opt && opt.reset) pendingReset = true;
    clearTimeout(timer); timer = setTimeout(function () { sync(opt); }, opt && opt.name ? 1500 : 400);
  }

  function onSignedIn(u) {
    var A = api(); if (!A) return;
    var d = A.data();
    /* progress left in this browser by a DIFFERENT account is not mixed into this one */
    if (d.owner && d.owner !== u.id) A.replace({ units: {}, name: '', owner: u.id });
    if (!A.data().name && displayName(u) && (u.user_metadata || {}).full_name) { var x = A.data(); x.name = u.user_metadata.full_name; A.replace(x); }
    window.MOOC_SYNC = hook;
    sync({});
  }
  function onSignedOut() {
    window.MOOC_SYNC = null; lastSaved = null; setState('idle');
    /* progress stays in the account; clear it here so the next person on this computer starts fresh */
    if (api()) api().replace({ units: {}, name: '' });
  }
  /* coming back to the tab: pick up progress made on another device */
  var lastPull = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && user && api() && Date.now() - lastPull > 30000) { lastPull = Date.now(); sync({}); }
  });

  /* ---------- top bar chip and course-home card ---------- */
  var chip;
  function drawChip() {
    var bar = document.querySelector('header.nav .wrap'); if (!bar) return;
    if (!chip) { chip = document.createElement('button'); chip.type = 'button'; chip.className = 'mc-acct'; chip.onclick = function () { openDialog(user ? 'account' : 'signin'); };
      var th = document.getElementById('theme'); bar.insertBefore(chip, th || null); }
    chip.classList.toggle('on', !!user);
    chip.innerHTML = user ? '<span class="dot" aria-hidden="true">' + esc(displayName(user).charAt(0).toUpperCase()) + '</span><span class="lbl">' + esc(displayName(user).split(' ')[0]) + '</span>' : '<span class="lbl">Sign in</span>';
    chip.title = user ? 'Signed in as ' + (user.email || displayName(user)) : 'Sign in to save your progress in your account';
  }
  function setState(s, e) { state = s; drawCard(e); }
  function drawCard(err) {
    var dash = document.getElementById('mc-dash'); if (!dash) return;
    var card = document.getElementById('mc-acctcard');
    if (!card) { card = document.createElement('div'); card.id = 'mc-acctcard'; card.className = 'mc-acctcard'; dash.parentNode.insertBefore(card, dash); }
    if (!user) {
      card.innerHTML = '<div><b>Save your progress in your account</b><br><span class="note">Sign in with Google or email to keep your scores safe and continue on any phone or computer. Without signing in, scores stay only in this browser.</span></div><button type="button" class="btn">Sign in</button>';
    } else {
      var st = state === 'saving' ? 'Saving…' : state === 'error' ? '<span class="mc-err">Could not reach the server; your scores are safe in this browser and will be saved next time.</span>' : lastSaved ? 'Saved to your account at ' + hhmm(lastSaved) + ' ✓' : 'Connected to your account';
      card.innerHTML = '<div><b>Signed in as ' + esc(displayName(user)) + '</b> <span class="note">(' + esc(user.email || '') + ')</span><br><span class="note">' + st + '</span></div><button type="button" class="btn ghost">Sign out</button>';
    }
    card.querySelector('button').onclick = user ? function () { sb.auth.signOut(); } : function () { openDialog('signin'); };
  }

  /* ---------- sign-in dialog ---------- */
  var dlg, mode = 'signin';
  function openDialog(m) {
    if (!sb) return;
    mode = typeof m === 'string' ? m : 'signin';
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'mc-dlg';
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    drawDialog(); if (!dlg.open) dlg.showModal();
  }
  function drawDialog(msg, bad) {
    var h = '<button type="button" class="mc-x" aria-label="Close">×</button>';
    if (mode === 'account' && user) {
      h += '<h3>Your account</h3><p>Signed in as <b>' + esc(displayName(user)) + '</b><br><span class="note">' + esc(user.email || '') + '</span></p>' +
        '<p class="note">Your quiz scores are saved in this account and in this browser. Sign out on shared computers; your progress stays in your account.</p>' +
        '<div class="qbar"><button type="button" class="btn" data-a="out">Sign out</button></div>';
    } else if (mode === 'newpass') {
      h += '<h3>Choose a new password</h3><form data-a="newpass"><label>New password<input type="password" name="pw" minlength="6" required autocomplete="new-password"></label><div class="qbar"><button class="btn">Save password</button></div></form>';
    } else {
      var up = mode === 'signup';
      h += '<h3>' + (up ? 'Create an account' : 'Sign in') + '</h3><p class="note">Sign in to keep your quiz scores in your account and continue on any device.</p>';
      if (CFG.google !== false) h += '<button type="button" class="btn mc-google" data-a="google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>';
      if (CFG.google !== false && CFG.email !== false) h += '<div class="mc-or"><span>or with email</span></div>';
      if (CFG.email !== false) {
        h += '<form data-a="' + (up ? 'signup' : 'signin') + '">' + (up ? '<label>Your name (for the certificate)<input type="text" name="name" maxlength="80" autocomplete="name" required></label>' : '') +
          '<label>Email<input type="email" name="email" required autocomplete="email"></label>' +
          '<label>Password' + (up ? ' (at least 6 characters)' : '') + '<input type="password" name="pw" minlength="6" required autocomplete="' + (up ? 'new' : 'current') + '-password"></label>' +
          '<div class="qbar"><button class="btn">' + (up ? 'Create account' : 'Sign in') + '</button></div></form>' +
          '<p class="note">' + (up ? 'Already have an account? <a href="#" data-a="to-signin">Sign in</a>' : 'New here? <a href="#" data-a="to-signup">Create an account</a> · <a href="#" data-a="forgot">Forgot password?</a>') + '</p>';
      }
      h += '<p class="note mc-fine">We keep only your name, email and quiz progress, to show your progress and so the course teacher can follow the class. Nothing is shared with anyone else.</p>';
    }
    if (msg) h += '<p class="mc-msg' + (bad ? ' bad' : '') + '" role="status">' + esc(msg) + '</p>';
    dlg.innerHTML = h;
    dlg.querySelector('.mc-x').onclick = function () { dlg.close(); };
    [].forEach.call(dlg.querySelectorAll('[data-a]'), function (b) {
      var a = b.dataset.a;
      if (b.tagName === 'FORM') b.onsubmit = function (e) { e.preventDefault(); act(a, b); };
      else b.onclick = function (e) { e.preventDefault(); act(a, b); };
    });
    var f = dlg.querySelector('input'); if (f && !msg) setTimeout(function () { f.focus(); }, 30);
  }
  function fail(e) { drawDialog(friendly(e), true); }
  function friendly(e) {
    var m = (e && e.message) || String(e);
    if (/Invalid login/i.test(m)) return 'Email or password is not right. Try again, or use "Forgot password?".';
    if (/already registered/i.test(m)) return 'This email already has an account. Sign in instead.';
    if (/not confirmed/i.test(m)) return 'Please open the confirmation email first, then sign in.';
    if (/provider is not enabled/i.test(m)) return 'Google sign-in is not switched on yet. Please use email for now.';
    return m;
  }
  function act(a, form) {
    var v = function (n) { var i = form.querySelector('[name=' + n + ']'); return i ? i.value.trim() : ''; };
    if (a === 'to-signup' || a === 'to-signin') { mode = a.slice(3); return drawDialog(); }
    if (a === 'out') { dlg.close(); return sb.auth.signOut(); }
    if (a === 'google') {
      return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('#')[0] } }).then(function (r) { if (r.error) fail(r.error); });
    }
    var btn = form.querySelector('button.btn'); if (btn) btn.disabled = true;
    var done = function (r) { if (btn) btn.disabled = false; return r; };
    if (a === 'signin') {
      sb.auth.signInWithPassword({ email: v('email'), password: form.querySelector('[name=pw]').value }).then(done).then(function (r) { if (r.error) fail(r.error); });
    } else if (a === 'signup') {
      sb.auth.signUp({ email: v('email'), password: form.querySelector('[name=pw]').value, options: { data: { full_name: v('name') }, emailRedirectTo: location.href.split('#')[0] } })
        .then(done).then(function (r) {
          if (r.error) return fail(r.error);
          if (!r.data.session) { mode = 'signin'; drawDialog('Account created. Open the email we sent you to confirm it, then sign in here.'); }
        });
    } else if (a === 'forgot') {
      var em = (dlg.querySelector('[name=email]') || {}).value;
      if (!em) return drawDialog('Type your email in the box above first, then press "Forgot password?" again.', true);
      sb.auth.resetPasswordForEmail(em.trim(), { redirectTo: location.href.split('#')[0] }).then(function (r) {
        drawDialog(r.error ? 'The reset email could not be sent (' + friendly(r.error) + '). Please ask your teacher to reset your password.' : 'If that email has an account, a reset link is on its way. Open it on this device.', !!r.error);
      });
    } else if (a === 'newpass') {
      sb.auth.updateUser({ password: form.querySelector('[name=pw]').value }).then(done).then(function (r) {
        if (r.error) return fail(r.error); mode = 'account'; drawDialog('Password changed.');
      });
    }
  }
})();
