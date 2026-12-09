/* Панель «Версия для слабовидящих»: вставляется внутрь страницы сайта. */
(function () {
  var KEY = "gw_a11y";
  var state = { scale: "", contrast: 0, big: 0, links: 1, read: 1, motion: 0 };

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) state = Object.assign(state, saved);
  } catch (e) {}

  function sync() {
    var h = document.documentElement;
    if (state.scale) h.setAttribute("data-a11y-scale", state.scale);
    else h.removeAttribute("data-a11y-scale");
    ["contrast", "big", "links", "read", "motion"].forEach(function (k) {
      if (state[k]) h.setAttribute("data-a11y-" + k, "");
      else h.removeAttribute("data-a11y-" + k);
    });
    h.setAttribute("data-a11y", "");

    /* при высоком контрасте снимаем цветной скин, чтобы не спорил с палитрой */
    var skinLink = document.getElementById("gw-skin");
    if (state.contrast) {
      if (skinLink) { skinLink.remove(); h.removeAttribute("data-skin"); }
    } else {
      var skin = "";
      try { skin = localStorage.getItem("gw_skin") || ""; } catch (e) {}
      if (skin && !skinLink) {
        var l = document.createElement("link");
        l.id = "gw-skin"; l.rel = "stylesheet";
        l.href = "assets/css/skin-" + skin + ".css?v=2";
        document.head.appendChild(l);
        h.setAttribute("data-skin", skin);
      }
    }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}

    var seg = panel.querySelectorAll("[data-scale]");
    for (var i = 0; i < seg.length; i++) {
      seg[i].classList.toggle("is-on", (seg[i].getAttribute("data-scale") || "") === state.scale);
    }
    var tg = panel.querySelectorAll("[data-toggle]");
    for (var j = 0; j < tg.length; j++) {
      var k = tg[j].getAttribute("data-toggle");
      tg[j].classList.toggle("is-on", !!state[k]);
      tg[j].setAttribute("aria-pressed", state[k] ? "true" : "false");
    }
  }

  var fab = document.createElement("button");
  fab.className = "a11y-fab";
  fab.type = "button";
  fab.setAttribute("aria-expanded", "false");
  fab.innerHTML = '<b>А</b><span>Для слабовидящих</span>';

  var panel = document.createElement("div");
  panel.className = "a11y-panel";
  panel.hidden = true;
  panel.innerHTML =
    '<h3>Версия для слабовидящих</h3>' +
    '<div class="a11y-row"><span class="a11y-row__lbl">Размер текста</span>' +
    '<div class="a11y-seg">' +
    '<button type="button" data-scale="">100%</button>' +
    '<button type="button" data-scale="125">125%</button>' +
    '<button type="button" data-scale="150">150%</button>' +
    '<button type="button" data-scale="200">200%</button>' +
    '</div></div>' +
    '<div class="a11y-row">' +
    '<button type="button" class="a11y-toggle" data-toggle="contrast"><i></i>Высокий контраст</button>' +
    '<button type="button" class="a11y-toggle" data-toggle="big"><i></i>Крупные кнопки</button>' +
    '<button type="button" class="a11y-toggle" data-toggle="links"><i></i>Подчёркивать ссылки</button>' +
    '<button type="button" class="a11y-toggle" data-toggle="read"><i></i>Увеличенные интервалы</button>' +
    '<button type="button" class="a11y-toggle" data-toggle="motion"><i></i>Без анимаций</button>' +
    '</div>' +
    '<div class="a11y-row"><button type="button" class="a11y-reset" data-reset>Сбросить настройки</button></div>' +
    '<p class="a11y-hint">Настройки сохраняются в браузере. Клавиатура: Tab — переход по ссылкам, Enter — нажать.</p>';

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  fab.addEventListener("click", function () {
    panel.hidden = !panel.hidden;
    fab.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
  });

  panel.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-scale],[data-toggle],[data-reset]") : null;
    if (!t) return;
    if (t.hasAttribute("data-reset")) {
      state = { scale: "", contrast: 0, big: 0, links: 1, read: 1, motion: 0 };
    } else if (t.hasAttribute("data-scale")) {
      state.scale = t.getAttribute("data-scale");
    } else {
      var k = t.getAttribute("data-toggle");
      state[k] = state[k] ? 0 : 1;
    }
    sync();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) {
      panel.hidden = true;
      fab.setAttribute("aria-expanded", "false");
      fab.focus();
    }
  });

  sync();
})();

