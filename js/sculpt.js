// YEDİTEPE — SDF heykel atölyesi.
// Karakterler burada kil gibi yoğrulur: her parça yumuşak birleşen basit şekillerden oluşur,
// "surface nets" ile üçgenlere çevrilir, iskelete bağlanır ve gölgesi (AO) pişirilir.
// Bütün dosya tek fonksiyon: aynı kod hem ana sayfada hem Web Worker'da çalışır.
function SculptCore(G) {
  'use strict';
  const { sqrt, abs, max, min, sin, cos, exp, floor, ceil, atan2, PI, hypot, round } = Math;
  const D2R = PI / 180;
  const CAP = 0, ELL = 1, BOX = 2, TOR = 3, CYL = 4, PLN = 5;
  const PAT = { plain: 0, skin: 1, face: 2, cloth: 3, hstripe: 4, check: 5, floral: 6, knit: 7, leather: 8, metal: 9, hair: 10, fur: 11, cini: 12, denim: 13, wood: 14, scale: 15, storm: 16, glow: 17, damali: 18, sesame: 19, vstripe: 20, stone: 21, kilim: 22, silk: 23, furface: 24, ink: 25, inkface: 26, tavla: 27 };

  class Prim {
    constructor(t, bn) {
      this.t = t; this.bn = bn; this.b = 0; this.op = 0; this.k = -1; this.x = 0; this.y = 0; this.z = 0; this.rot = 0;
      this.m0 = 1; this.m1 = 0; this.m2 = 0; this.m3 = 0; this.m4 = 1; this.m5 = 0; this.m6 = 0; this.m7 = 0; this.m8 = 1;
      this.p0 = 0; this.p1 = 0; this.p2 = 0; this.p3 = 0; this.p4 = 0; this.p5 = 0;
    }
  }
  function setRot(q, r) {
    if (!r) return q;
    let m;
    if (r.length === 9) m = r; else { // Ry*Rx*Rz, satırlar = yerel eksenler
      const a = r[0] * D2R, b = r[1] * D2R, c = r[2] * D2R, sa = sin(a), ca = cos(a), sb = sin(b), cb = cos(b), sc = sin(c), cc = cos(c);
      m = [cb * cc + sb * sa * sc, ca * sc, -sb * cc + cb * sa * sc, -cb * sc + sb * sa * cc, ca * cc, sb * sc + cb * sa * cc, sb * ca, -sa, cb * ca];
    }
    q.rot = 1; q.m0 = m[0]; q.m1 = m[1]; q.m2 = m[2]; q.m3 = m[3]; q.m4 = m[4]; q.m5 = m[5]; q.m6 = m[6]; q.m7 = m[7]; q.m8 = m[8]; return q;
  }
  // ---- şekil kurucuları ----
  const cap = (bn, a, b, r1, r2 = r1, k = -1) => { const q = new Prim(CAP, bn); q.x = a[0]; q.y = a[1]; q.z = a[2]; q.p0 = b[0] - a[0]; q.p1 = b[1] - a[1]; q.p2 = b[2] - a[2]; q.p3 = 1 / max(1e-9, q.p0 * q.p0 + q.p1 * q.p1 + q.p2 * q.p2); q.p4 = r1; q.p5 = r2; q.k = k; return q; };
  const ell = (bn, c, r, rot, k = -1) => { const q = new Prim(ELL, bn); q.x = c[0]; q.y = c[1]; q.z = c[2]; if (typeof r === 'number') r = [r, r, r]; q.p0 = r[0]; q.p1 = r[1]; q.p2 = r[2]; q.p3 = min(r[0], r[1], r[2]); q.k = k; return setRot(q, rot); };
  const box = (bn, c, h, rd = .01, rot, tp = 0, k = -1) => { const q = new Prim(BOX, bn); q.x = c[0]; q.y = c[1]; q.z = c[2]; q.p0 = h[0]; q.p1 = h[1]; q.p2 = h[2]; q.p3 = min(rd, h[0], h[1], h[2]); q.p4 = tp; q.k = k; return setRot(q, rot); };
  const tor = (bn, c, R, r, rot, sq = 1, k = -1) => { const q = new Prim(TOR, bn); q.x = c[0]; q.y = c[1]; q.z = c[2]; q.p0 = R; q.p1 = r; q.p2 = sq; q.k = k; return setRot(q, rot); };
  const cyl = (bn, c, r1, r2, h, rd = .005, rot, k = -1) => { const q = new Prim(CYL, bn); q.x = c[0]; q.y = c[1]; q.z = c[2]; q.p0 = r1; q.p1 = r2; q.p2 = h; q.p3 = min(rd, h); q.k = k; return setRot(q, rot); };
  const pln = (n, d) => { const q = new Prim(PLN, ''); q.p0 = n[0]; q.p1 = n[1]; q.p2 = n[2]; q.p3 = d; q.op = 2; q.k = .006; return q; };
  const sub = (q, k = .01) => { q.op = 1; q.k = k; return q; };
  const inter = (q, k = .006) => { q.op = 2; q.k = k; return q; };
  const K = (q, k) => { q.k = k; return q; };
  const above = y => pln([0, -1, 0], y), below = y => pln([0, 1, 0], -y);
  function clone(q, inf = 0) { const c = Object.assign(new Prim(q.t, q.bn), q); if (inf) { if (q.t === CAP) { c.p4 += inf; c.p5 += inf; } else if (q.t === ELL) { c.p0 += inf; c.p1 += inf; c.p2 += inf; c.p3 += inf; } else if (q.t === BOX) { c.p0 += inf; c.p1 += inf; c.p2 += inf; c.p3 += inf * .7; } else if (q.t === TOR) c.p1 += inf; else if (q.t === CYL) { c.p0 += inf; c.p1 += inf; c.p2 += inf; } } return c; }
  const flipName = n => n.replace(/L(\d*)$/, 'R$1');
  function mir1(q) { const c = Object.assign(new Prim(q.t, flipName(q.bn)), q); c.bn = flipName(q.bn); c.x = -q.x; if (q.t === CAP || q.t === PLN) c.p0 = -q.p0; if (q.rot) { c.m1 = -q.m1; c.m2 = -q.m2; c.m3 = -q.m3; c.m6 = -q.m6; } return c; }
  const mir = (...qs) => { const a = qs.flat(); return a.concat(a.map(mir1)); };
  function crom(pts, n) { // Catmull-Rom örnekleme
    const o = [], P = i => pts[max(0, min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
    o.push(pts[pts.length - 1]); return o;
  }
  // eğri boru: bn tek isim ya da (i/n)->isim
  function tube(bn, pts, r0, r1, n = 3, k = .006, prof) { const c = crom(pts, n), o = [], N = c.length - 1; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; const R = t => (r0 + (r1 - r0) * t) * (prof ? prof(t) : 1); o.push(cap(typeof bn === 'function' ? bn((a + b) / 2) : bn, c[i], c[i + 1], R(a), R(b), k)); } return o; }

  function sd(q, x, y, z) {
    let px = x - q.x, py = y - q.y, pz = z - q.z;
    if (q.rot) { const a = q.m0 * px + q.m1 * py + q.m2 * pz, b = q.m3 * px + q.m4 * py + q.m5 * pz, c = q.m6 * px + q.m7 * py + q.m8 * pz; px = a; py = b; pz = c; }
    switch (q.t) {
      case CAP: { let h = (px * q.p0 + py * q.p1 + pz * q.p2) * q.p3; h = h < 0 ? 0 : h > 1 ? 1 : h; px -= q.p0 * h; py -= q.p1 * h; pz -= q.p2 * h; return sqrt(px * px + py * py + pz * pz) - (q.p4 + (q.p5 - q.p4) * h); }
      case ELL: { const ax = px / q.p0, ay = py / q.p1, az = pz / q.p2, k0 = sqrt(ax * ax + ay * ay + az * az); if (k0 < .35) return (k0 - 1) * q.p3; const bx = ax / q.p0, by = ay / q.p1, bz = az / q.p2; return k0 * (k0 - 1) / sqrt(bx * bx + by * by + bz * bz); }
      case BOX: { if (q.p4 !== 0) { let s = 1 + q.p4 * py / q.p1; if (s < .15) s = .15; px /= s; pz /= s; } const a = abs(px) - q.p0 + q.p3, b = abs(py) - q.p1 + q.p3, c = abs(pz) - q.p2 + q.p3, m = max(a, b, c), u = a > 0 ? a : 0, v = b > 0 ? b : 0, w = c > 0 ? c : 0; return (m < 0 ? m : 0) + sqrt(u * u + v * v + w * w) - q.p3; }
      case TOR: { const l = sqrt(px * px + pz * pz) - q.p0; py /= q.p2; return (sqrt(l * l + py * py) - q.p1) * (q.p2 < 1 ? q.p2 : 1); }
      case CYL: { if (q.p4 !== 0) pz /= q.p4; let h = py / q.p2; h = h < -1 ? -1 : h > 1 ? 1 : h; const r = q.p0 + (q.p1 - q.p0) * (h * .5 + .5), a = sqrt(px * px + pz * pz) - r + q.p3, b = abs(py) - q.p2 + q.p3, m = a > b ? a : b, u = a > 0 ? a : 0, v = b > 0 ? b : 0; return (m < 0 ? m : 0) + sqrt(u * u + v * v) - q.p3; }
      case PLN: return px * q.p0 + py * q.p1 + pz * q.p2 + q.p3;
    }
    return 1;
  }
  function evalList(L, n, disp, x, y, z) {
    let d = 1;
    for (let i = 0; i < n; i++) {
      const q = L[i]; let e = sd(q, x, y, z); const k = q.k;
      if (q.op === 0) { const h = k - abs(d - e); if (e < d) d = e; if (h > 0) d -= h * h / k * .25; }
      else { if (q.op === 1) e = -e; const h = k - abs(d - e); if (e > d) d = e; if (h > 0) d += h * h / k * .25; }
    }
    return disp ? d + disp(x, y, z) : d;
  }
  function bounds(q) {
    if (q.t === CAP) { const bx = q.x + q.p0, by = q.y + q.p1, bz = q.z + q.p2, r = max(q.p4, q.p5); return [min(q.x, bx) - r, min(q.y, by) - r, min(q.z, bz) - r, max(q.x, bx) + r, max(q.y, by) + r, max(q.z, bz) + r]; }
    let h; if (q.t === ELL) h = [q.p0, q.p1, q.p2]; else if (q.t === BOX) { const s = 1 + abs(q.p4); h = [q.p0 * s, q.p1, q.p2 * s]; } else if (q.t === TOR) h = [q.p0 + q.p1, q.p1 * max(1, q.p2), q.p0 + q.p1]; else h = [max(q.p0, q.p1), q.p2, max(q.p0, q.p1)];
    if (q.rot) h = [abs(q.m0) * h[0] + abs(q.m3) * h[1] + abs(q.m6) * h[2], abs(q.m1) * h[0] + abs(q.m4) * h[1] + abs(q.m7) * h[2], abs(q.m2) * h[0] + abs(q.m5) * h[1] + abs(q.m8) * h[2]];
    return [q.x - h[0], q.y - h[1], q.z - h[2], q.x + h[0], q.y + h[1], q.z + h[2]];
  }
  const hexc = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  class Sculpt {
    constructor() { this.bones = []; this.bi = {}; this.parts = []; this.chains = []; this.g = {}; this.meta = {}; }
    bone(n, parent, pos) { this.bi[n] = this.bones.length; this.bones.push({ n, p: parent ? this.bi[parent] : -1, pos: pos.slice() }); return n; }
    // yaylı zincir: her parça kendi kemiğini alır (saç, etek, pelerin, kuyruk…)
    chain(name, parent, pts, o = {}) { const ids = []; let p = parent; for (let i = 0; i < pts.length - 1; i++) { const n = name + i; this.bone(n, p, pts[i]); ids.push(this.bi[n]); p = n; } this.chains.push(Object.assign({ ids, tip: pts[pts.length - 1].slice(), par: this.bi[parent], stiff: .12, damp: .88, grav: .4, wind: 1, col: 0 }, o)); return name; }
    part(o, ...prims) { this.parts.push(Object.assign({ k: .02, res: .011, col: '#888888', col2: '#ffffff', pat: 'cloth', ps: 1, rough: .8, spec: .2, emis: 0, ws: .018 }, o, { prims: prims.flat(9) })); return this; }
    shell(groups, inf = .012) { return [].concat(...groups.split(' ').map(n => { const [g, s] = n.split(':'); return this.g[g].filter(q => !s || q.bn.endsWith(s)).map(q => clone(q, inf)); })); }
    build(lod = 1) {
      const S = this, out = { pos: [], nrm: [], col: [], col2: [], mat: [], bi: [], bw: [], idx: [] };
      for (const P of S.parts) { if (P.surf) continue; for (const q of P.prims) { q.b = q.bn ? S.bi[q.bn] : 0; if (q.b === undefined) throw Error('kemik yok: ' + q.bn); if (q.k < 0) q.k = P.k; } let bb = [9, 9, 9, -9, -9, -9]; for (const q of P.prims) if (q.op === 0) { const b = bounds(q); for (let i = 0; i < 3; i++) { bb[i] = min(bb[i], b[i]); bb[i + 3] = max(bb[i + 3], b[i + 3]); } } for (const q of P.prims) if (q.op === 2 && q.t === PLN && !q.rot) { const n = [q.p0, q.p1, q.p2]; for (let i = 0; i < 3; i++) { if (n[i] > .99) bb[i + 3] = min(bb[i + 3], -q.p3); if (n[i] < -.99) bb[i] = max(bb[i], q.p3); } } P.bb = bb; }
      for (const P of S.parts) P.surf ? S.meshSurf(P, out, lod) : S.mesh(P, out, lod);
      S.bakeAO(out);
      return { pos: new Float32Array(out.pos), nrm: new Float32Array(out.nrm), col: new Uint8Array(out.col), col2: new Uint8Array(out.col2), mat: new Uint8Array(out.mat), bi: new Uint8Array(out.bi), bw: new Uint8Array(out.bw), idx: new Uint32Array(out.idx), bones: S.bones, chains: S.chains, meta: S.meta };
    }
    mesh(P, out, lod) {
      const h = P.res * lod, m = h * 2.5 + (P.amp || 0), bb = P.bb, ox = bb[0] - m, oy = bb[1] - m, oz = bb[2] - m;
      const nx = ceil((bb[3] + m - ox) / h) + 1, ny = ceil((bb[4] + m - oy) / h) + 1, nz = ceil((bb[5] + m - oz) / h) + 1, nxy = nx * ny;
      const g = new Float32Array(nxy * nz), B = 8, bxn = ceil(nx / B), byn = ceil(ny / B), bzn = ceil(nz / B), R = B * h * .87;
      const lists = new Array(bxn * byn * bzn), disp = P.disp || null, prims = P.prims, np = prims.length, tmp = new Float64Array(np);
      for (let bz = 0; bz < bzn; bz++) for (let by = 0; by < byn; by++) for (let bx = 0; bx < bxn; bx++) {
        const cx = ox + (bx + .5) * B * h, cy = oy + (by + .5) * B * h, cz = oz + (bz + .5) * B * h;
        let dm = 9; for (let i = 0; i < np; i++) { const q = prims[i], e = sd(q, cx, cy, cz); tmp[i] = e; if (q.op === 0 && e < dm) dm = e; }
        const d = evalList(prims, np, null, cx, cy, cz), x0 = bx * B, y0 = by * B, z0 = bz * B, x1 = min(nx, x0 + B), y1 = min(ny, y0 + B), z1 = min(nz, z0 + B);
        if (abs(d) > R * 1.45 + (P.amp || 0) + h * 2) { const v = d > 0 ? 1 : -1; for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) { const o = z * nxy + y * nx; for (let x = x0; x < x1; x++) g[o + x] = v; } continue; }
        const L = []; for (let i = 0; i < np; i++) { const q = prims[i]; if (q.op !== 0 ? (q.op === 2 ? tmp[i] > -R * 1.5 - q.k - .02 : tmp[i] < R * 1.5 + q.k + .02) : tmp[i] < dm + q.k + R * 2.6) L.push(q); }
        lists[(bz * byn + by) * bxn + bx] = L; const n = L.length;
        for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) { const o = z * nxy + y * nx; for (let x = x0; x < x1; x++) g[o + x] = evalList(L, n, disp, ox + x * h, oy + y * h, oz + z * h); }
      }
      const vid = new Int32Array(nxy * nz).fill(-1), base0 = out.pos.length / 3, c1 = hexc(P.col), c2 = hexc(P.col2), pid = PAT[P.pat] ?? 0, wacc = new Float64Array(S_MAXB);
      const e = h * .35;
      for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
        const L = lists[((z >> 3) * byn + (y >> 3)) * bxn + (x >> 3)] || lists[(min(bzn - 1, (z + 1) >> 3) * byn + min(byn - 1, (y + 1) >> 3)) * bxn + min(bxn - 1, (x + 1) >> 3)];
        const o = z * nxy + y * nx + x;
        const a0 = g[o], a1 = g[o + 1], a2 = g[o + nx], a3 = g[o + nx + 1], a4 = g[o + nxy], a5 = g[o + nxy + 1], a6 = g[o + nxy + nx], a7 = g[o + nxy + nx + 1];
        const s = (a0 < 0) + (a1 < 0) + (a2 < 0) + (a3 < 0) + (a4 < 0) + (a5 < 0) + (a6 < 0) + (a7 < 0); if (s === 0 || s === 8) continue;
        let sx = 0, sy = 0, sz = 0, c = 0, t;
        if ((a0 < 0) !== (a1 < 0)) { t = a0 / (a0 - a1); sx += t; c++; } if ((a2 < 0) !== (a3 < 0)) { t = a2 / (a2 - a3); sx += t; sy++; c++; } if ((a4 < 0) !== (a5 < 0)) { t = a4 / (a4 - a5); sx += t; sz++; c++; } if ((a6 < 0) !== (a7 < 0)) { t = a6 / (a6 - a7); sx += t; sy++; sz++; c++; }
        if ((a0 < 0) !== (a2 < 0)) { t = a0 / (a0 - a2); sy += t; c++; } if ((a1 < 0) !== (a3 < 0)) { t = a1 / (a1 - a3); sy += t; sx++; c++; } if ((a4 < 0) !== (a6 < 0)) { t = a4 / (a4 - a6); sy += t; sz++; c++; } if ((a5 < 0) !== (a7 < 0)) { t = a5 / (a5 - a7); sy += t; sx++; sz++; c++; }
        if ((a0 < 0) !== (a4 < 0)) { t = a0 / (a0 - a4); sz += t; c++; } if ((a1 < 0) !== (a5 < 0)) { t = a1 / (a1 - a5); sz += t; sx++; c++; } if ((a2 < 0) !== (a6 < 0)) { t = a2 / (a2 - a6); sz += t; sy++; c++; } if ((a3 < 0) !== (a7 < 0)) { t = a3 / (a3 - a7); sz += t; sx++; sy++; c++; }
        let X = ox + (x + sx / c) * h, Y = oy + (y + sy / c) * h, Z = oz + (z + sz / c) * h, gx = 0, gy = 1, gz = 0;
        const LL = L || prims, n = LL.length;
        for (let it = 0; it < 2; it++) {
          const d1 = evalList(LL, n, disp, X + e, Y - e, Z - e), d2 = evalList(LL, n, disp, X - e, Y - e, Z + e), d3 = evalList(LL, n, disp, X - e, Y + e, Z - e), d4 = evalList(LL, n, disp, X + e, Y + e, Z + e);
          gx = d1 - d2 - d3 + d4; gy = -d1 - d2 + d3 + d4; gz = -d1 + d2 - d3 + d4; const l = hypot(gx, gy, gz); if (l < 1e-9) { gx = 0; gy = 1; gz = 0; } else { gx /= l; gy /= l; gz /= l; }
          if (it === 0) { let d = evalList(LL, n, disp, X, Y, Z); d = d > h * .7 ? h * .7 : d < -h * .7 ? -h * .7 : d; X -= gx * d; Y -= gy * d; Z -= gz * d; }
        }
        vid[o] = out.pos.length / 3; out.pos.push(X, Y, Z); out.nrm.push(gx, gy, gz);
        let cc = c1; if (P.paint) cc = P.paint(X, Y, Z, gx, gy, gz, c1, c2) || c1;
        out.col.push(cc[0], cc[1], cc[2], 255); out.col2.push(c2[0], c2[1], c2[2], min(255, P.ps * 32)); out.mat.push(pid, P.rough * 255, P.spec * 255, min(255, P.emis * 32));
        // ağırlıklar
        let W;
        if (P.wfn) W = P.wfn(X, Y, Z).map(w => [typeof w[0] === 'string' ? this.bi[w[0]] : w[0], w[1]]);
        else {
          let em = 9; const used = []; for (let i = 0; i < n; i++) if (LL[i].op === 0) { const q = sd(LL[i], X, Y, Z); if (q < em) em = q; }
          for (let i = 0; i < n; i++) if (LL[i].op === 0) { const q = exp(-(sd(LL[i], X, Y, Z) - em) / P.ws); if (q > .004) { const b = LL[i].b; if (wacc[b] === 0) used.push(b); wacc[b] = max(wacc[b], q); } }
          W = used.map(b => { const w = wacc[b]; wacc[b] = 0; return [b, w]; });
        }
        if (!W.length) W = [[(prims.find(q => q.op === 0) || prims[0]).b, 1]]; W.sort((a, b) => b[1] - a[1]); if (W.length > 4) W.length = 4; let ws = 0; for (const w of W) ws += w[1]; let rem = 255;
        for (let i = 0; i < 4; i++) { const w = W[i]; if (w) { const v = i === W.length - 1 ? rem : min(rem, round(w[1] / ws * 255)); rem -= v; out.bi.push(w[0]); out.bw.push(v); } else { out.bi.push(0); out.bw.push(0); } }
      }
      // yüzler
      const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) out.idx.push(a, b, c, a, c, d); else out.idx.push(a, c, b, a, d, c); };
      for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
        const o = z * nxy + y * nx + x, s = g[o] < 0;
        if (s !== (g[o + 1] < 0)) quad(vid[o - nx - nxy], vid[o - nxy], vid[o], vid[o - nx], s);
        if (s !== (g[o + nx] < 0)) quad(vid[o - 1 - nxy], vid[o - 1], vid[o], vid[o - nxy], s);
        if (s !== (g[o + nxy] < 0)) quad(vid[o - 1 - nx], vid[o - nx], vid[o], vid[o - 1], s);
      }
      P.v0 = base0; P.v1 = out.pos.length / 3;
    }
    // parametrik kumaş: surf(u,v)->[x,y,z], iki yüzlü ve kenarı kapalı
    meshSurf(P, out, lod) {
      const nu = max(3, round(P.nu / lod)), nv = max(2, round(P.nv / lod)), cl = !!P.closed, W = cl ? nu : nu + 1, H = nv + 1, th = (P.th || .012) / 2, b0 = out.pos.length / 3, c1 = hexc(P.col), c2 = hexc(P.col2), pid = PAT[P.pat] ?? 0, e = 1e-3;
      for (const sd of [1, -1]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const u = i / nu, v = j / nv, p = P.surf(u, v), a = P.surf(u + e, v), b = P.surf(u - e, v), c = P.surf(u, v + e), d = P.surf(u, v - e), U = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], V = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        let n = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]]; const l = hypot(...n) || 1; n = n.map(x => x / l * sd); const q = [p[0] + n[0] * th, p[1] + n[1] * th, p[2] + n[2] * th];
        out.pos.push(...q); out.nrm.push(...n); let cc = c1; if (P.paint) cc = P.paint(u, v, sd, c1, c2) || c1; out.col.push(cc[0], cc[1], cc[2], 255); out.col2.push(c2[0], c2[1], c2[2], min(255, P.ps * 32)); out.mat.push(pid, P.rough * 255, P.spec * 255, min(255, P.emis * 32));
        const w = P.wfn(p[0], p[1], p[2], u, v).map(w => [typeof w[0] === 'string' ? this.bi[w[0]] : w[0], w[1]]).filter(w => w[1] > .002); w.sort((a, b) => b[1] - a[1]); if (w.length > 4) w.length = 4; let s = 0; for (const x of w) s += x[1]; let rem = 255; for (let k = 0; k < 4; k++) { const x = w[k]; if (x) { const r = k === w.length - 1 ? rem : min(rem, round(x[1] / s * 255)); rem -= r; out.bi.push(x[0]); out.bw.push(r); } else { out.bi.push(0); out.bw.push(0); } }
      }
      const N = W * H, id = (s, i, j) => b0 + (s ? N : 0) + j * W + (cl ? i % nu : i), qd = (a, b, c, d) => out.idx.push(a, b, c, a, c, d);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { qd(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j + 1), id(0, i + 1, j)); qd(id(1, i, j), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1)); }
      for (let i = 0; i < nu; i++) { qd(id(0, i, nv), id(1, i, nv), id(1, i + 1, nv), id(0, i + 1, nv)); qd(id(0, i + 1, 0), id(1, i + 1, 0), id(1, i, 0), id(0, i, 0)); }
      if (!cl) for (let j = 0; j < nv; j++) { qd(id(0, 0, j), id(1, 0, j), id(1, 0, j + 1), id(0, 0, j + 1)); qd(id(0, nu, j + 1), id(1, nu, j + 1), id(1, nu, j), id(0, nu, j)); }
    }
    bakeAO(out) {
      const parts = this.parts.filter(p => !p.noAO && !p.surf), N = out.pos.length / 3, ds = [.018, .05, .11], ws = [.42, .36, .3];
      for (let i = 0; i < N; i++) {
        const x = out.pos[i * 3], y = out.pos[i * 3 + 1], z = out.pos[i * 3 + 2], nx = out.nrm[i * 3], ny = out.nrm[i * 3 + 1], nz = out.nrm[i * 3 + 2]; let occ = 0;
        for (let j = 0; j < 3; j++) {
          const t = ds[j], X = x + nx * t, Y = y + ny * t, Z = z + nz * t; let d = t;
          for (const P of parts) { const b = P.bb; if (X < b[0] - t || Y < b[1] - t || Z < b[2] - t || X > b[3] + t || Y > b[4] + t || Z > b[5] + t) continue; const L = P.prims, n = L.length; let r; if (n > 26) r = evalNear(L, n, X, Y, Z, t); else r = evalList(L, n, null, X, Y, Z); if (r < d) d = r; }
          occ += max(0, t - max(d, -t * .3)) / t * ws[j];
        }
        out.col[i * 4 + 3] = round(255 * max(.12, 1 - occ));
      }
    }
  }
  const S_MAXB = 256;
  const near = [];
  function evalNear(L, n, x, y, z, t) { let c = 0; for (let i = 0; i < n; i++) { const q = L[i]; if (q.op === 0) { const b = q.bb || (q.bb = bounds(q)), m = t + q.k; if (x < b[0] - m || y < b[1] - m || z < b[2] - m || x > b[3] + m || y > b[4] + m || z > b[5] + m) continue; } near[c++] = q; } return c ? evalList(near, c, null, x, y, z) : 1; }

  // ---------------- insan gövdesi ----------------
  function human(o) {
    o = Object.assign({ sw: .2, hw: .095, tl: 1, al: 1, ll: 1, hs: 1.12, mus: 1, arm: 1, leg: 1, fat: 0, fem: 0, neck: 1, hand: 1.18, foot: 1.12, chest: 1, waist: 1, jaw: 1, chin: 1, nose: 1, noseW: 1, brow: 1, cheek: 1, ears: 1, handL: 'fist', handR: 'fist', abs: 0 }, o);
    const S = new Sculpt(), g = S.g, tl = o.tl, F = o.fem, f = o.fat, m = o.mus;
    const hy = .5 + (.94 - .5) * o.ll - .5 * (1 - o.ll), ky = .5 * o.ll, ay = .085, Y = t => hy + t * tl;
    const J = S.J = { hipY: hy, rootY: hy + .04, spine: Y(.15), chest: Y(.3), sh: Y(.485), neck: Y(.55), head: Y(.625) };
    const a40 = 42 * D2R, dx = sin(a40), dy = -cos(a40), UA = .285 * o.al, FA = .255 * o.al, sx = o.sw, sh = [sx, J.sh, -.005], el = [sx + dx * UA, J.sh + dy * UA, -.012], wr = [el[0] + dx * FA * .985, el[1] + dy * FA * .985, .012];
    const hip = [o.hw, hy, 0], kn = [o.hw + .018, ky, .012], an = [o.hw + .024, ay, -.012];
    Object.assign(J, { shL: sh, elL: el, wrL: wr, hipL: hip, knL: kn, anL: an });
    S.bone('root', null, [0, J.rootY, 0]); S.bone('spine', 'root', [0, J.spine, 0]); S.bone('chest', 'spine', [0, J.chest, 0]); S.bone('neck', 'chest', [0, J.neck, -.012]); S.bone('head', 'neck', [0, J.head, 0]);
    for (const s of ['L', 'R']) { const q = v => s === 'L' ? v : [-v[0], v[1], v[2]]; S.bone('uarm' + s, 'chest', q(sh)); S.bone('farm' + s, 'uarm' + s, q(el)); S.bone('hand' + s, 'farm' + s, q(wr)); }
    for (const s of ['L', 'R']) { const q = v => s === 'L' ? v : [-v[0], v[1], v[2]]; S.bone('thigh' + s, 'root', q(hip)); S.bone('shin' + s, 'thigh' + s, q(kn)); S.bone('foot' + s, 'shin' + s, q(an)); }
    const c = o.chest, w = o.waist, sq = sx / .2;
    g.torso = [
      ell('chest', [0, Y(.36), -.004], [.158 * sq * c, .185 * tl, .112 * c + f * .02]),
      ell('spine', [0, Y(.17), .004 + f * .045], [(.128 - F * .018) * w + f * .06, .15 * tl, .088 * w + f * .1]),
      ...mir(ell('chest', [.115 * sq, Y(.31), -.026], [.055 * m, .13 * tl, .066 * m]),
        cap('chest', [.03, Y(.545), -.024], [sx * .82, Y(.5), -.016], .043 * m, .034 * m),
        ell('chest', [sx * .62, Y(.44), -.05], [.075, .07, .05]))];
    if (F) g.torso.push(...mir(ell('chest', [.068, Y(.375), .078], [.062, .06, .058], [-10, 12, 0])));
    else g.torso.push(...mir(ell('chest', [.076 * sq, Y(.4), .066 * c + f * .02], [.082 * sq, .058, .046 * m + f * .02], [0, 14, -8])));
    if (o.abs) g.torso.push(...mir([.235, .165, .095].map((t, i) => K(ell('spine', [.033, Y(t), .087 - i * .004], [.031, .029, .017]), .012)), K(ell('spine', [.098, Y(.15), .045], [.028, .09, .04], [0, 0, 12]), .02)));
    g.pelvis = [ell('root', [0, Y(.035), f * .02], [(.142 + F * .012) * o.hw / .095 + f * .05, .105, .1 + f * .05]), ...mir(ell('root', [o.hw * .8, Y(-.01), -.05], [.08 + F * .008 + f * .015, .085, .074 + f * .01]))];
    const A = o.arm, L = o.leg, mid = (a, b, t, off = [0, 0, 0]) => [a[0] + (b[0] - a[0]) * t + off[0], a[1] + (b[1] - a[1]) * t + off[1], a[2] + (b[2] - a[2]) * t + off[2]];
    const armRot = [0, 0, 42];
    g.uarm = mir(ell('uarmL', [sx + .012, J.sh - .006, -.004], [.062 * A, .07 * A, .066 * A], armRot), cap('uarmL', mid(sh, el, .1), el, .049 * A, .039 * A), ell('uarmL', mid(sh, el, .56, [0, 0, .022 * m]), [.036 * A * m, .085 * o.al, .034 * A * m], armRot), ell('uarmL', mid(sh, el, .5, [0, 0, -.022 * m]), [.034 * A * m, .09 * o.al, .032 * A * m], armRot));
    g.farm = mir(cap('farmL', el, wr, .04 * A, .028 * A), ell('farmL', mid(el, wr, .3, [.004, .004, .004]), [.044 * A * (.6 + .4 * m), .085 * o.al, .043 * A * (.6 + .4 * m)], armRot));
    g.neck = [cap('neck', [0, Y(.5), -.02], [0, Y(.66), .002], .054 * o.neck, .05 * o.neck), ...mir(K(cap('neck', [.03, Y(.52), .01], [.05, Y(.65), -.012], .016, .014), .02))];
    g.thigh = mir(cap('thighL', [hip[0], hip[1] - .03, 0], kn, .083 * L + F * .006, .052 * L), ell('thighL', mid(hip, kn, .42, [.008, 0, .028]), [.06 * L * (.7 + .3 * m), .15, .05 * L * m]), ell('thighL', mid(hip, kn, .45, [0, 0, -.03]), [.055 * L, .15, .045 * L * m]));
    g.shin = mir(ell('shinL', [kn[0], kn[1] + .005, kn[2] + .016], [.043 * L, .048, .04 * L]), cap('shinL', kn, an, .046 * L, .032 * L), ell('shinL', mid(kn, an, .3, [.002, 0, -.026]), [.046 * L * (.7 + .3 * m), .1, .043 * L * (.6 + .4 * m)]));
    const fs = o.foot, fx = an[0];
    g.foot = mir(cap('footL', [fx, ay + .01, -.012], [fx, .05, -.018], .036 * fs, .04 * fs), ell('footL', [fx, .038, -.035 * fs], [.036 * fs, .038, .042 * fs]), cap('footL', [fx + .001, .05, .01], [fx + .008, .03, .1 * fs], .04 * fs, .036 * fs), ell('footL', [fx + .008, .026, .118 * fs], [.045 * fs, .026, .05 * fs])); g.foot.push(above(.002));
    // eller
    const d = [dx, dy, .06], dl = hypot(...d), D = d.map(v => v / dl), Wd = [0, .06, 1], wl = hypot(...Wd), WW = Wd.map(v => v / wl), Nn = [D[1] * WW[2] - D[2] * WW[1], D[2] * WW[0] - D[0] * WW[2], D[0] * WW[1] - D[1] * WW[0]], hs = o.hand;
    const HP = (a, b, n2) => [wr[0] + (D[0] * a + WW[0] * b + Nn[0] * n2) * hs, wr[1] + (D[1] * a + WW[1] * b + Nn[1] * n2) * hs, wr[2] + (D[2] * a + WW[2] * b + Nn[2] * n2) * hs]; S.HP = HP; S.HB = [...D, ...WW, ...Nn];
    const mk = (type) => {
      const bn = 'handL', r = [], p = (a, b, r1, r2, k = .006) => r.push(cap(bn, HP(...a), HP(...b), r1 * hs, r2 * hs, k));
      p([-.02, 0, 0], [.03, 0, 0], .027, .028, .02); for (let i = 0; i < 4; i++) p([.02, .02 - i * .014, 0], [.075, .028 - i * .019, .002], .017, .0165, .014);
      if (type === 'fist') { for (let i = 0; i < 4; i++) { const b = .029 - i * .0195, l = i === 3 ? .88 : 1; p([.082 * l, b, 0], [.092 * l, b, .03], .0125, .012, .004); p([.092 * l, b, .03], [.058, b * .92, .038], .0122, .0115, .004); } p([.03, .034, .01], [.052, .044, .032], .0145, .013, .01); p([.052, .044, .032], [.078, .012, .05], .0128, .011, .006); }
      else if (type === 'grip') { for (let i = 0; i < 4; i++) { const b = .029 - i * .0195; p([.08, b, 0], [.092, b, .028], .0125, .012, .004); p([.092, b, .028], [.066, b, .05], .012, .0112, .004); } p([.03, .034, .01], [.056, .046, .03], .0145, .013, .01); p([.056, .046, .03], [.08, .03, .05], .0125, .0112, .006); }
      else { const cl = type === 'claw' ? .03 : .006, sp = type === 'claw' ? 1.35 : 1.12; for (let i = 0; i < 4; i++) { const b = (.029 - i * .0195), l = [.95, 1.06, 1, .8][i]; p([.078, b, 0], [.078 + .036 * l, b * sp, cl * .35], .0122, .0112, .004); p([.078 + .036 * l, b * sp, cl * .35], [.078 + .068 * l - cl * .3, b * sp * 1.05, cl * 1.2], .011, type === 'claw' ? .007 : .0095, .004); } p([.02, .03, .008], [.05, .058, .018], .0155, .013, .012); p([.05, .058, .018], [.078, .068, .026 + cl * .3], .0125, .0105, .005); }
      return r;
    };
    g.handL = mk(o.handL); g.handR = mk(o.handR).map(mir1); g.hand = g.handL.concat(g.handR);
    // baş
    const H = o.hs, hd = S.hd = (x, y, z) => [x * H, J.head + y * H, z * H + .008]; S.H = H; const he = (p, r, rot, k) => ell('head', hd(...p), r.map(v => v * H), rot, k);
    const jw = o.jaw, fe = F ? 1 : 0;
    g.skull = [he([0, .152, -.014], [.079, .088, .096]), he([0, .1, .024], [.063, .074, .066]), he([0, .056, .026], [(.05 - fe * .006) * jw, .036, .05]), he([0, .032 - (o.chin - 1) * .012, .06], [.021 * (fe ? .8 : 1) * jw, .017 * o.chin, .018 * o.chin], null, .02 * H)];
    g.headF = [...mir(he([.043, .096, .052], [.02 * o.cheek, .016, .021], null, .02 * H), K(sub(he([.031, .118, .1], [.02, .0125, .014]), .016 * H), .016 * H)), he([0, .139, .069], [.05, .0095 * o.brow, .013 * o.brow], null, .016 * H),
    cap('head', hd(0, .127, .08), hd(0, .092, .1 + (o.nose - 1) * .025), .0068 * H, .0105 * H * o.noseW, .01 * H), he([0, .087, .098 + (o.nose - 1) * .026], [.011 * o.noseW, .009, .012 * o.nose], null, .006 * H), ...mir(he([.0105 * o.noseW, .084, .089], [.0078 * o.noseW, .007, .01], null, .005 * H)),
    he([0, .064, .078], [.021, .0055, .01], null, .008 * H), he([0, .0555, .077], [.017, .0055, .0095], null, .006 * H)];
    if (o.ears) g.headF.push(...mir(K(he([.081, .11, -.008], [.009, .029 * o.ears, .018 * o.ears], [0, 24, -6]), .008), sub(he([.088, .113, -.002], [.006, .017 * o.ears, .009]), .005)));
    g.head = g.skull.concat(g.headF);
    S.meta = { hipY: hy, legL: hypot(kn[0] - hip[0], kn[1] - hip[1], kn[2] - hip[2]) + hypot(an[0] - kn[0], an[1] - kn[1], an[2] - kn[2]), armL: UA + FA, ankle: ay, face: [0, hd(0, .098, 0)[1], .1 * H], headTop: hd(0, .245, 0)[1], scale: o.h || 1 };
    S.o = o; S.J = J;
    // etek/pelerin gibi dairesel kumaş: n zincir, ağırlık fonksiyonu
    S.skirt = function (name, y0, y1, r0, r1, n, seg, opt = {}) {
      const cz = opt.cz || 0, a0 = opt.a0 || 0, arc = opt.arc || PI * 2, full = !opt.arc, el2 = opt.el || .82, nm = []; for (let i = 0; i < n; i++) { const a = a0 + arc * (full ? i / n : i / (n - 1)), pts = []; for (let j = 0; j <= seg; j++) { const t = j / seg, r = r0 + (r1 - r0) * t; pts.push([sin(a) * r, y0 + (y1 - y0) * t, cz + cos(a) * r * el2]); } S.chain(name + '_' + i + '_', opt.par || 'root', pts, Object.assign({ stiff: .09, damp: .86, grav: .5, col: 1, sk: 1 }, opt.ph)); nm.push(i); }
      return (x, y, z) => { let a = atan2(x, (z - cz) / el2) - a0; if (full) { while (a < 0) a += PI * 2; a %= PI * 2; } else { while (a < -PI) a += PI * 2; while (a > PI * 1.999) a -= PI * 2; } let u = a / arc * (full ? n : n - 1); if (!full) u = max(0, min(n - 1.0001, u)); const i0 = floor(u) % n, i1 = full ? (i0 + 1) % n : min(n - 1, i0 + 1), fu = u - floor(u); let v = (y - y0) / (y1 - y0) * seg; const vv = max(0, min(seg - .001, v)), j0 = floor(vv), fv = vv - j0, W = [], topw = v < .3 ? (.3 - v) / .6 : 0; const jb = max(0, j0 - 1), wj = j0 === 0 ? 0 : max(0, .5 - fv), add = (i, w) => { if (w < .01) return; if (wj) { W.push([name + '_' + i + '_' + jb, w * wj]); } W.push([name + '_' + i + '_' + j0, w * (1 - wj)]); }; const tp = min(1, max(0, topw)); add(i0, (1 - fu) * (1 - tp)); add(i1, fu * (1 - tp)); if (tp > 0) W.push([opt.par || 'root', tp]); return W; };
    };
    return S;
  }
  Object.assign(G, { Sculpt, human, cap, ell, box, tor, cyl, pln, sub, inter, K, above, below, clone, mir, tube, crom, PAT, sdPrim: sd });
}
