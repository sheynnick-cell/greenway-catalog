/* ================= персональная страница партнёра ================= */
(function () {
  const cfg = window.GW_CONFIG;
  const p = cfg.partner;
  const esc = (s) => window.GW.esc(s);

  const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

  function dateParts(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return { d: "", m: "" };
    return { d: String(d.getDate()).padStart(2, "0"), m: MONTHS[d.getMonth()] };
  }
  function dateRu(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return "";
    /* дата по локали: для русского и кириллических локалей — свой формат, для остальных — локальный */
    var lang = (document.documentElement.lang || "ru").toLowerCase();
    if (lang === "ro") lang = "mo";
    var LOC = { ru: "ru-RU", be: "be-BY", kk: "kk-KZ", ky: "ky-KG", tg: "tg-TJ", uk: "uk-UA" };
    if (LOC[lang]) {
      try { return d.toLocaleDateString(LOC[lang], { day: "numeric", month: "long", year: "numeric" }); } catch (e) {}
    }
    if (lang !== "ru") {
      try { return d.toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }); } catch (e) {}
      try { return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); } catch (e) {}
    }
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  /* ---------- визитка из конфига ---------- */
  function fillProfile() {
    document.querySelectorAll("[data-cfg]").forEach((el) => {
      let v = cfg, path = el.dataset.cfg.split(".");
      path.forEach((k) => (v = v == null ? v : v[k]));
      if (v != null && typeof v !== "object") el.textContent = v;
    });
    document.querySelectorAll("[data-href]").forEach((a) => {
      const k = a.dataset.href;
      if (k === "phone") a.href = p.phoneHref;
      if (k === "telegram") a.href = p.telegram;
      if (k === "whatsapp") a.href = p.whatsapp;
      if (k === "email") a.href = p.email;
      if (k === "vk") a.href = p.vk || "#";
    });
    const badges = document.querySelector("[data-badges]");
    if (badges && Array.isArray(p.badges)) {
      badges.innerHTML = p.badges.map((b) => `<span class="badge">${esc(b)}</span>`).join("");
    }
    const photo = document.querySelector("[data-photo]");
    if (photo) {
      photo.innerHTML = `<img src="${esc(p.photo)}" alt="${esc(p.name)}" onerror="this.style.display='none';this.parentNode.querySelector('.ph').style.display='grid'">
        <div class="ph" style="display:none">${esc(p.photoFallback || "GW")}</div>
        <div class="phero__label"><span class="dot"></span>${esc(p.role)}</div>`;
    }
    document.querySelectorAll("[data-vk-members]").forEach((el) => (el.textContent = p.vkMembers || ""));
    document.querySelectorAll("[data-ref-raw]").forEach((el) => (el.textContent = GW_LINKS.raw()));
    document.querySelectorAll("[data-ref-signup]").forEach((a) => (a.href = GW_LINKS.signup()));
    document.querySelectorAll("[data-ref-home]").forEach((a) => (a.href = GW_LINKS.home()));
    document.querySelectorAll("[data-copy-ref]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        window.GW.copy(GW_LINKS.raw(), "Личная ссылка скопирована");
      })
    );
  }

  /* ---------- галерея ---------- */
  let GALLERY = { photos: [], videos: [], events: [], reviews: [] };
  let tab = "all";

  function photoSrc(item) {
    if (!item.file) return "";
    return cfg.gallery.photoDir + item.file;
  }

  function renderGallery() {
    const box = document.querySelector("[data-gallery]");
    if (!box) return;
    const photos = GALLERY.photos || [];
    const videos = GALLERY.videos || [];
    let html = "";

    if (tab === "all" || tab === "photo") {
      html += photos.map((it) => {
        const src = photoSrc(it);
        if (!src) {
          return `<div class="gal-tile gal-tile--empty">
            <div>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4 4 3 3-2 4 3" stroke-linecap="round"/></svg>
              Место для фото<br><span style="font-size:11px">${esc(it.caption || "")}</span>
            </div>
          </div>`;
        }
        return `<div class="gal-tile" data-lightbox="${esc(src)}" data-cap="${esc(it.caption || "")}">
          ${it.tag ? `<span class="gal-tile__tag">${esc(it.tag)}</span>` : ""}
          <img src="${esc(src)}" alt="${esc(it.caption || "")}" loading="lazy">
          <div class="gal-tile__cap">${esc(it.caption || "")}${it.date ? " · " + dateRu(it.date) : ""}</div>
        </div>`;
      }).join("");
    }

    if (tab === "all" || tab === "video") {
      html += videos.map((it, i) => {
        if (!it.id && !it.file) {
          return `<div class="vid" data-vid-placeholder="1">
            <div class="vid__frame">
              ${it.poster ? `<img src="${esc(it.poster)}" alt="">` : ""}
              <div class="vid__play"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></div>
              ${it.duration ? `<span class="vid__dur">${esc(it.duration)}</span>` : ""}
            </div>
            <div class="vid__body"><b>${esc(it.caption || "Видео")}</b><span>${it.date ? dateRu(it.date) : ""} · ${esc((window.GW && GW.t) ? GW.t("вставьте видео из ВК") : "вставьте видео из ВК")}</span></div>
          </div>`;
        }
        return `<div class="vid" data-video="${i}">
          <div class="vid__frame" data-frame="${i}">
            ${it.poster ? `<img src="${esc(it.poster)}" alt="">` : ""}
            <div class="vid__play"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></div>
            ${it.duration ? `<span class="vid__dur">${esc(it.duration)}</span>` : ""}
          </div>
          <div class="vid__body"><b>${esc(it.caption || "Видео")}</b><span>${it.date ? dateRu(it.date) : ""}</span></div>
        </div>`;
      }).join("");
    }

    box.innerHTML = html || '<p class="muted">Пока пусто.</p>';
    box.className = tab === "video" ? "vid-grid" : "gal-grid";

    // лайтбокс
    box.querySelectorAll("[data-lightbox]").forEach((t) =>
      t.addEventListener("click", () => openLightbox(t.dataset.lightbox, t.dataset.cap))
    );
    // вставка видео по клику (ленивая, без внешних скриптов)
    box.querySelectorAll("[data-video]").forEach((v) =>
      v.addEventListener("click", () => {
        if (v.dataset.playing) return;
        const it = GALLERY.videos[+v.dataset.video];
        const frame = v.querySelector(".vid__frame");
        frame.innerHTML = videoEmbed(it);
        v.dataset.playing = "1";
      })
    );
  }

  function videoEmbed(it) {
    if (it.type === "vk" && it.id) {
      return `<iframe src="https://vk.com/video_ext.php?oid=${encodeURIComponent(it.oid || "")}&id=${encodeURIComponent(it.id)}&hd=2" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    }
    if (it.type === "youtube" && it.id) {
      return `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(it.id)}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    }
    const src = it.file ? cfg.gallery.videoDir + it.file : "";
    if (src) return `<video src="${esc(src)}" controls autoplay playsinline ${it.poster ? `poster="${esc(it.poster)}"` : ""}></video>`;
    return `<div class="vid__frame" style="color:#cfdad4;font-size:12px;padding:16px;text-align:center">Видео не задано</div>`;
  }

  function openLightbox(src, cap) {
    let lb = document.querySelector(".lightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.className = "lightbox";
      lb.innerHTML = '<div><img alt=""><div class="lightbox__cap"></div></div>';
      lb.addEventListener("click", () => lb.classList.remove("is-open"));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") lb.classList.remove("is-open");
      });
      document.body.appendChild(lb);
    }
    lb.querySelector("img").src = src;
    lb.querySelector(".lightbox__cap").textContent = cap || "";
    lb.classList.add("is-open");
  }

  /* ---------- события и отзывы ---------- */
  function renderEvents() {
    const box = document.querySelector("[data-events]");
    if (!box) return;
    const list = GALLERY.events || [];
    if (!list.length) {
      box.innerHTML = `<div class="event event--note">
        <div class="event__date"><b>·</b></div>
        <div><b>Живое знакомство с продуктом</b><span>Тула и Щёкино · по записи</span></div>
        <span class="event__tag">даты в анонсах</span>
      </div>`;
    } else {
      box.innerHTML = list.map((e) => {
        const d = dateParts(e.date);
        return `<div class="event">
          <div class="event__date"><b>${d.d}</b>${d.m}</div>
          <div><b>${esc(e.title)}</b><span>${esc(e.city || "")}${e.date ? " · " + dateRu(e.date) : ""}</span></div>
          <span class="event__tag">${esc(e.status || "")}</span>
        </div>`;
      }).join("");
    }
    if (window.GWApplyDict) {
      var l = (document.documentElement.lang || "ru");
      window.GWApplyDict(l === "ro" ? "mo" : l);
    }
  }

  function renderReviews() {
    const box = document.querySelector("[data-reviews]");
    if (!box) return;
    if (!(GALLERY.reviews || []).length) {
      var sec = box.closest("section") || box.parentElement;
      if (sec) sec.style.display = "none";
      return;
    }
    box.innerHTML = (GALLERY.reviews || [])
      .map((r) => {
        const stars = "★★★★★".slice(0, Math.max(1, Math.min(5, r.rating || 5)));
        const ini = String(r.name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        return `<div class="review">
          <div class="review__stars">${stars}</div>
          <p>«${esc(r.text)}»</p>
          <div class="review__who">
            <div class="review__ava">${esc(ini)}</div>
            <div><b>${esc(r.name)}</b><span>${esc(r.city || "")}</span></div>
          </div>
        </div>`;
      })
      .join("");
  }

  function initTabs() {
    document.querySelectorAll("[data-gal-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        tab = b.dataset.galTab;
        document.querySelectorAll("[data-gal-tab]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        renderGallery();
      })
    );
  }

  document.addEventListener("DOMContentLoaded", async () => {
    fillProfile();
    initTabs();
    try {
      GALLERY = window.GW_GALLERY || (await (await fetch("data/gallery.json", { cache: "no-store" })).json());
    } catch (e) {
      GALLERY = window.GW_GALLERY || { photos: [], videos: [], events: [], reviews: [] };
    }
    renderGallery();
    renderEvents();
    renderReviews();
    document.getElementById("year") && (document.getElementById("year").textContent = new Date().getFullYear());
  });
})();



/* локализация после отрисовки этого модуля */
(function () {
  function go() { if (window.GW && window.GW.localize) window.GW.localize(); }
  if (document.readyState !== "loading") setTimeout(go, 80);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(go, 80); });
  window.addEventListener("load", function () { setTimeout(go, 120); });
})();


