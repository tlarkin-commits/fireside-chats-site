/* Suggestion box: the request slip drops into a campfire and burns to ash.
   Lightweight canvas flames, embers and smoke. prefers-reduced-motion gets a simple fade. */
(function () {
  "use strict";
  var stage = document.getElementById("firestage");
  var canvas = document.getElementById("fire-canvas");
  var slip = document.getElementById("slip");
  var slipText = document.getElementById("slip-text");
  if (!stage || !canvas || !slip) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 360, H = 230, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.max(200, Math.round(r.width)); H = Math.round(r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  var flames = [], embers = [], smoke = [], ash = [];
  var intensity = 0.55; // idle glow
  var running = false, visible = true, last = 0;

  function spawnFlame() {
    var spread = W * 0.16;
    flames.push({
      x: W / 2 + (Math.random() - 0.5) * spread * 2,
      y: H - 34 + Math.random() * 6,
      r: 14 + Math.random() * 16 * intensity + 6,
      vy: -(0.9 + Math.random() * 1.4) * (0.7 + intensity),
      vx: (Math.random() - 0.5) * 0.4,
      life: 1,
      decay: 0.018 + Math.random() * 0.02,
      hue: 18 + Math.random() * 28
    });
  }
  function spawnEmber(n) {
    for (var i = 0; i < n; i++) embers.push({
      x: W / 2 + (Math.random() - 0.5) * W * 0.22,
      y: H - 50 - Math.random() * 30,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -(0.8 + Math.random() * 1.8),
      r: 1 + Math.random() * 2,
      life: 1, decay: 0.008 + Math.random() * 0.012
    });
  }
  function spawnSmoke(n) {
    for (var i = 0; i < n; i++) smoke.push({
      x: W / 2 + (Math.random() - 0.5) * 40,
      y: H - 90,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(0.4 + Math.random() * 0.6),
      r: 8 + Math.random() * 10,
      life: 0.7, decay: 0.006 + Math.random() * 0.004
    });
  }
  function spawnAsh(n) {
    for (var i = 0; i < n; i++) ash.push({
      x: W / 2 + (Math.random() - 0.5) * 90,
      y: H - 70 - Math.random() * 30,
      vx: (Math.random() - 0.5) * 0.8,
      vy: 0.2 + Math.random() * 0.5,
      r: 1 + Math.random() * 2.2,
      rot: Math.random() * 6,
      life: 1, decay: 0.006 + Math.random() * 0.006
    });
  }

  function logs() {
    // crossed logs + stones
    ctx.save();
    ctx.translate(W / 2, H - 26);
    ctx.fillStyle = "#3a3a40";
    for (var i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.ellipse(i * 26, 16, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.rotate(-0.18); ctx.fillStyle = "#5a3320"; ctx.fillRect(-62, -6, 124, 13);
    ctx.rotate(0.36); ctx.fillStyle = "#6b3d24"; ctx.fillRect(-62, -6, 124, 13);
    ctx.restore();
    // glow on the ground
    var g = ctx.createRadialGradient(W / 2, H - 40, 4, W / 2, H - 40, W * 0.35);
    g.addColorStop(0, "rgba(255,150,60," + (0.35 * intensity + 0.1) + ")");
    g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function frame(t) {
    if (!running) return;
    var dt = Math.min(2, (t - last) / 16.7 || 1); last = t;
    ctx.clearRect(0, 0, W, H);
    logs();
    var count = Math.round(3 + intensity * 5);
    for (var i = 0; i < count; i++) if (Math.random() < 0.8) spawnFlame();
    if (Math.random() < 0.12 + intensity * 0.25) spawnEmber(1);

    ctx.globalCompositeOperation = "lighter";
    for (i = flames.length - 1; i >= 0; i--) {
      var f = flames[i];
      f.life -= f.decay * dt; f.y += f.vy * dt; f.x += f.vx * dt + Math.sin((t + i * 90) / 180) * 0.3;
      if (f.life <= 0) { flames.splice(i, 1); continue; }
      var rr = f.r * (0.4 + f.life * 0.6);
      var grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
      var a = f.life * 0.55;
      grd.addColorStop(0, "rgba(255,240,180," + a + ")");
      grd.addColorStop(0.35, "hsla(" + f.hue + ",100%,55%," + a * 0.9 + ")");
      grd.addColorStop(1, "hsla(" + (f.hue - 12) + ",100%,40%,0)");
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, rr * 0.8, rr * 1.25, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (i = embers.length - 1; i >= 0; i--) {
      var e = embers[i];
      e.life -= e.decay * dt; e.x += e.vx * dt + Math.sin(t / 200 + i) * 0.3; e.y += e.vy * dt;
      if (e.life <= 0) { embers.splice(i, 1); continue; }
      ctx.fillStyle = "rgba(255," + Math.round(140 + 80 * e.life) + ",60," + e.life + ")";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    for (i = smoke.length - 1; i >= 0; i--) {
      var s = smoke[i];
      s.life -= s.decay * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += 0.25 * dt;
      if (s.life <= 0) { smoke.splice(i, 1); continue; }
      var sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      sg.addColorStop(0, "rgba(200,190,180," + (s.life * 0.35) + ")");
      sg.addColorStop(1, "rgba(200,190,180,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    for (i = ash.length - 1; i >= 0; i--) {
      var p = ash[i];
      p.life -= p.decay * dt; p.x += p.vx * dt + Math.sin(t / 300 + i) * 0.4; p.y += p.vy * dt; p.rot += 0.05;
      if (p.life <= 0 || p.y > H) { ash.splice(i, 1); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = "rgba(170,160,150," + (p.life * 0.8) + ")";
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
    }
    if (intensity > 0.55) intensity = Math.max(0.55, intensity - 0.004 * dt);
    if (visible) requestAnimationFrame(frame); else running = false;
  }
  function start() { if (!running && !reduce) { running = true; last = 0; requestAnimationFrame(frame); } }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    logs();
    ctx.globalCompositeOperation = "lighter";
    var grd = ctx.createRadialGradient(W / 2, H - 60, 2, W / 2, H - 60, 50);
    grd.addColorStop(0, "rgba(255,220,140,.8)"); grd.addColorStop(0.5, "rgba(255,120,40,.45)"); grd.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = grd; ctx.beginPath(); ctx.ellipse(W / 2, H - 62, 36, 56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start();
    }, { threshold: 0.05 }).observe(stage);
  }
  if (reduce) drawStatic(); else start();

  var busy = false;
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  window.FC_burnRequest = function (song, msgEl) {
    timers.forEach(clearTimeout); timers = [];   // a new slip restarts the burn cleanly
    slipText.textContent = song;
    var done = function () {
      msgEl.className = "msg ok";
      msgEl.textContent = "Your request has been received by the fire. The fire will consider it.";
      busy = false;
      try { document.dispatchEvent(new CustomEvent("fc:burn-done", { detail: { song: song } })); } catch (e) {}
    };
    slip.classList.remove("drop", "burn", "fade");
    void slip.offsetWidth;
    if (reduce) {
      slip.classList.add("fade");
      later(done, 1200);
      return;
    }
    busy = true;
    start();
    slip.classList.add("drop");
    later(function () {
      slip.classList.remove("drop");
      slip.classList.add("burn");
      intensity = 1.4;
      spawnEmber(18);
    }, 1100);
    later(function () { spawnSmoke(10); spawnAsh(22); }, 2100);
    later(function () {
      slip.classList.remove("burn");
      done();
    }, 2900);
  };
})();
