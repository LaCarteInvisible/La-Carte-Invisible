/* La Carte Invisible — interactions (JavaScript sans dependance) */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v) => v * v * (3 - 2 * v);
  const EMAIL = "lacarteinvisible@gmail.com";

  $("#year").textContent = new Date().getFullYear();

  /* Apparitions au defilement */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add("in"));

  /* Entete, progression et parcours */
  const top = $("#top"), bar = $(".progress"), story = $(".story"), scene = $(".scene");
  const steps = $$(".story li");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    top.classList.toggle("scrolled", scrollY > 12);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max) : 0})`;

    if (calm.matches) {
      scene.style.setProperty("--pa", 1); scene.style.setProperty("--pb", 1); scene.style.setProperty("--pc", 1);
      return;
    }
    const r = story.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    scene.style.setProperty("--pa", smooth(clamp(p / .24)));
    scene.style.setProperty("--pb", smooth(clamp((p - .28) / .2)));
    scene.style.setProperty("--pc", smooth(clamp((p - .64) / .18)));
    const step = p < .32 ? 0 : p < .68 ? 1 : 2;
    steps.forEach((li, i) => li.classList.toggle("on", i === step));
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  onScroll();

  /* Objet 3D : suit le pointeur, se manipule au doigt, respire au repos */
  const stage = $("#stage"), tilt = $("#tilt"), glare = $(".hero .glare"), plaque = $(".hero .plaque");
  const cur = { x: 12, y: -22 }, goal = { x: 12, y: -22 };
  let lastInput = 0, drag = null, moved = false, visible = true;

  const paint = () => {
    tilt.style.setProperty("--rx", `${cur.x}deg`);
    tilt.style.setProperty("--ry", `${cur.y}deg`);
    glare.style.setProperty("--gx", `${cur.y * -1.1}%`);
  };
  const loop = (t) => {
    if (!drag && t - lastInput > 2500) {
      goal.y = Math.sin(t / 1900) * 24;
      goal.x = 10 + Math.cos(t / 2600) * 7;
    }
    cur.x += (goal.x - cur.x) * .07;
    cur.y += (goal.y - cur.y) * .07;
    paint();
    if (visible && !calm.matches) requestAnimationFrame(loop);
  };
  if (!calm.matches) {
    new IntersectionObserver(([e]) => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was) requestAnimationFrame(loop);
    }).observe(stage);
    requestAnimationFrame(loop);

    addEventListener("pointermove", (e) => {
      if (!visible || e.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      goal.y = clamp((e.clientX - (r.left + r.width / 2)) / innerWidth, -.5, .5) * 56;
      goal.x = clamp((e.clientY - (r.top + r.height / 2)) / innerHeight, -.5, .5) * -40;
      lastInput = performance.now();
    }, { passive: true });
  }

  tilt.addEventListener("pointerdown", (e) => {
    moved = false;
    if (e.pointerType !== "touch") return;
    drag = { x: e.clientX, y: e.clientY, ry: goal.y };
  });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 8) moved = true;
    goal.y = clamp(drag.ry + dx * .35, -48, 48);
    lastInput = performance.now();
  }, { passive: true });
  const endDrag = () => { drag = null; };
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);
  tilt.addEventListener("click", (e) => { if (moved) e.preventDefault(); });

  $$(".materials button").forEach((b) => b.addEventListener("click", () => {
    plaque.dataset.mat = b.dataset.mat;
    $$(".materials button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    cur.y += 40; lastInput = performance.now();
    if (calm.matches) { cur.y = goal.y; paint(); }
  }));

  /* Comparateur PDF / page */
  const phone = $("#compare"), range = $("#cut");
  let touched = false;
  const setCut = (v) => phone.style.setProperty("--cut", `${v}%`);
  range.addEventListener("input", () => { touched = true; setCut(range.value); });
  if (!calm.matches) {
    const hint = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      hint.disconnect();
      const start = performance.now();
      const sway = (t) => {
        const k = clamp((t - start) / 2400);
        if (touched) return;
        const v = 50 + Math.sin(k * Math.PI * 2) * 32;
        range.value = v; setCut(v);
        if (k < 1) requestAnimationFrame(sway);
      };
      requestAnimationFrame(sway);
    }, { threshold: .55 });
    hint.observe(phone);
  }

  /* Demo integree (ordinateur seulement) */
  const frame = $("#demo-frame"), wide = matchMedia("(min-width: 981px)");
  let ready = false, pending = null;
  const load = () => {
    if (!wide.matches || frame.src) return;
    frame.addEventListener("load", () => { ready = true; if (pending) send(pending); pending = null; });
    frame.src = frame.dataset.src;
  };
  const send = (cmd) => {
    if (!ready) { pending = cmd; load(); return; }
    frame.contentWindow.postMessage({ lci: cmd }, location.origin === "null" ? "*" : location.origin);
  };
  new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { load(); obs.disconnect(); } }, { rootMargin: "600px" }).observe($("#demo"));
  $$(".tries button").forEach((b) => b.addEventListener("click", () => {
    b.classList.add("done");
    frame.closest(".phone").scrollIntoView({ block: "nearest" });
    send(b.dataset.cmd);
  }));

  /* L'addition */
  let qty = 0;
  const less = $("#less"), more = $("#more"), out = $("#qty"), total = $("#total"), ticketMail = $("#ticket-mail");
  const mailto = (subject, body) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const bill = () => {
    out.textContent = qty;
    less.disabled = qty === 0;
    more.disabled = qty === 40;
    const range_ = qty ? `${99 + qty * 10} à ${99 + qty * 20} €` : "99 €";
    total.textContent = range_;
    ticketMail.href = mailto("Demande de devis", `Bonjour,\n\nJe souhaite un devis pour mon établissement.\nSupports supplémentaires envisagés : ${qty}\nEstimation affichée sur le site : ${range_}\n\nÉtablissement :\nVille :\n`);
  };
  less.addEventListener("click", () => { qty = Math.max(0, qty - 1); bill(); });
  more.addEventListener("click", () => { qty = Math.min(40, qty + 1); bill(); });
  bill();

  /* Compteur du prix */
  const count = $("#count");
  if (!calm.matches) {
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const start = performance.now();
      const step = (t) => {
        const k = clamp((t - start) / 1100);
        count.textContent = Math.round(99 * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: .6 }).observe(count);
  }

  /* Questions */
  const buttons = $$(".qa button");
  buttons.forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    buttons.forEach((o) => {
      const on = o === b && open;
      o.setAttribute("aria-expanded", String(on));
      $(`#${o.getAttribute("aria-controls")}`).classList.toggle("open", on);
    });
  }));

  /* Copier l'e-mail */
  const copied = $("#copied");
  let timer;
  $("#copy").addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(EMAIL); ok = true; }
    catch {
      const t = document.createElement("textarea");
      t.value = EMAIL; document.body.append(t); t.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      t.remove();
    }
    copied.textContent = ok ? "Copié" : "Sélectionnez l'adresse ci-dessus";
    clearTimeout(timer);
    timer = setTimeout(() => { copied.textContent = ""; }, 2200);
  });

  /* Preparer l'e-mail */
  $("#compose").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nom = (f.get("nom") || "").trim(), tables = f.get("tables");
    location.href = mailto(
      `Devis menu digital${nom ? ` - ${nom}` : ""}`,
      `Bonjour,\n\nÉtablissement : ${nom}\nNombre de tables : ${tables || ""}\n\nJe joins ma carte actuelle.\n`
    );
  });

  /* Rubrique courante dans la navigation */
  const links = $$(".top nav a");
  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    links.forEach((l) => {
      if (l.hash === `#${e.target.id}`) l.classList.toggle("current", e.isIntersecting);
    });
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((l) => spy.observe($(l.hash)));
})();
