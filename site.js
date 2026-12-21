/* Intalks Inc. — the page's moving background and its few controls.
   The background is a loom of light: threads that flow like silk at the top,
   straighten into a measured grid beside PartSmith (points of light read along
   them at their own pace, like values found on a datasheet), and weave over and under in dyed colours beside
   NightLoom. The pointer parts the threads. Nothing moves for people who ask
   their system for less motion. */
(function () {
  "use strict";
  var cv = document.getElementById("loom");
  var g = cv.getContext("2d");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, dpr = 1, N = 0, STEP = 14;
  var DYES = [[58, 86, 183], [200, 69, 47], [47, 143, 118], [217, 154, 23], [138, 74, 158], [75, 154, 201], [184, 55, 95], [124, 154, 45]];
  var BLUE = [111, 140, 255], PALE = [170, 186, 255];
  var modes = ["flow", "grid", "weave", "still"];
  var weight = { flow: 1, grid: 0, weave: 0, still: 0 }, want = { flow: 1, grid: 0, weave: 0, still: 0 };
  var px = -9999, py = -9999, sx = -9999, sy = -9999;
  var stars = [], shuttles = [], readers = [];

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    N = Math.max(34, Math.min(72, Math.round(H / 15)));
    STEP = W < 700 ? 18 : 14;
    stars = [];
    for (var i = 0; i < Math.round(W * H / 16000); i++) stars.push([Math.random() * W, Math.random() * H, Math.random() * 6.28, 0.3 + Math.random() * 0.9]);
    // Readers: a few points on each grid thread, each with its own pace, start and brightness.
    readers = [];
    for (var r = 0; r < N; r++) {
      var many = Math.random() < 0.55 ? 1 : (Math.random() < 0.5 ? 0 : 2);
      for (var q = 0; q < many; q++) readers.push({ i: r, at: Math.random() * (W + 300), v: 18 + Math.random() * 70, a: 0.35 + Math.random() * 0.65, len: 24 + Math.random() * 70, beat: Math.random() * 6.28 });
    }
    shuttles = [];
    for (var k = 0; k < 7; k++) shuttles.push({ i: Math.floor(Math.random() * N), x: Math.random() * W, v: 60 + Math.random() * 90, c: k % DYES.length });
  }

  // How much each kind of section fills the screen now.
  function measure() {
    var secs = document.querySelectorAll("[data-mode]"), mid = H / 2, sum = 0, w = {};
    modes.forEach(function (m) { w[m] = 0; });
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      var inside = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)) / H;
      var near = 1 - Math.min(1, Math.abs((r.top + r.bottom) / 2 - mid) / (H * 1.2));
      var v = Math.max(inside, 0) * 0.7 + near * 0.3;
      w[secs[i].dataset.mode] += v * v;
    }
    modes.forEach(function (m) { sum += w[m]; });
    modes.forEach(function (m) { want[m] = sum ? w[m] / sum : (m === "flow" ? 1 : 0); });
  }

  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  function frame(ms) {
    var t = ms / 1000;
    modes.forEach(function (m) { weight[m] += (want[m] - weight[m]) * (still ? 1 : 0.05); });
    sx += (px - sx) * 0.12; sy += (py - sy) * 0.12;
    var wf = weight.flow, wg = weight.grid, ww = weight.weave, wq = weight.still;

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#060918"; g.fillRect(0, 0, W, H);

    // Stars, brightest at the top of the page.
    g.fillStyle = "#cfd8ff";
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s], tw = 0.35 + 0.35 * Math.sin(t * 1.3 + st[2]);
      g.globalAlpha = tw * st[3] * (0.25 + 0.75 * wf);
      g.fillRect(st[0], st[1], 1.2, 1.2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "lighter";

    var warp = W < 700 ? 44 : 64;
    var cols = Math.ceil(W / STEP) + 1;

    // Warp threads: vertical, seen in the grid and the cloth.
    if (wg + ww > 0.02) {
      g.lineWidth = 1;
      for (var wx = warp / 2; wx < W; wx += warp) {
        g.strokeStyle = "rgba(120,140,255," + (0.05 * wg + 0.07 * ww).toFixed(3) + ")";
        g.beginPath(); g.moveTo(wx, 0); g.lineTo(wx, H); g.stroke();
      }
    }

    for (var i = 0; i < N; i++) {
      var f = (i + 0.5) / N, even = (i % 2) ? 1 : -1;
      var dye = DYES[i % DYES.length];
      var col = mix(mix(BLUE, PALE, f * 0.6), dye, ww * 0.85);
      var alpha = (0.26 * wf + 0.16 * wg + 0.28 * ww + 0.07 * wq) * (W < 700 ? 0.7 : 1);
      g.lineWidth = 1 + ww * 1.6;
      g.beginPath();
      for (var c = 0; c < cols; c++) {
        var x = c * STEP;
        // Flow: a ribbon that fans out and pinches in as it drifts.
        var spread = H * (0.0045 + 0.0105 * (0.5 + 0.5 * Math.sin(x * 0.0016 + t * 0.16)));
        var yf = H * 0.5 + (i - N / 2) * spread
          + H * 0.09 * Math.sin(x * 0.0021 + t * 0.22 + f * 1.4)
          + H * 0.035 * Math.sin(x * 0.0053 - t * 0.31 + f * 3.1)
          + (x - W / 2) * 0.1 * Math.sin(t * 0.07);
        // Grid: evenly spaced, nearly straight.
        var yg = f * H + 1.2 * Math.sin(x * 0.01 + t + i);
        // Weave: over and under each warp thread.
        var ph = Math.cos(Math.PI * (x / warp - 0.5)) * even;
        var yw = f * H + ph * (H / N) * 0.32;
        var yq = f * H + 2 * Math.sin(x * 0.004 + t * 0.2 + i);
        var y = yf * wf + yg * wg + yw * ww + yq * wq;
        // The pointer parts the threads around it.
        var dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
        if (d2 < 90000) y += dy * 1.6 * Math.exp(-d2 / 14000);
        if (c === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokeStyle = "rgba(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + "," + alpha.toFixed(3) + ")";
      g.stroke();
    }

    // Grid: points of light read along the threads, each at its own pace, with a short trail.
    if (wg > 0.04) {
      for (var j = 0; j < readers.length; j++) {
        var rd = readers[j];
        var rx = ((rd.at + t * rd.v) % (W + 300)) - 150;
        var ry = (rd.i + 0.5) / N * H + 1.2 * Math.sin(rx * 0.01 + t + rd.i);
        var ddx = rx - sx, ddy = ry - sy, rd2 = ddx * ddx + ddy * ddy;
        if (rd2 < 90000) ry += ddy * 1.6 * Math.exp(-rd2 / 14000);
        var lit = wg * rd.a * (0.65 + 0.35 * Math.sin(t * 1.7 + rd.beat));
        var trail = g.createLinearGradient(rx - rd.len, 0, rx, 0);
        trail.addColorStop(0, "rgba(111,140,255,0)"); trail.addColorStop(1, "rgba(120,190,255," + (0.5 * lit).toFixed(3) + ")");
        g.fillStyle = trail; g.fillRect(rx - rd.len, ry - 0.75, rd.len, 1.5);
        g.fillStyle = "rgba(170,215,255," + lit.toFixed(3) + ")";
        g.beginPath(); g.arc(rx, ry, 1.6 + rd.a * 0.9, 0, 6.283); g.fill();
      }
    }

    // Weave: shuttles carry a bright point along their thread.
    if (ww > 0.04) {
      for (var k = 0; k < shuttles.length; k++) {
        var sh = shuttles[k];
        if (!still) sh.x += sh.v / 60;
        if (sh.x > W + 40) { sh.x = -40; sh.i = Math.floor(Math.random() * N); }
        var fy = (sh.i + 0.5) / N * H, ev = (sh.i % 2) ? 1 : -1;
        var sy2 = fy + Math.cos(Math.PI * (sh.x / warp - 0.5)) * ev * (H / N) * 0.32;
        var dd = DYES[sh.c], glow = g.createRadialGradient(sh.x, sy2, 0, sh.x, sy2, 26);
        glow.addColorStop(0, "rgba(255,255,255," + (0.9 * ww).toFixed(3) + ")");
        glow.addColorStop(0.25, "rgba(" + dd[0] + "," + dd[1] + "," + dd[2] + "," + (0.55 * ww).toFixed(3) + ")");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = glow; g.fillRect(sh.x - 26, sy2 - 26, 52, 52);
      }
    }

    // Edges fall into the night, so text always sits on calm ground.
    g.globalCompositeOperation = "source-over";
    var v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(6,9,24,0)"); v.addColorStop(1, "rgba(6,9,24,0.85)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);

    if (!still && !document.hidden) requestAnimationFrame(frame);
  }

  function redrawStill() { if (still) { measure(); frame(9000); } }
  size(); measure();
  window.addEventListener("resize", function () { size(); measure(); redrawStill(); });
  window.addEventListener("scroll", function () { measure(); bar(); redrawStill(); }, { passive: true });
  window.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; if (sx < -9000) { sx = px; sy = py; } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { px = py = -9999; });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !still) requestAnimationFrame(frame); });
  if (still) frame(9000); else requestAnimationFrame(frame);

  // The signature writes itself: each stroke of the pen in the order a hand would write it
  // (the I, then "ntalks" in one line, then the t's crossbar), with a glowing nib at the tip.
  (function write() {
    var pen = document.querySelector(".pen"); if (!pen) return;
    // Once written (or straight away, for less motion) the masks go: what stays is the logo itself, crisp at any size.
    function whole() {
      var layers = pen.querySelectorAll("g[mask]");
      layers[0].removeAttribute("mask");
      for (var j = 1; j < layers.length; j++) layers[j].remove();
      pen.classList.remove("writing");
    }
    if (still) { whole(); return; }
    var strokes = pen.querySelectorAll(".strokes path"), nib = pen.querySelector(".nib");
    var lens = [], i;
    for (i = 0; i < strokes.length; i++) {
      lens[i] = strokes[i].getTotalLength();
      strokes[i].style.strokeDasharray = lens[i] + " " + lens[i];
      strokes[i].style.strokeDashoffset = lens[i];
    }
    var SPEED = 7600, LIFT = 140, START = 350;  // path units a second; pause between strokes, ms
    var plan = [], at = START;
    for (i = 0; i < strokes.length; i++) { var ms = Math.max(260, lens[i] / SPEED * 1000); plan.push([at, ms]); at += ms + LIFT; }
    var t0 = performance.now();
    function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
    function step(now) {
      var t = now - t0, busy = false;
      for (var k = 0; k < strokes.length; k++) {
        var f = Math.min(1, Math.max(0, (t - plan[k][0]) / plan[k][1]));
        var e = ease(f) * 0.15 + f * 0.85;  // mostly steady, a touch slower at each end
        strokes[k].style.strokeDashoffset = lens[k] * (1 - e);
        if (f > 0 && f < 1) { busy = true; var pt = strokes[k].getPointAtLength(lens[k] * e); nib.setAttribute("cx", pt.x); nib.setAttribute("cy", pt.y); }
      }
      pen.classList.toggle("writing", busy);
      if (t < at + 120) requestAnimationFrame(step); else whole();
    }
    requestAnimationFrame(step);
  })();

  // The bar turns solid once the signature has scrolled away.
  var barEl = document.querySelector(".bar");
  function bar() { barEl.classList.toggle("solid", window.scrollY > window.innerHeight * 0.55); }
  bar();

  // Pictures rise into place the first time they're seen; the nav marks where you are.
  if ("IntersectionObserver" in window) {
    var shots = document.querySelectorAll(".shot, .facts");
    shots.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.12 });
    shots.forEach(function (el) { io.observe(el); });
    var links = document.querySelectorAll(".bar nav a");
    var where = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id ? "true" : "false"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("section[id]").forEach(function (s) { where.observe(s); });
  }

  // No right-click menu, copying or dragging pictures, except in the contact form's own fields.
  function inForm(e) { return e.target && e.target.closest && e.target.closest(".form"); }
  ["contextmenu", "copy", "cut", "dragstart", "selectstart"].forEach(function (type) {
    document.addEventListener(type, function (e) { if (!inForm(e)) e.preventDefault(); });
  });

  // Contact form in a dialog; a button can choose its subject.
  var modal = document.getElementById("contact-modal"), topic = document.getElementById("cf-topic"), opener = null;
  function open(e) {
    if (e) e.preventDefault();
    opener = e && e.currentTarget;
    var want = opener && opener.getAttribute("data-topic");
    if (want) topic.value = want;
    modal.hidden = false;
    document.getElementById("cf-name").focus();
  }
  function close() { modal.hidden = true; if (opener) opener.focus(); }
  document.querySelectorAll("[data-open-contact]").forEach(function (b) { b.addEventListener("click", open); });
  document.querySelectorAll("[data-close-contact]").forEach(function (b) { b.addEventListener("click", close); });
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
})();
