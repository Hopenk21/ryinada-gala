"use strict";
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, cls) => { const n = document.createElement(tag); n.className = cls; return n; };
  const rand = (a, b) => a + Math.random() * (b - a);

  // Organiser link: only on browsers that have signed in as an organiser.
  try { if (localStorage.getItem("organiser")) document.getElementById("staff").hidden = false; } catch {}

  // Countdown to the evening (18:00 South African time).
  const clock = document.getElementById("countdown"), start = Date.parse("2027-12-28T18:00:00+02:00");
  const parts = ["days", "hours", "minutes", "seconds"].map(name => {
    const box = el("div", ""), num = el("b", ""), label = el("span", "");
    label.textContent = name; box.append(num, label); clock.append(box); return num;
  });
  const tick = () => {
    const s = Math.max(0, Math.floor((start - Date.now()) / 1000));
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
      .forEach((v, i) => parts[i].textContent = v);
  };
  tick(); setInterval(tick, 1000);

  // How much of the form is filled in.
  const form = document.getElementById("form"), bar = document.getElementById("fill"), pct = document.getElementById("pct");
  const progress = () => {
    const fields = [...form.querySelectorAll("[required]")];
    const done = fields.filter(f => f.type === "checkbox" ? f.checked : f.value.trim() && f.validity.valid).length;
    const p = Math.round(done / fields.length * 100);
    bar.style.width = p + "%"; pct.textContent = p + "% complete";
  };
  form.addEventListener("input", progress); form.addEventListener("change", progress); progress();

  if (still) return;

  // Glitter over the poster.
  const poster = document.querySelector(".poster");
  for (let i = 0; i < 28; i++) {
    const s = el("span", "spark"), size = rand(6, 16);
    s.setAttribute("aria-hidden", "true");
    Object.assign(s.style, { left: rand(2, 96) + "%", top: rand(2, 96) + "%", width: size + "px", height: size + "px", animationDelay: rand(0, 4) + "s", animationDuration: rand(1.8, 3.6) + "s" });
    poster.append(s);
  }
  // The poster tilts towards the pointer.
  poster.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = poster.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    poster.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  });
  poster.addEventListener("pointerleave", () => poster.style.transform = "");

  // Gold confetti once an application is accepted.
  const done = document.getElementById("done");
  new MutationObserver((_, watcher) => {
    if (done.hidden) return;
    watcher.disconnect();
    done.scrollIntoView({ block: "center" });
    for (let i = 0; i < 90; i++) {
      const c = el("i", "confetti");
      c.setAttribute("aria-hidden", "true");
      Object.assign(c.style, { left: rand(0, 100) + "vw", background: ["#e7bd55", "#f6e3a1", "#a3121b", "#fff6d5"][i % 4], animationDelay: rand(0, 1.2) + "s", animationDuration: rand(2.4, 4.2) + "s" });
      c.addEventListener("animationend", () => c.remove());
      document.body.append(c);
    }
  }).observe(done, { attributes: true, attributeFilter: ["hidden"] });
})();
