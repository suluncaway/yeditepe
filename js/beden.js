// YEDİTEPE — beden dinamiği: pozların üstüne ağırlık, momentum ve denge ekler
// Oyun mantığı pozu (f.P) söyler; bu katman o pozu kütlesi olan bir bedene uydurur:
//  1. süzgeç: her eklem kendi ataletiyle izler; kalça önce, omuz sonra, yumruk en son varır
//  2. darbe yayları: vuruş değdiği yerden başlar, omurga boyunca gecikerek yayılır
//  3. ayaklar: yere basan ayak kaymaz; denge bozulunca gerçekten adım atılır, topuk kalkar, kalça alçalır
//  4. bakış, nefes, yorgunluk, ağırlık değiştirme
//  5. düşüş: kasları gevşemiş 17 noktalı beden, yere kendi ağırlığıyla serilir
'use strict';
// [ilk kanal, son, atalet hızı, sönüm]
const SUZ = [[0, 3, .92, .95], [3, 6, .86, .92], [6, 9, .78, .82], [9, 12, .74, .76], [12, 15, .5, .8], [15, 21, .95, .74], [21, 27, 1.1, 1], [27, 31, .8, 1], [31, 35, .8, 1], [35, 41, .8, .85], [41, 44, 1.5, 1], [44, 47, 1.4, 1]];
// darbe yayları: kanal başına [hız, sönüm, sınır]
const YAY = (() => { const a = [], s = (i, n, w, z, m) => { for (let k = 0; k < n; k++) a[i + k] = [w, z, m]; }; s(0, 3, .27, .6, .3); s(3, 3, .27, .55, 34); s(6, 3, .27, .48, 40); s(9, 3, .29, .44, 40); s(12, 3, .33, .36, 58); s(15, 6, .27, .42, .7); return a; })();
const YERDE = { idle: 1, walk: 1, crouch: 1, block: 1, hit: 1, atk: 1, jsq: 1, stun: 1, win: 1, intro: 1, cine: 1 }, SAKIN = { idle: 1, walk: 1, crouch: .8, block: .7, jsq: .4, win: .35, intro: .35, atk: .12, stun: .3, hit: .2 }, BAK = { idle: 1, walk: 1, crouch: 1, block: .8, air: 1, dash: .8, bdash: 1, atk: .45 };
const gurultu = (t, s) => (Math.sin(t * .0131 + s) + .6 * Math.sin(t * .0317 + s * 2.3) + .35 * Math.sin(t * .0713 + s * 4.1)) / 1.95;

class Beden {
  constructor(f) { this.f = f; this.D = new Float32Array(PN); this.V = new Float32Array(PN); this.O = new Float32Array(PN); this.J = new Float32Array(21); this.JV = new Float32Array(21); this.kuy = []; this.ft = [{}, {}]; this.first = true; this.yaw = 0; this.dus = null; const H = this.H = (typeof HUY !== 'undefined' && HUY[f.id]) || {}; this.kilo = H.kilo || 1; this.gev = H.gev ?? 1; this.adim = H.adim ?? 1; this.acik = H.acik ?? 1; this.kolS = H.kol ?? 1; this.egil = H.egil ?? 1; this.nefK = H.nef ?? 1; this.tohum = (f.id.charCodeAt(0) * 7 + f.id.length * 13 + f.side * 5) % 50; }
  sifir() { const f = this.f; this.D.set(f.P); this.V.fill(0); this.J.fill(0); this.JV.fill(0); this.kuy.length = 0; this.ft = [{}, {}]; this.px = f.x; this.py = f.y; this.vx = 0; this.vy = 0; this.face = f.face; this.yaw = 0; this.al = 0; this.sak = 1; this.bn = 0; this.by = 0; this.nef = Math.random() * 6; this.eg = 0; this.dus = null; this.first = false; this.st = f.st; this.gz = [0, 0]; this.gt = 60; }
  it(i, v, t = 0) { v *= this.gev; if (t > 0) this.kuy.push([t, i, v]); else this.JV[i] += v; }

