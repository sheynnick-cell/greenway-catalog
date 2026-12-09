/* Кнопка «Написать в MAX» с выбором способа связи.
   Разметка-триггер: <button class="btn contact-pick" data-contact-pick>…</button>
   Порядок каналов: MAX → ВКонтакте → WhatsApp → Telegram → Instagram → Почта → чат. */
(function () {
  var GW = window.GW || {};
  var CFG = (window.GW_CONFIG || {}).partner || {};

  function channels() {
    var all = [
      { id: "max", label: "MAX", href: CFG.max || "#", icon: "max" },
      { id: "vk", label: "ВКонтакте", href: CFG.vk || "#", icon: "vk" },
      { id: "whatsapp", label: "WhatsApp", href: CFG.whatsapp || "#", icon: "wa" },
      { id: "telegram", label: "Telegram", href: CFG.telegram || "#", icon: "tg" },
      { id: "instagram", label: "Instagram", href: CFG.instagram || "#", icon: "ig" },
      { id: "email", label: "Почта", href: CFG.email || "#", icon: "mail" }
    ];
    /* каналы без ссылки не показываем (например, Instagram на паузе) */
    return all.filter(function (c) { return c.href && c.href !== "#"; });
  }

  var SVG = {
    max: '<path d="M4 20V6l8 8 8-8v14" stroke-linejoin="round"/>',
    vk: '<path d="M4 7h2.4c.3 3.9 2.2 6.2 3.6 6.6V7h2.2v3.7c1.3-.2 2.7-1.7 3.2-3.7h2.2c-.4 2.3-1.9 3.9-3.1 4.6 1.2.6 2.9 2 3.6 4.4h-2.4c-.5-1.6-1.8-2.9-3.5-3.1V16H9.4C7 16 4.6 13.5 4 7z" stroke-linejoin="round"/>',
    wa: '<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" stroke-linejoin="round"/>',
    tg: '<path d="M21 4 3 11l6 2 2 6 3-4 4 3z" stroke-linejoin="round"/>',
    ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/>',
    mail: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m3 7 9 6 9-6" stroke-linejoin="round"/>'
  };

  function build(btn) {
    var wrap = document.createElement("span");
    wrap.className = "cpick";

    var menu = document.createElement("span");
    menu.className = "cpick__menu";
    menu.hidden = true;
    menu.setAttribute("role", "menu");
    menu.innerHTML = channels().map(function (c) {
      return '<a class="cpick__item" role="menuitem" data-cp="' + c.id + '" href="' + c.href +
        '" target="_blank" rel="noopener">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
        SVG[c.icon] + '</svg><span>' + c.label + '</span></a>';
    }).join("");

    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
    wrap.appendChild(menu);

    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
    if (!btn.querySelector(".cpick__caret")) {
      var caret = document.createElement("span");
      caret.className = "cpick__caret";
      caret.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      btn.appendChild(caret);
    }

    // меню позиционируется фиксированно — не обрезается карточками с overflow:hidden
    function place() {
      if (menu.hidden) return;
      var r = btn.getBoundingClientRect();
      var mw = menu.offsetWidth || 208;
      var mh = menu.offsetHeight || 0;
      var gap = 8, pad = 10;
      var left = Math.min(r.left, window.innerWidth - mw - pad);
      left = Math.max(pad, left);
      var top = r.bottom + gap;
      if (top + mh > window.innerHeight - pad) {
        var up = r.top - mh - gap;
        top = up >= pad ? up : Math.max(pad, window.innerHeight - mh - pad);
      }
      menu.style.left = left + "px";
      menu.style.top = top + "px";
      menu.style.maxHeight = Math.max(180, window.innerHeight - top - pad) + "px";
    }

    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      wrap.classList.remove("is-open");
    }

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = menu.hidden;
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      wrap.classList.toggle("is-open", open);
      place();
    });
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target) && !menu.contains(e.target)) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
  }

  function boot() {
    document.querySelectorAll("[data-contact-pick]").forEach(build);
    document.querySelectorAll("[data-cp]").forEach(function (a) {
      var k = a.getAttribute("data-cp");
      if (CFG[k]) a.href = CFG[k];
    });
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();

