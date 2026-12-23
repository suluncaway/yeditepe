// YEDİTEPE — geri sarma: çevrimiçi maçta karşının tuşu beklenmez, tahmin edilir; tahmin tutmazsa oyun o kareye dönüp doğrusunu oynar.
// Dövüşün bütün durumu (dövüşçüler, iskelet, yaylar, uçan eşyalar, yarım kalmış hareket betikleri) her karede kaydedilip yerine yazılabilir.
'use strict';

// dev/derle.js'in ürettiği kod bunları kullanır: Uretec, yerelleri $ nesnesinde duran bir function*; Tut, bir işlevin dışarıdan yakaladığı değerleri görünür kılar
const Tut = (f, al, koy) => { f.$al = al; if (koy) f.$koy = koy; return f; };
class Uretec { constructor($, adim) { this.$ = $; this.adim = adim; } next() { const $ = this.$; if ($.son) return { value: undefined, done: true }; if (this.adim()) return { value: $.v, done: false }; $.son = 1; return { value: $.v, done: true }; } }

const Geri = {
  sabit: null, // değişmeyen veri (usta tanımları, pozlar, modeller): içine girilmez
  hazirla() {
    if (this.sabit) return; const W = this.sabit = new WeakSet(), gir = o => { if (!o || typeof o !== 'object' || W.has(o) || ArrayBuffer.isView(o)) return; const c = o.constructor; if (c !== Object && c !== Array && c !== undefined) return; W.add(o); for (const k in o) gir(o[k]); };
    [CHARS, ATK, POSES, HUY, NORM, CHAIN, EASE, BAR && ZINCIR].forEach(gir); for (const L of [Models.chars, Models.props]) for (const k in L) { const m = L[k]; W.add(m); for (const j in m) if (m[j] && typeof m[j] === 'object') W.add(m[j]); }
    // sınıf → kaydedilmeyecek alanlar (her adımda yeniden hesaplanan ya da hiç değişmeyen)
    const s = (...a) => new Set(a); this.sinif = new Map([[Object, null], [Array, null], [Uretec, s('adim')], [Match, s('S', 'o', 'ui', 'meshes', 'duz', 'zs', 'env0')], [Fighter, s('d', 'm', 'S0', 'T')], [Rig, s('m', 'bones', 'idx', 'tex', 'mat', 'mat0', 'matR', 'worldR', 'w0', 'B', 'lim', 'anaK')], [Beden, s('H')], [Dusus, s('ix', 'r', 'L', 'A')], [Ent, null], [AI, null]]);
  },
  yeni: () => ({ n: -1, tur: [], o: [], ek: [], top: [], say: 0, sayi: new Float64Array(4096), sn: 0, w: [], l: [], m: [] }),
  // ---- kaydet ----
  al(G, s) {
    this.hazirla(); s.say = 0; s.sn = 0; const T = s.tur, O = s.o, E = s.ek, U = s.top, G_ = this.gor || (this.gor = new Set()), W = this.sabit, SN = this.sinif; G_.clear(); let n = 0, sn = 0;
    const gir = v => {
      if (typeof v === 'function') { if (!v.$al || G_.has(v)) return; G_.add(v); const L = v.$al(); if (v.$koy) { T[n] = 4; O[n] = v; E[n++] = L; } for (let i = 0; i < L.length; i++) { const x = L[i]; if (x !== null && (typeof x === 'object' || typeof x === 'function')) gir(x); } return; }
      if (G_.has(v)) return; const c = v.constructor;
      if (c === Float32Array) { G_.add(v); T[n] = 2; O[n] = v; E[n++] = sn; const L = v.length; if (sn + L > s.sayi.length) { const y = new Float64Array(s.sayi.length * 2); y.set(s.sayi); s.sayi = y; } const B = s.sayi; for (let i = 0; i < L; i++) B[sn++] = v[i]; return; }
      if (W.has(v)) { if (v.pts) { G_.add(v); T[n] = 3; O[n] = v; E[n++] = v.on; } return; }
      if (c === Array) { G_.add(v); T[n] = 1; O[n] = v; const L = v.slice(); E[n++] = L; for (let i = 0; i < L.length; i++) { const x = L[i]; if (typeof x === 'number') { if (i === 0 && L.length < 5 && typeof L[L.length - 1] === 'number') return; continue; } if (x !== null && (typeof x === 'object' || typeof x === 'function')) gir(x); } return; }
      const at = SN.get(c); if (at === undefined) return; G_.add(v); const D = [], no = n; T[n] = 0; O[n] = v; E[n++] = D; let a = 0; for (const k in v) { a++; if (at && at.has(k)) continue; const x = v[k]; D.push(k, x); if (x !== null && (typeof x === 'object' || typeof x === 'function')) gir(x); } U[no] = a;
    };
    gir(G); const S = G.S; s.w = S.world.slice(); s.l = S.env.lights.slice(); for (const x of s.l) gir(x); s.m = G.meshes.map(m => [m, m.world, m.w0]); s.say = n; s.G = G; return s;
  },
  // ---- geri yükle: aynı nesnelerin içine yazılır, böylece betiklerin ve işlevlerin elindeki bağlar kopmaz ----
  yukle(s) {
    const T = s.tur, O = s.o, E = s.ek, B = s.sayi; for (let i = 0; i < s.say; i++) {
      const o = O[i], e = E[i]; switch (T[i]) {
        case 0: { let a = 0; for (let j = 0; j < e.length; j += 2) { o[e[j]] = e[j + 1]; } for (const k in o) a++; if (a > s.top[i]) { const at = this.sinif.get(o.constructor), V = new Set(); for (let j = 0; j < e.length; j += 2) V.add(e[j]); for (const k of Object.keys(o)) if (!V.has(k) && !(at && at.has(k))) { if (o.constructor === Object) delete o[k]; else o[k] = undefined; } } break; }
        case 1: { const L = o.length = e.length; for (let j = 0; j < L; j++) o[j] = e[j]; break; }
        case 2: for (let j = 0; j < o.length; j++) o[j] = B[e + j]; break;
        case 3: if (e && !o.on) { o.on = 1; if (!FX.trails.includes(o)) FX.trails.push(o); } break;
        case 4: o.$koy(e); break;
      }
    }
    const S = s.G.S, dol = (a, b) => { a.length = b.length; for (let i = 0; i < b.length; i++) a[i] = b[i]; }; dol(S.world, s.w); dol(S.env.lights, s.l); dol(s.G.meshes, s.m.map(q => q[0])); for (const [m, w, w0] of s.m) { m.world = w; m.w0 = w0; }
  },
  // ---- dışarıya giden çağrılar (ses, parçacık, gösterge) ----
  // defter: her karede yapılan çağrılar. Aynı kareler yeniden oynanırken önceden yapılmış olan tekrarlanmaz, yalnız yeni çıkan yapılır.
  acik: 0, ic: 0, kare: 0, defter: new Map(), havuz: null, bekle: [],
  // sonucu değiştiren olaylar tahminle duyurulmaz: karşının tuşları kesinleşene kadar bekler
  ERTELE: /^(olay:(ko|time|roundEnd|end|round|ready|fight|introF|introEnd)|SFX\.play:(ko|gong)|SFX\.voice:(ko|win))/,
  baslat() { this.hazirla(); this.acik = 1; this.ic = 0; this.kare = 0; this.eski = 0; this.defter.clear(); this.havuz = null; this.bekle = []; },
  bitir() { this.acik = 0; this.defter.clear(); this.havuz = null; this.bekle = []; },
  cagri(ad, f, t, a) {
    if (this.ic) return f.apply(t, a); const x = a[0]; let k = ad; if (typeof x === 'string') k += ':' + x; else if (ad === 'SFX.voice') k += ':' + a[1] + x.side; else if (ad === 'FX.trail') k += x; else if (ad === 'FX.trailPts') k += x.no; if (ad === 'olay') { const d = a[1]; if (x === 'hit') k += d.a.side + '.' + d.n; else if (x === 'text') k += d.s; }
    if (this.ERTELE.test(k)) { this.bekle.push([this.kare, f, t, a]); return; }
    const H = this.havuz && this.havuz.get(k); let r; if (H && H.length) r = H.shift(); else { this.ic = 1; try { r = f.apply(t, a); } finally { this.ic = 0; } if (ad === 'FX.trail') { r.no = this.izNo = (this.izNo || 0) + 1; this.sabit.add(r); } }
    let D = this.defter.get(this.kare); if (!D) this.defter.set(this.kare, D = new Map()); const L = D.get(k); if (L) L.push(r); else D.set(k, [r]); return r;
  },
  // j karesine dönülüyor: j ve sonrasında yapılmış çağrılar havuza girer, bekleyen olaylar silinir
  geriAl(j, n) { const H = this.havuz = new Map(); for (let i = j; i < n; i++) { const D = this.defter.get(i); if (!D) continue; for (const [k, L] of D) { const q = H.get(k); if (q) q.push(...L); else H.set(k, L.slice()); } this.defter.delete(i); } this.bekle = this.bekle.filter(q => q[0] < j); },
  // kesin: bu kareden öncekilerin iki tarafın tuşlarıyla hesaplandığı biliniyor
  kesinles(kesin) { while (this.eski < kesin) this.defter.delete(this.eski++); if (!this.bekle.length || this.bekle[0][0] >= kesin) return; const L = this.bekle; this.bekle = L.filter(q => q[0] >= kesin); for (const [n, f, t, a] of L) if (n < kesin) f.apply(t, a); },
};