  // ---------- darbe: yon = dünya yönü, y = yükseklik (m), lv = 0–3 ----------
  // v: darbenin yönü [ileri, yukarı, yan(+ = kameraya)], vuran uzvun gerçek hızından gelir
  darbe(yon, y, lv, blok, v) {
    const f = this.f, a = -yon * f.face, k = [.7, 1, 1.4, 1.95][lv] / Math.pow(this.kilo, .6), h = y / f.sc, r0 = Math.random() < .5 ? -1 : 1, yn = v ? v[2] : 0, yu = v ? v[1] : 0, r = Math.abs(yn) > .2 ? clamp(yn * 1.7, -1.5, 1.5) : r0 * .35; // a>0: önden geldi, geriye iter
    if (this.dus) { this.dus.it(yon * f.face, h, k, v); return; } if (f.st === 'launch') this.bek = [yon * f.face, h, k * 1.15, v];
    if (blok) { this.it(0, -a * .022 * k); this.it(6, -a * 2.4 * k); this.it(9, -a * 4.2 * k); this.it(12, -a * 3.2 * k, 1); this.it(15, -a * .055 * k); this.it(18, -a * .05 * k); this.it(1, -.012 * k, 1); this.it(10, r * 2 * k); return; }
    if (h > 1.22) { // baş: kafa savrulur, omurga arkasından gelir, eller öne kalır
      const ge = yu < -.45 ? -.8 : 1 + Math.max(0, yu) * .7, dz = 1 - Math.min(.5, Math.abs(yn) * .55); this.it(12, -a * 15 * k * ge * dz); this.it(13, r * 17 * k); this.it(14, r * 9 * k); this.it(9, -a * 6.5 * k * ge * dz, 1); this.it(10, r * 7.5 * k, 1); this.it(11, r * 3 * k, 1); this.it(2, r * .012 * k, 2); this.it(1, yu * .02 * k, 1); this.it(6, -a * 4.2 * k * ge, 2); this.it(0, -a * .02 * k, 3); this.it(4, -a * 2 * k, 3); this.it(15, a * .05 * k, 1); this.it(18, a * .055 * k, 2); this.it(16, .03 * k, 2); this.it(19, .035 * k, 3); this.it(1, -.012 * k, 3);
    } else if (h > .68) { // gövde: içe katlanır, kafa kamçı gibi öne gelir
      this.it(6, a * 7 * k); this.it(9, a * 6 * k, 1); this.it(0, -a * .038 * k); this.it(12, a * 9 * k, 2); this.it(1, -.022 * k, 1); this.it(15, a * .07 * k, 1); this.it(18, a * .07 * k, 1); this.it(16, -.03 * k, 2); this.it(19, -.03 * k, 2); this.it(7, r * 5 * k); this.it(8, r * 5.5 * k); this.it(11, r * 4 * k, 1); this.it(2, r * .014 * k, 1); if (yu > .4) this.it(1, .035 * k, 1);
    } else { // bacak: kalça çöker, gövde dengelemek için öbür yana gider
      this.it(1, -.04 * k); this.it(5, r * 5 * k); this.it(8, -r * 6 * k, 2); this.it(11, -r * 4 * k, 3); this.it(6, a * 4 * k, 1); this.it(12, a * 5 * k, 3); this.it(16, .05 * k, 2); this.it(19, .05 * k, 2); this.it(17, -.05 * k, 2); this.it(20, .05 * k, 2);
    }
  }
  // vuran taraf: direnç kola, omza, sonra kalçaya geri döner
  tepki(limb, lv, blok) { const k = [.4, .65, 1, 1.4][lv] * (blok ? 1.5 : 1) / Math.pow(this.kilo, .5); const o = limb === 'handL' || limb === 'farmL' || limb === 'tipL' ? 15 : limb === 'handR' || limb === 'tipR' || limb === 'farmR' ? 18 : 0; if (o) { this.it(o, -.045 * k); this.it(o + 1, (Math.random() - .3) * .03 * k); this.it(9, -2.2 * k, 1); this.it(10, (o === 15 ? -1 : 1) * 2.6 * k, 1); } else { this.it(6, -2.2 * k); this.it(9, -2.6 * k, 1); } this.it(0, -.008 * k, 2); this.it(12, 2.4 * k, 1); }

