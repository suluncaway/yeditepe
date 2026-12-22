// YEDİTEPE — arayüz: portre stüdyosu, oyun içi gösterge, ekranlar
'use strict';
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const buyuk = s => s.toLocaleUpperCase('tr'), ad = id => CHARS[id].short || CHARS[id].name;
const LOGO = k => `<div class="logo ${k || ''}" role="img" aria-label="Yeditepe">${[...'YEDİTEPE'].map((c, i) => `<i style="--h:${[1.26, 1, 1.12, .94, 1.2, 1, 1.1, 1.34][i]}">${c}</i>`).join('')}</div>`;
const fakeG = () => ({ t: 0, f: [], wind: 1.1, phase: 'show', post: {}, ents: [], roof: 99, ev() { }, shake() { }, inputs: [] });

// ---- Portreler: her usta, oyunun kendi motoruyla siyah ve beyaz zeminde çekilir, aradaki farktan saydamlık çıkar ----
const Studio = {
  cut: {}, face: {}, thumb: {},
  env: { sunDir: [.52, .55, .65], sunCol: [2.0, 1.72, 1.45], skyCol: [.52, .55, .74], gndCol: [.34, .24, .22], rimCol: [2.6, 2.0, 1.3], rimDir: [-.55, .35, -.76], visDir: [-.55, .35, -.76], fogCol: [0, 0, 0], fogSun: [0, 0, 0], fogP: [0, 0, 999, 0], reflY: 0, lights: [{ p: [-1.6, 1.4, 1.2], r: 4, c: [.5, .7, 1.2] }], noSky: 1, sky: {}, grade: { exp: 1, sat: 1.12, con: 1.05, vig: 0, bloom: 0, rays: 0, tintS: [.96, .97, 1.06], tintH: [1.02, 1, .97] } },
  shoot(id, W = 600, H = 680) {
    const g = fakeG(), f = new Fighter(g, id, 0); g.f = [f, f]; f.face = 1; f.P.set(f.S0); f.P[14] -= 8; for (let i = 0; i < 40; i++) f.solve(1); const h = f.rig.at('head'), top = this.top || {}, sc = f.sc, k = { metro: 1.1, lodos: 1.32, medusa: 1.12, karaca: 1.14, bekir: 1.06, tekir: 1.05, piksel: 1.3 }[id] || 1, kaf = f.d.konuk ? .2 : 0;
    const S = { env: structuredClone(this.env), world: [], chars: [f.dc], time: .5, post: {}, partN: 0, trails: [], signTex: null, dof: 0, cam: { eye: [h[0] + 1.15 * k, h[1] + .02, 2.5 * k * sc], at: [h[0] + .03, h[1] + kaf - .20 * sc * k, 0], fov: 30 } };
    const shot = v => { S.env.fogCol = [v, v, v]; R.render(S); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(R.cv, 0, 0); return [c, x, x.getImageData(0, 0, W, H)]; }; R.fix = [W, H]; const [c, x, A] = shot(0), [, , B] = shot(1); R.fix = null; const a = A.data, b = B.data, w0 = Math.max(60, b[1] - a[1]);
    for (let i = 0; i < a.length; i += 4) { const d = ((b[i] - a[i]) + (b[i + 1] - a[i + 1]) + (b[i + 2] - a[i + 2])) / 3; let al = 1 - d / w0; al = al < .07 ? 0 : al > .93 ? 1 : al; if (al > 0 && al < 1) for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, a[i + j] / al); a[i + 3] = al * 255; } x.putImageData(A, 0, 0); this.cut[id] = c;
    const p = M4.pt(S.VP, [h[0] + .03, h[1] + .06 * sc + kaf * .9, 0]), px = (p[0] * .5 + .5) * W, py = (.5 - p[1] * .5) * H, s = 300, q = document.createElement('canvas'); q.width = q.height = 220; q.getContext('2d').drawImage(c, px - s / 2, py - s / 2, s, s, 0, 0, 220, 220); this.face[id] = q; R.gl.deleteTexture(f.rig.tex.t);
  },
  pic(id, kind = 'face') { const s = this[kind][id], c = document.createElement('canvas'); if (!s) return c; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; },
  stage(id, S) { Stage.load(id, S); S.chars = S.stageChars; S.time = 1; Stage.update(1, 0); S.post = {}; S.blobs = [0, 0, 0, 0, 0, 0, 0, 0]; S.cam = { eye: [0, 1.5, 7.2], at: [0, 1.5, 0], fov: 40 }; S.partN = 0; S.trails = []; R.fix = [448, 280]; R.render(S); const c = document.createElement('canvas'); c.width = 448; c.height = 280; c.getContext('2d').drawImage(R.cv, 0, 0); R.fix = null; this.thumb[id] = c; },
};

