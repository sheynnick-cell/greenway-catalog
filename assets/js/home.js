/* ================= главная страница ================= */
(function () {
  const cfg = window.GW_CONFIG;

  function fillConfig() {
    document.querySelectorAll("[data-cfg]").forEach((el) => {
      const path = el.dataset.cfg.split(".");
      let v = cfg;
      for (const k of path) v = v == null ? v : v[k];
      if (v != null) {
        if (el.tagName === "A") {
          el.href = path[path.length - 1].includes("Href") ? v : el.href;
        } else el.textContent = v;
      }
    });
    const p = cfg.partner;
    document.querySelectorAll("[data-href]").forEach((a) => {
      const key = a.dataset.href;
      if (key === "phone") a.href = p.phoneHref;
      if (key === "telegram") a.href = p.telegram;
      if (key === "whatsapp") a.href = p.whatsapp;
      if (key === "email") a.href = p.email;
    });
    const av = document.querySelector("[data-avatar]");
    if (av && !av.querySelector("img")) av.textContent = p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  }

  function renderSections(d) {
    const box = document.querySelector("[data-sections]");
    if (!box) return;
    box.innerHTML = d.sections
      .filter((s) => s.count > 0)
      .map(
        (s) => `
      <a class="sec-card" href="catalog.html#section=${GW.esc(s.id)}">
        ${s.image ? `<img src="${GW.esc(s.image)}" alt="${GW.esc(s.title)}" loading="lazy">` : ""}
        <div class="sec-card__body">
          <i>${s.count} позиций</i>
          <b>${GW.esc(s.title)}</b>
          <span>${GW.esc(s.subtitle || "")}</span>
        </div>
      </a>`
      )
      .join("");
  }

  function renderFeatured(d) {
    const box = document.querySelector("[data-featured]");
    if (!box) return;
    // по одному-двум товарам с фотографией из каждого раздела, по возрастанию страницы
    const seen = {};
    const picks = [];
    for (const p of d.products) {
      if (!p.image || !p.price) continue;
      const n = seen[p.section_id] || 0;
      if (n >= 2) continue;
      seen[p.section_id] = n + 1;
      picks.push(p);
      if (picks.length >= 8) break;
    }
    box.innerHTML = picks.map((p) => window.GW.card(p)).join("");
  }

  function renderBrands(d) {
    const box = document.querySelector("[data-brands]");
    if (!box) return;
    box.innerHTML = d.brands
      .filter((b) => b.image && b.count > 0)
      .slice(0, 14)
      .map(
        (b) => `
      <a class="brand-card" href="catalog.html#brand=${encodeURIComponent(b.slug)}">
        <div class="brand-card__img"><img src="${GW.esc(b.image)}" alt="${GW.esc(b.name)}" loading="lazy"></div>
        <div class="brand-card__body">
          <b>${GW.esc(b.name)}</b>
          <span>${b.count} продуктов</span>
        </div>
      </a>`
      )
      .join("");
  }

  function renderStats(d) {
    document.querySelectorAll("[data-stat]").forEach((el) => {
      const key = el.dataset.stat;
      const v = {
        products: d.meta.total,
        brands: d.meta.brands,
        sections: d.sections.filter((s) => s.count > 0).length,
        images: d.meta.withImage,
        countries: 59,
      }[key];
      if (v != null) el.textContent = new Intl.NumberFormat("ru-RU").format(v);
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    fillConfig();
    try {
      const d = await window.GW.load();
      renderSections(d);
      renderFeatured(d);
      renderBrands(d);
      renderStats(d);
      const hero = document.querySelector("[data-hero-img]");
      if (hero) {
        const b = d.brands.find((x) => x.image && x.section === "Красота и гигиена") || d.brands.find((x) => x.image);
        if (b) hero.src = b.image;
      }
      const q = document.querySelector("[data-search-home]");
      if (q) {
        q.addEventListener("submit", (e) => {
          e.preventDefault();
          const v = q.querySelector("input").value.trim();
          location.href = "catalog.html" + (v ? "#q=" + encodeURIComponent(v) : "");
        });
      }
    } catch (e) {
      console.error(e);
    }
  });
})();



/* переводим динамически отрисованные узлы текущим языком */
(function () {
  function sync() {
    if (!window.GWApplyDict) return;
    var l = (document.documentElement.lang || "ru");
    window.GWApplyDict(l === "ro" ? "mo" : l);
  }
  if (document.readyState !== "loading") setTimeout(sync, 60);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(sync, 60); });
})();

/* локализация после отрисовки этого модуля */
(function () {
  function go() { if (window.GW && window.GW.localize) window.GW.localize(); }
  if (document.readyState !== "loading") setTimeout(go, 80);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(go, 80); });
  window.addEventListener("load", function () { setTimeout(go, 120); });
})();

