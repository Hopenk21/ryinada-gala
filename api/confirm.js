"use strict";
// Sends one confirmation email per application, only to the address stored in the database.
const SUPABASE_URL = "https://jowblvxsknbfpldzzxxt.supabase.co";
// Publishable key: the same public one as in config.js.
const SUPABASE_KEY = "sb_publishable_KNrXRkQRjt8Rd8XhvAoLrw_Cy5mJ6PD";

module.exports = async (req, res) => {
  const reply = (status, emailed) => res.status(status).json({ emailed });
  if (req.method !== "POST") return reply(405, false);

  const { ref, email } = req.body || {};
  if (typeof ref !== "string" || typeof email !== "string" || !/^[A-Za-z0-9-]{4,40}$/.test(ref) || email.length > 120) return reply(400, false);

  const { MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, MAIL_FROM } = process.env;
  if (!MS_TENANT_ID || !MS_CLIENT_ID || !MS_CLIENT_SECRET || !MAIL_FROM) return reply(503, false);

  try {
    // The database hands out each application once, so it can never be emailed twice.
    const claim = await fetch(`${SUPABASE_URL}/rest/v1/rpc/claim_confirmation`, {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_ref: ref, p_email: email })
    });
    if (!claim.ok) throw new Error("database " + claim.status);
    const firstName = await claim.json();
    if (firstName === null) return reply(200, false);
    const to = email.trim().toLowerCase();

    // The name is typed by the public, so leave it out if it is anything but a name.
    const name = /^[\p{L}\p{M} '’-]{1,60}$/u.test(firstName) ? " " + firstName : "";
    await sendMail({ tenant: MS_TENANT_ID, id: MS_CLIENT_ID, secret: MS_CLIENT_SECRET, from: MAIL_FROM }, to,
`Acknowledgement of Application – RYINADA Black Tie Gala Dinner (Ref. ${ref})`,
      [`Dear${name || " Applicant"},`,
        "RE: ACKNOWLEDGEMENT OF APPLICATION – RYINADA BLACK TIE GALA DINNER",
        "Thank you for submitting your application to attend the RYINADA Black Tie Gala Dinner, scheduled to take place on Tuesday, 28 December 2027.",
        "We are pleased to acknowledge receipt of your application. Your details have been successfully recorded in our application register.",
        "For reference and future correspondence, kindly take note of your application details:",
        ["* Event: RYINADA Black Tie Gala Dinner",
          `* Applicant: ${name.trim() || "Applicant"}`,
          "* Event Date: Tuesday, 28 December 2027",
          `* Application Reference: ${ref}`,
          "* Application Status: Received – Pending Selection Review"].join("\n"),
        "Please be advised that attendance is subject to venue capacity and the outcome of the selection process. All applications will be reviewed by the designated selection panel, and successful applicants will be notified via email.",
        "Important Notice: This acknowledgement confirms receipt of your application only and does not constitute an admission ticket or guarantee of attendance.",
        "Should you require any further information or assistance, please contact the organising team at galadinner@ryinadarural.co.za, quoting your application reference number.",
        "Thank you for your interest in the RYINADA Black Tie Gala Dinner. We appreciate your application and look forward to communicating the outcome of the selection process.",
        "Yours sincerely,\nThe Gala Dinner Organising Committee\nRYINADA\nEmail: galadinner@ryinadarural.co.za"
      ].join("\n\n"));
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
  if (!sent.ok) {
    const { error } = await sent.json().catch(() => ({}));
    throw new Error(`Microsoft send ${sent.status} ${error?.code || ""}: ${error?.message || ""}`);
  }
}
