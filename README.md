# CAT

Static website for the (fictional) CAT Corporation, deployed on Vercel (`vercel.json` enables clean URLs).

## Structure

- `style.css` — the single stylesheet for every page, including the login and dashboard.
  Layout and type follow the C.O.R.E. site (corerail.dpdns.org); colours come from `V1.png`:
  `#060606` black, `#8B0101` red, `#D3AF37` gold, `#0B7189` teal. All tokens are in `:root`.
- `main.js` — shared nav behaviour (mobile menu, footer year).
- `supabase-config.js` — the Supabase client, imported by `login.html` and `dashboard.html`.
- `apply.html` + `apply.js` — the five-step job application (draft saved in localStorage). Posts to `/api/apply`.
- `brand.html` + `brand.js` — brand kit: logo downloads (`images/brand/`), palette, type, components, email signature generator.
- `api/apply.js` — serverless function: saves the application to Supabase, mails it to the applications inbox
  (Reply-To = applicant) and sends the applicant a confirmation. Templates in `api/_lib/templates.js`.
- `images/` — `*.jpg` vehicle/hero/office images are web-sized copies of the original PNGs
  (the hero PNGs are 20–24 MB each and are no longer referenced; they can be deleted or kept as masters).

## Known issues to fix on the Supabase side

1. **Plain-text passwords readable by anyone.** `login.html` checks the password by reading it from the
   `employees` table with the public anon key. That means anyone can query that table from the browser and
   read every username and password. Move logins to Supabase Auth (`supabase.auth.signInWithPassword`) and
   enable Row Level Security so `employees` is not readable by `anon`.
2. **Dashboard "login" is only a localStorage flag.** Anyone can set `isLoggedIn`/`username=Fritz_Teufel`
   in dev tools. The real protection must be RLS on the `applications` table (only authenticated admins may `select`).
3. **Extra application fields.** `/api/apply` tries to store every field; if the table only has the original
   columns it falls back to `name`, `email`, `experience`, `resume_url` (the full application is still emailed).
   To store everything (the dashboard shows them automatically), run once in the Supabase SQL editor:

   ```sql
   alter table applications
     add column if not exists reference text,        add column if not exists phone text,
     add column if not exists nationality text,      add column if not exists residence text,
     add column if not exists department text,       add column if not exists employment_type text,
     add column if not exists start_date date,       add column if not exists work_mode text,
     add column if not exists current_employer text, add column if not exists current_title text,
     add column if not exists portfolio_url text,    add column if not exists languages text,
     add column if not exists summary text,          add column if not exists motivation text;
   ```

## Environment variables (Vercel → cat → Settings → Environment Variables)

| Name | Example |
|---|---|
| `SMTP_HOST` | `mail.catcorporation.top` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `noreply` |
| `SMTP_PASS` | the noreply account's password |
| `MAIL_FROM` | `CAT Corporation Careers <noreply@catcorporation.top>` |
| `APPLICATIONS_INBOX` | `careers@catcorporation.top` (falls back to `CONTACT_INBOX`) |

Tick Production and Preview, then redeploy.
