# RYINADA Gala application site

## Go live
**The live database is newer than `supabase/schema.sql`. Do not run `schema.sql` on it.**

1. **Database.** At supabase.com create a project. Open SQL Editor, paste all of `supabase/schema.sql`, Run.
2. **Lock sign-ups.** Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
3. **Organiser login.** Authentication > Users > Add user (tick auto-confirm). Use a long, unique password.
   Then in SQL Editor run, with that email:
   `insert into public.admins select id from auth.users where email = 'you@example.org';`
4. **Connect.** Edit `config.js`: Project URL, anon/publishable key, contact email.
5. **Publish.** On Vercel: New Project, upload or import this folder, framework "Other", no build command.
   Add a subdomain such as gala.ryinadarural.co.za if you like.

The form is at `/`, analytics at `/admin.html`.

## Confirmation emails
1. Database: `supabase/confirmation.sql` is already applied to the live project.
2. Microsoft Entra admin center > App registrations > New registration. Add the Microsoft Graph
   **application** permission `Mail.Send`, grant admin consent, and create a client secret (note its expiry date).
3. Vercel > project > Settings > Environment Variables (Production): `SUPABASE_SERVICE_ROLE_KEY`,
   `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MAIL_FROM` (the sending mailbox).
4. Redeploy. These values are secrets: never put them in a file here.

`Mail.Send` as an application permission can send from any mailbox in the organisation.
Restrict it to the sending mailbox in Exchange Online if others use the tenant.

Do not add a `brevo_api_key` in Supabase Vault, or applicants could get two emails.

## Test before sharing
- Submit one test application and see "Application submitted".
- Sign in at `/admin.html`, check it appears, export to Excel, then delete it.

## Security
- The public can only submit. Reading and deleting need an organiser account (enforced by the database, not just the page).
- Server-side validation, duplicate protection, rate limit, bot trap, security headers, 15-minute idle sign-out.
- Never put the `service_role` / secret key in any file here (Vercel environment variables only).
- Turn on two-factor authentication for your Supabase and Vercel accounts.
- Not included: CAPTCHA. Add one if you see spam.

## Privacy (POPIA)
The form promises deletion within 3 months after the event. Do it, or change the wording in `index.html`.
Keep exported files private; do not forward them on WhatsApp groups.
