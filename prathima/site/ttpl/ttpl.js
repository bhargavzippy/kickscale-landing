// TTPL pages (Webby, 11 Dec 2026): one booking form (project-aware), "Plan a visit" buttons, home popup, film facade, reveals.
// Booking posts to the live Apps Script (R5 endpoint) with a project field. Every attempt is also kept in localStorage pg_leads.
// Empty, unreachable or non-JSON answer = saved on this device, never "invite sent".
(() => {
const BOOKING_URL = 'https://script.google.com/macros/s/AKfycbybjzck0gdx63JkP7UvBK-cD-qvd_zM3hMBW3-G33d2WnjFQ1IVm3IZyqKuDXv0OOwt9A/exec';
const B = '/prathima/site/';
const $ = (id) => document.getElementById(id), root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const CALL1 = document.querySelector('.t-calls a'); // the page's own first call line (hub 040 6688 8888, project pages their brochure number)
const PHONE = CALL1 ? CALL1.textContent.replace(/^Call /, '') : '040 6688 8888', TEL = CALL1 ? CALL1.getAttribute('href').slice(4) : '+914066888888';

// ---------------- booking
const form = $('lead');
const fProj = $('fProj'), fName = $('fName'), fMob = $('fMob'), fEmail = $('fEmail'), fType = $('fType');
const fDate = $('fDate'), fHour = $('fHour'), fMin = $('fMin'), fAp = $('fAp'), tRow = $('tRow'), bGo = $('bGo'), fMsg = $('fMsg'), done = $('done');
const TYPES = JSON.parse(form.dataset.types), RERA = JSON.parse(form.dataset.rera);
const AP = [...fAp.querySelectorAll('button')];
const isSel = fProj.tagName === 'SELECT';
function setTypes(proj, keep) {
  const list = TYPES[proj] || [], cur = keep ?? fType.value;
  fType.innerHTML = '<option value="" disabled selected>Choose a home type</option>' + list.map((o) => `<option value="${o.v}">${o.l}</option>`).join('');
  fType.disabled = !list.length; if (list.some((o) => o.v === cur)) fType.value = cur;
  $('bRera').textContent = RERA[proj] ? form.dataset.reraLine.replace('{rera}', RERA[proj]) : '';
}
if (isSel) fProj.addEventListener('change', () => { setErr(fProj, $('eProj'), ''); setTypes(fProj.value); });
function leadId() { let id = localStorage.getItem('prathima-lead-id'); if (!id) { id = crypto.randomUUID(); localStorage.setItem('prathima-lead-id', id); } return id; }
const SLOTS = Array.from({ length: 16 }, (_, i) => 600 + 30 * i);   // 10:00 AM .. 5:30 PM starts, 60 min visits
const parts = (m) => ({ h: (m / 60 | 0) % 12 || 12, mm: String(m % 60).padStart(2, '0'), p: m < 720 ? 'AM' : 'PM' });
const label = (m) => { const x = parts(m); return `${x.h}:${x.mm} ${x.p}`; };
function istNow() { const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${o.year}-${o.month}-${o.day}`, min: +o.hour * 60 + +o.minute }; }
const addDays = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const fmtD = (ymd, o) => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
const longDate = (ymd) => fmtD(ymd, { weekday: 'long' }) + ', ' + fmtD(ymd, { day: 'numeric', month: 'long' });
const openSlots = (ymd) => { const n = istNow(); return ymd === n.day ? SLOTS.filter((m) => m > n.min) : SLOTS; };
function setErr(inp, el, msg) { el.textContent = msg; inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
let ap = '';
const chosen = () => { if (!fHour.value || !ap) return -1; return (+fHour.value % 12 + (ap === 'PM' ? 12 : 0)) * 60 + +fMin.value; };
function setAp(p) { ap = p; AP.forEach((b) => { const on = b.dataset.p === p; b.setAttribute('aria-checked', on); b.tabIndex = on || (!p && b === AP[0]) ? 0 : -1; }); }
function setSlot(m) { const x = parts(m); fHour.value = String(x.h); fMin.value = x.mm; setAp(x.p); }
function refresh() {
  const open = openSlots(fDate.value || fDate.min);
  [...fHour.options].slice(1).forEach((o) => { o.disabled = !open.some((m) => parts(m).h === +o.value); });
  [...fMin.options].forEach((o) => { o.disabled = !!fHour.value && !open.some((m) => parts(m).h === +fHour.value && parts(m).mm === o.value); });
  AP.forEach((b) => { b.disabled = !open.some((m) => parts(m).p === b.dataset.p); });
  return open;
}
function correct(target) { const open = refresh(); if (!open.length) return; setSlot(open.reduce((a, m) => Math.abs(m - target) < Math.abs(a - target) ? m : a)); refresh(); setErr(tRow, $('eTime'), ''); }
function setDates() { const n = istNow(), first = openSlots(n.day).length ? n.day : addDays(n.day, 1); fDate.min = first; fDate.max = addDays(n.day, 60); }
setDates(); refresh();
fDate.addEventListener('change', () => { setErr(fDate, $('eDate'), ''); const m = chosen(), open = refresh();
  if (m >= 0 && !open.includes(m)) { fHour.value = ''; setAp(''); refresh(); setErr(tRow, $('eTime'), 'That time has passed today. Please choose a later slot.'); } });
fHour.addEventListener('change', () => { const h = +fHour.value, p = h >= 10 && h <= 11 ? 'AM' : 'PM'; correct((h % 12 + (p === 'PM' ? 12 : 0)) * 60 + +fMin.value); });
fMin.addEventListener('change', () => { const m = chosen(); if (m >= 0) correct(m); });
function pickAp(p) { if (!fHour.value) { setAp(p); refresh(); return; } correct((+fHour.value % 12 + (p === 'PM' ? 12 : 0)) * 60 + +fMin.value); }
fAp.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) pickAp(b.dataset.p); });
fAp.addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault();
  const i = AP.indexOf(document.activeElement), n = AP[(i + 1) % 2]; if (n.disabled) return; n.focus(); pickAp(n.dataset.p); });
fName.addEventListener('input', () => setErr(fName, $('eName'), ''));
fMob.addEventListener('input', () => { fMob.value = fMob.value.replace(/\D/g, '').slice(0, 10); setErr(fMob, $('eMob'), ''); });
fEmail.addEventListener('input', () => setErr(fEmail, $('eEmail'), ''));
fType.addEventListener('change', () => setErr(fType, $('eType'), ''));
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const T = {
  local: 'Thank you, {name}. Your visit request for {date} at {time} is saved on this device only. Our team has not received it yet. Please call ' + PHONE + ' to confirm your visit.',
  dup: 'You already have a visit booked for {date}, {name}. If you would like to change the time, please call us on ' + PHONE + ' and we will sort it out.',
  fail: 'We could not reach our booking service just now. Your request is saved on this device. Please call ' + PHONE + ' and we will set up your visit.'
};
const escH = (x) => String(x).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
function sending(on) { bGo.disabled = on; form.setAttribute('aria-busy', on); form.querySelectorAll('input,select').forEach((x) => x.readOnly = on);
  bGo.innerHTML = on ? '<span class="spin" aria-hidden="true"></span>Sending...' : 'Plan a visit'; }
function showDone(kind, v) {
  const w = { name: escH(v.name), date: longDate(v.date), time: v.time.toLowerCase(), project: escH(v.project) };
  done.innerHTML = (kind === 'ok' ? '<svg class="tick" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="m12 20.5 5.5 5.5L28 15"/></svg><h3>Your visit is planned</h3>' : '')
    + `<p class="when">${w.date}, ${w.time}</p><p class="where">${w.project}</p>`
    + (kind === 'ok' ? `<p class="msg">${fill(form.dataset.ok, w)}</p>` : `<p class="save">${fill(T.local, w)}</p>`)
    + `<div class="acts"><a href="tel:${TEL}">Call ${PHONE}</a><button type="button" id="again">Plan another visit</button></div>`;
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  $('again').addEventListener('click', () => { const p = fProj.value; form.reset(); if (!isSel) fProj.value = p; setTypes(isSel ? '' : p); setAp(''); setDates(); refresh(); fMsg.textContent = ''; fMsg.className = 'fmsg';
    done.hidden = true; form.hidden = false; fName.focus(); });
}
async function submitBooking(e) {
  e?.preventDefault(); fMsg.textContent = ''; fMsg.className = 'fmsg'; fMsg.removeAttribute('role');
  const project = fProj.value, name = fName.value.trim(), mobile = fMob.value.replace(/\D/g, '').slice(-10), email = fEmail.value.trim(), type = fType.value;
  const n = istNow(), date = fDate.value, m = chosen(), dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= n.day && date <= addDays(n.day, 60), slotOk = dateOk && openSlots(date).includes(m);
  const bad = [
    ...(isSel ? [[!project, fProj, 'eProj', form.dataset.projErr]] : []),
    [!name, fName, 'eName', 'Please enter your name.'],
    [!/^[6-9][0-9]{9}$/.test(mobile), fMob, 'eMob', 'Please enter a 10 digit mobile number.'],
    [!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), fEmail, 'eEmail', 'Please enter a valid email, so we can send your calendar invite.'],
    [!type, fType, 'eType', 'Please choose a home type.'],
    [!dateOk, fDate, 'eDate', 'Please choose a date between today and the next 60 days.'],
    [dateOk && !slotOk, tRow, 'eTime', m >= 0 && date === n.day && SLOTS.includes(m) ? 'That time has passed today. Please choose a later slot.' : 'Please choose a time between 10 am and 6 pm.']
  ];
  bad.forEach(([b, inp, id, msg]) => setErr(inp, $(id), b ? msg : ''));
  if (!dateOk && m < 0) setErr(tRow, $('eTime'), 'Please choose a time between 10 am and 6 pm.');
  const first = bad.find((x) => x[0]);
  if (first) return (first[1] === tRow ? (fHour.value ? AP.find((b) => b.tabIndex === 0) : fHour) : first[1]).focus();
  const q = new URLSearchParams(location.search), utm = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => { if (q.get(k)) utm[k] = q.get(k).slice(0, 100); });
  const v = { project, name, mobile, email, type, date, time: label(m) };
  const row = { lead_id: leadId(), name, mobile, need: 'Plan a site visit', brand: project, project, page: location.pathname, sheet: 'TTPL Site Visits', source: 'ttpl-site', at: new Date().toISOString(), email, home_type: type, visit_date: date, visit_time: label(m), ...utm };
  const keep = (st) => { const all = JSON.parse(localStorage.getItem('pg_leads') || '[]'); all.push({ ...row, booking: st }); localStorage.setItem('pg_leads', JSON.stringify(all)); };
  if (!BOOKING_URL) { keep('local'); return showDone('local', v); }
  sending(true); let r = null;
  try { const res = await fetch(BOOKING_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...v, brand: project, lead_id: row.lead_id, page: location.origin + location.pathname, ...utm }) }); r = await res.json(); } catch { r = null; }
  sending(false);
  if (r && r.ok) { keep('booked'); return showDone('ok', v); }
  if (r && r.code === 'duplicate') { keep('duplicate'); fMsg.className = 'fmsg dup'; fMsg.setAttribute('role', 'status'); fMsg.textContent = fill(T.dup, { name, date: longDate(date) }); return; }
  keep('failed'); fMsg.className = 'fmsg fail'; fMsg.setAttribute('role', 'alert');
  fMsg.innerHTML = `<span>${fill(T.fail, {})} <button type="button" class="retry" id="retry">Try again</button></span>`; $('retry').addEventListener('click', submitBooking);
}
form.addEventListener('submit', submitBooking);
if (!isSel) setTypes(fProj.value);

// every "Plan a visit": go to the form, preselect the project (and home type), focus the name
function plan(project, type) {
  if (!form.hidden) {
    if (project && isSel) { fProj.value = project; setErr(fProj, $('eProj'), ''); setTypes(project, type); }
    else if (type) setTypes(fProj.value, type);
    if (type) setErr(fType, $('eType'), '');
  }
  $('book').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' }); (form.hidden ? done : fName).focus({ preventScroll: true });
}
document.addEventListener('click', (e) => { const a = e.target.closest('[data-book],[data-project]'); if (!a || a.tagName !== 'A') return; e.preventDefault();
  const m = a.closest('details'); if (m) m.open = false; plan(a.dataset.book ?? a.dataset.project, a.dataset.type); });

// ---------------- home popup (project pages)
const P = window.TTPL, dlg = $('home-dlg');
if (P && dlg) {
  const trk = $('dTrk'), dCnt = $('dCnt'), dPrev = $('dPrev'), dNext = $('dNext'), gal = trk.parentElement;
  let cur = null, last = null, goForm = false, n = 0, idx = 0;
  const e2 = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function slides(h) {
    if (!h.plan) return [];
    if (typeof h.plan === 'string') return [{ src: B + 'ttpl/' + h.plan, w: 2000, h: 1300, alt: `${h.t} plan, ${h.size}`, plan: B + 'ttpl/' + h.plan }];
    const [pn, w1, w2, h2] = h.plan, I = B + 'ttpl/img/';
    return [{ src: `${I}${pn}-1024.webp`, set: `${I}${pn}-1024.webp ${w1}w, ${I}${pn}.webp ${w2}w`, w: w2, h: h2, alt: `${h.t} floor plan, ${h.size}`, plan: `${I}${pn}.webp` },
      ...h.g.map(([nm, room]) => ({ src: `${I}${nm}-1024.webp`, set: `${I}${nm}-1024.webp 1024w, ${I}${nm}.webp 1600w`, w: 1600, h: nm === 'home-12' ? 1202 : 800, alt: `${room}, artist's impression` }))];
  }
  const setIdx = (i) => { idx = i; dCnt.textContent = n ? `${i + 1} / ${n}` : ''; };
  function fillHome(i) {
    const h = P.homes[i], sl = slides(h); cur = i; n = sl.length;
    $('dT').textContent = h.t; $('dS').textContent = h.sub;
    $('dG').innerHTML = [['Size', h.size], ['Home type', h.t]].map(([a, b]) => `<div><dt>${a}</dt><dd>${e2(b)}</dd></div>`).join('');
    $('dL').innerHTML = (h.lines || []).map((l) => `<li>${e2(l)}</li>`).join(''); $('dLh').hidden = !(h.lines || []).length;
    $('dB').innerHTML = (h.spec || []).map((l) => `<li>${e2(l)}</li>`).join(''); $('dBh').hidden = !(h.spec || []).length;
    trk.innerHTML = sl.map((m, j) => `<figure class="sl${m.plan ? ' plan' : ''}"><img src="${m.src}"${m.set ? ` srcset="${m.set}" sizes="(max-width: 899px) 100vw, 640px"` : ''} width="${m.w}" height="${m.h}" alt="${e2(m.alt)}"${j ? ' loading="lazy"' : ''} decoding="async">${m.plan ? `<a class="pl" href="${m.plan}" target="_blank" rel="noopener">Open plan</a>` : ''}</figure>`).join('');
    gal.classList.toggle('none', !n); dlg.querySelector('.dg').classList.toggle('nogal', !n);
    dPrev.hidden = dNext.hidden = n < 2; trk.scrollLeft = 0; setIdx(0);
  }
  const go = (i) => { i = (i + n) % n; trk.scrollTo({ left: i * trk.clientWidth, behavior: RM.matches ? 'auto' : 'smooth' }); setIdx(i); };
  trk.addEventListener('scroll', () => { const i = Math.round(trk.scrollLeft / trk.clientWidth); if (i !== idx && i >= 0 && i < n) setIdx(i); }, { passive: true });
  dPrev.addEventListener('click', () => go(idx - 1)); dNext.addEventListener('click', () => go(idx + 1));
  document.querySelectorAll('.t-open').forEach((b) => b.addEventListener('click', () => { last = b; goForm = false; fillHome(+b.dataset.i); dlg.showModal(); document.body.classList.add('lock'); $('dX').focus(); }));
  dlg.addEventListener('close', () => { document.body.classList.remove('lock'); trk.innerHTML = ''; // plan bitmaps freed on close
    if (goForm) { const t = document.querySelector(`.t-home[data-i="${cur}"] [data-type]`); plan(P.name, t && t.dataset.type); } else last?.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('dX').addEventListener('click', () => dlg.close());
  $('dPlan').addEventListener('click', () => { goForm = true; dlg.close(); });
}

// ---------------- film: iframe / video only after the click (R6 YouTube fixes kept)
const fplay = $('fplay');
if (fplay) fplay.addEventListener('click', () => {
  const src = fplay.dataset.film, box = $('filmBox');
  if (src.startsWith('yt:')) {
    const id = src.slice(3), o = location.origin && location.origin !== 'null' ? '&origin=' + encodeURIComponent(location.origin) : '';
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1${o}`;
    f.title = 'Project film'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin'; f.dataset.yt = 'loading';
    let ping = 0;
    const end = () => { clearInterval(ping); clearTimeout(t); removeEventListener('message', hear); };
    const fail = () => { end(); if (!f.isConnected) return; const d = document.createElement('div'); d.className = 'yfb';
      d.innerHTML = `<img src="${B}ttpl/img/film-poster-1024.webp" alt="" width="1600" height="900"><a href="https://youtu.be/${id}" target="_blank" rel="noopener">Watch the film</a>`; f.replaceWith(d); };
    const hear = (e) => { if (!f.isConnected) return end(); if (e.source !== f.contentWindow) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (d.event === 'onError') return fail();
      if (f.dataset.yt === 'loading') { f.dataset.yt = 'ready'; clearInterval(ping); }
      const st = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
      if (st === 1) { f.dataset.yt = 'playing'; clearTimeout(t); } };
    addEventListener('message', hear);
    f.addEventListener('load', () => { ping = setInterval(() => f.contentWindow && f.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', 'https://www.youtube-nocookie.com'), 250); });
    const t = setTimeout(() => { if (f.dataset.yt === 'loading') fail(); }, 8000);
    box.replaceChildren(f); f.focus();
  } else {
    const v = document.createElement('video'); v.src = src; v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'none';
    box.replaceChildren(v); v.focus();
  }
});

// ---------------- M4: one quiet reveal per section, once (content visible without JS)
if (!RM.matches && 'IntersectionObserver' in window) {
  root.classList.add('t-rv');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll('.t-sec>.t-wrap').forEach((w) => io.observe(w));
}
})();