  // ---------- bir kare ----------
  step(dt) {
    const f = this.f, g = f.g, P = f.P, D = this.D, V = this.V, O = this.O, st = f.st; if (f.rig.first || this.first) { this.sifir(); O.set(D); f.rig.first = true; } if (dt <= 0) return O; const gec = g.stop0 ? g.stop0 - g.stop : 9, h = g.stop > 0 ? gec < 4 ? 1.12 : .1 : 1, M = f.m.meta;
    // yüz değişimi: beden kameranın önünden döner
    if (f.face !== this.face) { this.face = f.face; this.yaw = Math.max(this.yaw, 96); for (const s of this.ft) s.don = 1; } this.yaw *= Math.pow(.76, h); if (this.yaw < .3) this.yaw = 0;
    // hız ve ivme
    let dx = f.x - this.px, dy = f.y - this.py; if (Math.abs(dx) > .6 || f.hide) { this.ft = [{}, {}]; dx = 0; } if (h === 1) { const F = f.face, ax = (dx - this.vx) * F, ay = dy - this.vy; this.px = f.x; this.py = f.y; this.vx = dx; this.vy = dy; if (Math.abs(ax) < .2) { const gv = this.gev; this.JV[15] -= ax * .55 * gv; this.JV[18] -= ax * .55 * gv; this.JV[9] -= ax * 16 * gv; this.JV[12] -= ax * 26 * gv; this.eg += (clamp(dx * F * 130 * this.egil + ax * 90, -11, 16) - this.eg) * .16; } if (Math.abs(ay) < .3) { this.JV[16] -= ay * .32; this.JV[19] -= ay * .32; } if (st !== 'launch' && f.y <= 0 && ay > .05 && this.vyOnce < -.05) { const v = Math.min(.24, -this.vyOnce); this.JV[1] -= v * .5; this.JV[6] += v * 42; this.JV[9] += v * 26; this.JV[12] += v * 40; } this.vyOnce = dy; }
    // 1) süzgeç
    // isabet anında kaslar sertleşir: hızlı vuruş da sonuna kadar uzanır
    const m = f.mv, vur = st === 'atk' && m && m.slot && f.t >= m.su - 4 && f.t <= m.su + m.ac ? 1 : 0; this.srt = (this.srt || 0) + (vur - (this.srt || 0)) * (vur ? .6 : .2) * h; const hz = (1 + this.srt * .95) * (st === 'atk' && f.mv && f.mv.slot ? [.8, 1, 1.25, 1.5][f.t] || 1.62 : st === 'atk' || st === 'cine' ? 1.62 : st === 'hit' ? f.t < 7 ? 1.7 : 1.1 : 1) / Math.pow(this.kilo, .12) * (this.H.sert ? 1.25 : 1); for (const [a, b, w0, z0] of SUZ) { const z = this.H.sert ? 1 : z0, w = w0 * hz, c = 1 + 2 * z * w * h + w * w * h * h; for (let i = a; i < b; i++) { let d = P[i] - D[i]; if (i === 41 || i === 42) { const n = Math.round(d / 360); if (n) { D[i] += n * 360; d -= n * 360; } } V[i] = (V[i] + w * w * h * d) / c; D[i] += V[i] * h; } }
    O.set(D);
    // 2) darbe yayları
    if (this.kuy.length) this.kuy = this.kuy.filter(q => { if ((q[0] -= h) > 0) return true; this.JV[q[1]] += q[2]; return false; }); const J = this.J, W = this.JV; for (let i = 0; i < 21; i++) { const [w, z, m] = YAY[i]; W[i] = (W[i] - w * w * h * J[i]) / (1 + 2 * z * w * h + w * w * h * h); J[i] += W[i] * h; if (J[i] > m) { J[i] = m; W[i] *= -.2; } else if (J[i] < -m) { J[i] = -m; W[i] *= -.2; } O[i] += J[i]; }
    // 3) nefes, yorgunluk, ağırlık değiştirme
    let hiz = 0; if (this.PP) for (let i = 0; i < 27; i++) hiz = Math.max(hiz, Math.abs(P[i] - this.PP[i]) * (i < 3 || i > 14 ? 60 : 1)); (this.PP ||= new Float32Array(PN)).set(P); this.dur = (this.dur || 0) + ((hiz < .12 ? 1 : 0) - (this.dur || 0)) * .14 * h; const sk = SAKIN[st] || 0; this.sak += (Math.max(sk, sk && this.dur * .8) - this.sak) * .12 * h; const s = this.sak, yor = clamp(1 - f.hp / f.max), t = g.t + this.tohum * 40; this.nef += (.045 + yor * .05) * h; const u = this.nef % TAU / TAU, n = u < .38 ? sstep(0, .38, u) : 1 - sstep(.38, .92, u), nk = s * (1 + yor * 1.9) * this.nefK;
    O[9] -= n * 2.6 * nk; O[6] += n * .9 * nk; O[12] += n * 1.5 * nk; O[16] += n * .016 * nk; O[19] += n * .016 * nk; O[1] += n * .005 * nk; O[6] += yor * 7 * s; O[9] += yor * 5 * s; O[12] += yor * 4 * s; O[16] -= yor * .06 * s; O[19] -= yor * .09 * s;
    if (st !== 'walk') { const a = gurultu(t, this.tohum), b = gurultu(t * 1.21 + 90, this.tohum * 1.7); O[0] += a * .04 * s; O[2] += b * .022 * s; O[5] += b * 2.6 * s; O[8] -= b * 2 * s; O[11] -= b * 1.5 * s; O[3] += a * 3 * s; O[10] -= a * 2.4 * s; O[15] += b * .02 * s; O[19] += a * .018 * s; }
    O[6] += this.eg * .62; O[4] += this.eg * .38;
    // bakış: rakibin başını gecikmeli izler, arada gözünü kırpar gibi küçük kaçamaklar
    const o = f.opp; if (o && o !== f && o.rig && !o.hide) { const w = BAK[st] || 0; if ((this.gt -= h) <= 0) { this.gt = 40 + Math.random() * 110; this.gz = [(Math.random() - .5) * 7, (Math.random() - .5) * 5]; } let ty = 0, tn = 0; if (w && !this.dus) { const me = f.y + 1.6 * f.sc, he = (o.dusH ?? o.y + 1.5 * o.sc * (o.st === 'crouch' ? .7 : 1)), ux = Math.max(.7, Math.abs(o.x - f.x)); ty = clamp(-Math.atan2(he - me, ux) / D2R, -34, 30) * w + this.gz[1] * s; tn = this.gz[0] * s - 5 * w; } this.by += (ty - this.by) * .13 * h; this.bn += (tn - this.bn) * .13 * h; O[12] += this.by * .72; O[9] += this.by * .18; O[13] += this.bn; }
    // 4) ayaklar ya da düşüş
    const yat = Math.abs(O[42]) > 9 || Math.abs(O[43]) > 14; this.ayak(h, !!YERDE[st] && f.y <= .02 && !yat && !f.noFoot);
    const dz = st === 'launch' || st === 'down' || st === 'ko' && !f.noFall; if (dz && !this.dus && !f.sta.frz && !f.sta.stone) { this.dus = new Dusus(this); if (this.bek && st === 'launch') this.dus.it(...this.bek); } else if (!dz && this.dus) { this.dus = null; f.dusH = undefined; if (st !== 'held') f.rig.karis(18); else f.rig.karis(6); this.D.set(P); this.V.fill(0); this.J.fill(0); this.JV.fill(0); this.ft = [{}, {}]; }
    this.bek = null; if (this.dus) this.dus.kare(h); else this.temas(h); this.st = st; return O;
  }

