/* Перевод текстов страницы по словарю.
   Важно: полный проход (с восстановлением) — только при смене языка.
   Для нового контента переводим точечно, без откатов — иначе страница «дёргается». */
(function () {
  var ORIG = new WeakMap();      // текстовый узел -> исходный текст
  var ORIG_ATTR = new WeakMap(); // элемент -> исходные атрибуты
  var ATTRS = ["placeholder", "aria-label", "title", "alt"];
  var current = "ru";
  var dict = null;

  function norm(s) { return (s || "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim(); }

  /* защита: в языках с латиницей не показываем русский текст из словаря */
  /* языки без кириллицы: арабский, персидский, армянский, грузинский, японский/китайский, корейский, все латинские */
  var LATIN_LANGS = { en: 1, de: 1, fr: 1, es: 1, it: 1, pt: 1, tr: 1, mo: 1, uz: 1, zh: 1, ko: 1, ar: 1, fa: 1, hy: 1, ka: 1 };
  var CYR_GUARD = /[А-Яа-яЁё]/;
  function looksBroken(code, val) {
    return !!(LATIN_LANGS[code] && CYR_GUARD.test(val || ""));
  }

  function lookup(map, key) {
    if (map[key] && !(/\{N\}/.test(map[key]) && !/\{N\}/.test(key))) return map[key];
    var numRe = /\d+(?:[ \u00A0.,]\d{3})*/g;
    var tpl = key.replace(numRe, "{N}");
    if (map[tpl]) {
      var nums = key.match(numRe) || [];
      if ((map[tpl].match(/\{N\}/g) || []).length !== nums.length) return null; // шаблон не совпал
      var i = 0;
      var out = map[tpl].replace(/\{N\}/g, function () { return (nums[i++] || "").trim(); });
      if (/\{N\}/.test(out)) return null;
      return out;
    }
    var m = key.match(/^(.*?)([\s\u00A0]*[\d][\d\s.,\u00A0%]*)$/);
    if (m) {
      var base = norm(m[1]);
      if (base && map[base]) return map[base] + " " + m[2].trim();
    }
    return null;
  }

  function acceptable(node) {
    var p = node.parentNode;
    if (!p) return false;
    var tag = p.nodeName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "noscript") return false;
    if (p.closest && (p.closest("[data-style-switch]") || p.closest("[data-lang-switch]"))) return false;
    return !!norm(node.nodeValue);
  }

  function nodesIn(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return acceptable(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    var out = [];
    while (walker.nextNode()) out.push(walker.currentNode);
    return out;
  }

  function translateNode(n) {
    var raw = n.nodeValue;
    var key = norm(raw);
    if (!key) return;
    if (ORIG.has(n) && ORIG.get(n) === raw) return;   // уже переведено — не трогаем
    var tr = lookup(dict, key);
    if (!tr || tr === raw) return;
    if (looksBroken(current, tr)) return;
    if (!ORIG.has(n)) ORIG.set(n, raw);
    var lead = raw.match(/^\s*/)[0];
    var tail = raw.match(/\s*$/)[0];
    var next = lead + tr + tail;
    if (next !== raw) n.nodeValue = next;
  }

  function translateAttrs(scope) {
    var els = scope.querySelectorAll("[placeholder],[aria-label],[title]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var store = ORIG_ATTR.get(el);
      if (!store) { store = {}; ORIG_ATTR.set(el, store); }
      for (var a = 0; a < ATTRS.length; a++) {
        var attr = ATTRS[a];
        var v = el.getAttribute(attr);
        if (!v) continue;
        if (!(attr in store)) store[attr] = v;
        var hit = lookup(dict, norm(store[attr]));
        if (hit && el.getAttribute(attr) !== hit) el.setAttribute(attr, hit);
      }
    }
  }

  function applyTo(root) {
    if (!dict) return;
    nodesIn(root).forEach(translateNode);
    if (root.querySelectorAll) translateAttrs(root);
  }

  function restoreAll() {
    nodesIn(document.body).forEach(function (n) {
      if (ORIG.has(n)) n.nodeValue = ORIG.get(n);
    });
    var els = document.body.querySelectorAll("[placeholder],[aria-label],[title]");
    for (var i = 0; i < els.length; i++) {
      var saved = ORIG_ATTR.get(els[i]);
      if (!saved) continue;
      for (var k in saved) els[i].setAttribute(k, saved[k]);
    }
  }

  /* полный проход — только при смене языка */
  function translate(code) {
    if (!code) {
      code = (document.documentElement.lang || "").toLowerCase() ||
             (function () { try { return localStorage.getItem("gw_lang") || "ru"; } catch (e) { return "ru"; } })();
      if (code === "ro") code = "mo";
    }
    current = code;
    dict = (window.GW_UI || {})[code] || null;
    restoreAll();
    if (dict) applyTo(document.body);
  }

  window.GWApplyDict = translate;
  window.GWRefreshDict = function () { if (dict) applyTo(document.body); };

  /* новый контент (каталог, корзина, модалка) переводим точечно */
  document.addEventListener("DOMContentLoaded", function () {
    /* если язык ещё не применяли — применяем сами */
    if (!dict) {
      var l = (document.documentElement.lang || "").toLowerCase();
      if (!l) { try { l = localStorage.getItem("gw_lang") || "ru"; } catch (e) { l = "ru"; } }
      if (l === "ro") l = "mo";
      if (l && l !== "ru") { try { translate(l); } catch (e) {} }
    }
    if (dict) applyTo(document.body);
    var pending = [];
    var scheduled = false;
    var obs = new MutationObserver(function (muts) {
      if (!dict) return;
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) pending.push(added[j]);
          else if (added[j].nodeType === 3) pending.push(added[j].parentNode);
        }
      }
      if (!pending.length || scheduled) return;
      scheduled = true;
      requestAnimationFrame(function () {
        scheduled = false;
        var list = pending.slice();
        pending.length = 0;
        for (var k = 0; k < list.length; k++) {
          var el = list[k];
          if (!el || !el.isConnected) continue;
          if (el.nodeType === 3) { if (acceptable(el)) translateNode(el); }
          else applyTo(el);
        }
      });
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();






