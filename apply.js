"use strict";
const form = document.getElementById("form"), msg = document.getElementById("msg");
for (const [name, list] of Object.entries(OPTIONS)) {
  const sel = form.elements[name];
  sel.add(new Option("Select…", ""));
  list.forEach(v => sel.add(new Option(v)));
}
form.elements.institution.addEventListener("change", e => {
  const other = e.target.value === "Other";
  document.getElementById("otherWrap").hidden = !other;
  form.elements.institution_other.required = other;
});
form.elements.industry.addEventListener("change", e => {
  const list = SPECIALISATIONS[e.target.value], sel = form.elements.specialisation;
  sel.length = 0;
  if (list) [["Select…", ""], ...list.map(v => [v, v]), ["Other", "Other"]].forEach(([t, v]) => sel.add(new Option(t, v)));
  sel.required = !!list;
  document.getElementById("specWrap").hidden = !list;
});
form.addEventListener("submit", async e => {
  e.preventDefault();
  msg.textContent = "";
  const d = Object.fromEntries(new FormData(form));
  for (const k in d) d[k] = d[k].trim();
  const phone = d.whatsapp.replace(/[\s()-]/g, "").replace(/^\+27/, "0");
  const other = d.institution === "Other";
  if (!d.first_name || !d.surname || (other && !d.institution_other)) return void (msg.textContent = "Please fill in every field.");
  if (!/^0[6-8]\d{8}$/.test(phone)) return void (msg.textContent = "Enter a valid South African cellphone number, e.g. 082 123 4567.");
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const res = await fetch(CONFIG.SUPABASE_URL + "/rest/v1/rpc/submit_application", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CONFIG.SUPABASE_ANON_KEY },
      body: JSON.stringify({
        p_first_name: d.first_name, p_surname: d.surname, p_gender: d.gender,
        p_age_bracket: d.age_bracket, p_qualification: d.qualification,
        p_institution: other ? d.institution_other : d.institution,
        p_employment: d.employment, p_industry: d.industry, p_specialisation: d.specialisation || "", p_whatsapp: phone, p_email: d.email,
        p_consent: d.consent === "on", p_website: d.website
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.code === "P0001" ? err.message : "");
    }
    const ref = await res.json().catch(() => null);
    if (ref === "DUPLICATE") throw new Error("It looks like you have already applied. Please check your email for your reference number. If you have not applied before, contact galadinner@ryinadarural.co.za.");
    document.getElementById("ref").textContent = ref || "";
    document.getElementById("refLine").hidden = !ref;
    form.hidden = true;
    document.getElementById("done").hidden = false;
    if (ref) sendConfirmation(ref, d.email);
  } catch (err) {
    msg.textContent = err.message && err.name !== "TypeError" ? err.message : "Could not submit. Check your connection and try again.";
    button.disabled = false;
  }
});

async function sendConfirmation(ref, email) {
  const note = document.getElementById("mailNote");
  note.textContent = "Sending your confirmation email…";
  let emailed = false;
  try {
    const res = await fetch("/api/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref, email }) });
    emailed = (await res.json()).emailed === true;
  } catch {}
  note.textContent = emailed
    ? "An email has been sent to " + email + ". If you can’t see it, check your spam folder."
    : "We couldn’t confirm that an email was sent, so please save your reference number now.";
}