  // ---------- temas: vuran yumruk, ayak ya da silah gerçekten rakibin bedenine değer ----------
  temas(h) {
    const f = this.f, m = f.mv, o = f.opp, r = f.rig, O = this.O, L = f.st === 'atk' && m && m.slot && m.T.limb, el = L && (L.startsWith('hand') || L.startsWith('tip')), ay = L && L.startsWith('foot'); let ist = 0;
    if ((el || ay) && o && o !== f && o.rig && !o.hide && !r.first && f.con !== 'ctr') { const uz = (m.N.rx || m.T.rx) * f.sc * (f.d.rch || 1) + .3; ist = f.con ? f.t <= m.su + m.ac + 1 ? 1 : 0 : f.t >= m.su - 4 && f.t <= m.su + m.ac && f.dist < uz && (o.x - f.x) * f.face > 0 ? 1 : 0; }
    const K = this.kal || (this.kal = {}), no = ist ? (el ? 15 : 21) + (L[L.length - 1] === 'L' ? 0 : 3) : -1, son = Math.pow(.74, h); for (const k in K) if (+k !== no) { const d = K[k]; for (let j = 0; j < 3; j++) O[+k + j] += d[j] *= son; if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < .004) delete K[k]; }
    if (!ist) { this.tm = 0; this.tW = null; return; } if (this.tI !== no || !K[no]) { this.tI = no; this.tm = 0; } this.tm += (1 - this.tm) * Math.min(1, .5 * h);
    if (!f.con || !this.tW) { // hedef: vuruşun yüksekliğindeki beden parçası
      const y = (m.T.y[0] + m.T.y[1]) / 2, R_ = o.m.rad || {}, q = o.rig, b = y > 1.2 ? 'head' : y > .72 ? 'chest' : y > .3 ? 'shinL' : 'footL'; let c = b === 'head' ? q.at('head', [0, o.m.meta.face[1], 0]) : b === 'chest' ? v3.lerp(q.at('spine'), q.at('chest'), .55) : q.at(b); if (o.beden.dus) c = q.at(y > .9 ? 'chest' : 'root');
      const u = f.ucV ? v3.norm([f.ucV[0] * .5 + f.face * Math.hypot(f.ucV[1], f.ucV[2]) * .5 + f.face * .02, f.ucV[1], f.ucV[2]]) : [f.face, 0, 0]; this.tW = v3.mad(c, u, -(b === 'head' ? (R_.kafa || .12) * .8 : b === 'chest' ? (R_.govde || .13) * 1.05 : .055) * o.sc);
    }
    if (!this.tW) return; const W = r.world, s2 = W[4] * W[4] + W[5] * W[5] + W[6] * W[6], M = f.m.meta, yer = w => { const x = w[0] - f.x, y = w[1] - f.y, z = w[2] - f.z; return [(W[0] * x + W[1] * y + W[2] * z) / s2, (W[4] * x + W[5] * y + W[6] * z) / s2, (W[8] * x + W[9] * y + W[10] * z) / s2]; };
    const hd = yer(this.tW), tt = L[L.length - 1], I = r.idx, B = Q.conj(Q.mul(Q.axis(0, 1, 0, -O[41]), Q.mul(Q.axis(1, 0, 0, O[42]), Q.axis(0, 0, 1, O[43])))); let v, i, en;
    if (el) { const a = r.p[I['farm' + tt]], b = r.p[I['hand' + tt]]; let uc = v3.mul(v3.norm(v3.sub(b, a)), .085); if (L.startsWith('tip')) { const w = yer(f.lp(L)), k = yer(r.at('hand' + tt)); uc = v3.sub(w, k); } const c = I.chest, rf = v3.add(r.p[c], Q.rot(r.q[c], [0, r.B('uarmL')[1] - r.B('chest')[1], 0])); v = Q.rot(B, v3.sub(v3.sub(hd, uc), rf)); i = tt === 'L' ? 15 : 18; v = [v[2] / M.armL, v[1] / M.armL, -v[0] / M.armL]; en = L.startsWith('tip') ? .34 : .5; }
    else { const a = r.p[I['shin' + tt]], b = r.p[I['foot' + tt]], uc = v3.mul(v3.norm(v3.sub(b, a)), .04), hip = r.p[I.root]; v = v3.add(hip, Q.rot(B, v3.sub(v3.sub(hd, uc), hip))); i = tt === 'L' ? 21 : 24; v = [v[2] / M.legL - O[44], (v[1] - r.lim[tt].an[1]) / M.legL - O[45], -v[0] / M.legL]; en = .34; }
    const d = [v[0] - O[i], v[1] - O[i + 1], v[2] - O[i + 2]], l = Math.hypot(...d) || 1, k = this.tm * Math.min(1, en / l), e = K[no] || [0, 0, 0], g = Math.min(1, .6 * h); K[no] = d.map((x, j) => e[j] + (x * k - e[j]) * g); for (let j = 0; j < 3; j++) O[i + j] += K[no][j];
  }

  // ---------- ayak kilidi ve adım planlayıcı ----------
  ayak(h, yer) {
    const f = this.f, O = this.O, M = f.m.meta, LL = M.legL, sc = f.rig.scale, F = f.face, yw = (f.yaw - F * this.yaw) * D2R, cy = Math.cos(yw), sy = Math.sin(yw), B = O[41] * D2R, cb = Math.cos(B), sb = Math.sin(B), hx = -O[2] * LL, hz = (O[0] + O[44]) * LL;
    const W = (yan, il) => { let x = -yan * LL - hx, z = (il + O[44]) * LL - hz; const X = x * cb - z * sb + hx, Z = x * sb + z * cb + hz; return [f.x + sc * (-sy * X + F * cy * Z), f.z + sc * (-cy * X - F * sy * Z)]; }, I = (wx, wz) => { const a = (wx - f.x) / sc, b = (wz - f.z) / sc, X = -sy * a - cy * b - hx, Z = F * (cy * a - sy * b) - hz; return [-(X * cb + Z * sb + hx) / LL, (-X * sb + Z * cb + hz) / LL - O[44]]; };
    const v = this.vx, av = Math.abs(v), st = f.st, yur = av > .011 && st !== 'atk' && st !== 'cine', dir = Math.sign(v) || 1, A = this.ft; let ust = 9;
    for (let i = 0; i < 2; i++) {
      const s = A[i], q = A[1 - i], o = 21 + i * 3, want = W(O[o + 2], O[o]), dh = O[o + 1]; let lift = 0, pit = 0;
      if (s.x === undefined) { s.x = want[0]; s.z = want[1]; s.on = 0; s.ox = s.oz = 0; s.sw = 0; s.hi = dh; }
      if (!yer || dh > .058) { if (s.on) { s.on = 0; s.ox = s.x - want[0]; s.oz = s.z - want[1]; s.sw = 0; } const k = Math.pow(.66, h); s.ox *= k; s.oz *= k; s.x = want[0] + s.ox; s.z = want[1] + s.oz; s.hi = Math.max(s.hi * .9, dh); }
      else {
        if (!s.on) { s.on = 1; s.lx = s.x; s.lz = s.z; if (s.hi > .1 && f.g.stop <= 0) this.bas(s, 1); s.hi = 0; s.y0 = 0; }
        const ex = s.lx - want[0], ez = s.lz - want[1], e = Math.hypot(ex, ez) / sc;
        if (!s.sw) { const geri = -ex * dir / sc, tr = yur ? geri > .17 * this.acik || Math.abs(ez) > .12 : e > (st === 'atk' ? .1 : .06), mus = !(q.on && q.sw && q.t < .72) || e > .4; if (tr && mus) { s.sw = 1; s.t = 0; s.fx = s.lx; s.fz = s.lz; s.T = st === 'atk' || st === 'cine' ? clamp(3.5 + e * 6, 4, 8) : yur ? clamp(.33 * this.acik / av, 5.5, 13) : clamp(6 + e * 12, 6, 12); s.kal = clamp(.02 + e * .13, .025, .1) * (yur ? this.adim : Math.min(1.1, this.adim + .2)); s.ile = Math.sign(-ex * F) || 1; } }
        if (s.sw) { s.t += h / s.T; const k = clamp(s.t), z = k * k * (3 - 2 * k), on = yur ? dir * Math.min(.2, .05 + av * 3.4) * sc * this.acik : 0, tx = want[0] + on, tz = want[1]; s.x = lerp(s.fx, tx, z); s.z = lerp(s.fz, tz, z); lift = Math.sin(Math.PI * Math.pow(k, .85)) * s.kal / (LL * sc); pit = s.ile > 0 ? 34 * Math.sin(Math.PI * Math.min(1, k * 1.7)) - 15 * Math.sin(Math.PI * clamp(k * 1.8 - .8)) : -12 * Math.sin(Math.PI * k); if (k >= 1) { s.sw = 0; s.lx = s.x; s.lz = s.z; this.bas(s, yur ? .8 : .45); } }
        else { s.x = s.lx; s.z = s.lz; }
      }
      const l = I(s.x, s.z); O[o] = l[1]; O[o + 2] = l[0]; O[o + 1] = dh + lift; O[31 + i] += pit; s.lift = lift;
    }
    if (yer) { // kalça iki ayağa da yetişmeli; arkada kalan ayağın topuğu kalkar
      const kh = (M.hipY - M.ankle) / LL, yanH = .1; for (let i = 0; i < 2; i++) { const o = 21 + i * 3, dx = O[o] - O[0], dz = O[o + 2] - (O[2] + (i ? yanH : -yanH)), d = Math.hypot(dx, dz), dik = kh + O[1] - O[o + 1], uz = Math.hypot(d, dik); if (dx < 0 && !A[i].sw) { const k = sstep(.9, 1.04, uz) * sstep(.12, .4, -dx); O[o + 1] += k * .085; O[o] += k * .03; O[31 + i] += k * 36; } ust = Math.min(ust, Math.sqrt(Math.max(.05, .978 - Math.min(.9, d * d))) - kh + O[o + 1]); }
      const ek = Math.min(0, ust - O[1]); this.al += (ek - this.al) * (ek < this.al ? .5 : .2) * h; O[1] += Math.min(0, Math.max(this.al, -.4));
      // havadaki ayağın öbür tarafına yaslan; adımla birlikte kalça ve omuz karşılıklı döner
      const ls = A[0].sw ? 1 : 0, rs = A[1].sw ? 1 : 0; this.ys = (this.ys || 0) + ((ls - rs) * .026 - (this.ys || 0)) * .2 * h; O[2] += this.ys; O[5] += this.ys * 90; O[8] -= this.ys * 70; if (st === 'walk') { const tw = clamp((O[21] - O[24]) - .54, -.7, .5); this.tw = (this.tw || 0) + (tw - (this.tw || 0)) * .3; } else this.tw = (this.tw || 0) * .85; const kw = this.tw * this.kolS; O[3] -= this.tw * 16; O[10] += this.tw * 12 + kw * 14; O[15] -= kw * .16; O[18] += kw * .2;
    } else { this.al *= .8; this.tw = 0; }
  }
  bas(s, k) { const f = this.f; this.JV[1] -= .0075 * k * Math.sqrt(this.kilo); this.JV[12] += 1.1 * k; if (f.g.phase === undefined && !f.g.ents) return; if (this.kilo > 1.7) { if (k > .6) { FX.dust(s.x, 0, .28 * k); f.g.shake && f.g.shake(.018 * k); } } if (f.g.ev) SFX.play('adim', { x: s.x, g: .5 * k * Math.sqrt(this.kilo) }); }
}

