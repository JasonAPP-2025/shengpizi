/* 生僻字速查表 · 页面交互 */
(function () {
  "use strict";

  var VERSION = "5.2026.12.25";
  var Core = window.SPZCore;
  var DATA = window.SPZ_DATA || [];
  var INDEXED = Core.buildIndex(DATA);

  var CATEGORIES = ["全部"];
  DATA.forEach(function (r) {
    if (CATEGORIES.indexOf(r.cat) === -1) CATEGORIES.push(r.cat);
  });

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    q: $("q"),
    clearBtn: $("clearBtn"),
    count: $("count"),
    chips: $("chips"),
    tbody: $("tbody"),
    tbl: $("tbl"),
    empty: $("empty"),
    resetBtn: $("resetBtn"),
    printBtn: $("printBtn"),
    installBtn: $("installBtn")
  };

  var state = { query: "", cat: "全部" };
  var timer = null;

  function renderChips() {
    var counts = Core.countByCategory(INDEXED, state.query);
    var html = CATEGORIES.map(function (cat) {
      var n = cat === "全部" ? 0 : (counts[cat] || 0);
      if (cat === "全部") {
        n = 0;
        Object.keys(counts).forEach(function (k) { n += counts[k]; });
      }
      var pressed = state.cat === cat ? "true" : "false";
      var zero = n === 0 ? " is-zero" : "";
      return '<button type="button" class="chip' + zero + '" role="tab" aria-pressed="' + pressed +
        '" data-cat="' + Core.escapeHtml(cat) + '">' + Core.escapeHtml(cat) +
        '<span class="n">' + n + "</span></button>";
    }).join("");
    el.chips.innerHTML = html;
  }

  function renderRows() {
    var terms = Core.parseTerms(state.query);
    var rows = Core.filterRows(INDEXED, state);

    el.count.innerHTML = "显示 <strong>" + rows.length + "</strong> / " + INDEXED.length + " 条";

    if (!rows.length) {
      el.tbl.hidden = true;
      el.empty.hidden = false;
      el.tbody.innerHTML = "";
      return;
    }
    el.tbl.hidden = false;
    el.empty.hidden = true;

    var html = rows.map(function (r) {
      var len = Array.from(r.word).length;
      var wordCls = len > 2 ? "c-word long" : "c-word";
      return "<tr>" +
        '<td class="c-no">' + r.no + "</td>" +
        '<td class="c-cat"><span class="tag">' + Core.escapeHtml(r.cat) + "</span></td>" +
        '<td class="' + wordCls + '">' + Core.highlight(r.word, terms) + "</td>" +
        '<td class="c-py">' + Core.highlight(r.pinyin, terms) + "</td>" +
        '<td class="c-mean">' + Core.highlight(r.meaning, terms) + "</td>" +
        "</tr>";
    }).join("");
    el.tbody.innerHTML = html;
  }

  function render() {
    el.clearBtn.hidden = state.query.length === 0;
    renderChips();
    renderRows();
  }

  function applyQuery(value) {
    state.query = String(value || "").trim();
    render();
  }

  function clearQuery() {
    el.q.value = "";
    applyQuery("");
    el.q.focus();
  }

  function resetAll() {
    state.cat = "全部";
    el.q.value = "";
    state.query = "";
    render();
    el.q.focus();
  }

  /* 事件绑定 */
  el.q.addEventListener("input", function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { applyQuery(el.q.value); }, 90);
  });

  el.q.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      window.clearTimeout(timer);
      applyQuery(el.q.value);
      e.preventDefault();
    }
  });

  el.clearBtn.addEventListener("click", clearQuery);

  el.chips.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".chip") : null;
    if (!btn) return;
    var cat = btn.getAttribute("data-cat");
    state.cat = (state.cat === cat && cat !== "全部") ? "全部" : cat;
    render();
  });

  el.resetBtn.addEventListener("click", resetAll);

  el.printBtn.addEventListener("click", function () { window.print(); });

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      el.q.focus();
      el.q.select();
    } else if (e.key === "Escape") {
      if (state.query || (el.q.value && el.q.value.length)) {
        clearQuery();
      } else if (state.cat !== "全部") {
        state.cat = "全部";
        render();
      }
    }
  });

  /* PWA：安装提示 */
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    el.installBtn.hidden = false;
  });

  el.installBtn.addEventListener("click", function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (choice) {
      if (choice && choice.outcome === "accepted") el.installBtn.hidden = true;
      deferredPrompt = null;
    });
  });

  window.addEventListener("appinstalled", function () {
    el.installBtn.hidden = true;
    deferredPrompt = null;
  });

  /* PWA：仅回到前台时后台检查更新；发现新版本弹底部横幅，点击「立即更新」才刷新 */
  var updaterState = { reg: null, reloading: false };
  function initUpdate() {
    var banner = $("updateBanner");
    if (!banner || !("serviceWorker" in navigator)) return null;
    var btnUpdate = banner.querySelector(".ub-action");
    var btnClose = banner.querySelector(".ub-close");
    function show() { banner.hidden = false; }
    function hide() { banner.hidden = true; }
    function watchWorker(worker) {
      if (!worker) return;
      function onState() {
        if (worker.state === "installed" && navigator.serviceWorker.controller) show();
      }
      onState();
      worker.addEventListener("statechange", onState);
    }
    function bindRegistration(r) {
      updaterState.reg = r;
      if (r.waiting) show();
      if (r.installing) watchWorker(r.installing);
      r.addEventListener("updatefound", function () { watchWorker(r.installing); });
    }
    function checkForUpdate() {
      var r = updaterState.reg;
      if (!navigator.onLine || !r) return;
      r.update().then(function () { if (r.waiting) show(); }).catch(function () {});
    }
    function applyUpdate() {
      if (updaterState.reloading) return;
      var r = updaterState.reg;
      var worker = r && (r.waiting || r.installing);
      if (!worker) { updaterState.reloading = true; location.reload(); return; }
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (updaterState.reloading) return;
        updaterState.reloading = true;
        location.reload();
      }, { once: true });
      function skip() { worker.postMessage({ type: "SKIP_WAITING" }); }
      if (worker.state === "installed") skip();
      else {
        var onState = function () {
          if (worker.state === "installed") { worker.removeEventListener("statechange", onState); skip(); }
        };
        worker.addEventListener("statechange", onState);
      }
    }
    btnUpdate.addEventListener("click", applyUpdate);
    btnClose.addEventListener("click", hide);
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
        .then(bindRegistration)
        .catch(function (err) {
          if (window.console && console.warn) console.warn("Service Worker 注册失败：", err);
        });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") checkForUpdate();
    });
    return {
      state: function () {
        var r = updaterState.reg;
        return {
          banner: !banner.hidden,
          waiting: !!(r && r.waiting),
          hasController: !!navigator.serviceWorker.controller
        };
      }
    };
  }
  window.__spzUpdater = initUpdate();

  var verEl = $("appVersion");
  if (verEl) verEl.textContent = "v" + VERSION;

  render();
})();
