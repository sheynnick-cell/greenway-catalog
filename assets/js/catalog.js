/* ================= страница каталога ================= */
(function () {
  const state = {
    q: "",
    section: "",
    brand: "",
    min: null,
    max: null,
    onlyImage: false,
    onlyFav: false,
    sort: "page",
    limit: window.GW_CONFIG.catalog.pageSize,
    view: "grid",
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function readHash() {
    const h = location.hash.replace(/^#/, "");
    if (!h) return;
    const parts = h.includes("=") ? h.split("&") : [h];
    parts.forEach((p) => {
      const [k, v] = p.split("=");
      if (!v) return;
      const val = decodeURIComponent(v);
      if (k === "section") state.section = val;
      if (k === "brand") state.brand = val;
      if (k === "q") state.q = val;
    });
  }

  function writeHash() {
    const parts = [];
    if (state.section) parts.push("section=" + encodeURIComponent(state.section));
    if (state.brand) parts.push("brand=" + encodeURIComponent(state.brand));
    if (state.q) parts.push("q=" + encodeURIComponent(state.q));
    history.replaceState(null, "", parts.length ? "#" + parts.join("&") : location.pathname);
  }

  let DATA = null;

  function filters() {
    return {
      q: state.q.toLowerCase().trim(),
      section: state.section,
      brand: state.brand,
      min: state.min,
      max: state.max,
      onlyImage: state.onlyImage,
      onlyFav: state.onlyFav,
    };
  }

  function match(p) {
    const f = filters();
    if (f.onlyFav && !window.GW.fav.has(p.id)) return false;
    if (f.section && p.section_id !== f.section) return false;
    if (f.brand && p.brand_slug !== f.brand) return false;
    if (f.onlyImage && !p.image) return false;
    if (f.min != null && (p.price || 0) < f.min) return false;
    if (f.max != null && p.price && p.price > f.max) return false;
    if (f.q) {
      const hay = (p.name + " " + p.brand + " " + p.section + " " + (p.desc || "") + " " + (p.skus || []).join(" ")).toLowerCase();
      if (!f.q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  }

  function sortList(list) {
    const s = state.sort;
    const copy = list.slice();
    if (s === "price-asc") copy.sort((a, b) => (a.price || 1e9) - (b.price || 1e9));
    else if (s === "price-desc") copy.sort((a, b) => (b.price || 0) - (a.price || 0));
    else if (s === "name") copy.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    else if (s === "pv") copy.sort((a, b) => (parseFloat(String(b.pv).replace(",", ".")) || 0) - (parseFloat(String(a.pv).replace(",", ".")) || 0));
    else if (s === "page") copy.sort((a, b) => a.page - b.page || a.name.localeCompare(b.name, "ru"));
    // товары с фото — первыми внутри одинакового порядка
    return copy;
  }

  function renderFilters() {
    const chips = $("[data-chips]");
    if (chips) {
      chips.innerHTML =
        `<button class="chip" aria-pressed="${state.section === ""}" data-section="">Все</button>` +
        DATA.sections
          .filter((s) => s.count > 0)
          .map((s) => `<button class="chip" aria-pressed="${state.section === s.id}" data-section="${GW.esc(s.id)}">${GW.esc(s.title)} <span style="opacity:.6">${s.count}</span></button>`)
          .join("");
      chips.querySelectorAll("[data-section]").forEach((b) =>
        b.addEventListener("click", () => {
          state.section = b.dataset.section;
          state.brand = "";
          state.limit = window.GW_CONFIG.catalog.pageSize;
          renderAll();
        })
      );
    }
    const sel = $("[data-brand-select]");
    if (sel) {
      const brands = DATA.brands
        .filter((b) => b.count > 0)
        .sort((a, b) => a.name.localeCompare(b.name, "ru"));
      sel.innerHTML =
        `<option value="">Все бренды</option>` +
        brands.map((b) => `<option value="${GW.esc(b.slug)}" ${state.brand === b.slug ? "selected" : ""}>${GW.esc(b.name)} · ${b.count}</option>`).join("");
      sel.onchange = () => {
        state.brand = sel.value;
        state.limit = window.GW_CONFIG.catalog.pageSize;
        renderAll();
      };
    }
  }

  function renderGrid() {
    const list = sortList(DATA.products.filter(match));
    const shown = list.slice(0, state.limit);
    const grid = $("[data-grid]");
    const count = $("[data-count]");
    if (count) count.innerHTML = `Найдено <b>${list.length}</b> ${plural(list.length)}`;
    if (!grid) return;
    grid.classList.toggle("cat-grid--list", state.view === "list");
    if (!list.length) {
      grid.innerHTML = `<div class="empty"><b>Ничего не найдено</b>Попробуйте изменить фильтры или очистить поиск.<br><button class="btn btn--ghost btn--sm" style="margin-top:14px" data-reset>Сбросить фильтры</button></div>`;
      const r = $("[data-reset]", grid);
      if (r) r.onclick = reset;
    } else {
      grid.innerHTML = shown.map((p) => window.GW.card(p)).join("");
    }
    const more = $("[data-more]");
    if (more) {
      const left = list.length - shown.length;
      more.style.display = left > 0 ? "" : "none";
      more.textContent = `Показать ещё ${Math.min(left, window.GW_CONFIG.catalog.pageSize)} из ${left}`;
    }
    const foot = $("[data-grid-foot]");
    if (foot) foot.textContent = list.length ? `Показано ${shown.length} из ${list.length}` : "";
  }

  function plural(n) {
    const m = n % 10, h = n % 100;
    if (m === 1 && h !== 11) return "продукт";
    if (m >= 2 && m <= 4 && (h < 10 || h >= 20)) return "продукта";
    return "продуктов";
  }

  function renderAll() {
    renderFilters();
    renderGrid();
    writeHash();
    const qIn = $("[data-search-input]");
    if (qIn && qIn.value !== state.q) qIn.value = state.q;
    /* переводим только что отрисованные узлы текущим языком */
    if (window.GWApplyDict) {
      var l = (document.documentElement.lang || "ru").toLowerCase();
      window.GWApplyDict(l === "ro" ? "mo" : l);
    }
  }

  function reset() {
    state.q = "";
    state.section = "";
    state.brand = "";
    state.min = state.max = null;
    state.onlyImage = state.onlyFav = false;
    state.limit = window.GW_CONFIG.catalog.pageSize;
    const qIn = $("[data-search-input]");
    if (qIn) qIn.value = "";
    $$("[data-price]").forEach((i) => (i.value = ""));
    const ck = $("[data-only-image]");
    if (ck) ck.checked = false;
    const fv = $("[data-only-fav]");
    if (fv) fv.checked = false;
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    DATA = await window.GW.load();
    readHash();

    const qIn = $("[data-search-input]");
    if (qIn) {
      let t;
      qIn.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(() => {
          state.q = qIn.value;
          state.limit = window.GW_CONFIG.catalog.pageSize;
          renderAll();
        }, 180);
      });
    }
    $$("[data-price]").forEach((inp) =>
      inp.addEventListener("change", () => {
        const v = inp.value.trim();
        const n = v ? parseInt(v.replace(/\D/g, ""), 10) : null;
        if (inp.dataset.price === "min") state.min = n;
        else state.max = n;
        state.limit = window.GW_CONFIG.catalog.pageSize;
        renderAll();
      })
    );
    const oi = $("[data-only-image]");
    if (oi) oi.onchange = () => { state.onlyImage = oi.checked; renderAll(); };
    const of = $("[data-only-fav]");
    if (of) of.onchange = () => { state.onlyFav = of.checked; renderAll(); };
    const sel = $("[data-sort]");
    if (sel) sel.onchange = () => { state.sort = sel.value; renderAll(); };
    const more = $("[data-more]");
    if (more) more.onclick = () => { state.limit += window.GW_CONFIG.catalog.pageSize; renderGrid(); };
    const rst = $("[data-filters-reset]");
    if (rst) rst.onclick = reset;
    $$("[data-view]").forEach((b) =>
      b.addEventListener("click", () => {
        state.view = b.dataset.view;
        $$("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        renderGrid();
      })
    );
    window.GW.on("fav", () => { if (state.onlyFav) renderGrid(); });

    renderAll();

    // открыть товар по #p=id
    const deep = location.hash.match(/p=([^&]+)/);
    if (deep) {
      const p = window.GW.byId.get(decodeURIComponent(deep[1]));
      if (p) window.GW.modal(p);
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

