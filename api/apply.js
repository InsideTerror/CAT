// POST /api/apply
// Receives the CAT Corporation job application. Three things happen:
//   1. the application is saved to Supabase (table `applications`), so it shows on the dashboard
//   2. the full application is mailed to the applications inbox (Reply-To = the applicant)
//   3. a short confirmation is mailed to the applicant
//
// Environment variables (Vercel -> Project -> Settings -> Environment Variables):
//   SMTP_HOST            mail.catcorporation.top
//   SMTP_PORT            465
//   SMTP_USER            login of the sending mailbox, e.g. noreply
//   SMTP_PASS            its password
//   MAIL_FROM            e.g. CAT Corporation Careers <noreply@catcorporation.top>
//   APPLICATIONS_INBOX   where applications go, e.g. careers@catcorporation.top
//                        (CONTACT_INBOX is used if this one is not set)
//   SUPABASE_URL / SUPABASE_ANON_KEY  optional; default to the public values in supabase-config.js
const nodemailer = require('nodemailer');
const { inboxEmail, confirmationEmail } = require('./_lib/templates');

const DEPARTMENTS = {
  'Engineering': 'Engineering',
  'Legal': 'Legal Department',
  'Marketing': 'Marketing',
  'Accounting': 'Accounting',
  'Security': 'Security',
  'CORE-Logistics': 'C.O.R.E. Logistics',
  'Global-Service': 'CAT Global Service',
};
const EMPLOYMENT = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://yjxohlqjqkdehbjnaxtf.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlqeG9obHFqcWtkZWhiam5heHRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU5MTQyNjAsImV4cCI6MjA5MTQ5MDI2MH0.FGQoli-0ZtTANsZtKgH8jRyHxf_SauDCqULXmvnDqSQ';

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

function line(v, max) {
  return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
}
function block(v, max) {
  return String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, max);
}
function httpUrl(v) {
  const s = line(v, 500);
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : null;
  } catch (_) { return null; }
}
function isoDate(v) {
  const s = line(v, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  return Number.isNaN(Date.parse(s)) ? '' : s;
}
function reference(given) {
  const s = line(given, 12).toUpperCase();
  if (/^CAT-\d{4}-[A-Z]$/.test(s)) return s;
  return 'CAT-' + Math.floor(1000 + Math.random() * 9000) + '-' + String.fromCharCode(65 + Math.floor(Math.random() * 26));
}
function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return {}; } }
  return {};
}

// Save to Supabase. Tries every field first; if the table doesn't have the newer
// columns yet, falls back to the four original ones so the dashboard keeps working.
async function saveApplication(d) {
  const basic = { name: d.name, email: d.email, experience: d.experience, resume_url: d.resume || null };
  const full = {
    ...basic,
    reference: d.ref, phone: d.phone || null, nationality: d.nationality || null, residence: d.residence || null,
    department: d.departmentLabel, employment_type: d.employment, start_date: d.start || null, work_mode: d.workMode,
    current_employer: d.employer || null, current_title: d.title || null, portfolio_url: d.portfolio || null,
    languages: d.languages || null, summary: d.summary, motivation: d.motivation || null,
  };
  const post = (row) => fetch(`${SUPABASE_URL}/rest/v1/applications`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json', Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(8000),
  });

  let r = await post(full);
  if (r.ok) return 'full';
  const err = await r.text();
  // PGRST204 = column not found in the table
  if (r.status === 400 && /PGRST204|column/i.test(err)) {
    r = await post(basic);
    if (r.ok) return 'basic';
    throw new Error(`supabase ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
  throw new Error(`supabase ${r.status}: ${err.slice(0, 300)}`);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const b = parseBody(req);

  // Bots: honeypot filled, or submitted impossibly fast / from a stale page. Pretend success.
  const started = Number(b.t);
  const age = Date.now() - started;
  if (b.botcheck || !started || age < 5000 || age > 48 * 60 * 60 * 1000) {
    return res.status(200).json({ success: true, reference: reference() });
  }

  const exp = Number.parseInt(b.experience, 10);
  const d = {
    ref: reference(b.appId),
    name: line(b.name, 80),
    email: line(b.email, 254).toLowerCase(),
    phone: line(b.phone, 40),
    nationality: line(b.nationality, 60),
    residence: line(b.residence, 100),
    department: line(b.department, 40),
    employment: line(b.employment, 20),
    start: isoDate(b.start),
    workMode: line(b.workMode, 20),
    experience: Number.isFinite(exp) ? exp : NaN,
    employer: line(b.employer, 120),
    title: line(b.title, 120),
    resume: httpUrl(b.resume),
    portfolio: httpUrl(b.portfolio),
    languages: line(b.languages, 160),
    summary: block(b.summary, 4000),
    motivation: block(b.motivation, 2000),
  };

  const bad = (message) => res.status(400).json({ success: false, message });
  if (!d.name || !d.email || !d.summary) return bad('Please fill in all required fields.');
  if (!EMAIL_RE.test(d.email)) return bad('Please enter a valid email address.');
  if (!DEPARTMENTS[d.department]) return bad('Please choose a department.');
  if (!(d.experience >= 0 && d.experience <= 60)) return bad('Please enter your years of experience (0–60).');
  if (d.resume === null) return bad('The resume link is not a valid web address.');
  if (d.portfolio === null) return bad('The portfolio link is not a valid web address.');
  if (b.consent !== true && b.consent !== 'true' && b.consent !== 'on') return bad('Please confirm the declaration at the end of the form.');
  if (!EMPLOYMENT.includes(d.employment)) d.employment = 'Full-time';
  if (!WORK_MODES.includes(d.workMode)) d.workMode = 'On-site';
  d.departmentLabel = DEPARTMENTS[d.department];
  d.submittedAt = new Date();

  // 1) Database
  let saved = null;
  try {
    saved = await saveApplication(d);
    if (saved === 'basic') console.warn('apply: saved without the newer columns (see README to add them)');
  } catch (err) {
    console.error('apply: supabase insert failed:', err && err.message);
  }
  d.saved = saved;

  // 2) + 3) Email
  const env = process.env;
  const inbox = env.APPLICATIONS_INBOX || env.CONTACT_INBOX;
  const unset = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'].filter((k) => !env[k]);
  if (!inbox) unset.push('APPLICATIONS_INBOX');

  let mailed = false;
  if (unset.length) {
    console.error('apply: missing environment variables:', unset.join(', '));
  } else {
    const port = Number(env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });

    try {
      const m = inboxEmail(d);
      await transporter.sendMail({
        from: env.MAIL_FROM, to: inbox,
        replyTo: { name: d.name, address: d.email },
        subject: m.subject, text: m.text, html: m.html,
      });
      mailed = true;
    } catch (err) {
      console.error('apply: inbox mail failed:', err && err.message);
    }

    // Only confirm to the applicant once the application is actually on file somewhere.
    if (mailed || saved) {
      try {
        const m = confirmationEmail(d);
        await transporter.sendMail({
          from: env.MAIL_FROM,
          to: { name: d.name, address: d.email },
          replyTo: inbox,
          subject: m.subject, text: m.text, html: m.html,
          headers: { 'Auto-Submitted': 'auto-replied', 'X-Auto-Response-Suppress': 'All' },
        });
      } catch (err) {
        console.error('apply: confirmation mail failed:', err && err.message);
      }
    }
  }

  if (!saved && !mailed) {
    return res.status(502).json({ success: false, message: 'Your application could not be submitted. Please try again in a few minutes.' });
  }
  return res.status(200).json({ success: true, reference: d.ref });
};
