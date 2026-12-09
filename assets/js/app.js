/* =========================================================
   Общая логика: форматтеры, избранное, «список покупок»,
   карточка товара, модальное окно, drawer, тосты.
   ========================================================= */
(function () {
  const GW = (window.GW = window.GW || {});

  /* ---------- утилиты ---------- */
  const nf = new Intl.NumberFormat("ru-RU");
  GW.money = (n) => (n ? nf.format(n) + " ₽" : "цена на сайте");
  GW.pvFmt = (pv) => (pv ? String(pv).replace(".", ",") + " PV" : "");
  GW.esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  GW.initials = (name) => {
    const stop = new Set(["БАД", "ДЛЯ", "НАБОР", "СРЕДСТВО", "ГЕЛЬ", "КРЕМ", "ШАМПУНЬ"]);
    const words = String(name).replace(/[«»"()]/g, " ").split(/\s+/).filter((w) => w && !stop.has(w.toUpperCase()));
    return (words.slice(0, 2).map((w) => w[0]).join("") || "GW").toUpperCase();
  };
  const store = {
    get(k, d) {
      try { return JSON.parse(localStorage.getItem("gw:" + k)) ?? d; } catch { return d; }
    },
    set(k, v) {
      try { localStorage.setItem("gw:" + k, JSON.stringify(v)); } catch {}
    },
  };
  GW.store = store;

  /* ---------- избранное ---------- */
  GW.fav = {
    list() { return store.get("fav", []); },
    has(id) { return this.list().includes(id); },
    toggle(id) {
      const l = this.list();
      const i = l.indexOf(id);
      i >= 0 ? l.splice(i, 1) : l.push(id);
      store.set("fav", l);
      emit("fav");
      return i < 0;
    },
  };

  /* ---------- «список покупок» (собирается на официальный сайт) ---------- */
  GW.basket = {
    list() { return store.get("basket", []); },
    has(id) { return this.list().some((x) => x.id === id); },
    add(p) {
      const l = this.list();
      if (!l.some((x) => x.id === p.id)) {
        l.push({ id: p.id, name: p.name, brand: p.brand, price: p.price || 0, pv: parseFloat(String(p.pv).replace(",", ".")) || 0, image: p.image, skus: p.skus || [] });
        store.set("basket", l);
        emit("basket");
        return true;
      }
      return false;
    },
    remove(id) {
      store.set("basket", this.list().filter((x) => x.id !== id));
      emit("basket");
    },
    clear() { store.set("basket", []); emit("basket"); },
    totals() {
      const l = this.list();
      return {
        count: l.length,
        rub: l.reduce((s, x) => s + (x.price || 0), 0),
        pv: l.reduce((s, x) => s + (x.pv || 0), 0),
      };
    },
  };

  const bus = new EventTarget();
  function emit(name) { bus.dispatchEvent(new CustomEvent(name)); }
  GW.on = (name, fn) => bus.addEventListener(name, fn);

  /* ---------- тост ---------- */
  let toastEl, toastT;
  GW.toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-on"), 2400);
  };

  /* ---------- название товара на текущем языке ---------- */
  GW.pname = function (p) {
    try {
      /* язык берём из <html lang>, который выставляет i18n-page.js, затем из localStorage */
      var lang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
      if (lang === "ro") lang = "mo";
      if (!lang) lang = (localStorage.getItem("gw_lang") || "ru").toLowerCase();
      var all = window.GW_PN || {};
      var table = all[lang] || {};
      if (table[p.name]) return table[p.name];
      var key = (p.name || "").trim();
      if (table[key]) return table[key];
      /* фолбэк: английское название вместо русского */
      if (lang !== "ru" && all.en) {
        if (all.en[p.name]) return all.en[p.name];
        if (all.en[key]) return all.en[key];
      }
    } catch (e) {}
    return p.name;
  };

  /* ---------- локализация: перевод любого текста текущим языком ---------- */
  GW.lang = function () {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l === "ro") l = "mo";
    if (!l) { try { l = (localStorage.getItem("gw_lang") || "ru").toLowerCase(); } catch (e) { l = "ru"; } }
    return l || "ru";
  };

  GW.t = function (s) {
    var dict = (window.GW_UI || {})[GW.lang()];
    if (!dict || !s) return s;
    var key = String(s).replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    return dict[key] || s;
  };

  /* обход DOM: переводим тексты и атрибуты; вызывается после любой отрисовки */
  GW.__normIndex = {};
  function normKey(s) {
    return String(s).toLowerCase()
      .replace(/\u00A0/g, " ")
      .replace(/[«»"„“”'’]/g, "")
      .replace(/[.,;:!?]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  function indexFor(lang) {
    if (GW.__normIndex[lang]) return GW.__normIndex[lang];
    var src = (window.GW_UI || {})[lang] || {};
    var map = {};
    for (var k in src) { if (src.hasOwnProperty(k)) map[normKey(k)] = src[k]; }
    GW.__normIndex[lang] = map;
    return map;
  }

  GW.localize = function (root) {
    var dict = (window.GW_UI || {})[GW.lang()];
    if (!dict) return;
    var norm = indexFor(GW.lang());
    var scope = root || document.body;
    if (!scope) return;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var p = n.parentNode;
      if (!p) return;
      var tag = p.nodeName.toLowerCase();
      if (tag === "script" || tag === "style" || tag === "noscript" || tag === "code") return;
      if (p.closest && (p.closest("[data-lang-switch]") || p.closest("[data-style-switch]"))) return;
      var raw = n.nodeValue;
      var key = raw.replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
      if (!key) return;
      var tr = dict[key];
      /* фолбэк: если для языка нет подписи (например, подписи фото) — берём английскую */
      if (!tr) tr = norm[normKey(key)];                    /* мягкое совпадение: регистр, кавычки, точки */
      if (!tr && window.GW_UI && window.GW_UI.en && GW.lang() !== "en") {
        tr = window.GW_UI.en[key] || (window.GW_UI.en && indexFor("en")[normKey(key)]);
      }
      if (!tr) {
        /* шаблоны с числами: «Показано 12 из 524» -> «Показано {N} из {N}» */
        var numRe = /\d+(?:[ \u00A0.,]\d+)*/g;
        var tpl = key.replace(numRe, "{N}");
        if (dict[tpl]) {
          var nums = key.match(numRe) || [];
          if ((dict[tpl].match(/\{N\}/g) || []).length === nums.length) {
            var i = 0;
            tr = dict[tpl].replace(/\{N\}/g, function () { return (nums[i++] || "").trim(); });
          }
        }
      }
      if (!tr || tr === key) return;
      var lead = raw.match(/^\s*/)[0];
      var tail = raw.match(/\s*$/)[0];
      n.nodeValue = lead + tr + tail;
    });
    var els = scope.querySelectorAll("[placeholder],[aria-label],[title],[alt]");
    for (var i = 0; i < els.length; i++) {
      ["placeholder", "aria-label", "title", "alt"].forEach(function (a) {
        var v = els[i].getAttribute(a);
        if (!v) return;
        var k = v.replace(/\s+/g, " ").trim();
        if (dict[k]) els[i].setAttribute(a, dict[k]);
      });
    }
  };
  /* ---------- описание товара: на языке, иначе по-английски ---------- */
  GW.pdesc = function (p) {
    var ru = (p && p.desc) || "";
    try {
      var lang = GW.lang ? GW.lang() : "ru";
      if (lang === "ru") return ru;
      var local = (window.GW_PDESC_LOCAL || {})[lang];
      if (local && local[ru]) return local[ru];
      var map = window.GW_PDESC || {};
      return map[ru] || ru;
    } catch (e) { return ru; }
  };

  /* ---------- карточка товара ---------- */
  GW.card = function (p, opts = {}) {
    const nm = GW.pname(p);
    const img = p.image
      ? `<img src="${GW.esc(p.image)}" alt="${GW.esc(nm)}" loading="lazy" width="640" height="640">`
      : `<div class="card__ph"><div><b>${GW.esc(GW.initials(nm))}</b><span>${GW.esc(p.brand)}</span></div></div>`;
    const spec = p.specs || (p.skus && p.skus[0]) || "";
    const favOn = GW.fav.has(p.id) ? "1" : "0";
    return `
      <article class="card" data-id="${GW.esc(p.id)}">
        <div class="card__media${p.dark ? " card__media--dark" : ""}">
          ${p.section ? `<span class="card__tag">${GW.esc(p.brand)}</span>` : ""}
          <button class="card__fav" data-fav="${GW.esc(p.id)}" data-on="${favOn}" aria-label="В избранное" aria-pressed="${favOn === "1"}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${favOn === "1" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9"><path d="M12 20s-7-4.6-7-9.4A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19 10.6C19 15.4 12 20 12 20z" stroke-linejoin="round"/></svg>
          </button>
          ${img}
        </div>
        <div class="card__body">
          <div class="card__brand">${GW.esc(p.brand)}</div>
          <h3 class="card__name"><a href="#" data-open="${GW.esc(p.id)}">${GW.esc(nm)}</a></h3>
          ${spec ? `<div class="card__spec">${GW.esc(spec)}</div>` : ""}
          <div class="card__foot">
            <div class="card__price">${p.price ? nf.format(p.price) + "<small>₽</small>" : '<small>цена на сайте</small>'}</div>
            ${p.pv ? `<span class="card__pv">${GW.pvFmt(p.pv)}</span>` : ""}
          </div>
          <button class="card__add" data-add="${GW.esc(p.id)}">В список покупок</button>
        </div>
      </article>`;
  };

  /* ---------- модальное окно товара ---------- */
  let modal, modalPanel;
  GW.modal = function (p) {
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "modal";
      modal.innerHTML = '<div class="modal__backdrop"></div><div class="modal__panel"></div>';
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target.closest(".modal__backdrop") || e.target.closest(".modal__close")) GW.modal.close();
      });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") GW.modal.close(); });
      modalPanel = modal.querySelector(".modal__panel");
    }
    const skus = (p.skus || []).join(", ");
    modalPanel.innerHTML = `
      <button class="modal__close" aria-label="Закрыть">
        <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke-linecap="round"/></svg>
      </button>
      <div class="modal__media${p.dark ? " card__media--dark" : ""}">
        ${p.image ? `<img src="${GW.esc(p.image)}" alt="${GW.esc(p.name)}"${p.dark ? ' style="mix-blend-mode:normal"' : ""}>` : `<div class="card__ph"><div><b>${GW.esc(GW.initials(GW.pname(p)))}</b><span>${GW.esc(p.brand)}</span></div></div>`}
      </div>
      <div class="modal__body">
        <div class="modal__brand">${GW.esc(p.brand)} · ${GW.esc(p.section)}</div>
        <h3>${GW.esc(GW.pname(p))}</h3>
        <div class="modal__price">
          <b>${p.price ? nf.format(p.price) + " ₽" : "цена на сайте"}</b>
          ${p.pv ? `<span>${GW.pvFmt(p.pv)} · ${p.price ? Math.round(p.price / parseFloat(String(p.pv).replace(",", "."))) + " ₽ за 1 PV" : ""}</span>` : ""}
        </div>
        ${GW.pdesc(p) ? `<p class="modal__desc">${GW.esc(GW.pdesc(p))}</p>` : ""}
        ${(p.specs || skus) ? `<div class="modal__specs">
            ${p.specs ? `<div class="spec-chip"><b>Размер / объём</b>${GW.esc(p.specs)}</div>` : ""}
            ${skus ? `<div class="spec-chip"><b>Артикулы</b>${GW.esc(skus)}</div>` : ""}
            <div class="spec-chip"><b>Каталог</b>стр. ${GW.esc(p.page)}</div>
            <div class="spec-chip"><b>Раздел</b>${GW.esc(p.section)}</div>
          </div>` : ""}
        <div class="modal__skus">Цена по каталогу от 13.11.2026. Актуальную цену, наличие и состав уточняйте на официальном сайте.</div>
        <div class="modal__actions">
          <a class="btn" href="${GW_LINKS.order(p.skus && p.skus.length ? p.skus : [])}" target="_blank" rel="noopener">Оформить на официальном сайте</a>
          <button class="btn btn--ghost" data-add="${GW.esc(p.id)}">В список покупок</button>
        </div>
      </div>`;
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };
  GW.modal.close = function () {
    if (modal) modal.classList.remove("is-open");
    document.body.style.overflow = "";
  };

  /* ---------- drawer со списком покупок ---------- */
  let drawer;
  GW.drawer = function () {
    if (!drawer) {
      drawer = document.createElement("div");
      drawer.className = "drawer";
      drawer.innerHTML = '<div class="drawer__backdrop"></div><div class="drawer__panel"></div>';
      document.body.appendChild(drawer);
      drawer.addEventListener("click", (e) => {
        if (e.target.closest(".drawer__backdrop")) GW.drawer.close();
      });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") GW.drawer.close(); });
    }
    renderDrawer();
    drawer.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };
  GW.drawer.close = function () {
    if (drawer) drawer.classList.remove("is-open");
    document.body.style.overflow = "";
  };

  function renderDrawer() {
    if (!drawer) return;
    const items = GW.basket.list();
    const t = GW.basket.totals();
    const rows = items.length
      ? items.map((x) => `
        <div class="basket-item">
          <div class="basket-item__img">${x.image ? `<img src="${GW.esc(x.image)}" alt="">` : GW.esc(GW.initials(x.name))}</div>
          <div><b>${GW.esc(x.name)}</b><span>${GW.esc(x.brand)} · ${x.pv ? GW.pvFmt(x.pv) : ""}</span></div>
          <div style="text-align:right">
            <div style="font-weight:650;font-size:13px">${x.price ? nf.format(x.price) + " ₽" : "—"}</div>
            <button class="basket-item__del" data-del="${GW.esc(x.id)}">убрать</button>
          </div>
        </div>`).join("")
      : `<p class="muted" style="font-size:13.5px;padding:20px 4px">Список пуст. Добавляйте понравившиеся продукты — здесь посчитается сумма и PV, а заказ вы оформите на официальном сайте по реферальной ссылке.</p>`;

    drawer.querySelector(".drawer__panel").innerHTML = `
      <div class="drawer__head">
        <b>Список покупок</b>
        <button class="icon-btn" aria-label="Закрыть" data-close-drawer>
          <svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="drawer__body">${rows}</div>
      <div class="drawer__foot">
        <div class="totals"><span>Позиций</span><b>${t.count}</b></div>
        <div class="totals"><span>Сумма по каталогу</span><b>${nf.format(t.rub)} ₽</b></div>
        <div class="totals"><span>Баллы PV</span><b>${GW.pvFmt(t.pv.toFixed(1).replace(".", ","))}</b></div>
        <a class="btn" href="${GW_LINKS.order(items.flatMap((x) => x.skus || []))}" target="_blank" rel="noopener">Оформить на сайте Greenway</a>
        <div class="drawer__note">Вы перейдёте на официальный сайт Greenway Global по реферальной ссылке — цена и оплата там. Список сохраняется в вашем браузере.</div>
      </div>`;
    drawer.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", () => { GW.basket.remove(b.dataset.del); renderDrawer(); }));
    drawer.querySelector("[data-close-drawer]").addEventListener("click", () => GW.drawer.close());
  }

  /* ---------- глобальные делегированные обработчики ---------- */
  document.addEventListener("click", (e) => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.preventDefault();
      const on = GW.fav.toggle(favBtn.dataset.fav);
      favBtn.dataset.on = on ? "1" : "0";
      favBtn.setAttribute("aria-pressed", on ? "true" : "false");
      favBtn.querySelector("svg").setAttribute("fill", on ? "currentColor" : "none");
      GW.toast(on ? "Добавлено в избранное" : "Убрано из избранного");
      return;
    }
    const addBtn = e.target.closest("[data-add]");
    if (addBtn) {
      e.preventDefault();
      const p = GW.products && GW.products.find((x) => x.id === addBtn.dataset.add);
      if (p) {
        const added = GW.basket.add(p);
        GW.toast(added ? "Добавлено в список покупок" : "Уже в списке");
        GW.drawer();
      }
      return;
    }
    const openBtn = e.target.closest("[data-open]");
    if (openBtn) {
      e.preventDefault();
      const p = GW.products && GW.products.find((x) => x.id === openBtn.dataset.open);
      if (p) GW.modal(p);
      return;
    }
    if (e.target.closest("[data-basket-open]")) { GW.drawer(); }
  });

  GW.on("basket", () => {
    document.querySelectorAll("[data-basket-count]").forEach((el) => {
      const t = GW.basket.totals();
      el.textContent = t.count;
      el.style.display = t.count ? "grid" : "none";
    });
    if (drawer && drawer.classList.contains("is-open")) renderDrawer();
  });
  GW.on("fav", () => {
    document.querySelectorAll("[data-fav-count]").forEach((el) => {
      const n = GW.fav.list().length;
      el.textContent = n;
      el.style.display = n ? "grid" : "none";
    });
  });

  /* ---------- загрузка данных ---------- */
  GW.load = function () {
    if (GW._loading) return GW._loading;
    GW._loading = (window.GW_DATA
      ? Promise.resolve(window.GW_DATA)
      : fetch("data/catalog.json").then((r) => r.json())
    ).then((d) => {
        GW.data = d;
        GW.products = d.products;
        GW.byId = new Map(d.products.map((p) => [p.id, p]));
        return d;
      });
    return GW._loading;
  };

  /* ---------- заполнение чисел из данных каталога ---------- */
  GW.fillStats = function (d) {
    var data = d || GW.data;
    if (!data || !data.meta) return;
    var map = {
      products: data.meta.total,
      brands: data.meta.brands,
      sections: (data.sections || []).filter(function (s) { return s.count > 0; }).length,
      images: data.meta.withImage,
      price: data.meta.cheapest
    };
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var v = map[el.dataset.stat];
      if (v == null) return;
      el.textContent = new Intl.NumberFormat("ru-RU").format(v);
    });
    window.__statsFilled = true;
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (window.__statsFilled) return;
    if (!document.querySelector("[data-stat]")) return;
    GW.load().then(function (d) { GW.fillStats(d); }).catch(function () {});
  });
  GW.copy = async function (text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      GW.toast(okMsg || "Скопировано");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); GW.toast(okMsg || "Скопировано"); } catch { GW.toast("Не удалось скопировать"); }
      ta.remove();
    }
  };

  /* ---------- шапка: счётчики и кнопки ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    GW.on("basket", () => {});
    document.querySelectorAll("[data-basket-count]").forEach((el) => {
      const t = GW.basket.totals();
      el.textContent = t.count;
      el.style.display = t.count ? "grid" : "none";
    });
    document.querySelectorAll("[data-ref-signup]").forEach((a) => (a.href = GW_LINKS.signup()));
    document.querySelectorAll("[data-ref-home]").forEach((a) => (a.href = GW_LINKS.home()));
    // контакты: телефон, мессенджеры, ВК — из конфига
    const p = (window.GW_CONFIG && window.GW_CONFIG.partner) || {};
    document.querySelectorAll("[data-href]").forEach((a) => {
      const k = a.dataset.href;
      if (k === "phone" && p.phoneHref) a.href = p.phoneHref;
      if (k === "telegram" && p.telegram) a.href = p.telegram;
      if (k === "whatsapp" && p.whatsapp) a.href = p.whatsapp;
      if (k === "email" && p.email) a.href = p.email;
      if (k === "vk") a.href = p.vk || "#";
      if (k === "max") a.href = p.max || "#";
      if (k === "instagram") a.href = p.instagram || "#";
    });
    document.querySelectorAll("[data-copy-ref]").forEach((b) =>
      b.addEventListener("click", (e) => { e.preventDefault(); GW.copy(GW_LINKS.home(), "Реферальная ссылка скопирована"); }));
    const burger = document.querySelector("[data-burger]");
    if (burger) burger.addEventListener("click", () => document.body.classList.toggle("nav-open"));
  });
})();










/* локализация после загрузки страницы */
(document.readyState !== "loading"
  ? function () { setTimeout(function () { if (window.GW.localize) window.GW.localize(); }, 30); }
  : function () { document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { if (window.GW.localize) window.GW.localize(); }, 30); }); })();







