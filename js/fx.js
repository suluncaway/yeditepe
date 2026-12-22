// YEDİTEPE — parçacıklar, silah izleri, uçan eşyalar ve ekran etkileri
'use strict';
const MAXP = 3600;
const PT = { kiv: 0, duman: 1, halka: 2, yer: 3, yildiz: 4, susam: 5, yagmur: 6, kar: 7, alev: 8, simsek: 9, kristal: 10, cizgi: 11, nota: 12, aura: 13, golge: 14 };
const FX = {
  p: [], buf: new Float32Array(MAXP * 12), n: 0, amb: null, trails: [], rate: 1,
  clear() { this.p.length = 0; this.trails.length = 0; this.n = 0; this.amb = null; },
  // o: {x,y,z,vx,vy,vz,g,d(sürtünme),s0,s1,c,a,t,life,rot,vr,asp,add,delay,floor}
  add(o) { if (this.p.length > MAXP - 420) return; o.age = -(o.delay || 0); o.seed = o.seed ?? Math.random(); o.rot = o.rot || 0; o.z = o.z || 0; o.c = o.c || [1, 1, 1]; this.p.push(o); return o; },
  tick(dt = 1) {
    const P = this.p; let j = 0; for (let i = 0; i < P.length; i++) {
      const o = P[i]; o.age += dt; if (o.age < 0) { P[j++] = o; continue; } if (o.age >= o.life) continue; const d = o.d ?? .96; o.vx = (o.vx || 0) * d; o.vy = (o.vy || 0) * d - (o.g || 0) * dt; o.vz = (o.vz || 0) * d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.vr) o.rot += o.vr * dt; if (o.floor && o.y < .03) { o.y = .03; o.vy *= -.4; o.vx *= .6; o.vr = (o.vr || 0) * .6; } if (o.fol) { const q = o.fol(o); if (q) { o.x = q[0]; o.y = q[1]; o.z = q[2]; } } P[j++] = o;
    } P.length = j;
    for (let i = this.trails.length - 1; i >= 0; i--) { const t = this.trails[i]; if (!t.on) { t.pts.splice(0, 2); if (t.pts.length < 2) this.trails.splice(i, 1); } }
  },
  // ortam: yağmur, kar, toz, ateş böceği…
  ambient(def) { this.amb = null; if (!def) return; const r = rngSeed(7), n = Math.round(def.n * this.rate), a = []; for (let i = 0; i < n; i++) a.push([r(), r(), r(), r()]); this.amb = { t: def.t, a }; },
  write(t, cam) {
    const B = this.buf; let k = 0; const put = (x, y, z, s, r, g, b, a, rot, ty, asp, seed) => { if (k >= MAXP) return; const o = k * 12; B[o] = x; B[o + 1] = y; B[o + 2] = z; B[o + 3] = s; B[o + 4] = r; B[o + 5] = g; B[o + 6] = b; B[o + 7] = a; B[o + 8] = rot; B[o + 9] = ty; B[o + 10] = asp; B[o + 11] = seed; k++; };
    const A = this.amb, cx = cam ? cam.eye[0] : 0; if (A) for (const q of A.a) {
      const w = (v, m) => ((v % m) + m) % m;
      if (A.t === 'yagmur' || A.t === 'firtina') { const st = A.t === 'firtina', sp = st ? 15 : 12, h = 9, tt = t * sp * (.8 + q[3] * .4), y = h - w(tt + q[1] * h, h), x = w(q[0] * 22 + (st ? -y * .55 : -y * .1) + t * 0, 22) - 11 + cx, z = -9 + q[2] * 13; put(x, y, z, .24 + q[3] * .16, .55, .62, .8, st ? .42 : .32, st ? .46 : .1, 6, .035, q[3]); if (y < .5 && z < 4 && z > -8) put(x, .02, z, .05 + (.5 - y) * .32, .6, .7, .9, .3 * y * 2, 0, 3, 1, q[3]); }
      else if (A.t === 'kar') { const h = 7, y = h - w(t * (.55 + q[3] * .5) + q[1] * h, h), x = w(q[0] * 20 + Math.sin(t * .6 + q[3] * 20) * .7 + t * .35, 20) - 10 + cx, z = -9 + q[2] * 13; put(x, y, z, .016 + q[3] * .024, .95, .97, 1, .9, 0, 7, 1, q[3]); }
      else if (A.t === 'toz') { const x = w(q[0] * 16 + t * .06, 16) - 8 + cx, y = .2 + w(q[1] * 4 + t * .05 * (q[3] - .5), 4), z = -6 + q[2] * 9; put(x, y, z, .012 + q[3] * .014, 1.4, 1, .55, .35 + .3 * Math.sin(t * 1.3 + q[3] * 40), 0, 0, 1, q[3]); }
      else if (A.t === 'ates') { const x = w(q[0] * 18 + Math.sin(t * .4 + q[3] * 30) * .9, 18) - 9 + cx, y = .3 + q[1] * 2.6 + Math.sin(t * .7 + q[0] * 40) * .25, z = -5 + q[2] * 6; put(x, y, z, .035, 1.8, 1.5, .5, Math.max(0, Math.sin(t * 1.9 + q[3] * 60)) * .8, 0, 0, 1, q[3]); }
      else if (A.t === 'damla') { const h = 6.6, y = h - w((t * 1.4 + q[1] * 7) ** 1 * 2.4, h * 2.2), x = (q[0] - .5) * 20, z = -7 + q[2] * 9; if (y > 0) put(x, y, z, .09, .7, .9, .9, .5, 0, 6, .07, 0); else if (y > -1.2) put(x, z < -2.6 ? -.22 : .02, z, .05 - y * .4, .5, .9, .85, .5 * (1 + y / 1.2), 0, 3, 1, q[3]); }
      else if (A.t === 'marti') { const x = w(q[0] * 60 + t * (1.6 + q[3]) * 1.4, 60) - 30, y = 4.2 + q[1] * 5 + Math.sin(t * .7 + q[3] * 9) * .4, z = -14 - q[2] * 16, fl = Math.sin(t * 6 + q[3] * 30) * .5; put(x - .28, y + .05, z, .3, .9, .9, .95, .9, fl, 11, 1.1, 0); put(x + .28, y + .05, z, .3, .9, .9, .95, .9, -fl, 11, 1.1, 0); }
    }
    for (const o of this.p) { if (o.age < 0) continue; const f = o.age / o.life, s = lerp(o.s0, o.s1 ?? o.s0, o.es ? o.es(f) : 1 - (1 - f) * (1 - f)), a = (o.a ?? 1) * (o.fin ? Math.min(1, f * o.fin) : 1) * (o.hold ? sstep(1, o.hold, f) : 1 - f); put(o.x, o.y, o.z, s, o.c[0], o.c[1], o.c[2], a, o.vdir ? Math.atan2(o.vy, o.vx * (o.mir || 1)) : o.rot, o.t, o.vdir ? clamp(Math.hypot(o.vx, o.vy) * 22, 1.2, 9) : o.asp ?? 1, o.seed); }
    return this.n = k;
  },
  trail(col, w = 14) { const t = { pts: [], col, on: 1, w, buf: new Float32Array(w * 2 * 7 * 4) }; this.trails.push(t); return t; },
  trailPts(t, a, b) { t.pts.push([a, b]); if (t.pts.length > t.w) t.pts.shift(); },
  drawTrails() { const out = []; for (const t of this.trails) { const n = t.pts.length; if (n < 3) continue; const B = t.buf; let k = 0; const at = u => { const i = Math.min(n - 2, Math.floor(u)), f = u - i, p = j => t.pts[clamp(j, 0, n - 1)]; const c = (a, b, c2, d) => a.map((_, q) => .5 * ((2 * b[q]) + (-a[q] + c2[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c2[q] - d[q]) * f * f + (-a[q] + 3 * b[q] - 3 * c2[q] + d[q]) * f * f * f)); return [c(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0]), c(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1])]; }; const N = Math.min(t.w * 2 * 2 - 1, (n - 1) * 3); for (let i = 0; i <= N; i++) { const [a, b] = at(i / N * (n - 1)), v = i / N; for (const [p, e] of [[a, 0], [b, 1]]) { B[k++] = p[0]; B[k++] = p[1]; B[k++] = p[2]; B[k++] = v; B[k++] = e; B[k++] = 0; B[k++] = 1; } } out.push({ buf: B, n: (N + 1) * 2, col: t.col }); } return out; },

  // --- hazır etkiler ---
  spark(x, y, z, dir, n, c, sp = .12, o = {}) { for (let i = 0; i < n; i++) { const a = (Math.random() - .5) * (o.spr ?? 1.9), s = sp * (.35 + Math.random()); this.add({ x, y, z: z + (Math.random() - .5) * .15, vx: Math.cos(a) * s * dir, vy: Math.sin(a) * s + sp * .25, vz: (Math.random() - .3) * s * .7, g: .0045, d: .94, s0: .035 * (o.s || 1), s1: .012, c, a: 1.4, t: 11, life: 16 + Math.random() * 16, vdir: 1 }); } },
  hit(x, y, z, dir, lvl, c) {
    const k = [.7, 1, 1.45, 2][lvl], hot = c.map(v => v * 2.4); this.add({ x, y, z: z + .25, s0: .30 * k, s1: .95 * k, c: hot, a: 1.5, t: 4, life: 9 + lvl * 2, rot: Math.random() * 3 }); this.add({ x, y, z: z + .22, s0: .22 * k, s1: .16 * k, c: [3, 2.8, 2.4], a: 1.3, t: 0, life: 7 }); this.add({ x, y, z: z + .2, s0: .12 * k, s1: .85 * k, c: hot, a: .9, t: 2, life: 13 + lvl * 3 }); this.spark(x, y, z, dir, 8 + lvl * 9, hot, .1 + lvl * .035);
    if (lvl > 1) { for (let i = 0; i < 7; i++) { const a = Math.random() * TAU; this.add({ x, y, z: z + .2, vx: Math.cos(a) * .02, vy: Math.sin(a) * .02, s0: .05, s1: .02, asp: 14 + Math.random() * 16, rot: a, c: hot, a: 1, t: 11, life: 10 + Math.random() * 6 }); } this.smoke(x, y, z, 4, .2, [.5, .45, .42]); }
  },
  block(x, y, z, dir, c = [.5, 1.1, 1.8]) { this.add({ x, y, z: z + .2, s0: .15, s1: .6, c, a: 1.1, t: 2, life: 12 }); this.add({ x, y, z: z + .2, s0: .4, s1: .1, c: [1, 1.8, 2.6], a: 1, t: 4, life: 8, rot: .7 }); this.spark(x, y, z, -dir, 7, [.8, 1.4, 2.2], .07); },
  smoke(x, y, z, n, s, c = [.6, .56, .5], o = {}) { for (let i = 0; i < n; i++) this.add({ x: x + (Math.random() - .5) * s, y: y + Math.random() * s * .5, z: z + (Math.random() - .5) * s, vx: (o.vx || 0) + (Math.random() - .5) * .03, vy: (o.vy ?? .008) + Math.random() * .012, vz: (Math.random() - .5) * .02, d: .93, s0: s * .5, s1: s * (1.4 + Math.random()), c, a: o.a ?? .5, t: 1, life: (o.life || 26) + Math.random() * 16, rot: Math.random() * 6, vr: (Math.random() - .5) * .03 }); },
  dust(x, z = 0, k = 1, y = 0) { const c = this.dustC || [.55, .5, .45]; this.add({ x, y: y + .03, z, s0: .2, s1: 1.1 * k, c, a: .5, t: 3, life: 18 }); for (let i = 0; i < 9 * k; i++) { const a = Math.random() * TAU; this.add({ x, y: y + .06, z, vx: Math.cos(a) * .05 * k, vy: .006 + Math.random() * .012, vz: Math.sin(a) * .035, d: .9, s0: .1, s1: .38 * k, c, a: .42, t: 1, life: 20 + Math.random() * 14, rot: Math.random() * 6 }); } },
  ring(x, y, z, s, c, life = 20, t = 2, s0 = .1) { this.add({ x, y, z, s0, s1: s, c, a: 1.1, t, life, rot: Math.random() * 6 }); },
  flame(x, y, z, n, s, c = [1.6, .8, .3]) { for (let i = 0; i < n; i++) this.add({ x: x + (Math.random() - .5) * s, y, z: z + (Math.random() - .5) * s * .5, vx: (Math.random() - .5) * .01, vy: .018 + Math.random() * .025, d: .98, s0: s * .6, s1: s * .2, c, a: 1, t: 8, life: 16 + Math.random() * 14 }); },
  bits(x, y, z, n, c, sp = .1, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random(); this.add({ x, y, z, vx: Math.cos(a) * sp * e + (o.vx || 0), vy: sp * (.4 + Math.random() * .9), vz: Math.sin(a) * sp * e * .7, g: o.g ?? .005, d: .985, s0: (o.s || .05) * (.6 + Math.random() * .8), c: Array.isArray(c[0]) ? pick(c) : c, a: 1.5, hold: .6, t: o.t ?? 5, life: 36 + Math.random() * 34, rot: Math.random() * 6, vr: (Math.random() - .5) * .5, floor: 1 }); } },
  bolt(x, y0, y1, z = 0, c = [.8, 1.4, 2.6], w = .5) { const h = (y1 - y0) / 2; this.add({ x, y: y0 + h, z, s0: h, asp: w / h, c, a: 1.6, t: 9, life: 13, hold: .5 }); this.add({ x, y: y0 + h, z, s0: h, asp: w * .5 / h, c: [2, 2.4, 3], a: 1.4, t: 9, life: 9, hold: .5 }); this.add({ x, y: y0 + .1, z, s0: .4, s1: 1.8, c, a: 1.2, t: 4, life: 14 }); this.ring(x, y0 + .04, z, 2, c, 18, 3); },
  aura(x, y, z, s, c, life = 24) { this.add({ x, y, z: z - .15, s0: s, s1: s * 1.35, c, a: .9, t: 13, life }); },
  heal(x, y, z, c = [.5, 1.8, .7]) { for (let i = 0; i < 14; i++) this.add({ x: x + (Math.random() - .5) * .7, y: y + Math.random() * 1.4, z: z + (Math.random() - .5) * .5, vy: .012 + Math.random() * .014, d: 1, s0: .05, s1: .02, c, a: 1, t: 0, life: 30 + Math.random() * 20, delay: i * 2 }); },
};

