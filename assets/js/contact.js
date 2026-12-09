/* Плавающий блок связи: почта, Telegram, VK, WhatsApp, чат на сайте.
   Контакты берутся из config.js (partner.*), поэтому правятся в одном месте. */
(function () {
  var CFG = (window.GW_CONFIG || {}).partner || {};
  /* каналы без ссылки в конфиге не показываем */
  function hasHref(c) { return !!(c && c.href && c.href !== '#'); }

  var CHANNELS = [
    { key: "chat", label: "Чат на сайте", i18n: "contact_chat", icon: "chat" },
    { key: "max", label: "MAX — группа", i18n: "contact_max", icon: "max", primary: true },
    { key: "vk", label: "ВКонтакте", i18n: "contact_vk", icon: "vk", primary: true },
    { key: "whatsapp", label: "WhatsApp", i18n: "contact_whatsapp", icon: "wa" },
    { key: "telegram", label: "Telegram-группа", i18n: "contact_tg_group", icon: "tg" },
    { key: "instagram", label: "Instagram", i18n: "contact_instagram", icon: "ig" },
    { key: "email", label: "Почта", i18n: "contact_email", icon: "mail" },
    { key: "cabinet", label: "Личный кабинет", i18n: "contact_cabinet", icon: "cab" }
  ];

  var SVG = {
    chat: '<path d="M4 5h16v11H9l-5 4z" stroke-linejoin="round"/>',
    max: '<path d="M4 20V6l8 8 8-8v14" stroke-linejoin="round"/>',
    tg: '<path d="M21 4 3 11l6 2 2 6 3-4 4 3z" stroke-linejoin="round"/>',
    ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/>',
    vk: '<path d="M4 7h2.4c.3 3.9 2.2 6.2 3.6 6.6V7h2.2v3.7c1.3-.2 2.7-1.7 3.2-3.7h2.2c-.4 2.3-1.9 3.9-3.1 4.6 1.2.6 2.9 2 3.6 4.4h-2.4c-.5-1.6-1.8-2.9-3.5-3.1V16H9.4C7 16 4.6 13.5 4 7z" stroke-linejoin="round"/>',
    wa: '<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" stroke-linejoin="round"/><path d="M8.5 9.5c0 3 2 5 5 5l1-1.4-1.7-.9-.8.8c-.9-.3-1.7-1.1-2-2l.8-.8-.9-1.7z" stroke-linejoin="round"/>',
    mail: '<path d="M3 6h18v12H3z" stroke-linejoin="round"/><path d="m3 7 9 6 9-6" stroke-linejoin="round"/>',
    cab: '<path d="M12 3 4 7v10l8 4 8-4V7z" stroke-linejoin="round"/><path d="M9 12h6"/>'
  };

  function href(ch) {
    if (ch === "chat") return "#ai";
    if (ch === "max") return CFG.max || "#contacts";
    if (ch === "telegram") return CFG.telegram || "#contacts";
    if (ch === "telegramGroup") return CFG.telegramGroup || CFG.telegram || "#contacts";
    if (ch === "vk") return CFG.vk || "#contacts";
    if (ch === "whatsapp") return CFG.whatsapp || "#contacts";
    if (ch === "instagram") return CFG.instagram || "#contacts";
    if (ch === "email") return CFG.email || "#contacts";
    if (ch === "cabinet") return ((window.GW_CONFIG || {}).referral || {}).officialSite || "https://greenwayglobal.com/";
    return "#contacts";
  }

  function build() {
    var host = document.createElement("div");
    host.className = "cw";
    host.innerHTML =
      '<button class="cw__btn" type="button" aria-expanded="false" aria-label="Связаться">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">' +
          SVG.chat + '</svg>' +
        '<span data-i18n="contact_title">Связаться</span>' +
      '</button>' +
      '<div class="cw__panel" hidden>' +
        CHANNELS.filter(function (c) { return c.key === "chat" || href(c.key) !== "#"; }).map(function (c) {
          return '<a class="cw__item" data-cw="' + c.key + '" href="' + href(c.key) + '"' +
            (c.key === "chat" ? "" : ' target="_blank" rel="noopener"') + '>' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">' +
            SVG[c.icon] + '</svg><span data-i18n="' + c.i18n + '">' + c.label + '</span></a>';
        }).join("") +
        '<p class="cw__note" data-i18n="contact_note">Отвечаю ежедневно 9:00–21:00 (МСК)</p>' +
      '</div>';
    document.body.appendChild(host);

    var btn = host.querySelector(".cw__btn");
    var panel = host.querySelector(".cw__panel");
    btn.addEventListener("click", function () {
      var open = panel.hasAttribute("hidden");
      if (open) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      host.classList.toggle("cw--open", open);
    });
    document.addEventListener("click", function (e) {
      if (!host.contains(e.target)) {
        panel.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", "false");
        host.classList.remove("cw--open");
      }
    });
    /* чат: открыть виджет помощника, если он есть */
    var chat = host.querySelector('[data-cw="chat"]');
    if (chat) chat.addEventListener("click", function (e) {
      var opener = document.querySelector("[data-ai-open], #ai-open, .ai__fab");
      if (opener) { e.preventDefault(); opener.click(); }
    });
  }

  if (document.readyState !== "loading") build();
  else document.addEventListener("DOMContentLoaded", build);
})();







