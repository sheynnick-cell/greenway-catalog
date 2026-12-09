/* Язык для основных страниц сайта: только навигация и кнопки шапки. */
(function () {
  var DATA = window.GW_I18N || {};
  var KEY = "gw_lang";
  var ORDER = ["ru", "be", "zh", "en", "ko", "de", "fr", "es", "it", "pt", "tr", "ar", "fa", "mo", "hy", "ka", "kk", "ky", "uz", "tg"];

  function current() {
    try { return localStorage.getItem(KEY) || "ru"; } catch (e) { return "ru"; }
  }

  function apply(code) {
    var dict = (DATA[code] || {});
    var base = DATA.ru || {};
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      var v = dict[k] || base[k];
      if (v) nodes[i].textContent = v;
    }
    document.documentElement.lang = code === "mo" ? "ro" : code;
    var RTL = { ar: 1, fa: 1 };
    document.documentElement.dir = RTL[code] ? "rtl" : "ltr";
    try { localStorage.setItem(KEY, code); } catch (e) {}
    if (window.GWApplyDict) window.GWApplyDict(code);
  }

  function boot() {
    var sel = document.querySelector("[data-lang-switch]");
    if (sel && DATA.ru) {
      sel.innerHTML = "";
      ORDER.forEach(function (c) {
        if (!DATA[c]) return;
        var o = document.createElement("option");
        o.value = c;
        o.textContent = DATA[c]._native || c.toUpperCase();
        sel.appendChild(o);
      });
      sel.value = current();
      sel.addEventListener("change", function () {
        try { localStorage.setItem(KEY, sel.value); } catch (e) {}
        location.reload();
      });
      apply(current());
    }
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();




