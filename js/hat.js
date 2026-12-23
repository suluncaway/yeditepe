// YEDİTEPE — çevrimiçi hat: iki cihazı birbirine bağlar, koparsa yeniden bağlar.
// Asıl yol doğrudan bağlantıdır (WebRTC). Yalnız tanışmak için PeerJS'in herkese açık sunucusu kullanılır; oraya oda kodu ve bağlantı bilgisi gider.
// Doğrudan yol kurulamazsa ya da maç ortasında koparsa veri yedek hattan geçer: herkese açık bir MQTT sunucusu, uçtan uca şifreli.
'use strict';

// ---- yedek hat ----
class Yedek {
  static SUNUCU = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  constructor(konu, anahtar, ben, al) {
    this.konu = 'yeditepe/' + konu + '/'; this.ben = ben; this.al = al; this.L = []; this.acik = 1; this.anahtar = null; this.no = 0; this.gor = new Map(); this.f = 0; this.tercih = -1; this.sec = -1;
    crypto.subtle.importKey('raw', Uint8Array.from(anahtar.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']).then(k => { this.anahtar = k; if (this.acik) for (const u of Yedek.SUNUCU) this.baglan(u); }).catch(e => console.warn('yedek hat', e));
  }
  metin(s) { const b = new TextEncoder().encode(s), r = new Uint8Array(b.length + 2); r[0] = b.length >> 8; r[1] = b.length & 255; r.set(b, 2); return r; }
  // MQTT 3.1.1 paketi: tür, değişken boylu uzunluk, gövde
  ham(h, tur, P) { let n = P.reduce((a, p) => a + p.length, 0); const bas = [tur]; do { let b = n & 127; n >>= 7; if (n) b |= 128; bas.push(b); } while (n); const r = new Uint8Array(bas.length + P.reduce((a, p) => a + p.length, 0)); r.set(bas); let o = bas.length; for (const p of P) { r.set(p, o); o += p.length; } try { h.w.send(r); } catch (e) { } }
  baglan(u) {
    let w; try { w = new WebSocket(u, 'mqtt'); } catch (e) { return; } const h = { u, w, i: Yedek.SUNUCU.indexOf(u), hazir: 0, duydu: -1e9, k: new Uint8Array(0) }; w.binaryType = 'arraybuffer'; this.L = this.L.filter(x => x.u !== u); this.L.push(h);
    w.onopen = () => this.ham(h, 0x10, [this.metin('MQTT'), [4, 2, 0, 45], this.metin('yt' + Hat.kimlik(18))]);
    w.onmessage = e => {
      const y = new Uint8Array(e.data); let b = y; if (h.k.length) { b = new Uint8Array(h.k.length + y.length); b.set(h.k); b.set(y, h.k.length); } let o = 0;
      while (o + 2 <= b.length) { let n = 0, s = 0, i = o + 1, d; do { if (i >= b.length || s > 21) { n = -1; break; } d = b[i++]; n |= (d & 127) << s; s += 7; } while (d & 128); if (n < 0 || i + n > b.length) break; this.gelen(h, b[o], b.subarray(i, i + n)); o = i + n; } h.k = b.slice(o); if (h.k.length > 20000) w.close();
    };
    w.onclose = () => { h.hazir = 0; clearInterval(h.z); if (this.acik) setTimeout(() => { if (this.acik && this.L.includes(h)) this.baglan(u); }, 2500); };
  }
  gelen(h, tur, g) {
    switch (tur & 0xf0) {
      case 0x20: if (g[1] === 0) this.ham(h, 0x82, [[0, 1], this.metin(this.konu + this.ben), [0]]); else h.w.close(); break;
      case 0x90: h.hazir = 1; clearInterval(h.z); h.z = setInterval(() => this.ham(h, 0xc0, []), 20000); if (this.hazir) this.hazir(); break;
      case 0x30: { const n = g[0] << 8 | g[1], y = g.slice(2 + n); if (y.length < 29 || y.length > 9000) return; crypto.subtle.decrypt({ name: 'AES-GCM', iv: y.subarray(0, 12), additionalData: new Uint8Array([1 - this.ben]) }, this.anahtar, y.subarray(12)).then(d => { if (!this.acik) return; d = new Uint8Array(d); const t = h.duydu = performance.now(), n = d[0] << 8 | d[1], o = this.gor.get(n); if (o && t - o.t < 20000) { if (o.i !== h.i) { this.f = lerp(this.f, (h.i ? -1 : 1) * Math.min(400, t - o.t), .25); this.tercih = this.f > 0 ? 1 : 0; } return; } this.gor.set(n, { i: h.i, t }); this.gor.delete(n - 600 & 65535); const L = this.L.filter(x => t - x.duydu < 3000); if (L.length < 2) this.tercih = h.i; this.al(d.subarray(2)); }).catch(() => { }); break; }
    }
  }
  // iki sunucudan hangisi hızlıysa oradan (karşı taraf ilk ulaşanı söyler); ara sıra ikisinden birden, ölçüm güncel kalsın
  async yolla(d, hepsi) { if (!this.anahtar || !this.L.some(h => h.hazir)) return; const no = this.no = this.no + 1 & 65535, b = new Uint8Array(d.length + 2); b[0] = no >> 8; b[1] = no & 255; b.set(d, 2); const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new Uint8Array([this.ben]) }, this.anahtar, b)), t = performance.now(), D = this.L.filter(h => h.hazir && h.w.readyState === 1 && h.w.bufferedAmount < 30000), s = !hepsi && no % 8 && D.find(h => h.i === this.sec && t - h.duydu < 3000); for (const h of s ? [s] : D) this.ham(h, 0x30, [this.metin(this.konu + (1 - this.ben)), iv, c]); }
  kapat() { this.acik = 0; for (const h of this.L) { clearInterval(h.z); try { h.w.close(); } catch (e) { } } this.L = []; }
}