// ---- Oyun içi gösterge ----
const HUD = {
  r: document.getElementById('hud'), G: null,
  build(G, o = {}) {
    this.G = G; const r = this.r; r.className = ''; r.innerHTML = ''; const top = el('ust-h'); this.s = [0, 1].map(i => { const f = G.f[i], y = el('yan p' + i, `<div class="yildiz" style="--k:${f.d.ui}"><span></span></div><div class="can"><i class="iz"></i><i class="dolu"></i></div><div class="ad">${ad(f.id)}</div><div class="raunt">${'<i></i>'.repeat(G.need)}</div>`); $('span', y).append(Studio.pic(f.id)); const m = el('guc p' + i, '<span><i></i></span><span><i></i></span><div class="hazir-y">Usta vuruşu hazır</div>'), h = el('hamle p' + i), k = el('kombo p' + i, '<b></b><span>vuruş</span><em></em>'); return { y, m, h, k, bar: $('.can', y), hp: $('.dolu', y), iz: $('.iz', y), g: $$('span i', m), lag: 1, a: -1, b: -1, c: -1 }; });
    this.clk = el('saat', o.train ? '∞' : '99'); top.append(this.s[0].y, this.clk, this.s[1].y); r.append(top); for (const s of this.s) r.append(s.m, s.h, s.k); this.ann = el('duyuru'); this.kart = [0, 1].map(i => el('kart p' + i)); r.append(this.ann, ...this.kart); if (o.train) { this.tr = el('antre'); r.append(this.tr); this.best = 0; } else this.tr = null; this.tm = -1; this.pips([0, 0]);
    this.hint = o.hint;
  },
  off() { this.G = null; this.r.className = 'gizli'; this.r.innerHTML = ''; },
  hide(v) { this.r.classList.toggle('gizli', v); },
  pips(w) { this.s.forEach((s, i) => $$('.raunt i', s.y).forEach((e, j) => e.classList.toggle('v', j < w[i]))); },
  anim(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); },
  say(t, ms = 1000, kucuk) { clearTimeout(this.at); const a = this.ann; a.className = 'duyuru' + (kucuk ? ' kucuk' : ''); a.innerHTML = `<div>${t}</div>`; this.anim(a, 'gir'); this.at = setTimeout(() => { a.classList.remove('gir'); a.classList.add('cik'); this.at = setTimeout(() => a.innerHTML = '', 220); }, ms); },
  card(i, h, p, q) { const k = this.kart[i]; k.style.setProperty('--k', this.G.f[i].d.ui); k.innerHTML = `<h3>${h}</h3><p>${p}</p>${q ? `<q>${q}</q>` : ''}`; requestAnimationFrame(() => k.classList.add('gor')); },
  uncard() { this.kart.forEach(k => k.classList.remove('gor')); },
  upd() {
    const G = this.G; if (!G) return; for (let i = 0; i < 2; i++) { const f = G.f[i], s = this.s[i], v = Math.max(0, f.hp / f.max); if (v !== s.a) { s.hp.style.transform = `scaleX(${v})`; s.bar.classList.toggle('az', v < .25); s.a = v; } if (G.f[1 - i].combo < 1 || f.st === 'idle' || G.phase === 'ko') s.lag = s.lag > v ? Math.max(v, s.lag - .012) : v; if (s.lag !== s.b) { s.iz.style.transform = `scaleX(${s.lag})`; s.b = s.lag; } if (f.meter !== s.c) { s.g[0].style.transform = `scaleX(${clamp(f.meter / 100)})`; s.g[1].style.transform = `scaleX(${clamp(f.meter / 100 - 1)})`; s.g[0].classList.toggle('hazir', f.meter >= 100); s.g[1].classList.toggle('hazir', f.meter >= 200); s.m.classList.toggle('var', f.meter >= 100); s.c = f.meter; } }
    if (!this.tr) { const t = Math.ceil(G.time / 60); if (t !== this.tm) { this.tm = t; this.clk.textContent = t; this.clk.classList.toggle('acil', t <= 10); if (t <= 10 && t > 0 && G.phase === 'fight') SFX.play('tick'); } }
  },
  ev(k, d) {
    const G = this.G; if (!G && k !== 'round') return; switch (k) {
      case 'round': if (this.s) this.s.forEach(s => s.lag = 1); this.uncard && this.kart && this.uncard(); break;
      case 'introF': { const i = d.side; this.uncard(); this.card(i, d.d.name, d.d.title, quote(d.id, d.opp.id, i)); break; }
      case 'introEnd': this.uncard(); break;
      case 'ready': { if (this.tr) break; const last = G.f.every(f => f.wins === G.need - 1) && G.need > 1, t = last ? 'Son raunt' : ['Birinci raunt', 'İkinci raunt', 'Üçüncü raunt', 'Dördüncü raunt', 'Beşinci raunt'][d - 1] || d + '. raunt'; this.uncard(); this.say(buyuk(t), 950, 1); SFX.announce(t); SFX.play('gong'); break; }
      case 'fight': if (!this.tr) { this.say('HAYDİ!', 620); SFX.announce('Haydi!', { r: 1.3 }); SFX.play('drum'); } if (this.hint) { const h = el('ipucu', this.hint); this.hint = ''; this.r.append(h); setTimeout(() => h.style.opacity = 0, 14000); setTimeout(() => h.remove(), 14600); } break;
      case 'hit': { const s = this.s[d.a.side]; if (d.n > 1) { const b = $('b', s.k); b.textContent = d.n; this.anim(b, 'zip'); $('em', s.k).textContent = ''; s.k.classList.add('gor'); clearTimeout(s.kt); s.kt = setTimeout(() => s.k.classList.remove('gor'), 1700); } if (this.tr && d.a.side === 0) { this.best = Math.max(this.best, d.cd); this.tr.innerHTML = `Son vuruş ${d.dmg}<br>Kombo ${d.n} vuruş, ${d.cd} hasar<br>En iyi ${this.best} hasar`; } break; }
      case 'comboEnd': { const s = this.s[d.f.side], w = COMBO.find(c => d.n >= c[0]); if (w) { $('em', s.k).textContent = `${w[1]}`; s.k.classList.add('gor'); clearTimeout(s.kt); s.kt = setTimeout(() => s.k.classList.remove('gor'), 1300); if (d.n >= 8) SFX.announce(w[1].replace('!', '')); } break; }
      case 'text': { const S = G.S; if (!S.VP) break; const p = M4.pt(S.VP, [d.x, d.y, 0]), e = el('ucan' + (d.sm ? ' sm' : ''), d.s); e.style.left = clamp(p[0] * .5 + .5, .08, .92) * 100 + '%'; e.style.top = clamp(.5 - p[1] * .5, .2, .9) * 100 + '%'; e.style.color = d.c; this.r.append(e); setTimeout(() => e.remove(), 1100); break; }
      case 'special': { const s = this.s[d.f.side]; s.h.textContent = d.s.n; this.anim(s.h, 'gor'); break; }
      case 'super': { const e = el('usta p' + d.f.side, d.s.n); e.style.setProperty('--k', d.f.d.ui); this.r.append(e); setTimeout(() => e.remove(), 1050); break; }
      case 'ko': this.say(d.sup ? 'USTA İŞİ!' : 'NAKAVT!', 1500); SFX.announce(d.sup ? 'Usta işi!' : 'Nakavt!', { r: .95 }); this.perf = d.perfect; break;
      case 'time': this.say('SÜRE DOLDU', 1300, 1); SFX.announce('Süre doldu'); this.perf = 0; break;
      case 'roundEnd': this.pips(d.wins); if (!d.w) this.say('BERABERE', 1500, 1); else { if (this.perf && d.w.hp >= d.w.max) { this.say('KUSURSUZ', 1300, 1); SFX.announce('Kusursuz'); } this.card(d.w.side, ad(d.w.id), pick(d.w.d.lines.win)); } this.perf = 0; break;
    }
  },
};

