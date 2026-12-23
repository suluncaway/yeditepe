// YEDİTEPE — ses: gerçek enstrüman kayıtlarından yapılmış müzik (ses/*.mp3) ve efektler (ses/efekt.mp3) buradan çalınır.
// Kayıtlar dev/ses altındaki betiklerle üretilir; dizin js/sesler.js içindedir.
'use strict';
const SFX = (() => {
  let ac = null, vol = { s: .9, m: .55, v: 1, sp: 0 }, mute = false, master, busS, busM, duck, lpM, amb = null, sprite = null, t0 = 0; const last = {}, sonV = {};
  const cl = (x, a, b) => x < a ? a : x > b ? b : x, al = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(() => { }); }));

  // ---------- efekt çalma ----------
  // o: g şiddet, r hız, pan, at zaman
  function cal(key, o = {}) {
    const V = SESLER[key]; if (!V || !sprite || mute) return null; let i = V.length > 1 ? Math.random() * V.length | 0 : 0; if (V.length > 2 && i === sonV[key]) i = (i + 1) % V.length; sonV[key] = i; // aynı çeşit arka arkaya gelmesin
    const [a, d] = V[i], s = ac.createBufferSource(), g = ac.createGain(), t = o.at || ac.currentTime; s.buffer = sprite; s.playbackRate.value = o.r || 1; g.gain.value = o.g === undefined ? 1 : o.g; s.connect(g); let n = g; if (o.pan && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = cl(o.pan, -.7, .7); g.connect(n); } n.connect(busS); s.start(t, t0 + a, d); return s;
  }
  const GAIN = { whoosh: .75, wind: .7, engine: .75, uiMove: .8, adim: .8, snake: .8 }, SABIT = { gong: 1, ding: 1, chord: 1, super: 1, ko: 1, uiStart: 1, uiOk: 1, uiBack: 1, sinyal: 1, tik: 1, meow: 1 };
  // müzik kısılır ve boğuklaşır, sonra açılır: ağır vuruşun ağırlığı buradan gelir
  function dip(v, t, f = 700) { if (!ac) return; const n = ac.currentTime, g = duck.gain, q = lpM.frequency; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(v, n + .03); g.linearRampToValueAtTime(1, n + .03 + t); q.cancelScheduledValues(n); q.setValueAtTime(Math.max(60, q.value), n); q.exponentialRampToValueAtTime(f, n + .03); q.exponentialRampToValueAtTime(19000, n + .05 + t); }
  // kayıtların altına binen kısa, alçalan ton: yumruğun ağırlığı
  function gum(l, pan) { const n = ac.currentTime, s = ac.createOscillator(), g = ac.createGain(), d = [.07, .11, .17, .3][l], a = [.16, .3, .5, .7][l]; s.type = 'sine'; s.frequency.setValueAtTime([170, 150, 128, 112][l], n); s.frequency.exponentialRampToValueAtTime([80, 62, 46, 34][l], n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(a, n + .004); g.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(g); let q = g; if (pan && ac.createStereoPanner) { q = ac.createStereoPanner(); q.pan.value = cl(pan * .5, -.4, .4); g.connect(q); } q.connect(busS); s.start(n); s.stop(n + d + .02); }
  function play(n, o = {}) {
    if (!ac || ac.state !== 'running' || !sprite) return; const now = ac.currentTime, x = o.x !== undefined ? o.x / 9 : 0; let key = n, r = SABIT[n] ? 1 : .95 + Math.random() * .1, g = (GAIN[n] || 1) * (o.q ? .45 : 1) * (o.g || 1);
    if (n === 'hit') {
      const l = Math.min(3, o.l || 0); key = o.w ? 'slash' : 'hit' + l; g *= [.72, .85, 1, 1][l]; if (o.w && l > 1) cal('hit2', { g: .7, r, pan: x }); if (o.m === 'metal') cal('clang', { g: .45, r: .85 + Math.random() * .3, pan: x }); if (o.m === 'su') cal('splash', { g: .4, r: 1.35, pan: x }); if (!mute && !(last.gum && now - last.gum < .05)) { last.gum = now; gum(l, x); } if (l === 2) dip(.72, .25, 2600); if (l > 2) dip(.4, .6, 600);
    } else if (n === 'whoosh') key = o.w ? 'whooshW' : 'whoosh' + Math.min(3, o.l || 0); else if (n === 'gongN' || n === 'note' || n === 'riff') { key = n + (o.n || 0); r = 1; }
    if (n === 'super') dip(.22, 1.5, 420); else if (n === 'ko') dip(.1, 2.8, 260); else if (n === 'boom' || n === 'cannon' || n === 'crash' || n === 'thunder' || n === 'stone') dip(.55, .7, 900);
    if (!SESLER[key]) return; if (last[key] && now - last[key] < .035) return; last[key] = now; cal(key, { g, r, pan: x });
  }
  // nefesler ve imza cümleleri; k: atk, sp, sup, hurt, ko, win, imza
  const HAYVAN = { tekir: { sp: 'meow', hurt: 'meow', ko: 'meow' }, medusa: { sp: 'snake', hurt: 'snake' }, metro: { atk: 0, hurt: 'metal', sp: 'hiss', ko: 'robot' }, lodos: { atk: 'wind', sp: 'wind', hurt: 'wind' }, ates: { hurt: 'metal', sp: 'gulp' }, tren: { atk: 0, hurt: 'metal', sp: 'hiss', ko: 'robot' } };
  function voice(f, k) {
    if (!ac || ac.state !== 'running' || !vol.v || !sprite) return; const n = ac.currentTime, q = 'v' + f.side, pan = (f.x || 0) / 10;
    if (k === 'sup' || k === 'win' || k === 'imza') { last[q] = n + 1.2; cal('imza_' + f.id, { g: k === 'win' ? .8 : .95, pan: pan * .4, at: n + (k === 'sup' ? .56 : k === 'win' ? .15 : 0) }); if (k !== 'sup') dip(.45, 1.6, 2400); return; }
    if (k !== 'ko' && last[q] && n - last[q] < (k === 'atk' ? .5 : .25)) return; if (k === 'atk' && Math.random() < .45) return; last[q] = n; const h = HAYVAN[f.id]; let key = 'n_' + k; if (h && h[k] !== undefined) { if (!h[k]) return; key = h[k]; } const c = CHARS[f.id], p = c && c.voice ? c.voice.p : 140; cal(key, { g: { atk: .55, sp: .75, hurt: .75, ko: 1 }[k] * vol.v * (key[1] === '_' ? 1 : .7), r: cl((p / 140) ** .4, .8, 1.35) * (.96 + Math.random() * .08), pan });
  }

  // ---------- müzik ----------
  const PRE = .25, BUF = {}; let cur = null, want = null;
  function yukle(id) { // tur dikişi: sonun son 25 ms'si başın öncesine çapraz geçirilir, tık duyulmaz
    return BUF[id] || (BUF[id] = al(`ses/${id}.mp3`).then(b => { const sr = b.sampleRate, W = sr * .025 | 0, a = Math.round(PRE * sr), z = Math.round((PRE + TURLAR[id]) * sr); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < W; i++) { const k = i / W; d[z - W + i] = d[z - W + i] * (1 - k) + d[a - W + i] * k; } } return b; }).catch(e => { console.warn('müzik açılamadı', id, e); delete BUF[id]; return null; }));
  }
  function music(id) {
    if (!TURLAR[id]) id = 'menu'; want = id; if (!ac) return; ambient(id); if (cur && cur.id === id) return; stopM(.7, 1); for (const k in BUF) if (k !== id && k !== 'menu') delete BUF[k]; // bellekte menü + çalan parça
    yukle(id).then(b => { if (!b || want !== id || cur && cur.id === id) return; const s = ac.createBufferSource(), g = ac.createGain(), n = ac.currentTime + .03; s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + TURLAR[id]; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + .06); s.connect(g); g.connect(lpM); s.start(n, PRE); cur = { id, s, g }; });
  }
  function stopM(f = .5, keep) { if (!keep) { want = null; ambient(null); } if (!cur) return; const { s, g } = cur, n = ac.currentTime; cur = null; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + f); try { s.stop(n + f + .05); } catch (e) { } }

  // ---------- ortam: deniz, rüzgâr, damla ----------
  const ORT = { menu: [['deniz', .05]], galata: [['deniz', .09]], kiz: [['deniz', .12]], lodos: [['ruzgar', .16], ['deniz', .1]], dam: [['ruzgar', .07]], yerebatan: [['damla', 1]], sultan: [['ruzgar', .04]] }; let gur = null;
  function ambient(id) {
    if (amb) { const n = ac.currentTime, a = amb; amb = null; clearInterval(a.t); a.g.gain.linearRampToValueAtTime(0, n + .8); setTimeout(() => { a.s.forEach(x => { try { x.stop(); } catch (e) { } }); a.g.disconnect(); }, 1000); } if (!ac || !id || !ORT[id]) return;
    if (!gur) { const n = ac.sampleRate * 5; gur = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = gur.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b = b * .96 + (Math.random() * 2 - 1) * .12; d[i] = b; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[n - 4000 + i] = d[n - 4000 + i] * (1 - k) + d[i] * k * .5; } } }
    const G = ac.createGain(); G.gain.setValueAtTime(0, ac.currentTime); G.gain.linearRampToValueAtTime(1, ac.currentTime + 1.5); G.connect(busS); amb = { g: G, s: [], t: 0 };
    for (const [k, v] of ORT[id]) { if (k === 'damla') { amb.t = setInterval(() => { if (ac.state === 'running' && Math.random() < .5) cal('gulp', { g: .1 + Math.random() * .12, r: 2.2 + Math.random() * 1.2, pan: Math.random() * 1.2 - .6 }); }, 1300); continue; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), l2 = ac.createGain(); s.buffer = gur; s.loop = true; f.type = k === 'deniz' ? 'lowpass' : 'bandpass'; f.frequency.value = k === 'deniz' ? 900 : 520; f.Q.value = k === 'deniz' ? .3 : 1.6; g.gain.value = v; l.frequency.value = k === 'deniz' ? .13 : .21; lg.gain.value = v * .55; l2.gain.value = k === 'deniz' ? 320 : 260; l.connect(lg); lg.connect(g.gain); l.connect(l2); l2.connect(f.frequency); s.connect(f); f.connect(g); g.connect(G); s.start(); l.start(); amb.s.push(s, l); }
  }

  // ---------- spiker: cihazda Türkçe ses varsa ve ayarlardan açıldıysa ----------
  let trv = null; const findV = () => { try { const V = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang)); trv = V.find(v => /natural|online/i.test(v.name)) || V[0] || null; } catch (e) { } }; try { findV(); speechSynthesis.onvoiceschanged = findV; } catch (e) { }
  function announce(s, o = {}) { if (!trv || !vol.sp || mute) return; try { const u = new SpeechSynthesisUtterance(s); u.voice = trv; u.lang = 'tr-TR'; u.pitch = .9; u.rate = o.r ?? 1.1; u.volume = Math.min(1, vol.s); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } }

  return {
    get on() { return !!ac && ac.state === 'running'; }, get ctx() { return ac; }, get hazir() { return !!sprite; }, get calan() { return cur && cur.id; }, get hasVoice() { return !!trv; }, play, voice, music, stopMusic: stopM, announce, dip,
    // ilk tıklamada çağrılır
    init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C({ latencyHint: 'interactive', sampleRate: 44100 }); } catch (e) { ac = new C(); } // 192 kHz ses kartında bellek dört kat şişmesin
      master = ac.createDynamicsCompressor(); master.threshold.value = -9; master.knee.value = 8; master.ratio.value = 4; master.attack.value = .004; master.release.value = .14; const sc = ac.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } const pg = ac.createGain(); pg.gain.value = .5; sc.curve = cu; master.connect(pg); pg.connect(sc); sc.connect(ac.destination);
      busS = ac.createGain(); busM = ac.createGain(); duck = ac.createGain(); lpM = ac.createBiquadFilter(); lpM.type = 'lowpass'; lpM.frequency.value = 19000; lpM.Q.value = .5; busS.connect(master); lpM.connect(duck); duck.connect(busM); busM.connect(master); this.setVol({});
      al('ses/efekt.mp3').then(b => { const d = b.getChannelData(0), n = b.sampleRate * .3 | 0; let m = 0, k = 0; for (let i = 0; i < n; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); k = i; } t0 = k / b.sampleRate + .2; sprite = b; }).catch(e => console.warn('efektler açılamadı', e)); if (want) music(want);
    },
    warm() { }, // eşleşme öncesi hazırlık gerekmez, bütün sesler tek dosyada
    setVol(v) { vol = { ...vol, ...v }; if (busS) { const n = ac.currentTime; busS.gain.setTargetAtTime(mute ? 0 : vol.s, n, .03); busM.gain.setTargetAtTime(mute ? 0 : vol.m, n, .03); } }, get vol() { return vol; }, set mute(v) { mute = v; this.setVol({}); }, suspend() { if (ac && ac.state === 'running') ac.suspend(); }, resume() { if (ac && ac.state === 'suspended') ac.resume(); },
  };
})();
