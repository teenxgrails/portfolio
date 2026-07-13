/* fx.js — interaction layer shared by every page.
 *  1. Custom cursor + fading dot trail (non-touch only, blend-difference).
 *  2. Magnetic pull on [data-magnetic] elements (strong, elastic return).
 *  3. 3D tilt on [data-tilt] + parallax on [data-parallax] media.
 * All effects respect prefers-reduced-motion and degrade on touch devices.
 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var touch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  var canCursor = fine && !touch && !reduce;

  // mobile gets lighter magnetic/tilt; desktop gets the full, strong pull
  var MAG_RADIUS = canCursor ? 120 : 70;
  var MAG_PULL = canCursor ? 24 : 10;
  var TILT_MAX = canCursor ? 8 : 4;

  var mouseX = window.innerWidth / 2;
  var mouseY = window.innerHeight / 2;
  var hasMoved = false;

  window.addEventListener(
    "pointermove",
    function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      hasMoved = true;
    },
    { passive: true }
  );

  /* ---------- 1. custom cursor + trail ---------- */
  function initCursor() {
    document.documentElement.classList.add("has-cursor");

    var layer = document.createElement("div");
    layer.className = "cursor-layer";
    var dot = document.createElement("div");
    dot.className = "cursor-dot";
    var trail = document.createElement("div");
    trail.className = "cursor-trail";

    var TRAIL = 7;
    var nodes = [];
    for (var i = 0; i < TRAIL; i++) {
      var t = document.createElement("i");
      var scale = 1 - i / (TRAIL + 1);
      t.style.opacity = String(0.5 * scale);
      t.style.width = t.style.height = (8 * scale).toFixed(1) + "px";
      trail.appendChild(t);
      nodes.push({ el: t, x: mouseX, y: mouseY });
    }
    layer.appendChild(trail);
    layer.appendChild(dot);

    function mount() {
      document.body.appendChild(layer);
    }
    if (document.body) mount();
    else document.addEventListener("DOMContentLoaded", mount);

    var dx = mouseX,
      dy = mouseY;
    function loop() {
      // head dot follows closely
      dx += (mouseX - dx) * 0.35;
      dy += (mouseY - dy) * 0.35;
      dot.style.transform =
        "translate(" + dx + "px," + dy + "px) translate(-50%,-50%)";

      // trail: each dot chases the previous one (fading tail)
      var px = dx,
        py = dy;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += (px - n.x) * 0.3;
        n.y += (py - n.y) * 0.3;
        n.el.style.transform =
          "translate(" + n.x + "px," + n.y + "px) translate(-50%,-50%)";
        px = n.x;
        py = n.y;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // hover state: scale cursor + intensify trail over interactive targets
    var HOVER = "a,button,[data-transition],.tile,.cell,[role=button],[data-magnetic],summary";
    document.addEventListener(
      "pointerover",
      function (e) {
        if (e.target.closest && e.target.closest(HOVER)) layer.classList.add("is-hover");
      },
      { passive: true }
    );
    document.addEventListener(
      "pointerout",
      function (e) {
        if (e.target.closest && e.target.closest(HOVER)) {
          var to = e.relatedTarget;
          if (!to || !(to.closest && to.closest(HOVER))) layer.classList.remove("is-hover");
        }
      },
      { passive: true }
    );

    // hide when leaving the window
    document.addEventListener("mouseleave", function () {
      layer.style.opacity = "0";
    });
    document.addEventListener("mouseenter", function () {
      layer.style.opacity = "1";
    });
  }

  /* ---------- 2. magnetic elements ---------- */
  function initMagnetic() {
    var els = [].slice.call(document.querySelectorAll("[data-magnetic]"));
    if (!els.length) return;
    var state = els.map(function (el) {
      return { el: el, cx: 0, cy: 0, tx: 0, ty: 0 };
    });

    function measure() {
      for (var i = 0; i < state.length; i++) {
        var r = state[i].el.getBoundingClientRect();
        state[i].w = r.width;
        state[i].h = r.height;
      }
    }
    function loop() {
      for (var i = 0; i < state.length; i++) {
        var s = state[i];
        var r = s.el.getBoundingClientRect();
        var ex = r.left + r.width / 2;
        var ey = r.top + r.height / 2;
        var dist = Math.hypot(mouseX - ex, mouseY - ey);
        if (dist < MAG_RADIUS && hasMoved) {
          var f = 1 - dist / MAG_RADIUS;
          s.tx = (mouseX - ex) * f * (MAG_PULL / 24);
          s.ty = (mouseY - ey) * f * (MAG_PULL / 24);
        } else {
          s.tx = 0;
          s.ty = 0;
        }
        // elastic lerp toward the target (fast toward, easy release)
        s.cx += (s.tx - s.cx) * 0.18;
        s.cy += (s.ty - s.cy) * 0.18;
        if (Math.abs(s.cx) < 0.01 && Math.abs(s.cy) < 0.01 && s.tx === 0 && s.ty === 0) {
          s.el.style.transform = "";
        } else {
          s.el.style.transform =
            "translate(" + s.cx.toFixed(2) + "px," + s.cy.toFixed(2) + "px)";
        }
      }
      requestAnimationFrame(loop);
    }
    measure();
    window.addEventListener("resize", measure, { passive: true });
    requestAnimationFrame(loop);
  }

  /* ---------- 3. tilt + parallax ---------- */
  function initTilt() {
    var tiles = [].slice.call(document.querySelectorAll("[data-tilt]"));
    tiles.forEach(function (tile) {
      var inner = tile.querySelector("[data-tilt-inner]") || tile;
      tile.addEventListener("pointermove", function (e) {
        var r = tile.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        inner.style.transform =
          "perspective(900px) rotateX(" +
          (-py * TILT_MAX).toFixed(2) +
          "deg) rotateY(" +
          (px * TILT_MAX).toFixed(2) +
          "deg)";
      });
      tile.addEventListener("pointerleave", function () {
        inner.style.transform = "perspective(900px) rotateX(0) rotateY(0)";
      });
    });
  }

  function initParallax() {
    var els = [].slice.call(document.querySelectorAll("[data-parallax]"));
    if (!els.length || !window.smooth) return;
    // media is over-sized in CSS; we shift it slower than the page scroll
    window.smooth.onTick(function () {
      var vh = window.innerHeight;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var host = el.parentElement;
        var r = host.getBoundingClientRect();
        var center = r.top + r.height / 2;
        var rel = (center - vh / 2) / vh; // -1..1 across the viewport
        var shift = rel * -40; // px, slower than scroll
        el.style.transform = "translate3d(0," + shift.toFixed(2) + "px,0) scale(1.14)";
      }
    });
  }

  function start() {
    if (canCursor) initCursor();
    initMagnetic();
    if (!reduce) {
      initTilt();
      initParallax();
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start);
  else start();
})();
