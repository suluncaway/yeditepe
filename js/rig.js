// YEDİTEPE — iskelet: poz tanımı, ters kinematik, yaylı saç/etek/pelerin fiziği
'use strict';
// Poz alanları: [ileri, yukarı, yan(+ = kameraya)] ; eller kol boyu, ayaklar bacak boyu birimiyle
const PF = { h: [0, 3], o: [3, 3], s: [6, 3], c: [9, 3], n: [12, 3], L: [15, 3], R: [18, 3], l: [21, 3], r: [24, 3], e: [27, 2], k: [29, 2], p: [31, 2], y: [33, 2], u: [35, 3], v: [38, 3], b: [41, 3], x: [44, 3] };
const PN = 47;
const POSE0 = (() => { const a = new Float32Array(PN), s = (k, v) => a.set(v, PF[k][0]); s('h', [0, -.07, 0]); s('o', [40, 4, 0]); s('s', [4, 2, 0]); s('c', [6, 2, 0]); s('n', [0, 22, 0]); s('L', [.72, -.06, -.10]); s('R', [.46, -.14, .10]); s('l', [.27, 0, -.08]); s('r', [-.27, 0, .12]); s('e', [0, 0]); s('k', [0, 0]); s('p', [0, 0]); s('y', [18, 58]); s('u', [0, 0, 30]); s('v', [0, 0, 30]); return a; })();
function pose(d, base) { const a = new Float32Array(base || POSE0); for (const k in d) if (PF[k]) a.set(d[k], PF[k][0]); return a; }
function poseLerp(out, a, b, t) { for (let i = 0; i < PN; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; }

function ik2(A, T, l1, l2, pole) { // iki kemikli ters kinematik: orta eklem + uç
  let d = v3.sub(T, A), L = v3.len(d); const mx = (l1 + l2) * .9985, mn = Math.abs(l1 - l2) + .02; if (L < 1e-5) { d = [0, -1, 0]; L = 1; } const n = v3.mul(d, 1 / L); L = clamp(L, mn, mx);
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); let p = v3.mad(pole, n, -v3.dot(pole, n)); if (v3.len(p) < 1e-3) p = v3.cross(n, [1, 0, 0]); p = v3.norm(p);
  return [v3.add(v3.mad(A, n, a), v3.mul(p, h)), v3.mad(A, n, L), p, n];
}
function frameQ(dir, pole) { const y = v3.norm(v3.mad(pole, dir, -v3.dot(pole, dir))); return Q.basis(dir, y, v3.cross(dir, y)); }

