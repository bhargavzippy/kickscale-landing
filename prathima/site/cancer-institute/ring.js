/* Doctors ring engine: copied from src/leadership.html (PAGE 3 ring + deep links), 12 Dec 2026. Changes marked PCI. */
// PCI: doctors data (TEAM) is inlined by render.mjs from content.json. Photo = official portrait; none = initials seal.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const initials = n => { const w = n.replace(/^(Shri|Smt|Dr)\.?\s+/i, '').split(/[\s.]+/).filter(Boolean); return (w[0][0] + (w.length > 1 ? w[w.length-1][0] : '')).toUpperCase(); };
const sealHTML = n => `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="57" fill="none" stroke="#E7B9A0" stroke-width="1.6"/><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(231,185,160,.45)"/>${Array.from({length:24},(_,i)=>`<circle cx="${60+53.5*Math.cos(i*Math.PI/12)}" cy="${60+53.5*Math.sin(i*Math.PI/12)}" r="1.1" fill="#E7B9A0"/>`).join('')}</svg><span>${initials(n)}</span>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function fill(el, p){
 el.innerHTML = p.img ? `<span class="shadow"></span><img src="${p.img}" alt="" draggable="false" decoding="async">` : `<span class="ini"><span class="seal big" aria-hidden="true">${(p.mono || sealHTML(p.name))}</span><span class="ini-n">${esc(p.name)}</span></span>`;
}
/* ===== PAGE 3: the ring (runway engine: spring, put(), drag, wheel, keys, autoplay, cursor, FLIP popup) ===== */
const R = (() => {
 const root = document.querySelector('[data-rw]'), stage = root.querySelector('[data-stage]'), actors = root.querySelector('[data-actors]');
 const n = TEAM.length, N = n * Math.ceil(8 / n), K = 95, C = 2 * Math.sqrt(K), SPEED = 5000, STEP = 2 * Math.PI / N;
 let index = 0, target = 0, cur = reduce ? 0 : -1.15, vel = 0, W = 0, H = 0, unit = 200, raf = 0, last = 0, still = false, playing = false, timer = 0, visible = false, engaged = false, dragging = false, zoomed = false;

 // bodies
 const bodies = [];
 for (let a = 0; a < N; a++) {
  const p = TEAM[a % n], b = document.createElement('div');
  b.className = 'rw__model'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = `<div class="rw__figure"></div><div class="rw__tagline"><b></b><span></span></div>`;
  fill(b.firstChild, p); b.firstChild.insertAdjacentHTML('beforeend', `<button class="rw__hit" data-go="${a}" tabindex="-1" aria-label="${p.name}, ${p.role}"></button>`);
  b.querySelector('.rw__tagline b').textContent = p.name; b.querySelector('.rw__tagline span').textContent = p.role.split(',')[0];
  actors.append(b); bodies.push({el: b, w: 0, blur: -1});
 }
 // ticks + list
 const ticks = root.querySelector('[data-ticks]'), list = root.querySelector('[data-list]');
 TEAM.forEach((p, i) => {
  ticks.insertAdjacentHTML('beforeend', `<button class="rw__tick" data-tick="${i}" aria-label="${p.name}"><span class="rw__tick-bar"></span><span class="rw__tick-label">0${i+1}<span class="rw__tick-name">&nbsp;&nbsp;${p.name}</span></span></button>`);
  const li = document.createElement('li');
  li.innerHTML = `<button class="rw__row" data-row="${i}">${p.img ? `<span class="rw__thumb" aria-hidden="true"><img src="${p.img}" alt="" loading="lazy" decoding="async"></span>` : `<span class="seal sm" aria-hidden="true">${(p.mono || sealHTML(p.name))}</span>`}<span><em>${p.org}</em><b>${p.name}</b><small>${p.role}</small></span><i aria-hidden="true">→</i></button>`;
  list.append(li);
 });
 root.querySelector('[data-count]').textContent = n + ' doctors';

 const cap = root.querySelector('[data-cap]'), live = root.querySelector('[data-live]');
 function measure(){
  const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
  const mh = Math.max(180, Math.round((H - 34 - 90) / 1.08)); // 90px leaves room for the name caption
  stage.style.setProperty('--rw-model-h', mh + 'px');
  unit = Math.max(W < 750 ? 90 : 120, W * .3);
  bodies.forEach(s => s.w = s.el.offsetWidth);
  renderAll();
 }
 function put(s, x, bottom, sc, op, bl, z){
  if (x + s.w*sc/2 < -4 || x - s.w*sc/2 > W + 4) op = 0;
  const st = s.el.style;
  st.transform = `translate3d(${x}px,${-bottom}px,0) translateX(-50%) scale(${sc})`;
  st.opacity = op.toFixed(3); st.zIndex = z;
  st.visibility = op < .01 ? 'hidden' : 'visible'; st.pointerEvents = op < .5 ? 'none' : '';
  const b = Math.round(bl*10)/10; if (b !== s.blur) { s.blur = b; st.filter = b > .05 ? `blur(${b}px)` : ''; }
  // small name + role under the side figures; the front one uses the big caption
  s.el.querySelector('.rw__tagline').style.opacity = sc > .8 && sc < 1 ? 1 : 0;
 }
 function renderAll(){
  const mob = W < 750, cx = .5*W, Rr = W*(mob ? .72 : .62), P = W*(mob ? 1.9 : 1.65), floor = H - 34 - 70, horizon = .3*H, fs = 1.08;
  bodies.forEach((s, a) => {
   let f = ((a - cur) * STEP) % (2*Math.PI); if (f > Math.PI) f -= 2*Math.PI; if (f <= -Math.PI) f += 2*Math.PI;
   const z = Rr*(1 - Math.cos(f)), persp = P/(P + z), sl = Math.abs(f)/STEP;
   const sc = persp*(1 + (fs - 1)*Math.min(1, Math.max(0, 1 - sl)));
   const x = cx + Rr*Math.sin(f)*persp, feet = horizon + (floor - horizon)*persp;
   const bl = sl <= 1 ? 1.8*sl : Math.min(1.8 + (sl - 1)*2, 6.5);
   const op = Math.min(1, Math.max(0, (Math.cos(f) + .55)/.3));
   put(s, x, H - feet, sc, op, bl, Math.round(sc*1000));
  });
 }
 function frame(t){
  raf = 0; const dt = Math.min(.034, last ? (t - last)/1000 : 1/60); last = t;
  if (!dragging && reduce) { cur = target; vel = 0; }
  else for (let i = 0, h = dt/3; i < 3; i++) { const acc = -K*(cur - target) - C*vel; vel += acc*h; cur += vel*h; }
  const settled = !dragging && Math.abs(cur - target) <= .0005 && Math.abs(vel) <= .0005;
  if (settled) { cur = target; vel = 0; }
  renderAll();
  if (!settled && visible && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
 }
 const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
 const mod = (v, m) => ((v % m) + m) % m;

 function setIndex(i, silent){
  const changed = i !== index || silent; index = i; kick();
  bodies.forEach((s, a) => { let k = mod(a - target, N); if (k > N/2) k -= N; const on = k !== 0 && Math.abs(k) <= 2;
   s.el.querySelector('.rw__hit').tabIndex = on || k === 0 ? 0 : -1; s.el.toggleAttribute('aria-hidden', !(on || k === 0)); });
  if (!changed) return;
  const p = TEAM[i];
  cap.querySelector('b').textContent = p.name; cap.querySelector('span').textContent = p.role;
  cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap');
  if (!silent) { live.textContent = `${i+1}: ${p.name}, ${p.role}`; if (!reduce) { root.classList.remove('is-sweep'); void root.offsetWidth; root.classList.add('is-sweep'); } }
  ticks.querySelectorAll('.rw__tick').forEach((t, j) => { t.setAttribute('aria-current', j === i); t.classList.toggle('past', j < i); });
  list.querySelectorAll('.rw__row').forEach((r, j) => r.classList.toggle('on', j === i));
  restartBar();
 }
 const moveTo = T => { target = T; setIndex(mod(T, n)); if (zoomed) openPf(); };
 const next = () => moveTo(Math.round(target) + 1), prev = () => moveTo(Math.round(target) - 1);
 function go(i){ let d = mod(i - index, n); if (d > n/2) d -= n; moveTo(Math.round(target) + d); }

 // autoplay
 const autoBtn = root.querySelector('[data-auto]');
 function play(on){ playing = on; root.classList.toggle('is-playing', on); autoBtn.setAttribute('aria-pressed', on); restartBar(); }
 function restartBar(){
  clearTimeout(timer); ticks.querySelectorAll('.rw__tick').forEach(t => t.classList.remove('run'));
  if (!playing) return; const t = ticks.children[index]; void t.offsetWidth; t.classList.add('run');
  timer = setTimeout(() => (visible && !dragging && !document.hidden && !zoomed && !engaged) ? next() : restartBar(), SPEED);
 }
 const engage = () => { engaged = true; play(false); };

 // drag / swipe
 let d = null, suppress = 0;
 stage.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; d = {x: e.clientX, y: e.clientY, t: target, id: e.pointerId, s: [{x: e.clientX, t: e.timeStamp}], on: false}; });
 stage.addEventListener('pointermove', e => {
  if (!d || e.pointerId !== d.id) return;
  if (e.pointerType === 'mouse' && !e.buttons) return end(e);
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { d = null; return; } if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2*Math.abs(dy)) { d.on = dragging = true; root.classList.add('is-dragging'); stage.setPointerCapture(d.id); } else return; }
  d.s.push({x: e.clientX, t: e.timeStamp}); if (d.s.length > 6) d.s.shift();
  target = d.t - dx/unit; kick();
 });
 function end(e){
  if (!d) return; const was = d; d = null; if (!was.on) return;
  dragging = false; root.classList.remove('is-dragging'); suppress = performance.now() + 60;
  const f = was.s[0], l = was.s[was.s.length - 1], vx = (l.x - f.x)/Math.max(1, l.t - f.t), dx = (e.clientX ?? l.x) - was.x, from = Math.round(was.t);
  if (W < 750) return moveTo(Math.abs(dx) > 30 || Math.abs(vx) > .3 ? from - Math.sign(dx) : from);
  let i = Math.round(target - vx*160/unit); if (i === from && Math.abs(vx) > .3) i = from - Math.sign(vx);
  moveTo(Math.max(from - 2, Math.min(from + 2, i)));
 }
 stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
 let acc = 0, lock = 0;
 stage.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault();
  if (performance.now() < lock) return; acc += e.deltaX; if (Math.abs(acc) > 45) { acc > 0 ? next() : prev(); acc = 0; lock = performance.now() + 520; } }, {passive: false});
 stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); } });
 root.addEventListener('keydown', e => { if (e.key === 'Escape' && zoomed) closePf(); });

 // clicks
 root.addEventListener('click', e => {
  if (performance.now() < suppress) { e.stopPropagation(); e.preventDefault(); return; }
  const t = e.target;
  if (t.closest('[data-pf-close]') || (zoomed && (t === pf || t.closest('[data-pf-stage]') === t))) return closePf();
  if (t.closest('[data-next]')) return next();
  if (t.closest('[data-prev]')) return prev();
  const tk = t.closest('[data-tick]'); if (tk) return go(+tk.dataset.tick);
  if (t.closest('[data-auto]')) { if (!playing) engaged = false; return play(!playing); }
  const pn = t.closest('[data-pf-go]'); if (pn) { go(mod(index + +pn.dataset.pfGo, n)); return; }
  const row = t.closest('[data-row]'); if (row) { engage(); go(+row.dataset.row); setTimeout(openPf, reduce ? 0 : 700); return; }
  const hit = t.closest('[data-go]'); if (hit) { let k = mod(+hit.dataset.go - Math.round(target), N); if (k > N/2) k -= N;
   if (k) moveTo(Math.round(target) + k); else { engage(); openPf(); } }
 }, true);

 // portfolio popup: FLIP grow from the front figure
 const pf = root.querySelector('[data-pf]'), pfStage = root.querySelector('[data-pf-stage]'), pfBody = root.querySelector('[data-pf-body]');
 const front = () => bodies[mod(Math.round(target), N)].el;
 function openPf(){
  const p = TEAM[index], srcFig = front().querySelector('.rw__figure');
  const wrap = document.createElement('div'); wrap.className = 'pf__model';
  const fig = document.createElement('div'); fig.className = 'rw__figure'; fill(fig, p); wrap.append(fig);
  pfStage.replaceChildren(wrap);
  pfBody.innerHTML = `<div class="who">${p.img ? '' : `<span class="seal" aria-hidden="true">${(p.mono || sealHTML(p.name))}</span>`}<div><p class="eye" style="margin:0 0 6px">${esc(p.org)}</p><h3 class="h2">${esc(p.name)}</h3></div></div><p class="role" style="margin-top:14px">${esc(p.role)}</p>
   <p class="msg" style="max-width:40ch">${esc(p.about)}</p>
   <ul class="pf__facts">${p.dept ? `<li><span>Speciality</span>${esc(p.dept)}</li>` : ''}${p.quals ? `<li><span>Qualifications</span>${esc(p.quals)}</li>` : ''}${p.langs ? `<li><span>Languages</span>${esc(p.langs)}</li>` : ''}</ul>
   <div class="pf__nav"><button class="pill" type="button" data-book data-doctor="${esc(p.name)}">Book with ${esc(p.name.replace(/\s+\S+$/, ''))}</button><button data-pf-go="-1">← Previous</button><button data-pf-go="1">Next →</button></div>`;
  const sr = pfStage.getBoundingClientRect(), h = Math.max(160, Math.min(sr.height - 90, (sr.width - 48)/.8));
  wrap.style.setProperty('--rw-model-h', h + 'px');
  const already = zoomed; zoomed = true; root.classList.add('rw--zoom'); pf.setAttribute('aria-hidden', 'false');
  if (!reduce && !already) { const a = srcFig.getBoundingClientRect(), b = fig.getBoundingClientRect();
   wrap.style.transition = 'none'; wrap.style.transform = `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height/b.height})`;
   void wrap.offsetWidth; wrap.style.transition = ''; wrap.style.transform = ''; }
  if (!already) pf.querySelector('[data-pf-close]').focus({preventScroll: true});
  restartBar();
 }
 function closePf(){
  if (!zoomed) return; zoomed = false; root.classList.remove('rw--zoom'); pf.setAttribute('aria-hidden', 'true');
  const wrap = pfStage.firstChild; if (wrap && !reduce) { const a = front().querySelector('.rw__figure').getBoundingClientRect(), b = wrap.firstChild.getBoundingClientRect();
   wrap.style.transform = `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height/b.height})`; }
  setTimeout(() => { if (!zoomed) pfStage.replaceChildren(); }, 950);
  stage.focus({preventScroll: true}); restartBar();
 }

 // custom cursor (fine pointers only)
 const cur$ = root.querySelector('[data-cursor]');
 if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  root.classList.add('rw--cursor'); let cx = 0, cy = 0, tx = 0, ty = 0, cr = 0;
  const loop = () => { cx += (tx - cx)*(reduce ? 1 : .18); cy += (ty - cy)*(reduce ? 1 : .18); cur$.style.transform = `translate3d(${cx}px,${cy}px,0)`; cr = Math.hypot(tx - cx, ty - cy) > .2 ? requestAnimationFrame(loop) : 0; };
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = stage.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
   if (!cur$.classList.contains('on')) { cx = tx; cy = ty; cur$.classList.add('on'); }
   const hit = e.target.closest('[data-go]'); const isFront = hit && hit.closest('.rw__model') === front();
   cur$.classList.toggle('view', !!isFront && !dragging); cur$.classList.toggle('link', !!hit && !isFront && !dragging);
   if (!cr) cr = requestAnimationFrame(loop); });
  stage.addEventListener('pointerleave', () => cur$.classList.remove('on', 'view', 'link'));
 } else cur$.remove();

 new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { kick(); restartBar(); } }, {threshold: 0}).observe(root);
 new ResizeObserver(measure).observe(stage);
 document.addEventListener('visibilitychange', kick);
 measure(); setIndex(0, true); if (!reduce) play(true);
 return {go, openPf, closePf, ids: TEAM.map(p => p.id), get index(){ return index; }};
})();

/* ===== deep links: leadership.html#vivek-chennamaneni turns the ring to him and opens his portfolio ===== */
function route(){
 const id = location.hash.slice(1), i = R.ids.indexOf(id); if (i < 0) return;
 document.getElementById('team').scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
 R.go(i); setTimeout(R.openPf, reduce ? 0 : 1100);
}
addEventListener('hashchange', route); route();
