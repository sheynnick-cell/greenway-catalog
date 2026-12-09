/* =========================================================
   AI-помощник сайта.
   Режим 1 (по умолчанию): скриптовый консультант — без сети,
   без ключей, без оплаты. Работает на data/catalog.json.
   Режим 2: если в config.ai.endpoint указан URL — сообщения
   уходят на ваш бэкенд/облачную функцию, а модель отвечает.
   ========================================================= */
(function () {
  const GW = (window.GW = window.GW || {});
  const cfg = window.GW_CONFIG || {};
  const aiCfg = cfg.ai || {};
  const p = cfg.partner || {};

  const S = {
    open: false,
    history: [],
    busy: false,
  };

  /* ---------- разметка ---------- */
  function build() {
    if (document.querySelector(".ai-panel")) return;
    const fab = document.createElement("button");
    fab.className = "ai-fab";
    fab.type = "button";
    fab.innerHTML = `<span class="ai-fab__dot"></span><span>AI-помощник</span>`;
    fab.addEventListener("click", () => toggle(true));

    const panel = document.createElement("section");
    panel.className = "ai-panel";
    panel.setAttribute("aria-label", "AI-помощник");
    panel.innerHTML = `
      <div class="ai-head">
        <div class="ai-head__ava">GW</div>
        <div>
          <b>Помощник по каталогу</b>
          <span>${aiCfg.label || "отвечает мгновенно · 24/7"}</span>
        </div>
        <button type="button" aria-label="Закрыть" data-ai-close>
          <svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="ai-body" data-ai-body></div>
      <div class="ai-quick" data-ai-quick></div>
      <form class="ai-input" data-ai-form>
        <input type="text" placeholder="Спросите про продукт, заказ, PV…" aria-label="Вопрос помощнику" autocomplete="off">
        <button type="submit" aria-label="Отправить">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h15M13 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </form>`;
    document.body.appendChild(fab);
    document.body.appendChild(panel);

    panel.querySelector("[data-ai-close]").addEventListener("click", () => toggle(false));
    panel.querySelector("[data-ai-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector("input");
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      ask(text);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && S.open) toggle(false);
    });

    quickReplies([
      ["Что купить для дома?", "что подойдёт для уборки дома"],
      ["Как оформить заказ?", "как оформить заказ"],
      ["Что такое PV?", "что такое pv"],
      ["Стать партнёром", "как стать партнёром"],
      ["Связаться с человеком", "связаться с партнёром"],
    ]);

    greet();
  }

  function quickReplies(list) {
    const box = document.querySelector("[data-ai-quick]");
    if (!box) return;
    box.innerHTML = list
      .map(([label, q]) => `<button type="button" data-q="${GW.esc(q)}">${GW.esc(label)}</button>`)
      .join("");
    box.querySelectorAll("[data-q]").forEach((b) =>
      b.addEventListener("click", () => ask(b.dataset.q))
    );
  }

  function toggle(on) {
    S.open = on === undefined ? !S.open : on;
    const panel = document.querySelector(".ai-panel");
    const fab = document.querySelector(".ai-fab");
    if (!panel) return;
    panel.classList.toggle("is-open", S.open);
    if (fab) fab.style.display = S.open ? "none" : "";
    if (S.open) {
      const input = panel.querySelector("input");
      if (input) setTimeout(() => input.focus(), 60);
      scrollDown();
    }
  }

  function scrollDown() {
    const body = document.querySelector("[data-ai-body]");
    if (body) body.scrollTop = body.scrollHeight;
  }

  function bubble(html, cls) {
    const body = document.querySelector("[data-ai-body]");
    if (!body) return null;
    const el = document.createElement("div");
    el.className = "ai-msg " + (cls || "ai-msg--bot");
    el.innerHTML = html;
    body.appendChild(el);
    scrollDown();
    return el;
  }

  function typing() {
    return bubble('<span class="ai-typing"><i></i><i></i><i></i></span>');
  }

  /* ---------- приветствие ---------- */
  /* куда вести «живого человека»: сначала MAX, потом ВК, потом Telegram, иначе контакты на странице */
  function contactUrl() {
    return (p.max || p.vk || p.telegram || "#contacts").trim();
  }

  function greet() {    const name = (p.name || "").split(" ")[0] || "партнёр";
    bubble(
      `Привет! Я помощник по каталогу Greenway. Подскажу продукт, цену и как оформить заказ.\n` +
      `Отвечаю по данным каталога от 13.11.2026 — если что-то сложнее, зовите живого человека: <a href="${contactUrl()}" target="_blank" rel="noopener">${name}</a> на связи.`,
      "ai-msg--bot"
    );
    bubble("Ответы формирует AI-помощник: они носят информационный характер и не являются медицинской рекомендацией. Не отправляйте здесь персональные данные — телефоны, адреса, номера документов и карт.", "ai-msg--note");
  }

  /* ---------- скриптовый «мозг» ---------- */
  const has = (t, ...ws) => ws.some((w) => t.includes(w));

  const HEALTHY_WORDS = ["болит", "болезн", "лечит", "лечени", "диагноз", "симптом", "беременн", "аллерги", "врач", "опухол", "давлени"];

  function findProducts(text, limit) {
    const list = (GW.products || []).filter((x) => x.price);
    const words = text
      .toLowerCase()
      .replace(/[^а-яёa-z0-9\s]+/gi, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w));
    if (!words.length) return [];
    const scored = [];
    for (const pr of list) {
      const hay = (pr.name + " " + pr.brand + " " + (pr.specs || "") + " " + (pr.desc || "").slice(0, 220)).toLowerCase();
      let score = 0;
      for (const w of words) if (hay.includes(w)) score += w.length > 5 ? 2 : 1;
      if (score) scored.push([score, pr]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    return scored.slice(0, limit || 3).map((x) => x[1]);
  }

  const STOP = new Set(["для", "что", "как", "чем", "где", "это", "мне", "можно", "есть", "или", "мне", "подойдёт", "подойдет", "купить", "нужен", "нужна", "хочу", "какой", "какие"]);

  function cards(list) {
    const body = document.querySelector("[data-ai-body]");
    if (!body) return;
    const wrap = document.createElement("div");
    wrap.className = "ai-cards";
    wrap.innerHTML = list
      .map(
        (pr) => `<div class="ai-card">
          <div class="ai-card__img">${pr.image ? `<img src="${GW.esc(pr.image)}" alt="">` : GW.initials(pr.name)}</div>
          <div style="flex:1">
            <b>${GW.esc(pr.name)}</b>
            <span>${pr.price ? GW.money(pr.price) : "цена на сайте"}${pr.pv ? " · " + GW.pvFmt(pr.pv) : ""}</span>
          </div>
          <a class="btn btn--sm" href="${GW_LINKS.order(pr.skus || [])}" target="_blank" rel="noopener" style="padding:7px 12px;font-size:12px">Оформить</a>
        </div>`
      )
      .join("");
    body.appendChild(wrap);
    scrollDown();
  }

  function scriptedAnswer(text) {
    const t = " " + text.toLowerCase().replace(/ё/g, "е") + " ";

    if (HEALTHY_WORDS.some((w) => t.includes(w))) {
      return {
        html:
          `Я не даю медицинских рекомендаций и не заменяю врача — это важно.\n` +
          `Могу рассказать про состав и назначение продукта из каталога, а по состоянию здоровья лучше к специалисту. ` +
          `Если хотите, передам вопрос партнёру: <a href="${p.max || "#"}" target="_blank" rel="noopener">MAX</a> или <a href="${p.vk || "#"}" target="_blank" rel="noopener">ВКонтакте</a>.`,
        note: "БАД не являются лекарством. Приём согласуйте с врачом.",
      };
    }

    if (has(t, "привет", "здравств", "добрый")) {
      return { html: "Здравствуйте! С чего начнём: подобрать продукт под задачу или сразу рассказать, как оформить заказ?" };
    }

    if (has(t, "как оформить", "оформ", "заказ", "купить", "корзин")) {
      return {
        html:
          `Всё просто, заказ оформляется на официальном сайте Greenway:\n` +
          `1. Выбираете продукт в каталоге (или я подскажу).\n` +
          `2. Нажимаете «Оформить» — переход идёт по личной ссылке, я закрепляюсь за вами.\n` +
          `3. Регистрируетесь как клиент или входите и оплачиваете.\n\n` +
          `<a href="${GW_LINKS.order()}" target="_blank" rel="noopener">Оформить на сайте Greenway</a> · ` +
          `<a href="catalog.html">Открыть каталог</a>`,
      };
    }

    if (has(t, " pv ", "пв ", "балл", "pv?")) {
      return {
        html:
          `PV (point value) — баллы бонусной программы Greenway. У каждой позиции в каталоге есть цена в рублях и PV.\n` +
          `PV нужны для расчёта бонусов партнёра и уровня скидки; клиенту они не «сгорают» в деньгах, но показывают объём покупки.\n` +
          `Например, файбер за ${GW.money(440)} — это 3,2 PV.`,
      };
    }

    if (has(t, "партнер", "партнёр", "бизнес", "заработ", "регистрац")) {
      return {
        html:
          `Регистрация партнёра — по ссылке приглашения, бесплатно:\n` +
          `<a href="${GW_LINKS.signup()}" target="_blank" rel="noopener">Зарегистрироваться по ссылке</a>\n\n` +
          `После регистрации открывается личный кабинет, обучение и бонусная программа. Я помогаю на старте: показываю, ` +
          `какие продукты брать первыми и как считать PV. Условия — на официальном сайте.`,
      };
    }

    if (has(t, "доставк", "срок", "когда придёт", "когда придет")) {
      return {
        html:
          `Доставка и оплата оформляются на официальном сайте — там же виден срок для вашего города.\n` +
          `Если нужна помощь с оформлением или пунктом выдачи, напишите мне: <a href="${p.max || "#"}" target="_blank" rel="noopener">MAX</a> / <a href="${p.vk || "#"}" target="_blank" rel="noopener">ВКонтакте</a>.`,
      };
    }

    if (has(t, "цена", "стоимость", "сколько стоит", "скидк", "акци")) {
      const found = findProducts(text, 3);
      if (found.length) {
        return { html: `Вот что подходит под запрос — цены по каталогу от 13.11.2026:`, products: found };
      }
      return { html: `Цены указаны в карточках каталога и могут меняться. Актуальную цену видно на официальном сайте при оформлении.` };
    }

    if (has(t, "связат", "человек", "партнёр", "консультац", "телефон", "позвон")) {
      return {
        html:
          `Конечно, вот прямые контакты:\n` +
          `• <a href="${p.max || "#"}" target="_blank" rel="noopener">MAX</a> — быстрее всего\n` +
          `• <a href="${p.vk || "#"}" target="_blank" rel="noopener">ВКонтакте</a> — новости и встречи\n` +
          `• <a href="${p.telegram || "#"}" target="_blank" rel="noopener">Telegram</a>\n` +
          `${GW.esc(p.hours || "")}`,
      };
    }

    if (has(t, "вк", "вконтакт", "групп", "сообществ")) {
      return {
        html: `Мы есть ВКонтакте — новинки, анонсы встреч и фото с мероприятий: <a href="${p.vk || "#"}" target="_blank" rel="noopener">перейти в группу</a>.`,
      };
    }

    // поиск по каталогу
    const found = findProducts(text, 3);
    if (found.length) {
      return {
        html: `Нашёл в каталоге — можно сразу оформить по ссылке:`,
        products: found,
        note: "Не то? Уточните задачу: «для уборки», «витамин D», «снижение веса», «для волос».",
      };
    }

    return {
      html:
        `Пока не понял запрос. Могу помочь так:\n` +
        `• подобрать продукт — напишите задачу («для кухни», «витамины», «для волос»);\n` +
        `• объяснить заказ, доставку и PV;\n` +
        `• передать вопрос партнёру — <a href="${p.max || "#"}" target="_blank" rel="noopener">MAX</a>.\n\n` +
        `Или откройте <a href="catalog.html">каталог</a> и воспользуйтесь поиском.`,
    };
  }

  /* ---------- ответ через API (если задан endpoint) ----------
     Любая ошибка, таймаут или пустой ответ => null, и помощник отвечает
     скриптовой логикой. После первого сбоя бэкенд больше не дёргаем в этой сессии. */
  function apiDisabled() {
    try { return sessionStorage.getItem("gw_ai_off") === "1"; } catch { return false; }
  }
  function disableApi() {
    try { sessionStorage.setItem("gw_ai_off", "1"); } catch {}
  }

  async function apiAnswer(text) {
    const endpoint = (aiCfg.endpoint || "").trim();
    if (!endpoint || apiDisabled()) return null;

    const timeoutMs = Number(aiCfg.timeoutMs || 8000);
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          message: text,
          history: S.history.slice(-6),
          context: { partner: p.name, refLink: GW_LINKS.raw(), page: location.pathname },
        }),
      });
      if (!r.ok) { disableApi(); return null; }
      const d = await r.json();
      if (!d || !d.reply) return null;

      let html = GW.esc(String(d.reply));
      /* 1) markdown-ссылки [текст](https://...) → безопасный якорь */
      html = html.replace(/\[([^\]]{1,120})\]\((https?:\/\/[^\s)]+)\)/g, function (m, label, url) {
        return '<a href="' + url.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
      });
      /* 2) html-подобные ссылки из бэкенда — только http(s) */
      html = html.replace(/&lt;a href=&quot;([^&]*?)&quot;&gt;/g, function (m, href) {
        const url = String(href).trim();
        if (!/^https?:\/\//i.test(url)) return "";
        return '<a href="' + url.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener noreferrer">';
      });
      /* 3) прочая markdown-разметка не нужна */
      html = html.replace(/\*\*([^*]{1,80})\*\*/g, "$1").replace(/`([^`]{1,80})`/g, "$1");
      return { html };
    } catch {
      disableApi();
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* ---------- основной сценарий ---------- */
  async function ask(text) {
    if (S.busy) return;
    S.busy = true;
    bubble(GW.esc(text), "ai-msg--me");
    S.history.push({ role: "user", text });

    const t = typing();
    const api = await apiAnswer(text);
    const answer = api || scriptedAnswer(text);
    if (t) t.remove();

    bubble(answer.html, "ai-msg--bot");
    if (answer.products && answer.products.length) cards(answer.products);
    if (answer.note) bubble(answer.note, "ai-msg--note");

    S.history.push({ role: "assistant", text: answer.html.replace(/<[^>]+>/g, " ") });
    S.busy = false;
  }

  GW.ai = { open: () => { build(); toggle(true); }, close: () => toggle(false), ask };

  document.addEventListener("DOMContentLoaded", () => {
    build();
    if (location.hash === "#ai") toggle(true);
  });
})();





