
(function () {
  var NOTE = 'This is a preview. The form is not active yet.';
  var HEADS = [['.ovs-nav-end', null], ['.hdr-in', '.cta'], ['.pgs-head', '.pgs-cta,.pg-go'], ['.t-hd', '.pg-go']];
  function isChat(f) { return !!f.querySelector('[aria-label="Message Prathima"]'); }
  function link() {
    var i, box, old = document.querySelectorAll('.pv-cmp');
    for (i = 0; i < HEADS.length && !box; i++) box = document.querySelector(HEADS[i][0]);
    if (!box) return;
    if (old.length === 1 && old[0].parentNode === box) return;
    old.forEach(function (n) { n.remove(); });
    var a = document.createElement('a'), sel = HEADS[i - 1][1], ref = sel ? box.querySelector(sel) : box.firstElementChild;
    a.className = 'pv-cmp'; a.href = '/prathima/options/'; a.textContent = 'Compare versions';
    box.insertBefore(a, ref && ref.parentNode === box ? ref : null);
  }
  function note(f) {
    var n = f.querySelector('.pv-note');
    if (!n && !isChat(f)) {
      n = document.createElement('p');
      n.className = 'pv-note'; n.setAttribute('role', 'status'); n.textContent = NOTE;
      f.insertBefore(n, f.firstChild);
    }
    return n;
  }
  function run() { link(); document.querySelectorAll('form').forEach(note); }
  addEventListener('submit', function (e) {
    if (isChat(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var n = note(e.target);
    n.classList.add('pv-hit');
    n.scrollIntoView({ block: 'nearest' });
  }, true);
  var due = 0;
  new MutationObserver(function () {
    link();
    if (!due) due = requestAnimationFrame(function () { due = 0; run(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  run();
})();
