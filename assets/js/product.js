/* Страница товара внутри концепта: рендер из data/catalog.js */
(function () {
  var CONCEPTS = {
    tula: "Дом", moscow: "Здоровье", spb: "Красота",
    samarkand: "Питание", almaty: "Здоровье", belarus: "Дом"
  };
  var TITLES = {
    tula: "Рассвет над кремлём", moscow: "Тёплый час", spb: "Белые ночи",
    samarkand: "Портал", almaty: "Горный свет", belarus: "Каменный замок и лес"
  };

  function money(v) {
    var n = Number(v) || 0;
    return n.toLocaleString("ru-RU").replace(/\u00A0/g, " ") + " ₽";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function params() {
    var q = {};
    (location.search || "").replace(/^\?/, "").split("&").forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split("=");
      q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
    });
    return q;
  }

  function boot() {
    var host = document.getElementById("prod");
    if (!host) return;
    var q = params();
    var data = window.GW_DATA || {};
    var list = data.products || [];
    var product = null;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(q.id)) { product = list[i]; break; }
    }
    var concept = q.concept || "tula";
    document.documentElement.setAttribute("data-style", concept);
    var styleSel = document.querySelector("[data-style-switch]");
    if (styleSel) styleSel.value = concept;

    if (!product) {
      host.innerHTML = '<p class="prod__empty">Товар не найден. <a href="index.html">Все концепты</a> · ' +
        '<a href="../catalog.html">Каталог</a></p>';
      return;
    }

    var section = product.section || "";
    var same = list.filter(function (p) { return p.section === section && String(p.id) !== String(product.id); }).slice(0, 4);
    var img = product.image ? "../" + product.image : "../assets/concepts/char-01.jpg";
    var specs = product.specs ? "<dt>Характеристики</dt><dd>" + esc(product.specs) + "</dd>" : "";
    var skus = (product.skus && product.skus.length) ? "<dt>Артикулы</dt><dd>" + product.skus.map(esc).join(" · ") + "</dd>" : "";
    var descRuText = (window.GW && GW.pdesc) ? GW.pdesc(product) : (product.desc || "");\n    var desc = descRuText ? "<p class=\\"prod__desc\\">" + esc(descRuText) + "</p>" : "";

    host.innerHTML =
      '<nav class="prod__crumb"><a href="index.html" data-i18n="concept_all">Все концепты</a>' +
        '<span>›</span><a href="' + concept + '.html">' + esc(TITLES[concept] || concept) + '</a>' +
        '<span>›</span><b>' + esc(window.GW.pname(product)) + '</b></nav>' +
      '<div class="prod__grid">' +
        '<figure class="prod__img"><img src="' + img + '" alt="' + esc(window.GW.pname(product)) + '"></figure>' +
        '<div class="prod__info">' +
          '<span class="prod__brand">' + esc(product.brand || "") + '</span>' +
          '<h1>' + esc(window.GW.pname(product)) + '</h1>' +
          desc +
          '<div class="prod__price"><b>' + money(product.price) + '</b>' +
            '<span class="pc__pv">' + esc(product.pv) + ' PV</span></div>' +
          '<dl class="prod__specs">' + specs + skus +
            '<dt>Раздел</dt><dd>' + esc(section) + '</dd></dl>' +
          '<div class="prod__row">' +
            '<a class="btn" href="#" data-ref-order data-i18n="cta_order">Оформить по ссылке</a>' +
            '<a class="btn btn--ghost" href="' + concept + '.html" data-i18n="cta_catalog">Смотреть каталог</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (same.length ? '<h2 class="cpt__h2">Ещё из раздела «' + esc(section) + '»</h2><div class="pc-grid">' +
        same.map(function (p) {
          return '<a class="pc" href="product.html?concept=' + concept + '&amp;id=' + p.id + '">' +
            '<div class="pc__img"><img loading="lazy" src="' + (p.image ? "../" + p.image : "../assets/concepts/char-01.jpg") + '" alt=""></div>' +
            '<div class="pc__body"><span class="pc__brand">' + esc(p.brand || "") + '</span>' +
            '<h4>' + esc(window.GW.pname(p)) + '</h4>' +
            '<div class="pc__row"><b>' + money(p.price) + '</b><span class="pc__pv">' + esc(p.pv) + ' PV</span></div></div></a>';
        }).join("") + '</div>' : "");

    /* переприменить язык к новым узлам */
    var sel = document.querySelector("[data-lang-switch]");
    if (sel) {
      var ev = document.createEvent("HTMLEvents");
      ev.initEvent("change", false, true);
      sel.dispatchEvent(ev);
    }
    if (window.GWApplyLang) window.GWApplyLang();
    if (window.GWRefreshDict) window.GWRefreshDict();
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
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

