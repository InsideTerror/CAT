// Brand kit: colour swatches (click to copy) and the email signature generator.
(function () {
  // ---------- Palette ----------
  var PALETTE = [
    ['Black', '#060606', 'Page background'],
    ['Slate', '#0f0f11', 'Sections, cards'],
    ['Slate 2', '#18171a', 'Raised panels'],
    ['Hairline', '#2c2a2e', 'Borders, dividers'],
    ['Oxblood', '#8b0101', 'Primary buttons'],
    ['Oxblood Dim', '#520000', 'Pressed, gradients'],
    ['Red Hi', '#c62a2a', 'Edges, errors, active'],
    ['Gold', '#d3af37', 'Logo, accents'],
    ['Gold Hi', '#e4c45a', 'Labels, focus'],
    ['Teal', '#0b7189', 'Tags, borders'],
    ['Teal Hi', '#3aa6c0', 'Links, confirmation'],
    ['Paper', '#ece8df', 'Text on dark'],
    ['Paper Dim', '#b3aea4', 'Secondary text'],
    ['Steel', '#8b8a8e', 'Meta, captions']
  ];

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
    return Promise.resolve();
  }

  var wrap = document.getElementById('swatches');
  if (wrap) {
    PALETTE.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.setAttribute('aria-label', c[0] + ' ' + c[1] + ', copy hex code');
      b.innerHTML = '<div class="swatch-chip"></div><div class="swatch-meta">' +
        '<span class="swatch-name"></span><span class="swatch-hex"></span><span class="swatch-use"></span></div>';
      b.querySelector('.swatch-chip').style.background = c[1];
      b.querySelector('.swatch-name').textContent = c[0];
      b.querySelector('.swatch-hex').textContent = c[1].toUpperCase();
      b.querySelector('.swatch-use').textContent = c[2];
      b.addEventListener('click', function () {
        copyText(c[1].toUpperCase()).then(function () {
          b.classList.add('copied');
          setTimeout(function () { b.classList.remove('copied'); }, 1400);
        });
      });
      wrap.appendChild(b);
    });
  }

  document.querySelectorAll('[data-copy]').forEach(function (el) {
    el.addEventListener('click', function () {
      var label = el.textContent;
      copyText(el.getAttribute('data-copy')).then(function () {
        el.textContent = 'Copied ✓';
        setTimeout(function () { el.textContent = label; }, 1400);
      });
    });
  });

  // ---------- Signature generator ----------
  var form = document.getElementById('sig-form');
  if (!form) return;

  var CAT_LOGO = 'https://catcorporation.top/images/brand/cat-mark-email.png';
  var CAT_STYLE = { bar: '#8b0101', title: '#8b0101', accent: '#a8861f', logo: CAT_LOGO, logoName: 'CAT logo', logoAlt: 'CAT Corp.' };
  var COMPANIES = {
    cat:     { name: 'CAT Corporation', web: 'catcorporation.top', s: CAT_STYLE },
    core:    { name: 'C.O.R.E. — Railway Engineering', web: 'corerail.dpdns.org',
               s: { bar: '#c1502f', title: '#c1502f', accent: '#a9812f', logo: 'https://corerail.dpdns.org/assets/mark.png', logoName: 'C.O.R.E. mark', logoAlt: 'C.O.R.E.' } },
    ganz:    { name: 'Ganz Steelworks', web: 'catcorporation.top', parent: true, s: CAT_STYLE },
    halberd: { name: 'Halberd & Hems', web: 'catcorporation.top', parent: true, s: CAT_STYLE }
  };

  var $ = function (id) { return document.getElementById(id); };
  var preview = $('sig-preview'), status = $('sig-status');

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function nb(s) { return esc(s).replace(/ /g, '&nbsp;'); }
  function cleanUrl(w) { return String(w).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''); }

  function buildSignature(v) {
    var s = v.style;
    var F_D = "'Arial Narrow',Arial,Helvetica,sans-serif",
        F_M = "'Courier New',Courier,monospace";
    var ink = '#141414';
    var lines = [];
    function item(letter, href, label) {
      lines.push('<span style="color:' + s.accent + ';">' + letter + '&nbsp;</span>&nbsp;<a href="' + esc(href) + '" style="color:' + ink + ';text-decoration:none;">' + label + '</a>');
    }
    if (v.phone) item('T', 'tel:' + v.phone.replace(/[^\d+]/g, ''), nb(v.phone));
    if (v.email) item('E', 'mailto:' + v.email, esc(v.email));
    if (v.web) { var w = cleanUrl(v.web); item('W', 'https://' + w, esc(w)); }

    var text =
      '<div style="font-family:' + F_D + ';font-size:20px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;line-height:24px;color:' + ink + ';">' + esc(v.name || 'Your Name') + '</div>' +
      (v.title ? '<div style="font-family:' + F_M + ';font-size:12px;letter-spacing:2px;text-transform:uppercase;line-height:18px;color:' + s.title + ';padding-top:2px;">' + esc(v.title) + '</div>' : '') +
      '<div style="font-family:' + F_D + ';font-size:13px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;line-height:18px;color:' + s.accent + ';padding-top:8px;">' + esc(v.company) + '</div>' +
      (v.parent ? '<div style="font-family:' + F_M + ';font-size:10px;letter-spacing:1px;text-transform:uppercase;line-height:14px;color:#77737a;">A CAT Corporation company</div>' : '') +
      '<div style="border-top:1px dashed #b3aea4;margin:8px 0 6px 0;width:260px;font-size:0;line-height:0;">&nbsp;</div>' +
      '<div style="font-family:' + F_M + ';font-size:12px;line-height:20px;color:#58555a;">' + lines.join('<br>') + '</div>';

    var logoCell = v.logo
      ? '<td style="padding:0 16px 0 0;vertical-align:top;"><img src="' + s.logo + '" width="72" height="72" alt="' + esc(s.logoAlt) + '" style="display:block;border:0;width:72px;height:72px;"></td>'
      : '';

    return '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Georgia,\'Times New Roman\',serif;color:' + ink + ';"><tr>' +
      logoCell +
      '<td style="border-left:4px solid ' + s.bar + ';padding:2px 0 2px 14px;vertical-align:top;">' + text + '</td>' +
      '</tr></table>';
  }

  function plainSignature(v) {
    return [v.name, v.title, v.company + (v.parent ? ' (a CAT Corporation company)' : ''), '',
      v.phone ? 'T  ' + v.phone : '', v.email ? 'E  ' + v.email : '', v.web ? 'W  ' + cleanUrl(v.web) : '']
      .filter(function (l, i) { return l || i === 3; }).join('\n');
  }

  function values() {
    var co = COMPANIES[$('sig-company').value] || COMPANIES.cat;
    return {
      name: $('sig-name').value.trim(),
      title: $('sig-title').value.trim(),
      company: co.name,
      parent: !!co.parent,
      style: co.s,
      phone: $('sig-phone').value.trim(),
      email: $('sig-email').value.trim(),
      web: $('sig-web').value.trim(),
      logo: $('sig-logo').checked
    };
  }

  var lastCompany = $('sig-company').value;
  function render() {
    // Switching company swaps the website if it was still the previous default.
    var c = $('sig-company').value;
    if (c !== lastCompany) {
      if (cleanUrl($('sig-web').value) === COMPANIES[lastCompany].web) $('sig-web').value = COMPANIES[c].web;
      lastCompany = c;
    }
    $('sig-logo-label').textContent = 'Show the ' + COMPANIES[c].s.logoName;
    preview.innerHTML = buildSignature(values());
    status.textContent = '';
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);

  function say(msg) { status.textContent = msg; }

  $('sig-copy-html').addEventListener('click', function () {
    copyText(buildSignature(values())).then(function () { say('HTML copied — paste it into the signature editor’s Source mode.'); },
      function () { say('Could not copy automatically — select the preview and copy it manually.'); });
  });

  $('sig-copy').addEventListener('click', function () {
    var v = values(), html = buildSignature(v), text = plainSignature(v);
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write && window.isSecureContext) {
      navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' })
      })]).then(function () { say('Signature copied — paste it into your mail app’s signature box.'); }, fallback);
    } else { fallback(); }

    function fallback() {
      var range = document.createRange();
      range.selectNodeContents(preview);
      var sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      sel.removeAllRanges();
      say(ok ? 'Signature copied — paste it into your mail app’s signature box.'
             : 'Could not copy automatically — select the preview and press Ctrl+C.');
    }
  });

  render();
})();
