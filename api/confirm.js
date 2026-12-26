"use strict";
// Sends one confirmation email per application, only to the address stored in the database.
const nodemailer = require("nodemailer");
const SUPABASE_URL = "https://jowblvxsknbfpldzzxxt.supabase.co";

module.exports = async (req, res) => {
  const reply = (status, emailed) => res.status(status).json({ emailed });
  if (req.method !== "POST") return reply(405, false);

  const { ref, email } = req.body || {};
  if (typeof ref !== "string" || typeof email !== "string" || !/^[A-Za-z0-9-]{4,40}$/.test(ref) || email.length > 120) return reply(400, false);

  const { SUPABASE_SERVICE_ROLE_KEY: key, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!key || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) return reply(503, false);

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
      const port = Number(SMTP_PORT) || 465;
      const transport = nodemailer.createTransport({
        host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 8000
      });
      // The name is typed by the public, so leave it out if it is anything but a name.
      const name = /^[\p{L}\p{M} '’-]{1,60}$/u.test(row.first_name) ? " " + row.first_name : "";
      await transport.sendMail({
        from: { name: "RYINADA", address: SMTP_USER },
        to: row.email,
        subject: `Your RYINADA Gala application: ${row.ref}`,
        text: `Hello${name},\n\nThank you for applying to attend the RYINADA Black Tie Gala Dinner.\n\nYour reference number is ${row.ref}. Please keep it safe.\n\nThis is not an admission ticket. Formal invitations will follow.\n\nRYINADA`
      });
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
