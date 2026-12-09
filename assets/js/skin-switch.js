/* Смена оформления: три стиля — Классика (базовый), «Сладкая мята», «Острая».
   Маленькая кнопка в шапке открывает мини-меню с выбором. */
(function () {
  var KEY = "gw_skin";
  var SKINS = [
    { id: "", label: "Классика", hint: "базовое оформление", dot: "#17664B" },
    { id: "mint", label: "Сладкая мята", hint: "пастель, круглые кнопки", dot: "#A8E6CF" },
    { id: "spicy", label: "Острая", hint: "графит и красные акценты", dot: "#E63946" }
  ];

  var root = document.documentElement;

  function current() {
    try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  }

  function skinById(id) {
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i];
    return SKINS[0];
  }

  function apply(id, save) {
    var css = document.getElementById("gw-skin");
    if (!id) {
      if (css) css.remove();
      root.removeAttribute("data-skin");
    } else {
      if (!css) {
        css = document.createElement("link");
        css.id = "gw-skin";
        css.rel = "stylesheet";
        document.head.appendChild(css);
      }
      var base = location.pathname.indexOf("/concepts/") >= 0 ? "../" : "";
      css.href = base + "assets/css/skin-" + id + ".css?v=5";
      root.setAttribute("data-skin", id);
    }
    if (save !== false) { try { localStorage.setItem(KEY, id); } catch (e) {} }

    var skin = skinById(id);
    var btn = document.querySelector("[data-skin-switch]");
    if (btn) {
      btn.setAttribute("title", ((window.GW && GW.t) ? GW.t("Оформление") : "Оформление") + ": " + ((window.GW && GW.t) ? GW.t(skin.label) : skin.label));
      btn.setAttribute("aria-label", "Оформление: " + skin.label);
      btn.setAttribute("data-skin", id);
      var dot = btn.querySelector(".skin-btn__dot");
      if (dot) dot.style.background = skin.dot;
    }
    var menu = document.querySelector("[data-skin-menu]");
    if (menu) {
      var items = menu.querySelectorAll("[data-skin-opt]");
      for (var k = 0; k < items.length; k++) {
        var on = items[k].getAttribute("data-skin-opt") === id;
        items[k].classList.toggle("is-on", on);
        items[k].setAttribute("aria-checked", on ? "true" : "false");
      }
    }
  }

  function buildMenu(btn) {
    var wrap = document.createElement("div");
    wrap.className = "skin-pop";
    var list = document.createElement("div");
    list.className = "skin-pop__list";
    list.setAttribute("data-skin-menu", "");
    list.setAttribute("role", "menu");
    list.innerHTML = SKINS.map(function (s) {
      return '<button type="button" class="skin-pop__item" role="menuitemradio" aria-checked="false"' +
        ' data-skin-opt="' + s.id + '">' +
        '<span class="skin-pop__dot" style="background:' + s.dot + '"></span>' +
        '<span class="skin-pop__txt"><b>' + s.label + '</b><i>' + s.hint + '</i></span>' +
        '</button>';
    }).join("");
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
    wrap.appendChild(list);

    list.addEventListener("click", function (e) {
      var item = e.target.closest ? e.target.closest("[data-skin-opt]") : null;
      if (!item) return;
      apply(item.getAttribute("data-skin-opt"));
      wrap.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) {
        wrap.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { wrap.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !wrap.classList.contains("is-open");
      wrap.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
  }

  function build() {
    var cta = document.querySelector(".hdr__cta");
    if (!cta || document.querySelector("[data-skin-switch]")) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn skin-btn";
    btn.setAttribute("data-skin-switch", "");
    btn.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.9-.6-1.4-.6-2.2 0-.8.6-1.4 1.5-1.4H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" stroke-linejoin="round"/>' +
      '<circle cx="8.5" cy="9" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="7.2" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="15.7" cy="9.2" r="1.1" fill="currentColor" stroke="none"/></svg>' +
      '<span class="skin-btn__dot"></span>';

    var sel = cta.querySelector("[data-lang-switch]");
    if (sel) cta.insertBefore(btn, sel); else cta.insertBefore(btn, cta.firstChild);
    buildMenu(btn);
  }

  function boot() {
    build();
    apply(current(), false);
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();






