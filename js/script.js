/* =========================================================
   script.js — page behaviour
   hero particle-name scatter, skill clustering bubbles,
   cursor, spotlight cards, scramble headings, command menu…
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var cssVar = function (name) { return getComputedStyle(root).getPropertyValue(name).trim(); };

  root.classList.add("js");

  /* ---------- Theme (saved per viewer) ---------- */
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
  } catch (e) { /* storage unavailable */ }

  var themeListeners = [];
  function toggleTheme() {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
    themeListeners.forEach(function (fn) { fn(); });
  }
  $("#themeToggle").addEventListener("click", toggleTheme);

  /* ---------- Toast ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-shown"); }, 1800);
  }

  /* ---------- Charts ---------- */
  window.Charts.renderAll();

  /* ---------- Count-up numbers ---------- */
  function countUp(node) {
    if (node._counted) return;
    node._counted = true;
    var target = parseFloat(node.dataset.count);
    var decimals = parseInt(node.dataset.decimals || "0", 10);
    if (reduceMotion) { node.textContent = target.toFixed(decimals); return; }
    var start = null, dur = 1800;
    requestAnimationFrame(function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      node.textContent = (target * (1 - Math.pow(1 - p, 4))).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    });
  }

  /* ---------- Scramble / decode text ---------- */
  var GLYPHS = "01<>/\\[]{}=+*#%$_";
  function scramble(node) {
    if (node._scrambled) return;
    node._scrambled = true;
    var final = node.textContent;
    if (reduceMotion) return;
    var frame = 0, total = 26;
    (function tick() {
      var out = "";
      for (var i = 0; i < final.length; i++) {
        var revealAt = (i / final.length) * total * 0.7;
        out += frame >= revealAt + 6 || final[i] === " " ? final[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      node.textContent = out;
      if (++frame <= total + 6) requestAnimationFrame(tick);
      else node.textContent = final;
    })();
  }

  /* ---------- Typing helper ---------- */
  function typeText(node, str, speed, done) {
    if (reduceMotion) { node.textContent = str; if (done) done(); return; }
    var i = 0;
    (function tick() {
      node.textContent = str.slice(0, ++i);
      if (i < str.length) setTimeout(tick, speed);
      else if (done) done();
    })();
  }

  /* ---------- Hero role cycle ---------- */
  (function cycleRoles() {
    var roles = ["data_analyst", "machine_learning", "dashboard_builder", "python · sql · tableau"];
    var el = $("#typedRole");
    if (reduceMotion) { el.textContent = roles[0]; return; }
    var r = 0;
    function erase(done) {
      (function tick() {
        el.textContent = el.textContent.slice(0, -1);
        if (el.textContent.length) setTimeout(tick, 30); else done();
      })();
    }
    (function next() {
      typeText(el, roles[r], 65, function () {
        setTimeout(function () { erase(function () { r = (r + 1) % roles.length; next(); }); }, 1900);
      });
    })();
  })();

  /* ---------- Contact SQL query ---------- */
  function runQuery() {
    var code = $("#sqlQuery"), sql = code.dataset.sql;
    typeText(code, sql, 30, function () {
      code.innerHTML = sql
        .replace(/'([^']*)'/g, "<span class=\"str\">'$1'</span>")
        .replace(/\b(SELECT|FROM|WHERE)\b/g, "<span class=\"kw\">$1</span>");
      setTimeout(function () { $("#queryResult").classList.add("is-shown"); }, reduceMotion ? 0 : 250);
    });
  }

  /* ---------- Chat preview ---------- */
  var chat = $("#chatPreview");
  function playChat() {
    chat.classList.remove("play");
    void chat.offsetWidth; // restart CSS animations
    chat.classList.add("play");
  }
  chat.closest(".project").addEventListener("mouseenter", function () {
    if (!reduceMotion && chat.classList.contains("play")) playChat();
  });

  /* ---------- Reveal on scroll ---------- */
  function reveal(node) {
    node.classList.add("is-visible");
    $$("[data-count]", node).forEach(countUp);
    $$("[data-scramble]", node).forEach(scramble);
    if (node.id === "queryPanel") runQuery();
    if (node.contains(chat)) playChat();
  }
  var revealTargets = $$(".reveal").concat([$(".footer")]);
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { reveal(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    revealTargets.forEach(function (n) { io.observe(n); });
  } else {
    revealTargets.forEach(reveal);
  }

  /* ---------- Nav ---------- */
  var navLinks = $("#navLinks"), burger = $("#hamburger");
  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  burger.addEventListener("click", function () { setMenu(!navLinks.classList.contains("is-open")); });
  $$(".nav-link").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  var linkMap = {};
  $$(".nav-link").forEach(function (a) { linkMap[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        $$(".nav-link").forEach(function (a) { a.classList.remove("is-active"); });
        if (linkMap[entry.target.id]) linkMap[entry.target.id].classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { navIo.observe(s); });
  }

  /* ---------- Scroll progress ---------- */
  var progress = $("#scrollProgress"), ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = root.scrollHeight - root.clientHeight;
      progress.style.transform = "scaleX(" + (h > 0 ? root.scrollTop / h : 0) + ")";
      ticking = false;
    });
  }, { passive: true });

  /* ---------- Ticker: duplicate for a seamless loop ---------- */
  var track = $("#tickerTrack");
  track.innerHTML += track.innerHTML;

  /* ---------- Custom cursor with coordinate readout ---------- */
  if (finePointer && !reduceMotion) {
    root.classList.add("has-cursor");
    var cursor = $("#cursor"), xy = $("#cursorXY");
    var cx = -100, cy = -100, tx = -100, ty = -100;
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      xy.textContent = "x:" + (tx / innerWidth).toFixed(2) + " y:" + (1 - ty / innerHeight).toFixed(2);
    }, { passive: true });
    document.addEventListener("pointerover", function (e) {
      cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .skill-node, input"));
    });
    (function follow() {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cursor.style.transform = "translate(" + cx + "px," + cy + "px)";
      requestAnimationFrame(follow);
    })();
  }

  /* ---------- Spotlight cards + magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    $$(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
    $$(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + x * 0.18 + "px," + y * 0.25 + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- Live sparkline ---------- */
  var spark = $('[data-chart="sparkline"]');
  if (spark && spark._tick && !reduceMotion) {
    setInterval(function () { if (!document.hidden) spark._tick(); }, 700);
  }

  /* ---------- Local time in Chennai ---------- */
  var timeEl = $("#localTime");
  var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  function clock() { timeEl.textContent = fmt.format(new Date()); }
  clock(); setInterval(clock, 15000);

  /* ---------- Sticky year in experience ---------- */
  var yearEl = $("#yearDisplay");
  if ("IntersectionObserver" in window) {
    var yIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var y = entry.target.dataset.year;
        if (!entry.isIntersecting || yearEl.textContent === y) return;
        yearEl.classList.add("is-swapping");
        setTimeout(function () { yearEl.textContent = y; yearEl.classList.remove("is-swapping"); }, 250);
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    $$(".exp-card").forEach(function (c) { yIo.observe(c); });
  }

  /* ---------- Copy email ---------- */
  function copyEmail() {
    var val = "ajithasankar03@gmail.com";
    if (navigator.clipboard) navigator.clipboard.writeText(val).then(function () { toast("email copied ✓"); }, function () { toast(val); });
    else toast(val);
  }
  $("#copyEmail").addEventListener("click", copyEmail);

  /* ---------- Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();

  /* =========================================================
     HERO — the name "AJITHA S" rendered as a scatter plot.
     Text is drawn off-screen, sampled into points, and each
     point springs to its home while the cursor repels it.
     ========================================================= */
  (function heroScatter() {
    var plot = $("#plot"), canvas = $("#heroCanvas"), ctx = canvas.getContext("2d");
    var countEl = $("#pointCount");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, pts = [], buckets = [], mouse = { x: -9999, y: -9999 };
    var running = false, visible = true, BUCKETS = 14;

    function hexToRgb(h) {
      h = h.replace("#", "");
      if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }

    function palette() {
      var stops = [hexToRgb(cssVar("--mint")), hexToRgb(cssVar("--lav")), hexToRgb(cssVar("--amber"))];
      buckets = [];
      for (var i = 0; i < BUCKETS; i++) {
        var t = i / (BUCKETS - 1), c = t < .5 ? mix(stops[0], stops[1], t * 2) : mix(stops[1], stops[2], (t - .5) * 2);
        buckets.push("rgb(" + c.join(",") + ")");
      }
    }

    function build() {
      W = plot.clientWidth; H = plot.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var label = W < 520 ? "AJITHA" : "AJITHA S";
      var off = document.createElement("canvas"), o = off.getContext("2d");
      off.width = W; off.height = H;
      o.font = "700 100px 'Space Grotesk', sans-serif";
      var size = Math.min(H * 0.78, 100 * (W * 0.9) / o.measureText(label).width);
      o.font = "700 " + size + "px 'Space Grotesk', sans-serif";
      o.textAlign = "center"; o.textBaseline = "middle";
      o.fillStyle = "#000";
      o.fillText(label, W / 2, H / 2 + size * 0.04);

      var data = o.getImageData(0, 0, W, H).data;
      var gap = Math.max(3, Math.round(size / 40));
      var homes = [];
      for (var y = 0; y < H; y += gap) {
        for (var x = 0; x < W; x += gap) {
          if (data[((y | 0) * W + (x | 0)) * 4 + 3] > 140) homes.push([x, y]);
        }
      }

      var prev = pts;
      pts = homes.map(function (h, i) {
        var p = prev[i];
        return {
          hx: h[0], hy: h[1],
          x: p ? p.x : Math.random() * W, y: p ? p.y : Math.random() * H,
          vx: 0, vy: 0,
          b: Math.min(BUCKETS - 1, Math.floor((h[0] / W) * BUCKETS)),
          s: Math.random() < .12 ? 3 : 2
        };
      });
      // a few outliers drifting around — every real dataset has them
      var outliers = Math.round(W * H / 9000);
      for (var k = 0; k < outliers; k++) {
        pts.push({ free: true, x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, b: (Math.random() * BUCKETS) | 0, s: 2 });
      }
      countEl.textContent = pts.length.toLocaleString();

      if (reduceMotion) {
        pts.forEach(function (p) { if (!p.free) { p.x = p.hx; p.y = p.hy; } });
        draw();
      }
    }

    function step() {
      var R = 90, R2 = R * R;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (p.free) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
          continue;
        }
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          var d = Math.sqrt(d2) || 1, f = (R - d) / R * 5;
          p.vx += dx / d * f; p.vy += dy / d * f;
        }
        p.vx += (p.hx - p.x) * 0.045; p.vy += (p.hy - p.y) * 0.045;
        p.vx *= 0.8; p.vy *= 0.8;
        p.x += p.vx; p.y += p.vy;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = buckets[b];
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          if (p.b !== b) continue;
          ctx.globalAlpha = p.free ? .35 : .95;
          ctx.fillRect(p.x, p.y, p.s, p.s);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop() {
      if (!visible || document.hidden) { running = false; return; }
      step(); draw();
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduceMotion) { running = true; requestAnimationFrame(loop); } }

    plot.addEventListener("pointermove", function (e) {
      var r = plot.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    plot.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (plot.clientWidth !== W || plot.clientHeight !== H) build(); }, 150);
    });
    document.addEventListener("visibilitychange", start);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(plot);
    }
    themeListeners.push(function () { palette(); if (reduceMotion) draw(); });

    palette();
    var fontReady = document.fonts && document.fonts.load ? document.fonts.load("700 100px 'Space Grotesk'") : Promise.resolve();
    fontReady.then(function () {}, function () {}).then(function () { build(); start(); });
  })();

  /* =========================================================
     SKILLS — bubble chart with a "k-means" toggle.
     Tiny physics: spring to target + pairwise collisions.
     ========================================================= */
  var skillsApi = (function skillBubbles() {
    var box = $("#bubbles"), legend = $("#legend");
    var CATS = [
      { name: "Programming", c: "--mint" },
      { name: "Machine Learning", c: "--lav" },
      { name: "Data Analytics", c: "--amber" },
      { name: "Visualization", c: "--rose" },
      { name: "Development", c: "--sky" },
      { name: "Tools", c: "--green" }
    ];
    var catIndex = {};
    CATS.forEach(function (c, i) { catIndex[c.name] = i; });

    CATS.forEach(function (c) {
      var li = document.createElement("li");
      li.textContent = c.name;
      li.style.setProperty("--c", "var(" + c.c + ")");
      legend.appendChild(li);
    });

    var labels = CATS.map(function (c) {
      var l = document.createElement("span");
      l.className = "cluster-label";
      l.textContent = c.name.toLowerCase().replace(/ /g, "_");
      box.appendChild(l);
      return l;
    });

    var nodes = $$("#skillSource li").map(function (li) {
      var el = document.createElement("div");
      el.className = "skill-node";
      el.textContent = li.textContent;
      var cat = catIndex[li.dataset.cat];
      el.style.setProperty("--c", "var(" + CATS[cat].c + ")");
      box.appendChild(el);
      return { el: el, cat: cat, len: li.textContent.length, x: 0, y: 0, vx: 0, vy: 0, r: 30, tx: 0, ty: 0, rx: Math.random(), ry: Math.random() };
    });

    var W, H, mode = "mix", running = false, visible = false, mouse = { x: -999, y: -999 }, autoClustered = false;

    function layout() {
      W = box.clientWidth; H = box.clientHeight;
      var scale = Math.max(0.6, Math.min(1, W / 950));
      nodes.forEach(function (n) {
        n.r = Math.max(30, Math.min(58, 26 + n.len * 2.2)) * scale;
        n.el.style.width = n.el.style.height = (n.r * 2) + "px";
        n.el.style.setProperty("--fs", Math.max(9, Math.min(13, n.r * 0.3)) + "px");
        if (!n.x) { n.x = W / 2 + (Math.random() - .5) * 40; n.y = H / 2 + (Math.random() - .5) * 40; }
      });
      targets();
    }

    function targets() {
      var cols = W < 640 ? 2 : 3, rows = Math.ceil(CATS.length / cols);
      var centers = CATS.map(function (c, i) {
        return { x: W * ((i % cols) + .5) / cols, y: H * (Math.floor(i / cols) + .55) / rows };
      });
      nodes.forEach(function (n) {
        if (mode === "cluster") { n.tx = centers[n.cat].x; n.ty = centers[n.cat].y; }
        else { n.tx = W * (.12 + n.rx * .76); n.ty = H * (.15 + n.ry * .7); }
      });
      labels.forEach(function (l, i) {
        var members = nodes.filter(function (n) { return n.cat === i; });
        var spread = Math.sqrt(members.reduce(function (a, n) { return a + n.r * n.r; }, 0)) * 1.25;
        l.style.left = centers[i].x + "px";
        l.style.top = Math.max(10, centers[i].y - spread - 12) + "px";
      });
      box.classList.toggle("is-clustered", mode === "cluster");
    }

    function step() {
      var k = mode === "cluster" ? 0.022 : 0.012;
      nodes.forEach(function (n) {
        n.vx += (n.tx - n.x) * k; n.vy += (n.ty - n.y) * k;
        var dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < n.r + 50 && d > 0) { var f = (n.r + 50 - d) * 0.06; n.vx += dx / d * f; n.vy += dy / d * f; }
      });
      // collisions
      for (var i = 0; i < nodes.length; i++) {
        for (var j = i + 1; j < nodes.length; j++) {
          var a = nodes[i], b = nodes[j];
          var dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 0.01, min = a.r + b.r + 4;
          if (dist < min) {
            var push = (min - dist) / dist * 0.5;
            a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
          }
        }
      }
      nodes.forEach(function (n) {
        n.vx *= 0.82; n.vy *= 0.82;
        n.x += n.vx; n.y += n.vy;
        n.x = Math.max(n.r, Math.min(W - n.r, n.x));
        n.y = Math.max(n.r, Math.min(H - n.r, n.y));
        n.el.style.transform = "translate(" + (n.x - n.r).toFixed(1) + "px," + (n.y - n.r).toFixed(1) + "px)";
      });
    }

    function loop() {
      if (!visible || document.hidden) { running = false; return; }
      step();
      requestAnimationFrame(loop);
    }
    function start() { if (!running) { running = true; requestAnimationFrame(loop); } }

    function setMode(m) {
      mode = m;
      $$(".seg-btn").forEach(function (b) {
        var on = b.dataset.mode === m;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      targets();
      if (reduceMotion) settle();
    }
    function settle() { for (var i = 0; i < 300; i++) step(); }

    $$(".seg-btn").forEach(function (b) { b.addEventListener("click", function () { setMode(b.dataset.mode); }); });

    box.addEventListener("pointermove", function (e) {
      var r = box.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    box.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });

    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
    document.addEventListener("visibilitychange", function () { if (visible && !reduceMotion) start(); });

    layout();
    if (reduceMotion) { setMode("cluster"); settle(); }
    else if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (!visible) return;
        start();
        if (!autoClustered) {
          autoClustered = true;
          setTimeout(function () { if (mode === "mix") setMode("cluster"); }, 1600);
        }
      }, { threshold: 0.25 }).observe(box);
    }

    return { cluster: function () { setMode("cluster"); } };
  })();

  /* =========================================================
     COMMAND MENU (Ctrl/⌘ + K)
     ========================================================= */
  (function commandMenu() {
    var wrap = $("#cmdk"), input = $("#cmdkInput"), list = $("#cmdkList");
    var lastFocus = null, active = 0, filtered = [];

    function go(id) { return function () { document.getElementById(id).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }; }
    var commands = [
      { label: "Go to About", hint: "section", run: go("about") },
      { label: "Go to Skills", hint: "section", run: go("skills") },
      { label: "Go to Experience", hint: "section", run: go("experience") },
      { label: "Go to Projects", hint: "section", run: go("projects") },
      { label: "Go to Education", hint: "section", run: go("education") },
      { label: "Go to Contact", hint: "section", run: go("contact") },
      { label: "Copy email address", hint: "action", run: copyEmail },
      { label: "Send an email", hint: "mailto", run: function () { location.href = "mailto:ajithasankar03@gmail.com"; } },
      { label: "Call +91 94885 91264", hint: "tel", run: function () { location.href = "tel:+919488591264"; } },
      { label: "Download résumé (PDF)", hint: "file", run: function () { var a = document.createElement("a"); a.href = "assets/resume/AJITHA_S.pdf"; a.download = ""; a.click(); } },
      { label: "Toggle light / dark theme", hint: "theme", run: toggleTheme },
      { label: "Cluster the skills chart", hint: "fun", run: function () { go("skills")(); skillsApi.cluster(); } }
    ];

    function render() {
      var q = input.value.trim().toLowerCase();
      filtered = commands.filter(function (c) { return c.label.toLowerCase().indexOf(q) !== -1 || c.hint.indexOf(q) !== -1; });
      active = Math.min(active, Math.max(0, filtered.length - 1));
      list.innerHTML = "";
      if (!filtered.length) { list.innerHTML = '<li class="cmdk-empty">0 rows returned.</li>'; return; }
      filtered.forEach(function (c, i) {
        var li = document.createElement("li");
        li.className = "cmdk-item" + (i === active ? " is-active" : "");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(i === active));
        li.innerHTML = "<span></span><small></small>";
        li.firstChild.textContent = c.label;
        li.lastChild.textContent = c.hint;
        li.addEventListener("click", function () { exec(i); });
        li.addEventListener("pointermove", function () { if (active !== i) { active = i; render(); } });
        list.appendChild(li);
      });
    }

    function open() {
      lastFocus = document.activeElement;
      wrap.hidden = false; input.value = ""; active = 0; render();
      setTimeout(function () { input.focus(); }, 10);
    }
    function close() {
      wrap.hidden = true;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function exec(i) { var c = filtered[i]; close(); if (c) c.run(); }

    $("#cmdOpen").addEventListener("click", open);
    wrap.addEventListener("click", function (e) { if (e.target.hasAttribute("data-close")) close(); });
    input.addEventListener("input", function () { active = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % Math.max(1, filtered.length); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + filtered.length) % Math.max(1, filtered.length); render(); }
      else if (e.key === "Enter") { e.preventDefault(); exec(active); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); wrap.hidden ? open() : close(); }
      else if (e.key === "Escape") { if (!wrap.hidden) close(); else setMenu(false); }
    });
  })();
})();
