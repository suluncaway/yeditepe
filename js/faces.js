// YEDİTEPE — yüzler: her dövüşçünün gözü, kaşı, ağzı 2B tuvalde elle çizilir, 4 ifade tek dokuda durur
// ifade sırası: 0 sakin, 1 haykırış, 2 acı, 3 baygın/göz kırpma
'use strict';
const FACES = {
  selim: { iris: '#6b3d1a', brow: ['#1a110d', 13, .1], lip: '#a85a48', stub: .22, w: 1.02, h: 1 },
  nuriye: { iris: '#4a5d34', brow: ['#7b6a5c', 9, .34], lip: '#b8525a', wr: 1, w: .86, h: .74, blush: .5, frown: 1 },
  bekir: { iris: '#2f1d10', brow: null, lip: '#8a4a34', wr: .35, w: .84, h: .66, stub: .5, frown: .6, scar: 1 },
  tekir: { cat: 1, iris: '#7ed321' },
  riza: { iris: '#3f2a17', brow: ['#1c1410', 17, .16], lip: '#a35a48', stub: .75, wr: .45, w: .9, h: .74, bag: .8 },
  cemal: { iris: '#5a3a1a', brow: ['#24160d', 14, -.22], lip: '#b0604e', w: 1, h: .95, blush: .4, stub: .12 },
  medusa: { iris: '#f4e04d', glow: 1, slit: 1, brow: ['#1d4a38', 7, .3], lip: '#1d6b50', lipF: 1, lash: 1, w: 1.16, h: .96, tilt: 7, shade: '#0f5a42' },
  karaca: { iris: '#3a5a78', brow: null, lip: '#96543e', w: .92, h: .74, wr: .3, stub: .4, frown: .8 },
  defne: { iris: '#2f9c94', brow: ['#6b2a12', 8, .04], lip: '#c4555a', lipF: .8, lash: 1, w: 1.18, h: 1.26, blush: .55, freck: 1 },
  idris: { iris: '#3f7fa8', brow: null, lip: '#a85848', w: .84, h: .7, wr: .9, bag: .7, blush: .6 },
  nefes: { iris: '#4a3520', brow: ['#332a24', 10, -.06], lip: '#a3604c', w: 1, h: .74, wr: .25, kohl: 1 },
  leyla: { iris: '#7a3fd0', brow: ['#1a1220', 9, .22], lip: '#d01f6e', lipF: 1, lash: 1.2, w: 1.18, h: 1.14, tilt: 5, shade: '#7a1a5c', kohl: 1, star: 1 },
  metro: { led: 1 },
  piksel: { ink: 1 },
  mercan: { iris: '#5a7a3a', brow: ['#5a2412', 9, .08], lip: '#c4584e', lipF: .8, lash: 1, w: 1.14, h: 1.14, blush: .45, freck: 1, frown: .4 },
  kazim: { iris: '#4f7f95', brow: null, lip: '#a4604a', wr: .9, w: .92, h: .76, bag: .5, blush: .25 },
  cihan: { iris: '#4a2c14', brow: ['#160f10', 11, .14], lip: '#8f3a3c', lipF: .8, lash: .9, w: 1.1, h: .98, frown: .6, scar: 1 },
  nizam: { iris: '#b8860b', brow: null, lip: '#b8363e', lipF: .6, w: 1.06, h: 1, kohl: 1, tilt: 6, wr: .25, blush: .3 },
  vedat: { iris: '#3a2a18', brow: ['#231a16', 14, .06], lip: '#94523e', stub: .5, w: .9, h: .74, wr: .3 },
  fikret: { iris: '#5b6f7f', brow: null, lip: '#a85a4a', wr: 1, w: .86, h: .7, bag: 1, blush: .7 },
  hurrem: { iris: '#2f8f6a', brow: ['#8a2f12', 7, .14], lip: '#c22a3e', lipF: 1, lash: 1.1, w: 1.16, h: 1.06, tilt: 5, kohl: 1, blush: .4, shade: '#b5651d' },
  tren: { ray: 1 },
  // seyirciler
  q0: { iris: '#3a2414', brow: ['#1c1512', 13, .06], lip: '#a05a46', stub: .5, w: 1, h: .92 },
  q1: { iris: '#4a3a1e', brow: ['#4a2814', 8, .05], lip: '#c4505e', lipF: .8, lash: 1, w: 1.12, h: 1.12, blush: .4 },
  q2: { iris: '#4f6a78', brow: ['#8d8a86', 13, .12], lip: '#a0604c', wr: .9, bag: .6, stub: .3, w: .88, h: .74 },
  q3: { iris: '#3a2414', brow: ['#2a1a12', 8, .02], lip: '#b8485a', lipF: .7, lash: .9, w: 1.12, h: 1.08, blush: .4 },
  q4: { iris: '#2f1d10', brow: ['#120d0a', 14, .1], lip: '#96523e', stub: .7, w: .98, h: .88 },
};
const Faces = {
  make(id) {
    const o = FACES[id]; if (!o) return null; const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const g = cv.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let e = 0; e < 4; e++) { g.save(); g.beginPath(); g.rect(e * 512, 0, 512, 512); g.clip(); g.translate(e * 512, 0); if (o.led) this.led(g, e); else if (o.ray) this.ray(g, e); else if (o.ink) this.ink(g, e); else if (o.cat) this.cat(g, e, o); else this.human(g, e, o); g.restore(); }
    return cv;
  },
  human(g, e, o) {
    const X = x => 256 + x * 2560, Y = y => 256 - (y - .098) * 2560, soft = (x, y, rx, ry, col, a) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * 2560, ry * 2560); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    const line = (pts, w, col, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); if (pts.length === 4) g.lineTo(X(pts[2]), Y(pts[3])); else g.quadraticCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5])); g.stroke(); g.restore(); };
    if (o.blush) for (const s of [-1, 1]) soft(s * .05, .09, .022, .016, '#d4503a', o.blush * .5);
    if (o.stub) { const r = rngSeed(7); g.fillStyle = '#1e1613'; for (let i = 0; i < 3200; i++) { const x = (r() - .5) * .13, y = .012 + r() * .075; const d = Math.hypot(x / .062, (y - .045) / .04); if (d > 1.15 || (Math.abs(x) < .026 && Math.abs(y - .06) < .011)) continue; if (y > .074 && Math.abs(x) < .045) continue; g.globalAlpha = o.stub * .42 * r(); g.fillRect(X(x), Y(y), 2.2, 2.2); } g.globalAlpha = 1; soft(0, .035, .055, .036, '#241a18', o.stub * .4); }
    if (o.freck) { const r = rngSeed(3); g.fillStyle = '#a5552e'; for (let i = 0; i < 42; i++) { g.globalAlpha = .28 + r() * .3; g.beginPath(); const x = (r() - .5) * .092; g.arc(X(x), Y(.093 + r() * .018 - Math.abs(x) * .05), 1.6 + r() * 2, 0, 7); g.fill(); } g.globalAlpha = 1; }
    // burun gölgesi
    soft(0, .0815, .017, .006, '#3a1408', .5); for (const s of [-1, 1]) soft(s * .0075, .083, .0045, .003, '#1c0804', .75);
    for (const s of [-1, 1]) {
      soft(s * .031, .1195, .027, .02, o.shade || '#5a2a1c', o.shade ? .85 : .42); if (o.bag) line([s * .017, .1045, s * .032, .0985, s * .046, .106], 4, '#5a2a1c', .45 * o.bag);
      if (o.wr) { line([s * .02, .083, s * .032, .074, s * .036, .058], 4.5, '#5f2d1c', .55 * o.wr); for (let i = 0; i < 3; i++) line([s * .053, .118 - i * .0035, s * .06, .1185 - i * .006, s * .066, .121 - i * .009], 3, '#5f2d1c', .5 * o.wr); line([s * .016, .1045, s * .031, .099, s * .046, .105], 3.5, '#5f2d1c', .5 * o.wr); }
      if (o.frown || e === 1) line([s * .0055, .134, s * .008, .141, s * .006, .149], 4.5, '#4a2015', .55 * (o.frown || .7));
      this.eye(g, X(s * .0315), Y(.1175), s, e, o);
      if (o.brow) { const [c, w, an] = o.brow, a = (an + (e === 1 ? .28 : e === 2 ? -.22 : e === 3 ? -.15 : 0)), y0 = .1375 - a * .012 - (e === 1 ? .002 : 0), y1 = .1385 + a * .024; g.save(); g.fillStyle = c; g.beginPath(); const x0 = s * .012, x1 = s * .056, ww = w / 2560; g.moveTo(X(x0), Y(y0 + ww * .35)); g.quadraticCurveTo(X(s * .034), Y((y0 + y1) / 2 + .0075 + ww * .5), X(x1), Y(y1 - .001)); g.quadraticCurveTo(X(s * .034), Y((y0 + y1) / 2 + .0035 - ww * .55), X(x0), Y(y0 - ww * .6)); g.closePath(); g.fill(); g.restore(); }
    }
    if (o.wr) for (let i = 0; i < 2; i++) line([-.032, .156 + i * .008, 0, .1595 + i * .008, .032, .156 + i * .008], 3.5, '#5f2d1c', .4 * o.wr);
    if (o.scar) { line([.028, .15, .036, .128, .05, .098], 6, '#e8b08c', .8); line([.0295, .15, .0375, .128, .0515, .098], 3, '#6a2f1c', .6); }
    // ağız
    const lip = o.lip; const m = (w, h, cy, teeth) => { g.save(); g.beginPath(); g.moveTo(X(-w), Y(cy)); g.quadraticCurveTo(X(0), Y(cy + h * .75), X(w), Y(cy)); g.quadraticCurveTo(X(w * .55), Y(cy - h * 1.35), X(0), Y(cy - h * 1.35)); g.quadraticCurveTo(X(-w * .55), Y(cy - h * 1.35), X(-w), Y(cy)); g.closePath(); g.fillStyle = '#2a0708'; g.fill(); g.lineWidth = o.lipF ? 11 : 7; g.strokeStyle = lip; g.stroke(); g.clip(); g.fillStyle = '#fbf6ea'; if (teeth === 1) { g.fillRect(X(-w), Y(cy + h * .6), w * 5120, h * 1100); g.fillStyle = '#c9434a'; g.beginPath(); g.ellipse(X(0), Y(cy - h * 1.35), w * 1700, h * 1300, 0, 0, 7); g.fill(); } else { g.fillRect(0, Y(cy + h), 512, h * 6000); g.strokeStyle = '#6b4a40'; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(X(i * w / 4.4), Y(cy + h)); g.lineTo(X(i * w / 4.4), Y(cy - h * 1.4)); g.stroke(); } g.beginPath(); g.moveTo(X(-w), Y(cy - h * .25)); g.lineTo(X(w), Y(cy - h * .25)); g.stroke(); } g.restore(); };
    if (e === 0) { if (o.lipF) { g.save(); g.fillStyle = lip; g.globalAlpha = .92; g.beginPath(); g.moveTo(X(-.02), Y(.0605)); g.quadraticCurveTo(X(-.007), Y(.0695), X(0), Y(.0665)); g.quadraticCurveTo(X(.007), Y(.0695), X(.02), Y(.0605)); g.quadraticCurveTo(X(0), Y(.0475), X(-.02), Y(.0605)); g.fill(); g.restore(); soft(.002, .0555, .008, .003, '#ffffff', .4); } line([-.02, .0608, 0, .0585, .021, .0622], 5, '#3a1410', .95); if (!o.lipF) { line([-.013, .0535, 0, .0505, .013, .0535], 8, lip, .4); } }
    if (e === 1) m(.024, .0145, .066, 1); if (e === 2) m(.0235, .0075, .0625, 2); if (e === 3) m(.0125, .0065, .06, 1);
    if (o.star) { g.save(); g.translate(X(-.052), Y(.1)); g.fillStyle = '#d01f6e'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = i * .628 - 1.57; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
  },
  eye(g, cx, cy, s, e, o) {
    const w = 41 * (o.w || 1), h0 = 20 * (o.h || 1), tilt = (o.tilt || 2.5); g.save(); g.translate(cx, cy); g.scale(s, 1); // +x = dışa doğru
    const op = e === 0 ? 1 : e === 1 ? 1.12 : e === 2 ? .34 : 0, h = h0 * op, yi = 4, yo = -tilt;
    const top = () => { g.moveTo(-w, yi); g.bezierCurveTo(-w * .55, -h * 1.25, w * .35, -h * 1.45 + yo * .4, w, yo); }, bot = () => { g.bezierCurveTo(w * .55, h * .85 + yo * .4, -w * .45, h * .95, -w, yi); };
    if (op > 0) {
      g.beginPath(); top(); bot(); g.closePath(); const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, '#b9b2ac'); q.addColorStop(.45, '#fdfaf4'); g.fillStyle = o.glow ? '#fff6b0' : q; g.fill(); g.save(); g.clip();
      const r = h0 * 1.02, iy = -h * .12, ix = -2; const c = g.createRadialGradient(ix, iy + r * .3, r * .1, ix, iy, r); const base = o.iris; c.addColorStop(0, this.mix(base, '#ffffff', .4)); c.addColorStop(.6, base); c.addColorStop(1, this.mix(base, '#000000', .72)); g.fillStyle = c; g.beginPath(); g.arc(ix, iy, r, 0, 7); g.fill();
      g.fillStyle = '#090507'; g.beginPath(); if (o.slit) g.ellipse(ix, iy, r * .17, r * .85, 0, 0, 7); else g.arc(ix, iy, r * .46, 0, 7); g.fill(); g.fillStyle = 'rgba(20,8,8,.42)'; g.beginPath(); g.ellipse(0, -h * 1.08, w * 1.1, h * .62, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - s * r * .34, iy - r * .34, r * .24, 0, 7); g.fill(); g.globalAlpha = .7; g.beginPath(); g.arc(ix + s * r * .36, iy + r * .36, r * .11, 0, 7); g.fill(); g.globalAlpha = 1; g.restore();
      const lc = o.lash || o.kohl ? '#120a0e' : '#2a130d', lw = o.lash ? 9 : 7; g.fillStyle = lc; g.beginPath(); top(); if (o.lash) { g.lineTo(w * 1.32, yo - 13 * o.lash); g.lineTo(w * 1.06, yo - 7); } g.bezierCurveTo(w * .35, -h * 1.45 - lw + yo * .4, -w * .55, -h * 1.25 - lw * .7, -w, yi); g.closePath(); g.fill();
      g.strokeStyle = lc; g.lineWidth = o.kohl ? 4.5 : 2.6; g.globalAlpha = o.kohl ? .95 : .6; g.beginPath(); g.moveTo(w, yo); bot(); g.stroke(); g.globalAlpha = .5; g.lineWidth = 3; g.beginPath(); g.moveTo(-w * .7, -h * 1.05 - 6); g.quadraticCurveTo(0, -h * 1.9 - 7, w * .95, yo - 11); g.stroke(); g.globalAlpha = 1;
    } else { g.strokeStyle = '#1f0f0b'; g.lineWidth = o.lash ? 8 : 6; g.beginPath(); g.moveTo(-w * .9, 3); g.quadraticCurveTo(0, 15, w * .95, 0); g.stroke(); if (o.lash) for (let i = 0; i < 4; i++) { g.lineWidth = 3.5; g.beginPath(); g.moveTo(w * (.2 + i * .23), 9 - i * 2); g.lineTo(w * (.3 + i * .27), 18 - i * 2); g.stroke(); } }
    if (e === 2) { g.strokeStyle = '#4a2015'; g.lineWidth = 4; g.globalAlpha = .6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * 1.08, -8 + i * 9); g.lineTo(w * 1.38, -15 + i * 14); g.stroke(); } }
    g.restore();
  },
  mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * t) * 255).toString(16).padStart(2, '0')).join(''); },
  // PİKSEL: resmî ifade föyünden; 0 yan gülüş, 1 kızgın haykırış, 2 şaşkın, 3 gözler kapalı
  ink(g, e) {
    const M = '#1E1106', KR = '#FFF8EC', X = x => 256 + x * 1280, Y = y => 256 - y * 1280, st = (w, f) => { g.lineWidth = w; g.strokeStyle = M; g.beginPath(); f(); g.stroke(); };
    for (const s of [-1, 1]) {
      const cx = X(s * .0675 - .001), cy = Y(e === 2 ? .024 : .012), rx = e === 2 ? 58 : 72, ry = e === 2 ? 60 : 45; g.save(); g.translate(cx, cy);
      if (e === 3) st(11, () => { g.moveTo(-66, -4); g.quadraticCurveTo(0, 26, 66, -4); }); else {
        // kapak çizgisi gözü üstten düz keser: umursamaz bakış
        const kap = e === 0 ? -.16 : e === 1 ? -.3 : -2, eg = e === 1 ? s * .34 : e === 0 ? s * -.03 : 0; const yol = () => { g.beginPath(); if (e === 2) { g.ellipse(0, 0, rx, ry, 0, 0, 7); return; } const n = 30; for (let i = 0; i <= n; i++) { const a = -Math.PI + i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.max(Math.sin(a) * ry, kap * ry + eg * x * -1); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
        g.fillStyle = KR; yol(); g.fill(); g.save(); yol(); g.clip(); const bx = e === 0 ? 14 : e === 1 ? -s * 16 : 0, by = e === 2 ? 0 : kap * ry + 17, br = e === 2 ? 15 : 23; g.fillStyle = M; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.fillStyle = KR; g.beginPath(); g.arc(bx + 7, by - (e === 2 ? 4 : -4), br * .28, 0, 7); g.fill(); g.restore(); g.lineWidth = 9; g.strokeStyle = M; yol(); g.stroke();
        if (e !== 2) st(12, () => { const x = rx * .99; g.moveTo(-x - 5, kap * ry + eg * x); g.lineTo(x + 5, kap * ry - eg * x); }); if (e === 0) st(5, () => { g.moveTo(-40, 60); g.quadraticCurveTo(0, 70, 42, 57); });
      }
      // kaş: kalın, düz; sağdaki bir tık yukarıda
      g.fillStyle = M; const by = e === 0 ? (s > 0 ? -70 : -62) : e === 1 ? -44 : e === 2 ? -96 : -56, eg = e === 0 ? (s > 0 ? -.1 : .02) : e === 1 ? s * -.42 * -1 : e === 2 ? s * .14 : s * .05; g.translate(0, by); g.rotate(e === 1 ? -s * -.4 : eg); g.beginPath(); g.moveTo(-70, 13); g.lineTo(-66, -9); g.quadraticCurveTo(0, -19, 68, -11); g.lineTo(71, 11); g.quadraticCurveTo(0, 5, -70, 13); g.fill(); g.restore();
    }
    const agiz = (w, h, y, dil) => { g.save(); g.beginPath(); g.moveTo(X(-w), Y(y)); g.quadraticCurveTo(X(0), Y(y + h * .16), X(w), Y(y + h * .1)); g.bezierCurveTo(X(w * .9), Y(y - h * .75), X(w * .4), Y(y - h), X(0), Y(y - h)); g.bezierCurveTo(X(-w * .5), Y(y - h), X(-w * .92), Y(y - h * .6), X(-w), Y(y)); g.closePath(); g.fillStyle = '#2E1A07'; g.lineWidth = 20; g.strokeStyle = M; g.stroke(); g.fill(); g.clip(); g.fillStyle = KR; g.fillRect(X(-w), Y(y + h * .3), w * 2560, h * 1280 * .5); g.fillStyle = '#CF801A'; g.beginPath(); g.ellipse(X(.004), Y(y - h * 1.02), w * 900, h * 560, 0, 0, 7); g.fill(); g.restore(); };
    if (e === 0) { st(9, () => { g.moveTo(X(-.05), Y(-.062)); g.quadraticCurveTo(X(.012), Y(-.085), X(.058), Y(-.052)); }); st(7, () => { g.moveTo(X(.05), Y(-.047)); g.lineTo(X(.063), Y(-.056)); }); }
    if (e === 1) agiz(.068, .074, -.05); if (e === 2) { g.fillStyle = '#2E1A07'; g.strokeStyle = M; g.lineWidth = 9; g.beginPath(); g.ellipse(X(.004), Y(-.075), 25, 32, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#CF801A'; g.beginPath(); g.ellipse(X(.004), Y(-.088), 14, 12, 0, 0, 7); g.fill(); } if (e === 3) st(9, () => { g.moveTo(X(-.03), Y(-.07)); g.quadraticCurveTo(X(0), Y(-.058), X(.032), Y(-.071)); });
    // çene altı çapraz tarama
    if (e !== 1) { g.globalAlpha = .8; const y0 = e === 2 ? -.112 : -.096; for (let i = 0; i < 7; i++) { const x = -.02 + i * .0068; st(2.6, () => { g.moveTo(X(x - .006), Y(y0)); g.lineTo(X(x + .006), Y(y0 - .012)); }); st(2.6, () => { g.moveTo(X(x + .006), Y(y0)); g.lineTo(X(x - .006), Y(y0 - .012)); }); } g.globalAlpha = 1; }
  },
  cat(g, e, o) {
    const X = x => 256 + x * 2560, Y = y => 256 - (y - .098) * 2560;
    g.fillStyle = '#2b231d'; for (const [x, w, h] of [[0, 9, 62], [-.022, 9, 48], [.022, 9, 48], [-.043, 8, 30], [.043, 8, 30]]) { g.beginPath(); g.moveTo(X(x) - w, Y(.2)); g.quadraticCurveTo(X(x * .9), Y(.2) + h * 1.6, X(x * .72), Y(.2) + h * 1.5); g.quadraticCurveTo(X(x) + w * .6, Y(.2) + h * .5, X(x) + w, Y(.2)); g.fill(); }
    for (const s of [-1, 1]) {
      g.save(); g.translate(X(s * .038), Y(.132)); g.scale(s, 1); g.rotate(-.2); const op = e === 0 ? 1 : e === 1 ? 1.12 : e === 2 ? .3 : 0, w = 50, h = 37 * op;
      if (op) { g.fillStyle = '#17100c'; g.beginPath(); g.moveTo(-w - 15, 16); g.quadraticCurveTo(-w * .2, -h * 1.75, w + 13, -11); g.quadraticCurveTo(w * .5, h * 1.35, -w - 15, 16); g.fill(); g.beginPath(); g.moveTo(-w, 8); g.quadraticCurveTo(-w * .1, -h * 1.45, w, -6); g.quadraticCurveTo(w * .3, h * 1.2, -w, 8); g.save(); g.clip(); const q = g.createRadialGradient(0, 6, 4, 0, 0, 46); q.addColorStop(0, '#e9ff8a'); q.addColorStop(.55, o.iris); q.addColorStop(1, '#2d6b0c'); g.fillStyle = q; g.fillRect(-60, -60, 120, 120); g.fillStyle = '#080604'; g.beginPath(); g.ellipse(0, -2, e === 1 ? 5 : 11, 33, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(10,20,0,.4)'; g.fillRect(-60, -60, 120, 60 - h * .55); g.fillStyle = '#fff'; g.beginPath(); g.arc(-s * 13, -12, 8, 0, 7); g.fill(); g.restore(); }
      else { g.strokeStyle = '#17100c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-w, 2); g.quadraticCurveTo(0, 22, w, -6); g.stroke(); }
      g.restore(); g.fillStyle = '#2b231d'; for (let i = 0; i < 3; i++) { g.save(); g.translate(X(s * .07), Y(.108 - i * .013)); g.rotate(s * (.1 + i * .16)); g.beginPath(); g.ellipse(0, 0, 25, 4.6, 0, 0, 7); g.fill(); g.restore(); }
    }
    g.strokeStyle = '#3a1a12'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0), Y(.092)); g.lineTo(X(0), Y(.081)); g.stroke(); if (e === 1 || e === 2) { g.fillStyle = '#4a0d10'; g.beginPath(); g.moveTo(X(-.021), Y(.078)); g.quadraticCurveTo(X(0), Y(.086), X(.021), Y(.078)); g.quadraticCurveTo(X(.012), Y(e === 1 ? .034 : .058), X(0), Y(e === 1 ? .034 : .058)); g.quadraticCurveTo(X(-.012), Y(e === 1 ? .034 : .058), X(-.021), Y(.078)); g.fill(); g.fillStyle = '#fffbe8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .016), Y(.0795)); g.lineTo(X(s * .009), Y(.081)); g.lineTo(X(s * .0115), Y(.063)); g.fill(); } if (e === 1) { g.fillStyle = '#d9666a'; g.beginPath(); g.ellipse(X(0), Y(.042), 20, 14, 0, 0, 7); g.fill(); } }
    else { g.beginPath(); g.moveTo(X(0), Y(.081)); g.quadraticCurveTo(X(.009), Y(.071), X(.021), Y(.078)); g.moveTo(X(0), Y(.081)); g.quadraticCurveTo(X(-.009), Y(.071), X(-.021), Y(.078)); g.stroke(); }
  },
  ray(g, e) { // tren ekranı: yumuşak çizgili iki göz, altında hat yazısı
    g.fillStyle = '#03080a'; g.fillRect(0, 0, 512, 512); const c = ['#5cf0ff', '#ff7a55', '#ffd34a', '#3f6f78'][e]; g.shadowColor = c; g.shadowBlur = 26; g.strokeStyle = c; g.fillStyle = c; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.save(); g.translate(256 + s * 92, 214); g.scale(s, 1); g.lineWidth = 20; g.beginPath(); if (e === 0) { g.ellipse(0, 0, 40, 34, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#03080a'; g.beginPath(); g.ellipse(-8, 4, 15, 19, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-2, -6, 6, 0, 7); g.fill(); g.fillStyle = c; } else if (e === 1) { g.moveTo(-46, 10); g.lineTo(44, -28); g.lineTo(40, 26); g.quadraticCurveTo(0, 40, -46, 10); g.fill(); } else if (e === 2) { g.moveTo(-34, -26); g.lineTo(26, 0); g.lineTo(-34, 26); g.stroke(); } else { g.moveTo(-36, 0); g.lineTo(36, 0); g.stroke(); } g.restore(); }
    g.shadowBlur = 12; g.font = '700 54px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText(['HALKAPINAR', 'ÇEKİL HOCAM', 'RÖTAR', 'SON DURAK'][e], 256, 330, 270); g.shadowBlur = 0; g.globalAlpha = .22; g.fillStyle = '#000'; for (let y = 0; y < 512; y += 7) g.fillRect(0, y, 512, 2); g.globalAlpha = 1;
  },
  led(g, e) { // metrobüs LED ekranı
    g.fillStyle = '#060708'; g.fillRect(0, 0, 512, 512); const P = 13, on = (x, y, c = '#ff9d1e') => { g.fillStyle = c; g.beginPath(); g.arc(256 + x * P, 226 + y * P, P * .42, 0, 7); g.fill(); }; for (let x = -17; x <= 17; x++) for (let y = -11; y <= 11; y++) on(x, y, '#1c1206');
    const eye = { 0: ['XXXXX..', 'XXXXXX.', 'XX..XXX', '.XXXXXX', '..XXXX.'], 1: ['X......', 'XXXX...', 'XXXXXX.', 'XX..XXX', '.XXXXX.'], 2: ['X......', '.XX....', '...XX..', '.XX....', 'X......'], 3: ['X...X..', '.X.X...', '..X....', '.X.X...', 'X...X..'] }[e]; for (const s of [-1, 1]) eye.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'X') on(s * (4 + i) + 0, j - 6, e === 1 ? '#ff4a26' : '#ffb02e'); }));
    const F = { 3: ['XXX', '..X', '.XX', '..X', 'XXX'], 4: ['X.X', 'X.X', 'XXX', '..X', '..X'], G: ['XXX', 'X..', 'X.X', 'X.X', 'XXX'], Ö: ['X.X', 'XXX', 'X.X', 'X.X', 'XXX'], Ç: ['XXX', 'X..', 'X..', 'XXX', '.X.'], E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'], K: ['X.X', 'XX.', 'X..', 'XX.', 'X.X'], İ: ['.X.', '...', '.X.', '.X.', '.X.'], L: ['X..', 'X..', 'X..', 'X..', 'XXX'], A: ['XXX', 'X.X', 'XXX', 'X.X', 'X.X'], R: ['XXX', 'X.X', 'XX.', 'X.X', 'X.X'], I: ['.X.', '.X.', '.X.', '.X.', '.X.'], Z: ['XXX', '..X', '.X.', 'X..', 'XXX'], M: ['X.X', 'XXX', 'XXX', 'X.X', 'X.X'], '-': ['...', '...', 'XXX', '...', '...'] };
    const t = ['M-34', 'ÇEKİL', 'ARIZA', 'KAZA'][e]; let x = -(t.length * 4 - 1) / 2; for (const c of t) { F[c].forEach((r, j) => [...r].forEach((k, i) => k === 'X' && on(Math.round(x + i), j + 4, '#ffd23a'))); x += 4; }
  },
};
