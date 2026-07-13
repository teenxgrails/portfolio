/* loader.js — full-screen black loader on first visit (homepage only).
 * "été23" wordmark fades/scales in, holds, then the panel slides away to
 * reveal the site. Shown once per session; skipped for reduced motion.
 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // only first load of the session, and never when arriving via a page nav
  if (sessionStorage.getItem("ete-loaded") || sessionStorage.getItem("ete-nav")) return;
  sessionStorage.setItem("ete-loaded", "1");
  if (reduce) return;

  document.body.classList.add("is-loading");

  var loader = document.createElement("div");
  loader.className = "loader";
  loader.innerHTML = '<span class="loader__mark">été23<span class="dot">.</span></span>';

  function mount() {
    document.body.appendChild(loader);
    // fade/scale the wordmark in
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        loader.classList.add("is-shown");
      });
    });
    // hold, then slide the panel up and away
    setTimeout(function () {
      loader.classList.add("is-hiding");
      document.body.classList.remove("is-loading");
      setTimeout(function () {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      }, 900);
    }, 1500);
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