// Uçan/duran eşyalar (simit, terlik, gülle…) — ağ + çarpışma verisi
class Ent {
  constructor(g, own, o) { Object.assign(this, { g, own, x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, grav: 0, s: 1, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, sz: 0, r: .22, life: 180, age: 0, hits: 1, cd: 0, face: own ? own.face : 1 }, o); if (this.p) { const m = Models.props[this.p]; if (m) this.dc = { mesh: m.mesh, rigid: 1, out: 1, mirror: false, fxA: [0, 0, 0, 0] }; } g.ents.push(this); }
  tick() {
    this.age++; if (this.cd > 0) this.cd--; this.vy -= this.grav; this.x += this.vx; this.y += this.vy; this.z += this.vz; this.rx += this.sx; this.ry += this.sy; this.rz += this.sz; if (this.upd) this.upd(this, this.g); if (this.age > this.life || Math.abs(this.x) > 13 || this.y < -7 || this.y > 24) this.kill();
    if (this.hit && this.hits > 0 && !this.cd && !this.dead) { const o = this.own.opp, hb = o.hurt(); if (hb && this.x + (this.hw || this.r) > hb[0] && this.x - (this.hw || this.r) < hb[1] && this.y + (this.hh || this.r) > hb[2] && this.y - (this.hh || this.r) < hb[3] && Math.abs(this.z) < 1.2) { const r = this.g.strike(this.own, o, { ...this.hit, proj: 1, ent: this }, [clamp(this.x, hb[0], hb[1]), clamp(this.y, hb[2] + .2, hb[3]), .1]); if (r) { this.hits--; this.cd = this.hcd || 9; if (this.onHit) this.onHit(this, r); if (this.hits <= 0 && !this.stay) this.kill(1); } } }
  }
  kill(h) { if (this.dead) return; this.dead = 1; if (this.end) this.end(this, h); }
  draw() { if (!this.dc || this.hide) return null; const q = Q.mul(Q.axis(0, 1, 0, this.ry), Q.mul(Q.axis(0, 0, 1, this.rz), Q.axis(1, 0, 0, this.rx))), s = this.s; this.dc.world = M4.trs([this.x, this.y, this.z], q, Array.isArray(s) ? s : [s, s, s]); if (this.fxA) this.dc.fxA = this.fxA; if (this.fxB) this.dc.fxB = this.fxB; return this.dc; }
}