class Rig {
  constructor(model) {
    this.m = model; this.bones = model.bones; const n = this.n = model.bones.length; this.idx = {}; model.bones.forEach((b, i) => this.idx[b.n] = i);
    this.q = Array.from({ length: n }, () => [0, 0, 0, 1]); this.p = model.bones.map(b => b.pos.slice()); this.mat = new Float32Array(n * 12); this.tex = R.gl ? R.bonesTex(n) : null;
    const B = k => model.bones[this.idx[k]].pos; this.B = B; this.lim = {};
    for (const s of ['L', 'R']) {
      const sh = B('uarm' + s), el = B('farm' + s), wr = B('hand' + s), hp = B('thigh' + s), kn = B('shin' + s), an = B('foot' + s), d1 = v3.norm(v3.sub(el, sh)), d2 = v3.norm(v3.sub(wr, el)), g1 = v3.norm(v3.sub(kn, hp)), g2 = v3.norm(v3.sub(an, kn));
      const W = [0, 0, 1], N = v3.norm(v3.cross(d2, W));
      this.lim[s] = { ua: v3.dist(sh, el), fa: v3.dist(el, wr), th: v3.dist(hp, kn), sn: v3.dist(kn, an), fU: Q.conj(frameQ(d1, [0, 0, -1])), fF: Q.conj(frameQ(d2, [0, 0, -1])), fT: Q.conj(frameQ(g1, [0, 0, 1])), fS: Q.conj(frameQ(g2, [0, 0, 1])), D: d2, W, N: s === 'L' ? N : v3.mul(N, -1), an };
    }
    this.ch = model.chains.map(c => { const pts = c.ids.map(i => model.bones[i].pos.slice()); pts.push(c.tip.slice()); return { ...c, bind: pts, len: pts.slice(1).map((p, i) => v3.dist(p, pts[i])), dir: pts.slice(1).map((p, i) => v3.norm(v3.sub(p, pts[i]))), cur: pts.map(p => p.slice()), prv: pts.map(p => p.slice()) }; });
    this.mat0 = new Float32Array(n * 12); this.matR = new Float32Array(n * 12); this.w0 = new Float32Array(16); this.worldR = new Float32Array(16); this.ara0 = 0; this.scale = model.meta.scale; this.wx = 0; this.wy = 0; this.first = true; this.world = M4.id(); this.spinV = 0;
  }
  // P: poz, X: {x,y,z,face,yaw} dünya konumu
  solve(P, X, dt = 1) {
    const q = this.q, p = this.p, I = this.idx, M = this.m.meta, LL = M.legL, AL = M.armL, B0 = this.B; const g = k => PF[k][0];
    const Bq = Q.mul(Q.axis(0, 1, 0, -P[41]), Q.mul(Q.axis(1, 0, 0, P[42]), Q.axis(0, 0, 1, P[43])));
    const rb = B0('root'), hip = [-P[2] * LL, rb[1] + P[1] * LL + P[45] * LL, P[0] * LL + P[44] * LL], piv = hip; const BT = v => v3.add(piv, Q.rot(Bq, v3.sub(v, piv)));
    const eu = (y, pi, r) => Q.mul(Q.axis(0, 1, 0, -y), Q.mul(Q.axis(1, 0, 0, pi), Q.axis(0, 0, 1, r)));
    q[I.root] = Q.mul(Bq, eu(P[3], P[4], P[5])); p[I.root] = hip;
    const child = (n, par, rq) => { const i = I[n], j = I[par]; p[i] = v3.add(p[j], Q.rot(q[j], v3.sub(this.bones[i].pos, this.bones[j].pos))); q[i] = rq; };
    child('spine', 'root', Q.mul(q[I.root], eu(P[7], P[6], P[8]))); child('chest', 'spine', Q.mul(q[I.spine], eu(P[10], P[9], P[11])));
    const hq = Q.mul(Bq, eu(P[13], P[12], P[14])); child('neck', 'chest', Q.slerp(q[I.chest], hq, .5)); child('head', 'neck', hq);
    const cq = q[I.chest], cp = p[I.chest], cb = B0('chest'); const ref = v3.add(cp, Q.rot(cq, [0, B0('uarmL')[1] - cb[1], 0]));
    for (const s of ['L', 'R']) {
      const lr = s === 'L', K = this.lim[s], o = lr ? 15 : 18, bi = I['uarm' + s], fi = I['farm' + s], hi = I['hand' + s]; let sh = v3.add(cp, Q.rot(cq, v3.sub(this.bones[bi].pos, cb)));
      const T = v3.add(ref, Q.rot(Bq, [-P[o + 2] * AL, P[o + 1] * AL, P[o] * AL])); const dv = v3.sub(T, sh), dl = v3.len(dv), over = clamp(dl - AL * .9, 0, .07); if (over > 0) sh = v3.mad(sh, dv, over / dl);
      const out = lr ? 1 : -1, yaw = P[3] + P[7] + P[10]; let pole = Q.rot(Q.mul(Bq, Q.axis(0, 1, 0, -yaw)), [out * .42, -1, -.34]); const n = v3.norm(dv); pole = Q.rot(Q.axis(n[0], n[1], n[2], (lr ? -1 : 1) * P[27 + (lr ? 0 : 1)]), pole);
      if (dt > 0) pole = this.don(lr ? 0 : 1, n, pole); const r = ik2(sh, T, K.ua, K.fa, pole), d1 = v3.norm(v3.sub(r[0], sh)), d2 = v3.norm(v3.sub(r[1], r[0]));
      p[bi] = sh; p[fi] = r[0]; p[hi] = r[1]; q[bi] = Q.mul(frameQ(d1, r[2]), K.fU); const u = lr ? 35 : 38, rs = lr ? -1 : 1; const roll = P[u + 2] * rs; const fq = Q.mul(frameQ(d2, r[2]), K.fF);
      q[fi] = Q.mul(fq, Q.axis(K.D[0], K.D[1], K.D[2], roll * .5)); q[hi] = Q.mul(fq, Q.mul(Q.axis(K.D[0], K.D[1], K.D[2], roll), Q.mul(Q.axis(0, 0, 1, P[u] * -rs), Q.axis(K.N[0], K.N[1], K.N[2], P[u + 1] * rs))));
    }
    for (const s of ['L', 'R']) {
      const lr = s === 'L', K = this.lim[s], o = lr ? 21 : 24, ti = I['thigh' + s], si = I['shin' + s], fi = I['foot' + s], j = lr ? 0 : 1; const A = v3.add(hip, Q.rot(q[I.root], v3.sub(this.bones[ti].pos, rb)));
      let T = BT([-P[o + 2] * LL, K.an[1] + P[o + 1] * LL + P[45] * LL, P[o] * LL + P[44] * LL]); const fy = P[33 + j]; let pole = Q.rot(Q.mul(Bq, Q.axis(0, 1, 0, -(fy * .75 + P[29 + j]))), [lr ? .12 : -.12, .28, 1]);
      if (dt > 0) pole = this.don(lr ? 2 : 3, v3.norm(v3.sub(T, A)), pole); const r = ik2(A, T, K.th, K.sn, pole), d1 = v3.norm(v3.sub(r[0], A)), d2 = v3.norm(v3.sub(r[1], r[0])); p[ti] = A; p[si] = r[0]; p[fi] = r[1]; q[ti] = Q.mul(frameQ(d1, r[2]), K.fT); q[si] = Q.mul(frameQ(d2, r[2]), K.fS);
      const flat = Q.mul(Bq, Q.mul(Q.axis(0, 1, 0, -fy), Q.axis(1, 0, 0, P[31 + j]))), fol = Q.mul(q[si], Q.axis(1, 0, 0, 28 + P[31 + j])), lift = sstep(.07, .3, P[o + 1]); q[fi] = Q.slerp(flat, fol, lift);
    }
    // düşüş fiziği varsa kemikleri o yazar; poz kaynağı değişince eski duruştan yumuşak geçilir
    if (this.dus) this.dus.coz(this); if (this.mix) this.mixT(X); if (this.sakla) { this.son = { q: this.q.map(v => v.slice()), r: this.p[I.root].slice(), y: X.y / this.scale }; }
    // yaylı zincirler
    const sc = this.scale, mvz = clamp((X.x - this.wx) * X.face / sc, -.12, .12), mvy = clamp((X.y - this.wy) / sc, -.12, .12); this.wx = X.x; this.wy = X.y; const wind = X.wind || 0, tm = X.t || 0;
    const caps = this.ch.some(c => c.col) ? ['thighL', 'thighR', 'shinL', 'shinR'].map((n, i) => { const a = p[I[n]], b = p[I[['shinL', 'shinR', 'footL', 'footR'][i]]]; return [a, b, i < 2 ? .098 : .062, i < 2 ? .068 : .05]; }) : null;
    for (const c of this.ch) {
      const pq = q[c.par], pp = p[c.par], pb = this.bones[c.par].pos, N = c.cur.length; const T0 = v3.add(pp, Q.rot(pq, v3.sub(c.bind[0], pb))); let bnd = c.bind;
      if (c.wing) { const w = this.wing ?? 0, a = Q.mul(Q.axis(0, 1, 0, c.wing * (1 - w) * 38), Q.axis(0, 0, 1, c.wing * (-74 * (1 - w) + (this.flap || 0)))); bnd = c.bind.map(b => v3.add(c.bind[0], Q.rot(a, v3.sub(b, c.bind[0])))); }
      else if (c.snake !== undefined) bnd = c.bind.map((b, j) => [b[0] + Math.sin(tm * 2.6 + j * 1.3 + c.snake) * .02 * j, b[1] + Math.cos(tm * 2.1 + j * 1.1 + c.snake * 2) * .014 * j, b[2] + Math.sin(tm * 1.7 + j + c.snake * 3) * .018 * j]);
      if (this.first) for (let j = 0; j < N; j++) { c.cur[j] = v3.add(pp, Q.rot(pq, v3.sub(c.bind[j], pb))); c.prv[j] = c.cur[j].slice(); }
      else if (dt > 0) {
        c.cur[0] = T0;
        for (let j = 1; j < N; j++) {
          const a = c.cur[j], b = c.prv[j], T = v3.add(pp, Q.rot(pq, v3.sub(bnd[j], pb))); a[2] -= mvz; b[2] -= mvz; a[1] -= mvy; b[1] -= mvy; const vx = (a[0] - b[0]) * c.damp, vy = (a[1] - b[1]) * c.damp, vz = (a[2] - b[2]) * c.damp; b[0] = a[0]; b[1] = a[1]; b[2] = a[2];
          const w = wind * c.wind * .0016 * (1 + .7 * Math.sin(tm * 3.1 + j + c.bind[0][0] * 9)); const st = c.stiff * (1 - .35 * j / N);
          a[0] += vx + (T[0] - a[0]) * st; a[1] += vy + (T[1] - a[1]) * st - .0028 * c.grav; a[2] += vz + (T[2] - a[2]) * st - w * X.face;
          if (this.flare && c.sk) { const rx = a[0] - pp[0], rz = a[2] - pp[2], l = Math.hypot(rx, rz) || 1; a[0] += rx / l * this.flare * .02 * j; a[2] += rz / l * this.flare * .02 * j; a[1] += this.flare * .011 * j; }
          if (caps && c.col) for (const k of caps) { const ab = v3.sub(k[1], k[0]), h = clamp(v3.dot(v3.sub(a, k[0]), ab) / v3.dot(ab, ab)), m = v3.mad(k[0], ab, h), d = v3.sub(a, m), l = v3.len(d), rr = lerp(k[2], k[3], h) + .012; if (l < rr) { const f = (rr - l) / (l || 1); a[0] += d[0] * f; a[1] += d[1] * f; a[2] += d[2] * f; } }
          const pr = c.cur[j - 1], d = v3.sub(a, pr), l = v3.len(d) || 1, f = c.len[j - 1] / l; a[0] = pr[0] + d[0] * f; a[1] = pr[1] + d[1] * f; a[2] = pr[2] + d[2] * f; if (a[1] < .015 && P[42] === 0) a[1] = .015;
        }
      }
      for (let j = 0; j < N - 1; j++) { const i = c.ids[j], d = v3.norm(v3.sub(c.cur[j + 1], c.cur[j])); q[i] = Q.mul(Q.arc(Q.rot(pq, c.dir[j]), d), pq); p[i] = c.cur[j]; }
    }
    const m = this.mat; this.mat0.set(m); this.w0.set(this.world); this.ara0 = this.first ? 0 : 1; this.first = false; for (let i = 0; i < this.n; i++) { const [x, y, z, w] = q[i], b = this.bones[i].pos, t = p[i], o = i * 12; const a0 = 1 - 2 * (y * y + z * z), a1 = 2 * (x * y - z * w), a2 = 2 * (x * z + y * w), b0 = 2 * (x * y + z * w), b1 = 1 - 2 * (x * x + z * z), b2 = 2 * (y * z - x * w), c0 = 2 * (x * z - y * w), c1 = 2 * (y * z + x * w), c2 = 1 - 2 * (x * x + y * y); m[o] = a0; m[o + 1] = a1; m[o + 2] = a2; m[o + 3] = t[0] - (a0 * b[0] + a1 * b[1] + a2 * b[2]); m[o + 4] = b0; m[o + 5] = b1; m[o + 6] = b2; m[o + 7] = t[1] - (b0 * b[0] + b1 * b[1] + b2 * b[2]); m[o + 8] = c0; m[o + 9] = c1; m[o + 10] = c2; m[o + 11] = t[2] - (c0 * b[0] + c1 * b[1] + c2 * b[2]); }
    if (this.tex) R.setBones(this.tex, m, this.n);
    const f = X.face, yw = (X.yaw || 0) * D2R, cy = Math.cos(yw), sy = Math.sin(yw), W = this.world; // yerel z -> dünya x*face, yerel x -> dünya -z
    const ax = [0, 0, -1], az = [f, 0, 0]; const ry = v => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy]; const A = ry(ax), C = ry(az); W[0] = A[0] * sc; W[1] = 0; W[2] = A[2] * sc; W[4] = 0; W[5] = sc; W[6] = 0; W[8] = C[0] * sc; W[9] = 0; W[10] = C[2] * sc; W[12] = X.x; W[13] = X.y; W[14] = X.z || 0; W[15] = 1; if (this.mirror !== f < 0 || Math.abs(W[12] - this.w0[12]) > .7 || Math.abs(W[13] - this.w0[13]) > .7) this.ara0 = 0; this.mirror = f < 0;
  }
  // dirsek ve diz, uzuv ekseni çevresinde bir karede ters dönemez: istenen yöne sınırlı hızla döner
  don(i, n, pole) {
    const S = this.dn || (this.dn = [0, 0, 0, 0]), e0 = S[i]; let pp = v3.mad(pole, n, -v3.dot(pole, n)); const m = v3.len(pp) / (v3.len(pole) || 1); if (e0 && !this.first) {
      let e = v3.mad(e0, n, -v3.dot(e0, n)); if (v3.len(e) > .05) { e = v3.norm(e); if (m < .02) pp = e; else { pp = v3.norm(pp); const c = v3.cross(e, pp), a = Math.atan2(v3.dot(c, n), v3.dot(e, pp)) * 57.29578, s = clamp(a * (.3 + .55 * Math.min(1, m * 1.6)), -34, 34); pp = Q.rot(Q.axis(n[0], n[1], n[2], s), e); } } }
    if (v3.len(pp) < 1e-3) return pole; return S[i] = v3.norm(pp);
  }
  // iki hesap adımının arasındaki görüntü (k: 0 önceki, 1 son adım)
  ara(k) { const m = this.mat, W = this.world, R_ = this.worldR; if (!this.ara0 || k >= 1) { R_.set(W); if (this.tex) R.setBones(this.tex, m, this.n); return R_; } const a = this.mat0, b = this.matR, w = this.w0; for (let i = 0; i < m.length; i++) b[i] = a[i] + (m[i] - a[i]) * k; for (let i = 0; i < 16; i++) R_[i] = w[i] + (W[i] - w[i]) * k; if (this.tex) R.setBones(this.tex, b, this.n); return R_; }
  karis(n) { if (this.son) this.mix = { ...this.son, n, t: 0 }; }
  mixT() { const m = this.mix, q = this.q, p = this.p, w = 1 - sstep(0, 1, ++m.t / m.n); if (m.t >= m.n) { this.mix = null; return; } const A = this.anaK || (this.anaK = ['root', 'spine', 'chest', 'neck', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'].map(k => [this.idx[k], this.bones[this.idx[k]].p])); if (!m.yon) m.yon = A.map(([i]) => { const a = q[i], b = m.q[i]; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? b.map(v => -v) : b.slice(); }); if (!m.on) m.on = A.map(([i]) => q[i].slice()); A.forEach(([i, j], k) => { let u = q[i]; const e = m.on[k]; if (u[0] * e[0] + u[1] * e[1] + u[2] * e[2] + u[3] * e[3] < 0) u = u.map(v => -v); m.on[k] = u; q[i] = Q.ara(u, m.yon[k], w); p[i] = k ? v3.add(p[j], Q.rot(q[j], v3.sub(this.bones[i].pos, this.bones[j].pos))) : v3.lerp(p[i], m.r, w); }); }
  at(bone, off) { const i = this.idx[bone]; let v = this.p[i]; if (off) v = v3.add(v, Q.rot(this.q[i], v3.sub(off, this.bones[i].pos))); const m = this.world; return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]; }
}
