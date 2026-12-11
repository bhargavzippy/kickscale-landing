/* TTPL hero entrance (Picasso, 11 Dec 2026). Load right after the hero markup, not deferred, so the
   hide class lands before first paint. Text only rises in; photos are painted at rest and never move.
   Reduced motion or no JS: everything is simply there. */
(function () {
  var h = document.querySelector('.t-hero');
  if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  h.classList.add('t-js');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      h.classList.add('t-in');
      // drop the classes once done, so no transform or layer stays behind (and nothing can ghost on scroll back)
      setTimeout(function () { h.classList.remove('t-js', 't-in'); }, 1200);
    });
  });
})();
