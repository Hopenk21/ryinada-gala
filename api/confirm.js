"use strict";
// Sends one confirmation email per application, only to the address stored in the database.
const SUPABASE_URL = "https://jowblvxsknbfpldzzxxt.supabase.co";

module.exports = async (req, res) => {
  const reply = (status, emailed) => res.status(status).json({ emailed });
  if (req.method !== "POST") return reply(405, false);

  const { ref, email } = req.body || {};
  if (typeof ref !== "string" || typeof email !== "string" || !/^[A-Za-z0-9-]{4,40}$/.test(ref) || email.length > 120) return reply(400, false);

  const { SUPABASE_SERVICE_ROLE_KEY: key, MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, MAIL_FROM } = process.env;
  if (!key || !MS_TENANT_ID || !MS_CLIENT_ID || !MS_CLIENT_SECRET || !MAIL_FROM) return reply(503, false);

  const update = (query, body) => fetch(`${SUPABASE_URL}/rest/v1/applications?${query}`, {
    method: "PATCH",
    headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}), "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(body)
  });
  const match = `ref=eq.${encodeURIComponent(ref)}&email=eq.${encodeURIComponent(email.trim().toLowerCase())}`;

  try {
    // Claim the row first, so the same application can never be emailed twice.
    const claim = await update(`${match}&confirmation_sent_at=is.null&select=ref,email,first_name`, { confirmation_sent_at: new Date().toISOString() });
    if (!claim.ok) throw new Error("database " + claim.status);
    const [row] = await claim.json();
    if (!row) return reply(200, false);

    try {
      // The name is typed by the public, so leave it out if it is anything but a name.
      const name = /^[\p{L}\p{M} '’-]{1,60}$/u.test(row.first_name) ? " " + row.first_name : "";
      await sendMail({ tenant: MS_TENANT_ID, id: MS_CLIENT_ID, secret: MS_CLIENT_SECRET, from: MAIL_FROM }, row.email,
        `Your RYINADA Gala application: ${row.ref}`,
        `Hello${name},\n\nThank you for applying to attend the RYINADA Black Tie Gala Dinner on Tuesday, 28 December 2027.\n\nYour reference number is ${row.ref}. Please keep it safe.\n\nThis is not an admission ticket. Attendance is by invitation only, and formal invitations will follow.\n\nRYINADA`);
    } catch (err) {
      await update(match, { confirmation_sent_at: null });
      throw err;
    }
    return reply(200, true);
  } catch (err) {
    console.error("confirmation failed:", err.code || err.message);
    return reply(502, false);
  }
};

// Microsoft 365 (Graph API): signs in as the registered app, then sends from the MAIL_FROM mailbox.
async function sendMail(app, to, subject, content) {
  const auth = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(app.tenant)}/oauth2/v2.0/token`, {
    method: "POST", signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: app.id, client_secret: app.secret, scope: "https://graph.microsoft.com/.default" })
  });
  if (!auth.ok) throw new Error("Microsoft sign-in " + auth.status);
  const { access_token } = await auth.json();
  const sent = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(app.from)}/sendMail`, {
    method: "POST", signal: AbortSignal.timeout(8000),
    headers: { Authorization: "Bearer " + access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { subject, body: { contentType: "Text", content }, toRecipients: [{ emailAddress: { address: to } }] } })
  });
  if (!sent.ok) throw new Error("Microsoft send " + sent.status);
}
