/* Языковой переключатель + реферальные ссылки на страницах концептов. */
(function () {
  var DATA = window.GW_I18N || {};
  var KEY = "gw_lang";
  var ORDER = ["ru", "be", "zh", "en", "ko", "de", "fr", "es", "it", "pt", "tr", "ar", "fa", "mo", "hy", "ka", "kk", "ky", "uz", "tg"];

  function current() {
    try { return localStorage.getItem(KEY) || "ru"; } catch (e) { return "ru"; }
  }

  function apply(code) {
    var dict = DATA[code] || DATA.ru || {};
    var base = DATA.ru || {};
    document.documentElement.lang = code === "mo" ? "ro" : code;
    var RTL = { ar: 1, fa: 1 };
    document.documentElement.dir = RTL[code] ? "rtl" : "ltr";
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-i18n");
      var val = dict[k] || base[k];
      if (val) nodes[i].textContent = val;
    }
    var sel = document.querySelector("[data-lang-switch]");
    if (sel) sel.value = code;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    if (window.GWApplyDict) window.GWApplyDict(code);
  }

  function buildSelect() {
    var sel = document.querySelector("[data-lang-switch]");
    if (!sel) return;
    sel.innerHTML = "";
    ORDER.forEach(function (code) {
      var d = DATA[code];
      if (!d) return;
      var o = document.createElement("option");
      o.value = code;
      o.textContent = d._native || code.toUpperCase();
      sel.appendChild(o);
    });
    sel.value = current();
    sel.addEventListener("change", function () { apply(sel.value); });
  }

  /* реферальные ссылки: берём из config.js, если он загружен */
  function wireRefs() {
    var cfg = window.GW_CONFIG || {};
    var ref = (cfg.referral && (cfg.referral.personalLink || cfg.referral.code)) || "";
    var site = (cfg.referral && cfg.referral.officialSite) || "https://greenway-global.com/";
    var nodes = document.querySelectorAll("[data-ref-order]");
    for (var i = 0; i < nodes.length; i++) {
      var url;
      if (cfg.referral && cfg.referral.personalLink) {
        url = cfg.referral.personalLink;
      } else {
        url = site + (site.indexOf("?") > -1 ? "&" : "?") + "ref=" + encodeURIComponent(ref || "GREENWAY-REF");
      }
      url += (url.indexOf("?") > -1 ? "&" : "?") + "utm_source=visitka&gw_place=order";
      nodes[i].href = url;
      nodes[i].target = "_blank";
      nodes[i].rel = "noopener";
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildSelect();
    apply(current());
    wireRefs();
  });
})();



