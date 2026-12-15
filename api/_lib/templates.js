// Email templates for the job application, in the CAT Corporation style.
// Email-safe: tables, inline styles, system fonts (mail apps ignore web fonts).
const SITE = (process.env.SITE_URL || 'https://catcorporation.top').replace(/\/$/, '');
const HOST = SITE.replace(/^https?:\/\//, '');

const C = {
  black: '#060606', slate: '#18171a', paper: '#f4f1ea', ink: '#141414', muted: '#58555a',
  red: '#8b0101', redHi: '#c62a2a', gold: '#d3af37', goldDk: '#9a7b1c', teal: '#0b7189', rule: '#d6cfbf',
};
const F = {
  display: "'Arial Narrow',Arial,Helvetica,sans-serif",
  body: "Georgia,'Times New Roman',serif",
  mono: "'Courier New',Courier,monospace",
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function layout({ eyebrow, title, bodyHtml, footerHtml }) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#e7e3da;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e7e3da;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;">
<tr><td style="background:${C.black};padding:20px 28px;border-bottom:3px solid ${C.red};">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="padding-right:14px;vertical-align:middle;"><img src="${SITE}/images/brand/cat-mark-68.png" width="34" height="38" alt="" style="display:block;border:0;width:34px;height:auto;"></td>
    <td style="vertical-align:middle;font-family:${F.display};font-size:20px;font-weight:bold;letter-spacing:4px;color:#ece8df;">CAT <span style="color:${C.gold};">CORP.</span>
      <div style="font-family:${F.mono};font-size:10px;font-weight:normal;letter-spacing:2px;color:#8b8a8e;text-transform:uppercase;">CAT Corporation</div></td>
  </tr></table>
</td></tr>
<tr><td style="background:${C.paper};padding:30px 28px 26px;">
  <div style="font-family:${F.mono};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${C.goldDk};padding-bottom:10px;">&#8212;&nbsp;${esc(eyebrow)}</div>
  <div style="font-family:${F.display};font-size:24px;line-height:30px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${C.ink};padding-bottom:16px;">${esc(title)}</div>
  ${bodyHtml}
</td></tr>
<tr><td style="background:${C.slate};padding:16px 28px;font-family:${F.mono};font-size:11px;line-height:17px;color:#8b8a8e;">${footerHtml}</td></tr>
</table>
</td></tr></table></body></html>`;
}

const dash = `<span style="color:#9a979c;">&#8212;</span>`;
function row(label, valueHtml) {
  return `<tr>
<td width="140" style="width:140px;padding:8px 12px 8px 0;border-bottom:1px dashed ${C.rule};font-family:${F.mono};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};vertical-align:top;white-space:nowrap;">${esc(label)}</td>
<td style="padding:8px 0;border-bottom:1px dashed ${C.rule};font-family:${F.body};font-size:15px;color:${C.ink};vertical-align:top;word-break:break-word;">${valueHtml || dash}</td></tr>`;
}
function link(url, text) {
  return url ? `<a href="${esc(url)}" style="color:${C.red};">${esc(text || url)}</a>` : '';
}
function section(label) {
  return `<div style="font-family:${F.mono};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.goldDk};padding:24px 0 6px;">${esc(label)}</div>`;
}
function textBlock(t) {
  return `<div style="background:#fff;border-left:3px solid ${C.gold};padding:14px 16px;font-family:${F.body};font-size:15px;line-height:23px;color:${C.ink};white-space:pre-wrap;">${esc(t)}</div>`;
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// 1) To the applications inbox: the whole application.
function inboxEmail(d) {
  const when = d.submittedAt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const subject = `[${d.ref}] ${d.departmentLabel} — ${d.name} (${d.experience} yrs)`;
  const tel = d.phone ? d.phone.replace(/[^\d+]/g, '') : '';
  const notSaved = d.saved
    ? ''
    : `<div style="background:${C.red};color:#fff;font-family:${F.mono};font-size:12px;letter-spacing:1px;padding:10px 14px;margin-bottom:18px;">NOT SAVED TO THE DASHBOARD &#8212; the database was unreachable. This email is the only copy.</div>`;

  const bodyHtml = `${notSaved}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 8px;">
<tr><td style="background:${C.black};padding:10px 14px;font-family:${F.mono};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#8b8a8e;">Application<br><span style="font-size:16px;letter-spacing:3px;color:${C.gold};">${esc(d.ref)}</span></td>
<td style="background:${C.red};padding:10px 14px;font-family:${F.mono};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#f0c9c9;">Department<br><span style="font-size:14px;letter-spacing:1px;color:#fff;">${esc(d.departmentLabel)}</span></td></tr>
</table>
${section('01 · Applicant')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
${row('Name', esc(d.name))}
${row('Email', link('mailto:' + d.email, d.email))}
${row('Phone', d.phone ? link('tel:' + tel, d.phone) : '')}
${row('Nationality', esc(d.nationality))}
${row('Residence', esc(d.residence))}
</table>
${section('02 · Position')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
${row('Department', esc(d.departmentLabel))}
${row('Employment', esc(d.employment))}
${row('Arrangement', esc(d.workMode))}
${row('Available from', esc(fmtDate(d.start)) || 'Immediately')}
</table>
${section('03 · Experience')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
${row('Years', esc(d.experience))}
${row('Current role', esc([d.title, d.employer].filter(Boolean).join(' · ')))}
${row('Languages', esc(d.languages))}
${row('Resume', link(d.resume, 'Open resume ↗'))}
${row('Portfolio', link(d.portfolio))}
</table>
${section('Professional summary')}
${textBlock(d.summary)}
${d.motivation ? section('Why CAT') + textBlock(d.motivation) : ''}
<div style="font-family:${F.body};font-size:14px;color:${C.muted};padding-top:20px;">Received ${esc(when)}. Reply to this email to answer ${esc(d.name)} directly.</div>`;

  const text = [
    `NEW APPLICATION ${d.ref}${d.saved ? '' : '  *** NOT SAVED TO THE DASHBOARD - this email is the only copy ***'}`, '',
    `Name:            ${d.name}`,
    `Email:           ${d.email}`,
    `Phone:           ${d.phone || '-'}`,
    `Nationality:     ${d.nationality || '-'}`,
    `Residence:       ${d.residence || '-'}`, '',
    `Department:      ${d.departmentLabel}`,
    `Employment:      ${d.employment}`,
    `Arrangement:     ${d.workMode}`,
    `Available from:  ${fmtDate(d.start) || 'Immediately'}`, '',
    `Experience:      ${d.experience} years`,
    `Current role:    ${[d.title, d.employer].filter(Boolean).join(' · ') || '-'}`,
    `Languages:       ${d.languages || '-'}`,
    `Resume:          ${d.resume || '-'}`,
    `Portfolio:       ${d.portfolio || '-'}`, '',
    'Professional summary:', d.summary, '',
    ...(d.motivation ? ['Why CAT:', d.motivation, ''] : []),
    `Received ${when}. Reply to this email to answer ${d.name} directly.`,
  ].join('\n');

  return {
    subject, text,
    html: layout({
      eyebrow: 'Careers intake', title: 'New application',
      bodyHtml, footerHtml: `Sent by the application form on ${esc(HOST)}`,
    }),
  };
}

// 2) To the applicant. Deliberately does NOT repeat their free text, so the form
//    can't be used to send arbitrary content to arbitrary addresses.
function confirmationEmail(d) {
  const safeName = /^[\p{L}\p{M}'’.\- ]{1,60}$/u.test(d.name) ? d.name.split(' ')[0] : '';
  const greet = safeName ? `Dear ${safeName},` : 'Hello,';
  const subject = `Application received — ${d.ref}`;
  const steps = [
    ['01', 'Received', 'Your application is on file with CAT Internal Affairs.'],
    ['02', 'Screening', 'The department reviews your experience and summary.'],
    ['03', 'Interview', 'If there is a fit, we write to arrange a conversation.'],
    ['04', 'Clearance', 'Final offers are subject to a C.O.R.E. background clearance.'],
  ];
  const stepRows = steps.map(([n, t, s], i) => `<tr>
<td style="width:44px;padding:8px 12px 8px 0;vertical-align:top;"><div style="width:32px;height:32px;line-height:32px;text-align:center;font-family:${F.mono};font-size:12px;font-weight:bold;color:${i === 0 ? '#fff' : C.goldDk};background:${i === 0 ? C.red : 'transparent'};border:1px solid ${i === 0 ? C.red : C.gold};">${n}</div></td>
<td style="padding:8px 0;vertical-align:top;border-bottom:1px dashed ${C.rule};"><div style="font-family:${F.display};font-size:14px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${C.ink};">${t}</div><div style="font-family:${F.body};font-size:14px;line-height:20px;color:${C.muted};">${s}</div></td></tr>`).join('');

  const bodyHtml = `
<div style="font-family:${F.body};font-size:16px;line-height:25px;color:${C.ink};">
<p style="margin:0 0 14px;">${esc(greet)}</p>
<p style="margin:0 0 16px;">Thank you for applying to CAT Corporation. We have received your application for <strong>${esc(d.departmentLabel)}</strong>, and it is now with the hiring team.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:4px 0 20px;">
<tr><td style="background:${C.black};padding:12px 16px;font-family:${F.mono};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8b8a8e;">Application ID<br><span style="font-size:18px;letter-spacing:3px;color:${C.gold};">${esc(d.ref)}</span></td>
<td style="background:${C.slate};padding:12px 16px;font-family:${F.mono};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8b8a8e;">Department<br><span style="font-size:14px;letter-spacing:1px;color:#ece8df;">${esc(d.departmentLabel)}</span></td></tr>
</table>
<div style="font-family:${F.mono};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.goldDk};padding:0 0 4px;">What happens next</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-bottom:18px;">${stepRows}</table>
<p style="margin:0 0 14px;">Please quote your application ID if you write to us. You can simply reply to this email.</p>
<p style="margin:0;">&#8212; CAT Corporation, Human Resources</p>
</div>`;

  const text = [
    greet, '',
    `Thank you for applying to CAT Corporation. We have received your application for ${d.departmentLabel}, and it is now with the hiring team.`, '',
    `Application ID:  ${d.ref}`, `Department:      ${d.departmentLabel}`, '',
    'What happens next:',
    ...steps.map(([n, t, s]) => `  ${n} ${t} - ${s}`), '',
    'Please quote your application ID if you write to us. You can simply reply to this email.', '',
    '- CAT Corporation, Human Resources',
  ].join('\n');

  return {
    subject, text,
    html: layout({
      eyebrow: 'Careers', title: 'Application received', bodyHtml,
      footerHtml: `CAT Corporation &middot; <a href="${SITE}" style="color:${C.gold};text-decoration:none;">${esc(HOST)}</a><br>You received this because this address was entered in our job application form. If that wasn't you, you can ignore this message.`,
    }),
  };
}

module.exports = { inboxEmail, confirmationEmail, esc };
