/* Fireside Chats Band app (test path): shared key + show memory, nav bar, service worker, pull-to-refresh, splash. No secrets live in this file. */
(function () {
  "use strict";
  var KEYN = "fc.app.key.v1", SHOWN = "fc.app.show.v1";
  var BASE = (function () { try { return new URL(".", document.currentScript.src).href; } catch (e) { return ""; } })();
  function g(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function s(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function cleanShow(x) { return String(x || "").trim().slice(0, 80).replace(/[^A-Za-z0-9._\- ]/g, ""); }

  // First open: #k=<key> goes into localStorage and out of the URL.
  (function () {
    var h = location.hash.replace(/^#/, ""); if (!h) return;
    var p; try { p = new URLSearchParams(h); } catch (e) { return; }
    var k = p.get("k"); if (!k) return;
    s(KEYN, k); p.delete("k");
    var rest = p.toString();
    try { history.replaceState(null, "", location.pathname + location.search + (rest ? "#" + rest : "")); } catch (e) {}
  })();

  var app = window.fcApp = {
    key: function () { return g(KEYN); },
    setKey: function (k) { s(KEYN, String(k || "").trim()); },
    forgetKey: function () { s(KEYN, ""); },
    show: function () {
      var q = ""; try { q = cleanShow(new URLSearchParams(location.search).get("show")); } catch (e) {}
      if (q) { s(SHOWN, q); return q; }
      return g(SHOWN);
    },
    setShow: function (v) { s(SHOWN, cleanShow(v)); },
    resolvedShow: function () { var v = app.show(); return window.fcResolveShow ? window.fcResolveShow(v) : (v || "auto"); },
    mountKeyForm: function (host, msg) {
      if (host.querySelector(".fckeyform")) return;
      var f = document.createElement("form"); f.className = "fckeyform";
      f.innerHTML = '<div class="fckeymsg"></div><input type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste the band key" aria-label="Band key"><button type="submit">Save key</button>';
      f.querySelector(".fckeymsg").textContent = msg || "";
      f.addEventListener("submit", function (e) { e.preventDefault(); var v = f.querySelector("input").value.trim(); if (!v) return; app.setKey(v); location.reload(); });
      host.appendChild(f);
    },
    splashWhen: function (pred, maxMs) {
      var t0 = Date.now();
      (function tick() {
        var ok = false; try { ok = pred(); } catch (e) {}
        if ((ok && Date.now() - t0 > 350) || Date.now() - t0 > (maxMs || 7000)) { var el = document.getElementById("fcsplash"); if (el) { el.className = "gone"; setTimeout(function () { el.remove(); }, 400); } return; }
        setTimeout(tick, 80);
      })();
    },
    pullToRefresh: function (fn) {
      var ind = document.createElement("div"); ind.id = "fcptr"; ind.textContent = "Release to refresh"; document.body.appendChild(ind);
      var y0 = null, dy = 0;
      document.addEventListener("touchstart", function (e) { y0 = (window.scrollY <= 0 && e.touches.length === 1) ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
      document.addEventListener("touchmove", function (e) { if (y0 == null) return; dy = e.touches[0].clientY - y0; ind.className = dy > 80 ? "on" : ""; }, { passive: true });
      document.addEventListener("touchend", function () { if (y0 != null && dy > 80) fn(); y0 = null; dy = 0; ind.className = ""; }, { passive: true });
    },
    toast: function (msg, onTap) {
      var t = document.getElementById("fctoast") || document.createElement("div"); t.id = "fctoast"; t.textContent = msg; if (!t.parentNode) document.body.appendChild(t);
      t.onclick = function () { t.remove(); if (onTap) onTap(); };
    }
  };

  // ---- service worker (scope = this app folder only) ----
  var reloading = false;
  if ("serviceWorker" in navigator && BASE) {
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (reloading || !app._hadController) return; reloading = true; location.reload(); });
    app._hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE }).then(function (reg) {
      function ready(w) { app.toast("New version ready. Tap to update.", function () { w.postMessage("SKIP_WAITING"); }); }
      if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) ready(w); });
      });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") reg.update().catch(function () {}); });
    }).catch(function () {});
  }

  // ---- install prompt (Android/desktop Chrome; iPhone uses Share > Add to Home Screen) ----
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; var b = document.getElementById("fcn-inst"); if (b) b.hidden = false; });

  // ---- nav bar ----
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.body, page = b.getAttribute("data-fc-page") || "";
    b.classList.add("fc-app", "fc-" + page);
    if (b.getAttribute("data-fc-nav") === "0") return;
    var nav = document.createElement("nav"); nav.className = "fcnav";
    var auto = !app.show();
    nav.innerHTML = (page === "launcher" ? "" : '<a href="' + (BASE || "../") + '" id="fcn-home">&lsaquo; Home</a>') +
      '<button type="button" class="chip" id="fcn-show"></button><span class="sp"></span><span class="off" id="fcn-off" hidden>Offline</span>' +
      '<button type="button" class="inst" id="fcn-inst" hidden>Install</button>';
    b.insertBefore(nav, b.firstChild);
    var chip = document.getElementById("fcn-show");
    chip.textContent = "Show: " + app.resolvedShow() + (auto ? " (auto)" : "");
    chip.addEventListener("click", function () {
      var v = window.prompt("Show name. Leave blank to follow tonight's show automatically.", app.show());
      if (v === null) return; app.setShow(v); location.href = location.pathname;
    });
    var off = document.getElementById("fcn-off");
    function net() { off.hidden = navigator.onLine !== false; }
    window.addEventListener("online", net); window.addEventListener("offline", net); net();
    var inst = document.getElementById("fcn-inst"); inst.hidden = !deferred;
    inst.addEventListener("click", function () { if (deferred) { deferred.prompt(); deferred = null; inst.hidden = true; } });
  });
})();
