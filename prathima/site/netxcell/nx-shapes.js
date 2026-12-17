/* Netxcell equipment forms as fibre line-art (Picasso, 16 Dec 2026). Used by nx.js (WebGL) and render.mjs (no-WebGL SVG).
   A form = { lines: [[x,y,z]...][], leds: [[x,y,z,kind]], yaw } in local units, y up. NXS.get(name) returns it normalised:
   centred, height 2, plus hw (half width) so the page can fit it to the screen. kind 0 = silver LED, 1 = gold LED. */
(function (g) {
  const P = Math.PI
  const rect = (x0, y0, x1, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]]
  const arc = (cx, cy, r, a0, a1, z = 0, n = 20, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + ry * Math.sin(a), z] })
  const ring = (cx, cy, r, z = 0, ry = r) => arc(cx, cy, r, 0, 2 * P, z, 26, ry)
  // a closed round-cornered rectangle
  const rrect = (x0, y0, x1, y1, r, z = 0) => [...arc(x1 - r, y0 + r, r, -P / 2, 0, z, 4), ...arc(x1 - r, y1 - r, r, 0, P / 2, z, 4), ...arc(x0 + r, y1 - r, r, P / 2, P, z, 4), ...arc(x0 + r, y0 + r, r, P, 1.5 * P, z, 4), [x1 - r, y0, z]]
  const box = (x0, y0, z0, x1, y1, z1) => [rect(x0, y0, x1, y1, z1), [[x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]], [[x1, y1, z0], [x1, y0, z0], [x1, y0, z1]]]

  // stroke font for the record numbers (height 1.6, baseline 0)
  const GLY = {
    "0": { w: 0.95, s: [ring(0.45, 0.8, 0.42, 0, 0.8)] },
    "1": { w: 0.8, s: [[[0.12, 1.28, 0], [0.45, 1.6, 0], [0.45, 0, 0]], [[0.12, 0, 0], [0.78, 0, 0]]] },
    "2": { w: 0.95, s: [[...arc(0.45, 1.15, 0.42, P * 0.9, -P * 0.22, 0, 14), [0.06, 0, 0], [0.9, 0, 0]]] },
    "3": { w: 0.95, s: [[...arc(0.45, 1.21, 0.39, P * 0.85, -P * 0.5, 0, 14), ...arc(0.45, 0.41, 0.41, P * 0.5, -P * 0.85, 0, 16)]] }, // 16 Dec: for 300M+
    "5": { w: 0.95, s: [[[0.86, 1.6, 0], [0.16, 1.6, 0], [0.1, 0.95, 0], ...arc(0.45, 0.5, 0.48, P * 0.72, -P * 0.8, 0, 16)]] },
    "+": { w: 0.9, s: [[[0.08, 0.72, 0], [0.82, 0.72, 0]], [[0.45, 0.35, 0], [0.45, 1.09, 0]]] },
    ",": { w: 0.4, s: [[[0.2, 0.16, 0], [0.06, -0.22, 0]]] },
    "M": { w: 1.3, s: [[[0, 0, 0], [0, 1.6, 0], [0.56, 0.62, 0], [1.12, 1.6, 0], [1.12, 0, 0]]] },
  }
  function text(t) {
    const lines = []; let x = 0
    for (const ch of t) { const G = GLY[ch]; G.s.forEach((pl) => lines.push(pl.map(([a, b, c]) => [a + x, b, c]))); x += G.w + 0.16 }
    return { lines, leds: [], yaw: 0, flat: 1 }
  }

  const F = {
    rack() {
      const L = [], E = [], W = 0.6, H = 1.0, D = 0.42, zf = D
      L.push(rect(-W, -H, W, H, zf))
      // back face: top and bottom edges only, so no upright cuts through the rack face
      L.push([[-W, H, -D], [W, H, -D]], [[-W, -H, -D], [W, -H, -D]])
      for (const [x, y] of [[-W, -H], [W, -H], [-W, H], [W, H]]) L.push([[x, y, zf], [x, y, -D]])
      L.push([[W, -H, -D], [W, H, -D]]) // the far right upright sits outside the face
      L.push([[-W + 0.07, -H + 0.05, zf], [-W + 0.07, H - 0.05, zf]], [[W - 0.07, -H + 0.05, zf], [W - 0.07, H - 0.05, zf]])
      L.push([[-W, H - 0.1, zf], [W, H - 0.1, zf]])
      const U = 0.118, x0 = -W + 0.1, x1 = W - 0.1
      let y = H - 0.16
      for (const k of ["switch", "patch", "srv1", "srv1", "srv2", "srv1", "srv2", "srv1", "storage", "srv1"]) {
        const h = (k === "srv2" || k === "storage" ? 2 : 1) * U - 0.014, yb = y - h, cy = (y + yb) / 2
        L.push(rect(x0, yb, x1, y, zf))
        if (k === "switch") {
          for (let i = 0; i < 12; i++) { const px = x0 + 0.24 + i * 0.066; L.push(rect(px, cy - 0.022, px + 0.046, cy + 0.022, zf)); E.push([px + 0.023, cy + 0.036, zf, i % 3 ? 0 : 1]) }
          E.push([x0 + 0.08, cy, zf, 1])
        } else if (k === "patch") {
          L.push([[x0 + 0.06, cy, zf], [x1 - 0.06, cy, zf]])
          for (let i = 0; i < 8; i++) { const px = x0 + 0.12 + i * 0.112; L.push([[px, cy - 0.03, zf], [px + 0.05, cy - 0.03, zf]]) }
        } else if (k === "storage") {
          for (let i = 0; i < 6; i++) { const px = x0 + 0.06 + i * 0.165; L.push(rect(px, yb + 0.03, px + 0.14, y - 0.03, zf)); E.push([px + 0.12, y - 0.055, zf, i % 2]) }
        } else {
          const n = k === "srv2" ? 4 : 2
          for (let i = 0; i < n; i++) { const vy = yb + (i + 1) * h / (n + 1); L.push([[x0 + 0.12, vy, zf], [x0 + 0.42, vy, zf]]) }
          for (let i = 0; i < (k === "srv2" ? 4 : 3); i++) { const px = x0 + 0.52 + i * 0.15; L.push(rect(px, yb + 0.025, px + 0.12, y - 0.025, zf)) }
          E.push([x0 + 0.06, cy, zf, 0], [x0 + 0.06, cy - 0.03, zf, 1])
        }
        y = yb - 0.014
      }
      return { lines: L, leds: E, yaw: -0.4 }
    },
    // a fibre cable bundle running into a switch
    cable() {
      const L = [], E = [], x0 = 0.1, x1 = 2.1, y0 = -0.34, y1 = 0.3, z0 = -0.9, z1 = 0.25
      L.push(...box(x0, y0, z0, x1, y1, z1))
      for (let i = 0; i < 8; i++) { const px = x0 + 0.45 + i * 0.18; L.push(rect(px, -0.14, px + 0.12, 0.04, z1)); E.push([px + 0.065, 0.1, z1, i % 3 === 0 ? 1 : 0]) }
      E.push([x0 + 0.18, 0.08, z1, 1], [x0 + 0.18, -0.12, z1, 0])
      L.push([[x0 + 0.1, 0.12, z1], [x0 + 0.3, 0.12, z1]])
      // the cable: jacket, then 8 fibres fanning out into the ports
      L.push([[-1.5, 0.08, z1], [-0.7, 0.08, z1]], [[-1.5, -0.2, z1], [-0.7, -0.2, z1]])
      L.push(ring(-1.5, -0.06, 0.05, z1, 0.14))
      for (let i = 0; i < 8; i++) {
        const tx = x0 + 0.51 + i * 0.18, ty = -0.05, sy = -0.17 + i * 0.033
        const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12, e = t * t * (3 - 2 * t); pts.push([-1.5 + (tx + 1.5) * t, sy + (ty - sy) * e + Math.sin(t * P) * (i - 3.5) * 0.07, z1]) }
        L.push(pts)
      }
      return { lines: L, leds: E, yaw: -0.45 }
    },
    // CPaaS: a phone with message bubbles
    phone() {
      const L = [rrect(-0.55, -1, 0.55, 1, 0.14), rect(-0.47, -0.82, 0.47, 0.84), [[-0.1, 0.92, 0], [0.1, 0.92, 0]], ring(0, -0.91, 0.045)]
      const bub = (x0, y0, x1, y1, left) => { L.push(rrect(x0, y0, x1, y1, 0.06)); L.push(left ? [[x0 + 0.08, y0, 0], [x0 + 0.02, y0 - 0.08, 0], [x0 + 0.16, y0, 0]] : [[x1 - 0.08, y0, 0], [x1 - 0.02, y0 - 0.08, 0], [x1 - 0.16, y0, 0]]) }
      bub(-0.4, 0.42, 0.18, 0.7, 1); bub(-0.12, 0.02, 0.4, 0.3, 0); bub(-0.4, -0.38, 0.26, -0.1, 1)
      L.push([[-0.32, 0.56, 0], [0.08, 0.56, 0]], [[-0.02, 0.16, 0], [0.3, 0.16, 0]], [[-0.32, -0.24, 0], [0.16, -0.24, 0]])
      L.push([[-0.4, -0.7, 0], [0.26, -0.7, 0]], [[0.3, -0.76, 0], [0.4, -0.7, 0], [0.3, -0.64, 0]])
      for (let i = 0; i < 3; i++) L.push(arc(0.55, 0.95, 0.22 + i * 0.18, -0.15, 0.95, 0, 10))
      return { lines: L, leds: [[0.43, 0.76, 0, 1], [-0.16, -0.91, 0, 0]], yaw: -0.18 }
    },
    // telecom: a lattice tower radiating signal
    tower() {
      const L = [], E = [], b = 0.42, t = 0.07, yb = -1, yt = 0.62
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      c.forEach(([sx, sz]) => L.push([[sx * b, yb, sz * b], [sx * t, yt, sz * t]]))
      const at = (f, sx, sz) => { const w = b + (t - b) * f; return [sx * w, yb + (yt - yb) * f, sz * w] }
      for (let k = 0; k < 6; k++) {
        const f0 = k / 6, f1 = (k + 1) / 6
        L.push([at(f0, -1, 1), at(f1, 1, 1), at(f1, -1, 1)], [at(f0, 1, 1), at(f1, -1, 1)])
        L.push([at(f0, 1, 1), at(f1, 1, -1)], [at(f0, 1, -1), at(f1, 1, 1)])
        L.push([at(f1, -1, 1), at(f1, 1, 1), at(f1, 1, -1), at(f1, -1, -1), at(f1, -1, 1)])
      }
      L.push([[0, yt, 0], [0, 1, 0]])
      for (const [x, z] of [[-0.13, 0.13], [0.13, 0.13], [0.13, -0.13]]) L.push(rect(x - 0.035, 0.66, x + 0.035, 0.86, z))
      for (let i = 0; i < 4; i++) { const r = 0.32 + i * 0.26; L.push(arc(0, 0.76, r, -0.5, 0.5, 0, 12)); L.push(arc(0, 0.76, r, P - 0.5, P + 0.5, 0, 12)) }
      E.push([0, 1, 0, 1], [0, 0.62, 0, 0])
      return { lines: L, leds: E, yaw: -0.5 }
    },
    // digital governance: a monitor, a laptop and a mouse on a desk
    desk() {
      const L = [], E = []
      L.push(rect(-1.5, -0.25, 0.1, 0.85, 0), rect(-1.42, -0.17, 0.02, 0.77, 0))
      L.push([[-0.75, -0.25, 0], [-0.75, -0.6, 0]], ring(-0.75, -0.62, 0.32, 0, 0.05))
      // a form on the monitor screen
      for (let i = 0; i < 3; i++) L.push(rect(-1.25, 0.5 - i * 0.2, -0.35, 0.6 - i * 0.2, 0))
      L.push(rect(-1.25, -0.08, -0.85, 0.02, 0))
      // laptop: lid and keyboard deck
      const lx0 = 0.4, lx1 = 1.45, ly = -0.6, lz0 = 0, lz1 = 0.62
      L.push([[lx0, ly, lz0], [lx1, ly, lz0], [lx1, ly, lz1], [lx0, ly, lz1], [lx0, ly, lz0]])
      L.push([[lx0, ly, lz0], [lx0 + 0.04, 0.12, -0.12], [lx1 - 0.04, 0.12, -0.12], [lx1, ly, lz0]])
      L.push([[lx0 + 0.1, ly + 0.08, lz0 - 0.02], [lx0 + 0.12, 0.05, -0.1], [lx1 - 0.12, 0.05, -0.1], [lx1 - 0.1, ly + 0.08, lz0 - 0.02], [lx0 + 0.1, ly + 0.08, lz0 - 0.02]])
      for (let i = 0; i < 3; i++) L.push([[lx0 + 0.12, ly, 0.1 + i * 0.1], [lx1 - 0.12, ly, 0.1 + i * 0.1]])
      L.push(rect(lx0 + 0.38, ly, lx1 - 0.38, ly, 0.48).map(([x, y, z], i) => [x, y, z + (i === 2 || i === 3 ? 0.1 : 0)]))
      // mouse
      L.push(ring(1.8, -0.6, 0.11, 0.45, 0.17).map(([x, y]) => [x, -0.6, 0.45 + (y + 0.6)]))
      L.push([[1.8, -0.6, 0.29], [1.8, -0.6, 0.4]], [[1.8, -0.6, 0.29], [1.65, -0.6, 0.05], [1.2, -0.6, 0.0]])
      E.push([-0.1, -0.2, 0, 1], [lx1 - 0.15, ly, 0.55, 0])
      return { lines: L, leds: E, yaw: -0.3 }
    },
    // staffing: three people, linked
    people() {
      const L = [], E = []
      const man = (cx, s) => { L.push(ring(cx, 0.35 * s, 0.24 * s)); L.push(arc(cx, -0.55 * s, 0.5 * s, 0, P, 0, 18, 0.62 * s)); L.push([[cx - 0.5 * s, -0.55 * s, 0], [cx + 0.5 * s, -0.55 * s, 0]]) }
      man(-1.1, 0.8); man(0, 1); man(1.1, 0.8)
      E.push([-1.1, 0.28, 0, 0], [0, 0.35, 0, 1], [1.1, 0.28, 0, 0])
      return { lines: L, leds: E, yaw: 0 }
    },
    // fleet and transit: a bus with a location pin
    bus() {
      const L = [], E = []
      L.push(rrect(-1.6, -0.45, 1.6, 0.55, 0.14))
      for (let i = 0; i < 6; i++) { const x = -1.42 + i * 0.42; L.push(rect(x, 0.05, x + 0.34, 0.42)) }
      L.push(rect(1.12, -0.35, 1.45, 0.42), [[1.285, -0.35, 0], [1.285, 0.42, 0]])
      L.push([[-1.6, -0.05, 0], [1.1, -0.05, 0]])
      for (const x of [-0.95, 0.75]) { L.push(ring(x, -0.45, 0.22)); L.push(ring(x, -0.45, 0.08)) }
      L.push(arc(0.2, 1.05, 0.2, -0.35, P + 0.35, 0, 16), [[0.2 - 0.19, 0.98, 0], [0.2, 0.62, 0], [0.2 + 0.19, 0.98, 0]], ring(0.2, 1.06, 0.07))
      for (let i = 0; i < 2; i++) L.push(arc(0.2, 1.05, 0.34 + i * 0.16, P * 0.15, P * 0.85, 0, 10))
      E.push([-1.52, -0.3, 0, 1], [1.52, -0.3, 0, 0], [0.2, 1.06, 0, 1])
      return { lines: L, leds: E, yaw: 0 }
    },
    // Reach (R4, 17 Dec): Fortune 500 enterprises = a skyline of towers; certifications = a seal with a tick and ribbons
    hq() {
      const L = [], E = []
      const T = [[-1.25, -0.45, 0.35], [-0.38, 0.38, 1.0], [0.48, 1.2, 0.05]]
      for (const [x0, x1, top] of T) {
        L.push(rect(x0, -1, x1, top))
        for (let y = -0.75; y < top - 0.15; y += 0.3) L.push([[x0 + 0.1, y, 0], [x1 - 0.1, y, 0]])
      }
      L.push([[-1.5, -1, 0], [1.45, -1, 0]], [[0, 1.0, 0], [0, 1.3, 0]])
      E.push([0, 1.3, 0, 1], [-0.85, 0.35, 0, 0], [0.84, 0.05, 0, 0])
      return { lines: L, leds: E, yaw: 0, flat: 1 }
    },
    seal() {
      const L = [], E = []
      L.push(ring(0, 0.25, 0.85), ring(0, 0.25, 0.66))
      L.push([[-0.3, 0.27, 0], [-0.08, 0.04, 0], [0.34, 0.5, 0]])
      L.push([[-0.42, -0.48, 0], [-0.62, -1.15, 0], [-0.4, -1.0, 0], [-0.22, -1.2, 0], [-0.05, -0.58, 0]])
      L.push([[0.42, -0.48, 0], [0.62, -1.15, 0], [0.4, -1.0, 0], [0.22, -1.2, 0], [0.05, -0.58, 0]])
      E.push([0, 1.1, 0, 1], [-0.85, 0.25, 0, 0], [0.85, 0.25, 0, 0])
      return { lines: L, leds: E, yaw: 0, flat: 1 }
    },
    // four continents: a wire globe
    globe() {
      const L = [], E = []
      for (const y of [-0.66, -0.34, 0, 0.34, 0.66]) { const r = Math.sqrt(1 - y * y); L.push(arc(0, 0, r, 0, 2 * P, 0, 26).map(([x, z]) => [x, y, z])) }
      for (let k = 0; k < 6; k++) { const a = k * P / 6; L.push(arc(0, 0, 1, 0, 2 * P, 0, 26).map(([u, v]) => [u * Math.cos(a), v, u * Math.sin(a)])) }
      // India, Africa, Europe, North America (lat, lon) as gold LEDs
      for (const [la, lo] of [[21, 78], [2, 20], [50, 10], [40, -100]]) { const p = la * P / 180, q = lo * P / 180; E.push([Math.cos(p) * Math.sin(q), Math.sin(p), Math.cos(p) * Math.cos(q), 1]) }
      return { lines: L, leds: E, yaw: 0.6, spin: 1 }
    },
  }
  for (const t of ["25+", "300M+", "1500+", "200+", "5,000+", "10,000+"]) F["n" + t] = () => text(t)

  // a phone group: rows split by "^", forms in a row by "~"; each form at height 2 with its own yaw baked in
  function group(name) {
    const L = [], E = []; let y = 0
    const rows = name.split("^").map((r) => r.split("~").map((n) => { const G = get(n), c = Math.cos(G.yaw), sn = Math.sin(G.yaw)
      const rot = (p) => [p[0] * c + p[2] * sn, p[1], -p[0] * sn + p[2] * c, ...p.slice(3)]
      return { lines: G.lines.map((pl) => pl.map(rot)), leds: G.leds.map(rot), w: 2 * G.hw + (G.flat ? 0 : 0.5), flat: G.flat } }))
    for (const row of rows) {
      const tw = row.reduce((a, f) => a + f.w, 0) + 0.5 * (row.length - 1); let x = -tw / 2
      for (const f of row) { const dx = x + f.w / 2; L.push(...f.lines.map((pl) => pl.map((p) => [p[0] + dx, p[1] - y, p[2]]))); E.push(...f.leds.map((p) => [p[0] + dx, p[1] - y, p[2], p[3]])); x += f.w + 0.5 }
      y += 2.6
    }
    return { lines: L, leds: E, yaw: 0, flat: rows.every((r) => r.every((f) => f.flat)) ? 1 : 0 }
  }
  function get(name) {
    const S = /[~^]/.test(name) ? group(name) : F[name](); let a = [1e9, 1e9], b = [-1e9, -1e9]
    for (const pl of S.lines) for (const [x, y] of pl) { a = [Math.min(a[0], x), Math.min(a[1], y)]; b = [Math.max(b[0], x), Math.max(b[1], y)] }
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, k = 2 / (b[1] - a[1])
    const n = (p) => [(p[0] - cx) * k, (p[1] - cy) * k, p[2] * k, ...p.slice(3)]
    return { lines: S.lines.map((pl) => pl.map(n)), leds: S.leds.map(n), yaw: S.yaw, spin: S.spin || 0, flat: S.flat || 0, hw: (b[0] - a[0]) / 2 * k }
  }
  g.NXS = { get, names: Object.keys(F) }
})(typeof window !== "undefined" ? window : globalThis)
