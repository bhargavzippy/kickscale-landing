/* Netxcell fibre engine (Picasso, 16 Dec 2026). One fixed WebGL2 stage behind the whole page.
   Strands = optical microfibres: instanced ribbons, glass body + rim + thin hot core, light packets travelling inside
   (bright head, short soft tail), glowing tips (gold and silver, like the dots of the Netxcell logo). Additive into RGBA16F,
   2-level bloom (1/4, 1/8), tone curve 1-exp(-c) over the stage colour. Scroll -> smoothed position -> section index.
   SHAPE SYSTEM (nx-shapes.js): every form = polylines; each resampled to K points keeping corners; strands shared out by
   length; all forms live side by side in one texture (column = form*K + k, row = strand). A section names its form in
   data-scene; between two sections the strands morph A -> B with a per-strand stagger (fibres converge and redraw).
   A section with no form gets the free-flowing fan, dimmed by data-fan behind its text. */
(() => {
  "use strict"
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches
  const root = document.documentElement

  // ---------- scramble-in headings (with or without WebGL)
  const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
  function scramble(el, delay = 0) {
    if (el._sc || RM) return; el._sc = 1
    const txt = el.textContent, t0 = performance.now() + delay * 1000
    el.setAttribute("aria-label", txt)
    const tick = (now) => {
      const k = Math.floor((now - t0) / 26)
      if (k >= txt.length) { el.textContent = txt; return }
      let out = ""
      for (let i = 0; i < txt.length; i++) { const ch = txt[i]; out += i < k || ch === " " ? ch : `<span class="sc" aria-hidden="true">${GL[(Math.random() * GL.length) | 0]}</span>` }
      el.innerHTML = out
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { scramble(e.target); io.unobserve(e.target) } }), { threshold: 0.6 })
  document.querySelectorAll("[data-scramble]").forEach((el) => io.observe(el))

  // phone: each line's services fold behind "Services +" (open by default so desktop and no-JS show them)
  // R4: also folded on desktop screens under 860 px tall, so each trio stays one screen
  if (matchMedia("(max-width: 820px), (max-height: 859px)").matches) document.querySelectorAll(".nx-more").forEach((d) => { d.open = false })

  // console: channel tabs, and the illustrative counter ticks while on screen
  document.querySelectorAll(".nx-tabs").forEach((tl) => tl.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return
    tl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === b))
  }))
  const tick = document.querySelector("[data-tick]")
  if (tick && !RM) { let v = +tick.dataset.tick; setInterval(() => { if (tick.getBoundingClientRect().top < innerHeight) { v += 3 + ((Math.random() * 40) | 0); tick.textContent = v.toLocaleString("en-IN") } }, 900) }

  // ---------- R4 (Bhargav 17 Dec): ONE wheel or trackpad gesture = ONE screen. CSS snap alone snaps a short trackpad
  // nudge back to where it was and lets a long flick skip, so the wheel is taken here: the first event of a gesture moves
  // to the next (or previous) screen, and the rest of that gesture (trackpad momentum, a fast wheel spin) is spent until
  // the wheel has been quiet for 180 ms and the move has ended. A screen taller than the window (the form on a phone)
  // scrolls natively until its edge. Keyboard and touch keep the native mandatory snap (nx.css).
  const SECS = [...document.querySelectorAll("main > .nx-sec")]
  let busy = false, lastW = 0, goingTo = -1
  const topOf = (s) => s.getBoundingClientRect().top + scrollY
  addEventListener("wheel", (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
    const now = performance.now(), quiet = now - lastW > 180; lastW = now
    const y = scrollY, d = e.deltaY > 0 ? 1 : -1
    let cur = 0; SECS.forEach((s, k) => { if (topOf(s) <= y + 4) cur = k })
    const r = SECS[cur].getBoundingClientRect(), tall = r.height > innerHeight + 4
    // the browser scrolls: inside a tall screen, below the last screen (footer), or down from the last screen
    const native = d > 0 ? (tall && r.bottom > innerHeight + 4) || cur === SECS.length - 1 : r.top < -4 && (tall || cur === SECS.length - 1)
    if (native && !busy) return
    e.preventDefault()
    if (busy && !quiet) return
    if (native) return
    // a fresh gesture while still moving goes one screen further than the screen being moved to
    const to = busy ? Math.max(0, Math.min(SECS.length - 1, goingTo + d)) : d > 0 ? cur + 1 : r.top < -4 ? cur : Math.max(0, cur - 1)
    if (busy && to === goingTo) return
    if (to === cur && Math.abs(r.top) <= 4) return
    busy = true; goingTo = to
    scrollTo({ top: topOf(SECS[to]), behavior: RM ? "instant" : "smooth" })
  }, { passive: false })
  const release = () => { const left = 180 - (performance.now() - lastW); if (left > 0) setTimeout(release, left + 10); else { busy = false; goingTo = -1 } }
  addEventListener("scrollend", () => { if (busy) release() })

  // ---------- monotone cubic track (Fritsch-Carlson), flat ends
  function track(xs, ys) {
    const n = xs.length, d = [], m = new Array(n).fill(0)
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0]
      if (x >= xs[n - 1]) return ys[n - 1]
      let i = 0; while (x > xs[i + 1]) i++
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
    }
  }
  const T = (...k) => track(k.filter((_, i) => i % 2 === 0), k.filter((_, i) => i % 2 === 1))
  const HOLD = T(0.26, 0, 0.74, 1) // between two sections: hold each form, morph in the middle of the scroll (words fade out by 0.26, in from 0.74)
  const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

  // ---------- WebGL2
  const cv = document.getElementById("nx-gl")
  const gl = cv && window.NXS && cv.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" })
  if (!gl) { root.classList.add("nx-nogl"); return }

  const phone = () => innerWidth <= 820 || innerWidth < innerHeight
  const N = phone() ? 280 : 440, SEG = 72, K = 32
  const hf = !!gl.getExtension("EXT_color_buffer_float")

  const COMMON = `#version 300 es
precision highp float;
uniform float uTime, uF, uAspect, uCamZ, uDpr, uWidth, uGrow, uFill, uM, uFan, uDip;
float gMx = 0.0, gE = 0.0;
uniform vec2 uRes, uOrigin;
uniform float uLen, uSpread, uWave, uDroop, uCurl;
uniform sampler2D uSh; uniform float uColA, uColB, uShMix;
uniform mat3 uRotA, uRotB; uniform vec3 uPA[3], uPB[3]; uniform float uSA[3], uSB[3], uNA, uNB;
in vec4 aS1; in vec4 aS2; in float aIdx;
vec3 fan(float u, out vec3 tg){
  float L = uLen*(0.72+0.5*aS1.z);
  float th0 = (aS1.x-0.5)*uSpread, s0 = 0.16+0.3*aS1.w;
  float fq = 1.6+2.0*aS2.x, amp = (0.06+0.14*aS2.y)*uWave, ph = aS2.z*6.2832, sp = 0.45+0.8*aS2.w;
  vec2 p = vec2(0.); float th = 0.; float ds = u*L/20.;
  for (int i=0;i<20;i++){
    float s = (float(i)+0.5)*ds, r = s/L;
    th = th0*(1.0-exp(-s/s0)) + amp*sin(s*fq*1.8+ph-uTime*sp*1.4)*smoothstep(0.,.35,r) - uDroop*r*r + uCurl*th0*r*aS2.y;
    th = max(th, -1.5);
    p += vec2(-cos(th), sin(th))*ds;
  }
  tg = vec3(-cos(th), sin(th), (aS1.y-0.5)*1.2);
  return vec3(uOrigin+p, (aS1.y-0.5)*1.2*u*L*0.5);
}
vec3 shp(float col, float u, out vec3 tg){
  float x = u*float(${K - 1}); int k = int(min(floor(x), float(${K - 2}))); float f = x-float(k);
  int c = int(col)*${K};
  vec3 a = texelFetch(uSh, ivec2(c+k, int(aIdx)), 0).xyz, b = texelFetch(uSh, ivec2(c+k+1, int(aIdx)), 0).xyz;
  tg = b-a; return mix(a,b,f);
}
float mOf(){ return smoothstep(aS1.w*0.55, aS1.w*0.55+0.45, uM); }
vec3 pos(float u, out vec3 tg){
  vec3 tf; vec3 pf = fan(u, tf);
  float m = mOf();
  if (m <= 0.0) { tg = tf; return pf; }
  vec3 j = vec3(aS2.x-0.5, aS2.y-0.5, aS2.z-0.5)*0.022 + 0.004*vec3(sin(uTime*0.9+aS1.x*40.), cos(uTime*0.7+aS1.z*40.), 0.);
  vec3 ta, tb; vec3 pa = shp(uColA, u, ta), pb = shp(uColB, u, tb);
  // a trio: strand rows are shared out in thirds, each third draws its own form in its own box; strand k of the left
  // figure becomes strand k of the next trio's left figure (left to left, middle to middle, right to right)
  int ha = int(min(floor(aIdx*uNA/${N}.0), uNA-1.0)), hb = int(min(floor(aIdx*uNB/${N}.0), uNB-1.0));
  pa = uPA[ha] + uRotA*((pa+j)*uSA[ha]); pb = uPB[hb] + uRotB*((pb+j)*uSB[hb]);
  // R4b (Captain, item D): no mid-flight tangle. 0-35%: the old figure unthreads from its far end into a smooth bundle;
  // 35-65%: only flowing threads travel from the old slot to the new one (the light pulses run along them);
  // 65-100%: the bundle threads into the new figure from its near end. The same strand pairing, exactly reversible.
  float k = clamp((uShMix - aS1.w*0.06)/0.94, 0.0, 1.0); gMx = k;
  float wA = smoothstep(0.0, 1.0, smoothstep(0.0, 0.35, k)*1.6 - (1.0-u)*0.6);
  float wB = smoothstep(0.0, 1.0, smoothstep(0.65, 1.0, k)*1.6 - u*0.6);
  vec3 cA = uPA[ha], cB = uPB[hb], dv = cB - cA; float dl = length(dv);
  vec3 dn = dl > 1e-4 ? dv/dl : vec3(1.,0.,0.), nr = vec3(-dn.y, dn.x, 0.);
  float g = smoothstep(0.12, 0.88, k), sw = 0.5*(uSA[ha] + uSB[hb]);
  float sp = g + (u-0.5)*clamp(2.4*sw/max(dl,0.3), 0.3, 0.95);
  vec3 th = cA + dv*sp + nr*(sin(sp*3.1416)*dl*0.10*(1.0-float(hb)) + (aS2.x-0.5)*1.2*sw*(0.35+0.65*abs(sin(sp*3.1416+aS2.z)))
    + sin(sp*14.0 - uTime*2.2 + aS2.z*6.2832)*0.03*sw);
  th.z += (aS2.w-0.5)*0.35*sw;
  vec3 ps = mix(mix(pa, th, wA), pb, wB);
  vec3 tt = mix(mix(uRotA*ta, dn, wA), uRotB*tb, wB);
  float e = m*m*(3.0-2.0*m); gE = e;
  ps.z += sin(e*3.1416)*0.6*(aS2.w-0.3);
  tg = normalize(mix(tf, tt, e)+1e-5);
  return mix(pf, ps, e);
}
vec4 proj(vec3 p){ float w = max(uCamZ - p.z, 0.05); return vec4(p.x*uF/uAspect, p.y*uF, 0.0, w); }
`
  const VS_STRAND = COMMON + `
in vec2 aB;
out float vX, vU, vVis, vA, vM; out vec4 vS;
void main(){
  float u = aB.x;
  vec3 tg; vec3 p = pos(u, tg);
  vec4 c = proj(p), c2 = proj(p + tg*0.01);
  vec2 d = (c2.xy/c2.w - c.xy/c.w)*uRes; d = length(d) > 1e-6 ? normalize(d) : vec2(1.,0.);
  vec2 n = vec2(-d.y, d.x);
  float m = mOf();
  float dof = abs(c.w-6.0)*0.9;
  float hw = (uWidth*(0.55+0.9*aS2.x)*(6.0/c.w) + dof)*uDpr*mix(1.0, 0.85, m);
  c.xy += n*aB.y*hw*2.0/uRes*c.w;
  gl_Position = c;
  vX = aB.y; vU = u; vS = aS1*0.5 + aS2*0.5; vM = m;
  vVis = mix(uGrow*(0.8+0.2*aS1.z), 1.0, m);
  vA = step(aS2.y, uFill)*mix(0.35+0.65*aS1.z, 0.82, m)/(1.0+dof*1.5)*mix(uFan, 0.72, m); // R4c: in a figure every strand burns alike, so a glyph drawn by few strands (1, +) is as bright as the rest
  vA *= (1.0 + 0.6*sin(gMx*3.1416))*(1.0 - uDip*sin(gE*3.1416)); // R4b: the threads in flight glow a little brighter
}`
  const FS_STRAND = `#version 300 es
precision highp float;
uniform float uTime; uniform vec3 cDeep, cCyan, cHi, cGold;
in float vX, vU, vVis, vA, vM; in vec4 vS;
out vec4 o;
// a light packet: a hot point at the head, a short soft tail behind it (q runs with the light)
float pk(float q, float len){ float d = (q-0.5)*len; return d > 0.0 ? exp(-d*d*60.0) : 0.45*exp(d*7.0); }
void main(){
  if (vU > vVis || vA <= 0.0) discard;
  float x = vX;
  float body = 0.07*exp(-x*x*3.0), rim = 0.08*exp(-pow(abs(x)-0.62,2.0)*60.0), core = exp(-x*x*38.0);
  float sp = 0.06+0.18*vS.y;
  float p = pk(fract(vU*1.6 - uTime*sp*2.0 - vS.x*9.0), 38.0) + 0.8*pk(fract(vU*0.9 - uTime*sp*3.1 - vS.z*5.0), 30.0);
  vec3 fib = mix(cDeep, cCyan, smoothstep(1.0, 0.0, vU)*0.5 + 0.5*vS.w);
  vec3 pc = fract(vS.x*13.7) > 0.84 ? cGold : cHi;
  float tip = 1.0 - smoothstep(vVis-0.06, vVis, vU);
  vec3 col = fib*(body+rim)*1.3 + mix(cCyan, cHi, 0.5)*core*0.2 + pc*p*(core*5.0 + body*7.0 + rim*3.0);
  o = vec4(col*vA*tip, 1.0);
}`
  const VS_TIP = COMMON + `
in vec2 aB;
out vec2 vQ; out float vA; flat out int vG;
void main(){
  float m = mOf();
  float u = uGrow*(0.8+0.2*aS1.z);
  vec3 tg; vec3 p = pos(u, tg);
  vec4 c = proj(p);
  float sz = (2.0+aS2.z*aS2.z*7.0)*(6.0/c.w)*uDpr;
  c.xy += aB*sz*2.0/uRes*c.w;
  gl_Position = c; vQ = aB;
  vA = step(aS2.y, uFill)*step(0.55, aS1.z)*(1.0-m)*uFan*(0.6+0.8*aS1.w)*(0.75+0.25*sin(uTime*1.7+aS1.x*30.0));
  vG = fract(aS1.x*7.3) > 0.5 ? 1 : 0;
}`
  const FS_TIP = `#version 300 es
precision highp float;
uniform vec3 cGold, cSilver;
in vec2 vQ; in float vA; flat in int vG;
out vec4 o;
void main(){ float r = dot(vQ,vQ); if (r > 1.0 || vA <= 0.0) discard;
  float g = exp(-r*5.0) + 1.6*exp(-r*40.0);
  o = vec4((vG==1 ? cGold : cSilver)*g*vA, 1.0); }`
  const VS_LED = `#version 300 es
precision highp float;
uniform float uTime, uF, uAspect, uCamZ, uDpr, uM, uShMix, uColA, uColB;
uniform vec2 uRes; uniform mat3 uRotA, uRotB; uniform vec3 uPA[3], uPB[3]; uniform float uSA[3], uSB[3];
in vec2 aB; in vec4 aP; in float aQ;
out vec2 vQ; out float vA; flat out int vG;
void main(){
  bool isA = abs(aQ-uColA) < 0.5, isB = abs(aQ-uColB) < 0.5;
  float a = (isA ? 1.0-smoothstep(0.0, 0.25, uShMix) : 0.0) + (isB ? smoothstep(0.75, 1.0, uShMix) : 0.0); // R4b: LEDs only on whole figures
  int h = int(floor(aP.w/2.0));
  vec3 p = isB && !isA ? uPB[h] + uRotB*(aP.xyz*uSB[h]) : uPA[h] + uRotA*(aP.xyz*uSA[h]);
  float w = max(uCamZ-p.z, 0.05);
  vec4 c = vec4(p.x*uF/uAspect, p.y*uF, 0.0, w);
  float sz = 5.0*(6.0/w)*uDpr;
  c.xy += aB*sz*2.0/uRes*w; gl_Position = c; vQ = aB;
  float s = fract(sin(dot(aP.xyz, vec3(12.9,78.2,37.7)))*43758.5);
  float bl = 0.35 + 0.65*smoothstep(0.2, 0.5, fract(uTime*(0.25+s*0.9)+s*7.0));
  vA = smoothstep(0.75, 1.0, uM)*a*a*bl; vG = int(aP.w) - 2*h;
}`
  const VS_Q = `#version 300 es
in vec2 aB; out vec2 vT; void main(){ vT = aB*0.5+0.5; gl_Position = vec4(aB,0.,1.); }`
  const FS_BLUR = `#version 300 es
precision highp float;
uniform sampler2D uT; uniform vec2 uDir; in vec2 vT; out vec4 o;
void main(){ vec3 c = texture(uT,vT).rgb*0.2270270;
  c += (texture(uT,vT+uDir*1.3846154).rgb + texture(uT,vT-uDir*1.3846154).rgb)*0.3162162;
  c += (texture(uT,vT+uDir*3.2307692).rgb + texture(uT,vT-uDir*3.2307692).rgb)*0.0702703;
  o = vec4(c,1.); }`
  const FS_COPY = `#version 300 es
precision highp float; uniform sampler2D uT; in vec2 vT; out vec4 o; void main(){ o = vec4(texture(uT,vT).rgb,1.); }`
  // The canvas sits ABOVE the page (mix-blend-mode: screen), so the page never becomes one page-tall layer on phones.
  // Behind every block of words the light is held back here instead (uR = their rects in px, feathered).
  const FS_COMP = `#version 300 es
precision highp float;
uniform sampler2D uA, uB4, uB8; uniform vec2 uView; uniform vec4 uR[16]; uniform float uRK[16], uRF[16]; uniform int uRN; in vec2 vT; out vec4 o;
void main(){ vec3 c = texture(uA,vT).rgb + texture(uB4,vT).rgb*0.26 + texture(uB8,vT).rgb*0.34;
  vec3 t = 1.0 - exp(-c*0.95);
  vec2 p = vec2(vT.x, 1.0-vT.y)*uView; float m = 1.0;
  for (int i=0;i<16;i++){ if (i>=uRN) break; vec4 r = uR[i];
    vec2 q = max(max(r.xy - p, p - r.zw), 0.0); float d = length(q);
    m = min(m, mix(uRK[i], 1.0, smoothstep(0.0, uRF[i], d))); }
  o = vec4(sqrt(t)*m, 1.0); }`

  function prog(vs, fs) {
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
      gl.attachShader(p, sh)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); U[a.name] = gl.getUniformLocation(p, a.name) }
    return { p, U, A: (nm) => gl.getAttribLocation(p, nm) }
  }
  let P
  try {
    P = { strand: prog(VS_STRAND, FS_STRAND), tip: prog(VS_TIP, FS_TIP), led: prog(VS_LED, FS_TIP), blur: prog(VS_Q, FS_BLUR), copy: prog(VS_Q, FS_COPY), comp: prog(VS_Q, FS_COMP) }
  } catch (e) { console.warn("nx: shader", e.message); root.classList.add("nx-nogl"); return }
  root.classList.add("nx-gl")

  // seeded random so every visit draws the same
  let rs = 7; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
  const seeds = new Float32Array(N * 9)
  for (let i = 0; i < N; i++) {
    let a = rnd(); a = a < 0.5 ? 0.5 - Math.pow(1 - 2 * a, 0.7) / 2 : 0.5 + Math.pow(2 * a - 1, 0.7) / 2
    if (rnd() < 0.55) a = (Math.round(a * 6) + (rnd() - 0.5) * 0.35) / 6
    seeds.set([a, rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), i], i * 9)
  }
  const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b }
  const seedB = buf(seeds)
  const strip = new Float32Array((SEG + 1) * 4)
  for (let i = 0; i <= SEG; i++) strip.set([i / SEG, -1, i / SEG, 1], i * 4)
  const stripB = buf(strip), quadB = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]))
  function vao(pr, base, inst) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, base); const b = pr.A("aB"); gl.enableVertexAttribArray(b); gl.vertexAttribPointer(b, 2, gl.FLOAT, false, 0, 0)
    if (inst) {
      gl.bindBuffer(gl.ARRAY_BUFFER, seedB)
      for (const [nm, sz, off] of [["aS1", 4, 0], ["aS2", 4, 16], ["aIdx", 1, 32]]) {
        const l = pr.A(nm); if (l < 0) continue
        gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, 36, off); gl.vertexAttribDivisor(l, 1)
      }
    }
    gl.bindVertexArray(null); return v
  }
  const vStrand = vao(P.strand, stripB, true), vTip = vao(P.tip, quadB, true), vQ = vao(P.blur, quadB, false)

  // ---------- forms -> one texture (K columns per form, one row per strand) + one LED buffer
  const secs = [...document.querySelectorAll("[data-scene]")]
  const names = [...new Set(secs.map((s) => s.dataset.scene).filter(Boolean))]
  const MOB = matchMedia("(max-width: 820px)")
  let VIS = secs
  const FORM = {}
  function resample(pl) {
    const seg = []; let tot = 0
    for (let i = 0; i < pl.length - 1; i++) { const l = Math.hypot(pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1], pl[i + 1][2] - pl[i][2]); seg.push(l); tot += l }
    const cnt = seg.map((l) => Math.max(1, Math.round((l / tot) * (K - 1))))
    let s = cnt.reduce((a, b) => a + b, 0)
    while (s > K - 1) { const i = cnt.indexOf(Math.max(...cnt)); if (cnt[i] < 2) break; cnt[i]--; s-- }
    while (s < K - 1) { const r = seg.map((l, j) => l / cnt[j]), i = r.indexOf(Math.max(...r)); cnt[i]++; s++ }
    const out = [pl[0].slice(0, 3)]
    seg.forEach((_, i) => { for (let k = 1; k <= cnt[i]; k++) { const f = k / cnt[i]; out.push([0, 1, 2].map((c) => pl[i][c] + (pl[i + 1][c] - pl[i][c]) * f)) } })
    while (out.length < K) out.push(out[out.length - 1])
    return { pts: out.slice(0, K), len: tot }
  }
  // a scene is one form, or two joined by "|" (a pair: half the strands each, every form drawn in its own DOM box).
  // Pair forms get their yaw and tilt baked in; a single form keeps its live turn (the globe spins).
  const rotM = (yaw, pitch) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy] }
  const mul = (R, p) => [R[0] * p[0] + R[3] * p[1] + R[6] * p[2], R[1] * p[0] + R[4] * p[1] + R[7] * p[2], R[2] * p[0] + R[5] * p[1] + R[8] * p[2]]
  const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const TW = K * Math.max(1, names.length), tex = new Float32Array(TW * N * 4), ledData = []
  names.forEach((nm, f) => {
    const ps = nm.split("|"), np = ps.length, pair = np > 1, base = (h) => Math.ceil(h * N / np) // R4c: the same split the shader uses (floor(i*np/N)); floor here put one stroke of each figure in its neighbour's box
    const parts = ps.map((n, h) => { const per = base(h + 1) - base(h)
      const S = NXS.get(n), R = rotM(S.yaw, S.flat ? 0 : 0.14), lines = pair ? S.lines.map((pl) => pl.map((p) => mul(R, p))) : S.lines.map((pl) => pl.map((p) => p.slice(0, 3)))
      const R_ = S.lines.map(resample), tot = R_.reduce((a, r) => a + r.len, 0), Rb = pair ? R_.map((r) => ({ pts: r.pts.map((p) => mul(R, p)), len: r.len })) : R_
      const want = Rb.map((r) => Math.max(1, (r.len / tot) * per)), cnt = want.map(Math.floor)
      let left = per - cnt.reduce((a, b) => a + b, 0)
      want.map((w, i) => [w - cnt[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { cnt[i]++; left-- } })
      const rows = []; Rb.forEach((r, i) => { for (let k = 0; k < cnt[i]; k++) rows.push(r.pts) })
      while (rows.length < per) rows.push(Rb[rows.length % Rb.length].pts)
      rows.length = per
      for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]] }
      for (let i = 0; i < per; i++) for (let k = 0; k < K; k++) tex.set([...rows[i][k], 1], ((i + base(h)) * TW + f * K + k) * 4)
      S.leds.forEach((l) => { const q = pair ? mul(R, l) : l; ledData.push(q[0], q[1], q[2], (l[3] || 0) + 2 * h, f) })
      // bounding box at the resting turn (used to fit the form to its box, and by the overlap check)
      const pts = lines.flat(), bp = pair ? pts : pts.map((p) => mul(R, p))
      const bb = [Math.min(...bp.map((p) => p[0])), Math.max(...bp.map((p) => p[0])), Math.min(...bp.map((p) => p[1])), Math.max(...bp.map((p) => p[1]))]
      return { bb, pts, lines }
    })
    const S0 = NXS.get(ps[0])
    FORM[nm] = { col: f, pair, np, parts, yaw: S0.yaw, spin: pair ? 0 : S0.spin, flat: S0.flat }
  })
  const shTex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, shTex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, N, 0, gl.RGBA, gl.FLOAT, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  const nLed = ledData.length / 5
  const vLed = (() => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, quadB); let l = P.led.A("aB"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf(new Float32Array(ledData.length ? ledData : [0, 0, 0, 0, -9])))
    l = P.led.A("aP"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(l, 1)
    l = P.led.A("aQ"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(l, 1)
    gl.bindVertexArray(null); return v
  })()

  // ---------- targets
  let W = 0, H = 0, dpr = 1, RT = {}, CEN = []
  function target(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, f, w, h }
  }
  // where each section sits centred on screen (scroll px), its figure boxes (page px) and its blocks of words
  let FIGS = [], MASK = [], FADE = []
  const WORDS = ".nx-ht,.nx-cap,.nx-thd,.nx-card,.nx-wrap,.nx-cue"
  const measure = () => {
    MASK = [...document.querySelectorAll(WORDS)].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(), k = e.matches(".nx-card,.nx-wrap") ? 0.12 : 0.2, pad = e.matches(".nx-cue") ? 0 : -10
      // R4: a trio caption sits right under its own figure, so its shade feathers out fast (the figure stays lit)
      const fe = e.matches(".nx-trio .nx-cap,.nx-thd") ? (MOB.matches ? 14 : 36) : 130
      return [r.left - pad, r.top + scrollY - pad, r.right + pad, r.bottom + scrollY + pad, k, fe, e] })
    VIS = secs.filter((s) => s.getClientRects().length)
    CEN = VIS.map((s) => { const r = s.getBoundingClientRect(); return r.top + scrollY + Math.min(r.height, innerHeight) / 2 - innerHeight / 2 })
    FIGS = VIS.map((s) => [...s.querySelectorAll(".nx-fig")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height] }))
    FADE = VIS.map((s) => [...s.querySelectorAll(WORDS)])
  }
  function resize() {
    measure()
    dpr = Math.min(window.devicePixelRatio || 1, phone() ? 1.5 : 1.75)
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr)
    if (w === W && h === H) return
    W = cv.width = w; H = cv.height = h
    for (const k in RT) { gl.deleteTexture(RT[k].t); gl.deleteFramebuffer(RT[k].f) }
    const q = [Math.max(1, w >> 2), Math.max(1, h >> 2)], e = [Math.max(1, w >> 3), Math.max(1, h >> 3)]
    RT = { a: target(w, h), q1: target(...q), q2: target(...q), e1: target(...e), e2: target(...e) }
  }
  resize(); addEventListener("resize", resize); addEventListener("load", measure)
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body)

  const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.substr(i, 2), 16) / 255) ** 2)
  const COL = { cDeep: lin("#0F6E8C"), cCyan: lin("#3FC6DA"), cHi: lin("#E6FBFF"), cGold: lin("#E0B86A"), cSilver: lin("#D8E4EA") }
  const STAGE = lin("#05090C")
  const F = 1 / Math.tan((15 * Math.PI) / 180)

  function pass(pr, rt, tx, extra) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.f : null); gl.viewport(0, 0, rt ? rt.w : W, rt ? rt.h : H)
    gl.useProgram(pr.p); gl.bindVertexArray(vQ)
    tx.forEach(([nm, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.U[nm], i) })
    if (extra) extra(pr.U)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const blur = (src, tmp) => {
    for (let k = 0; k < 2; k++) {
      pass(P.blur, tmp, [["uT", src.t]], (U) => gl.uniform2f(U.uDir, (1 + k) / src.w, 0))
      pass(P.blur, src, [["uT", tmp.t]], (U) => gl.uniform2f(U.uDir, 0, (1 + k) / src.h))
    }
  }
  // ---------- frame
  let STATE = {}, SHAPE = null, FIGNOW = [], ySm = scrollY, tPrev = performance.now(), t0 = tPrev, idle = false, lastY = -1
  function frame(now) {
    const dt = Math.min(64, now - tPrev); tPrev = now
    ySm = scrollY // R4: no smoothing filter, so the figures never lag the scroll; the snap scroll is the easing
    const el = (now - t0) / 1000, time = RM ? 3.0 : el
    const ph = phone(), asp = W / H, HH = Math.tan((15 * Math.PI) / 180) * 6, HW = HH * asp

    // which two sections we are between, and how far
    const mob = MOB.matches
    let i = 0; while (i < CEN.length - 1 && ySm >= CEN[i + 1]) i++
    const j = Math.min(i + 1, CEN.length - 1)
    const tr = j === i ? 0 : Math.max(0, Math.min(1, (ySm - CEN[i]) / (CEN[j] - CEN[i]))), t = HOLD(tr)
    STATE = { i: secs.indexOf(VIS[i]), j: secs.indexOf(VIS[tr > 0.5 ? j : i]), tr, t: tr > 0.5 ? t : 1 - t }
    const sa = VIS[i].dataset.scene, sb = VIS[j].dataset.scene
    const fanA = +(VIS[i].dataset.fan || 0.4), fanB = +(VIS[j].dataset.fan || 0.4)
    let A = sa || sb, B = sb || sa, M = (sa ? 1 - t : 0) + (sb ? t : 0), mix = sa && sb ? t : sa ? 0 : 1
    if (!A) { A = B = names[0]; M = 0; mix = 0 }
    // fit each form into its own box: the box rides with the page, the words sit outside it
    const pxw = 2 * HW / innerWidth, pxh = 2 * HH / innerHeight
    const place = (nm, si) => {
      const f = FORM[nm], bx = FIGS[si] || []
      const yaw = f.yaw + (f.spin ? time * 0.18 : f.flat || RM ? 0 : Math.sin(el * 0.25) * 0.06)
      const one = (h) => {
        const b = bx[h] || bx[0] || [innerWidth * 0.25, ySm + innerHeight * 0.2, innerWidth * 0.5, innerHeight * 0.4], q = f.parts[h].bb
        const sc = Math.min((b[2] * pxw) / (q[1] - q[0]), (b[3] * pxh) / (q[3] - q[2])) * (f.flat ? 0.94 : 0.84)
        const cx = b[0] + b[2] / 2, cy = b[1] - ySm + b[3] / 2
        return [[(cx / innerWidth - 0.5) * 2 * HW - (sc * (q[0] + q[1])) / 2, (0.5 - cy / innerHeight) * 2 * HH - (sc * (q[2] + q[3])) / 2, 0], sc]
      }
      const q = [0, 1, 2].map((h) => one(Math.min(h, f.np - 1)))
      return { col: f.col, np: f.np, pos: q.map((x) => x[0]), sc: q.map((x) => x[1]), rot: f.pair ? ID : rotM(yaw, f.flat ? 0 : 0.14), f }
    }
    const pa = place(A, sa ? i : j), pb = place(B, sb ? j : i)
    // words: when a form is on either side, the words of this section fade out before the strands leave (tr 0.12 to 0.26)
    // and the next section's words fade in once its form has settled (tr 0.74 to 0.88); other sections' words stay out
    // R4: the old trio's words are gone (tr 0.25) before its strands move (0.26) and arrive (0.75 to 0.82) as the
    // strands settle (0.74), so at every snapped rest all three captions are at full opacity and never two trios at once
    const withForm = !!(sa || sb)
    FADE.forEach((els, k) => { const o = !withForm ? 1 : k === i ? 1 - ss(0.16, 0.25, tr) : k === j ? ss(0.75, 0.82, tr) : 0
      const v = o.toFixed(3); els.forEach((e) => { if (e._o !== v) { e._o = v; e.style.opacity = v } }) })
    // the figure's projected bounding box this frame (overlap check): settled = the form's own points; in flight = whole screen
    if (M <= 0) FIGNOW = []
    else if (t > 0 && t < 1) FIGNOW = [[0, 0, innerWidth, innerHeight, "in flight"]]
    else { const q = mix < 0.5 ? pa : pb; SHAPE = { q, asp }; FIGNOW = q.f.parts.map((pt, h) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
        const sc = q.sc[h], P0 = q.pos[h]
        for (const p0 of pt.pts) { const p = mul(q.rot, p0), X = P0[0] + p[0] * sc, Y = P0[1] + p[1] * sc, Z = P0[2] + p[2] * sc, w = 6 - Z
          const px = ((X * F) / asp / w + 1) / 2 * innerWidth, py = (1 - ((Y * F) / w + 1) / 2) * innerHeight
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py) }
        return [x0 - 4, y0 - 4, x1 + 4, y1 + 4, A + ":" + h] }) }

    const grow = RM ? 1 : T(0.15, 0, 0.4, 0.26, 0.6, 0.43, 1.0, 0.72, 1.5, 0.9, 2.1, 1)(el)
    const fill = RM ? 1 : T(0.3, 0.3, 2.0, 1)(el)
    const fan = fanA + (fanB - fanA) * t

    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.a.f); gl.viewport(0, 0, W, H)
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
    const set = (pr) => {
      const U = pr.U; gl.useProgram(pr.p)
      const f1 = (n, v) => U[n] && gl.uniform1f(U[n], v)
      f1("uTime", time); f1("uF", F); f1("uAspect", asp); f1("uCamZ", 6); f1("uDpr", dpr); f1("uWidth", ph ? 1.5 : 1.7)
      f1("uDip", mob ? 1 : 0); f1("uGrow", grow); f1("uFill", fill); f1("uM", M); f1("uFan", fan); f1("uShMix", mix)
      f1("uColA", pa.col); f1("uColB", pb.col); f1("uNA", pa.np); f1("uNB", pb.np)
      U["uSA[0]"] && gl.uniform1fv(U["uSA[0]"], pa.sc); U["uSB[0]"] && gl.uniform1fv(U["uSB[0]"], pb.sc)
      U["uPA[0]"] && gl.uniform3fv(U["uPA[0]"], pa.pos.flat()); U["uPB[0]"] && gl.uniform3fv(U["uPB[0]"], pb.pos.flat())
      f1("uLen", (ph ? 3.2 : 2.1) * HW); f1("uSpread", ph ? 2.3 : 2.05); f1("uWave", 1); f1("uDroop", 0.25); f1("uCurl", 0.25)
      U.uRes && gl.uniform2f(U.uRes, W, H)
      U.uOrigin && gl.uniform2f(U.uOrigin, HW * 1.02, (0.5 - (ph ? 0.44 : 0.55)) * 2 * HH)
      U.uRotA && gl.uniformMatrix3fv(U.uRotA, false, pa.rot); U.uRotB && gl.uniformMatrix3fv(U.uRotB, false, pb.rot)
      for (const k in COL) U[k] && gl.uniform3fv(U[k], COL[k])
      if (U.uSh) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(U.uSh, 0) }
    }
    set(P.strand); gl.bindVertexArray(vStrand); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, N)
    if (M < 1) { set(P.tip); gl.bindVertexArray(vTip); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N) }
    if (M > 0.75 && nLed) { set(P.led); gl.bindVertexArray(vLed); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLed) }
    gl.disable(gl.BLEND)

    pass(P.copy, RT.q1, [["uT", RT.a.t]]); blur(RT.q1, RT.q2)
    pass(P.copy, RT.e1, [["uT", RT.q1.t]]); blur(RT.e1, RT.e2)
    const vis = []
    for (const r of MASK) { const t0 = r[1] - ySm, t1 = r[3] - ySm; if (t1 > -60 && t0 < innerHeight + 60 && vis.length < 96) vis.push(r[0], t0, r[2], t1, 1 - (1 - r[4]) * (r[6]._o === undefined ? 1 : +r[6]._o), r[5]) } // R4: words faded out = no shade, so strands in flight stay lit
    pass(P.comp, null, [["uA", RT.a.t], ["uB4", RT.q1.t], ["uB8", RT.e1.t]], (U) => {
      gl.uniform2f(U.uView, innerWidth, innerHeight); gl.uniform1i(U.uRN, vis.length / 6)
      if (vis.length) { const R4 = [], K1 = [], F1 = []; for (let k = 0; k < vis.length; k += 6) { R4.push(vis[k], vis[k + 1], vis[k + 2], vis[k + 3]); K1.push(vis[k + 4]); F1.push(vis[k + 5]) }
        gl.uniform4fv(U["uR[0]"], R4); gl.uniform1fv(U["uRK[0]"], K1); gl.uniform1fv(U["uRF[0]"], F1) }
    })

    // reduced motion: a still frame, redrawn only when the scroll moves
    if (!RM || ySm !== lastY) loop(); else idle = true
    lastY = ySm
  }
  const loop = () => requestAnimationFrame(frame)
  const wake = () => { if (idle) { idle = false; loop() } }
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake)
  loop()
  window.__nx = { N, hf, dpr: () => dpr, forms: names, figs: () => FIGNOW, state: () => STATE,
    // test hook (R4c): the settled figures' polylines projected to css px, to check the drawing against its own shape
    shape: () => SHAPE && SHAPE.q.f.parts.map((pt, h) => pt.lines.map((pl) => pl.map((p0) => { const q = SHAPE.q, p = mul(q.rot, q.f.pair ? p0 : p0), X = q.pos[h][0] + p[0] * q.sc[h], Y = q.pos[h][1] + p[1] * q.sc[h], w = 6 - (q.pos[h][2] + p[2] * q.sc[h])
      return [((X * F) / SHAPE.asp / w + 1) / 2 * innerWidth, (1 - ((Y * F) / w + 1) / 2) * innerHeight] }))) }
})()
