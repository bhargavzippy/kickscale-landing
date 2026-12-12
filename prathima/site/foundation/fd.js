/* Prathima Foundation mini-site (Picasso, 12 Dec 2026): header, hero (bloom once and hold, cursor ring + lagging pill),
   reveals, count-ups, proof rows, programme grid, the ONE enquiry form, dataLayer events. No framework.
   The lead goes to the site's lead_url (settings.json) with brand and sheet "Prathima Foundation". */
(function () {
  "use strict"
  var d = document, w = window
  var LEAD_URL = "https://script.google.com/macros/s/AKfycbwCswABPHUvr2sBO5cAZLRzZw5dUl-bsN58lVW4rJeO3-aYnFmsfqb_bSDB-wuxe066/exec", BRAND = "Prathima Foundation"
  var PAGE = "foundation" + (d.body.className.match(/pg-(\S+)/)[1] === "home" ? "" : "/" + d.body.className.match(/pg-(\S+)/)[1])
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  function ev(name, p) { try { (w.dataLayer = w.dataLayer || []).push(Object.assign({ event: name, brand: BRAND }, p || {})) } catch (e) {} }
  d.addEventListener("click", function (e) { var a = e.target.closest("[data-ev]"); if (a) ev(a.dataset.ev, { location: "page" }) })

  // ---- header: glass once scrolled (inner pages too, from 24px); phone menu
  var nav = d.getElementById("nav"), burger = nav.querySelector(".burger"), menu = d.getElementById("menu")
  function onScroll() { nav.classList.toggle("solid", scrollY > 24 || !menu.hidden) }
  addEventListener("scroll", onScroll, { passive: true }); onScroll()
  function setMenu(open) { burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu"); menu.hidden = !open; onScroll() }
  burger.addEventListener("click", function () { setMenu(menu.hidden) })
  menu.addEventListener("click", function (e) { if (e.target.closest("a,[data-ask]")) setMenu(false) })
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus() } })
  d.addEventListener("click", function (e) { if (!menu.hidden && !nav.contains(e.target)) setMenu(false) })

  // ---- HERO: the clip blooms once and holds the open bloom (no loop: a loop would snap back to the bud)
  var vid = d.querySelector(".hero .vid"), hero = d.querySelector(".hero")
  if (vid) {
    var portrait = matchMedia("(max-aspect-ratio: 4/5)").matches
    if (portrait) vid.poster = vid.dataset.portraitPoster
    if (reduce) { vid.removeAttribute("autoplay"); vid.pause(); Array.prototype.forEach.call(vid.querySelectorAll("source"), function (s) { s.remove() }); vid.load() }
    else {
      vid.addEventListener("ended", function () { try { vid.currentTime = Math.max(0, vid.duration - 0.04) } catch (e) {} vid.pause(); hero.classList.add("still-on", "held") })
      // autoplay blocked (iOS Low Power Mode, data saver) or stalled: fade to the open-bloom still, never sit on the bud
      var still = function () { if (vid.currentTime < 0.2) hero.classList.add("still-on") }
      var p = vid.play(); if (p && p.catch) p.catch(still)
      setTimeout(still, 4500)
    }
    // cursor ring follows instantly; the glass pill lags (LERP .08) and its scale lerps (.15). Fine pointers only.
    var cur = hero.querySelector(".cur")
    if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches && cur) {
      var ring = cur.querySelector(".ring"), pill = cur.querySelector(".pillc"), mx = 0, my = 0, px = 0, py = 0, s = 1, st = 1, raf = 0, onBtn = false
      function tick() {
        px += (mx - px) * 0.08; py += (my - py) * 0.08; s += (st - s) * 0.15
        pill.style.transform = "translate(" + (px + 26) + "px," + (py + 26) + "px) scale(" + s.toFixed(3) + ")"
        raf = Math.abs(mx - px) + Math.abs(my - py) + Math.abs(st - s) > 0.1 ? requestAnimationFrame(tick) : 0
      }
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top
        onBtn = !!e.target.closest("a,button"); cur.classList.add("on"); cur.classList.toggle("btn", onBtn); st = onBtn ? 0.6 : 1
        ring.style.transform = "translate(" + mx + "px," + my + "px) scale(" + (onBtn ? 1.6 : 1) + ")"
        if (!raf) raf = requestAnimationFrame(tick)
      })
      hero.addEventListener("pointerleave", function () { cur.classList.remove("on") })
    }
  }

  // ---- reveals + count-ups (once each)
  function count(el) {
    var to = +el.dataset.count; if (reduce || !to) return
    var t0 = performance.now(), dur = to > 100 ? 1600 : 1100
    ;(function f(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(f) })(t0)
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return
      e.target.classList.add("in"); io.unobserve(e.target)
      Array.prototype.forEach.call(e.target.querySelectorAll("[data-count]"), count)
    })
  }, { rootMargin: "0px 0px -12% 0px" })
  Array.prototype.forEach.call(d.querySelectorAll("[data-r], [data-rg], .step"), function (el) { io.observe(el) })

  // ---- pause the orbs while they are off screen
  var loop = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("off", !e.isIntersecting) }) })
  Array.prototype.forEach.call(d.querySelectorAll(".contact"), function (el) { loop.observe(el) })

  // ---- the ONE enquiry form: inline (#q-home) in the contact section, moved into the dialog while it is open
  var dlg = d.getElementById("ask"), form = d.getElementById("qf")
  if (!form) return
  var state = d.getElementById("q-state"), done = d.getElementById("q-done"), qbody = d.getElementById("qbody"), home = d.getElementById("q-home"), slot = d.getElementById("q-slot"), started = false
  var centreF = d.getElementById("q-centre-f")
  function syncCentre() { centreF.hidden = form.topic.value !== "Join a skill course"; if (centreF.hidden) { form.centre.value = ""; form.centre.removeAttribute("aria-invalid"); d.getElementById("q-centre-e").textContent = "" } }
  form.topic.addEventListener("change", syncCentre)
  function fresh() { form.hidden = false; done.hidden = true; state.textContent = ""; state.removeAttribute("data-s") }
  function openAsk(topic) {
    fresh(); slot.appendChild(qbody)
    if (topic) { form.topic.value = topic; syncCentre() }
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "")
    setTimeout(function () { d.getElementById("q-name").focus() }, 30)
    ev("form_open", { form: "foundation_enquiry", topic: topic || "" })
  }
  d.addEventListener("click", function (e) { var b = e.target.closest("[data-ask]"); if (b) { e.preventDefault(); openAsk(b.dataset.topic || "") } })
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() })
  dlg.addEventListener("close", function () { if (home) home.appendChild(qbody); fresh() })
  done.querySelector("[data-again]").addEventListener("click", function () { if (dlg.open && home) dlg.close(); else { fresh(); d.getElementById("q-name").focus() } })
  form.addEventListener("input", function () { if (!started) { started = true; ev("form_start", { form: "foundation_enquiry" }) } })

  var MSG = {
    name: function (el) { return el.value.trim().length >= 2 ? "" : "Enter your name." },
    mobile: function (el) { var n = el.value.replace(/\D/g, ""), cc = form.cc.value; return !n ? "Enter a mobile number." : cc === "91" ? (/^[6-9]\d{9}$/.test(n) ? "" : "Enter a 10 digit mobile number.") : (n.length >= 6 && n.length <= 12 ? "" : "Enter a valid mobile number.") },
    email: function (el) { return !el.value || el.checkValidity() ? "" : "Enter a valid email, or leave it empty." },
    topic: function (el) { return el.value ? "" : "Choose what you are asking about." },
    centre: function (el) { return centreF.hidden || el.value ? "" : "Choose a centre." }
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
    var need = "Foundation enquiry. " + f.topic.value + "." + (f.centre.value ? " Centre: " + f.centre.value + "." : "") + (f.town.value.trim() ? " Town or village: " + f.town.value.trim() + "." : "") + (f.message.value.trim() ? " Message: " + f.message.value.trim() : "") + " Mobile: " + full + "."
    var q = new URLSearchParams(location.search)
    var row = { lead_id: leadId(), name: f.name.value.trim(), mobile: cc === "91" ? mob : cc + mob, email: f.email.value.trim(), need: need,
      brand: BRAND, sheet: BRAND, page: PAGE, source: dlg.open ? "enquiry-dialog" : "enquiry-form", at: new Date().toISOString(),
      topic: f.topic.value, centre: f.centre.value, town: f.town.value.trim(), message: f.message.value.trim(), mobile_full: full,
      utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "", utm_campaign: q.get("utm_campaign") || "", utm_term: q.get("utm_term") || "", utm_content: q.get("utm_content") || "",
      gclid: q.get("gclid") || "", fbclid: q.get("fbclid") || "", referrer: d.referrer || "", landing: location.href.split("#")[0] }
    var btn = form.querySelector("[type=submit]"); btn.disabled = true; state.removeAttribute("data-s"); state.textContent = "Sending"
    fetch(LEAD_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(row) })
      .then(function (res) { return res.json().catch(function () { return {} }).then(function (body) { if (!(res.ok && body.ok)) throw new Error("not saved") }) })
      .then(function () {
        ev("form_submit", { form: "foundation_enquiry", topic: f.topic.value }); try { w.pgConversion && w.pgConversion("foundation_enquiry") } catch (x) {}
        form.reset(); syncCentre(); started = false; form.hidden = true; done.hidden = false; done.focus()
      })
      .catch(function () { state.dataset.s = "fail"; state.textContent = "Not sent. Please try again, or call +91 40 2355 4125." })
      .then(function () { btn.disabled = false })
  })
})()
