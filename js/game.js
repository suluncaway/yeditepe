// YEDİTEPE — dövüş motoru: dövüşçü durumları, isabet/blok/havada tutma, kamera, raunt akışı
'use strict';
const GR = .0086, WALL = 7.1, SCALE_DMG = [1, 1, .92, .82, .72, .62, .54, .46, .4, .34, .3, .27];
const NORM = { // başlangıç, etkin, toparlanma, hasar, seviye …
  j1: { su: 5, ac: 3, rc: 9, dmg: 30, lvl: 0, lu: .022, push: .05 }, j2: { su: 6, ac: 3, rc: 11, dmg: 34, lvl: 0, lu: .03, push: .06 }, j3: { su: 8, ac: 4, rc: 17, dmg: 52, lvl: 1, lu: .045, push: .11 },
  k: { su: 12, ac: 4, rc: 20, dmg: 84, lvl: 2, lu: .05, push: .13 }, fk: { su: 19, ac: 4, rc: 19, dmg: 92, lvl: 2, lu: .06, push: .12, over: 1 }, l: { su: 9, ac: 4, rc: 16, dmg: 58, lvl: 1, lu: .035, push: .12 },
  cj: { su: 5, ac: 3, rc: 9, dmg: 26, lvl: 0, lu: .01, push: .05 }, ck: { su: 9, ac: 5, rc: 24, dmg: 76, lvl: 2, lu: .03, launch: [.028, .186] }, cl: { su: 9, ac: 4, rc: 21, dmg: 56, lvl: 1, lu: .02, low: 1, launch: [.05, .10], kd: 1 },
  aj: { su: 5, ac: 9, rc: 9, dmg: 40, lvl: 0, over: 1, push: .06 }, ak: { su: 9, ac: 8, rc: 12, dmg: 74, lvl: 2, over: 1, push: .09 }, al: { su: 7, ac: 9, rc: 10, dmg: 56, lvl: 1, over: 1, push: .08 },
};
const CHAIN = { j1: 'j1 j2 l k fk cj ck cl', j2: 'j3 l k ck cl', j3: 'k l ck cl', cj: 'cj j1 cl ck l', l: 'k ck cl fk', cl: 'k ck', aj: 'aj al ak', al: 'ak', k: '', ck: '', fk: '', ak: '' };
for (const k in CHAIN) CHAIN[k] = CHAIN[k].split(' ');
const STUN = [14, 19, 25, 32], BSTUN = [10, 14, 19, 24], HSTOP = [6, 9, 14, 22];
const BTN = ['J', 'K', 'L', 'I', 'O', 'U'];
const BAR = 100, USTA = 200, DOLUM = .86, DINLEN = 480; // usta barı: yetenek bir, usta vuruşu iki bölüm harcar; yüzde 14 yavaş dolar; yetenekten sonra 8 saniye beklenir

// kanal aralığı ve kaç kare önden gittiği
const ZINCIR = [[0, 6, 3.4], [6, 9, 2.9], [9, 12, 2.4], [12, 15, 2.2], [15, 21, 2], [21, 27, 2], [27, 47, 2]];
function animEval(P, A, at, a, b) {
  let p = A.from, t0 = 0, q = null, k = 1, u = 1; for (const [t, x, e] of A.k) { q = x; if (at <= t) { u = Math.max(0, at - t0) / Math.max(1, t - t0); k = e(u); break; } p = x; t0 = t; }
  if (a !== 15) { for (let i = a; i < b; i++) P[i] = p[i] + (q[i] - p[i]) * (i === 41 && Math.abs(q[i] - p[i]) > 140 ? u : k); return; } // tam dönüşler iki kareye sıkışmaz, eşit hızla döner
  for (const [o, z] of [[15, -.24], [18, .24]]) { // omuz çevresinde yay: yön ve kol boyu ayrı ayrı geçer
    const u = [p[o], p[o + 1], p[o + 2] - z], w = [q[o], q[o + 1], q[o + 2] - z], lu = v3.len(u) || .01, lw = v3.len(w) || .01, c = v3.dot(u, w) / (lu * lw), y = sstep(-.75, -.1, c), m = v3.norm(v3.lerp(v3.mul(u, 1 / lu), v3.mul(w, 1 / lw), k)), l = lu + (lw - lu) * k; for (let j = 0; j < 3; j++) { const d = p[o + j] + (q[o + j] - p[o + j]) * k; P[o + j] = d + (m[j] * l + (j === 2 ? z : 0) - d) * y; }
  }
}

