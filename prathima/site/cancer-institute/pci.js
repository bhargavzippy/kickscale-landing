/* Prathima Cancer Institute mini-site (Webby, 12 Dec 2026): header, scroll-scrubbed hero, the ONE enquiry form, map facade,
   dataLayer events. No framework. The lead goes to the site's lead_url (settings.json) with brand "Prathima Cancer Institute",
   so the Apps Script writes it to that brand's tab. */
(function () {
  "use strict"
  var d = document, w = window
  var LEAD_URL = "https://script.google.com/macros/s/AKfycbwCswABPHUvr2sBO5cAZLRzZw5dUl-bsN58lVW4rJeO3-aYnFmsfqb_bSDB-wuxe066/exec", BRAND = "Prathima Cancer Institute", PAGE = "cancer-institute" + (d.body.className.replace(/^.*pg-(\S+).*$/, "$1") === "home" ? "" : "/" + d.body.className.replace(/^.*pg-(\S+).*$/, "$1"))
  var reduce = matchMedia("(prefers-reduced-motion: reduce)")
  function ev(name, p) { try { (w.dataLayer = w.dataLayer || []).push(Object.assign({ event: name, brand: BRAND }, p || {})) } catch (e) {} }
  d.addEventListener("click", function (e) { var a = e.target.closest("[data-ev]"); if (a) ev(a.dataset.ev, { location: "page" }) })

  // ---- header: solid once scrolled past the top (inner pages are solid from the start); phone menu
  var nav = d.getElementById("nav"), burger = nav.querySelector(".burger"), menu = d.getElementById("menu")
  function onScroll() { nav.classList.toggle("solid", nav.hasAttribute("data-solid") || scrollY > 24) }
  addEventListener("scroll", onScroll, { passive: true }); onScroll()
  function setMenu(open) { burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu"); menu.hidden = !open; if (open) nav.classList.add("solid"); else onScroll() }
  burger.addEventListener("click", function () { setMenu(menu.hidden) })
  menu.addEventListener("click", function (e) { if (e.target.closest("a,[data-book]")) setMenu(false) })
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus() } })
  d.addEventListener("click", function (e) { if (!menu.hidden && !nav.contains(e.target)) setMenu(false) })

  // ---- scroll depth 25/50/75/90 (one each per page view)
  var depth = [25, 50, 75, 90], sent = {}
  addEventListener("scroll", function () {
    var max = d.documentElement.scrollHeight - innerHeight; if (max <= 0) return
    var pc = scrollY / max * 100
    depth.forEach(function (n) { if (pc >= n && !sent[n]) { sent[n] = 1; ev("scroll", { percent: n }) } })
  }, { passive: true })

  // ---- HERO: scroll-scrubbed video (Bhargav's reference spec, pci/hero/HERO-SPEC.txt), adapted to the top of a real page.
  // The clips are ALL-INTRA (every frame a keyframe), so setting currentTime lands on the exact frame at once; with normal
  // GOPs every seek would decode from the last keyframe and the scrub would stutter.
  var track = d.querySelector("[data-track]")
  if (track && !reduce.matches) (function () {
    var root = d.documentElement, stage = track.querySelector("[data-stage]"), panelsBox = track.querySelector(".panels")
    root.classList.add("scrub"); stage.appendChild(panelsBox) // panels sit over the sticky stage
    var v = d.getElementById("clip"), meter = d.getElementById("meter"), boot = d.getElementById("boot"), bar = d.getElementById("bootBar"), pct = d.getElementById("bootPct")
    var panels = [].slice.call(track.querySelectorAll(".panel"))
    // Cue table over scroll progress 0..1 (= the 10 s clip): [enter start, fully in, leave start, gone]. Gaps = video only.
    // Story (Claude's timeline): 0-1.4 s intact cell, 1.4-5.1 s beams and cracks, 5.8-7.2 s breaks apart, 7.9-9.3 s dissolve.
    // Panel 3 never leaves (c2 > 1): it holds while the stage scrolls away and the institute content comes in.
    // v2 clip (12 Dec, dark): 0-2 s breathing cell, 2-4 s beams, 4-6 s cracks, 6-7 s white-gold FLARE (no text over it), 7-8 s shards, 8-10 s drift.
    var CUES = [[0.00, 0.00, 0.13, 0.19], [0.23, 0.29, 0.51, 0.57], [0.80, 0.86, 1.10, 1.20]], DRIFT = 22
    var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)) }
    var smooth = function (t) { return t * t * (3 - 2 * t) }
    var ramp = function (p, a, b) { return b <= a ? (p >= b ? 1 : 0) : smooth(clamp((p - a) / (b - a), 0, 1)) }
    var progress = 0, seekTo = 0, seekAt = 0, duration = 0, ready = false, inView = true
    var portrait = matchMedia("(orientation: portrait)").matches
    var URL_ = portrait ? v.dataset.srcP : v.dataset.src
    function readScroll() {
      var r = track.getBoundingClientRect(), max = track.offsetHeight - innerHeight
      progress = max > 0 ? clamp(-r.top / max, 0, 1) : 0
      inView = r.bottom > 0
      seekTo = progress * duration
    }
    function paint() {
      meter.style.transform = "scaleX(" + progress + ")"
      meter.style.opacity = inView && progress < 1 ? ".6" : "0"
      for (var i = 0; i < panels.length; i++) {
        var c = CUES[i], enter = ramp(progress, c[0], c[1]), leave = ramp(progress, c[2], c[3]), o = enter * (1 - leave)
        var y = (1 - enter) * DRIFT - leave * DRIFT
        panels[i].style.opacity = o.toFixed(3); panels[i].style.transform = "translate3d(0," + y.toFixed(2) + "px,0)"
        panels[i].style.pointerEvents = o > 0.6 ? "auto" : "none"
        panels[i].setAttribute("aria-hidden", o < 0.05 ? "true" : "false")
        panels[i].toggleAttribute("inert", o < 0.05)
      }
    }
    function frame() { // rAF loop, never cancelled; idles cheaply once the frame is reached
      if (ready && duration && inView) {
        var gap = seekTo - seekAt
        if (Math.abs(gap) > 0.0008) { seekAt += gap * 0.115; if (v.readyState >= 2 && !v.seeking) v.currentTime = seekAt }
      }
      paint(); requestAnimationFrame(frame)
    }
    function setProgress(f) { bar.style.transform = "scaleX(" + f + ")"; pct.textContent = "LOADING " + Math.round(f * 100) + "%" }
    var started = false
    function start() { if (started) return; started = ready = true; boot.classList.add("done"); v.classList.add("on"); readScroll(); seekAt = seekTo }
    var attached = false
    function attach(src) {
      if (attached) return; attached = true
      v.addEventListener("loadedmetadata", function () { duration = v.duration || 0; v.pause(); readScroll(); seekAt = seekTo; try { v.currentTime = seekAt } catch (e) {} })
      v.addEventListener("loadeddata", start); v.addEventListener("canplaythrough", start)
      v.addEventListener("error", function () { boot.classList.add("done") }) // the poster stays
      v.src = src; v.load()
      setTimeout(start, 12000)
    }
    // The whole clip is fetched as a Blob first: seeking inside an in-memory blob is near instant, while range requests to
    // the server turn the scrub into a slideshow. 15 s bail-out: abort and play from the URL instead.
    function preload() {
      if (!w.fetch || !w.AbortController) return attach(URL_)
      var ctl = new AbortController(), bail = setTimeout(function () { ctl.abort(); setProgress(1); attach(URL_) }, 15000)
      fetch(URL_, { signal: ctl.signal }).then(function (res) {
        if (!res.ok || !res.body) throw new Error("http")
        var total = +res.headers.get("content-length") || 0, got = 0, chunks = [], reader = res.body.getReader()
        return (function pump() {
          return reader.read().then(function (r) {
            if (r.done) return chunks
            chunks.push(r.value); got += r.value.length
            setProgress(total ? got / total : Math.min(0.95, got / 11e6)); return pump()
          })
        })()
      }).then(function (chunks) { clearTimeout(bail); setProgress(1); attach(URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }))) })
        .catch(function () { clearTimeout(bail); attach(URL_) })
    }
    // iOS paints nothing from a video that has never played: play + pause once on the first touch, wheel or key.
    var unlocked = false
    function unlock() { if (unlocked) return; unlocked = true; var p = v.play(); if (p && p.then) p.then(function () { v.pause() }).catch(function () {}) }
    ;["touchstart", "pointerdown", "wheel", "keydown"].forEach(function (t) { addEventListener(t, unlock, { once: true, passive: true }) })
    addEventListener("scroll", readScroll, { passive: true }); addEventListener("resize", readScroll)
    readScroll(); paint(); preload(); requestAnimationFrame(frame)
    // Switching to reduced motion mid-visit: drop the scrub, back to the stacked layout.
    reduce.addEventListener && reduce.addEventListener("change", function () { if (reduce.matches) location.reload() })
  })()

  // ---- WALKTHROUGH (Picasso): the building, frame by frame. Scroll progress over the pinned track picks the frame; each frame
  // cross-fades and makes a slow camera move (scale + drift). Reduced motion / no JS: frame 1, still.
  var walk = d.querySelector("[data-walk]")
  if (walk && !reduce.matches) (function () {
    var frames = [].slice.call(walk.querySelectorAll(".wf")), imgs = frames.map(function (f) { return f.querySelector("img") })
    var nEl = walk.querySelector("[data-walk-n]"), cEl = walk.querySelector("[data-walk-cap]"), ticks = [].slice.call(walk.querySelectorAll(".ticks i"))
    var N = frames.length, last = -1, want = 0, cur = 0, run = false
    imgs.forEach(function (im, i) { if (i < 2) im.loading = "eager" })
    function read() { var r = walk.getBoundingClientRect(), max = walk.offsetHeight - innerHeight; want = max > 0 ? Math.min(1, Math.max(0, -r.top / max)) : 0; if (!run && r.top < innerHeight && r.bottom > 0) { run = true; requestAnimationFrame(tick) } }
    function tick() {
      cur += (want - cur) * 0.14
      var f = cur * (N - 1), phone = innerWidth < 861
      for (var i = 0; i < N; i++) {
        var o = Math.max(0, 1 - Math.abs(f - i) * 1.6), local = Math.min(1, Math.max(0, (f - i + 1) / 2))
        frames[i].style.opacity = o.toFixed(3)
        if (o > 0) imgs[i].style.transform = "scale(" + (1.02 + local * (phone ? 0.05 : 0.1)).toFixed(4) + ") translate3d(" + ((0.5 - local) * (phone ? 1 : 2.4)).toFixed(2) + "%," + ((0.5 - local) * 1.2).toFixed(2) + "%,0)"
        if (o > 0.5 && i + 1 < N) imgs[i + 1].loading = "eager"
      }
      var k = Math.round(f)
      if (k !== last) { last = k; nEl.textContent = "0" + (k + 1) + " / 0" + N; cEl.textContent = frames[k].dataset.cap; ticks.forEach(function (t, j) { t.classList.toggle("on", j === k) }) }
      var r = walk.getBoundingClientRect()
      if (Math.abs(want - cur) > 0.0005 || (r.top < innerHeight && r.bottom > 0 && Math.abs(want - cur) > 0.0005)) requestAnimationFrame(tick); else run = false
    }
    addEventListener("scroll", read, { passive: true }); addEventListener("resize", read); read(); cur = want; run = true; requestAnimationFrame(tick)
  })()

  // ---- count-up on the glass numbers, once, when they come into view
  var counts = [].slice.call(d.querySelectorAll("[data-count]"))
  if (counts.length && w.IntersectionObserver && !reduce.matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting) return; io.unobserve(e.target)
      var el = e.target, to = +el.dataset.count, t0 = performance.now(), D = 1400
      ;(function step(t) { var p = Math.min(1, (t - t0) / D), v = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * v); if (p < 1) requestAnimationFrame(step) })(t0)
    }) }, { threshold: 0.6 })
    counts.forEach(function (el) { el.textContent = "0"; io.observe(el) })
  }

  // ---- treatment rail: prev / next, and depth (each photo drifts against the card as the rail moves)
  var rail = d.querySelector("[data-rail]")
  if (rail) (function () {
    var prev = d.querySelector("[data-rail-prev]"), next = d.querySelector("[data-rail-next]"), cards = [].slice.call(rail.children)
    function step(dir) { var c = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || 16); rail.scrollBy({ left: dir * c, behavior: reduce.matches ? "auto" : "smooth" }) }
    prev.addEventListener("click", function () { step(-1) }); next.addEventListener("click", function () { step(1) })
    var pend = false
    function paint() {
      pend = false; var rr = rail.getBoundingClientRect(), mid = rr.left + rr.width / 2
      prev.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4
      if (reduce.matches) return
      cards.forEach(function (c) { var r = c.getBoundingClientRect(), off = (r.left + r.width / 2 - mid) / rr.width; c.style.setProperty("--px", (Math.max(-1, Math.min(1, off)) * -7).toFixed(2) + "%") })
    }
    rail.addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(paint) } }, { passive: true }); addEventListener("resize", paint); paint()
  })()

  // ---- insurance and schemes: every logo is a button that opens a small sheet; "Check my cover" opens the form with the
  // concern "Insurance or scheme question" and the scheme or insurer named in the message.
  var cover = d.getElementById("cover")
  if (cover) (function () {
    var q = function (s) { return cover.querySelector(s) }, current = null
    var TYPE = { scheme: "Government scheme", insurer: "Health insurer", tpa: "Third party administrator (TPA)" }
    function how(t, n) {
      return t === "scheme" ? "Prathima Cancer Institute accepts " + n + ". Whether a treatment is covered depends on your eligibility and the scheme's approval, so our insurance desk checks it with you before admission."
        : t === "insurer" ? "Prathima Cancer Institute is on " + n + "'s list for cashless treatment. What your policy pays depends on your plan, so our insurance desk checks it with " + n + " or your TPA before admission."
        : "Prathima Cancer Institute works with " + n + ". If your insurer uses " + n + ", our insurance desk handles the approval with them before admission."
    }
    function bring(t, card) {
      var b = t === "scheme" ? [card || "Your scheme card", "Aadhaar or another photo ID"] : ["Your health insurance card or policy number", "Photo ID of the patient and of the policy holder"]
      return b.concat(["Earlier reports, scans and prescriptions"])
    }
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cover]"); if (!b) return
      current = b; var n = b.dataset.name, t = b.dataset.type
      q("[data-cv-logo]").innerHTML = b.dataset.img ? '<img src="' + b.dataset.img + '" alt="">' : '<span class="lg-word"><b>' + n + '</b></span>'
      q("[data-cv-type]").textContent = TYPE[t]; q("[data-cv-name]").textContent = n; q("[data-cv-how]").textContent = how(t, n)
      q("[data-cv-bring]").innerHTML = bring(t, b.dataset.card).map(function (x) { return "<li>" + x + "</li>" }).join("")
      cover.showModal ? cover.showModal() : cover.setAttribute("open", ""); ev("cover_open", { scheme: n })
    })
    cover.addEventListener("click", function (e) { if (e.target === cover || e.target.closest("[data-close]")) cover.close() })
    cover.addEventListener("close", function () { if (current && !d.getElementById("quote").open) current.focus() })
    q("[data-cv-check]").addEventListener("click", function () {
      var n = current.dataset.name; cover.close()
      w.pciOpenQuote("", "Insurance or scheme question", "Scheme or insurer: " + n + ". Please check my cover.")
    })
  })()

  // ---- the ONE enquiry form: inline (#q-home) on Home and Contact, moved into the dialog while it is open
  var dlg = d.getElementById("quote"), form = d.getElementById("qf")
  if (!form) return
  var state = d.getElementById("q-state"), done = d.getElementById("q-done"), qbody = d.getElementById("qbody"), home = d.getElementById("q-home"), slot = d.getElementById("q-slot"), started = false
  function istDate(add) { return new Date(Date.now() + 5.5 * 3600e3 + add * 864e5).toISOString().slice(0, 10) }
  var date = d.getElementById("q-date"); date.min = istDate(0); date.max = istDate(180)
  function fresh() { form.hidden = false; done.hidden = true; state.textContent = ""; state.removeAttribute("data-s") }
  function openQuote(doctor, concern, msg) {
    fresh(); slot.appendChild(qbody)
    if (doctor) form.doctor.value = doctor
    if (concern) form.concern.value = concern
    if (msg) form.message.value = msg
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "")
    setTimeout(function () { d.getElementById("q-name").focus() }, 30)
    ev("form_open", { form: "pci_appointment" })
  }
  d.addEventListener("click", function (e) { var b = e.target.closest("[data-book]"); if (b) { e.preventDefault(); openQuote(b.dataset.doctor || "", b.dataset.concern || "", b.dataset.msg || "") } })
  w.pciOpenQuote = openQuote
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() })
  dlg.addEventListener("close", function () { if (home) home.appendChild(qbody); fresh() })
  done.querySelector("[data-again]").addEventListener("click", function () { if (dlg.open && !home) { fresh(); d.getElementById("q-name").focus() } else if (dlg.open) dlg.close(); else { fresh(); d.getElementById("q-name").focus() } })
  form.addEventListener("input", function () { if (!started) { started = true; ev("form_start", { form: "pci_appointment" }) } })

  var MSG = {
    name: function (el) { return el.value.trim().length >= 2 ? "" : "Enter the patient's name." },
    mobile: function (el) { var n = el.value.replace(/\D/g, ""), cc = form.cc.value; return !n ? "Enter a mobile number." : cc === "91" ? (/^[6-9]\d{9}$/.test(n) ? "" : "Enter a 10 digit mobile number.") : (n.length >= 6 && n.length <= 12 ? "" : "Enter a valid mobile number.") },
    email: function (el) { return !el.value || el.checkValidity() ? "" : "Enter a valid email, or leave it empty." },
    date: function (el) { return !el.value ? "Choose a preferred date." : el.value < el.min ? "Choose today or a later date." : el.value > el.max ? "Choose a date within the next 6 months." : "" },
    concern: function (el) { return el.value ? "" : "Choose how we can help." }
  }
  function check(el) {
    var m = MSG[el.name] ? MSG[el.name](el) : ""
    el.setAttribute("aria-invalid", m ? "true" : "false")
    var e = d.getElementById(el.id + "-e"); if (e) e.textContent = m
    return !m
  }
  form.addEventListener("change", function (e) { if (MSG[e.target.name] && e.target.getAttribute("aria-invalid")) check(e.target); if (e.target.name === "cc") check(form.mobile) })
  function leadId() { var k = "prathima-lead-id", id = ""; try { id = localStorage.getItem(k) || "" } catch (x) {} if (!id) { id = w.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); try { localStorage.setItem(k, id) } catch (x) {} } return id }
  form.addEventListener("submit", function (e) {
    e.preventDefault()
    var bad = null
    Object.keys(MSG).forEach(function (k) { var el = form.elements[k]; if (!check(el) && !bad) bad = el })
    if (bad) { bad.focus(); state.dataset.s = "fail"; state.textContent = "Please check the highlighted fields."; return }
    var f = form.elements, mob = f.mobile.value.replace(/\D/g, ""), cc = f.cc.value, full = "+" + cc + " " + mob
    var need = "Appointment request. " + f.concern.value + ". Preferred date: " + f.date.value + ". Doctor: " + (f.doctor.value || "No preference") + "." + (f.message.value.trim() ? " Message: " + f.message.value.trim() : "") + " Mobile: " + full + "."
    var q = new URLSearchParams(location.search)
    var row = { lead_id: leadId(), name: f.name.value.trim(), mobile: cc === "91" ? mob : cc + mob, email: f.email.value.trim(), need: need,
      brand: BRAND, sheet: BRAND, page: PAGE, source: dlg.open ? "appointment-dialog" : "appointment-form", at: new Date().toISOString(),
      preferred_date: f.date.value, concern: f.concern.value, doctor: f.doctor.value, message: f.message.value.trim(), mobile_full: full,
      utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "", utm_campaign: q.get("utm_campaign") || "", utm_term: q.get("utm_term") || "", utm_content: q.get("utm_content") || "",
      gclid: q.get("gclid") || "", fbclid: q.get("fbclid") || "", referrer: d.referrer || "", landing: location.href.split("#")[0] }
    var btn = form.querySelector("[type=submit]"); btn.disabled = true; state.removeAttribute("data-s"); state.textContent = "Sending"
    fetch(LEAD_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(row) })
      .then(function (res) { return res.json().catch(function () { return {} }).then(function (body) { if (!(res.ok && body.ok)) throw new Error("not saved") }) })
      .then(function () {
        ev("form_submit", { form: "pci_appointment", concern: f.concern.value }); try { w.pgConversion && w.pgConversion("pci_appointment") } catch (x) {}
        form.reset(); started = false; form.hidden = true; done.hidden = false; done.focus()
      })
      .catch(function () { state.dataset.s = "fail"; state.textContent = "Not sent. Please try again, or call 93451 08108." })
      .then(function () { btn.disabled = false })
  })

  // ---- map facade: Google Maps loads only when asked
  var map = d.querySelector("[data-map]")
  if (map) map.querySelector("[data-map-load]").addEventListener("click", function () {
    map.innerHTML = '<iframe title="Map: Prathima Cancer Institute, Warangal" src="' + map.dataset.map + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>'
  })
})()