// ---- Ekran yığını ----
const UI = {
  r: document.getElementById('ui'), cur: null, ov: [],
  get top() { return this.ov[this.ov.length - 1] || this.cur; },
  open(e) { this.closeAll(); const o = this.cur; if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 170); if (o.leave) o.leave(); } this.cur = e; if (e) { this.r.append(e); this.foc(e); } return e; },
  over(e) { const u = this.ov[this.ov.length - 1]; if (u) u.style.visibility = 'hidden'; this.ov.push(e); this.r.append(e); this.foc(e); return e; },
  close() { const e = this.ov.pop(); if (e) { if (e.leave) e.leave(); e.remove(); } const u = this.ov[this.ov.length - 1]; if (u) u.style.visibility = ''; if (this.top) this.foc(this.top); },
  closeAll() { while (this.ov.length) { const e = this.ov.pop(); if (e.leave) e.leave(); e.remove(); } },
  foc(e) { const f = $('[data-f]', e) || $('button,[tabindex="0"]', e); if (f) f.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); },
  // yön tuşlarıyla en yakın düğmeye git
  nav(dir) { const t = this.top; if (!t) return; const L = $$('button,[tabindex="0"]', t).filter(b => b.offsetParent || b.getClientRects().length || b.classList.contains('sat')), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) return L[0].focus(); const rc = b => (b.classList.contains('sat') ? b.lastElementChild : b).getBoundingClientRect(), r = rc(a), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bd = 1e9; for (const b of L) { if (b === a) continue; const q = rc(b), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, m = { up: -y, down: y, left: -x, right: x }[dir], o = dir === 'up' || dir === 'down' ? Math.abs(x) : Math.abs(y); if (m < 4) continue; const d = m + o * 2.2; if (d < bd) { bd = d; best = b; } } if (!best && (dir === 'up' || dir === 'down')) best = dir === 'up' ? L[L.length - 1] : L[0]; if (best) { best.focus(); SFX.play('uiMove'); } },
  key(act, pl = 0) { const t = this.top; if (!t) return false; if (t.key && t.key(act, pl)) return true; if (act === 'back') { if (this.ov.length) { SFX.play('uiBack'); this.close(); } else if (t.back) { SFX.play('uiBack'); t.back(); } return true; } if (act === 'ok') { const a = document.activeElement; if (a && t.contains(a) && a.click) { a.click(); return true; } if (t.ok) t.ok(); return true; } if (['left', 'right'].includes(act) && document.activeElement?.adj) { document.activeElement.adj(act === 'left' ? -1 : 1); return true; } this.nav(act); return true; },
  list(items, cls = '') { const d = el('liste ' + cls); items.filter(Boolean).forEach(([t, fn, tip], i) => { const b = el('', t, 'button'); if (!i) b.dataset.f = 1; b.onclick = () => { SFX.init(); SFX.play('uiOk'); fn(b); }; if (tip) { b.onfocus = b.onmouseenter = () => { const q = $('.tanit', this.top); if (q) q.textContent = tip; }; } b.addEventListener('mouseenter', () => b.focus({ preventScroll: true })); d.append(b); }); return d; },
  pano(h, ...n) { const s = el('scr perde'), p = el('pano', h ? `<h2>${h}</h2>` : ''); p.append(...n); s.append(p); return s; },
  hints(L) { return el('alt', L.map(([k, t]) => `<span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ')} ${t}</span>`).join('')); },
};
const YON = k => { const d = typeof Dok !== 'undefined' && Dok.on, i = `<kbd>${d ? 'Özel' : 'I'}</kbd>`; return { N: i, F: '<kbd>→</kbd> ' + i, D: '<kbd>↓</kbd> ' + i, B: '<kbd>←</kbd> ' + i, super: `<kbd>${d ? 'Usta' : 'O'}</kbd>` }[k]; };
function moveList(id, fn) { const d = el('hamleler'), c = CHARS[id]; for (const k of ['N', 'F', 'D', 'B', 'super']) { const s = k === 'super' ? c.super : c.sp[k], b = el(k === 'super' ? 'u' : '', `<span class="us">${YON(k)}</span><b>${k === 'super' ? s.n.toLocaleLowerCase('tr').replace(/(^|\s)\S/g, x => x.toLocaleUpperCase('tr')) : s.n}</b><p>${s.d}</p>`, 'button'); b.onclick = () => fn && fn(k); d.append(b); } return d; }
const KEYTABLE = `<table class="tus"><tr><th>Hareket</th><th>1. oyuncu</th><th>2. oyuncu</th></tr>${[['Yürü, zıpla, çömel', '<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>', '<kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd>'], ['Hafif vuruş', '<kbd>J</kbd>', '<kbd>1</kbd> ya da <kbd>Del</kbd>'], ['Ağır vuruş', '<kbd>K</kbd>', '<kbd>2</kbd> ya da <kbd>End</kbd>'], ['Tekme', '<kbd>L</kbd>', '<kbd>3</kbd> ya da <kbd>PgDn</kbd>'], ['Özel hareket (yön ekle)', '<kbd>I</kbd>', '<kbd>5</kbd> ya da <kbd>Home</kbd>'], ['Usta vuruşu', '<kbd>O</kbd> ya da <kbd>Boşluk</kbd>', '<kbd>6</kbd> ya da <kbd>PgUp</kbd>'], ['Tutma', '<kbd>U</kbd>', '<kbd>4</kbd> ya da <kbd>Ins</kbd>'], ['Blok', 'Geriye bas', 'Geriye bas'], ['Atılma', 'Aynı yöne iki kere bas', 'Aynı yöne iki kere bas']].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table><p style="margin-top:.8em">2. oyuncunun rakamları sağdaki sayı takımında. Oyun kolu da çalışır: X hafif, Y ağır, A tekme, B özel, RB usta vuruşu, LB tutma. Dokunmatikte soldaki çubuk yürütür, sağdaki yıldızlar vurur.</p>`;