class Fighter {
  constructor(g, id, side, alt) {
    this.g = g; this.id = id; this.side = side; this.d = CHARS[id]; this.m = Models.chars[id]; this.rig = new Rig(this.m); this.sc = this.m.meta.scale; this.S0 = pose(this.d.stance || {}); this.P = new Float32Array(this.S0); this.T = new Float32Array(PN); this.max = this.d.hp || 1000; this.wins = 0; this.meter = 0; this.in = { x: 0, y: 0 }; this.buf = {}; this.dc = { mesh: this.m.mesh, bones: this.rig.tex, world: this.rig.world, face: this.m.face, faceP: this.m.faceP, expr: 0, fxA: [0, 0, 0, 0], fxB: [0, 0, 0, 0], oil: id === 'bekir' ? .75 : 0, out: this.m.out || 1 }; this.beden = new Beden(this); this.rig.sakla = 1; this.tint = alt ? [.25, .2, .9, .16] : null; this.lastDir = 0; this.reset(side ? 1.35 : -1.35, side ? -1 : 1);
  }
  reset(x, face) { Object.assign(this, { x, y: 0, z: 0, vx: 0, vy: 0, face, yaw: 0, hp: this.max, st: 'idle', t: 0, combo: 0, cdmg: 0, jug: 0, hide: false, buffT: 0, pow: 1, sta: { frz: 0, stone: 0, poison: 0, slow: 0, taksi: 0, bind: 0 }, taksiN: 0, tele: 0, ghost: 0, expr: 0, dashT: 0, lastTap: 0, tapDir: 0, backT: 99, wall: 0, exprT: 0, flashC: null, flash: 0, scaleK: 1, yetCd: 0, airUsed: 0, regen: 0, lookK: 1, amp: 0, stock: 0, dz_: null, uc: null, ucM: null, ucV: null }); this.clean(); this.A = null; this.P.set(this.S0); this.rig.first = true; this.buf = {}; }
  clean() { this.kipir(0); this.scr = null; this.wait = 0; this.win = null; this.ctr = null; this.refl = 0; this.armor = 0; this.inv = 0; this.con = null; this.mv = null; this.noG = 0; this.spinV = 0; this.yaw = 0; this.z = 0; this.rig.flare = 0; this.rig.wing = this.d.wing ? 0 : undefined; this.trOff(); if (this.onClean) { const f = this.onClean; this.onClean = null; f(); } this.hide = false; this.scaleK = 1; }
  get opp() { return this.g.f[1 - this.side]; }
  get ground() { return this.y <= 0.001; }
  get dist() { return Math.abs(this.x - this.opp.x); }
  set(st) { this.st = st; this.t = 0; }
  // ---- animasyon ----
  spec(p, base) { return p instanceof Float32Array ? p : p === 0 ? this.S0 : typeof p === 'string' ? pose(POSES[p], base) : pose(p, base); }
  an(keys, base = 0) { const B = base === 'cr' ? pose(POSES.crouch, this.S0) : base === 'air' ? pose(POSES.jumpUp, this.S0) : this.S0; for (const i of [41, 42]) this.P[i] = ((this.P[i] + 180) % 360 + 360) % 360 - 180; this.A = { k: keys.map(k => [k[0], this.spec(k[1], B), EASE[k[2] || 'smooth']]), t: 0, from: new Float32Array(this.P) }; }
  // güç zinciri: kalça ve bacaklar önden gider, bel, göğüs, en son eller; eller doğru değil yay çizerek gider
  anT() { const A = this.A; if (!A) return; A.t++; const at = this.st === 'atk' || this.st === 'cine' ? 1 : .6; for (const [a, b, l] of ZINCIR) animEval(this.P, A, A.t + l * at, a, b); if (A.t >= A.k[A.k.length - 1][0] && this.st !== 'atk' && this.st !== 'cine') this.A = null; }
  toward(target, k) { const P = this.P; for (let i = 0; i < PN; i++) { let d = target[i] - P[i]; if (i === 41 || i === 42) d = ((d + 180) % 360 + 360) % 360 - 180; P[i] += d * k; } }
  idleP() { const T = this.T, I = this.d.idle || {}, t = this.g.t * (I.sp || .07) + this.side * 2, b = Math.sin(t), q = I.bob ?? 1; T.set(this.S0); T[1] += -.012 + b * .009 * q; T[9] += b * 1.1; T[16] += b * .012 * q; T[19] += Math.sin(t - .6) * .014 * q; if (I.hop) { const h = Math.abs(Math.sin(t * .5)); T[1] += h * .035 * I.hop; T[45] += h * .03 * I.hop; T[0] += Math.sin(t * .5) * .03; } if (I.sway) { const s = Math.sin(t * .5) * I.sway; T[0] += s * .05; T[11] += s * 5; T[5] += s * 3; T[8] += s * 3; T[14] -= s * 5; } if (I.fn) I.fn(T, this.g.t, this); return T; }
  kipir(bos) {
    const H = HUY[this.id]; if (!H || !H.kip) return; if (!bos) { if (this.kp) { this.kp = null; this.A = null; this.rig.flare = 0; } this.bosT = 0; return; }
    if (this.kp) { this.kpT++; if (this.kp.fn) this.kp.fn(this, this.kpT); if (!this.A) { this.kp = null; this.bosT = 0; } return; }
    this.bosT = (this.bosT || 0) + 1; if (this.bosT > (this.kpS || 170) && !this.A) { const n = this.kpN = ((this.kpN ?? this.side) + 1) % H.kip.length; this.kp = H.kip[n]; this.kpT = 0; this.kpS = 150 + Math.random() * 150; this.an(this.kp.k); }
  }
  // ---- girdi ----
  read(inp) {
    const o = this.in; this.in = inp; const fx = inp.x * this.face; if (fx < 0) { if (!(o.x * this.face < 0)) this.backT = 0; else this.backT++; } else this.backT = 99; for (const b of BTN) if (inp[b] && !o[b]) this.buf[b] = { t: this.g.t, fx: Math.sign(inp.x) * this.face, y: inp.y };
    if (inp.x && !o.x) { const now = this.g.t; if (this.tapDir === inp.x && now - this.lastTap < 14) { this.dashT = inp.x * this.face > 0 ? 1 : -1; this.dashAt = now; } this.tapDir = inp.x; this.lastTap = now; }
  }
  take(b, w = 9) { const e = this.buf[b]; if (e && this.g.t - e.t <= w) { this.buf[b] = null; return e; } return null; }
  peek(b, w = 9) { const e = this.buf[b]; return e && this.g.t - e.t <= w ? e : null; }
  get back() { return this.in.x * this.face < 0; }
  get cr() { return this.ground && this.in.y < 0; }
  canBlock() { return this.ground && ['idle', 'walk', 'crouch', 'block'].includes(this.st) && !this.sta.stone && !this.sta.frz; }
  hurt() { if (this.inv > 0 || this.hide || ['down', 'up', 'ko', 'held', 'win', 'intro', 'cine'].includes(this.st)) return null; const s = this.sc, w = .27 * s, x = this.x; if (this.st === 'launch') return [x - .5, x + .5, this.y + .1, this.y + 1.05]; if (this.y > .02) return [x - w, x + w, this.y + .25, this.y + 1.7 * s]; const low = this.st === 'crouch' || (this.st === 'block' && this.lowB) || (this.mv && this.mv.low); return [x - w, x + w, 0, (low ? 1.12 : 1.72) * s]; }
  lp(n) { const r = this.rig; if (n === 'tipR') return r.at('handR', this.m.tipR); if (n === 'tipL') return r.at('handL', this.m.tipL); if (n === 'face') { const f = this.m.meta.face; return r.at('head', [0, f[1], f[2]]); } return r.at(n); }
  trOn(limb, col) { this.trOff(); const w = limb.startsWith('tip'), a = w ? 'hand' + limb[3] : limb === 'head' ? 'chest' : limb.startsWith('foot') ? 'shin' + limb[4] : limb.startsWith('shin') ? 'thigh' + limb[4] : 'farm' + limb[4]; this.tr = { t: FX.trail(col || this.d.col, 13), a, b: limb, k: w ? .15 : .55 }; }
  trOff() { if (this.tr) { this.tr.t.on = 0; this.tr = null; } }
  trT() { if (!this.tr) return; const a = this.lp(this.tr.a), b = this.lp(this.tr.b); FX.trailPts(this.tr.t, v3.lerp(a, b, this.tr.k), v3.lerp(a, b, 1.12)); }
  say(k) { SFX.voice(this, k); }
  mood(e, t = 30) { this.expr = e; this.exprT = t; }
  // ---- eylemler ----
  free() { this.clean(); this.A = null; this.set(this.ground ? 'idle' : 'air'); }
  norm(slot) {
    const c = this.d.n[slot], [an, ov] = Array.isArray(c) ? c : [c, {}], T = ATK[an], N = { ...NORM[slot], ...ov }, sp = this.d.spd || 1; const su = Math.max(4, Math.round(N.su / sp)), rc = Math.round(N.rc / sp), ac = N.ac, end = su + ac + rc; this.clean(); this.set('atk'); this.mv = { slot, N, T, su, ac, end, low: T.cr, air: !!T.air, weap: T.wp }; const ks = [[Math.max(2, Math.round(su * .6)), T.w, 'out'], [su, T.h, 'in'], [su + ac, T.h], ...(T.f ? [[su + ac + Math.round(rc * .3), T.f, 'out']] : []), [end, T.e || (T.air ? 'jumpDn' : T.cr ? 'crouch' : {}), 'smooth']]; this.an(ks, T.cr ? 'cr' : T.air ? 'air' : 0); if (N.lvl > 0) this.say('atk'); this.mood(N.lvl ? 1 : 0, su + ac + 4);
  }
  special(k) { const s = this.d.sp[k]; if (!s) return false; if (!this.ground && !s.air) return false; if (s.can && !s.can(this)) return false; const x = this.x; this.clean(); this.set('atk'); this.mv = { sp: k, s, low: 0, air: !this.ground }; if (this.ground) this.vx = 0; this.con = null; this.scr = s.run(this, this.opp, this.g); this.mood(1, 40); this.say('sp'); this.gain(4); this.g.ev('special', { f: this, s }); return true; }
  gain(v) { if (this.yetCd < DINLEN - 90) this.meter = Math.min(USTA, this.meter + v * DOLUM); }
  // O tuşu: iki bölüm doluysa usta vuruşu; tek bölümle ya da çömelerek yetenek
  usta(e) { if (this.meter >= USTA && !(e && e.y < 0 && this.yetCd <= 0)) return this.super_(); if (this.yetCd > 0) { this.g.ev('dinlen', this); return false; } return this.yetenek(); }
  yetenek() { const s = this.d.yet; if (!s || this.meter < BAR || this.yetCd > 0 || !this.ground) return false; this.meter -= BAR; this.yetCd = DINLEN; this.clean(); this.set('atk'); this.mv = { yet: 1, s }; this.vx = 0; this.con = null; this.inv = 14; this.g.yetStart(this, s); this.scr = s.run(this, this.opp, this.g); return true; }
  super_() { const s = this.d.super; if (this.meter < USTA || !this.ground) return false; this.meter -= USTA; this.clean(); this.set('atk'); this.mv = { super: 1, s }; this.vx = 0; this.inv = 62; this.g.superStart(this, s); this.scr = s.run(this, this.opp, this.g); return true; }
  act(n, box, hit, o = {}) { this.con = null; this.win = { n, box, hit, every: o.every || 0, cd: 0, on: o.on, left: o.max || (o.every ? 99 : 1), limb: o.limb }; }
  jump(dir) { this.set('jsq'); this.jd = dir; }
  tryAct() { // eylem alabilir miyiz?
    const g = this.g, i = this.in, air = !this.ground; if (g.phase !== 'fight') return false; let e;
    if (!air) { if (this.meter >= BAR && (e = this.take('O')) && this.usta(e)) return true; if ((e = this.take('U', 6))) { this.throw_(); return true; } }
    if ((e = this.peek('I'))) { const k = air ? (this.d.sp.A ? 'A' : e.y < 0 && this.d.sp.D.air ? 'D' : e.fx > 0 && this.d.sp.F.air ? 'F' : this.d.sp.N.air ? 'N' : null) : e.y < 0 ? 'D' : e.fx > 0 ? 'F' : e.fx < 0 ? 'B' : 'N'; if (k && !(air && this.airUsed)) { this.take('I'); if (this.special(k)) { if (air) this.airUsed = 1; return true; } } }
    for (const [b, a] of [['K', air ? 'ak' : null], ['L', air ? 'al' : null], ['J', air ? 'aj' : null]]) if ((e = this.take(b))) { this.norm(a || (b === 'J' ? (e.y < 0 ? 'cj' : 'j1') : b === 'K' ? (e.y < 0 ? 'ck' : e.fx > 0 ? 'fk' : 'k') : e.y < 0 ? 'cl' : 'l')); return true; }
    return false;
  }
  cancel() { // zincir ve iptal
    const m = this.mv, g = this.g; if (!m || !this.con || this.con === 'ctr') return false; let e;
    if (m.slot) { if (this.t > m.su + m.ac + 9) return false; const nx = CHAIN[m.slot]; const air = !!m.air; const map = [['K', e => air ? 'ak' : e.y < 0 ? 'ck' : e.fx > 0 ? 'fk' : 'k'], ['L', e => air ? 'al' : e.y < 0 ? 'cl' : 'l'], ['J', e => air ? 'aj' : e.y < 0 ? 'cj' : m.slot === 'j1' ? 'j2' : m.slot === 'j2' ? 'j3' : 'j1']]; if (!air && this.meter >= BAR && (e = this.take('O')) && this.usta(e)) return true; if ((e = this.peek('I', 12))) { if (this.tryAct()) return true; } for (const [b, f] of map) if ((e = this.peek(b, 12))) { const s = f(e); if (nx.includes(s)) { this.take(b, 12); this.norm(s); return true; } } if (m.slot === 'ck' && this.con === 'hit' && this.in.y > 0) { this.free(); this.set('jsq'); this.jd = 1; this.superJ = 1; return true; } }
    else if (m.sp && this.con === 'hit' && this.meter >= BAR && this.ground && (e = this.take('O')) && this.usta(e)) return true;
    return false;
  }
  throw_() {
    this.clean(); this.set('atk'); this.mv = { thr: 1 }; this.an([[5, 'grab', 'out'], [12, 'grab'], [28, 0]]); const self = this; this.scr = (function* (f, o, g) { yield 5; for (let i = 0; i < 4; i++) { if (o.ground && f.dist < .98 + .12 * f.sc && !o.inv && ['idle', 'walk', 'crouch', 'atk', 'jsq', 'block'].includes(o.st) && !(o.st === 'block' && o.stunT > 0) && !(o.mv && o.mv.thr)) { if (o.peek('U', 8)) { g.ev('text', { x: (f.x + o.x) / 2, y: 1.7, s: 'KURTULDU', c: '#fff6e0' }); o.free(); o.set('hit'); o.stunT = 14; o.vx = f.face * .12; f.vx = -f.face * .12; SFX.play('block'); f.an([[16, 'back'], [22, 0]]); yield 20; return; } yield* f.grabbed(o, f.d.thr || 'slam'); return; } yield 1; } yield 20; })(this, this.opp, this.g);
  }
  *grabbed(o, kind) {
    const f = this, g = this.g, F = f.face; o.clean(); o.set('held'); o.vx = o.vy = 0; SFX.play('grab'); g.stop = 5; const hold = (dx, y) => { o.x = clamp(f.x + F * dx, -WALL, WALL); o.y = y; }; o.face = -F; f.inv = 90;
    if (kind === 'slam') { f.an([[10, 'hold'], [24, 'lift', 'out'], [28, 'lift'], [35, 'slam', 'in'], [50, 'slam'], [64, 0]]); o.an([[10, 'held'], [24, { ...POSES.fly, b: [0, -90, 0] }], [35, { ...POSES.fly, b: [0, -95, 0] }]]); for (let i = 0; i <= 35; i++) { const k = sstep(8, 24, i), q = sstep(28, 35, i); hold(lerp(.62, lerp(.1, .75, q), k), lerp(0, 1.35 * (1 - q), k)); yield 1; } g.hurtBy(f, o, { dmg: 110, lvl: 2, launch: [.05 * F, .07], thr: 1 }, [o.x, .2, .1]); FX.dust(o.x, 0, 1.3); g.shake(.16); yield 26; }
    else if (kind === 'toss') { f.an([[12, 'hold'], [26, 'toss', 'in'], [40, 'toss'], [56, 0]]); o.an([[12, 'held'], [26, { ...POSES.fly, b: [0, -200, 0] }]]); for (let i = 0; i <= 26; i++) { const q = sstep(12, 26, i); const a = q * 2.6; hold(Math.cos(a) * .62, Math.sin(a) * 1.4); yield 1; } o.face = F; g.hurtBy(f, o, { dmg: 105, lvl: 2, launch: [-.11 * F, .08], thr: 1 }, [o.x, 1, .1]); f.face = -F; yield 28; }
    else if (kind === 'kick') { f.an([[12, 'hold'], [18, ATK.knee.h, 'in'], [24, 'hold'], [30, ATK.knee.h, 'in'], [38, ATK.front.w], [44, ATK.front.h, 'in'], [54, ATK.front.h], [66, 0]]); o.an([[10, 'held'], [18, 'hitMd'], [24, 'held'], [30, 'hitMd'], [44, 'held']]); for (let i = 0; i <= 44; i++) { hold(.66, 0); if (i === 18 || i === 30) g.hurtBy(f, o, { dmg: 26, lvl: 1, hold: 1, thr: 1 }, [o.x, 1, .15]); yield 1; } g.hurtBy(f, o, { dmg: 62, lvl: 2, launch: [.15 * F, .1], thr: 1 }, [o.x, 1.1, .1]); yield 22; }
    else { yield* f.d.thrFn(f, o, g, hold); }
  }
  // ---- bir adım ----
  tick() {
    const g = this.g, o = this.opp, s = this.sta; this.t++; if (this.exprT > 0 && --this.exprT === 0) this.expr = 0; if (this.yetCd > 0) this.yetCd--; if (this.buffT > 0 && --this.buffT === 0) { this.pow = 1; this.regen = 0; this.g.ev('buffEnd', this); } if (this.sta.slow > 0) s.slow--;
    if (s.poison > 0) { s.poison--; if (s.poison % 20 === 0 && this.hp > 12 && g.phase === 'fight') { this.hp -= 5; FX.add({ x: this.x + rnd(-.2, .2), y: this.y + 1.2, z: .2, vy: .01, s0: .06, s1: .16, c: [.4, 1.6, .3], a: .9, t: 1, life: 26 }); } } if (s.taksi > 0) { s.taksi--; if (s.taksi % 30 === 0 && this.hp > 12 && g.phase === 'fight') { this.hp -= 7; this.taksiN += 7; g.ev('text', { x: this.x, y: 2.05 * this.sc, s: '₺' + this.taksiN * 34, c: '#ffc21a', sm: 1 }); SFX.play('tick'); } }
    if (this.regen && this.t % 12 === 0) this.hp = Math.min(this.max, this.hp + this.regen);
    const st = this.st; if (this.inv > 0) this.inv--;
    switch (st) {
      case 'idle': case 'walk': case 'crouch': this.grd(); break;
      case 'jsq': this.toward(pose(POSES.squat, this.S0), .5); if (this.t >= 4) { const sj = this.superJ; this.superJ = 0; this.vy = (sj ? .192 : .168) * (this.d.jmp || 1); this.vx = this.jd * this.face * (sj ? .045 : .062) * (this.d.wlk || 1); this.y = .01; this.airUsed = 0; this.set('air'); FX.dust(this.x, 0, .5); SFX.play('jump'); } break;
      case 'air': if (!this.tryAct()) { this.toward(pose(this.vy > .02 ? POSES.jumpUp : POSES.jumpDn, this.S0), .2); if (this.d.airF) this.d.airF(this); } break;
      case 'dash': { this.toward(pose(POSES.dash, this.S0), .4); this.vx = this.face * .155 * (this.d.dsh || 1) * (this.t < 11 ? 1 : .4); if (this.t % 3 === 0) FX.smoke(this.x - this.face * .2, .06, 0, 1, .16, FX.dustC || [.5, .46, .42], { a: .4 }); if (this.t > 5 && this.tryAct()) break; if (this.t >= 15) { this.vx *= .5; this.set('idle'); } break; }
      case 'bdash': this.toward(pose(POSES.back, this.S0), .35); this.vx = -this.face * .15 * (this.t < 10 ? 1 : .3); if (this.t === 1) this.inv = 6; if (this.t >= 18) this.set('idle'); break;
      case 'atk': this.atkT(); break;
      case 'block': this.toward(pose(this.lowB ? POSES.blockC : POSES.blockS, this.S0), .4); this.vx *= .84; if (this.stunT > 0) this.stunT--; else if (!this.back || g.phase !== 'fight') this.set('idle'); else { this.lowB = this.in.y < 0; if (!this.threat()) this.set('idle'); else this.tryAct(); } break;
      case 'hit': this.vx *= .86; if (--this.stunT <= 0) { this.set('idle'); this.combBreak(); } break;
      case 'launch': { if (this.t % 5 === 0 && this.jug < 9) FX.smoke(this.x, this.y + .5, -.1, 1, .16, [.6, .55, .5], { a: .25 }); this.P[42] -= this.tum || 0; if (Math.abs(this.x) > WALL - .12 && Math.abs(this.vx) > .085 && !this.wall) { this.wall = 1; this.vx *= -.45; this.vy = Math.max(this.vy, .1); g.stop = 7; g.shake(.2); FX.hit(this.x, this.y + .8, 0, -Math.sign(this.x), 2, [1, .8, .5]); SFX.play('wall'); } break; }
      case 'down': this.vx *= .8; this.toward(pose(this.faceDn ? POSES.lieF : POSES.lie, this.S0), .4); if (this.hp <= 0) break; if (this.t > 22 || (this.t > 8 && BTN.some(b => this.in[b]))) { this.set('up'); this.an([[9, 'up1'], [18, 'up2'], [26, 0]]); this.inv = 40; this.combBreak(); } break;
      case 'up': this.inv = 14; if (this.t >= 26) this.set('idle'); break;
      case 'stun': this.vx *= .8; if (this.kind === 'dizzy') { const T = pose(POSES.dizzy, this.S0); T[8] += Math.sin(this.t * .12) * 12; T[14] += Math.sin(this.t * .12 + 1) * 16; this.toward(T, .15); if (this.t % 10 === 0) { const h = this.lp('head'); FX.add({ x: h[0], y: h[1] + .35, z: 0, s0: .08, c: [2.4, 2, .6], t: 4, life: 40, fol: ((f, a) => p => { const q = f.lp('head'), r = p.age * .12 + a; return [q[0] + Math.cos(r) * .28, q[1] + .38, Math.sin(r) * .28]; })(this, this.t) }); } } if (--this.stunT <= 0) { if (this.kind === 'stone' || this.kind === 'frz') this.shatter(); this.set('idle'); this.combBreak(); } break;
      case 'ko': this.vx *= .85; break;
      case 'win': case 'intro': case 'cine': case 'held': break;
    }
    if (this.A) this.anT();
    if (this.scr) { let gd = 0; while (this.scr && this.wait <= 0 && gd++ < 20) { const cur = this.scr, r = cur.next(); if (this.scr !== cur) break; if (r.done) { this.scr = null; if (this.st === 'atk') { this.free(); } else if (this.st === 'cine') this.free(); } else this.wait = r.value || 1; } if (this.wait > 0) this.wait--; }
    // fizik
    if (this.st !== 'held' && !this.noPhys) {
      if (!this.ground || this.vy > 0) { if (!this.noG) this.vy -= GR * (this.st === 'launch' ? .82 * (1 + this.jug * .09) : 1) * (this.gk || 1); this.y += this.vy; if (this.y <= 0) { this.y = 0; this.land(); } } else if (['idle', 'atk'].includes(this.st)) this.vx *= this.st === 'atk' && this.slide ? 1 : .82; this.x += this.vx;
    } this.x = clamp(this.x, -WALL, WALL); if (this.d.upd) this.d.upd(this);
  }
  threat() { const o = this.opp; return (o.st === 'atk' && this.dist < 3.2) || this.g.ents.some(e => e.own === o && e.hit && !e.dead && Math.abs(e.x - this.x) < 3); }
  grd() {
    const g = this.g, i = this.in, o = this.opp; if (g.phase === 'fight' || g.phase === 'free') {
      if (Math.abs(o.x - this.x) > .06) this.face = o.x > this.x ? 1 : -1; if (i.x || i.y) this.kipir(0); if (this.tryAct()) return; if (i.y > 0) { this.jump(Math.sign(i.x) * this.face); return; } if (this.dashT) { const d = this.dashT; this.dashT = 0; if (g.t - this.dashAt < 6 && i.y === 0) { this.set(d > 0 ? 'dash' : 'bdash'); SFX.play('dash'); if (d > 0) FX.dust(this.x, 0, .5); return; } }
      if (this.back && this.threat()) { this.set('block'); this.lowB = i.y < 0; this.stunT = 0; return; } if (i.y < 0) { if (this.st !== 'crouch') this.set('crouch'); this.vx = 0; const T = pose(POSES.crouch, this.S0); T[1] += Math.sin(g.t * .08) * .008; this.toward(T, .32); return; }
      if (i.x) { if (this.st !== 'walk') this.set('walk'); const f = i.x * this.face, w = (f > 0 ? .046 : .036) * (this.d.wlk || 1); this.vx = i.x * w; this.ph = (this.ph || 0) + f * w * 3.6 / this.sc; const T = this.idleP(); T[1] -= .025; T[6] += f * 2; this.toward(T, .3); return; }
    }
    if (this.st !== 'idle') this.set('idle'); if (!this.A) this.toward(this.idleP(), this.t < 10 ? .22 : .3); if (!i.x && !i.y && !this.threat()) this.kipir(1); else this.kipir(0);
  }
  atkT() {
    const m = this.mv, t = this.t, g = this.g, o = this.opp; if (this.cancel()) return;
    if (m.slot) {
      const N = m.N, F = this.face; if (t === m.su - 3) { this.trOn(m.T.limb, N.col); SFX.play('whoosh', { l: N.lvl, w: m.weap, x: this.x }); } if (t >= m.su - 2 && t < m.su + m.ac && !m.air) this.vx = F * (N.lu || 0) * 1.2; if (t === m.su + m.ac + 4) this.trOff(); if (t >= m.su && t < m.su + m.ac && !this.con) { const hb = o.hurt(), s = this.sc, rx = (N.rx || m.T.rx) * s * (this.d.rch || 1), y = m.T.y, x0 = this.x - F * .1, x1 = this.x + F * rx; if (hb && Math.min(x0, x1) < hb[1] && Math.max(x0, x1) > hb[0] && this.y + y[1] * s > hb[2] && this.y + y[0] * s * .9 < hb[3]) { const l = this.lp(m.T.limb), px = clamp(l[0], Math.min(this.x + F * .3, o.x + F * .16), Math.max(this.x + F * .3, o.x + F * .16)); const r = g.strike(this, o, { ...N, y: (y[0] + y[1]) / 2 * s, low: N.low || (m.T.low && N.low !== 0) ? 1 : 0, weap: m.weap }, (this.beden.tW && !this.beden.dus) ? [this.beden.tW[0], this.beden.tW[1], this.beden.tW[2] + .05] : [px, clamp(l[1], hb[2] + .25, hb[3] - .08), .16]); if (r) this.con = r; } }
      if (t >= m.end) { if (m.air && !this.ground) this.free(); else this.free(); if (m.low && this.in.y < 0) this.set('crouch'); }
    } else if (this.win && !this.scrPause) { const w = this.win; if (w.cd > 0) w.cd--; else if (w.left > 0) { const hb = o.hurt(), F = this.face, s = this.sc, x0 = this.x + F * w.box[0], x1 = this.x + F * w.box[1]; if (hb && Math.min(x0, x1) < hb[1] && Math.max(x0, x1) > hb[0] && this.y + w.box[3] > hb[2] && this.y + w.box[2] < hb[3]) { const h = typeof w.hit === 'function' ? w.hit() : w.hit, l = w.limb ? this.lp(w.limb) : [clamp(o.x - F * .15, Math.min(x0, x1), Math.max(x0, x1)), 0, .16]; const r = g.strike(this, o, { sp: 1, y: (w.box[2] + w.box[3]) / 2, ...h }, [l[0], w.limb ? l[1] : clamp(this.y + (w.box[2] + w.box[3]) / 2, hb[2] + .3, hb[3] - .1), .16]); if (r) { this.con = r; w.left--; w.cd = w.every; if (w.on) w.on(r); } } } if (--w.n <= 0) this.win = null; }
  }
  combBreak() { const a = this.opp; if (a.combo > 1) this.g.ev('comboEnd', { f: a, n: a.combo, d: a.cdmg }); a.combo = 0; a.cdmg = 0; this.jug = 0; this.wall = 0; }
  land() {
    this.vy = 0; const v = this.vx; if (this.st === 'launch') { if (this.hp <= 0 && !this.g.cine) { if (!this.bnc) { this.bnc = 1; this.vy = .06; this.y = .01; FX.dust(this.x, 0, 1.4); SFX.play('fall'); this.g.shake(.12); return; } this.set('ko'); this.an([[8, this.faceDn ? 'lieF' : 'lie', 'out']]); FX.dust(this.x, 0, 1); SFX.play('fall'); return; } if (!this.bnc && this.hardB) { this.bnc = 1; this.vy = .115; this.y = .01; this.vx *= .5; FX.dust(this.x, 0, 1.6); SFX.play('fall'); this.g.shake(.14); return; } this.set('down'); this.vx = v * .5; FX.dust(this.x, 0, 1.1); SFX.play('fall'); return; }
    if (this.st === 'air' || (this.st === 'atk' && this.mv && this.mv.slot && this.mv.air)) { this.free(); this.vx *= .3; FX.dust(this.x, 0, .5); SFX.play('land'); this.an([[4, 'squat', 'out'], [10, 0]]); } if (this.st === 'atk' && this.onLand) { const f = this.onLand; this.onLand = null; f(); }
  }
  stun(kind, t) { this.clean(); this.set('stun'); this.kind = kind; this.stunT = t; this.A = null; this.vx = 0; if (kind === 'stone') this.sta.stone = 1; if (kind === 'frz') this.sta.frz = 1; }
  shatter() { const c = this.sta.stone ? [[.45, .46, .42], [.3, .32, .28]] : [[.7, 1.2, 1.6], [1, 1.4, 1.8]]; if (this.sta.stone || this.sta.frz) { FX.bits(this.x, this.y + 1, 0, 26, c, .09, { t: this.sta.frz ? 10 : 5, s: .07 }); SFX.play(this.sta.frz ? 'ice' : 'stone'); } this.sta.stone = 0; this.sta.frz = 0; }
  // vuran uzvun ucu ne yöne, ne hızla gidiyor? Tepki bundan çıkar.
  ucT() { const m = this.mv; if (this.st !== 'atk' || !m || !m.slot) { this.uc = null; return; } const p = this.lp(m.T.limb), u = this.uc; if (this.ucM !== m) { this.ucM = m; this.ucV = null; this.ucL = 0; } else if (u && this.g.stop <= 0 && !this.con) { const v = v3.sub(p, u), l = v3.len(v); if (v[0] * this.face > -.01 && l > this.ucL * .7) { this.ucV = v; this.ucL = l; } else this.ucL *= .92; } this.uc = p; }
  // darbe izi: et vurulan yerden içeri çöker, donma bitince titreyip toparlanır
  iz(pos, v, dir, lvl) { const r = this.rig, W = r.world, s2 = W[5] * W[5], x = pos[0] - W[12], y = pos[1] - W[13], z = pos[2] - W[14], q = [(W[0] * x + W[1] * y + W[2] * z) / s2, (W[4] * x + W[5] * y + W[6] * z) / s2, (W[8] * x + W[9] * y + W[10] * z) / s2]; let b = 'chest', en = 9; for (const k of ['head', 'chest', 'spine', 'root', 'shinL', 'shinR', 'uarmL', 'uarmR']) { const d = v3.dist(q, k === 'head' ? v3.add(r.p[r.idx.head], Q.rot(r.q[r.idx.head], [0, .1, 0])) : r.p[r.idx[k]]); if (d < en) { en = d; b = k; } } const i = r.idx[b], kafa = b === 'head', sert = this.d.mat === 'metal' ? .2 : 1; const c = kafa ? v3.add(r.p[i], Q.rot(r.q[i], [0, .1, .02])) : r.p[i], u = v3.sub(q, c), l = v3.len(u), lm = kafa ? .1 : .15; if (l > lm) for (let j = 0; j < 3; j++) q[j] = c[j] + u[j] * lm / l; this.dz_ = { i, o: Q.rot(Q.conj(r.q[i]), v3.sub(q, r.p[i])), n: v3.norm([-v[2], v[1] * .7, dir * this.face * Math.max(.3, v[0])]), a: [.014, .024, .036, .05][lvl] * sert, r: kafa ? .085 : b[0] === 's' && b[1] === 'h' ? .08 : .15, t: 0 }; }
  izT() { const e = this.dz_, d = this.dc; if (!e) { d.drb = null; return; } const dur = this.g.stop > 0; if (!dur) e.t++; const k = dur && !e.t ? 1 : Math.exp(-e.t / 5) * Math.cos(e.t * .95); if (e.t > 22) { this.dz_ = null; d.drb = null; return; } const r = this.rig, c = v3.add(r.p[e.i], Q.rot(r.q[e.i], e.o)); d.drb = [c[0], c[1], c[2], e.r]; d.drbV = v3.mul(e.n, e.a * k); }
  solve(dt) {
    const d = this.dc, s = this.sta, r = this.rig; if (this.scaleK !== 1) r.scale = this.sc * this.scaleK; else r.scale = this.sc; const dk = s.frz || s.stone ? 0 : dt, B = this.beden, O = B.step(dk); r.dus = B.dus; r.solve(O, { x: this.x, y: B.dus ? 0 : this.y, z: this.z, face: this.face, yaw: this.yaw - this.face * B.yaw, t: this.g.t / 60, wind: this.g.wind || 1 }, dk); this.ucT(); this.izT(); d.mirror = r.mirror; d.hide = this.hide; d.expr = this.expr; this.stoneK = lerp(this.stoneK || 0, s.stone ? 1 : 0, .16); this.frzK = lerp(this.frzK || 0, s.frz ? 1 : 0, .2);
    let A = [0, 0, 0, 0]; if (this.tint) A = this.tint.slice(); if (s.poison > 0) A = [.2, .9, .2, .16 + .08 * Math.sin(this.g.t * .3)]; if (s.slow > 0) A = [.45, .7, 1.4, .3]; if (this.inv > 0 && this.st === 'up') A = [1, 1, 1, .12 + .1 * Math.sin(this.g.t)]; if (this.flash > .02) { A = [...(this.flashC || [3, 3, 3]), Math.min(.72, this.flash)]; this.flash *= .66; } if (this.ghost) A = [.05, .05, .08, this.ghost]; d.fxA = A; d.fxB = [this.stoneK > .02 ? this.stoneK : 0, this.frzK > .02 ? this.frzK : 0, (this.buffT > 0 ? .8 + .4 * Math.sin(this.g.t * .2) : 0) + (this.meter >= USTA ? .3 : this.meter >= BAR && !this.yetCd ? .12 : 0) + (this.rim || 0), d.fxB[3]]; this.trT();
  }
}

