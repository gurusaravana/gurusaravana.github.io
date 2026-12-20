/* Self-paced unit pages: study features that sit around the graded quiz.
   - numbers the sections (1.1.1, 1.1.2 ...) and builds the "On this page" box above the unit menu
   - quick checks (<div class="qc">): practice questions with hints, NOT graded, unlimited tries
   - the "PDF / print" button
   Progress of the quick checks is kept in this browser only (localStorage key "mooc-checks:<course id>").
   It never changes the quiz score or the certificate.
   How to write a quick check: HOW-TO-ADD-TEACHING-CONTENT.md, section 35. */
(function () {
  var C = window.MOOC_COURSE || { id: 'x' };
  var KEY = 'mooc-checks:' + C.id;
  var main = document.querySelector('.lmain');
  if (!main) return;
  var status = document.getElementById('mc-status');
  var unitId = status ? status.dataset.unit : '';

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var S = load();
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function math(node) { if (window.renderMathInElement) try { renderMathInElement(node, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }] }); } catch (e) {} }
  function num(s) {
    s = String(s).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/%$/, '');
    var f = s.match(/^(-?[\d.]+)\/(-?[\d.]+)$/); if (f) return parseFloat(f[1]) / parseFloat(f[2]);
    return /^-?[\d.]+(e-?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  }

  /* ---------- numbered sections + "On this page" ---------- */
  var heads = [].slice.call(main.querySelectorAll('section.lsec > h2'));
  var toc = el('div', 'mc-toc'); toc.id = 'mc-toc';
  var tl = '<div class="toc-h">On this page</div><ol>';
  heads.forEach(function (h, i) {
    var sec = h.parentNode, n = (unitId ? unitId + '.' : '') + (i + 1);
    if (!sec.id) sec.id = 's' + (i + 1);
    h.insertAdjacentHTML('afterbegin', '<span class="secno">' + n + '</span> ');
    h.insertAdjacentHTML('beforeend', ' <a class="anchor" href="#' + sec.id + '" aria-label="Link to this section">#</a>');
    var label = h.cloneNode(true); [].slice.call(label.querySelectorAll('.secno,.anchor')).forEach(function (x) { x.remove(); });
    tl += '<li><a href="#' + sec.id + '"><span class="n">' + n + '</span>' + esc(label.textContent.trim()) + '</a></li>';
  });
  tl += '</ol><div class="toc-qc" hidden><span class="mc-bar"><b></b></span><small></small></div>';
  toc.innerHTML = tl;
  var side = document.getElementById('mc-side');
  if (side && heads.length) side.insertBefore(toc, side.firstChild);

  /* highlight the section being read */
  if ('IntersectionObserver' in window && heads.length) {
    var links = toc.querySelectorAll('li a');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        [].forEach.call(links, function (a) { a.parentNode.classList.toggle('here', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    heads.forEach(function (h) { io.observe(h.parentNode); });
  }

  /* ---------- print / PDF ---------- */
  [].forEach.call(document.querySelectorAll('.lx-print'), function (b) {
    b.addEventListener('click', function () { document.body.classList.add('printing'); window.print(); setTimeout(function () { document.body.classList.remove('printing'); }, 500); });
  });

  /* ---------- quick checks ---------- */
  var checks = [].slice.call(main.querySelectorAll('.qc'));
  var TYPES = { one: 'Multiple choice', num: 'Your answer', predict: 'Predict, then reveal', words: 'In your own words' };

  function progress() {
    var box = toc.querySelector('.toc-qc'); if (!checks.length) return;
    var done = checks.filter(function (q) { return S[q.dataset.id]; }).length;
    box.hidden = false;
    box.querySelector('b').style.width = Math.round(100 * done / checks.length) + '%';
    box.querySelector('small').textContent = done + ' of ' + checks.length + ' quick checks done';
    var ln = document.getElementById('lx-qc-line'); if (ln) ln.textContent = done + ' of ' + checks.length + ' done';
  }

  checks.forEach(function (q, qi) {
    var type = q.dataset.type || 'one', id = q.dataset.id || (unitId + '-' + qi);
    q.dataset.id = id;
    var ans = q.querySelector('.qc-ans'), src = q.querySelector('.qc-src'), key = q.querySelector('.qc-key'), myth = q.querySelector('.qc-myth');
    var hints = q.querySelector('ol.qc-hints'), hintItems = hints ? [].slice.call(hints.children) : [];
    [ans, src, key, myth].forEach(function (x) { if (x) x.hidden = true; });
    if (hints) { hints.hidden = true; hintItems.forEach(function (li) { li.hidden = true; }); }

    var head = el('div', 'qc-head', '<span class="qc-tag">Quick check</span><span class="qc-type">' + TYPES[type] + '</span><span class="qc-pill">Practice · not graded</span>');
    q.insertBefore(head, q.firstChild);
    var bar = el('div', 'qc-bar'), fb = el('div', 'qc-fb'); fb.setAttribute('aria-live', 'polite');
    var tries = 0, shown = 0;
    function btn(txt, cls) { var b = el('button', 'btn ' + (cls || ''), txt); b.type = 'button'; bar.appendChild(b); return b; }
    function nextHint() { if (shown < hintItems.length) { hints.hidden = false; hintItems[shown].hidden = false; shown++; } if (hb) { hb.textContent = 'Hint ' + Math.min(shown + 1, hintItems.length) + ' of ' + hintItems.length; hb.hidden = shown >= hintItems.length; } }
    function finish(ok, rec) {
      q.classList.add('done'); q.classList.toggle('qc-ok', !!ok);
      if (ans) ans.hidden = false; if (src) src.hidden = false; if (myth) myth.hidden = false; if (key) key.hidden = false;
      if (hints) { hints.hidden = !hintItems.length; hintItems.forEach(function (li) { li.hidden = false; }); }
      bar.querySelectorAll('button:not(.again)').forEach(function (b) { b.hidden = true; });
      if (again) again.hidden = false;
      math(q);
      if (rec) { S[id] = rec; store(S); progress(); }
    }
    var hb = null;
    var again = el('button', 'btn ghost again', 'Try again'); again.type = 'button'; again.hidden = true;
    if (!q.id) q.id = 'qc-' + id.replace(/[^\w-]/g, '-');

    if (type === 'one' || type === 'predict') {
      var ol = q.querySelector('ol:not(.qc-hints)'); ol.className = 'qopts';
      var right = +q.dataset.answer;
      [].slice.call(ol.children).forEach(function (li, k) {
        li.dataset.i = k + 1;
        var lab = el('label'), inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'qc_' + qi; inp.value = k + 1;
        lab.appendChild(inp); var sp = el('span'); while (li.firstChild) sp.appendChild(li.firstChild); lab.appendChild(sp); li.appendChild(lab);
      });
      /* options are shown in a random order (the right answer is often written first) */
      if (!q.hasAttribute('data-fixed')) { var lis = [].slice.call(ol.children); for (var j = lis.length - 1; j > 0; j--) { var r0 = Math.floor(Math.random() * (j + 1)), t0 = lis[j]; lis[j] = lis[r0]; lis[r0] = t0; } lis.forEach(function (li) { ol.appendChild(li); }); }
      q.insertBefore(bar, ans || null); q.insertBefore(fb, bar.nextSibling);
      var go = btn(type === 'predict' ? 'Lock in my prediction' : 'Check');
      var reveal = type === 'predict' ? btn('Reveal', 'ghost') : null; if (reveal) reveal.hidden = true;
      if (hintItems.length) { hb = btn('Hint 1 of ' + hintItems.length, 'ghost'); hb.addEventListener('click', nextHint); }
      var show = btn('Show the answer', 'ghost'); show.hidden = true;
      function picked() { var c = ol.querySelector('input:checked'); return c ? +c.value : 0; }
      function mark(p) { [].forEach.call(ol.children, function (li) { var i = +li.dataset.i; li.classList.toggle('right', i === right); li.classList.toggle('wrong', i === p && p !== right); }); }
      go.addEventListener('click', function () {
        var p = picked(); if (!p) { fb.textContent = 'Choose an answer first.'; return; }
        if (type === 'predict') {
          ol.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
          fb.textContent = 'Prediction locked in. Now reveal what really happens.'; go.hidden = true; reveal.hidden = false; return;
        }
        tries++;
        if (p === right) { mark(p); fb.innerHTML = '<b class="good">Right.</b>'; finish(true, { ok: 1, p: p }); return; }
        ol.querySelector('li[data-i="' + p + '"]').classList.add('wrong');
        fb.innerHTML = '<b class="bad">Not quite.</b> ' + (shown < hintItems.length ? 'Here is a hint. Try again.' : 'Try again.');
        nextHint(); if (tries >= 2) show.hidden = false;
      });
      if (reveal) reveal.addEventListener('click', function () {
        var p = picked(); mark(p);
        fb.innerHTML = p === right ? '<b class="good">Your prediction was right.</b>' : '<b class="bad">Not what you predicted.</b> The highlighted answer is what happens.';
        finish(p === right, { ok: p === right ? 1 : 0, p: p });
      });
      show.addEventListener('click', function () { mark(picked()); fb.textContent = 'Here is the answer. Read why, then try the next one.'; finish(false, { ok: 0, p: picked() }); });
      if (S[id]) { var r = S[id]; var inp0 = ol.querySelector('input[value="' + r.p + '"]'); if (inp0) inp0.checked = true; ol.querySelectorAll('input').forEach(function (i) { i.disabled = true; }); mark(r.p); fb.innerHTML = r.ok ? '<b class="good">Done.</b> You answered this one.' : 'Done. The answer is shown below.'; finish(r.ok); }
    }

    if (type === 'num') {
      var w = el('div', 'qnum', '<label>Your answer <input type="text" inputmode="decimal" autocomplete="off"></label>' + (q.dataset.unitLabel ? '<span>' + esc(q.dataset.unitLabel) + '</span>' : ''));
      var inp = w.querySelector('input');
      q.insertBefore(w, hints || ans || null); q.insertBefore(bar, ans || null); q.insertBefore(fb, bar.nextSibling);
      var goN = btn('Check');
      if (hintItems.length) { hb = btn('Hint 1 of ' + hintItems.length, 'ghost'); hb.addEventListener('click', nextHint); }
      var showN = btn('Show the answer', 'ghost'); showN.hidden = true;
      var target = parseFloat(q.dataset.answer), tol = q.dataset.tol || '2%';
      function close(v) { var t = /%$/.test(tol) ? Math.abs(target) * parseFloat(tol) / 100 : parseFloat(tol); return Math.abs(v - target) <= Math.max(t, 1e-9); }
      function checkN() {
        var v = num(inp.value); if (isNaN(v)) { fb.textContent = 'Type a number (a fraction such as 1/21 is fine).'; return; }
        tries++;
        if (close(v)) { fb.innerHTML = '<b class="good">Right.</b>'; inp.disabled = true; finish(true, { ok: 1, v: inp.value }); return; }
        fb.innerHTML = '<b class="bad">Not quite.</b> ' + (shown < hintItems.length ? 'Here is a hint. Try again.' : 'Try again.');
        nextHint(); if (tries >= 2) showN.hidden = false;
      }
      goN.addEventListener('click', checkN);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); checkN(); } });
      showN.addEventListener('click', function () { inp.disabled = true; fb.textContent = 'Here is the worked answer.'; finish(false, { ok: 0, v: inp.value }); });
      if (S[id]) { inp.value = S[id].v || ''; inp.disabled = true; fb.innerHTML = S[id].ok ? '<b class="good">Done.</b> You answered this one.' : 'Done. The worked answer is shown below.'; finish(S[id].ok); }
    }

    if (type === 'words') {
      var ta = el('textarea'); ta.rows = 4; ta.placeholder = 'Write two or three sentences. Only you can see this; it stays in this browser.';
      ta.setAttribute('aria-label', 'Your answer in your own words');
      q.insertBefore(ta, key || ans || null); q.insertBefore(bar, key || ans || null); q.insertBefore(fb, bar.nextSibling);
      var goW = btn('Compare with the key points');
      goW.addEventListener('click', function () {
        if (ta.value.trim().length < 20) { fb.textContent = 'Write a little more first (at least a sentence), then compare.'; return; }
        fb.textContent = 'Compare your answer with the key points below. Did you cover each one?';
        finish(true, { ok: 1, t: ta.value.slice(0, 2000) });
      });
      if (S[id]) { ta.value = S[id].t || ''; fb.textContent = 'Your saved answer. Compare it with the key points below.'; finish(true); }
    }

    bar.appendChild(again);
    if (hints && fb.parentNode) fb.parentNode.insertBefore(hints, fb.nextSibling); /* hints sit under the feedback line */
    again.addEventListener('click', function () { delete S[id]; store(S); location.hash = q.id; location.reload(); });
  });
  progress();
})();
