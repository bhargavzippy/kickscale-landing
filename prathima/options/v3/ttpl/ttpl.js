// TTPL page (23 Dec 2026): the reveals. Its form, home popup and film went with the project pages (archive/final-pages-2026-12-23/src-ttpl).
(() => {
const root = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)');
// ---------------- M4: one quiet reveal per section, once (content visible without JS)
if (!RM.matches && 'IntersectionObserver' in window) {
  root.classList.add('t-rv');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll('.t-sec>.t-wrap').forEach((w) => io.observe(w));
}
})();