function mapSvg(i, n) { // yedi tepe silueti
  const hx = k => 78 + k * 121, hy = k => [212, 176, 200, 158, 190, 148, 182][k], P = []; const star = (x, y, r, c, e = '') => { const p = []; for (let j = 0; j < 16; j++) { const a = j * PI / 8, q = j % 2 ? r * .765 : r; p.push((x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1)); } return `<polygon points="${p.join(' ')}" fill="${c}" ${e}/>`; };
  const cami = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-22 0V-12H-17Q-15-30 0-33Q15-30 17-12H22V0Z"/><path d="M-1-33V-41H1V-33Z"/><path d="M-32 0V-44L-29.500-53L-27-44V0ZM27 0V-44L29.500-53L32-44V0Z"/></g>`, kule = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-9 0V-38H-12V-46H12V-38H9V0ZM-11-47L0-68L11-47Z"/></g>`;
  const L = [(x, y) => kule(x, y + 6, .8, '#fff6e0'), (x, y) => kule(x, y + 5, .55, '#fff6e0'), (x, y) => `<path d="M${x - 24} ${y + 8}v-34h14v8h12v-14h16v40z" fill="#fff6e0"/>`, (x, y) => `<path d="M${x - 24} ${y + 8}v-26h5v26zM${x - 8} ${y + 8}v-26h5v26zM${x + 8} ${y + 8}v-26h5v26zM${x - 28} ${y - 18}h46v-6h-46z" fill="#fff6e0"/>`, (x, y) => `<path d="M${x - 28} ${y + 8}v-10a9 9 0 0118 0a9 9 0 0118 0a9 9 0 0118 0v10z" fill="#fff6e0"/>`, (x, y) => cami(x, y + 6, .95, '#fff6e0'), (x, y) => cami(x, y + 6, .62, '#fff6e0')];
  for (let k = 6; k >= 0; k--) { const x = hx(k), y = hy(k); P.push(L[k](x, y), `<path d="M${x - 118} 330Q${x - 62} ${y + 4} ${x} ${y}Q${x + 62} ${y + 4} ${x + 118} 330Z" fill="${['#1fa7a0', '#17817c', '#1b948e'][k % 3]}" stroke="#101648" stroke-width="5"/>`); }
  for (let k = 0; k < 7; k++) { const x = hx(k), y = hy(k) + 58; P.push(k === i ? star(x, y, 31, '#fff6e0', '') + star(x, y, 25, '#e2412e', 'class="simdi"') : star(x, y, 23, k < i ? '#ffc21a' : '#101648')); P.push(`<text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Alfa Slab One,serif" font-size="20" fill="${k < i ? '#101648' : '#fff6e0'}">${k + 1}</text>`); }
  const w = (y, c, o) => { let d = `M-620 ${y}`; for (let x = -620; x < 1640; x += 40) d += `q10 -${o} 20 0t20 0`; return `<path d="${d}V420H-620Z" fill="${c}"/>`; }; P.push(w(312, '#1746a2', 9), w(340, '#123a88', 11)); const lx = 930, ly = 318; P.push(`<path d="M${lx - 66} ${ly + 46}q-6-82 50-96q46-8 58 28q-24-14-40 4q-10 22 14 34q26 14 34 30z" fill="${i === 7 ? '#fff6e0' : '#1fa7a0'}"/>`, star(lx - 12, ly + 34, i === 7 ? 27 : 21, i === 7 ? '#e2412e' : '#101648')); return `<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><rect x="-500" y="-500" width="2000" height="1200" fill="#101648"/><circle cx="820" cy="88" r="52" fill="#ffc21a"/><circle cx="842" cy="76" r="44" fill="#101648"/>${P.join('')}</svg>`;
}
