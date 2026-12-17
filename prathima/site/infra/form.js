/* Prathima Infrastructure enquiry form behaviour (Webby, 15 Dec 2026). Pairs with form.mjs (HTML) and form.css.
   ONE form node (.iff): lives in the Contact section, moves into the side panel (#if-panel) while it is open.
   Every Continue saves in the background to the site's lead_url (build replaces https://script.google.com/macros/s/AKfycbwCswABPHUvr2sBO5cAZLRzZw5dUl-bsN58lVW4rJeO3-aYnFmsfqb_bSDB-wuxe066/exec) with partial:true;
   Send saves partial:false. One lead_id per person, sent on every step, so the Sheet row is updated, never duplicated.
   window.ifOpenEnquiry({ about, project }) opens the panel at step 2 with those prefilled. [data-enquire] buttons
   (data-about, data-project) call it too. The site's Call float already steps aside while a dialog is open. */
(function () {
  "use strict"
  var d = document, w = window
  var LEAD_URL = "https://script.google.com/macros/s/AKfycbwCswABPHUvr2sBO5cAZLRzZw5dUl-bsN58lVW4rJeO3-aYnFmsfqb_bSDB-wuxe066/exec", BRAND = "Prathima Infrastructure", FORM = "infra_enquiry"
  function init() {
    var root = d.querySelector("[data-iff]"); if (!root || root.dataset.ready) return; root.dataset.ready = "1"
    var form = root.querySelector("form"), done = root.querySelector(".iff-done"), state = form.querySelector(".iff-state")
    var steps = form.querySelectorAll(".iff-s"), F = form.elements
    var home = root.parentNode, dlg = d.getElementById("if-panel"), slot = dlg && dlg.querySelector(".ifp-slot"), opener = null
    var step = 1, saved = false

    function ev(name, p) { try { (w.dataLayer = w.dataLayer || []).push(Object.assign({ event: name, brand: BRAND, form: FORM }, p || {})) } catch (e) {} }
    function leadId(fresh) {
      var k = "prathima-lead-id", id = ""
      try { id = fresh ? "" : localStorage.getItem(k) || "" } catch (x) {}
      if (!id) { id = w.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); try { localStorage.setItem(k, id) } catch (x) {} }
      return id
    }

    function show(n, focus) {
      step = n; form.dataset.step = n; bar()
      Array.prototype.forEach.call(steps, function (s) { s.hidden = +s.dataset.s !== n })
      Array.prototype.forEach.call(form.querySelectorAll(".iff-steps li"), function (li) {
        var k = +li.dataset.n; li.classList.toggle("done", k < n); if (k === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current")
      })
      if (focus !== false) {
        var s = steps[n - 1], t = s.querySelector("input[type=radio]:checked") || s.querySelector("input,select,textarea,button")
        if (n === 3) t = F.name
        if (t) t.focus({ preventScroll: true })
      }
    }
    function pick(k, v) {
      Array.prototype.forEach.call(form.querySelectorAll('input[name="' + k + '"]'), function (r) { r.checked = r.value === v })
      err(k, "")
    }

    // ---- validation: shown on Continue/Send, each message clears as soon as that field is touched
    var MSG = {
      who: function () { return F.who.value ? "" : "Choose who you are." },
      about: function () { return F.about.value ? "" : "Choose what it is about." },
      name: function () { return F.name.value.trim().length >= 2 ? "" : "Enter your name." },
      org: function () { return F.org.value.trim().length >= 2 ? "" : "Enter your organisation or department." },
      phone: function () { var n = F.phone.value.replace(/\D/g, ""); return !n ? "Enter a mobile number." : F.cc.value === "91" ? (/^[6-9]\d{9}$/.test(n) ? "" : "Enter a 10 digit mobile number.") : (n.length >= 6 && n.length <= 12 ? "" : "Enter a valid mobile number.") },
      email: function () { var v = F.email.value.trim(); return v ? (F.email.checkValidity() ? "" : "Enter a valid email.") : (F.pref.value === "Email" ? "Enter an email, or choose Call or WhatsApp." : "") }
    }
    function err(k, m) {
      var e = d.getElementById(root.id + "-" + k + "-e"); if (e) e.textContent = m
      var el = F[k]; if (el && el.setAttribute) el.setAttribute("aria-invalid", m ? "true" : "false")
      return !m
    }
    function check(keys) { var bad = null; keys.forEach(function (k) { if (!err(k, MSG[k]()) && !bad) bad = k }); return bad }
    form.addEventListener("input", function (e) { var k = e.target.name; if (k && MSG[k] && (e.target.type === "radio" || e.target.getAttribute("aria-invalid") === "true")) err(k, "") })
    form.addEventListener("change", function (e) { if (e.target.name === "pref" || e.target.name === "cc") { err("email", ""); err("phone", "") } })

    // ---- the record: everything given so far
    function row(partial) {
      var q = new URLSearchParams(location.search), mob = F.phone.value.replace(/\D/g, ""), cc = F.cc.value
      var r = {
        lead_id: leadId(), partial: partial, step: step, brand: BRAND, sheet: BRAND, page: "infra", source: "contact-form", placement: dlg && dlg.open ? "panel" : "section", at: new Date().toISOString(),
        who: F.who.value, about: F.about.value, project: F.project.value.trim(),
        name: F.name.value.trim(), designation: F.designation.value.trim(), organisation: F.org.value.trim(), mobile: mob ? (cc === "91" ? mob : cc + mob) : "", mobile_full: mob ? "+" + cc + " " + mob : "",
        email: F.email.value.trim(), preferred_contact: step === 3 ? F.pref.value : "", good_time: step === 3 ? F.time.value : "", message: F.message.value.trim(),
        utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "", utm_campaign: q.get("utm_campaign") || "", utm_term: q.get("utm_term") || "", utm_content: q.get("utm_content") || "",
        gclid: q.get("gclid") || "", fbclid: q.get("fbclid") || "", referrer: d.referrer || "", landing: location.href.split("#")[0]
      }
      r.need = "Infrastructure enquiry. " + [r.who, r.about && "About " + r.about, r.project && "Project: " + r.project, r.organisation && "Organisation: " + r.organisation + (r.designation ? " (" + r.designation + ")" : ""),
        r.preferred_contact && "Contact by " + r.preferred_contact + (r.good_time ? ", " + r.good_time : ""), r.message && "Message: " + r.message.replace(/[.!?]+$/, "")].filter(Boolean).join(". ") + "."
      return r
    }
    function post(r) {
      return fetch(LEAD_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(r) })
        .then(function (res) { return res.json().catch(function () { return {} }).then(function (b) { if (!(res.ok && b.ok)) throw new Error("not saved") }) })
    }
    // background save: never blocks the visitor; a failure is simply covered by the next step's save
    function save() { post(row(true)).catch(function () {}); ev("form_step", { step: step, who: F.who.value, about: F.about.value }) }

    function next() {
      var k = step === 1 ? "who" : "about"
      if (check([k])) { form.querySelector('input[name="' + k + '"]').focus(); return }
      save(); show(step + 1)
    }
    form.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return
      if (b.hasAttribute("data-next")) next()
      else if (b.hasAttribute("data-back")) show(step - 1)
    })
    // step 1: a tap or click on a choice is the Continue (arrow keys only move the choice; Enter or Continue goes on)
    var tapped = false
    form.addEventListener("pointerdown", function (e) { tapped = !!e.target.closest('[data-s="1"] .iff-o') })
    form.addEventListener("change", function (e) { if (e.target.name === "who" && tapped) { tapped = false; setTimeout(next, 160) } })
    form.addEventListener("keydown", function (e) { if (e.key === "Enter" && step < 3 && e.target.tagName === "INPUT") { e.preventDefault(); next() } })
    function bar() { // R3: 3 segments + "Step n of 3" + the step's name (from the screen-reader list)
      Array.prototype.forEach.call(form.querySelectorAll(".iff-seg3 i"), function (g, i) { g.classList.toggle("on", i < step) })
      var pn = form.querySelector("[data-pn]"), pl = form.querySelector("[data-pl]"), nm = form.querySelectorAll(".iff-steps li span")
      if (pn) pn.textContent = pn.textContent.replace(/\d/, step); if (pl && nm[step - 1]) pl.textContent = nm[step - 1].textContent
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault()
      var bad = check(["name", "org", "phone", "email"])
      if (bad) { F[bad].focus(); state.dataset.s = "fail"; state.textContent = "Please check the highlighted fields."; return }
      var btn = form.querySelector("[type=submit]"), r = row(false); btn.disabled = true; state.removeAttribute("data-s"); state.textContent = "Sending"
      post(r).then(function () {
        ev("generate_lead", { who: r.who, about: r.about }); try { w.pgConversion && w.pgConversion(FORM) } catch (x) {}
        saved = true; form.hidden = true; done.hidden = false; done.focus()
      }).catch(function () { state.dataset.s = "fail"; state.textContent = "Not sent. Please try again, or call 040 2355 4126." })
        .then(function () { btn.disabled = false })
    })
    function reset() {
      if (saved) { leadId(true); saved = false } // a second enquiry is a new record; until Send it stays the same one
      form.reset()
      Array.prototype.forEach.call(form.querySelectorAll(".iff-e"), function (p) { p.textContent = "" })
      state.textContent = ""; form.hidden = false; done.hidden = true; show(1, false)
    }
    done.querySelector("[data-again]").addEventListener("click", function () { reset(); show(1) })

    // ---- mic on the message (Web Speech, en-IN; hidden where the browser has none). Final phrases are appended, never rewritten.
    var SR = w.SpeechRecognition || w.webkitSpeechRecognition, mic = form.querySelector("[data-mic]"), rec = null
    if (SR && mic) {
      mic.hidden = false
      mic.addEventListener("click", function () {
        if (rec) { rec.stop(); return }
        rec = new SR(); rec.lang = "en-IN"; rec.continuous = true; rec.interimResults = false
        rec.onresult = function (e) {
          for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) {
            var t = e.results[i][0].transcript.trim(), v = F.message.value; if (!t) continue
            if (!v.trim() || /[.?!]\s*$/.test(v)) t = t.charAt(0).toUpperCase() + t.slice(1)
            if (!/[.?!,]$/.test(t)) t += "."
            F.message.value = v + (v && !/\s$/.test(v) ? " " : "") + t
          }
        }
        rec.onend = rec.onerror = function () { rec = null; mic.setAttribute("aria-pressed", "false") }
        try { rec.start(); mic.setAttribute("aria-pressed", "true") } catch (x) { rec = null }
      })
    }

    // ---- side panel: the same node moves in, and back home on close
    function open(o) {
      if (!dlg) return
      o = o || {}; opener = d.activeElement
      if (form.hidden) reset() // after a sent enquiry start clean; a half-filled one keeps its answers
      slot.appendChild(root)
      if (o.about) { pick("about", o.about); if (o.project) F.project.value = o.project }
      dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "")
      show(o.about ? 2 : 1)
      ev("form_open", { about: o.about || "", project: o.project || "" })
    }
    w.ifOpenEnquiry = function (o) { open(o && o.type ? {} : o) } // safe as a plain onclick handler
    d.addEventListener("click", function (e) { var b = e.target.closest("[data-enquire]"); if (b) { e.preventDefault(); open({ about: b.dataset.about || "", project: b.dataset.project || "" }) } })
    if (dlg) {
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() })
      dlg.addEventListener("close", function () { if (rec) rec.stop(); home.appendChild(root); if (opener && opener.focus) opener.focus(); opener = null })
      // focus trap: Tab and Shift+Tab wrap inside the panel (showModal already makes the page behind inert)
      dlg.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") return
        var f = Array.prototype.filter.call(dlg.querySelectorAll("button,input:not([type=hidden]),select,textarea,[tabindex='0']"), function (x) { return !x.disabled && x.offsetParent !== null })
        if (!f.length) return
        var a = f[0], z = f[f.length - 1]
        if (e.shiftKey && d.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus() }
      })
    }
    show(1, false)
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", init); else init()
})()
