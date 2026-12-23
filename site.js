/* Intalks Inc. — the page's moving background and its few controls.
   The background is a loom of light: threads that flow like silk at the top,
   straighten into a measured grid beside PartSmith (points of light read along
   them at their own pace, like values found on a datasheet), and weave over and under in dyed colours beside
   NightLoom. Beside Version the cloth becomes text (textus: woven): the dyed threads lie flat,
   each run of crossings where a thread went over the warp stays as a word and each crossing
   where it went under is the space between, the shuttles write as they pass, lighting words in
   their dye, softly, and the page stays calm, the quietest part of the loom. Beside HQ10 the threads
   rise into a surface: each thread becomes a row of points on a slow swell seen in perspective, far rows
   small and close, near rows larger, crests catching the light, with coloured lights drifting above it
   like the lit windows of an office at night. The pointer parts the threads. Nothing moves for people who
   ask their system for less motion. */
(function () {
  "use strict";
  var cv = document.getElementById("loom");
  var g = cv.getContext("2d");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, dpr = 1, N = 0, STEP = 14;
  var DYES = [[58, 86, 183], [200, 69, 47], [47, 143, 118], [217, 154, 23], [138, 74, 158], [75, 154, 201], [184, 55, 95], [124, 154, 45]];
  var BLUE = [111, 140, 255], PALE = [170, 186, 255];
  var modes = ["flow", "grid", "weave", "write", "surface", "still"];
  var weight = { flow: 1, grid: 0, weave: 0, write: 0, surface: 0, still: 0 }, want = { flow: 1, grid: 0, weave: 0, write: 0, surface: 0, still: 0 };
  var px = -9999, py = -9999, sx = -9999, sy = -9999;
  var stars = [], shuttles = [], readers = [], lights = [];
  // Write: where each line of text sits and how bright it is, and where words sit in the
  // window's text, so writing passes behind them only faintly.
  var rowY = [], rowA = [], texts = [], measured = 0;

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
    for (var k = 0; k < 7; k++) shuttles.push({ i: Math.floor(Math.random() * N), x: Math.random() * W, v: 22 + Math.random() * 20, c: k % DYES.length });
    // Surface: soft coloured lights above the swell, each drifting at its own slow pace.
    lights = [];
    var LC = [[96, 140, 255], [255, 104, 186], [168, 110, 255], [86, 206, 255], [236, 128, 255], [120, 170, 255]];
    for (var l = 0, nl = Math.max(9, Math.min(22, Math.round(W * H / 70000))); l < nl; l++) {
      var near = Math.random();
      // Most ride the swell along a thread, at their own pace, like the points beside PartSmith; the rest float above it.
      var ride = l % 5 < 3, dir = Math.random() < 0.5 ? -1 : 1;
      lights.push({ ride: ride, i: Math.floor(N * (0.25 + 0.75 * Math.random())), x: Math.random() * W, y: 0.12 + Math.random() * 0.5,
        r: ride ? 4 + near * 9 : 10 + near * near * 26, a: 0.4 + 0.5 * Math.random(), c: LC[l % LC.length],
        vx: ride ? 20 + Math.random() * 38 : dir * (6 + Math.random() * 12), vy: (Math.random() - 0.5) * 10, ph: Math.random() * 6.28 });
    }
    rowY = []; rowA = [];
    for (var r2 = 0; r2 < N; r2++) { rowY.push((r2 + 0.5) / N * H); rowA.push(1); }
  }
  function behindText(x0, x1, y) {
    for (var k = 0; k < texts.length; k++) { var r = texts[k]; if (y > r[1] && y < r[3] && x1 > r[0] && x0 < r[2]) return true; }
    return false;
  }
  // A small, fixed hash, so each line's words are the same every time it is drawn.
  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  // Words along line i, between x = 0 and W: each run of over-crossings of the warp is a word,
  // one under-crossing is the space after it, and some lines end early or stay blank, like a page.
  function wordsOf(i, warp) {
    var out = [], even = (i % 2) ? 1 : -1, o = even === 1 ? 0 : 1;
    if (hash(i, 7) < 0.12) return out; // a paragraph break
    var end = W * (hash(i, 3) < 0.25 ? 0.35 + 0.4 * hash(i, 5) : 0.86 + 0.12 * hash(i, 9));
    var u = o + (hash(i, 1) < 0.5 ? 0 : 2), m = 0, inset = Math.min(8, warp * 0.15);
    while (u * warp < end) {
      var n = [1, 1, 2, 2, 2, 3, 4][Math.floor(hash(i, 20 + m) * 7)];
      var x0 = u * warp + inset, x1 = Math.min((u + 2 * n - 1) * warp - inset, end);
      if (x1 > x0 + 4) out.push([x0, x1]);
      u += 2 * n; m++;
    }
    return out;
  }

  // How much each kind of section fills the screen now.
  function measure() {
    // Where words sit beside Version: writing passes behind them only faintly, so they stay easy to read.
    texts = [];
    document.querySelectorAll('[data-mode="write"] :is(h1, h2, h3, p, li, a, button, .btn)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom > -20 && r.top < H + 20 && r.width > 0) texts.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]);
    });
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

  // Surface: the height of the swell at x on the thread at depth f (0 far, 1 near), and where that sits on screen.
  function swell(x, f, t) { return 1.0 * Math.sin(x * 0.0024 - f * 6.5 + t * 0.06) + 0.5 * Math.sin(x * 0.0047 + f * 3.1 - t * 0.08) + 0.25 * Math.sin((x - f * 700) * 0.009 + t * 0.09); }
  function surfaceY(x, f, h) { return H * (0.3 + 0.62 * Math.pow(f, 1.35)) - h * H * 0.15 * (0.25 + 0.75 * f) - (x / W - 0.5) * H * 0.1 * (1 - f); }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  // One loop only, and movement by the clock rather than by frames, so a fast screen
  // or a tab that comes back never makes the shuttles race.
  var looping = false, lastMs = 0;
  function loop(ms) {
    if (still || document.hidden) { looping = false; return; }
    frame(ms);
    requestAnimationFrame(loop);
  }
  function start() {
    if (looping || still || document.hidden) return;
    looping = true; lastMs = 0; requestAnimationFrame(loop);
  }

  var lineYs = [], surf = [], WRITERS = 3; // shuttles that keep going beside Version; the others rest
  // The words of line i, drawn along its thread. Quiet until a shuttle passes; the words it has just
  // written glow in its dye and settle over some seconds; behind the window's text they stay faint.
  function drawWords(i, ys, col, dye, warp, t, wr) {
    var ws = wordsOf(i, warp), sh = null;
    for (var k = 0; k < WRITERS; k++) if (shuttles[k].i === i && shuttles[k].x > -40) { sh = shuttles[k]; break; }
    var base = (W < 700 ? 0.2 : 0.2) * wr * Math.min(rowA[i], 1.6);
    var ink = mix(col, [255, 255, 255], 0.1); // the darkest dyes lifted a little, so every line reads
    var yAt = function (x) { var c = Math.max(0, Math.min(ys.length - 1, x / STEP)), c0 = Math.floor(c), c1 = Math.min(ys.length - 1, c0 + 1); return ys[c0] + (ys[c1] - ys[c0]) * (c - c0); };
    var path = function (x0, x1) {
      g.beginPath(); g.moveTo(x0, yAt(x0));
      for (var x = (Math.floor(x0 / STEP) + 1) * STEP; x < x1; x += STEP) g.lineTo(x, yAt(x));
      g.lineTo(x1, yAt(x1)); g.stroke();
    };
    g.lineCap = "round";
    for (var w = 0; w < ws.length; w++) {
      var x0 = ws[w][0], x1 = ws[w][1], faint = behindText(x0, x1, yAt((x0 + x1) / 2)) ? 0.3 : 1;
      // Quiet words: the thread's own colour, a little bolder than the rule beneath.
      g.lineWidth = W < 700 ? 1.8 : 2.2;
      g.strokeStyle = "rgba(" + (ink[0] | 0) + "," + (ink[1] | 0) + "," + (ink[2] | 0) + "," + (base * faint).toFixed(3) + ")";
      path(x0, x1);
      if (!sh || sh.x <= x0) continue;
      // Written by the shuttle on this line: up to where it is now, glowing in its dye, then settling.
      var end = Math.min(x1, sh.x), age = (sh.x - end) / sh.v, glow = Math.exp(-age / 2.5);
      if (glow < 0.03) continue;
      var d = DYES[sh.c], lit = mix(d, [255, 255, 255], 0.35);
      g.strokeStyle = "rgba(" + (lit[0] | 0) + "," + (lit[1] | 0) + "," + (lit[2] | 0) + "," + (0.38 * glow * wr * Math.min(rowA[i], 1) * faint).toFixed(3) + ")";
      path(x0, end);
    }
    g.lineCap = "butt";
  }
  function frame(ms) {
    var t = ms / 1000;
    var dt = lastMs ? Math.min(Math.max((ms - lastMs) / 1000, 0), 0.05) : 0;
    lastMs = ms;
    if (ms - measured > 500) { measured = ms; measure(); } // text slides in as it appears
    modes.forEach(function (m) { weight[m] += (want[m] - weight[m]) * (still ? 1 : 0.05); });
    sx += (px - sx) * 0.12; sy += (py - sy) * 0.12;
    var wf = weight.flow, wg = weight.grid, ww = weight.weave, wr = weight.write, wsf = weight.surface, wq = weight.still;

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
      var col = mix(mix(BLUE, PALE, f * 0.6), dye, (ww + wr) * 0.85);
      // Written: the thread itself is only a faint rule under its words.
      var alpha = (0.26 * wf + 0.16 * wg + 0.28 * ww + 0.08 * wr * rowA[i] + 0.09 * wsf + 0.07 * wq) * (W < 700 ? 0.7 : 1);
      // Surface: far rows sit high and close together, near rows low and apart.
      g.lineWidth = 1 + ww * 1.6;
      var ys = lineYs; g.beginPath();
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
        // Write: the cloth lies flat as lines of text.
        var yr = rowY[i];
        // Surface: a slow swell, crossing the page on a diagonal and rolling towards you.
        var hs = 0;
        if (wsf > 0.01) {
          hs = swell(x, f, t);
          surf[c] = hs;
        }
        var ys2 = surfaceY(x, f, hs);
        var y = yf * wf + yg * wg + yw * ww + yr * wr + ys2 * wsf + yq * wq;
        // The pointer parts the threads around it.
        var dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
        if (d2 < 90000) y += dy * 1.6 * Math.exp(-d2 / 14000);
        ys[c] = y;
        if (c === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokeStyle = "rgba(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + "," + alpha.toFixed(3) + ")";
      g.stroke();
      if (wr > 0.03 && rowA[i] > 0.02) drawWords(i, ys, col, dye, warp / 2, t, wr);
      // Surface: the row as points, larger and brighter as it comes near, brightest on the crests.
      if (wsf > 0.03) {
        var dc = mix(mix([70, 110, 255], [150, 112, 255], f), [255, 120, 200], Math.max(0, f - 0.7) * 1.2);
        var crest = mix(dc, [200, 235, 255], 0.6), sz = (W < 700 ? 0.8 : 1) * (1 + 1.8 * f), every = f < 0.35 ? 2 : 1;
        for (var c2 = (i % 2) * every; c2 < cols; c2 += 2 * every) {
          var hh = (surf[c2] + 1.75) / 3.5, sa = wsf * (0.22 + 0.66 * f) * (0.32 + 0.68 * hh * hh);
          if (sa < 0.01) continue;
          var cc = hh > 0.72 ? crest : dc;
          g.fillStyle = "rgba(" + (cc[0] | 0) + "," + (cc[1] | 0) + "," + (cc[2] | 0) + "," + Math.min(1, sa).toFixed(3) + ")";
          g.fillRect(c2 * STEP - sz / 2, ys[c2] - sz / 2, sz, sz);
        }
      }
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

    // Surface: coloured lights drift above the swell, softly breathing; the pointer moves them aside too.
    if (wsf > 0.04) {
      for (var q2 = 0; q2 < lights.length; q2++) {
        var lt = lights[q2];
        if (!still) {
          lt.x += lt.vx * dt;
          if (lt.x > W + 60) { lt.x = -60; if (lt.ride) lt.i = Math.floor(N * (0.25 + 0.75 * Math.random())); }
          else if (lt.x < -60) lt.x = W + 60;
          if (!lt.ride) { lt.y += lt.vy / H * dt; if (lt.y < 0.08 || lt.y > 0.62) lt.vy = -lt.vy; }
        }
        var lf = (lt.i + 0.5) / N, lx = lt.x, ly = lt.ride ? surfaceY(lx, lf, swell(lx, lf, t)) : lt.y * H, ldx = lx - sx, ldy = ly - sy, ld2 = ldx * ldx + ldy * ldy;
        if (ld2 < 90000) ly += ldy * 1.6 * Math.exp(-ld2 / 14000);
        var la = wsf * lt.a * (0.75 + 0.25 * Math.sin(t * 0.35 + lt.ph)), lr = lt.r * (W < 700 ? 0.7 : 1), lc = lt.c;
        var lg = g.createRadialGradient(lx, ly, 0, lx, ly, lr * 2.2);
        lg.addColorStop(0, "rgba(255,255,255," + (0.55 * la).toFixed(3) + ")");
        lg.addColorStop(0.18, "rgba(" + lc[0] + "," + lc[1] + "," + lc[2] + "," + (0.6 * la).toFixed(3) + ")");
        lg.addColorStop(0.45, "rgba(" + lc[0] + "," + lc[1] + "," + lc[2] + "," + (0.18 * la).toFixed(3) + ")");
        lg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = lg; g.fillRect(lx - lr * 2.2, ly - lr * 2.2, lr * 4.4, lr * 4.4);
      }
    }

    // Weave and write: shuttles carry a bright point along their thread. Beside Version they write:
    // the words they pass light up in their dye and settle back over the next seconds.
    if (ww + wr > 0.04) {
      var ws = ww + wr;
      for (var k = 0; k < shuttles.length; k++) {
        var sh = shuttles[k];
        if (!still) sh.x += sh.v * dt;
        if (sh.x > W + 40) {
          // Next row: when writing, a line that has words on it.
          sh.x = -40; sh.i = Math.floor(Math.random() * N);
          if (wr > 0.5) for (var tries = 0; tries < 20 && (rowA[sh.i] < 0.6 || !wordsOf(sh.i, warp / 2).length); tries++) sh.i = Math.floor(Math.random() * N);
        }
        var fy = (sh.i + 0.5) / N * H, ev = (sh.i % 2) ? 1 : -1;
        var sy2 = (fy + Math.cos(Math.PI * (sh.x / warp - 0.5)) * ev * (H / N) * 0.32) * (ww / ws) + rowY[sh.i] * (wr / ws);
        // The pointer parts the threads, and the shuttles on them move with them, as the points do beside PartSmith.
        var pdx = sh.x - sx, pdy = sy2 - sy, pd2 = pdx * pdx + pdy * pdy;
        if (pd2 < 90000) sy2 += pdy * 1.6 * Math.exp(-pd2 / 14000);
        var dd = DYES[sh.c], glow = g.createRadialGradient(sh.x, sy2, 0, sh.x, sy2, 26), a = Math.min(1, ws) * (k < WRITERS ? 1 - 0.35 * wr : 1 - wr) * Math.pow(1 - Math.min(1, wsf), 3); // fewer, softer shuttles while writing
        glow.addColorStop(0, "rgba(255,255,255," + (0.9 * a).toFixed(3) + ")");
        glow.addColorStop(0.25, "rgba(" + dd[0] + "," + dd[1] + "," + dd[2] + "," + (0.55 * a).toFixed(3) + ")");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = glow; g.fillRect(sh.x - 26, sy2 - 26, 52, 52);
      }
    }

    // Edges fall into the night, so text always sits on calm ground.
    g.globalCompositeOperation = "source-over";
    var v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(6,9,24,0)"); v.addColorStop(1, "rgba(6,9,24,0.85)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);

  }

  function redrawStill() { if (still) { measure(); frame(9000); } }
  size(); measure();
  window.addEventListener("resize", function () { size(); measure(); redrawStill(); });
  window.addEventListener("scroll", function () { measure(); bar(); redrawStill(); }, { passive: true });
  window.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; if (sx < -9000) { sx = px; sy = py; } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { px = py = -9999; });
  document.addEventListener("visibilitychange", start);
  if (still) frame(9000); else start();

  // The signature writes itself: each stroke of the pen in the order a hand would write it
  // (the I, then "ntalks" in one line, then the t's crossbar), with a glowing nib at the tip.
  // It is drawn on a canvas at the screen's full resolution: the pen's band is laid down, then
  // the logo's own outline is filled inside it, so every edge is the logo's own smooth edge.
  (function write() {
    var pen = document.querySelector(".pen"); if (!pen) return;
    var logo = pen.querySelector(".sig"), cv2 = pen.querySelector(".pen-canvas");
    var lines = pen.querySelectorAll(".pen-paths path");
    function whole() { pen.classList.add("done"); pen.classList.remove("ready"); }
    if (still || !cv2.getContext || !window.Path2D || !window.fetch) { whole(); return; }
    pen.classList.add("ready");
    var VB = [88, 320, 3764, 2772];
    // Where the t's crossbar meets its stem, in logo units: kept clear until the crossbar is written.
    var L = function (y) { return (526 - (y - 378) * 0.25) * 4; }, R = function (y) { return (544 - (y - 378) * 0.25) * 4; };
    var bar = [[[458 * 4, 392 * 4], [L(392) - 2, 392 * 4], [L(420) - 2, 420 * 4], [458 * 4, 420 * 4]],
               [[R(372) + 2, 372 * 4], [606 * 4, 372 * 4], [606 * 4, 404 * 4], [R(404) + 2, 404 * 4]]];
    fetch(logo.querySelector("use").getAttribute("href").split("#")[0]).then(function (r) { return r.text(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, "image/svg+xml");
      var g = doc.querySelector("#sig g"), shape = [];
      g.querySelectorAll("path").forEach(function (p) { shape.push(new Path2D(p.getAttribute("d"))); });
      var m = /translate\(([-\d.]+),([-\d.]+)\)\s*scale\(([-\d.]+),([-\d.]+)\)/.exec(g.getAttribute("transform"));
      var gt = m ? m.slice(1).map(Number) : [0, 0, 1, 1];
      var pens = [], lens = [];
      lines.forEach(function (l, i) { pens.push(new Path2D(l.getAttribute("d"))); lens.push(l.getTotalLength()); });
      var c = cv2.getContext("2d"), scale = 1, dpr = 1;
      function fit() {
        dpr = Math.min(window.devicePixelRatio || 1, 3);
        var w = cv2.clientWidth, h = cv2.clientHeight;
        cv2.width = Math.round(w * dpr); cv2.height = Math.round(h * dpr); scale = cv2.width / VB[2];
      }
      fit(); window.addEventListener("resize", fit);
      var SPEED = 7600, LIFT = 140, START = 250, plan = [], at = START;
      lens.forEach(function (len) { var ms = Math.max(260, len / SPEED * 1000); plan.push([at, ms]); at += ms + LIFT; });
      function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
      var t0 = performance.now();
      function frame(now) {
        var t = now - t0, tip = null;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv2.width, cv2.height);
        c.setTransform(scale, 0, 0, scale, -VB[0] * scale, -VB[1] * scale);
        c.globalCompositeOperation = "source-over"; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#fff";
        for (var k = 0; k < pens.length; k++) {
          var f = Math.min(1, Math.max(0, (t - plan[k][0]) / plan[k][1])), e = ease(f) * 0.15 + f * 0.85;
          if (k === pens.length - 1) {  // keep the crossbar's ends clear until it is written
            c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000";
            bar.forEach(function (q) { c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (var j = 1; j < q.length; j++) c.lineTo(q[j][0], q[j][1]); c.closePath(); c.fill(); });
            c.globalCompositeOperation = "source-over";
          }
          if (e <= 0) continue;
          c.lineWidth = +lines[k].getAttribute("data-w");
          c.setLineDash([lens[k] * e, lens[k] * 2]);
          c.stroke(pens[k]);
          if (f > 0 && f < 1) tip = lines[k].getPointAtLength(lens[k] * e);
        }
        c.setLineDash([]);
        // The logo's own outline, filled only where the pen has been.
        c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff";
        c.save(); c.translate(gt[0], gt[1]); c.scale(gt[2], gt[3]); shape.forEach(function (p) { c.fill(p); }); c.restore();
        c.globalCompositeOperation = "source-over";
        if (tip) {
          var gl = c.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 120);
          gl.addColorStop(0, "rgba(255,255,255,0.95)"); gl.addColorStop(0.25, "rgba(190,205,255,0.55)"); gl.addColorStop(1, "rgba(150,170,255,0)");
          c.fillStyle = gl; c.beginPath(); c.arc(tip.x, tip.y, 120, 0, 6.2832); c.fill();
        }
        if (t < at) requestAnimationFrame(frame); else whole();
      }
      requestAnimationFrame(frame);
    }).catch(whole);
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
