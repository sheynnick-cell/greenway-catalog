/* ============================================================
   НАСТРОЙКИ КОНЦЕПТА — здесь меняется всё, что зависит от партнёра
   Один файл: имя, контакты, ВК, личная ссылка агента, галерея.
   ============================================================ */
window.GW_CONFIG = {
  // --- партнёр (визитка) -------------------------------------
  partner: {
    name: "Елена Лукина",
    role: "Независимый партнёр Greenway Global",
    tagline: "Помогаю выбрать продукт и оформить заказ без путаницы",
    photo: "assets/partner/photo.jpg",     // <-- фото партнёра (квадрат, от 600×600)
    photoFallback: "ЕЛ",
    city: "Любой пункт выдачи",
    phone: "",                              // реальный номер, если есть; пусто — блок скрывается
    phoneHref: "",
    telegram: "https://t.me/+55F_mtxR3doxZDI6",   // группа для обратной связи
    telegramGroup: "https://t.me/+55F_mtxR3doxZDI6",
    telegramLabel: "Группа в Telegram",
    whatsapp: "https://chat.whatsapp.com/KgRvJnYnJaQ9dxUlQYF8c9",   // сообщество WhatsApp
    email: "mailto:Elena.Lukina.18@yandex.ru",
    emailLabel: "Elena.Lukina.18@yandex.ru",
    hours: "Ежедневно, 9:00–21:00 (МСК)",
    since: "2023",
    team: "24",
    about:
      "Более двух лет помогаю людям переходить на экологичные продукты без переплат и лишней путаницы. " +
      "Провожу живые встречи и онлайн-разборы: что подойдёт для дома, что — для здоровья, а что можно не покупать вовсе.",
    // --- социальные сети (ВК обязателен, остальное по желанию) ---
    vk: "https://vk.ru/greenway_elena71",        // сообщество ВКонтакте
    max: "https://max.ru/join/6cUsxq0jyajlPqu4ehSZ3IFfQy8HUAGNX4E7eLcwFO0",   // группа MAX
    instagram: "",                          // на паузе; ссылка появится — впишите сюда
    vkLabel: "ВКонтакте",
    vkMembers: "",            // число участников/подписчиков (если это группа)
    youtube: "",
    // --- достижения / статусы (показываются в визитке) ---
    badges: ["Партнёр с 2023 года", "24 партнёра в команде", "Провожу встречи и дегустации"],
  },

  // --- реферальная (ЛИЧНАЯ) ссылка агента ---------------------
  // Главное: personalLink — это та самая личная ссылка из личного кабинета
  // Greenway. Все кнопки заказа/регистрации ведут на неё.
  // Если оставить пустой строкой — ссылка собирается из officialSite + code.
  referral: {
    // ПРАВИЛА GREENWAY (ответ поддержки):
    //  - партнёрская ссылка приватная, публиковать её на открытых страницах нельзя;
    //  - для сайта и соцсетей используется ОТКРЫТАЯ ссылка «Регистрация клиента»
    //    из кабинета: Мой офис → Мой бизнес → Ссылки → Регистрация клиента.
    clientLink: "https://greenwayglobal.com/invite/client/gxP8zYqToO",  // открытая ссылка «Регистрация клиента»
    personalLink: "",                      // <-- партнёрская: только в личных сообщениях
    code: "",                              // ?ref= больше не подставляем наугад
    officialSite: "https://greenwayglobal.com",
    signupPath: "/registration",
    catalogPath: "/catalog",
    // метки: по ним в кабинете видно, что переход пришёл с сайта-визитки
    utm: { utm_source: "visitka", utm_medium: "site", utm_campaign: "greenway-catalog" },
  },

  // --- медиа для персональной страницы -----------------------
  // Фото и видео мероприятий лежат в assets/gallery/, а подписи и порядок —
  // в data/gallery.json. Здесь только параметры отображения.
  gallery: {
    photoDir: "assets/gallery/photos/",
    videoDir: "assets/gallery/video/",
    showOnHome: 3,      // сколько последних фото показывать на главной
  },


  // --- AI-помощник -------------------------------------------
  // endpoint пустой => работает скриптовый помощник (без сети и оплаты).
  // Укажите URL облачной функции/бэкенда (Yandex Cloud Functions и т.п.),
  // и вопросы будут уходить на модель. Ключ API хранится ТОЛЬКО на сервере.
  ai: {
    enabled: true,
    label: "отвечает мгновенно · 24/7",
    endpoint: "",                 // LLM не подключена: компьютер партнёра не выступает сервером для сайта
    model: "yandexgpt-lite",      // подпись для понимания, какой моделью отвечает бэкенд
    handoff: true,                // всегда предлагать «живого» партнёра
    timeoutMs: 8000,              // если бэкенд не ответил — возврат к скриптовому помощнику
  },
  // --- каталог ------------------------------------------------
  catalog: {
    pageSize: 12,
    priceNote:
      "Цены по каталогу от 13.11.2026, могут изменяться. Информация не является публичной офертой: актуальную цену и наличие смотрите на официальном сайте.",
  },
};

/* --------- сборка ссылок (используется везде) ---------
   Публичные кнопки сайта ведут по ОТКРЫТОЙ клиентской ссылке:
   1) если задан clientLink — используем его (это «Регистрация клиента» из кабинета);
   2) иначе — официальный сайт БЕЗ ?ref, чтобы не подставлять чужой/неверный код
      (именно из-за placeholder-кода официальный сайт отвечал ошибкой);
   3) personalLink партнёра на сайте не показываем: только в личных сообщениях. */
window.GW_LINKS = (function () {
  const cfg = window.GW_CONFIG;
  const r = cfg.referral;
  const isAbsolute = (u) => /^https?:\/\//i.test(u);
  const client = () => (r.clientLink || "").trim();
  const partner = () => (r.personalLink || "").trim();

  function withQuery(base, params) {
    try {
      const u = new URL(base);
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, v);
      });
      return u.toString();
    } catch {
      return base;
    }
  }

  /** база для публичных переходов: клиентская ссылка либо официальный сайт без ref
      ВАЖНО: ссылку-приглашение отдаём как есть, без utm — чтобы не ломать токен приглашения. */
  function base(extra) {
    const link = client() || partner();
    if (link && isAbsolute(link)) return link;
    return withQuery(r.officialSite, { ...r.utm, ...(extra || {}) });
  }

  return {
    /** главная / общая ссылка агента */
    home() {
      return base({ gw_place: "home" });
    },
    /** регистрация: открытая клиентская ссылка (партнёрская — только в личных сообщениях) */
    signup() {
      const link = client() || partner();
      if (link && isAbsolute(link)) return link;
      return withQuery(r.officialSite + r.signupPath, { ...r.utm, gw_place: "signup" });
    },
    /** оформление заказа на официальном сайте (sku — артикулы) */
    order(skus) {
      const extra = { gw_place: "order" };
      if (skus && skus.length) extra.sku = skus.join(",");
      const link = client() || partner();
      if (link && isAbsolute(link)) return base(extra);
      return withQuery(r.officialSite + r.catalogPath, { ...r.utm, ...extra });
    },
    /** ссылка «поделиться сайтом» */
    pretty() {
      return location.origin + location.pathname.replace(/[^/]*$/, "");
    },
    /** чистый вид публичной ссылки — для показа и копирования */
    raw() {
      const link = client() || partner();
      return link && isAbsolute(link) ? link : r.officialSite;
    },
    /** партнёрская ссылка: НЕ выводится на сайте, только для личных сообщений */
    partner() {
      return partner();
    },
  };
})();





















