
(function () {
  var NOTE = 'This is a preview. The form is not active yet.';
  var HEADS = [['.ovs-nav-end', null], ['.hdr-in', '.cta'], ['.pgs-head', '.pgs-cta,.pg-go'], ['.t-hd', '.pg-go']];
  var NAMES = ['Daylight city', 'The flower', 'The connected city'], AT = /^(.*\/)v([1-3])\/(.*)$/.exec(location.pathname), menu;
  function pick() {
    if (menu && menu.isConnected) return;
    menu = document.createElement('div');
    menu.id = 'pv-menu'; menu.className = 'pv-menu'; menu.setAttribute('popover', 'auto'); menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'This page in each version');
    NAMES.concat('').forEach(function (name, i) {
      var a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), on = i + 1 === +AT[2];
      if (name) { b.textContent = 'Version ' + (i + 1); s.textContent = name; a.append(b, s); } else { a.className = 'pv-all'; a.textContent = 'See all and choose'; }
      a.href = name ? AT[1] + 'v' + (i + 1) + '/' + AT[3] : AT[1];
      if (on) { a.setAttribute('aria-current', 'page'); b = document.createElement('i'); b.textContent = 'You are here'; a.append(b); }
      menu.append(a);
    });
    menu.addEventListener('beforetoggle', function (e) {
      if (e.newState !== 'open') return;
      var r = document.querySelector('.pv-cmp').getBoundingClientRect(), w = Math.min(290, innerWidth - 24);
      menu.style.width = w + 'px'; menu.style.top = r.bottom + 8 + 'px';
      menu.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + 'px';
      var now = /\/v[1-3]\/(.*)$/.exec(location.pathname);
      menu.querySelectorAll('a:not(.pv-all)').forEach(function (a, i) { a.href = AT[1] + 'v' + (i + 1) + '/' + (now ? now[1] : '') + location.search + location.hash; });
    });
    document.body.append(menu);
  }
  addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.pv-cmp')) return;
    e.stopImmediatePropagation();
    if (!menu.showPopover) location.href = AT[1]; // old browsers: the page with all versions
  }, true);
  addEventListener('scroll', function () { if (menu && menu.matches(':popover-open')) menu.hidePopover(); }, { passive: true });
  function isChat(f) { return !!f.querySelector('[aria-label="Message Prathima"]'); }
  function link() {
    var i, box, old = document.querySelectorAll('.pv-cmp');
    for (i = 0; i < HEADS.length && !box; i++) box = document.querySelector(HEADS[i][0]);
    if (!box) return;
    if (old.length === 1 && old[0].parentNode === box) return;
    old.forEach(function (n) { n.remove(); });
    var a = document.createElement('button'), sel = HEADS[i - 1][1], ref = sel ? box.querySelector(sel) : box.firstElementChild;
    a.type = 'button'; a.className = 'pv-cmp'; a.textContent = 'Version ' + AT[2] + '\u00a0of\u00a03';
    a.setAttribute('popovertarget', 'pv-menu');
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
  function run() { pick(); link(); document.querySelectorAll('form').forEach(note); }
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
