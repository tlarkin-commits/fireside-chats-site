/* PREVIEW COPY (same as /clips/hub.js). Funnel layout (Dec 13, 2026): one card -> fire burn -> email ask -> confirmation + Follow; rest under More fun stuff.
   Fireside Chats show-night hub (/clips and /live).
   Sends fan entries to the band's "Fireside Chats fan entries" Google Form. */
(function () {
  "use strict";

  var FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdDR0Jv7Jva0HZbnSauQQSZjlvZyTYTA5w4pmDsG-Bfzjb8GQ/formResponse";
  var FIELDS = {
    email: "entry.347155915",
    name: "entry.1540328997",
    song: "entry.1491332153",
    show: "entry.194698200",
    type: "entry.1201806802",
    page: "entry.1366739147"
  };
  // Apps Script web app /exec URL (uploads + signup follow-up email).
  // Leave as the placeholder until the script is deployed; uploads then show "opening soon".
  // UPLOAD_ENDPOINT is set in index.html (window.FC_UPLOAD_ENDPOINT) so every script sees it.

  var LS_FAN = "fc_fan";          // {email, name} once joined
  var LS_UNLOCK = "fc_loot_unlocked";

  function clean(s, max) {
    return String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max || 200);
  }

  var params = new URLSearchParams(location.search);
  var SHOW = window.fcResolveShow ? window.fcResolveShow(params.get("show")) : (clean(params.get("show"), 80).replace(/[^A-Za-z0-9._\- ]/g, "") || "general");

  function store(kind) {
    try { return window[kind]; } catch (e) { return null; }
  }
  function getJSON(kind, key) {
    var s = store(kind); if (!s) return null;
    try { return JSON.parse(s.getItem(key) || "null"); } catch (e) { return null; }
  }
  function setJSON(kind, key, val) {
    var s = store(kind); if (!s) return;
    try { s.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function endpointReady() {
    return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(window.FC_UPLOAD_ENDPOINT);
  }

  function callScript(payload) {
    return fetch(window.FC_UPLOAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }).then(function (r) { return r.json(); });
  }

  // Form posts are fire-and-forget (no-cors). When the phone has no signal the fetch rejects,
  // so those rows wait in a small outbox and go out when the connection is back.
  var OUTBOX = "fc_outbox";
  function outboxGet() { var a = getJSON("localStorage", OUTBOX); return Array.isArray(a) ? a : []; }
  function outboxPut(a) { setJSON("localStorage", OUTBOX, a.slice(-100)); }
  function formPost(url, bodyStr, queueable) {
    try {
      return fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: bodyStr,
        keepalive: true
      }).catch(function () {
        if (queueable) { var q = outboxGet(); q.push({ u: url, b: bodyStr }); outboxPut(q); }
      });
    } catch (e) {
      if (queueable) { var q2 = outboxGet(); q2.push({ u: url, b: bodyStr }); outboxPut(q2); }
      return Promise.resolve();
    }
  }
  var flushing = false;
  function flushOutbox() {
    if (flushing) return;
    var q = outboxGet();
    if (!q.length || navigator.onLine === false) return;
    flushing = true;
    outboxPut([]);
    q.reduce(function (chain, it) {
      return chain.then(function () { return formPost(it.u, it.b, true); });
    }, Promise.resolve()).then(function () { flushing = false; }, function () { flushing = false; });
  }
  window.FC_formPost = formPost;
  window.addEventListener("online", flushOutbox);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) flushOutbox(); });
  setInterval(flushOutbox, 20000);
  setTimeout(flushOutbox, 1500);

  function send(type, data) {
    var body = new URLSearchParams();
    body.set(FIELDS.type, type);
    body.set(FIELDS.show, SHOW);
    body.set(FIELDS.page, location.pathname);
    ["email", "name", "song"].forEach(function (k) {
      if (data && data[k]) body.set(FIELDS[k], data[k]);
    });
    return formPost(FORM_URL, body.toString(), type !== "scan");
  }

  // ---- scan ping, once per session per show ----
  (function scanPing() {
    var key = "fc_scan_" + SHOW;
    var ss = store("sessionStorage");
    try { if (ss && ss.getItem(key)) return; } catch (e) {}
    try { if (ss) ss.setItem(key, "1"); } catch (e) {}
    send("scan");
  })();

  // ---- show label ----
  var SHOW_NAMES = { "shamrock-2026-12-12": "Live from The Shamrock" };
  var label = document.getElementById("show-label");
  if (label && SHOW_NAMES[SHOW]) label.textContent = " · " + SHOW_NAMES[SHOW];

  // ---- 1. Join the crew ----
  var joinWrap = document.getElementById("join-form-wrap");
  var joinForm = document.getElementById("join-form");
  var joinMsg = document.getElementById("join-msg");
  var loot = document.getElementById("loot");

  function fan() { return getJSON("localStorage", LS_FAN) || {}; }
  function unlocked() {
    var ls = store("localStorage");
    try { return !!(ls && ls.getItem(LS_UNLOCK)); } catch (e) { return false; }
  }
  function showLoot() {
    joinWrap.hidden = true;
    loot.hidden = false;
    var n = fan().name;
    document.getElementById("loot-hello").textContent = n ? "You're in, " + n + ". Here's your loot." : "You're in. Here's your loot.";
  }
  if (unlocked()) showLoot();

  // Sends a signup (used by the join card and the post-burn email ask). Returns false if the email is bad.
  function submitJoin(email, name, msgEl, emailEl) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msgEl.className = "msg err";
      msgEl.textContent = "That email looks a little off. Mind checking it?";
      if (emailEl) emailEl.focus();
      return false;
    }
    if (endpointReady()) {
      // The script logs the entry row and (once Tom approves) sends the reward email.
      // If the script can't be reached, fall back to posting the row straight to the form.
      callScript({ action: "entry", email: email, name: name, show: SHOW, page: location.pathname })
        .then(function (res) { if (!res || !res.ok || res.logged === false && !res.stopped) send("entry", { email: email, name: name }); })
        .catch(function () { send("entry", { email: email, name: name }); });
    } else {
      send("entry", { email: email, name: name });
    }
    setJSON("localStorage", LS_FAN, { email: email, name: name });
    var ls = store("localStorage");
    try { if (ls) ls.setItem(LS_UNLOCK, "1"); } catch (e2) {}
    showLoot();
    showAfterLoot();
    return true;
  }

  joinForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (joinForm.website && joinForm.website.value) return; // bot trap
    var email = clean(document.getElementById("join-email").value, 120);
    var name = clean(document.getElementById("join-name").value, 80);
    if (submitJoin(email, name, joinMsg, document.getElementById("join-email"))) {
      loot.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // ---- the one card: pick -> email ask -> confirmation + Follow ----
  function $(id) { return document.getElementById(id); }
  var actPick = $("act-pick"), actAsk = $("act-ask"), actDone = $("act-done");
  var afterForm = $("after-form"), afterMsg = $("after-msg"), afterLoot = $("after-loot"), afterSkip = $("after-skip");
  var LS_ASK_DONE = "fc_after_ask_done", LS_IG2 = "fc_ig_handle";
  var KIND_H = { request: "Your request is in.", shout: "Your shout-out is in.", pic: "Your pic is in." };
  var curKind = "request";
  function askDone() {
    var ls = store("localStorage");
    try { return !!(ls && ls.getItem(LS_ASK_DONE)); } catch (e) { return false; }
  }
  function cleanIgH(v) { return String(v || "").replace(/\s+/g, "").replace(/^@+/, "").replace(/[^A-Za-z0-9._]/g, "").slice(0, 30); }
  function view(state) {
    if (!actPick) return;
    actPick.hidden = state !== "pick"; actAsk.hidden = state !== "ask"; actDone.hidden = state !== "done";
    var fs = $("act-fire"); if (fs) fs.hidden = state !== "fire";
    var gl = $("getlist-wrap"); if (gl) gl.hidden = state !== "pick";
    var card = $("act");
    if (card && state !== "pick" && state !== "fire" && !(state === "ask" && curKind === "request")) setTimeout(function () { try { card.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 30);
  }
  function galleryHref() { return "/gallery/?show=" + encodeURIComponent(SHOW); }
  function goAsk(kind) {
    curKind = kind;
    $("ask-h").textContent = kind === "list" ? "Get on the list." : (KIND_H[kind] || KIND_H.request);
    $("ask-sub").textContent = kind === "list" ? "Drop your email and we'll keep you posted on the next show." : "Want tonight's photos? Drop your email.";
    afterSkip.textContent = kind === "list" ? "Back" : "No thanks";
    afterMsg.className = "msg"; afterMsg.textContent = "";
    var ig = $("after-ig"); try { var sv = localStorage.getItem(LS_IG2); if (ig && sv && !ig.value) ig.value = cleanIgH(sv); } catch (e) {}
    view("ask");
  }
  function goDone(kind, joinedNow) {
    var f = fan(), n = f.name && f.name.charAt(0) !== "@" ? f.name : "";
    var isJoined = unlocked();
    var h = $("done-h"), sub = $("done-sub");
    if (joinedNow) { h.textContent = n ? "You're in, " + n + "." : "You're in."; sub.textContent = "Welcome to the crew. Follow us on Instagram so you don't miss the next one."; }
    else if (kind === "list") { h.textContent = "You're on the list."; sub.textContent = "Follow us on Instagram so you don't miss the next one."; }
    else { h.textContent = KIND_H[kind] || KIND_H.request; sub.textContent = "Follow us on Instagram so you don't miss the next one."; }
    afterLoot.hidden = !isJoined;
    var hello = $("after-hello"); if (hello) hello.textContent = n ? "Here's your loot, " + n + "." : "Here's your loot.";
    var pl = $("done-photos"); if (pl) pl.href = galleryHref();
    view("done");
  }
  function showAfterLoot() {
    // called after any successful signup (this card or the join card under More)
    if (actAsk && !actAsk.hidden) goDone(curKind, true);
    else if (afterLoot) { afterLoot.hidden = !unlocked(); }
  }
  function sent(kind) {
    if (!actPick) return;
    curKind = kind;
    if (unlocked() || askDone()) goDone(kind); else goAsk(kind);
  }
  // Song request: burn the slip in the card right away (same fire as before), then the email ask / confirmation.
  function requestFire(song) {
    if (!actPick || !$("act-fire")) { sent("request"); return; }
    curKind = "request";
    view("fire");
    var card = $("act");
    if (card) setTimeout(function () { try { card.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 30);
    var fm = $("fire-msg"); if (fm) { fm.className = "msg"; fm.textContent = ""; }
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    var fired = false;
    var next = function () { if (fired) return; fired = true; document.removeEventListener("fc:burn-done", next); sent("request"); };
    document.addEventListener("fc:burn-done", next);
    setTimeout(next, 6000);   // safety net if the fire can't animate
    if (window.FC_burnRequest) window.FC_burnRequest(song, fm || $("request-msg"));
    else next();
  }
  document.addEventListener("fc:sent", function (e) {
    var kind = (e.detail && e.detail.kind) || "request";
    if (kind === "pic") setTimeout(function () { sent(kind); }, 1100); else sent(kind);
  });
  if (afterForm) afterForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (afterForm.website && afterForm.website.value) return;
    var emailEl = $("after-email");
    var email = clean(emailEl.value, 120);
    var ig = cleanIgH($("after-ig").value);
    var nm = $("song-name");
    var name = ig ? "@" + ig : (nm ? clean(nm.value, 40) : "");
    if (ig) { try { localStorage.setItem(LS_IG2, ig); } catch (e2) {} var up = $("up-ig"); if (up && !up.value) up.value = ig; }
    submitJoin(email, name, afterMsg, emailEl);
  });
  if (afterSkip) afterSkip.addEventListener("click", function () {
    if (curKind === "list") { view("pick"); return; }
    var ls = store("localStorage");
    try { if (ls) ls.setItem(LS_ASK_DONE, "1"); } catch (e) {}
    goDone(curKind);
  });
  var again = $("act-again");
  if (again) again.addEventListener("click", function () { view("pick"); });
  var gl = $("get-list");
  if (gl) gl.addEventListener("click", function (e) {
    e.preventDefault();
    if (unlocked()) goDone("list"); else goAsk("list");
    setTimeout(function () { var em = $("after-email"); if (em) try { em.focus({ preventScroll: true }); } catch (e3) {} }, 400);
  });

  // ---- tabs ----
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  function selectTab(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false");
      x.tabIndex = on ? 0 : -1;
      var p = $(x.getAttribute("data-panel")); if (p) p.hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length], true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); selectTab(tabs[(i + tabs.length - 1) % tabs.length], true); }
    });
  });
  if (tabs.length) selectTab(tabs[0]);

  // ---- More fun stuff: open it when something inside is linked to, and re-measure the fire when it opens ----
  var more = $("more");
  function openMoreFor(id) {
    var t = id && document.getElementById(id);
    if (!t || !more || !more.contains(t)) return false;
    more.open = true;
    setTimeout(function () {
      t.scrollIntoView({ behavior: "smooth", block: "start" });
      var em = id === "join" ? $("join-email") : null;
      if (em) setTimeout(function () { try { em.focus({ preventScroll: true }); } catch (e) {} }, 500);
    }, 60);
    return true;
  }
  if (more) {
    more.addEventListener("toggle", function () { try { window.dispatchEvent(new Event("resize")); } catch (e) {} });
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a || a.id === "get-list") return;
      if (openMoreFor(a.getAttribute("href").slice(1))) e.preventDefault();
    });
    if (location.hash) openMoreFor(location.hash.slice(1));
  }

  // ---- 2. Request a song ----
  var pick = document.getElementById("song-pick");
  (window.FIRESIDE_SONGS || []).forEach(function (s) {
    var o = document.createElement("option"); o.value = s;
    var art = window.firesideArtist ? window.firesideArtist(s) : "";
    o.textContent = art ? s + " \u2013 " + art : s;   // value stays the bare title, so stored requests are unchanged
    pick.appendChild(o);
  });
  var other = document.getElementById("song-other");
  var otherWrap = document.getElementById("song-other-wrap");
  var WRITE_IN = "__writein__";
  if (pick) {
    var wo = document.createElement("option"); wo.value = WRITE_IN; wo.textContent = "Something else\u2026";
    pick.appendChild(wo);
  }
  function syncWriteIn(focus) {
    var on = pick.value === WRITE_IN;
    if (otherWrap) otherWrap.hidden = !on;
    if (!on) other.value = "";
    if (on && focus) other.focus();
  }
  pick.addEventListener("change", function () { syncWriteIn(true); });
  function writeInText() { return clean(other.value, 80).replace(/\s+/g, " ").trim(); }

  var reqForm = document.getElementById("request-form");
  var reqMsg = document.getElementById("request-msg");
  var lastReqAt = 0;
  reqForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (reqForm.website && reqForm.website.value) return;
    var song = pick.value === WRITE_IN ? writeInText() : clean(pick.value, 120);
    if (!song && Date.now() - lastReqAt < 4000) return;   // double-tap right after a send: keep the fire going, no error
    if (!song) {
      reqMsg.className = "msg err";
      reqMsg.textContent = pick.value === WRITE_IN ? "Write in your song first." : "Pick a song first.";
      return;
    }
    var f = fan();
    var nmEl = document.getElementById("song-name");
    var reqName = (nmEl && clean(nmEl.value, 40)) || f.name || "";
    lastReqAt = Date.now();
    send("request", { song: song, email: f.email || "", name: reqName });
    reqMsg.className = "msg";
    reqMsg.textContent = "";
    pick.value = ""; other.value = "";
    if (otherWrap) otherWrap.hidden = true;
    requestFire(song);
  });

  // ---- Shout-outs (no email needed). Logged to the Sheet as type "shoutout":
  //      name column = who it's for, song column = "Occasion: note". Uses the same hidden-form path as requests.
  var shoutForm = document.getElementById("shout-form");
  if (shoutForm) {
    var shoutNote = document.getElementById("shout-note");
    var shoutCount = document.getElementById("shout-count");
    var shoutMsg = document.getElementById("shout-msg");
    var lastShoutKey = "", lastShoutAt = 0;
    shoutNote.addEventListener("input", function () { shoutCount.textContent = String(shoutNote.value.length); });
    document.getElementById("shout-name").addEventListener("input", function () { if (shoutMsg.className.indexOf("err") !== -1) { shoutMsg.className = "msg"; shoutMsg.textContent = ""; } });
    shoutForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (shoutForm.website && shoutForm.website.value) return;
      var who = clean(document.getElementById("shout-name").value, 40);
      var occasion = clean(document.getElementById("shout-occasion").value, 30) || "Other";
      var note = clean(shoutNote.value, 120);
      if (!who && Date.now() - lastShoutAt < 4000) return;   // double-tap right after a send: keep the success message
      if (!who) {
        shoutMsg.className = "msg err";
        shoutMsg.textContent = "Who's it for? Even a first name will do.";
        document.getElementById("shout-name").focus();
        return;
      }
      var shoutKey = who + "|" + occasion + "|" + note;
      if (shoutKey === lastShoutKey && Date.now() - lastShoutAt < 4000) return;   // same shout-out tapped twice
      lastShoutKey = shoutKey; lastShoutAt = Date.now();
      send("shoutout", { name: who, song: occasion + (note ? ": " + note : "") });
      shoutForm.reset();
      shoutCount.textContent = "0";
      shoutMsg.className = "msg ok";
      shoutMsg.textContent = "Got it. We'll try to give " + who + " a shout from the stage.";
      document.dispatchEvent(new CustomEvent("fc:sent", { detail: { kind: "shout" } }));
    });
  }

  // ---- 5. Next shows (from the site's gig list) ----
  var list = document.getElementById("show-list");
  var gigs = (window.FIRESIDE_GIGS || []).slice();
  var now = new Date();
  var today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  var upcoming = gigs.filter(function (g) { return g.date >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  if (!upcoming.length) {
    list.innerHTML = '<p class="blurb" style="margin:0">Nothing on the books yet. Follow us on Instagram and you\'ll hear first.</p>';
  } else {
    list.innerHTML = upcoming.map(function (g, i) {
      var d = new Date(g.date + "T12:00:00");
      var when = DAY[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate();
      var meta = [when, g.time].filter(Boolean).join(" · ");
      var addr = g.address ? "<p>" + esc(g.address) + "</p>" : "";
      return '<article class="show' + (i === 0 ? " next" : "") + '">' +
        '<div class="date"><span class="m">' + MON[d.getMonth()] + '</span><span class="d">' + d.getDate() + '</span></div>' +
        '<div>' + (g.title ? "<h3><small>" + esc(g.title) + "</small>" + esc(g.venue) + "</h3>" : "<h3>" + esc(g.venue) + "</h3>") +
        "<p>" + esc(meta) + "</p>" + addr + "</div></article>";
    }).join("");
  }
})();

/* ================= 3. Built-in uploader ================= */
(function uploader() {
  "use strict";
  var input = document.getElementById("file-input");
  if (!input) return;
  var list = document.getElementById("upload-list");
  var msg = document.getElementById("upload-msg");
  var soon = document.getElementById("upload-soon");
  var label = document.getElementById("pick-label");
  var hint = document.getElementById("upload-hint");

  var CHUNK = 8 * 1024 * 1024;               // 8 MB = 32 x 256 KB (Drive requires 256 KB multiples)
  var MAX_FILE = 2 * 1024 * 1024 * 1024;     // ~2 GB
  var MAX_FILES = 20;
  var RETRIES = 4;

  var params = new URLSearchParams(location.search);
  var SHOW = window.fcResolveShow ? window.fcResolveShow(params.get("show")) : (String(params.get("show") || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80).replace(/[^A-Za-z0-9._\- ]/g, "") || "general");

  function ready() { return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(window.FC_UPLOAD_ENDPOINT); }

  if (!ready()) {
    soon.hidden = false;
    input.disabled = true;
    label.setAttribute("aria-disabled", "true");
    label.style.opacity = ".55";
    label.style.pointerEvents = "none";
    hint.hidden = true;
  }

  // Instagram handle: strip leading @ signs and all spaces, keep only handle characters.
  function cleanIg(v) {
    return String(v || "").replace(/\s+/g, "").replace(/^@+/, "").replace(/[^A-Za-z0-9._]/g, "").slice(0, 30);
  }
  var igInput = document.getElementById("up-ig");
  var LS_IG = "fc_ig_handle";
  function igHandle() { return igInput ? cleanIg(igInput.value) : ""; }
  if (igInput) {
    try { var savedIg = localStorage.getItem(LS_IG); if (savedIg) igInput.value = cleanIg(savedIg); } catch (e) {}
    igInput.addEventListener("blur", function () { igInput.value = cleanIg(igInput.value); });
    igInput.addEventListener("change", function () {
      var h = cleanIg(igInput.value);
      try { if (h) localStorage.setItem(LS_IG, h); else localStorage.removeItem(LS_IG); } catch (e) {}
    });
  }

  // ---- "I'm on the crew tonight" (guest photographer) ----
  var FORM_URL2 = "https://docs.google.com/forms/d/e/1FAIpQLSdDR0Jv7Jva0HZbnSauQQSZjlvZyTYTA5w4pmDsG-Bfzjb8GQ/formResponse";
  var FIELDS2 = { name: "entry.1540328997", show: "entry.194698200", type: "entry.1201806802", page: "entry.1366739147" };
  var photog = document.getElementById("up-photog");
  var photogMsg = document.getElementById("photog-msg");
  var igField = igInput ? igInput.closest(".ig-field") : null;
  var igOpt = document.getElementById("ig-opt");
  var LS_PHOTOG = "fc_photog";
  var pendingFiles = null;
  function logPhotographer(handle) {
    var key = "fc_photog_logged_" + SHOW + "_" + handle.toLowerCase();
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (e) {}
    var body = new URLSearchParams();
    body.set(FIELDS2.type, "photographer");
    body.set(FIELDS2.show, SHOW);
    body.set(FIELDS2.page, location.pathname);
    body.set(FIELDS2.name, "@" + handle);
    if (window.FC_formPost) window.FC_formPost(FORM_URL2, body.toString(), true);
  }
  function crewState() {
    var on = !!(photog && photog.checked);
    if (igField) igField.classList.toggle("need", on && !igHandle());
    if (igOpt) igOpt.textContent = on ? "(required for crew credit)" : "(optional, so we can tag you)";
    if (igInput) igInput.required = on;
    if (!photogMsg) return;
    if (!on) { photogMsg.className = "msg"; photogMsg.textContent = ""; return; }
    if (igHandle()) {
      photogMsg.className = "msg ok";
      photogMsg.textContent = "You're on the crew. We'll credit @" + igHandle() + " when we post your stuff.";
    } else {
      photogMsg.className = "msg err";
      photogMsg.textContent = "Add your Instagram @ below so we know who to credit.";
    }
  }
  function crewCommit() {
    crewState();
    if (photog && photog.checked && igHandle()) {
      logPhotographer(igHandle());
      if (pendingFiles) { var pf = pendingFiles; pendingFiles = null; acceptFiles(pf); }
    }
  }
  if (photog) {
    try { if (localStorage.getItem(LS_PHOTOG) === "1") photog.checked = true; } catch (e) {}
    photog.addEventListener("change", function () {
      try { localStorage.setItem(LS_PHOTOG, photog.checked ? "1" : "0"); } catch (e) {}
      crewState();
      if (photog.checked && !igHandle() && igInput) igInput.focus();
      crewCommit();
    });
    if (igInput) {
      igInput.addEventListener("input", crewState);
      igInput.addEventListener("change", crewCommit);
      igInput.addEventListener("blur", crewCommit);
    }
    crewState();
  }

  function fanInfo() {
    var f = {};
    try { f = JSON.parse(localStorage.getItem("fc_fan") || "{}") || {}; } catch (e) {}
    var n = document.getElementById("up-name"), em = document.getElementById("up-email");
    var base = (n && n.value.trim()) || f.name || "";
    var ig = igHandle();
    // Until the backend update is deployed it ignores igHandle, so the handle also rides
    // along in fanName, which the current backend already writes to the Sheet and Drive.
    var fanName = ig ? (base ? base + " (@" + ig + ")" : "@" + ig) : base;
    return {
      fanName: fanName,
      email: (em && em.value.trim()) || f.email || "",
      igHandle: ig
    };
  }
  // prefill optional fields from saved fan info
  try {
    var saved = JSON.parse(localStorage.getItem("fc_fan") || "{}") || {};
    if (saved.name) document.getElementById("up-name").value = saved.name;
    if (saved.email) document.getElementById("up-email").value = saved.email;
  } catch (e) {}

  function fmtSize(b) {
    if (b >= 1024 * 1024 * 1024) return (b / 1024 / 1024 / 1024).toFixed(2) + " GB";
    if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + " MB";
    return Math.max(1, Math.round(b / 1024)) + " KB";
  }

  function call(payload) {
    return fetch(window.FC_UPLOAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }).then(function (r) {
      if (!r.ok) throw new Error("Network error (" + r.status + ")");
      return r.json();
    });
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result);
        resolve(s.slice(s.indexOf(",") + 1));
      };
      fr.onerror = function () { reject(new Error("Could not read the file.")); };
      fr.readAsDataURL(blob);
    });
  }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var queue = [];
  var active = false;
  var totalAdded = 0;
  var batchDone = 0;
  var lastFileId = "";
  var skipNote = "";
  function friendly(err) {
    var m = (err && err.message) || "";
    if (!m) return "Something went wrong.";
    if (/failed to fetch|load failed|networkerror|network error|not valid json|unexpected token|unexpected end/i.test(m)) return "Couldn't reach the server. Tap Try again.";
    return m;
  }

  function addRow(item) {
    var li = document.createElement("li");
    li.className = "up";
    li.innerHTML = '<div class="up-row"><span class="up-name"></span><span class="up-state">Waiting</span></div>' +
      '<div class="bar"><i></i></div>';
    li.querySelector(".up-name").textContent = item.file.name + " · " + fmtSize(item.file.size);
    list.appendChild(li);
    item.el = li;
  }
  function setState(item, text, pct, cls) {
    item.el.classList.remove("done", "error");
    if (cls) item.el.classList.add(cls);
    item.el.querySelector(".up-state").textContent = text;
    if (pct != null) item.el.querySelector(".bar i").style.width = Math.max(0, Math.min(100, pct)) + "%";
  }


  /* ---- FCB-30: direct-to-Drive path ----
     The Apps Script only opens a Drive resumable session (resumable_start). The phone then PUTs 8 MB chunks
     straight to Google's upload server, so the bytes skip the script and the base64 step entirely.
     If anything about the direct path fails, the same file falls back to the relay path above
     (start/chunk/status), resuming from wherever Drive got to, so the fan never has to do anything. */
  var DIRECT_OFF = false;            // flips on after a CORS/network failure; the rest of this visit uses the relay
  var DEBUG = /(?:^|[?&])debug=1(?:&|$)/.test(location.search);

  function putChunk(item, from, to) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open("PUT", item.uploadUrl, true);
      xhr.setRequestHeader("Content-Range", "bytes " + from + "-" + (to - 1) + "/" + item.file.size);
      xhr.timeout = 120000;
      xhr.upload.onprogress = function (e) {
        if (!e.lengthComputable) return;
        var pct = ((from + e.loaded) / item.file.size) * 100;
        setState(item, Math.round(pct) + "%", pct);
      };
      xhr.onload = function () {
        var st = xhr.status;
        if (st === 308) {
          item.sawDrive = true;
          var rg = null; try { rg = xhr.getResponseHeader("Range"); } catch (e) {}
          var m = rg && /bytes=0-(\d+)/.exec(rg);
          resolve({ ok: true, done: false, received: m ? Number(m[1]) + 1 : to });
          return;
        }
        if (st === 200 || st === 201) {
          item.sawDrive = true;
          var j = {}; try { j = JSON.parse(xhr.responseText || "{}"); } catch (e) {}
          resolve({ ok: true, done: true, fileId: j.id || "", received: item.file.size });
          return;
        }
        var err = new Error("Drive said " + st);
        err.status = st;
        if (st === 404 || st === 410) err.expired = true;
        reject(err);
      };
      xhr.onerror = function () { var e = new Error("Couldn't reach Google Drive."); e.network = true; reject(e); };
      xhr.ontimeout = function () { var e = new Error("Upload timed out."); e.network = true; reject(e); };
      xhr.send(item.file.slice(from, to));
    });
  }

  async function uploadDirect(item) {
    var file = item.file;
    if (!item.uploadUrl) {
      var who = fanInfo();
      setState(item, "Starting…", 0);
      var st = await call({ action: "resumable_start", origin: location.origin, name: file.name, size: file.size, mime: file.type || "", show: SHOW, fanName: who.fanName, email: who.email, igHandle: who.igHandle });
      if (!st.ok || !st.uploadUrl) {
        var e0 = new Error(st.error || "Direct upload isn't available.");
        if (st.fatal) e0.fatal = true;          // bad file type/size: the relay would say the same thing
        throw e0;
      }
      item.uploadId = st.uploadId; item.uploadUrl = st.uploadUrl; item.offset = 0;
    }
    while (true) {
      if (item.offset >= file.size) {
        // Every byte is up but Drive's final answer got lost: ask the script (it asks Drive server-side).
        var cs = await call({ action: "status", uploadId: item.uploadId });
        if (cs.ok && cs.done && cs.fileId) return cs;
        if (cs.ok && typeof cs.received === "number" && cs.received < file.size) { item.offset = cs.received; continue; }
        throw new Error("Upload didn't finish. Please try again.");
      }
      var end = Math.min(item.offset + CHUNK, file.size);
      var attempt = 0, res = null;
      while (true) {
        try { res = await putChunk(item, item.offset, end); break; }
        catch (err) {
          if (err.expired) { item.uploadUrl = null; item.uploadId = null; item.offset = 0; item.restarts = (item.restarts || 0) + 1; if (item.restarts > 1) throw err; return uploadDirect(item); }
          if (err.network && !item.sawDrive) { err.cors = true; throw err; }   // never got a word from Drive: CORS or blocked, use the relay
          attempt++;
          if (attempt > RETRIES) throw err;
          setState(item, "Retrying…", (item.offset / file.size) * 100);
          await wait(1000 * Math.pow(2, attempt - 1));
          // Resync with what Drive really has before resending (the script asks Drive for us).
          try {
            var s2 = await call({ action: "status", uploadId: item.uploadId });
            if (s2.ok && s2.done && s2.fileId) return s2;
            if (s2.ok && typeof s2.received === "number") { item.offset = s2.received; end = Math.min(item.offset + CHUNK, file.size); }
            else if (s2.expired) { item.uploadUrl = null; item.uploadId = null; item.offset = 0; return uploadDirect(item); }
          } catch (e2) {}
        }
      }
      if (res.done) {
        if (res.fileId) return res;
        item.offset = file.size;              // finished but no id in the body: the status call above confirms it
        continue;
      }
      if (!(res.received > item.offset)) throw new Error("Drive didn't confirm that part of the upload.");
      item.offset = res.received;
      setState(item, Math.round((item.offset / file.size) * 100) + "%", (item.offset / file.size) * 100);
    }
  }

  async function uploadOne(item) {
    var t0 = Date.now();
    if (!item.mode) item.mode = DIRECT_OFF ? "relay" : "direct";
    var res;
    if (item.mode === "direct") {
      try { res = await uploadDirect(item); }
      catch (err) {
        if (err && err.fatal) throw err;
        if (err && err.cors) DIRECT_OFF = true;
        item.mode = "relay";
        item.uploadUrl = null;
        // item.uploadId still points at the same Drive session, so the relay resumes it via status.
        if (DEBUG) console.warn("[uploads] direct path failed, using relay:", err && err.message);
      }
    }
    if (!res) res = await uploadRelay(item);
    if (DEBUG) {
      var secs = (Date.now() - t0) / 1000;
      var line = document.createElement("p");
      line.className = "up-debug";
      line.style.cssText = "margin:4px 0 0;font-size:.78rem;color:#bfae9f";
      line.textContent = item.mode + " · " + secs.toFixed(1) + " s · " + (item.file.size / 1048576 / secs).toFixed(2) + " MB/s";
      item.el.appendChild(line);
      console.log("[uploads]", JSON.stringify({ file: item.file.name, mb: +(item.file.size / 1048576).toFixed(1), mode: item.mode, seconds: +secs.toFixed(1) }));
    }
    return res;
  }

  async function uploadRelay(item) {
    var file = item.file;
    var who = fanInfo();
    setState(item, "Starting…", 0);
    if (!item.uploadId) {
      var st = await call({ action: "start", name: file.name, size: file.size, mime: file.type || "", show: SHOW, fanName: who.fanName, email: who.email, igHandle: who.igHandle });
      if (!st.ok) throw new Error(st.error || "Could not start the upload.");
      item.uploadId = st.uploadId;
      item.offset = 0;
    } else {
      // resuming: ask the server how much it has
      try {
        var ss = await call({ action: "status", uploadId: item.uploadId });
        if (ss.ok && ss.done && ss.fileId) { item.offset = file.size; return ss; }
        if (ss.ok && ss.done) return confirmDone(item, ss);   // done claimed without a file id: re-check
        if (ss.ok && typeof ss.received === "number" && ss.received >= file.size) {
          // Server has every byte but hasn't confirmed the file was saved: verify, never assume.
          item.offset = file.size;
          return confirmDone(item, null);
        }
        if (ss.ok && typeof ss.received === "number") item.offset = ss.received;
        else if (ss.expired) { item.uploadId = null; return uploadRelay(item); }
      } catch (e) {}
    }

    var finalRes = null;
    while (item.offset < file.size) {
      var end = Math.min(item.offset + CHUNK, file.size);
      var b64 = await blobToBase64(file.slice(item.offset, end));
      var attempt = 0, res = null;
      while (true) {
        try {
          var before = item.offset;
          res = await call({ action: "chunk", uploadId: item.uploadId, offset: item.offset, data: b64 });
          if (res.ok) {
            // A good reply must move us forward (or confirm the file is saved with an id).
            var advanced = typeof res.received === "number" && isFinite(res.received) && res.received > before;
            if (!advanced && !(res.done && res.fileId)) throw new Error("The server didn't confirm that part of the upload.");
            break;
          }
          if (res.expired) { item.uploadId = null; item.offset = 0; return uploadRelay(item); }
          if (typeof res.expectedOffset === "number") { item.offset = res.expectedOffset; res = null; break; }
          throw new Error(res.error || "Upload failed.");
        } catch (err) {
          attempt++;
          if (attempt > RETRIES) throw err;
          setState(item, "Retrying…", (item.offset / file.size) * 100);
          await wait(1000 * Math.pow(2, attempt - 1));
          // check where the server is before resending
          try {
            var s2 = await call({ action: "status", uploadId: item.uploadId });
            if (s2.ok && s2.done) { item.offset = file.size; finalRes = s2; res = s2; break; }
            if (s2.ok && s2.received !== item.offset) { item.offset = s2.received; res = null; break; }
            if (s2.expired) { item.uploadId = null; item.offset = 0; return uploadRelay(item); }
          } catch (e2) {}
        }
      }
      if (res && res.ok) {
        if (typeof res.received === "number" && isFinite(res.received)) item.offset = res.received;
        else if (!(res.done && res.fileId)) break;   // can't trust the position: stop and verify
        if (res.done) { finalRes = res; if (res.fileId) item.offset = file.size; }
      }
      if (!res && item.offset >= file.size) break;
      setState(item, Math.round((item.offset / file.size) * 100) + "%", (item.offset / file.size) * 100);
    }
    return confirmDone(item, finalRes);
  }

  // Only report success when the server confirms the file was saved and gives its Drive file id.
  async function confirmDone(item, finalRes) {
    if (finalRes && finalRes.done && finalRes.fileId) return finalRes;
    if (item.uploadId) {
      try {
        var cs = await call({ action: "status", uploadId: item.uploadId });
        if (cs && cs.ok && cs.done && cs.fileId) return cs;
      } catch (e) {}
    }
    throw new Error("Upload didn't finish. Please try again.");
  }

  async function runQueue() {
    if (active) return;
    active = true;
    window.addEventListener("beforeunload", beforeUnload);
    while (queue.length) {
      var item = queue.shift();
      try {
        var r = await uploadOne(item);
        if (!r || !r.done || !r.fileId) throw new Error("Upload didn't finish. Please try again.");
        setState(item, "Sent ✓", 100, "done");
        batchDone++;
        if (r && r.fileId) lastFileId = r.fileId;
      } catch (err) {
        item.failed = true;
        setState(item, "Failed", null, "error");
        var p = document.createElement("p");
        p.className = "up-err";
        p.textContent = friendly(err);
        item.el.appendChild(p);
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "up-retry"; btn.textContent = "Try again";
        btn.addEventListener("click", function () {
          p.remove(); btn.remove(); item.failed = false;
          queue.push(item); runQueue();
        });
        item.el.appendChild(btn);
      }
    }
    active = false;
    totalAdded = 0;   // the 20-file cap is per batch ("at a time"), so the next batch starts fresh
    window.removeEventListener("beforeunload", beforeUnload);
    if (batchDone > 0 && lastFileId) {
      msg.className = "msg ok";
      msg.textContent = (batchDone === 1 ? "Got it. Thanks for sharing!" : "Got all " + batchDone + ". Thanks for sharing!") + (skipNote ? " " + skipNote : "");
      skipNote = "";
      var who = fanInfo();
      call({ action: "upload_done", show: SHOW, fanName: who.fanName, email: who.email, igHandle: who.igHandle, page: location.pathname, fileId: lastFileId, count: batchDone }).catch(function () {});
      batchDone = 0;
      try { document.dispatchEvent(new CustomEvent("fc:sent", { detail: { kind: "pic" } })); } catch (e) {}
    }
  }
  function beforeUnload(e) { e.preventDefault(); e.returnValue = ""; }

  function acceptFiles(files) {
    if (!files.length) return;
    msg.className = "msg"; msg.textContent = "";
    var problems = [];
    files.forEach(function (file) {
      if (totalAdded >= MAX_FILES) { problems.push("Only " + MAX_FILES + " files at a time, so " + file.name + " was skipped."); return; }
      if (file.size > MAX_FILE) { problems.push(file.name + " is over 2 GB, so it was skipped."); return; }
      if (file.size === 0) { problems.push(file.name + " looks empty, so it was skipped."); return; }
      var item = { file: file, uploadId: null, offset: 0 };
      addRow(item);
      queue.push(item);
      totalAdded++;
    });
    if (problems.length) { skipNote = problems.join(" "); msg.className = "msg err"; msg.textContent = skipNote; }
    runQueue();
  }

  input.addEventListener("change", function () {
    if (!ready()) return;
    var files = Array.prototype.slice.call(input.files || []);
    input.value = "";
    if (!files.length) return;
    // Crew members need an IG handle so we can credit them; hold the files until it's filled in.
    if (photog && photog.checked && !igHandle()) {
      pendingFiles = (pendingFiles || []).concat(files);
      msg.className = "msg err";
      msg.textContent = "Add your Instagram @ in the box below and your " + pendingFiles.length + (pendingFiles.length === 1 ? " file sends" : " files send") + " right away.";
      crewState();
      if (igInput) { igInput.scrollIntoView({ behavior: "smooth", block: "center" }); igInput.focus(); }
      return;
    }
    acceptFiles(files);
  });
})();