// kamera kesmesi yoksa iki adımın kamerası arasında yumuşak geç
function kamAra(S, a, b, k) { if (!b) return; if (!a || k >= 1 || v3.dist(a.eye, b.eye) > .8 || v3.dist(a.at, b.at) > .8) { S.cam = b; return; } S.cam = { eye: v3.lerp(a.eye, b.eye, k), at: v3.lerp(a.at, b.at, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll || 0, b.roll || 0, k) }; }

class Match {
  constructor(S, o) { if (S.mac) S.mac.clearMeshes(); S.mac = this; // o:{p1,p2,stage,mode,cpu:[lv|0,lv|0],rounds,ui}
    this.S = S; this.o = o; this.env0 = S.env; this.isikN = S.env.lights.length; this.ui = o.ui || (() => { }); this.t = 0; this.ents = []; this.meshes = []; this.stop = 0; this.frz = 0; this.rate = 1; this.f = []; this.f[0] = new Fighter(this, o.p1, 0); this.f[1] = new Fighter(this, o.p2, 1, o.p1 === o.p2); this.ai = [0, 1].map(i => o.cpu[i] ? new AI(this.f[i], o.cpu[i]) : null); this.round = 1; this.need = o.rounds || 2; this.sh = 0; this.cam = null; this.time = 99 * 60; this.post = S.post; this.wind = STAGES[o.stage].env.storm ? 5 : 1.2; this.roof = { carsi: 3.1, yerebatan: 2.8 }[o.stage] || 99; this.phase = 'intro'; this.pt = 0; this.camS = { eye: [0, 1.6, 9], at: [0, 1.1, 0], fov: 36 }; S.thunder = () => SFX.play('thunder'); FX.clear(); FX.ambient(STAGES[o.stage].amb); FX.dustC = STAGES[o.stage].env.snow ? [.85, .88, .95] : STAGES[o.stage].env.water ? [.5, .52, .55] : [.52, .46, .42]; this.inputs = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; this.startRound(o.mode === 'train');
  }
  ev(k, d) { this.ui(k, d); }
  startRound(quick) { this.ents.forEach(e => e.dead = 1); this.ents = []; this.clearMeshes(); this.cine = null; this.cam = null; this.time = (this.o.time || 99) * 60; this.rate = 1; this.f[0].reset(-1.35, 1); this.f[1].reset(1.35, -1); if (this.o.mode === 'train') this.f.forEach(f => f.meter = 200); this.phase = quick ? 'ready' : this.round === 1 && !this.o.noIntro ? 'intro' : 'ready'; this.pt = 0; this.over = false; if (this.phase === 'intro') for (const f of this.f) this.intro(f); this.ev('round', this.round); }
  intro(f) { f.set('intro'); f.A = null; const I = f.d.intro; if (I) { f.scr = I(f, f.opp, this); f.wait = 0; } else f.an([[20, 'proud', 'out'], [80, 'proud'], [100, 0]]); }
  mesh(m) { this.S.world.push(m); this.meshes.push(m); return m; }
  unmesh(m) { const i = this.S.world.indexOf(m); if (i >= 0) this.S.world.splice(i, 1); const j = this.meshes.indexOf(m); if (j >= 0) this.meshes.splice(j, 1); }
  clearMeshes() { for (const m of this.meshes.slice()) this.unmesh(m); }
  shake(a) { this.sh = Math.min(.5, Math.max(this.sh, a)); }
  // ---- isabet ----
  strike(a, d, h, pos) {
    if (this.phase !== 'fight' || d.hurt() === null && !h.cine) return 0; const lvl = h.lvl ?? 1, dir = h.dir || Math.sign(d.x - a.x) || a.face; if (h.proj && d.refl > 0 && h.ent) { const e = h.ent; e.own = d; e.vx *= -1.25; e.face *= -1; e.age = 0; if (e.home) e.home = 0; FX.ring(e.x, e.y, .2, .9, [.6, 1.4, 2.4], 16); SFX.play('reflect'); this.ev('text', { x: d.x, y: 2, s: 'GERİ DÖNDÜ', c: '#8fe0ff' }); return 0; } if (d.ctr && !h.unb && !(h.proj && !d.ctr.proj)) { const c = d.ctr; d.ctr = null; this.stop = 12; SFX.play('counter'); c(a, h); return 'ctr'; }
    // blok
    if (!h.unb && d.canBlock() && d.back && !(h.low && d.in.y >= 0) && !(h.over && d.in.y < 0)) {
      const perf = d.backT <= 7; d.set('block'); d.lowB = d.in.y < 0; d.stunT = perf ? 5 : h.bs ?? BSTUN[lvl]; d.vx = dir * (perf ? .02 : .06 + lvl * .025); if (!h.proj) a.vx -= dir * (perf ? .1 : .045); const chip = h.sp || h.proj ? Math.max(1, Math.round((h.dmg || 0) * .12)) : 0; if (chip && !perf) d.hp = Math.max(1, d.hp - chip); a.gain(3); d.gain(perf ? 14 : 2); this.stop = perf ? 13 : HSTOP[lvl] * .7 | 0; FX.block(pos[0], pos[1], pos[2], dir, perf ? [1.6, 1.4, .4] : undefined); if (perf) { d.flash = .8; d.flashC = [2.4, 2.2, 1.2]; FX.ring(pos[0], pos[1], .2, 1.4, [2, 1.8, .7], 20); this.ev('text', { x: d.x, y: 2 * d.sc, s: 'TAM BLOK', c: '#ffc21a' }); SFX.play('perfect'); } else SFX.play('block'); d.beden.darbe(dir, pos[1] - d.y, lvl, 1); if (!h.proj && a.mv) a.beden.tepki(a.mv.T ? a.mv.T.limb : 'handR', lvl, 1); return 'block';
    }
    return this.hurtBy(a, d, h, pos, dir);
  }
  // darbenin yönü [ileri, yukarı, yan]
  yon3(a, h, dir) { let v = h.yon; if (!v) { if (h.ent) v = [h.ent.vx * dir, h.ent.vy, h.ent.vz]; else if (a.mv && a.mv.slot && a.ucV) v = [a.ucV[0] * dir, a.ucV[1], a.ucV[2]]; else if (h.launch) v = [Math.abs(h.launch[0]) || .05, h.launch[1] * .7, 0]; else v = [1, 0, 0]; } v = [Math.max(v[0], .015), v[1], v[2]]; const l = v3.len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  // kameranın yayı: darbe yönünde itilir, yaklaşır, yerine döner
  tekme(v, dir, k) { const K = this.kam || (this.kam = { p: [0, 0, 0, 0], v: [0, 0, 0, 0] }); K.v[0] += dir * v[0] * k; K.v[1] += v[1] * k * .7; K.v[2] += k * 1.5; K.v[3] -= dir * k * .3; }
  hurtBy(a, d, h, pos, dir) {
    dir = dir || Math.sign(d.x - a.x) || a.face; const v = this.yon3(a, h, dir); const lvl = h.lvl ?? 1; const cnt = d.st === 'atk' && d.mv && !h.thr && !h.cine && (d.mv.slot ? d.t < d.mv.su + 2 : d.t < 16); const inC = ['hit', 'launch', 'held', 'stun', 'cine'].includes(d.st) && a.combo > 0; a.combo = inC ? a.combo + 1 : 1; if (!inC) a.cdmg = 0; let k = SCALE_DMG[Math.min(a.combo, SCALE_DMG.length - 1)]; if (h.sup) k = Math.max(k, .55); if (h.raw) k = 1; let dmg = Math.max(1, Math.round((h.dmg || 0) * k * a.pow * (a.d.atk || 1) * (this.o.dmgK ? this.o.dmgK[a.side] : 1) * (cnt ? 1.2 : 1) / (d.d.def || 1)));
    if (d.armor > 0 && !h.thr && !h.brk && !h.cine && lvl < 3) { d.armor--; d.lastArm = this.t; d.hp = Math.max(1, d.hp - Math.round(dmg * .5)); d.flash = .7; d.flashC = [2.4, 1.4, .3]; this.stop = 8; FX.block(pos[0], pos[1], pos[2], dir, [2, 1.3, .3]); SFX.play('armor'); a.combo = 0; d.beden.darbe(dir, pos[1] - d.y, lvl, 1); return 'armor'; }
    if (this.o.mode === 'train') { if (d.hp - dmg < 1) d.hp = d.max; } d.hp -= dmg; a.cdmg += dmg; if (!h.sup) a.gain(dmg * .12 + 1); d.gain(dmg * .085); const col = h.col || a.d.col;
    if (!h.quiet) { this.stop = Math.max(this.stop, h.hs ?? HSTOP[lvl]); this.stop0 = this.stop; this.titr = [.012, .02, .032, .044][lvl]; if (lvl > 1 || cnt || h.launch) this.yv = this.yv0 = (lvl > 2 ? 11 : 7) + (cnt ? 3 : 0); const M = d.d.mat; FX.hit(pos[0], pos[1], pos[2], dir, lvl, col, v, { metal: M === 'metal' || h.weap && lvl > 1, ter: M !== 'metal' && (pos[1] - d.y > 1.25 * d.sc || d.id === 'bekir') }); d.iz(pos, v, dir, lvl); this.isik = { p: [pos[0] - dir * .25, pos[1] + .1, pos[2] + .55], r: 2.2 + lvl * .7, c: col.map(q => (q * .5 + .8) * [1.2, 2, 3.4, 6][lvl]), k: 1 }; this.tekme(v, dir, [.007, .015, .034, .06][lvl]); this.shake([.012, .03, .075, .2][lvl]); this.post.ca = Math.max(this.post.ca || 0, [0, .002, .006, .014][lvl]); if (lvl >= 2) { this.post.radial = Math.max(this.post.radial || 0, lvl > 2 ? .9 : .35); this.setC(pos); } if (lvl > 2 || (cnt && lvl > 1)) { this.imp = lvl > 2 ? 5 : 3; this.post.impC = col; this.post.inv = Math.random() < .5 ? 1 : 0; } SFX.play('hit', { l: lvl, w: h.weap, m: a.d.mat, x: pos[0] }); d.flash = [.1, .14, .2, .3][lvl]; d.flashC = [1.7, 1.45, 1.15]; } if (cnt) this.ev('text', { x: d.x, y: 2.05 * d.sc, s: 'KARŞI VURUŞ', c: '#ff5a3c' }); d.mood(2, 30); if (Math.random() < .8 || lvl > 1) d.say(d.hp <= 0 ? 'ko' : 'hurt'); this.ev('hit', { a, d, n: a.combo, dmg, cd: a.cdmg, l: lvl }); if (d.sta.frz || d.sta.stone) d.shatter(); if (h.poison) d.sta.poison = h.poison;
    if (h.hold) { if (d.hp <= 0) d.hp = 1; d.beden.darbe(dir, pos[1] - d.y, Math.min(2, lvl), 0, v); return 'hit'; }
    const KO = d.hp <= 0; if (KO) { d.hp = 0; } const kd = h.launch || d.y > .02 || d.st === 'launch' || KO; const wasL = d.st === 'launch'; const y = h.y ?? pos[1] - d.y; d.clean(); d.trOff();
    if (h.stone && !KO) { d.stun('stone', h.stone); return 'hit'; } if (h.frz && !KO && !wasL && d.ground) { d.stun('frz', h.frz); return 'hit'; } if (h.dizzy && !KO && d.ground) { d.stun('dizzy', h.dizzy); return 'hit'; }
    if (kd) { if (wasL || d.y > .02) d.jug++; d.set('launch'); d.bnc = 0; d.hardB = h.bounce || 0; const L = h.launch || [.035 + lvl * .015, KO ? .13 : .088 - d.jug * .004]; d.vx = h.launch && h.thr ? L[0] : L[0] * dir; d.vy = L[1]; if (KO && !h.launch) { d.vx = dir * .085; d.vy = .125; } if (d.ground) d.y = .012; d.faceDn = 0; d.tum = h.tumble || 0; const yk = y / d.sc, ip = wasL ? 'fly' : yk > 1.15 ? v[1] > .35 ? 'hitUp' : 'hitHi' : yk > .55 ? 'hitMd' : 'supur'; d.an([[3, poseLerp(new Float32Array(PN), d.S0, pose(POSES[ip], d.S0), wasL ? 1 : 1.2), 'out'], [9, 'fly', 'smooth'], [26, { ...POSES.fly, b: [0, -78, 0] }], [40, { ...POSES.fly, b: [0, -92, 0] }]]); if (!wasL) { d.anT(); d.anT(); } }
    else { d.set('hit'); d.stunT = (h.stun ?? STUN[lvl]) + (cnt ? 5 : 0); d.vx = dir * (h.push ?? .09); if (!h.proj && Math.abs(d.x) > WALL - .3) a.vx -= dir * .09; const cr = d.in.y < 0 && d.ground, [, vy, vz] = v, yk = y / d.sc;
      // poz yüksekliğe ve yöne göre: düz yumruk geri, kroşe yana, aparkat yukarı, tepeden vuruş aşağı
      const p = yk > 1.2 ? vy > .6 ? 'hitUp' : vy < -.5 ? 'hitDn' : vz > .3 ? 'hitHi2' : vz < -.3 ? 'hitHi3' : 'hitHi' : yk > .68 ? vy < -.62 ? 'hitDn' : vz > .4 ? 'hitMd2' : vz < -.4 ? 'hitMd3' : 'hitMd' : yk > .34 ? 'hitLo2' : 'hitLo';
      const B = cr ? pose(POSES.crouch, d.S0) : d.S0, ps = pose(POSES[p], B), ar = q => poseLerp(new Float32Array(PN), B, ps, q), g = [.72, .88, 1.06, 1.2][lvl]; d.an([[3, ar(g), 'out'], [Math.max(8, d.stunT * .42 | 0), ar(g * .8), 'smooth'], [Math.max(11, d.stunT * .74 | 0), ar(.3), 'smooth'], [d.stunT + 4, 0]], cr ? 'cr' : 0); d.anT(); d.anT(); }
    d.beden.darbe(dir, y, lvl, 0, v); if (!h.proj && a.mv) a.beden.tepki(a.mv.T ? a.mv.T.limb : 'handR', lvl);
    if (KO) this.ko(a, d, h); return 'hit';
  }
  ko(a, d, h) { if (this.over) return; this.over = true; d.expr = 3; d.exprT = 0; d.mood(3, 9999); this.phase = 'ko'; this.pt = 0; this.winner = a; this.imp = 9; this.post.impC = a.d.col; this.stop = 26; this.rate = .3; this.shake(.35); SFX.play('ko'); this.ev('ko', { a, d, perfect: a.hp >= a.max, sup: h && h.sup }); }
  setC(p) { if (!this.S.VP) return; const s = M4.pt(this.S.VP, p); this.post.cx = clamp(s[0] * .5 + .5); this.post.cy = clamp(s[1] * .5 + .5); }
  superStart(f, s) { this.frz = 58; this.frzF = f; f.an([[10, s.pose0 || 'charge', 'out'], [26, s.pose1 || 'wide', 'over'], [58, s.pose1 || 'wide']]); f.mood(1, 90); f.say('sup'); SFX.play('super'); this.ev('super', { f, s }); const F = f.face, h = f.lp('face')[1]; this.cut = { t: 58, eye: [f.x + F * 1.35, h - .12, 1.15], at: [f.x, h - .02, 0], eye2: [f.x + F * 1.75, h - .3, 1.75], fov: 34, f }; this.post.impC = f.d.col; }
  // yetenek: kısa donma, rakip görür ama kamera kesilmez
  yetStart(f, s) { this.frz = 22; this.frzF = f; f.an([[8, 'charge', 'out'], [22, 'charge']]); f.mood(1, 50); f.say('atk'); SFX.play('charge', { g: .8 }); SFX.play('whoosh', { l: 2 }); const p = f.lp('chest'); FX.ring(p[0], p[1], .2, 1.9, f.d.col.map(v => v * 1.3), 20); this.ev('yetenek', { f, s }); }
  // ---- kamera ----
  shot(eye, at, fov, sp = .12, t = 60) { this.cam = { eye, at, fov, sp, t }; }
  camT() {
    const S = this.S, [a, b] = this.f, C = this.camS, asp = S.asp || 1.78, wd = clamp(1.78 / asp, 1, 1.75); let e, at, fv = 36, sp = .11; const d = Math.abs(a.x - b.x), my = Math.max(a.y, b.y), mx = clamp((a.x + b.x) / 2, -WALL + 2.5, WALL - 2.5);
    if (this.cut) { const c = this.cut, k = EASE.out(1 - c.t / 58); e = v3.lerp(c.eye, c.eye2, k); at = c.at; fv = c.fov * (1 + (wd - 1) * .5); sp = 1; if (--c.t <= 0) this.cut = null; }
    else if (this.cam) { const c = this.cam, E = typeof c.eye === 'function' ? c.eye() : c.eye, A = typeof c.at === 'function' ? c.at() : c.at; e = E; at = A; fv = c.fov * (1 + (wd - 1) * .6); sp = c.sp; if (--c.t <= 0) this.cam = null; }
    else if (this.phase === 'intro') { const T = 150, w = this.pt < T ? 0 : 1, f = this.f[w], k = ((this.pt - w * T) / T); const F = f.face; e = [f.x + F * lerp(2.1, 1.5, k), lerp(.75, 1.35, k), lerp(2.6, 3.0, k)]; at = [f.x + F * .12, lerp(1.0, 1.25, k) * f.sc, 0]; fv = 38 * (1 + (wd - 1) * .5); sp = this.pt % T < 2 ? 1 : .2; }
    else if (this.phase === 'win' || this.phase === 'end') { const f = this.winner || a, F = f.face, k = clamp(this.pt / 160); e = [f.x + F * lerp(1.9, 1.2, k), lerp(.9, 1.3, k), lerp(3.4, 2.7, k)]; at = [f.x, 1.12 * f.sc, 0]; fv = 38 * (1 + (wd - 1) * .5); sp = .06; }
    else { const z = lerp(5.1, 7.3, sstep(1.7, 5.4, d)) * wd; e = [mx, 1.28 + my * .34 + (wd - 1) * .5, z]; at = [mx, 1.02 + my * .42, 0]; if (this.phase === 'ko') { const w = this.over && this.winner ? this.winner.opp : a; e = [lerp(mx, w.x, .5) + .9 * Math.sin(this.pt * .012), 1.0, lerp(z, 4.0, .8)]; at = [lerp(mx, w.x, .6), .9 + my * .4, 0]; sp = .08; } }
    for (let i = 0; i < 3; i++) { C.eye[i] = lerp(C.eye[i], e[i], sp); C.at[i] = lerp(C.at[i], at[i], sp); } C.fov = lerp(C.fov, fv, sp); const q = this.sh * (typeof Ayar === 'undefined' ? 1 : Ayar.sars), t = this.t; this.oxs = lerp(this.oxs || 0, this.ox || 0, .06); this.oys = lerp(this.oys || 0, this.oy || 0, .2); const storm = STAGES[this.o.stage].env.storm, K = this.kam || (this.kam = { p: [0, 0, 0, 0], v: [0, 0, 0, 0] }), as = typeof Ayar === 'undefined' ? 1 : Ayar.sars; for (let i = 0; i < 4; i++) { K.v[i] += -K.p[i] * .16 - K.v[i] * .34; K.p[i] += K.v[i]; } const kp = K.p.map(z => z * as); this.c0 = this.c1; this.c1 = S.cam = { eye: [C.eye[0] + kp[0] * .8 + this.oxs + (Math.random() - .5) * q * .5 + Math.sin(t * .011) * .03, C.eye[1] + this.oys * .55 + (Math.random() - .5) * q * .5 + Math.sin(t * .017) * .02, C.eye[2]], at: [C.at[0] + kp[0] + this.oxs + (Math.random() - .5) * q * .4, C.at[1] + kp[1] + this.oys * .55 + (Math.random() - .5) * q * .4, C.at[2]], fov: C.fov * (1 - clamp(kp[2] * .9, -.03, .1)), roll: (Math.random() - .5) * q * .03 + kp[3] * .5 + (storm ? Math.sin(t * .009) * .022 : 0) }; this.sh *= .88; if (this.sh < .003) this.sh = 0; S.shX = mx;
  }
  // ---- adım ----
  tick(dr = true) {
    const [a, b] = this.f, P = this.post; this.t++; for (const m of this.meshes) m.w0 = m.world; P.ca = (P.ca || 0) * .86; P.radial = (P.radial || 0) * .85; if (P.radial < .02) P.radial = 0; P.impact = this.imp > 0 ? 1 : 0; if (this.imp > 0) this.imp--; P.flash = (P.flash || 0) * .8; if (this.isik && (this.isik.k *= this.stop > 6 ? .9 : .72) < .04) this.isik = null; P.lines = lerp(P.lines || 0, this.frz > 0 ? .6 : this.cineL ? .14 : 0, .2); P.sat = lerp(P.sat ?? 1, this.phase === 'ko' && this.pt < 70 ? .35 : 1, .1); P.exp = lerp(P.exp ?? 1, this.frz > 4 ? .5 : this.dark || 1, .16);
    for (let i = 0; i < 2; i++) { const f = this.f[i]; let inp = this.inputs[i]; if (this.ai[i] && this.phase === 'fight') inp = this.ai[i].think(); if (this.phase !== 'fight' && this.phase !== 'free') inp = { x: 0, y: 0 }; f.read(inp); }
    if (this.frz > 0) { this.frz--; const f = this.frzF; f.anT(); if (this.t % 2 === 0) { const p = f.lp('chest'); FX.aura(p[0], p[1], 0, 1.0, f.d.col.map(v => v * 1.6), 16); FX.add({ x: f.x + rnd(-.8, .8), y: rnd(0, .4), z: rnd(-.4, .4), vy: rnd(.03, .07), s0: .05, s1: .01, c: f.d.col.map(v => v * 2.5), t: 0, life: 30 }); } }
    else if (this.stop > 0) { this.stop--; const s0 = Math.max(this.stop0 || 1, this.stop), u = (this.titr || .018) * Math.pow(this.stop / s0, .7); for (const f of this.f) if (f.st === 'hit' || f.st === 'launch') f.jx = (this.stop >> 1 & 1 ? 1 : -1) * u; }
    else {
      if (this.yv > 0) { this.yv--; if (this.phase === 'fight') this.rate = this.yv > 0 ? lerp(1, .42, this.yv / this.yv0) : 1; } this.stop0 = 0; this.pt++; for (const f of this.f) f.jx = 0; for (const f of this.f) if (!(f.sta.slow > 0 && this.t % 2)) f.tick(); else f.sta.slow--;
      for (const e of this.ents) e.tick(); this.ents = this.ents.filter(e => !e.dead); this.push(); this.phaseT();
    }
    for (const f of this.f) { if (f.jx) f.x += f.jx; f.solve(this.frz > 0 && f !== this.frzF ? 0 : 1); if (f.jx) f.x -= f.jx; } FX.tick(); this.camT(); if (dr) this.draw();
  }
  push() { const [a, b] = this.f; const ok = f => !['held', 'cine', 'down', 'ko', 'launch'].includes(f.st) && !f.noPush && !f.hide; if (ok(a) && ok(b) && Math.abs(a.y - b.y) < 1.15) { const m = .3 * (a.sc + b.sc), d = b.x - a.x, ad = Math.abs(d); if (ad < m) { const s = d === 0 ? a.face : Math.sign(d), k = (m - ad) / 2 * .6; a.x -= s * k; b.x += s * k; if (Math.abs(b.x) >= WALL) a.x = b.x - s * m; if (Math.abs(a.x) >= WALL) b.x = a.x + s * m; } } const D = 6.2; if (Math.abs(a.x - b.x) > D && a.st !== 'cine' && b.st !== 'cine') { const s = Math.sign(b.x - a.x), e = (Math.abs(a.x - b.x) - D); if (a.vx * s < 0) a.x += s * e; else if (b.vx * s > 0) b.x -= s * e; else { a.x += s * e / 2; b.x -= s * e / 2; } } for (const f of this.f) f.x = clamp(f.x, -WALL, WALL); }
  phaseT() {
    const [a, b] = this.f, t = this.pt; switch (this.phase) {
      case 'intro': if (t === 1) this.ev('introF', a); if (t === 150) this.ev('introF', b); if (t >= 300 || this.skip) { this.skip = 0; this.f.forEach(f => { f.scr = null; f.clean(); f.set('idle'); f.A = null; }); this.phase = 'ready'; this.pt = 0; this.ev('introEnd'); } break;
      case 'ready': if (t === 2) this.ev('ready', this.round); if (t === 1) this.f.forEach(f => f.free()); if (t === 78) this.ev('fight'); if (t >= 84) { this.phase = 'fight'; this.pt = 0; } break;
      case 'fight': if (this.o.mode !== 'train') { this.time--; if (this.time <= 0) { this.time = 0; this.timeUp(); } } else for (const f of this.f) { f.yetCd = Math.max(0, f.yetCd - 3); if (f.st === 'idle' && f.opp.combo === 0 && f.t > 40) { f.hp = Math.min(f.max, f.hp + 12); f.meter = Math.min(200, f.meter + 2); } } break;
      case 'ko': if (t === 26) this.rate = .55; if (t === 46) this.rate = 1; if (t >= 96 && (this.winner ? this.winner.ground && ['idle', 'win'].includes(this.winner.st) : 1) || t > 260) this.finish(); break;
      case 'win': if (t >= 200 || (this.skip && t > 40)) { this.skip = 0; this.next(); } break;
    }
  }
  timeUp() { const [a, b] = this.f; const ra = a.hp / a.max, rb = b.hp / b.max; this.over = true; this.winner = ra === rb ? null : ra > rb ? a : b; this.phase = 'ko'; this.pt = 30; this.rate = 1; this.ev('time'); SFX.play('gong'); if (this.winner) { const l = this.winner.opp; l.clean(); l.set('cine'); l.an([[20, 'kneel']]); } }
  finish() { const w = this.winner; this.phase = 'win'; this.pt = 0; if (w) { w.wins++; w.clean(); w.set('win'); w.face = w.opp.x > w.x ? 1 : -1; w.mood(0, 1); if (w.d.win) w.scr = w.d.win(w, w.opp, this); else w.an([[20, 'proud', 'over']]); w.say('win'); } else this.f.forEach(f => f.wins++); this.ev('roundEnd', { w, wins: this.f.map(f => f.wins) }); }
  next() { const [a, b] = this.f; if (a.wins >= this.need || b.wins >= this.need) { if (this.phase !== 'end') { this.phase = 'end'; this.ev('end', { w: a.wins > b.wins ? 0 : b.wins > a.wins ? 1 : -1 }); } return; } this.round++; const m = this.f.map(f => f.meter); this.startRound(); this.f.forEach((f, i) => f.meter = m[i]); }
  // k: son iki hesap adımının neresindeyiz; ekran hızlıysa ya da ağır çekimdeyse aradaki görüntü çizilir
  draw(k = 1) {
    const S = this.S, c = this.f.map((f, i) => { const w = f.dc.world = f.rig.ara(k), u = this.duz && this.duz[i]; if (u) { w[12] += u[0]; w[13] += u[1]; } return f.dc; }); // duz: çevrimiçinde düzeltilen konuma yumuşak geçiş (ag.js)
     for (const e of this.ents) { const d = e.draw(k); if (d) c.push(d); } S.chars = c.concat(S.stageChars || []); S.blobs = this.f.flatMap(f => [f.dc.world[12], f.z, f.hide ? 0 : clamp(1 - f.y * .4, .15, 1), 0]); kamAra(S, this.c0, this.c1, k); { const l = this.isik; S.vurI = l ? { p: l.p, r: l.r, c: l.c.map(q => q * l.k) } : null; } for (const m of this.meshes) m.wr = k < 1 && m.w0 && m.w0 !== m.world && Math.abs(m.w0[12] - m.world[12]) < 1.6 && Math.abs(m.w0[13] - m.world[13]) < 1.6 ? m.world.map((v, i) => m.w0[i] + (v - m.w0[i]) * k) : null; const z = (this.t - 1 + k) / 60, dz = clamp(z - (this.zs ?? z - 1 / 60), 0, .1); this.zs = z; S.time = z; Stage.update(z, dz); S.partN = FX.write(z, S.cam, 1 - k); S.partBuf = FX.buf; S.trails = FX.drawTrails(k);
  }
}

// ---- yapay zekâ ----
class AI {
  constructor(f, lv) { this.f = f; this.lv = lv; this.plan = null; this.cd = 0; this.i = { x: 0, y: 0 }; this.q = []; }
  think() {
    const f = this.f, o = f.opp, g = f.g, L = this.lv, d = f.dist, F = f.face, i = { x: 0, y: 0 }, R = Math.random; const toF = o.x > f.x ? 1 : -1; if (this.pulse) { this.pulse = 0; return i; } const tap = (b, x = 0, y = 0) => { i[b] = 1; i.x = x * toF; i.y = y; this.pulse = 1; return i; };
    if (this.dummy) return i;
    const react = [.12, .3, .5, .72, .9][L - 1] ?? .5, inc = g.ents.find(e => e.own === o && e.hit && !e.dead && Math.sign(f.x - e.x) === Math.sign(e.vx || 1) && Math.abs(e.x - f.x) < 1.7), atk = o.st === 'atk' && o.mv && !o.con && d < (o.mv.slot ? 1.9 : 3) && (o.mv.slot ? o.t < o.mv.su + o.mv.ac : o.t < 40);
    if (atk || inc) { const key = atk ? o.mv : inc; if (this.seen !== key) { this.seen = key; this.dec = R() < react ? (R() < .12 && f.ground ? 'jump' : 'block') : 'no'; if (atk && o.mv.thr) this.dec = R() < react * .7 ? 'tech' : 'no'; } if (this.dec === 'block' && f.ground) { const low = o.mv && o.mv.slot && (o.mv.N.low || o.mv.T.low), ov = o.mv && o.mv.slot && o.mv.N.over; i.x = -toF; i.y = low ? -1 : ov ? 0 : (g.t >> 5) % 3 === 0 ? -1 : 0; if (atk && f.st === 'block' && f.stunT <= 0 && o.t > 20 && R() < .1 * L) return tap('J'); return i; } if (this.dec === 'jump' && f.st !== 'air') { i.y = 1; i.x = toF; this.dec = 'no'; return i; } if (this.dec === 'tech') { this.dec = 'no'; return tap('U'); } }
    if (f.st === 'atk' && f.con) { if (this.did !== f.mv) { this.did = f.mv; const s = f.mv.slot, go = R() < .25 + L * .16; if (go && s) { if (L > 2 && f.con === 'hit' && s !== 'ck' && !f.mv.air && this.ustaMi(d) && R() < .22 + .1 * L) return tap('O'); if (s === 'j1' || s === 'j2') return R() < .75 ? tap('J') : R() < .5 ? tap('L') : tap('K', 0, -1); if (s === 'j3' || s === 'l') return R() < .45 ? tap('K', 0, -1) : R() < .6 ? tap('K') : this.spec(tap, d); if (s === 'cj') return tap('L', 0, -1); if (s === 'ck' && f.con === 'hit' && L > 2) { i.y = 1; i.x = toF; return i; } if (s === 'aj' || s === 'al') return tap('K'); if (s === 'k' || s === 'cl' || s === 'ck') return R() < .8 ? this.spec(tap, d) : i; } } return i; }
    if (f.st === 'air') { if (d < 1.5 && Math.abs(o.y - f.y) < 1.2 && f.t > 4 && R() < .12 + L * .05) return tap(o.y > .2 ? 'J' : R() < .5 ? 'K' : 'L'); return i; }
    if (!['idle', 'walk', 'crouch'].includes(f.st)) return i;
    if (this.cd > 0) { this.cd--; return this.i.b ? tap(this.i.b) : this.i; } this.i = { x: 0, y: 0 }; const hold = (x, y, n) => { this.i = { x: x * toF, y }; this.cd = n; return this.i; }; const lazy = [.62, .4, .24, .12, .04][L - 1] ?? .2; if (R() < lazy) return hold(R() < .5 ? 0 : R() < .7 ? 1 : -1, 0, 10 + R() * 22 | 0);
    if (o.st === 'down' || o.st === 'up') return d > 1.6 ? hold(1, 0, 6) : R() < .3 ? hold(-1, 0, 10) : hold(0, 0, 6); if (o.y > .5 && d < 1.7 && o.vy < .05 && R() < react) return R() < .5 ? tap('K', 0, -1) : tap('I', 0, -1); if (this.ustaMi(d) && R() < .02 * L) return tap('O');
    const stunned = o.st === 'stun'; if (stunned) return d > 1.1 ? hold(1, 0, 4) : tap(R() < .5 ? 'K' : 'J', 0, R() < .4 ? -1 : 0);
    if (d < 1.15) { const r = R(); if (r < .14) return tap('U'); if (r < .5) return tap('J'); if (r < .62) return tap('L', 0, -1); if (r < .74) return tap('K', R() < .3 ? 1 : 0); if (r < .84) return this.spec(tap, d); return hold(-1, 0, 8); }
    if (d < 2) { const r = R(); if (r < .25) return tap('L'); if (r < .38) return tap('K'); if (r < .55) return this.spec(tap, d); if (r < .7) return hold(1, 0, 8); if (r < .8) return hold(1, 1, 3); if (r < .9) return hold(-1, 0, 10); return hold(0, -1, 8); }
    const r = R(); if (r < .3 + L * .03) return this.spec(tap, d); if (r < .45 && d > 2.4 && f.st !== 'dash') { f.dashT = 1; f.dashAt = g.t; return hold(1, 0, 2); } if (r < .56) return hold(1, 1, 3); if (r < .9) return hold(1, 0, 12 + R() * 12 | 0); return hold(-1, 0, 10);
  }
  // iki bölüm doluysa usta vuruşu; tek bölümde bazen harcar, bazen biriktirir
  ustaMi(d) { const f = this.f; if (f.meter >= USTA) return d < (f.d.super.rng || 2.2); if (f.meter < BAR || f.yetCd > 0) { this.bir = undefined; return false; } this.bir ??= Math.random() < .55; return this.bir && d < (f.d.yet ? f.d.yet.rng || 2.2 : 0); }
  spec(tap, d) { const s = this.f.d.sp, c = ['N', 'F', 'D', 'B'].filter(k => s[k] && (!s[k].can || s[k].can(this.f)) && d >= (s[k].ai ? s[k].ai[0] : 0) && d <= (s[k].ai ? s[k].ai[1] : 9)); if (!c.length) return { x: 0, y: 0 }; const w = c.map(k => s[k].ai ? s[k].ai[2] ?? 1 : 1); let r = Math.random() * w.reduce((a, b) => a + b, 0), k = c[0]; for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) { k = c[i]; break; } } return tap('I', k === 'F' ? 1 : k === 'B' ? -1 : 0, k === 'D' ? -1 : 0); }
}
