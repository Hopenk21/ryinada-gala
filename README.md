# RYINADA Gala application site

## Go live
1. **Database.** At supabase.com create a project. Open SQL Editor, paste all of `supabase/schema.sql`, Run.
2. **Lock sign-ups.** Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
3. **Organiser login.** Authentication > Users > Add user (tick auto-confirm). Use a long, unique password.
   Then in SQL Editor run, with that email:
   `insert into public.admins select id from auth.users where email = 'you@example.org';`
4. **Connect.** Edit `config.js`: Project URL, anon/publishable key, contact email.
5. **Publish.** On Vercel: New Project, upload or import this folder, framework "Other", no build command.
   Add a subdomain such as gala.ryinadarural.co.za if you like.

The form is at `/`, analytics at `/admin.html`.

**Already live?** Run `supabase/schema.sql` again first (it adds the industry field), then redeploy the site straight after.

## Confirmation emails
1. Supabase > SQL Editor: paste all of `supabase/confirmation.sql`, Run.
2. Vercel > project > Settings > Environment Variables (Production):
   `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_HOST`, `SMTP_PORT` (465 or 587), `SMTP_USER` (the mailbox address), `SMTP_PASS`.
3. Redeploy. These values are secrets: never put them in a file here.

Do not add a `brevo_api_key` in Supabase Vault, or applicants could get two emails.
If you run `schema.sql` again, run `confirmation.sql` straight after it.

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