const Hat = {
  SURUM: 5, // dövüş hesabı ya da mesaj biçimi değişince artır: farklı sürümler aynı maçı oynayamaz
  SUNUCU: 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', ON: 'yeditepe-', BUZ: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
  BEKLE: 90, // kopunca bu kadar saniye beklenir
  kod: '', ben: 0, acik: false, hat: '', rtt: 60, sap: 8, kopuk: 0, esik: 4000, giden: [], ws: null, pc: null, k: null, h: null, yd: null, adaylar: [],
  kimlik(n) { return [...crypto.getRandomValues(new Uint8Array(n))].map(v => (v % 36).toString(36)).join(''); },

  // o: {kod, ben} yeni oda; {…, oturum, jeton, konu, anahtar, donus: 1} yenilenen sayfadan aynı odaya dönüş
  ac(o) {
    this.kapat(); const g = o.ben && !o.oturum; Object.assign(this, { kod: o.kod, ben: o.ben, oturum: o.oturum || (g ? this.kimlik(16) : ''), konu: o.konu || (g ? this.kimlik(24) : ''), anahtar: o.anahtar || (g ? [...crypto.getRandomValues(new Uint8Array(32))].map(v => v.toString(16).padStart(2, '0')).join('') : ''), jeton: o.jeton || this.kimlik(14), donus: o.donus || 0, hayat: this.kimlik(10), kh: '', oluler: new Set(), giden: [], sg: 0, gelen: 0, acik: false, hat: '', rtt: 60, sap: 8, sif: 1, sonD: -1e9, sonY: -1e9, kopuk: 0, gitti: 0, tkZ: Infinity, yz: 0, wsZ: 0, pz: 0, dz: 0, dn: 0, cevap: 0, cevapT: 0, ek: null, yt: 0, kd: 0 });
    this.nb = setInterval(() => this.tik(), 250); this.baglan(); if (o.donus) this.yedekAc();
  },
  kapat() { clearInterval(this.nb); const { ws, pc, yd } = this; this.kod = ''; this.acik = false; this.hat = ''; this.ws = this.pc = this.k = this.h = this.yd = null; this.karsi = null; this.adaylar = []; this.giden = []; if (ws) try { ws.close(); } catch (e) { } if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { } } if (yd) yd.kapat(); },
  // son sözü söyle, yarım saniye sonra kapat (bu arada yeni oda açılabilir)
  ayril() { if (this.acik) this.yolla({ t: 'cik' }); const E = { ws: this.ws, pc: this.pc, yd: this.yd }; this.ws = this.pc = this.yd = null; this.kapat(); setTimeout(() => { if (E.ws) try { E.ws.close(); } catch (e) { } if (E.pc) { E.pc.onconnectionstatechange = null; try { E.pc.close(); } catch (e) { } } if (E.yd) E.yd.kapat(); }, 500); },
  bilgi() { return { kod: this.kod, ben: this.ben, oturum: this.oturum, jeton: this.jeton, konu: this.konu, anahtar: this.anahtar }; },

  // ---- tanışma sunucusu ----
  baglan() {
    if (this.ws || !this.kod) return; const id = this.ON + this.kod + (this.ben ? '-' + this.kimlik(6) : ''), w = this.ws = new WebSocket(`${this.SUNUCU}&id=${id}&token=${this.jeton}`), bu = () => this.ws === w; let kalp = 0;
    w.onopen = () => { kalp = setInterval(() => { if (bu() && w.readyState === 1) w.send('{"type":"HEARTBEAT"}'); else clearInterval(kalp); }, 5000); };
    w.onmessage = e => { if (!bu()) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } this.santral(m).catch(x => console.warn('çevrimiçi', x)); };
    // telefon başka uygulamaya geçince bağlantı kopar: aynı odayı yeniden aç
    w.onclose = () => { clearInterval(kalp); if (!bu()) return; this.ws = null; this.wsZ = performance.now() + (this.acik ? 3000 : 1500); if (!this.acik && !this.pc) Ag.durum('Eşleşme sunucusuna ulaşılamıyor. İnternetini kontrol et, deniyorum.'); };
  },
  // PeerJS'in belgelenmiş mesaj biçimi; eksik alanlı ya da geçersiz SDP'li mesajda sunucu göndereni düşürüyor
  soyle(type, dst, yuk, bag = this.bag) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, payload: { ...yuk, type: 'data', connectionId: bag }, dst })); },
  async santral(m) {
    const P = m.payload || {}, t = performance.now(); switch (m.type) {
      case 'OPEN': if (this.ben) { if (!this.dogru) this.teklif(); } else if (!this.acik) Ag.durum(this.donus ? 'Arkadaşın bekleniyor' : 'Arkadaşın bekleniyor. Bu ekran açık kalsın.'); break;
      case 'ID-TAKEN': if (this.ben) break; if (!this.acik && !this.donus) Ag.kur(); else { const w = this.ws; this.ws = null; this.wsZ = t + 2500; if (w) w.close(); } break;
      case 'EXPIRE': if (this.ben && !this.acik && !this.cevap) Ag.durum(this.donus ? 'Arkadaşına ulaşılamıyor, deniyorum.' : 'Bu kodla açık oda bulunamadı, deniyorum. Kodu ve arkadaşının ekranını kontrol et.'); break;
      case 'OFFER': {
        if (this.ben || !P.sdp || typeof m.src !== 'string') return; const M = P.metadata || {}, bag = String(P.connectionId || '').slice(0, 40), red = x => this.soyle('ANSWER', m.src, { sdp: { type: 'answer', sdp: 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n' }, metadata: { dolu: 1, ...x } }, bag);
        if (M.s !== this.SURUM) { red({ s: this.SURUM }); if (!this.acik) Ag.durum('Arkadaşının oyunu eski sürüm. Sayfayı yenileyip kodu yeniden yazsın.'); return; }
        if (![[M.o, /^[a-z0-9]{16}$/], [M.k, /^[a-z0-9]{24}$/], [M.a, /^[0-9a-f]{64}$/]].every(([v, r]) => typeof v === 'string' && r.test(v))) return;
        if (this.oturum && this.oturum !== M.o && (this.acik || this.donus || this.pc && ['connected', 'connecting'].includes(this.pc.connectionState))) return red();
        if (this.oturum !== M.o && this.yd) { this.yd.kapat(); this.yd = null; } this.oturum = M.o; this.konu = M.k; this.anahtar = M.a; this.karsi = m.src; this.bag = bag; if (!this.acik) Ag.durum('Arkadaşın geldi, bağlanıyor'); if (!this.yz) this.yz = t + 3500;
        const pc = this.kisi(); pc.ondatachannel = e => this.kanal(e.channel); await pc.setRemoteDescription(P.sdp); this.adayBosalt(pc); await pc.setLocalDescription(await pc.createAnswer()); if (this.pc === pc) this.soyle('ANSWER', m.src, { sdp: pc.localDescription, metadata: { s: this.SURUM } }, bag); break;
      }
      case 'ANSWER':
        if (!this.ben || !this.pc || P.connectionId !== this.bag) return; if (P.metadata && P.metadata.dolu) { const s = P.metadata.s; if (this.acik) return; this.kapat(); Ag.durum(s && s !== this.SURUM ? 'Sürümleriniz farklı. İkiniz de sayfayı yenileyip yeniden buluşun.' : 'Bu oda dolu.'); return; }
        if (this.pc.signalingState !== 'have-local-offer' || !P.sdp) return; this.cevap = 1; if (!this.cevapT) this.cevapT = t; if (!this.yz) this.yz = t + 3500; if (!this.acik) Ag.durum('Oda bulundu, bağlanıyor'); { const pc = this.pc; await pc.setRemoteDescription(P.sdp); this.adayBosalt(pc); } break;
      case 'CANDIDATE': if (!P.candidate || P.connectionId !== this.bag || (!this.ben && m.src !== this.karsi)) return; if (this.pc && this.pc.remoteDescription) await this.pc.addIceCandidate(P.candidate).catch(() => { }); else if (this.adaylar.length < 40) this.adaylar.push(P.candidate); break;
    }
  },
  adayBosalt(pc) { const L = this.adaylar; this.adaylar = []; for (const a of L) pc.addIceCandidate(a).catch(() => { }); },
  kisi() {
    if (this.pc) { this.pc.onconnectionstatechange = null; this.pc.close(); } this.k = this.h = null; if (!this.ben) this.adaylar = []; const pc = this.pc = new RTCPeerConnection({ iceServers: this.BUZ });
    pc.onicecandidate = e => { if (e.candidate && this.pc === pc) this.soyle('CANDIDATE', this.karsi, { candidate: e.candidate }); };
    pc.onconnectionstatechange = () => { if (this.pc !== pc) return; const s = pc.connectionState; if (s === 'failed' || s === 'closed') { this.sonD = -1e9; if (this.ben) this.tkZ = Math.min(this.tkZ, performance.now() + (this.hat === 'y' ? 4000 : 400)); } }; return pc;
  },
  // konuk arar, odayı kuran yanıtlar. Yedek hat çalışırken doğrudan yol seyrek denenir.
  async teklif() {
    if (!this.ben || !this.kod) return; const t = performance.now(); if (!this.ws || this.ws.readyState !== 1) { this.tkZ = t + 2000; if (!this.ws && t >= this.wsZ) this.baglan(); return; }
    this.dn++; this.tkZ = this.hat === 'y' ? this.dn > 5 ? Infinity : t + 6000 * 2 ** Math.min(4, this.dn) : t + 6500; this.cevap = 0; this.adaylar = []; this.karsi = this.ON + this.kod; this.bag = 'dc_' + this.kimlik(12); const pc = this.kisi(); this.kanal(pc.createDataChannel('k', { ordered: true })); this.kanal(pc.createDataChannel('h', { ordered: false, maxRetransmits: 0 }));
    await pc.setLocalDescription(await pc.createOffer()); if (this.pc === pc) this.soyle('OFFER', this.karsi, { sdp: pc.localDescription, label: 'yeditepe', reliable: true, serialization: 'json', metadata: { s: this.SURUM, o: this.oturum, k: this.konu, a: this.anahtar } });
  },
  kanal(c) {
    if (c.label === 'k') this.k = c; else if (c.label === 'h') { this.h = c; c.binaryType = 'arraybuffer'; } else return;
    c.onclose = () => { if (c === this.k && performance.now() - this.sonD < 3000) { this.gitti = 1; this.sonD = -1e9; } }; // ağ giderse kanal açık görünür, karşı sayfa kapanırsa hemen kapanır
    c.onopen = () => { if (c === this.k || c === this.h) this.nabiz(); }; c.onmessage = e => { if (c === this.k && typeof e.data === 'string' || c === this.h && e.data instanceof ArrayBuffer) this.al(e.data, 0); };
  },
  yedekAc() { if (this.yd || !this.konu || !this.anahtar || !crypto.subtle) return; const y = this.yd = new Yedek(this.konu, this.anahtar, this.ben, d => { if (this.yd !== y || !d.length) return; if (d[0] === 1) this.al(d.slice(1).buffer, 1); else this.al(new TextDecoder().decode(d.subarray(1)), 1); }); y.hazir = () => { if (this.yd === y) this.nabiz(); }; if (!this.acik) Ag.durum('Hatlarınız doğrudan bağlanamadı, yedek hat deneniyor'); },

  // ---- gönder, al ----
  get dogru() { return !!(this.k && this.h && this.k.readyState === 'open' && this.h.readyState === 'open' && performance.now() - this.sonD < this.esik); },
  ham(z) {
    const iki = z instanceof ArrayBuffer, D = iki ? this.h : this.k, x = iki ? z : JSON.stringify({ h: this.hayat, k: this.kh, a: this.gelen, s: this.SURUM, ...z }); if (D && D.readyState === 'open' && D.bufferedAmount < 40000) try { D.send(x); } catch (e) { }
    if (this.yd && !this.dogru) { if (iki) { const t = performance.now(); if (t - this.yt < 28) return; this.yt = t; } const u = iki ? new Uint8Array(z) : new TextEncoder().encode(x), b = new Uint8Array(u.length + 1); b[0] = iki ? 1 : 0; b.set(u, 1); this.yd.yolla(b, !iki && z.z !== undefined).catch(() => { }); }
  },
  nabiz() { const t = performance.now(), e = this.ek; this.pz = t; this.ham({ z: Math.round(t), d: this.dogru ? 1 : 0, v: this.yd ? this.yd.tercih : -1, ...(e ? { y: e[0], b: Math.round(t - e[1]) } : {}) }); },
  // kaybolmayan mesaj: karşı taraf aldığını söyleyene kadar saklanır, hat değişse de sırası bozulmadan ve bir kez ulaşır
  yolla(m) { if (!this.kod) return; const g = { n: ++this.sg, m, t: performance.now() }; this.giden.push(g); if (this.kh) this.ham({ n: g.n, m }); },
  al(x, yol) {
    const t = performance.now(); if (typeof x !== 'string') { if (!this.kh) return; if (yol) this.sonY = t; else this.sonD = t; Ag.paket(x); return; }
    if (x.length > 6000) return; let z; try { z = JSON.parse(x); } catch (e) { return; } if (!z || typeof z !== 'object') return; if (z.s !== this.SURUM) { if (z.t || z.s) Ag.surumFark(); return; }
    if (typeof z.h !== 'string' || !/^[a-z0-9]{10}$/.test(z.h) || this.oluler.has(z.h)) return; if (z.g) { if (z.h === this.kh) { this.gitti = 1; this.sonD = this.sonY = -1e9; } return; } if (yol) this.sonY = t; else this.sonD = t; this.gitti = 0;
    if (z.h !== this.kh) { const ilk = !this.kh; if (!ilk) { this.oluler.add(this.kh); this.giden = []; this.sg = 0; } this.kh = z.h; this.gelen = 0; this.acik = true; this.kopuk = 0; this.sif = 1; this.nabiz(); Ag.baglandi(ilk); if (!this.kod) return; }
    if (z.d !== undefined) this.kd = z.d; if (this.yd && Number.isInteger(z.v)) this.yd.sec = z.v; if (Number.isFinite(z.z)) this.ek = [z.z, t]; if (z.k === this.hayat) { if (Number.isFinite(z.y)) this.olc(t - z.y - (+z.b || 0)); if (z.a > 0) this.giden = this.giden.filter(g => g.n > z.a); if (z.m && typeof z.m === 'object' && Number.isInteger(z.n)) { const yeni = z.n === this.gelen + 1; if (yeni) this.gelen++; if (z.n <= this.gelen) this.ham({}); if (yeni) Ag.mesaj(z.m); } }
  },
  olc(r) { if (!(r >= -2 && r < 5000)) return; r = Math.max(1, r); if (this.sif) { this.sif = 0; this.rtt = r; this.sap = r * .1; return; } this.sap = lerp(this.sap, Math.abs(r - this.rtt), .08); this.rtt = lerp(this.rtt, r, .08); },

  // ---- saniyede dört kez: hat sağlam mı? ----
  tik() {
    const t = performance.now(), d = this.dogru; if (t - this.pz >= 450) this.nabiz(); if (this.kh) { const b = d ? 1200 : clamp(this.rtt * 2, 300, 900); for (const g of this.giden) if (t - g.t > b) { g.t = t; this.ham({ n: g.n, m: g.m }); } }
    // ses kesilir kesilmez yedek hattı hazırla: doğrudan yol gerçekten gittiyse oyun oradan sürer, gitmediyse kullanılmadan kapanır
    if (this.acik && t - this.sonD > this.esik * .5) this.yedekAc();
    const hat = d ? 'd' : this.yd && t - this.sonY < 3000 ? 'y' : ''; if (hat !== this.hat) { const e = this.hat; this.hat = hat; this.sif = 1; if (e === 'd') { this.dn = 0; this.tkZ = t + (this.gitti || !this.pc || ['failed', 'closed'].includes(this.pc.connectionState) ? 300 : 2000); } if (this.acik) Ag.hatDegisti(hat, e); }
    if (d) { if (!this.dz) this.dz = t; this.dn = 0; this.tkZ = t + 2000; if (this.yd && this.kd && t - this.dz > 8000) { this.yd.kapat(); this.yd = null; } if (this.ben && this.ws && t - this.dz > 5000) { const w = this.ws; this.ws = null; w.close(); } }
    else { this.dz = 0; if (!this.acik && this.yz && t > this.yz) this.yedekAc(); if (this.ben && t >= this.tkZ) this.teklif().catch(x => console.warn('çevrimiçi', x)); }
    if (!this.kod) return; if (!this.ws && t >= this.wsZ && (!this.ben || !d)) this.baglan();
    if (!this.acik && this.ben && this.cevapT && t - this.cevapT > 20000 && t - this.cevapT < 20300) Ag.durum('Hatlarınız bağlanamadı, denemeyi sürdürüyorum. Biriniz Wi-Fi’dan mobil veriye ya da mobil veriden Wi-Fi’ye geçerse genelde düzelir.');
    if (this.acik) { this.kopuk = hat ? 0 : this.kopuk + .25; Ag.nabiz(); if (this.kopuk >= this.BEKLE) Ag.koptu(); }
  },
  // telefon uyanınca ya da internet değişince beklemeden yeniden dene
  uyan() { if (!this.kod) return; const t = performance.now(); this.wsZ = 0; if (!this.ws) this.baglan(); if (this.acik && t - this.sonD > 1500) { this.dn = 0; this.tkZ = Math.min(this.tkZ, t + 300); } this.nabiz(); },
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) Hat.uyan(); });
addEventListener('online', () => Hat.uyan());
if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', () => Hat.uyan());
