"use strict";
const $ = id => document.getElementById(id);
const COLS = [["ref","Reference",14],["created_at","Submitted",18],["first_name","Name",16],["surname","Surname",16],["gender","Gender",16],["age_bracket","Age bracket",12],["qualification","Highest qualification",30],["institution","Tertiary institution",38],["employment","Employment",15],["industry","Industry",32],["specialisation","Field within industry",34],["whatsapp","WhatsApp",15],["email","Email",32]];
const CHARTS = [["gender","Gender"],["age_bracket","Age bracket"],["employment","Employment"],["industry","Industry"],["specialisation","Field within industry"],["qualification","Highest qualification"],["institution","Tertiary institution"]];
let token = null, rows = [], idle;

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const when = iso => new Date(iso).toLocaleString("sv-SE", { timeZone: "Africa/Johannesburg" }).slice(0, 16);
const day = iso => when(iso).slice(0, 10);
const values = r => COLS.map(([k]) => k === "created_at" ? when(r[k]) : r[k] ?? "");
const count = key => Object.entries(rows.reduce((m, r) => { const k = key(r); m[k] = (m[k] || 0) + 1; return m; }, Object.create(null))).sort((a, b) => b[1] - a[1]);

async function api(path, options = {}) {
  const res = await fetch(CONFIG.SUPABASE_URL + path, { ...options, headers: {
    apikey: CONFIG.SUPABASE_ANON_KEY, "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}), ...options.headers } });
  if (res.status === 401) { signOut("Session expired. Please sign in again."); throw new Error("expired"); }
  if (!res.ok) throw new Error("Request failed (" + res.status + ")");
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
function signOut(message = "") {
  if (token) fetch(CONFIG.SUPABASE_URL + "/auth/v1/logout", { method: "POST", headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: "Bearer " + token } }).catch(() => {});
  token = null; rows = []; clearTimeout(idle);
  ["stats", "charts", "table"].forEach(i => $(i).replaceChildren());
  $("dash").hidden = true; $("newpw").hidden = true; $("newpw").reset(); $("pmsg").textContent = ""; $("login").hidden = false; $("msg").textContent = message;
}
// Signs out after 15 minutes without activity.
const touch = () => { clearTimeout(idle); if (token) idle = setTimeout(() => signOut("Signed out after 15 minutes of inactivity."), 900000); };
["click", "keydown", "pointermove"].forEach(n => addEventListener(n, touch));

async function load() {
  $("dmsg").textContent = "";
  const all = [];
  for (;;) {
    const page = await api(`/rest/v1/applications?select=*&order=created_at.desc,id.desc&limit=500&offset=${all.length}`);
    all.push(...page);
    if (!page.length) break;
  }
  rows = all; render();
}
function render() {
  const today = day(new Date().toISOString()), weekAgo = Date.now() - 7 * 864e5;
  $("stats").replaceChildren(...[["Total applications", rows.length], ["Today", rows.filter(r => day(r.created_at) === today).length],
    ["Last 7 days", rows.filter(r => Date.parse(r.created_at) >= weekAgo).length]].map(([label, n]) => {
      const c = el("div", undefined, "card"); c.append(el("span", label), el("strong", n)); return c; }));
  const chart = (title, data) => {
    const c = el("div", undefined, "card"), max = Math.max(1, ...data.map(d => d[1]));
    c.append(el("h3", title));
    if (!data.length) c.append(el("p", "No applications yet."));
    data.forEach(([label, n]) => { const row = el("div", undefined, "row"), track = el("span"), fill = el("i");
      fill.style.width = (100 * n / max) + "%"; track.append(fill); row.append(el("span", label), track, el("span", n)); c.append(row); });
    return c;
  };
  $("charts").replaceChildren(...CHARTS.map(([k, t]) => chart(t, count(r => r[k] ?? "Not captured"))),
    chart("Applications per day (last 14 active days)", count(r => day(r.created_at)).sort((a, b) => a[0].localeCompare(b[0])).slice(-14)));
  renderTable();
}
function renderTable() {
  const q = $("search").value.toLowerCase();
  const head = el("tr"); [...COLS.map(c => c[1]), ""].forEach(h => head.append(el("th", h)));
  const body = rows.filter(r => values(r).join(" ").toLowerCase().includes(q)).map(r => {
    const tr = el("tr"); values(r).forEach(v => tr.append(el("td", v)));
    const del = el("button", "Delete", "ghost");
    del.onclick = async () => {
      if (!confirm(`Permanently delete the application from ${r.first_name} ${r.surname}?`)) return;
      try { await api("/rest/v1/applications?id=eq." + encodeURIComponent(r.id), { method: "DELETE" }); await load(); }
      catch (e) { $("dmsg").textContent = e.message; }
    };
    const td = el("td"); td.append(del); tr.append(td); return tr;
  });
  $("table").replaceChildren(head, ...body);
}
function download(blob, ext) {
  const a = el("a"); a.href = URL.createObjectURL(blob);
  a.download = `RYINADA-Gala-Applications-${day(new Date().toISOString())}.${ext}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const sheetRows = () => [COLS.map(c => c[1]), ...rows.map(values)];
$("xlsx").onclick = () => {
  const summary = [["Category", "Answer", "Applications"], ["Total", "All", rows.length]];
  CHARTS.forEach(([k, t]) => count(r => r[k] ?? "Not captured").forEach(([v, n]) => summary.push([t, v, n])));
  download(Exporter.xlsx([{ name: "Applications", rows: sheetRows(), widths: COLS.map(c => c[2]), filter: true },
    { name: "Summary", rows: summary, widths: [24, 40, 14] }]), "xlsx");
};
$("csv").onclick = () => download(Exporter.csv(sheetRows()), "csv");
$("refresh").onclick = () => load().catch(e => $("dmsg").textContent = e.message);
$("logout").onclick = () => signOut();
$("search").oninput = renderTable;
$("login").addEventListener("submit", async e => {
  e.preventDefault(); $("msg").textContent = "";
  const form = e.target, button = form.querySelector("button"); button.disabled = true;
  try {
    const session = await api("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    token = session.access_token;
    const status = await api("/rest/v1/rpc/admin_status", { method: "POST", body: "{}" });
    if (status === "none") return signOut("This account is not an organiser.");
    form.reset(); form.hidden = true; touch();
    try { localStorage.setItem("organiser", "1"); } catch {} // shows the sign-in link on this browser
    if (status === "change") { $("newpw").hidden = false; return; }
    $("dash").hidden = false; await load();
  } catch (err) { signOut("Sign in failed. Check your email and password."); }
  finally { button.disabled = false; }
});
$("newpw").addEventListener("submit", async e => {
  e.preventDefault(); $("pmsg").textContent = "";
  const form = e.target, button = form.querySelector("button");
  const { password, again } = Object.fromEntries(new FormData(form));
  if (password !== again) return void ($("pmsg").textContent = "The two passwords do not match.");
  button.disabled = true;
  try {
    await api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) });
    form.reset(); form.hidden = true; $("dash").hidden = false; await load();
  } catch (err) { $("pmsg").textContent = "Could not save. Use a new, stronger password that differs from the temporary one."; }
  finally { button.disabled = false; }
});
