/* transitions.js — fade + scale page transition (~600ms, eased).
 * Exit: the current page scales down and fades out, then navigates.
 * Enter: the new page starts scaled up + transparent and settles in.
 * Multi-page site: exit sets a sessionStorage flag; the next page reads it
 * on load and plays the enter half. Reduced motion: plain navigation.
 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = 600;
  var stage = document.querySelector("main") || document.body;

  var style = document.createElement("style");
  style.textContent =
    "main,body>main{transform-origin:center center;will-change:transform,opacity}" +
    ".pt-anim{transition:transform " + DUR + "ms cubic-bezier(0.22,1,0.36,1)," +
    "opacity " + DUR + "ms cubic-bezier(0.22,1,0.36,1)}" +
    ".pt-exit{opacity:0;transform:scale(0.94)}" +
    ".pt-enter{opacity:0;transform:scale(1.06)}";
  document.head.appendChild(style);

  /* ENTER — settle the page in if we just navigated here. */
  function enter() {
    if (!sessionStorage.getItem("ete-nav")) return;
    sessionStorage.removeItem("ete-nav");
    if (reduce) return;
    stage.classList.add("pt-enter");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        stage.classList.add("pt-anim");
        stage.classList.remove("pt-enter");
        setTimeout(function () {
          stage.classList.remove("pt-anim");
        }, DUR + 40);
      });
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", enter);
  else enter();

  /* EXIT — scale down + fade, then navigate. */
  function exit(url) {
    sessionStorage.setItem("ete-nav", "1");
    stage.classList.add("pt-anim");
    requestAnimationFrame(function () {
      stage.classList.add("pt-exit");
    });
    var done = false;
    function go() {
      if (done) return;
      done = true;
      location.href = url;
    }
    stage.addEventListener("transitionend", function (e) {
      if (e.target === stage && e.propertyName === "opacity") go();
    });
    setTimeout(go, DUR + 80); // safety net
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-transition]");
    if (!a) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || a.target === "_blank") return;
    try {
      if (new URL(href, location.href).origin !== location.origin) return;
    } catch (_) {
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (reduce) return; // plain navigation
    e.preventDefault();
    exit(href);
  });
})();
