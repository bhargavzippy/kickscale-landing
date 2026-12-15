/* Prathima Infrastructure page behaviour (Picasso, 15 Dec 2026). Native scroll only: no wheel or key capture.
   Projects: an IntersectionObserver picks the step in the middle of the screen; that lights the rail, the pin and the line,
   and moves the map camera (CSS transform on one plane). Gallery: one project at a time, walks on by itself while in view. */
(function () {
  var d = document, w = window
  var reduce = w.matchMedia("(prefers-reduced-motion: reduce)").matches
  var desk = w.matchMedia("(min-width: 901px)")

  // header glass deepens after the hero starts to scroll
  var nav = d.getElementById("nav")
  function onScroll() { nav.classList.toggle("sc", w.scrollY > 40) }
  w.addEventListener("scroll", onScroll, { passive: true }); onScroll()

  // reveals
  var rv = d.querySelectorAll("[data-r]")
  if ("IntersectionObserver" in w && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }) }, { rootMargin: "0px 0px -8% 0px" })
    rv.forEach(function (el) { io.observe(el) })
  } else rv.forEach(function (el) { el.classList.add("in") })

  // record bands, the intro headline and the category row: "in" once a third is on screen
  var ins = d.querySelectorAll(".band, .mask, .cgrid")
  if ("IntersectionObserver" in w && !reduce) {
    var bio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); bio.unobserve(e.target) } }) }, { threshold: 0.3 })
    ins.forEach(function (el) { bio.observe(el) })
  } else ins.forEach(function (el) { el.classList.add("in") })

  // hero film: one shot at a time, each a slow push, pull or drift in its own direction, crossfade (every other one with a
  // light sweep). WAAPI on transform/opacity only, so the compositor runs it. A shot box is sized to cover the screen but never
  // past native px at DPR 1 (and no more than 1.17x at DPR 2). Phone: five shots, only the current and the next are decoded.
  var hero = d.querySelector(".hero"), shots = [].slice.call(d.querySelectorAll(".shot"))
  if (hero && shots.length > 1 && !reduce && "animate" in Element.prototype) (function () {
    var phone = !desk.matches, SHOT = 4600, FADE = 1300
    var list = phone ? shots.filter(function (s) { return s.dataset.m === "1" }) : shots
    shots.forEach(function (s) { if (list.indexOf(s) < 0) s.remove() })
    var pl = hero.querySelector(".pl i"), pn = hero.querySelector(".pn"), sweep = hero.querySelector(".sweep")
    // direction per shot: [scale from, scale to, x from, x to, y from, y to] as fractions of the overscan
    var DIR = [[1, 1.06, -.5, .5, 0, 0], [1.06, 1, 0, 0, .5, -.5], [1, 1.06, .5, -.5, 0, 0], [1.02, 1.06, 0, 0, -.5, .5], [1.06, 1, -.5, .5, .4, -.4], [1, 1.06, .4, -.4, -.4, .4], [1, 1.05, 0, 0, 0, 0]]
    if (phone) DIR = [[1, 1.03, .5, -.5, 0, 0], [1.03, 1, -.5, .5, 0, 0], [1, 1.04, 0, 0, .3, -.3], [1, 1.03, -.5, .5, 0, 0], [1.03, 1, .5, -.5, 0, 0]]
    var dpr = w.devicePixelRatio || 1, cap = dpr <= 1 ? 1 : phone ? 9 : 1.17 / dpr // phone at DPR 2+: always cover (1.49x at DPR 3, was 1.65x)
    function pick(img) { // the smallest file that covers the box at this DPR (phone: 1600, see the report)
      var set = img._set, need = img._w * 1.06 * dpr, best
      set.split(", ").forEach(function (c) { var p = c.split(" "), wd = parseInt(p[1]); if (!best || (best.w < need && wd > best.w) || (wd >= need && wd < best.w)) best = { u: p[0], w: wd } })
      if (phone) best = { u: set.split(", ")[1].split(" ")[0] }
      return best.u
    }
    function size(s) { // box = native aspect, cover scale capped by the DPR rule; overscan feeds the drift
      var img = s.querySelector("img"), W = hero.clientWidth, H = hero.clientHeight, iw = +img.getAttribute("width"), ih = +img.getAttribute("height")
      var k = Math.min(Math.max(W / iw, H / ih), cap), zmax = Math.max(1, Math.min(1.06, cap / k))
      img._w = Math.round(iw * k); img._h = Math.round(ih * k); img._z = zmax
      var fx = +s.dataset.fx || .5, room = Math.max(0, img._w - W)
      img._ox = Math.max(-room / 2, Math.min(room / 2, (.5 - fx) * img._w)) // phone: the subject's centre, not the frame's
      img.style.width = img._w + "px"; img.style.height = img._h + "px"
    }
    function load(s) { var img = s.querySelector("img"); size(s); var u = pick(img); if (img.getAttribute("src") !== u) img.src = u; img.removeAttribute("srcset"); img.removeAttribute("data-srcset"); return img.decode ? img.decode().catch(function () {}) : Promise.resolve() }
    function free(s) { var img = s.querySelector("img"); if (phone && img.getAttribute("src")) { img.dataset.srcset = img._set || ""; img.removeAttribute("src") } }
    list.forEach(function (s) { s.querySelector("img")._set = s.querySelector("img").getAttribute("srcset") || s.querySelector("img").dataset.srcset })
    d.documentElement.classList.add("js-film")
    var i = 0, timer, running = true, live = []
    // phone: rAF tweens on plain styles, so nothing gets its own GPU layer (each full-screen layer is 11 MB at DPR 3 and an
    // animated layer makes Chrome squash the rest of the page into one page-tall layer). Desktop: WAAPI on the compositor.
    function ranim(el, kf, o) {
      var p = Object.keys(kf[0])[0], na = String(kf[0][p]).match(/-?[\d.]+/g).map(Number), b = String(kf[1][p]), nb = b.match(/-?[\d.]+/g).map(Number)
      var a = { t0: performance.now(), paused: 0, dead: false, onfinish: null }
      function step(t) {
        if (a.dead || a.paused) return
        var k = Math.min(1, (t - a.t0) / o.duration), j = 0
        el.style[p] = b.replace(/-?[\d.]+/g, function () { var v = na[j] + (nb[j] - na[j]) * k; j++; return v.toFixed(4) })
        if (k < 1) requestAnimationFrame(step); else { a.dead = true; if (a.onfinish) a.onfinish() }
      }
      a.cancel = function () { a.dead = true }
      a.pause = function () { if (!a.paused && !a.dead) a.paused = performance.now() }
      a.play = function () { if (a.paused) { a.t0 += performance.now() - a.paused; a.paused = 0; requestAnimationFrame(step) } }
      requestAnimationFrame(step); return a
    }
    function A(el, kf, o) { var a = phone ? ranim(el, kf, o) : el.animate(kf, o); (el._a = el._a || []).push(a); live.push(a); live = live.filter(function (x) { return !(x.dead || x.playState === "finished" || x.playState === "idle") || x === a }); return a }
    function play(s, k) {
      var img = s.querySelector("img"), D = DIR[k % DIR.length], W = hero.clientWidth, H = hero.clientHeight
      var z0 = 1 + (D[0] - 1) / .06 * (img._z - 1), z1 = 1 + (D[1] - 1) / .06 * (img._z - 1)
      var ox = function (z) { return Math.max(0, img._w * z - W) / 2 }, oy = function (z) { return Math.max(0, img._h * z - H) / 2 }
      var t = function (x, y, z) { return "translate(-50%,-50%) translate(" + (img._ox * (phone ? 1 : 0) + x).toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + z.toFixed(4) + ")" }
      var px = phone ? .25 : .9, from = t(D[2] * ox(z0) * px, D[4] * oy(z0) * .9, z0), to = t(D[3] * ox(z1) * px, D[5] * oy(z1) * .9, z1)
      A(img, [{ transform: from }, { transform: to }], { duration: SHOT + FADE, easing: "linear", fill: "both" })
      if (pl) { (pl._a || []).forEach(function (a) { a.cancel() }); pl._a = []; A(pl, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: SHOT, easing: "linear", fill: "both" }) }
      if (pn) { pn.style.opacity = 0; setTimeout(function () { pn.textContent = phone && s.dataset.s ? s.dataset.s : s.dataset.t; pn.style.opacity = 1 }, 300) }
    }
    function next() {
      var cur = list[i], n = (i + 1) % list.length, nx = list[n], after = list[(n + 1) % list.length]
      load(nx).then(function () {
        nx.style.opacity = 0; nx.classList.add("on"); hero.querySelector(".film").insertBefore(nx, hero.querySelector(".glow"))
        play(nx, n)
        A(nx, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: "ease-in-out", fill: "forwards" }).onfinish = function () {
          nx.style.opacity = 1; cur.classList.remove("on"); cur.style.opacity = 0
          ;[cur, cur.querySelector("img")].forEach(function (e) { (e._a || []).forEach(function (a) { a.cancel() }); e._a = [] }); if (list.length > 2) free(cur)
          load(after) // decode only current + next
        }
        if (sweep && n % 2) sweep.animate([{ transform: "translateX(-110%)" }, { transform: "translateX(110%)" }], { duration: FADE + 300, easing: "ease-in-out" })
        i = n; timer = setTimeout(next, SHOT)
      })
    }
    load(list[0]).then(function () { play(list[0], 0); load(list[1]); timer = setTimeout(next, SHOT) })
    // dust glints (desktop): scattered once, CSS runs them
    hero.querySelectorAll(".dust i").forEach(function (m, k) { m.style.left = (8 + Math.random() * 84).toFixed(1) + "%"; m.style.top = (30 + Math.random() * 60).toFixed(1) + "%"; m.style.animationDelay = (-k * .75).toFixed(2) + "s"; m.style.animationDuration = (7 + Math.random() * 5).toFixed(1) + "s" })
    // pause off screen or hidden tab (saves battery; the loop resumes where it was)
    function pause(p) { if (p === !running) return; running = !p; live.concat(phone ? [] : hero.getAnimations({ subtree: true })).forEach(function (a) { p ? a.pause() : a.play() }); clearTimeout(timer); if (!p) timer = setTimeout(next, 1500) }
    new IntersectionObserver(function (es) { pause(!es[0].isIntersecting) }).observe(hero)
    d.addEventListener("visibilitychange", function () { pause(d.hidden) })
    w.addEventListener("resize", function () { list.forEach(function (s) { if (s.querySelector("img").getAttribute("src")) size(s) }) })
    // depth: the film sinks slower than the page, the dust slower still (desktop, transform only)
    var film = hero.querySelector(".film"), dust = hero.querySelector(".dust"), tk = false
    if (!phone) w.addEventListener("scroll", function () {
      if (tk) return; tk = true
      requestAnimationFrame(function () { tk = false; var y = w.scrollY; if (y < w.innerHeight * 1.2) { film.style.transform = "translate3d(0," + (y * .32).toFixed(1) + "px,0)"; dust.style.transform = "translate3d(0," + (y * -.12).toFixed(1) + "px,0)" } })
    }, { passive: true })
  })()

  // record bands (desktop): each band holds 1.7 screens; its words fade in once it has settled and fade out before the next
  // picture starts to cover it, so two blocks of text never share the screen
  var tracks = [].slice.call(d.querySelectorAll(".track"))
  if (tracks.length && !reduce) {
    var bts = tracks.map(function (t) { return t.querySelector(".bt") }), btk = false
    function bands() {
      btk = false; if (!desk.matches) { bts.forEach(function (b) { b.style.opacity = ""; b.style.transform = "" }); return }
      var vh = w.innerHeight
      tracks.forEach(function (t, k) {
        var r = t.getBoundingClientRect(); if (r.top > vh || r.bottom < -vh) return
        var q = -r.top / Math.max(vh, 560), last = k === tracks.length - 1
        var o = Math.min(1, Math.max(0, (q + .02) / .1)); if (!last) o = Math.min(o, Math.max(0, (.66 - q) / .1))
        bts[k].style.opacity = o.toFixed(3); bts[k].style.transform = "translateY(" + ((1 - o) * 18).toFixed(1) + "px)"
      })
    }
    w.addEventListener("scroll", function () { if (!btk) { btk = true; requestAnimationFrame(bands) } }, { passive: true })
    w.addEventListener("resize", bands); bands()
  }

  // count-up (reduced motion = the printed number stays)
  var fmt = function (n, dec) { return n.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) }
  if (!reduce && "IntersectionObserver" in w) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return
        cio.unobserve(e.target)
        var el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, t0 = performance.now(), dur = 1400
        if (to === 1991) return // a year does not count up
        ;(function tick(t) { var k = Math.min(1, Math.max(0, (t - t0) / dur)), v = to * (1 - Math.pow(1 - k, 4)); el.textContent = fmt(dec ? v : Math.round(v), dec); if (k < 1) requestAnimationFrame(tick) })(t0)
      })
    }, { threshold: 0.6 })
    d.querySelectorAll("[data-count]").forEach(function (el) { cio.observe(el) })
  }

  // projects
  var steps = [].slice.call(d.querySelectorAll(".step"))
  var stage = d.querySelector(".m-stage"), plane = stage && stage.querySelector(".plane")
  var rail = [].slice.call(d.querySelectorAll(".rail a, .jsheet a"))
  var jc = d.querySelector(".jc"), cur = -1
  var pins = {}, lns = {}
  if (stage) {
    stage.querySelectorAll(".pin").forEach(function (p) { pins[p.dataset.p] = p })
    stage.querySelectorAll(".ln").forEach(function (l) { lns[l.dataset.p] = l })
  }
  function fly(id) {
    if (!plane || !desk.matches) return
    var p = pins[id]; if (!p) return
    var W = plane.offsetWidth, H = plane.offsetHeight
    var x = parseFloat(p.style.left) / 100 * W, y = parseFloat(p.style.top) / 100 * H
    plane.style.setProperty("--tx", (W / 2 - x).toFixed(1) + "px")
    plane.style.setProperty("--ty", (H / 2 - y).toFixed(1) + "px")
    plane.style.setProperty("--sc", "2.7")
    clearTimeout(fly.t); if (stag) { stag.classList.remove("on"); fly.t = setTimeout(function () { tagAt(p) }, reduce ? 0 : 1250) }
  }
  var stag = d.querySelector(".stag")
  function tagAt(p) { // a flat label beside the lit pin (3D text on a tilted plane reads badly)
    var sr = stage.getBoundingClientRect(), r = p.querySelector(".dot").getBoundingClientRect()
    stag.textContent = p.querySelector(".tag").textContent
    stag.style.transform = "translate(" + Math.round(r.left - sr.left - stag.offsetWidth - 18) + "px," + Math.round(r.top - sr.top - 6) + "px)"
    stag.classList.add("on")
  }
  function set(i) {
    if (i === cur) return
    cur = i
    var id = steps[i].dataset.p
    steps.forEach(function (s, k) { s.classList.toggle("on", k === i) })
    rail.forEach(function (a) { var on = a.dataset.p === id; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current") })
    Object.keys(pins).forEach(function (k) { pins[k].classList.toggle("on", k === id) })
    Object.keys(lns).forEach(function (k) { lns[k].classList.toggle("on", k === id) })
    if (jc) jc.textContent = (i + 1) + " / " + steps.length
    fly(id)
    var ra = d.querySelector(".rail a.on"); if (ra && desk.matches) { var r = ra.closest(".rail"); var top = ra.offsetTop - r.clientHeight / 2; if (Math.abs(r.scrollTop - top) > 60) r.scrollTop = top }
  }
  if (steps.length && "IntersectionObserver" in w) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) set(steps.indexOf(e.target)) })
    }, { rootMargin: "-48% 0px -48% 0px" })
    steps.forEach(function (s) { sio.observe(s) })
  }
  if (steps.length && reduce) steps.forEach(function (s) { s.classList.add("on") })
  w.addEventListener("resize", function () { if (cur > -1) fly(steps[cur].dataset.p) })

  // phone jump sheet
  var js = d.getElementById("jsheet"), jb = d.querySelector(".jb")
  if (js && jb && js.showModal) {
    jb.addEventListener("click", function () { js.showModal() })
    js.addEventListener("click", function (e) { if (e.target === js || e.target.closest("[data-jclose]") || e.target.closest("a")) js.close() })
  }

  // gallery
  var sets = [].slice.call(d.querySelectorAll(".gset")), tabs = [].slice.call(d.querySelectorAll(".gchips button")), gcap = d.querySelector(".gcap")
  var gi = 0, timer = null, inView = false, hold = false
  function load(s) { s.querySelectorAll("img[data-src]").forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src") }) }
  function show(i) {
    gi = (i + sets.length) % sets.length
    var old = sets.filter(function (s) { return s.classList.contains("on") })[0], nw = sets[gi]
    if (old && old !== nw) { old.classList.remove("on"); old.classList.add("out"); clearTimeout(old.t); old.t = setTimeout(function () { old.classList.remove("out"); if (!old.classList.contains("on")) old.hidden = true }, reduce ? 0 : 650) }
    clearTimeout(nw.t); nw.classList.remove("out"); nw.hidden = false; void nw.offsetWidth; nw.classList.add("on")
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === gi ? "true" : "false") })
    load(sets[gi]); load(sets[(gi + 1) % sets.length])
    if (gcap) gcap.textContent = tabs[gi] ? tabs[gi].firstChild.textContent : ""
  }
  tabs.forEach(function (t, k) { t.addEventListener("click", function () { show(k); hold = true }) })
  d.querySelectorAll("[data-g]").forEach(function (b) { b.addEventListener("click", function () { show(gi + (+b.dataset.g)); hold = true }) })
  var gal = d.getElementById("gallery")
  if (gal && sets.length) {
    gal.addEventListener("pointerenter", function () { hold = true }); gal.addEventListener("focusin", function () { hold = true })
    gal.addEventListener("pointerleave", function () { hold = false })
    var gio = new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) load(sets[gi]) }, { rootMargin: "200px 0px" })
    gio.observe(gal)
    if (!reduce) timer = setInterval(function () { if (inView && !hold && !d.hidden) show(gi + 1) }, 6000)
  }
})()