// ---------- düşüş: gevşek kaslı nokta beden (verlet) ----------
const NOK = ['root', 'thighL', 'thighR', 'chest', 'uarmL', 'uarmR', 'neck', 'head', 'farmL', 'handL', 'farmR', 'handR', 'shinL', 'footL', 'shinR', 'footR', 'spine'];
const BAG = [[0, 1], [0, 2], [1, 2], [3, 4], [3, 5], [4, 5], [3, 6], [4, 6], [5, 6], [0, 16], [16, 3], [6, 7], [4, 8], [8, 9], [5, 10], [10, 11], [1, 12], [12, 13], [2, 14], [14, 15], [1, 16], [2, 16], [16, 4], [16, 5]];
const ARA = [[0, 3, .86, 1], [1, 4, .74, 1.05], [2, 5, .74, 1.05], [1, 5, .78, 1.06], [2, 4, .78, 1.06], [7, 3, .78, 1.05], [7, 4, .7, 1.2], [7, 5, .7, 1.2], [1, 13, .42, 1], [2, 15, .42, 1], [4, 9, .3, 1], [5, 11, .3, 1]]; // [a,b,en az,en çok] bağ boyuna oranla
const UZAK = [[13, 15, .11], [12, 14, .1], [9, 3, .2], [11, 3, .2], [9, 0, .19], [11, 0, .19], [9, 7, .16], [11, 7, .16], [9, 11, .08], [8, 3, .2], [10, 3, .2]];
class Dusus {
  constructor(b) {
    const f = this.f = b.f, r = f.rig, n = NOK.length, bd = r.bones, ix = this.ix = NOK.map(k => r.idx[k]); this.b = b; this.t = 0; const T = f.m.rad || {}; this.r = NOK.map((k, i) => i === 0 || i === 16 ? T.govde || .12 : i === 3 ? T.govde || .13 : i === 7 ? T.kafa || .12 : i === 1 || i === 2 ? .1 : i === 4 || i === 5 ? .09 : i === 6 ? .09 : i >= 12 ? .055 : .045); const kb = bd[ix[7]].pos, ku = [kb[0], kb[1] + .11, kb[2] + .01]; this.kb = .11;
    const bp = ix.map((j, i) => i === 7 ? ku : bd[j].pos); this.L = BAG.map(([a, c]) => v3.dist(bp[a], bp[c])); this.A = ARA.map(([a, c, m, x]) => { let L = v3.dist(bp[a], bp[c]); if (a === 1 && c === 13 || a === 2 && c === 15 || a === 4 && c === 9 || a === 5 && c === 11) L = f.rig.lim.L[a < 3 ? 'th' : 'ua'] + f.rig.lim.L[a < 3 ? 'sn' : 'fa']; return [a, c, L * m, L * x]; });
    const y0 = f.y / f.rig.scale; this.p = this.oku().map(v => [v[0], v[1] + (r.world[13] / r.scale || 0), v[2]]); if (Math.abs(r.world[13]) < 1e-6 && y0 > .1) for (const q of this.p) q[1] += y0; const vx = f.vx * f.face / r.scale, vy = f.vy / r.scale; this.o = this.p.map((v, i) => { const u = i === 0 || i === 16 || i === 3 ? 0 : i > 11 ? .55 : i === 7 ? .3 : .4; return [v[0], v[1] + vy * u, v[2] + vx * u]; }); this.wx = f.x; this.face = f.face; this.lvy = f.vy; this.lvx = f.vx; this.yk = this.agir()[1] - y0; this.hav = 1;
  }
  oku() { const r = this.f.rig; return this.ix.map((j, i) => i === 7 ? v3.add(r.p[j], Q.rot(r.q[j], [0, .11, .01])) : r.p[j].slice()); }
  agir() { const p = this.p, c = [0, 0, 0]; for (const i of [0, 16, 3]) for (let k = 0; k < 3; k++) c[k] += p[i][k] / 3; return c; }
  it(yon, h, k, v) { const alt = h < .6; if (alt) yon *= -1.5; const yu = alt ? -1.4 : v ? v[1] : 0, yn = v ? v[2] : 0, y0 = this.p[0][1], w = this.p.map(q => Math.exp(-Math.pow((q[1] - (y0 - .1 + (h - .9) * .5)) / .42, 2))); this.p.forEach((q, i) => { const o = this.o[i]; o[2] -= yon * .045 * k * w[i]; o[1] -= (.02 + yu * .035) * k * w[i]; o[0] -= ((Math.random() - .5) * .02 - yn * .035 * w[i]) * k; }); }
  // hedef: oyunun havadaki pozu; kaslar ona doğru çeker ama yetişemez
  kare(h) { this.h = h; }
  coz(r) { // rig.solve içinden, poz çözüldükten sonra çağrılır
    const f = this.f, sc = r.scale, p = this.p, o = this.o, n = p.length, T = this.oku(); if (f.face !== this.face) { this.face = f.face; for (const L of [p, o]) { for (const q of L) q[2] *= -1; for (const [a, b] of [[1, 2], [4, 5], [8, 10], [9, 11], [12, 14], [13, 15]]) { const q = L[a]; L[a] = L[b]; L[b] = q; } } }
    const dz = (f.x - this.wx) * f.face / sc; this.wx = f.x; for (let i = 0; i < n; i++) { p[i][2] -= dz; o[i][2] -= dz; }
    if (this.h >= 1) {
      this.t++; const hav = f.st === 'launch', tum = Math.abs(f.tum || 0) > 1, km = hav ? tum ? .42 : this.t < 5 ? .2 : .055 : f.hp <= 0 ? .0015 : .012, G = hav ? 0 : GR * .9 / sc;
      const vy = f.vy / sc, dv = vy - this.lvy, dvx = (f.vx - this.lvx) * f.face / sc; // hız değişince gövde hemen, uzuvlar gecikerek uyar; yere değince kalan hız bedene geçer
      const govde = i => i === 0 || i === 3 || i === 16; if (hav && this.hav && dv > .03) for (let i = 0; i < n; i++) if (!govde(i)) o[i][1] += Math.min(.16, dv) * .5; if (hav && Math.abs(dvx) > .04) for (let i = 0; i < n; i++) if (!govde(i)) o[i][2] += clamp(dvx, -.12, .12) * .45; if (!hav && this.hav) for (let i = 0; i < n; i++) { o[i][1] -= Math.max(-.16, this.lvy); o[i][2] -= this.lvx * f.face / sc * .25; } this.hav = hav ? 1 : 0; this.lvy = vy; this.lvx = f.vx;
      for (let i = 0; i < n; i++) { const q = p[i], w = o[i], d = hav ? .955 : .972, vx = (q[0] - w[0]) * d, vyy = (q[1] - w[1]) * d, vz = (q[2] - w[2]) * d; w[0] = q[0]; w[1] = q[1]; w[2] = q[2]; q[0] += clamp(vx, -.25, .25); q[1] += clamp(vyy, -.3, .3) - G; q[2] += clamp(vz, -.25, .25); }
      const p0 = p[0], t0 = T[0]; for (let i = 1; i < n; i++) { const q = p[i], m = km * (i >= 8 && i < 16 ? .6 : 1); for (let k = 0; k < 3; k++) q[k] += (T[i][k] - t0[k] + p0[k] - q[k]) * m; }
      if (hav) { const k = 1 - sstep(0, 16, this.t), c = this.agir(), Y = f.y / sc + this.r[0] + (this.yk - this.r[0]) * k, s = [-c[0] * .3, Y - c[1], -c[2] * .3]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i][j] += s[j]; o[i][j] += s[j]; } } else { p0[2] += (0 - p0[2]) * (f.hp <= 0 ? .04 : .12); }
      const lim = (WALL + .3); for (let it = 0; it < 9; it++) {
        for (let c = 0; c < BAG.length; c++) this.cek(BAG[c][0], BAG[c][1], this.L[c], this.L[c]); for (const [a, b, m, x] of this.A) this.cek(a, b, m, x); for (const [a, b, m] of UZAK) this.cek(a, b, m, 9);
        // diz yalnız öne kırılır
        const yn = v3.sub(p[1], p[2]), yk = v3.sub(p[16], p[0]), on = v3.norm(v3.cross(yn, yk)); for (const [a, b, c] of [[1, 12, 13], [2, 14, 15]]) { const e = [p[b][0] - (p[a][0] + p[c][0]) / 2, p[b][1] - (p[a][1] + p[c][1]) / 2, p[b][2] - (p[a][2] + p[c][2]) / 2], d = v3.dot(e, on); if (d < .025) { const k = (.025 - d) * .5; for (let j = 0; j < 3; j++) { p[b][j] += on[j] * k; p[a][j] -= on[j] * k * .3; p[c][j] -= on[j] * k * .5; } } }
        for (let i = 0; i < n; i++) { const q = p[i], w = o[i], rr = this.r[i]; if (q[1] < rr) { q[1] = rr; const s = i < 8 || i === 16 ? .34 : .22; w[0] += (q[0] - w[0]) * s; w[2] += (q[2] - w[2]) * s; } const X = f.x + f.face * q[2] * sc; if (X > lim) q[2] = (lim - f.x) / (f.face * sc); else if (X < -lim) q[2] = (-lim - f.x) / (f.face * sc); }
      }
      f.dusH = p[7][1] * sc;
    }
    this.yaz(r);
  }
  cek(a, b, m, x) { const p = this.p[a], q = this.p[b], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; const t = l < m ? m : l > x ? x : 0; if (!t) return; const wa = a === 0 || a === 3 ? .3 : .5, k = (l - t) / l, ka = k * wa, kb = k * (1 - wa); p[0] += dx * ka; p[1] += dy * ka; p[2] += dz * ka; q[0] -= dx * kb; q[1] -= dy * kb; q[2] -= dz * kb; }
  // noktalardan kemik dönüşlerine
  yaz(r) {
    const p = this.p, q = r.q, I = r.idx, bs = r.bones, dik = (y, x) => { const Y = v3.norm(y), X = v3.norm(v3.mad(x, Y, -v3.dot(x, Y))); return Q.basis(X, Y, v3.cross(X, Y)); }, yer = (c, pr) => { const i = I[c], j = I[pr]; r.p[i] = v3.add(r.p[j], Q.rot(q[j], v3.sub(bs[i].pos, bs[j].pos))); return i; };
    const hs = v3.sub(p[1], p[2]), ss = v3.sub(p[4], p[5]); r.p[I.root] = p[0].slice(); q[I.root] = dik(v3.sub(p[16], p[0]), hs); let i = yer('spine', 'root'); q[i] = dik(v3.sub(p[3], p[16]), v3.add(hs, ss)); i = yer('chest', 'spine'); const cq = q[i] = dik(v3.sub(p[6], p[3]), ss); i = yer('neck', 'chest'); const kd = v3.sub(p[7], p[6]), hq = dik(kd, ss); q[i] = Q.slerp(cq, hq, .5); i = yer('head', 'neck'); q[i] = hq;
    const on = Q.rot(cq, [0, 0, 1]), po = Q.rot(q[I.root], [0, 0, 1]);
    for (const [s, a, b, c, P] of [['L', 4, 8, 9, 'uarm'], ['R', 5, 10, 11, 'uarm'], ['L', 1, 12, 13, 'thigh'], ['R', 2, 14, 15, 'thigh']]) {
      const kol = P === 'uarm', K = r.lim[s], d1 = v3.norm(v3.sub(p[b], p[a])), d2 = v3.norm(v3.sub(p[c], p[b])), e = v3.norm(v3.sub(p[c], p[a])), m = v3.sub(p[b], p[a]); let pl = v3.mad(m, e, -v3.dot(m, e)); const l = v3.len(pl), w = kol ? v3.mul(on, -.03) : v3.mul(po, .03); pl = v3.norm(l < .002 ? w : v3.add(pl, w));
      const u = yer(P + s, kol ? 'chest' : 'root'); q[u] = Q.mul(frameQ(d1, pl), kol ? K.fU : K.fT); const f2 = yer((kol ? 'farm' : 'shin') + s, P + s); q[f2] = Q.mul(frameQ(d2, pl), kol ? K.fF : K.fS); const u2 = yer((kol ? 'hand' : 'foot') + s, (kol ? 'farm' : 'shin') + s); q[u2] = kol ? q[f2] : Q.mul(q[f2], Q.axis(1, 0, 0, 34));
    }
  }
}
