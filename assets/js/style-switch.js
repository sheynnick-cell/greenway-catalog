/* Переключатель «Стиль»: палитра концепта применяется ко всему сайту. */
(function () {
  var KEY = "gw_style";
  var STYLES = [
    ["tula", "Тула", "Тула · Ясная Поляна — рассвет над кремлём", "tula"],
    ["moscow", "Москва", "Москва · Красная площадь — тёплый час", "moscow"],
    ["spb", "Петербург", "Петербург · каналы — белые ночи", "spb"],
    ["samarkand", "Самарканд", "Самарканд · Коканд — портал", "samarkand"],
    ["almaty", "Алматы", "Алматы · Ала-Арча — горный свет", "almaty"],
    ["belarus", "Беларусь", "Минск · Мир — каменный замок и лес", "belarus"]
  ];

  function fileFor(code) {
    var base = "";
    if (location.pathname.indexOf("/concepts/") >= 0) base = "../";
    return base + "assets/concepts/hero-" + code + ".jpg";
  }

  function paintWorld(code) {
    var box = document.querySelector("[data-world]");
    if (!box) return;
    var hit = null;
    for (var i = 0; i < STYLES.length; i++) if (STYLES[i][0] === code) hit = STYLES[i];
    var img = box.querySelector("[data-world-img]");
    var cap = box.querySelector("[data-world-cap]");
    if (!hit) { box.setAttribute("hidden", ""); return; }
    if (img) { img.src = fileFor(hit[3]); img.alt = hit[2]; }
    if (cap) cap.textContent = hit[2];
    box.removeAttribute("hidden");
  }

  function paintLabel(code) {
    var box = document.querySelector("[data-scene-label]");
    if (!box) return;
    var hit = null;
    for (var i = 0; i < STYLES.length; i++) if (STYLES[i][0] === code) hit = STYLES[i];
    box.textContent = hit ? hit[2] : "";
  }

  function current() {
    try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  }

  function apply(code) {
    var root = document.documentElement;
    if (code) {
      root.setAttribute("data-style", code);
      try { localStorage.setItem(KEY, code); } catch (e) {}
    } else {
      root.removeAttribute("data-style");
    }
    var sel = document.querySelector("[data-style-switch]");
    if (sel) sel.value = code || "";
    paintLabel(code || "");
    paintWorld(code || "");
  }

  function boot() {
    var sel = document.querySelector("[data-style-switch]");
    if (!sel) return;
    sel.innerHTML = '<option value="">Стиль: авто</option>';
    STYLES.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s[0];
      o.setAttribute("translate", "no");
      o.textContent = s[1];
      sel.appendChild(o);
    });
    var cur = current();
    sel.value = cur;
    if (cur) { document.documentElement.setAttribute("data-style", cur); paintLabel(cur); paintWorld(cur); }
    sel.addEventListener("change", function () { apply(sel.value); });
  }

  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();



