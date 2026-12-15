// Job application: five-step intake with a saved draft, sent to /api/apply.
(function () {
  var form = document.getElementById('applicationForm');
  if (!form) return;

  var DRAFT_KEY = 'cat-apply-draft-v1';
  var panels = Array.prototype.slice.call(form.querySelectorAll('.panel'));
  var stepBtns = Array.prototype.slice.call(document.querySelectorAll('#steps button'));
  var backBtn = document.getElementById('backBtn');
  var nextBtn = document.getElementById('nextBtn');
  var submitBtn = document.getElementById('submitBtn');
  var errorBox = document.getElementById('form-error');
  var draftState = document.getElementById('draft-state');
  var loadedAt = Date.now();

  var DEPT_LABELS = {
    'Engineering': 'Engineering', 'Legal': 'Legal Department', 'Marketing': 'Marketing',
    'Accounting': 'Accounting', 'Security': 'Security',
    'CORE-Logistics': 'C.O.R.E. Logistics', 'Global-Service': 'CAT Global Service'
  };
  var FIELDS = ['name', 'email', 'phone', 'nationality', 'residence', 'department', 'employment', 'workMode',
    'start', 'experience', 'languages', 'title', 'employer', 'resume', 'portfolio', 'summary', 'motivation'];
  var EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

  var step = 0, reached = 0, appId, urlDept = '';

  function el(id) { return document.getElementById(id); }
  function newId() {
    return 'CAT-' + Math.floor(1000 + Math.random() * 9000) + '-' + String.fromCharCode(65 + Math.floor(Math.random() * 26));
  }

  // ---------- values ----------
  function get(name) {
    var f = form.elements[name];
    if (!f) return '';
    if (f instanceof RadioNodeList) return f.value || '';
    return (f.value || '').trim();
  }
  function set(name, v) {
    var f = form.elements[name];
    if (!f || v == null) return;
    if (f instanceof RadioNodeList) {
      Array.prototype.forEach.call(f, function (r) { r.checked = r.value === v; });
    } else { f.value = v; }
  }
  function values() {
    var o = {};
    FIELDS.forEach(function (k) { o[k] = get(k); });
    return o;
  }

  // ---------- draft ----------
  var saveTimer;
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ appId: appId, step: step, reached: reached, urlDept: urlDept, v: values(), at: Date.now() }));
        draftState.textContent = 'Draft saved';
      } catch (e) { /* private mode: ignore */ }
    }, 400);
  }
  function loadDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!d || !d.v || Date.now() - d.at > 30 * 24 * 3600 * 1000) return null;
      return d;
    } catch (e) { return null; }
  }

  // ---------- errors ----------
  function fieldError(input, msg) {
    var wrap = input.closest('.field');
    var box = wrap && wrap.querySelector('.field-error');
    if (wrap && !box) {
      box = document.createElement('div');
      box.className = 'field-error';
      wrap.appendChild(box);
    }
    if (box) box.textContent = msg || '';
    if (input.setAttribute) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    if (wrap) wrap.classList.toggle('has-error', !!msg);
  }
  function clearErrors(panel) {
    panel.querySelectorAll('.field-error').forEach(function (b) { b.textContent = ''; });
    panel.querySelectorAll('.has-error').forEach(function (w) { w.classList.remove('has-error'); });
    panel.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
  }
  function validUrl(s) {
    if (!s) return true;
    try {
      var u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
      return /^https?:$/.test(u.protocol) && u.hostname.indexOf('.') > 0;
    } catch (e) { return false; }
  }

  // Returns the first invalid element of a step (or null).
  function validate(i) {
    var p = panels[i], bad = [];
    clearErrors(p);
    function need(cond, input, msg) { if (!cond) { fieldError(input, msg); bad.push(input); } }
    if (i === 0) {
      need(get('name').length >= 2, el('name'), 'Please enter your full name.');
      need(EMAIL_RE.test(get('email')), el('email'), get('email') ? 'That email address doesn’t look right.' : 'Please enter your email address.');
    }
    if (i === 1) {
      var ok = !!DEPT_LABELS[get('department')];
      el('err-department').textContent = ok ? '' : 'Please choose a department.';
      el('dept-tiles').closest('.field').classList.toggle('has-error', !ok);
      if (!ok) bad.push(form.querySelector('input[name="department"]'));
    }
    if (i === 2) {
      var x = get('experience'), n = Number(x);
      need(x !== '' && Number.isInteger(n) && n >= 0 && n <= 60, el('experience'), 'Enter a whole number of years, 0–60.');
      need(validUrl(get('resume')), el('resume'), 'That isn’t a valid web link.');
      need(validUrl(get('portfolio')), el('portfolio'), 'That isn’t a valid web link.');
    }
    if (i === 3) {
      need(get('summary').length >= 40, el('summary'), get('summary') ? 'A little more, please — at least a few sentences.' : 'Please write a short professional summary.');
    }
    if (i === 4) {
      var c = el('consent').checked;
      el('err-consent').textContent = c ? '' : 'Please confirm the declaration to submit.';
      if (!c) bad.push(el('consent'));
    }
    return bad[0] || null;
  }

  // ---------- review ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(s) {
    if (!s) return 'Immediately';
    var d = new Date(s + 'T00:00:00');
    return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function buildReview() {
    var v = values();
    var groups = [
      [0, 'Identity', [['Name', v.name], ['Email', v.email], ['Phone', v.phone], ['Nationality', v.nationality], ['Residence', v.residence]]],
      [1, 'Position', [['Department', DEPT_LABELS[v.department] || ''], ['Employment', v.employment], ['Arrangement', v.workMode], ['Start', fmtDate(v.start)]]],
      [2, 'Experience', [['Years', v.experience], ['Role', [v.title, v.employer].filter(Boolean).join(' · ')], ['Languages', v.languages], ['Resume', v.resume], ['Portfolio', v.portfolio]]],
      [3, 'Statement', [['Summary', v.summary], ['Why CAT', v.motivation]]]
    ];
    el('review').innerHTML = groups.map(function (g) {
      return '<div class="review-group"><div class="review-head"><span>' + esc(g[1]) + '</span>' +
        '<button type="button" class="review-edit" data-goto="' + g[0] + '">Edit</button></div><dl>' +
        g[2].map(function (r) {
          var val = r[1] === '' || r[1] == null ? '<span class="muted">—</span>' : esc(r[1]);
          return '<div class="' + (g[0] === 3 ? 'long' : '') + '"><dt>' + esc(r[0]) + '</dt><dd>' + val + '</dd></div>';
        }).join('') + '</dl></div>';
    }).join('');
  }

  // ---------- navigation ----------
  function show(i, focus) {
    step = i;
    reached = Math.max(reached, i);
    panels.forEach(function (p, k) { p.hidden = k !== i; });
    stepBtns.forEach(function (b, k) {
      var li = b.parentNode;
      li.classList.toggle('current', k === i);
      li.classList.toggle('done', k !== i && k < reached);
      b.disabled = k > reached;
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    backBtn.style.visibility = i === 0 ? 'hidden' : 'visible';
    var last = i === panels.length - 1;
    nextBtn.classList.toggle('hidden', last);
    submitBtn.classList.toggle('hidden', !last);
    if (last) buildReview();
    el('meter').style.width = ((i + 1) / panels.length * 100) + '%';
    el('meter-text').textContent = 'Section ' + (i + 1) + ' of ' + panels.length;
    errorBox.classList.remove('show');
    if (focus) {
      var top = document.querySelector('.intake').getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
      var first = panels[i].querySelector('input:not([type=hidden]), textarea');
      if (first && i !== panels.length - 1) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
    }
    saveDraft();
  }

  function next() {
    var bad = validate(step);
    if (bad) { bad.focus(); return; }
    show(Math.min(step + 1, panels.length - 1), true);
  }

  nextBtn.addEventListener('click', next);
  backBtn.addEventListener('click', function () { show(Math.max(step - 1, 0), true); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-goto]');
    if (!b || b.disabled) return;
    var target = Number(b.getAttribute('data-goto'));
    // Going forward through the rail still requires the steps in between to be valid.
    for (var k = step; k < target; k++) {
      var bad = validate(k);
      if (bad) { show(k, false); bad.focus(); return; }
    }
    show(target, true);
  });

  // Enter in a text field moves on instead of submitting early.
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && step < panels.length - 1) {
      e.preventDefault();
      next();
    }
  });

  // Live: re-check a field once it has shown an error; counters; draft.
  form.addEventListener('input', function (e) {
    var c = document.querySelector('[data-count-for="' + e.target.id + '"]');
    if (c) c.textContent = e.target.value.length;
    if (e.target.closest('.has-error')) validate(step);
    saveDraft();
  });
  form.addEventListener('change', function (e) {
    if (e.target.closest('.has-error')) validate(step);
    saveDraft();
  });

  // Years stepper
  form.querySelectorAll('[data-step-by]').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = el('experience');
      var n = Math.max(0, Math.min(60, (parseInt(i.value, 10) || 0) + Number(b.getAttribute('data-step-by'))));
      i.value = n;
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  // ---------- submit ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var k = 0; k < panels.length; k++) {
      var bad = validate(k);
      if (bad) { show(k, false); bad.focus(); return; }
    }
    var v = values();
    v.appId = appId;
    v.consent = true;
    v.t = loadedAt;
    v.botcheck = el('botcheck').value;

    submitBtn.disabled = true;
    backBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    errorBox.classList.remove('show');

    fetch('/api/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(v)
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.success) throw new Error(res.j.message || 'Something went wrong. Please try again.');
        try { localStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
        el('done-name').textContent = v.name.split(' ')[0] || 'applicant';
        el('done-ref').textContent = res.j.reference || appId;
        el('done-email').textContent = v.email;
        form.classList.add('hidden');
        document.querySelector('.intake').classList.add('is-done');
        stepBtns.forEach(function (b) { b.parentNode.classList.add('done'); b.parentNode.classList.remove('current'); b.disabled = true; });
        el('meter').style.width = '100%';
        el('meter-text').textContent = 'Submitted';
        draftState.textContent = '';
        var done = el('done');
        done.classList.remove('hidden');
        done.focus();
        window.scrollTo({ top: document.querySelector('.intake').getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
      })
      .catch(function (err) {
        errorBox.textContent = err.message === 'Failed to fetch'
          ? 'No connection. Check your internet and try again — your answers are saved.'
          : err.message;
        errorBox.classList.add('show');
        submitBtn.disabled = false;
        backBtn.disabled = false;
        submitBtn.textContent = 'Submit Application';
      });
  });

  // ---------- start ----------
  var draft = loadDraft();
  var start = 0;
  if (draft) {
    appId = draft.appId;
    Object.keys(draft.v).forEach(function (k) { set(k, draft.v[k]); });
    reached = Math.min(draft.reached || 0, panels.length - 1);
    start = Math.min(draft.step || 0, reached);
    draftState.textContent = 'Draft restored';
  }
  if (!appId || !/^CAT-\d{4}-[A-Z]$/.test(appId)) appId = newId();
  el('appID').textContent = appId;

  // ?dept= from the careers page pre-selects the department, but only once per link,
  // so a reload doesn't undo a different choice made in the form.
  var dept = new URLSearchParams(location.search).get('dept');
  if (dept && DEPT_LABELS[dept] && !(draft && draft.urlDept === dept)) set('department', dept);
  urlDept = dept || (draft && draft.urlDept) || '';

  ['summary', 'motivation'].forEach(function (id) {
    var c = document.querySelector('[data-count-for="' + id + '"]');
    if (c) c.textContent = el(id).value.length;
  });
  show(start, false);
})();
