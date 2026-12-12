/* Tonight's set list voting + "Crowd favorites tonight" leaderboard. */
(function () {
  "use strict";
  var groupsEl = document.getElementById("setlist-groups");
  if (!groupsEl) return;
  var board = document.getElementById("leaderboard");
  var boardList = document.getElementById("board-list");
  var boardEmpty = document.getElementById("board-empty");
  var boardMeta = document.getElementById("board-meta");
  var voteMsg = document.getElementById("vote-msg");

  var params = new URLSearchParams(location.search);
  var SHOW = window.fcResolveShow ? window.fcResolveShow(params.get("show")) : (String(params.get("show") || "").trim().slice(0, 80).replace(/[^A-Za-z0-9._\- ]/g, "") || "general");
  var EP = window.FC_UPLOAD_ENDPOINT || "";
  var ready = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(EP);
  var LS_KEY = "fc_votes_" + SHOW;      // songs currently voted on this phone
  var LS_SENT = "fc_votes_sent_" + SHOW; // songs this phone has ever sent a vote for (avoid double counting)

  function load(key) { try { return JSON.parse(localStorage.getItem(key) || "[]") || []; } catch (e) { return []; } }
  function save(key, arr) { try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {} }
  var LS_PEND = "fc_votes_pending_" + SHOW; // votes that never reached the server (no signal); resent when back online
  var pending = load(LS_PEND);
  var voted = load(LS_KEY);
  var sent = load(LS_SENT);
  var tally = null; // {song: votes}

  var data = window.FIRESIDE_TONIGHT || [];
  var buttons = {};

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  data.forEach(function (g) {
    var wrap = document.createElement("div"); wrap.className = "sl-group";
    var h = document.createElement("h3"); h.textContent = g.group; wrap.appendChild(h);
    var ul = document.createElement("ul"); ul.className = "sl-list";
    g.songs.forEach(function (song) {
      var li = document.createElement("li"); li.className = "sl-item";
      var t = document.createElement("span"); t.className = "sl-title"; t.textContent = song;
      var art = window.firesideArtist ? window.firesideArtist(song) : "";
      if (art) { var ae = document.createElement("span"); ae.className = "sl-artist"; ae.textContent = " \u2013 " + art; t.appendChild(ae); }
      var b = document.createElement("button"); b.type = "button"; b.className = "vote-btn";
      b.setAttribute("aria-label", "Vote for " + song);
      b.innerHTML = '<span class="lbl">Vote</span><span class="cnt"></span>';
      b.addEventListener("click", function () { toggle(song); });
      li.appendChild(t); li.appendChild(b); ul.appendChild(li);
      buttons[song] = { btn: b, li: li };
    });
    wrap.appendChild(ul); groupsEl.appendChild(wrap);
  });

  function renderVotes() {
    Object.keys(buttons).forEach(function (song) {
      var o = buttons[song];
      var on = voted.indexOf(song) !== -1;
      o.btn.setAttribute("aria-pressed", on ? "true" : "false");
      o.btn.querySelector(".lbl").textContent = on ? "Voted" : "Vote";
      o.li.classList.toggle("voted", on);
      var c = tally && tally[song] ? tally[song] : 0;
      // optimistic: show own vote immediately if tally hasn't caught up
      if (on && sent.indexOf(song) !== -1 && tally && !tally._freshAfterOwn) { /* no-op */ }
      o.btn.querySelector(".cnt").textContent = tally ? String(c) : "";
    });
  }

  function renderBoard() {
    if (!tally) { board.hidden = true; return; }
    var rows = Object.keys(tally).filter(function (k) { return k !== "_freshAfterOwn" && tally[k] > 0; })
      .map(function (k) { return { song: k, votes: tally[k] }; })
      .sort(function (a, b) { return b.votes - a.votes || a.song.localeCompare(b.song); })
      .slice(0, 5);
    board.hidden = false;
    if (!rows.length) {
      boardList.innerHTML = ""; boardEmpty.hidden = false; boardMeta.textContent = "";
      return;
    }
    boardEmpty.hidden = true;
    var max = rows[0].votes;
    boardList.innerHTML = rows.map(function (r) {
      return (function () { var a = window.firesideArtist ? window.firesideArtist(r.song) : ""; return '<li><div class="board-song"><span class="board-name">' + esc(r.song) + (a ? '<span class="sl-artist"> \u2013 ' + esc(a) + '</span>' : '') + '</span>'; })() +
        '<span class="board-bar"><i style="width:' + Math.round((r.votes / max) * 100) + '%"></i></span></div>' +
        '<span class="board-votes">' + r.votes + (r.votes === 1 ? " vote" : " votes") + '</span></li>';
    }).join("");
    var total = rows.reduce(function (a, r) { return a + r.votes; }, 0);
    boardMeta.textContent = "Updates every 30 seconds. Democracy is messy, but so is our drummer.";
  }

  var inflight = {};
  function sendVote(song) {
    // Only a network failure keeps the vote queued; any answer from the server (even an error) clears it so nothing loops.
    if (inflight[song]) return inflight[song];
    inflight[song] = fetch(EP, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "vote", song: song, show: SHOW, page: location.pathname })
    }).then(function () {
      var i = pending.indexOf(song);
      if (i !== -1) { pending.splice(i, 1); save(LS_PEND, pending); }
    }).catch(function () {}).then(function () { delete inflight[song]; });
    return inflight[song];
  }
  var flushing = false;
  function flushPending() {
    if (!ready || flushing || !pending.length || navigator.onLine === false) return;
    flushing = true;
    Promise.all(pending.slice().map(sendVote)).then(function () { flushing = false; }, function () { flushing = false; });
  }
  window.addEventListener("online", flushPending);

  function toggle(song) {
    var i = voted.indexOf(song);
    if (i === -1) {
      voted.push(song); save(LS_KEY, voted);
      if (sent.indexOf(song) === -1) {
        sent.push(song); save(LS_SENT, sent);
        if (tally) tally[song] = (tally[song] || 0) + 1;
        if (ready) { pending.push(song); save(LS_PEND, pending); sendVote(song); }
      }
      voteMsg.className = "msg ok";
      voteMsg.textContent = "Vote counted for " + song + ". We'll take it under advisement.";
    } else {
      voted.splice(i, 1); save(LS_KEY, voted);
      voteMsg.className = "msg";
      voteMsg.textContent = "Unvoted " + song + " on this phone.";
    }
    renderVotes(); renderBoard();
  }

  function fetchTally() {
    if (!ready) return;
    fetch(EP + "?action=tally&show=" + encodeURIComponent(SHOW), { method: "GET", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!res || !res.ok || !Array.isArray(res.tally)) return; // not deployed yet: keep leaderboard hidden
        var t = {};
        res.tally.forEach(function (x) { if (x && x.song) t[x.song] = Number(x.votes) || 0; });
        tally = t;
        renderVotes(); renderBoard();
      })
      .catch(function () { /* leave as is */ });
  }

  renderVotes();
  fetchTally();
  flushPending();
  setInterval(function () { if (!document.hidden) { flushPending(); fetchTally(); } }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) fetchTally(); });
})();
