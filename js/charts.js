/* =========================================================
   charts.js — tiny dependency-free SVG chart builders.
   Each chart renders into an element with [data-chart="type"].
   Animations are CSS-driven: they play when an ancestor
   gets the .is-visible class (see script.js observer).
   ========================================================= */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var uid = 0;

  // deterministic pseudo-random so decorative charts look the same every load
  function seeded(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function svg(w, h, label) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 " + w + " " + h);
    s.setAttribute("role", "img");
    if (label) s.setAttribute("aria-label", label);
    return s;
  }

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function text(parent, x, y, str, attrs) {
    var t = el("text", Object.assign({ x: x, y: y }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }

  function gradient(defs, c1, c2, vertical, o1, o2) {
    var id = "g" + (++uid);
    var g = el("linearGradient", vertical
      ? { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }
      : { id: id, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    el("stop", { offset: "0%", style: "stop-color:var(--" + c1 + ");stop-opacity:" + (o1 == null ? 1 : o1) }, g);
    el("stop", { offset: "100%", style: "stop-color:var(--" + c2 + ");stop-opacity:" + (o2 == null ? 1 : o2) }, g);
    return "url(#" + id + ")";
  }

  function smoothPath(pts) {
    // Catmull-Rom → cubic Bézier for a soft line
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }

  /* ---------- Line chart ---------- */
  function lineChart(host) {
    var data = JSON.parse(host.dataset.points);
    var W = 420, H = 120, pl = 4, pr = 4, pt = 8, pb = 8;
    var s = svg(W, H, "Animated trend line chart");
    var defs = el("defs", {}, s);
    var max = Math.max.apply(null, data) * 1.1;

    for (var g = 0; g <= 3; g++) {
      var gy = pt + (H - pt - pb) * g / 3;
      el("line", { x1: pl, x2: W - pr, y1: gy, y2: gy, class: "gridline" }, s);
    }

    var pts = data.map(function (v, i) {
      return [pl + (W - pl - pr) * i / (data.length - 1), H - pb - (H - pt - pb) * v / max];
    });
    var line = smoothPath(pts);

    el("path", {
      d: line + " L" + (W - pr) + "," + (H - pb) + " L" + pl + "," + (H - pb) + " Z",
      fill: gradient(defs, "mint", "mint", true, .28, 0), class: "fade"
    }, s);
    el("path", {
      d: line, fill: "none", pathLength: 1, class: "draw",
      stroke: gradient(defs, "mint", "lav"), "stroke-width": 2.5, "stroke-linecap": "round"
    }, s);

    pts.forEach(function (p, i) {
      if (i % 2) return;
      el("circle", { cx: p[0], cy: p[1], r: 3.5, class: "pt", style: "fill:var(--card);stroke:var(--mint);stroke-width:2;--d:" + (0.4 + i * 0.1) }, s);
    });
    host.appendChild(s);
  }

  /* ---------- Donut gauge ---------- */
  function donutChart(host) {
    var v = parseFloat(host.dataset.value), max = parseFloat(host.dataset.max);
    var color = host.dataset.color || "mint";
    var s = svg(120, 120, "CGPA gauge: " + v + " out of " + max);
    el("circle", { cx: 60, cy: 60, r: 50, "stroke-width": 8, class: "donut-track" }, s);
    el("circle", {
      cx: 60, cy: 60, r: 50, "stroke-width": 8, pathLength: 100,
      transform: "rotate(-90 60 60)", class: "donut-ring",
      style: "stroke:var(--" + color + ");--off:" + (100 - 100 * v / max)
    }, s);
    text(s, 60, 64, v.toFixed(1), { class: "donut-value", "text-anchor": "middle" });
    text(s, 60, 82, "CGPA / " + max, { class: "donut-sub", "text-anchor": "middle" });
    host.appendChild(s);
  }

  /* ---------- Cluster scatter ---------- */
  function scatterChart(host) {
    var rnd = seeded(7);
    var W = 160, H = 130;
    var s = svg(W, H, "Cluster scatter plot preview");
    el("line", { x1: 8, y1: H - 8, x2: W - 4, y2: H - 8, class: "axis" }, s);
    el("line", { x1: 8, y1: 4, x2: 8, y2: H - 8, class: "axis" }, s);

    var clusters = [
      { x: 42, y: 88, c: "mint" },
      { x: 110, y: 40, c: "lav" },
      { x: 118, y: 98, c: "amber" }
    ];
    var k = 0;
    clusters.forEach(function (cl) {
      for (var i = 0; i < 14; i++) {
        var a = rnd() * Math.PI * 2, r = rnd() * 20;
        el("circle", {
          cx: (cl.x + Math.cos(a) * r).toFixed(1), cy: (cl.y + Math.sin(a) * r).toFixed(1), r: 3,
          class: "pt", style: "fill:var(--" + cl.c + ");opacity:.9;--d:" + (k++ * 0.02)
        }, s);
      }
      el("path", {
        d: "M" + (cl.x - 5) + "," + cl.y + " h10 M" + cl.x + "," + (cl.y - 5) + " v10",
        class: "fade", style: "stroke:var(--text);stroke-width:2"
      }, s);
    });
    host.appendChild(s);
  }

  /* ---------- Column chart + least-squares trend line ---------- */
  function miniBars(host) {
    var data = JSON.parse(host.dataset.values);
    var W = 160, H = 130, pb = 8, pt = 8, n = data.length;
    var s = svg(W, H, "Column chart with regression trend line");
    var defs = el("defs", {}, s);
    var fill = gradient(defs, "lav", "mint", true);
    var max = 100, step = (W - 16) / n, bw = step * 0.6;

    el("line", { x1: 8, y1: H - pb, x2: W - 4, y2: H - pb, class: "axis" }, s);
    function y(v) { return H - pb - (H - pb - pt) * v / max; }
    function x(i) { return 8 + step * i + (step - bw) / 2; }

    data.forEach(function (v, i) {
      el("rect", { x: x(i), y: y(v), width: bw, height: H - pb - y(v), rx: 3, fill: fill, class: "vbar", style: "--d:" + (i * 0.08) }, s);
    });

    // real linear regression on the bar values
    var mx = (n - 1) / 2, my = data.reduce(function (a, b) { return a + b; }, 0) / n, num = 0, den = 0;
    data.forEach(function (v, i) { num += (i - mx) * (v - my); den += (i - mx) * (i - mx); });
    var m = num / den, b = my - m * mx;
    el("path", {
      d: "M" + (x(0) + bw / 2) + "," + y(b) + " L" + (x(n - 1) + bw / 2) + "," + y(m * (n - 1) + b),
      pathLength: 1, class: "draw",
      style: "fill:none;stroke:var(--amber);stroke-width:2.5;stroke-linecap:round;transition-delay:.8s"
    }, s);
    host.appendChild(s);
  }

  /* ---------- Live sparkline ---------- */
  function sparkline(host) {
    var W = 200, H = 30, N = 40, rnd = seeded(3);
    var s = svg(W, H, "Live data stream sparkline");
    s.setAttribute("preserveAspectRatio", "none");
    var defs = el("defs", {}, s);
    var area = el("path", { fill: gradient(defs, "lav", "lav", true, .3, 0) }, s);
    var line = el("path", { fill: "none", style: "stroke:var(--lav);stroke-width:1.6", "vector-effect": "non-scaling-stroke" }, s);
    host.appendChild(s);

    function clamp(n) { return Math.max(4, Math.min(H - 4, n)); }
    var vals = [], v = 15;
    for (var i = 0; i < N; i++) { v = clamp(v + (rnd() - 0.5) * 9); vals.push(v); }

    function draw() {
      var pts = vals.map(function (val, i) { return [W * i / (N - 1), val]; });
      var d = smoothPath(pts);
      line.setAttribute("d", d);
      area.setAttribute("d", d + " L" + W + "," + H + " L0," + H + " Z");
    }
    draw();

    host._tick = function () {
      vals.shift();
      vals.push(clamp(vals[vals.length - 1] + (Math.random() - 0.5) * 10));
      draw();
    };
  }

  var builders = {
    line: lineChart,
    donut: donutChart,
    scatter: scatterChart,
    minibars: miniBars,
    sparkline: sparkline
  };

  window.Charts = {
    renderAll: function () {
      document.querySelectorAll("[data-chart]").forEach(function (host) {
        var fn = builders[host.dataset.chart];
        if (fn) fn(host);
      });
    }
  };
})();
