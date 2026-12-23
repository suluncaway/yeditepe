// YEDİTEPE — çevrimiçi: iki ayrı telefon ya da bilgisayar, beş haneli oda koduyla.
// Cihazlar birbirine doğrudan bağlanır (WebRTC). Yalnız tanışma için PeerJS'in herkese açık sunucusu kullanılır; oraya sadece oda kodu ve bağlantı bilgisi gider.
// Ağdan yalnız tuşlar geçer: iki cihaz da aynı tohumla, aynı matematikle, aynı kareyi hesaplar.
'use strict';

// ---- Her tarayıcıda bit bit aynı sonucu veren matematik (sin, cos ve benzerleri tarayıcıya göre son hanede değişir) ----
const DM = (() => {
  const P1 = 1.57079632673412561417, P2 = 6.07710050650619224932e-11, HP = PI / 2, sq = Math.sqrt, rd = Math.round, ab = Math.abs, L2 = 0.6931471805599453;
  const ks = x => { const z = x * x; return x + x * z * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
  const kc = x => { const z = x * x; return 1 - z * .5 + z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11))))); };
  const sin = x => { const n = rd(x / HP), y = x - n * P1 - n * P2; switch (n & 3) { case 0: return ks(y); case 1: return kc(y); case 2: return -ks(y); default: return -kc(y); } };
  const cos = x => { const n = rd(x / HP), y = x - n * P1 - n * P2; switch (n & 3) { case 0: return kc(y); case 1: return -ks(y); case 2: return -kc(y); default: return ks(y); } };
  const A = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
  const ka = x => { const z = x * x; let s = 0; for (let i = 10; i >= 0; i--) s = A[i] + z * s; return x - x * z * s; }, at = x => x > .4142135623730951 ? PI / 4 + ka((x - 1) / (x + 1)) : ka(x);
  const atan = x => { const a = ab(x), r = a > 1 ? HP - at(1 / a) : at(a); return x < 0 ? -r : r; };
  const atan2 = (y, x) => { if (x === 0 && y === 0) return 0; if (x === 0) return y > 0 ? HP : -HP; const r = atan(y / x); return x > 0 ? r : y >= 0 ? r + PI : r - PI; };
  const exp = x => { if (x !== x) return x; if (x > 700) return Infinity; if (x < -700) return 0; let k = rd(x / L2); const r = x - k * L2; let s = 1; for (let i = 13; i > 0; i--) s = 1 + r / i * s; const m = k < 0 ? .5 : 2; for (k = ab(k); k > 0; k--) s *= m; return s; };
  const log = x => { if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let k = 0; while (x > 1.4142135623730951) { x *= .5; k++; } while (x < .7071067811865476) { x *= 2; k--; } const f = (x - 1) / (x + 1), z = f * f; let s = 0; for (let i = 21; i > 0; i -= 2) s = 1 / i + z * s; return 2 * f * s + k * L2; };
  const pow = (a, b) => { if (b === (b | 0) && ab(b) <= 64) { let r = 1, n = ab(b), q = a; while (n) { if (n & 1) r *= q; q *= q; n >>= 1; } return b < 0 ? 1 / r : r; } if (b === .5) return sq(a); if (a === 0) return b > 0 ? 0 : Infinity; return a < 0 ? NaN : exp(b * log(a)); };
  return { sin, cos, tan: x => sin(x) / cos(x), atan, atan2, asin: x => atan2(x, sq(1 - x * x)), acos: x => atan2(sq(1 - x * x), x), exp, log, pow, hypot: (...v) => { let s = 0; for (const x of v) s += x * x; return sq(s); }, cbrt: x => x < 0 ? -pow(-x, 1 / 3) : pow(x, 1 / 3), tanh: x => { const a = exp(x), b = exp(-x); return a === Infinity ? 1 : b === Infinity ? -1 : (a - b) / (a + b); }, sinh: x => (exp(x) - exp(-x)) / 2, cosh: x => (exp(x) + exp(-x)) / 2, log2: x => log(x) / L2, log10: x => log(x) / 2.302585092994046 };
})();
const Saf = {
  on: 0, asil: {}, rast: Math.random,
  // fn'i tohumlu rastgelelik ve ortak matematikle çalıştır
  yap(tohum, fn) { if (this.on) return fn(); const M = Math; for (const k in DM) { this.asil[k] = M[k]; M[k] = DM[k]; } M.random = rngSeed(tohum | 0); this.on = 1; try { return fn(); } finally { for (const k in DM) M[k] = this.asil[k]; M.random = this.rast; this.on = 0; } },
  // ses, parçacık ve gösterge cihaza göre değişir: tohumlu diziden sayı çekmesinler
  dis(o, L) { for (const k of L || Object.keys(o)) { const f = o[k]; if (typeof f !== 'function') continue; o[k] = function (...a) { if (!Saf.on) return f.apply(this, a); const r = Math.random; Math.random = Saf.rast; try { return f.apply(this, a); } finally { Math.random = r; } }; } },
};
Saf.dis(FX); Saf.dis(SFX); Saf.dis(App, ['olay']);

const AG_ATLA = 1 << 10, AG_BASTAN = 1 << 11;
const agKod = (q, ek = 0) => { let v = (q.x + 1) | (q.y + 1) << 2 | ek; BTN.forEach((b, i) => { if (q[b]) v |= 16 << i; }); return v; };
const agCoz = v => { const q = { x: clamp((v & 3) - 1, -1, 1), y: clamp((v >> 2 & 3) - 1, -1, 1) }; BTN.forEach((b, i) => { q[b] = v >> 4 + i & 1; }); return q; };

const Ag = {
  SUNUCU: 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', ON: 'yeditepe-',
  BUZ: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
  SITE: 'https://suluncaway.github.io/yeditepe/',
  acik: false, ben: 0, kod: '', ws: null, pc: null, k: null, h: null, m: null, rtt: 60, oyn: 0, uz: null, hazirlar: {}, istek: [0, 0], davet: null,
  // yapay sayfa çerçevesinde dış bağlantı kapalı: orada oyun sitesine yönlendir
  get kapali() { return window.top !== window.self || !!window.claude || /claude(usercontent)?\.(ai|com)$/.test(location.hostname) || typeof RTCPeerConnection === 'undefined'; },

  // ---- ekranlar ----
  menu() {
    if (this.kapali) { const p = el('', `Çevrimiçi oyun için iki telefon da oyunun kendi sitesini açmalı: <a href="${this.SITE}" target="_blank" rel="noopener">${this.SITE.replace('https://', '')}</a>`, 'p'); UI.over(UI.pano('Arkadaşınla oyna', p, UI.list([['Tamam', () => UI.close()]], 'yat'))); return; }
    UI.over(UI.pano('Arkadaşınla oyna', el('', 'Biriniz oda kurar, öbürü beş haneli kodu yazar. Herkes kendi telefonundan ya da bilgisayarından oynar.', 'p'), UI.list([['Oda kur', () => this.kur()], ['Odaya katıl', () => this.katilEkran()], ['Geri', () => UI.close()]])));
  },
  durum(t) { this.sonDurum = t; const e = $('.agdurum'); if (e) e.textContent = t; },
  kapat() { this.birak(); UI.close(); },
  kur(kod) {
    this.birak(); this.ben = 0; this.kod = kod || String(10000 + Math.random() * 90000 | 0); const link = location.origin + location.pathname + '?oda=' + this.kod;
    const p = UI.pano('Oda kodun', el('odakod', [...this.kod].map(c => `<span class="yildiz"><span></span><b>${c}</b></span>`).join('')), el('agdurum', 'Oda hazırlanıyor', 'p'), UI.list([[navigator.share ? 'Linki gönder' : 'Linki kopyala', async b => { try { if (navigator.share) await navigator.share({ title: 'Yeditepe', text: `Yeditepe'de dövüşelim. Oda kodu: ${this.kod}`, url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Link kopyalandı'; } } catch (e) { if (e && e.name !== 'AbortError') this.durum(link); } }], ['Vazgeç', () => this.kapat()]], 'yat'));
    $('.odakod', p).setAttribute('aria-label', 'Oda kodu ' + this.kod); p.key = a => { if (a === 'back') { this.kapat(); return true; } }; if (UI.ov.length) UI.close(); UI.over(p); this.baglan(this.ON + this.kod);
  },
  katilEkran(kod = '') {
    const i = el('odagir', '', 'input'); Object.assign(i, { type: 'text', inputMode: 'numeric', maxLength: 5, placeholder: '00000', value: kod, autocomplete: 'off' }); i.setAttribute('aria-label', 'Beş haneli oda kodu'); i.setAttribute('pattern', '[0-9]*'); i.dataset.f = 1;
    const git = () => { const v = i.value.replace(/\D/g, ''); if (v.length !== 5) { this.durum('Kod beş rakam olmalı.'); i.focus(); return; } i.blur(); this.katil(v); };
    i.oninput = () => { i.value = i.value.replace(/\D/g, '').slice(0, 5); if (i.value.length === 5) git(); }; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); git(); } else if (e.key === 'Escape') this.kapat(); e.stopPropagation(); };
    const p = UI.pano('Oda kodunu yaz', i, el('agdurum', 'Kod, odayı kuran arkadaşının ekranında.', 'p'), UI.list([['Katıl', git], ['Vazgeç', () => this.kapat()]], 'yat')); $$('.liste button', p).forEach(b => delete b.dataset.f); p.key = a => { if (a === 'back') { this.kapat(); return true; } }; if (UI.ov.length) UI.close(); UI.over(p);
  },
  katil(kod) { this.birak(); this.ben = 1; this.kod = kod; this.deneme = 0; this.t0 = performance.now(); this.durum('Oda aranıyor'); this.baglan(this.ON + kod + '-' + Math.random().toString(36).slice(2, 8)); },

  // ---- tanışma ----
  baglan(id) {
    this.id = id; this.jeton = this.jeton || Math.random().toString(36).slice(2); const w = this.ws = new WebSocket(`${this.SUNUCU}&id=${id}&token=${this.jeton}`), bu = () => this.ws === w;
    clearInterval(this.kalp); this.kalp = setInterval(() => { if (bu() && w.readyState === 1) w.send('{"type":"HEARTBEAT"}'); }, 5000);
    w.onmessage = e => { if (!bu()) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } this.santral(m).catch(x => console.warn('çevrimiçi', x)); };
    // telefon başka uygulamaya geçince bağlantı kopar: aynı odayı yeniden aç
    w.onclose = () => { if (!bu()) return; this.ws = null; if (!this.acik && !this.pc) { this.durum('Eşleşme sunucusuna ulaşılamıyor. İnternetini kontrol et, deniyorum.'); this.yeniden = setTimeout(() => { if (!this.ws && !this.acik && this.kod) this.baglan(id); }, 1500); } };
  },
  // PeerJS'in belgelenmiş mesaj biçimi; eksik alanlı mesajı sunucu kabul etmiyor
  soyle(type, dst, yuk, bag = this.bag) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, payload: { ...yuk, type: 'data', connectionId: bag }, dst })); },
  async santral(m) {
    const P = m.payload || {}; switch (m.type) {
      case 'OPEN': if (this.ben) this.teklif(); else this.durum('Arkadaşın bekleniyor. Bu ekran açık kalsın.'); break;
      case 'ID-TAKEN': if (!this.ben) this.kur(); break;
      case 'EXPIRE': if (this.ben && !this.cevap) this.durum('Bu kodla açık oda bulunamadı, deniyorum. Kodu ve arkadaşının ekranını kontrol et.'); break;
      case 'OFFER': { if (this.ben || !P.sdp) return; if (this.karsi && this.karsi !== m.src && this.pc && ['connected', 'connecting'].includes(this.pc.connectionState)) { this.soyle('ANSWER', m.src, { sdp: { type: 'answer', sdp: '' }, metadata: { dolu: 1 } }, String(P.connectionId || '')); return; } this.karsi = m.src; this.bag = String(P.connectionId || '').slice(0, 40); this.durum('Arkadaşın geldi, bağlanıyor'); const pc = this.kisi(); pc.ondatachannel = e => this.kanal(e.channel); await pc.setRemoteDescription(P.sdp); this.adayBosalt(); await pc.setLocalDescription(await pc.createAnswer()); if (this.pc === pc) this.soyle('ANSWER', m.src, { sdp: pc.localDescription }); break; }
      case 'ANSWER': if (!this.ben || !this.pc) return; if (P.connectionId !== this.bag) return; if (P.metadata && P.metadata.dolu) { this.birak(); this.durum('Bu oda dolu.'); return; } if (this.pc.signalingState !== 'have-local-offer' || !P.sdp) return; this.cevap = 1; this.durum('Oda bulundu, bağlanıyor'); await this.pc.setRemoteDescription(P.sdp); this.adayBosalt(); break;
      case 'CANDIDATE': if (!P.candidate || P.connectionId !== this.bag || (!this.ben && m.src !== this.karsi)) return; if (this.pc && this.pc.remoteDescription) await this.pc.addIceCandidate(P.candidate).catch(() => { }); else if (this.adaylar.length < 40) this.adaylar.push(P.candidate); break;
    }
  },
  adaylar: [], adayBosalt() { const L = this.adaylar; this.adaylar = []; for (const a of L) this.pc.addIceCandidate(a).catch(() => { }); },
  kisi() {
    if (this.pc) { this.pc.onconnectionstatechange = null; this.pc.close(); } this.k = this.h = null; const pc = this.pc = new RTCPeerConnection({ iceServers: this.BUZ });
    pc.onicecandidate = e => { if (e.candidate && this.pc === pc) this.soyle('CANDIDATE', this.karsi, { candidate: e.candidate }); };
    pc.onconnectionstatechange = () => { if (this.pc !== pc) return; const s = pc.connectionState; if (s === 'failed' || s === 'closed') { if (this.acik) this.koptu(); else if (this.ben) this.cevapsiz(); else { this.durum('Bağlantı kurulamadı, arkadaşın yeniden deniyor.'); this.karsi = null; } } }; return pc;
  },
  async teklif() {
    clearTimeout(this.tk); if (this.acik || !this.ben) return; this.cevap = 0; this.adaylar = []; this.karsi = this.ON + this.kod; this.bag = 'dc_' + Math.random().toString(36).slice(2); const pc = this.kisi(); this.kanal(pc.createDataChannel('k', { ordered: true })); this.kanal(pc.createDataChannel('h', { ordered: false, maxRetransmits: 0 }));
    await pc.setLocalDescription(await pc.createOffer()); if (this.pc !== pc) return; this.soyle('OFFER', this.karsi, { sdp: pc.localDescription, label: 'yeditepe', reliable: true, serialization: 'json' }); this.tk = setTimeout(() => { if (this.pc !== pc || this.acik) return; if (!this.cevap) this.teklif(); else this.tk = setTimeout(() => { if (this.pc === pc && !this.acik) this.cevapsiz(); }, 9000); }, 6500);
  },
  cevapsiz() { clearTimeout(this.tk); if (++this.deneme < 3) { this.durum('Bağlantı kurulamadı, bir daha deniyorum.'); this.teklif(); return; } this.birak(); this.durum('Hatlarınız birbirine doğrudan bağlanamadı. Mobil veride olan Wi-Fi’ye geçsin ya da biriniz öbürünün kişisel erişim noktasına bağlansın, sonra kodu yeniden yazın.'); },
  kanal(c) {
    if (c.label === 'k') this.k = c; else if (c.label === 'h') { this.h = c; c.binaryType = 'arraybuffer'; } else return;
    c.onopen = () => { if (this.k && this.h && this.k.readyState === 'open' && this.h.readyState === 'open' && !this.acik) this.baglandi(); };
    c.onmessage = e => { if (c === this.h) this.paket(e.data); else if (c === this.k) { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') this.mesaj(m); } }; c.onclose = () => { if (this.acik && (c === this.k || c === this.h)) this.koptu(); };
  },
  baglandi() {
    this.acik = true; clearTimeout(this.tk); clearInterval(this.kalp); if (this.ws) { const w = this.ws; this.ws = null; w.close(); } this.uz = null; this.istek = [0, 0]; this.hazirlar = {}; this.rtt = 60; this.son = performance.now();
    this.pg = setInterval(() => this.yolla({ t: 'p', a: performance.now() }), 700); this.yolla({ t: 'p', a: performance.now() }); SFX.play('gong'); this.durum('Bağlandınız'); this.skor = [0, 0]; this.oyn = 0; this.secime(1);
  },
  birak() {
    this.kod = ''; this.acik = false; this.m = null; clearInterval(this.kalp); clearInterval(this.pg); clearTimeout(this.tk); clearTimeout(this.yeniden); const w = this.ws, pc = this.pc; this.ws = this.pc = this.k = this.h = null; this.karsi = null; this.cevap = 0; this.adaylar = []; this.perde('');
    if (w) try { w.close(); } catch (e) { } if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { } }
  },
  koptu(neden) { if (!this.acik) return; this.birak(); App.live = false; App.paused = false; Dok.show(false); const p = UI.pano(neden || 'Bağlantı koptu', el('', neden ? 'Yeni bir oda kurup yine çağırabilirsin.' : 'Arkadaşının interneti gitmiş ya da oyunu kapatmış olabilir.', 'p'), UI.list([['Yeni oda', () => { this.sonra(() => { App.menu(); this.kur(); }); }], ['Ana menü', () => this.sonra(() => App.menu())]], 'yat')); p.key = a => { if (a === 'back') { this.sonra(() => App.menu()); return true; } }; UI.over(p); },
  async sonra(f) { while (App.gec) await bekle(50); App.gecis(f); },
  cik() { if (this.acik) { this.yolla({ t: 'cik' }); setTimeout(() => this.birak(), 120); this.acik = false; } this.sonra(() => App.menu()); },
  yolla(m) { if (this.k && this.k.readyState === 'open') try { this.k.send(JSON.stringify(m)); } catch (e) { } },

  // ---- karşıdan gelen (güvenilmez: her değer sınırlanır) ----
  mesaj(m) {
    if (!this.acik) return; this.son = performance.now(); const usta = i => Number.isInteger(i) && i >= 0 && i < ROSTER.length; switch (m.t) {
      case 'p': this.yolla({ t: 'q', a: m.a }); break;
      case 'q': { const r = performance.now() - m.a; if (r >= 0 && r < 5000) { this.sap = lerp(this.sap || 0, Math.abs(r - this.rtt), .2); this.rtt = lerp(this.rtt, r, .25); } break; }
      case 'im': case 'kilit': if (!usta(m.i)) return; this.uz = { i: m.i, k: m.t === 'kilit' ? 1 : 0 }; if (this.uzak) this.uzak(); break;
      case 'sec': this.secime(1); break;
      case 'mac': if (!this.ben || !CHARS[m.a] || !CHARS[m.b] || !STAGES[m.st] || !Number.isInteger(m.no)) return; this.oyna({ no: m.no, a: m.a, b: m.b, st: m.st, tohum: m.tohum | 0, sure: clamp(+m.sure || 99, 30, 180), raunt: clamp(m.raunt | 0, 1, 3), giris: !!m.giris }); break;
      case 'hazir': this.hazirlar[m.no] = 1; break;
      case 'dur': this.rakipDur = m.v ? 1 : 0; break;
      case 'iste': this.istek[1 - this.ben] = 1; this.rovans(); break;
      case 'd': if (this.m && this.ben && m.no === this.m.no && Array.isArray(m.v)) this.denetle(m); break;
      case 'esit': if (this.m && !this.ben) this.m.bastan = 1; break;
      case 'cik': this.koptu('Arkadaşın ayrıldı'); break;
    }
  },

  saf(o, fn) { return Saf.yap(o.tohum, fn); }, duz(o, fn) { return fn(); },

  // ---- akış ----
  async secime(q) { if (!q) this.yolla({ t: 'sec' }); this.m = null; this.uz = null; this.istek = [0, 0]; this.perde(''); while (App.gec) await bekle(40); if (this.acik) App.secim('ag'); },
  mekanda() { if (this.ben) { const s = UI.cur, e = s && $('.ust', s); if (e) e.textContent = 'Mekânı arkadaşın seçiyor'; } else App.mekan(); },
  baslat(st, giris = 1) { if (!this.acik) return; const o = { t: 'mac', no: ++this.oyn, a: App.P[0], b: App.P[1], st, tohum: Math.random() * 2 ** 31 | 0, sure: Ayar.sure, raunt: Ayar.raunt, giris }; this.yolla(o); this.oyna(o); },
  async oyna(o) { this.istek = [0, 0]; this.oyn = o.no; this.rakipDur = 0; while (App.gec) await bekle(40); if (!this.acik) return; App.P = [o.a, o.b]; App.stage = o.st; App.mode = 'ag'; App.dovus({ ag: o, noIntro: !o.giris }); },
  // iki taraf da mekânı yükleyince aynı anda başla
  async esles(G, o) { this.yolla({ t: 'hazir', no: o.no }); const t0 = performance.now(); while (this.acik && !this.hazirlar[o.no] && this.oyn === o.no) { await bekle(30); if (performance.now() - t0 > 60000) this.koptu(); } if (!this.acik || this.oyn !== o.no) return false; this.m = { G, no: o.no, tohum: o.tohum, n: 0, yaz: 0, var: 0, onay: 0, ben: [], el: [], sk: 0, an: {}, bek: [], fark: 0, dur0: 0 }; return true; },
  rozet(G) { const s = HUD.s[this.ben]; HUD.r.classList.add('ben' + this.ben); $('.ad', s.y).append(el('sen', 'Sen', 'i')); this.pe = el('agping'); HUD.r.append(this.pe); },
  sonuc(w) {
    this.m = null; App.live = false; Dok.show(false); HUD.hide(true); const G = App.G, d = w < 0 ? null : G.f[w], ben = w === this.ben; G.ox = innerWidth > innerHeight ? -.95 : 0; this.skor = this.skor || [0, 0]; if (w >= 0) this.skor[w]++;
    const s = el('scr sonuc', `<h2>${d ? ben ? 'Kazandın' : ad(d.id) + ' kazandı' : 'Berabere'}</h2><p>${d ? pick(d.d.lines.win) : 'İki usta, bir çay. Tekrar?'}</p><p class="soz">Sen ${this.skor[this.ben]}, arkadaşın ${this.skor[1 - this.ben]}</p>`), b = UI.list([['Rövanş', b => { if (this.istek[this.ben]) return; this.istek[this.ben] = 1; b.textContent = 'Rövanş: arkadaşın bekleniyor'; this.yolla({ t: 'iste' }); this.rovans(); }], ['Karakter değiştir', () => this.secime()], ['Ayrıl', () => this.cik()]]); s.append(b, el('agdurum', this.istek[1 - this.ben] ? 'Arkadaşın rövanş istiyor' : '', 'p')); s.back = () => this.cik(); UI.open(s); if (d) SFX.announce(ad(d.id) + ' kazandı');
  },
  rovans() { if (this.istek[0] && this.istek[1]) { if (!this.ben) this.baslat(App.stage, 0); } else if (this.istek[1 - this.ben]) this.durum('Arkadaşın rövanş istiyor'); },

  // ---- eş adımlı oynatma ----
  get gecikme() { return clamp(Math.ceil((this.rtt / 2 + Math.min(40, (this.sap || 0) * 1.5) + 4) / 16.7) + 1, 2, 9); },
  adim(G, last) {
    const m = this.m; if (G.skip && !m.sk) { G.skip = 0; m.atla = 1; } const D = this.gecikme;
    while (m.yaz <= m.n + D) { let ek = 0; if (m.atla) { ek |= AG_ATLA; m.atla = 0; } if (m.bastan) { ek |= AG_BASTAN; m.bastan = 0; } m.ben[m.yaz++] = m.n || m.yaz > D ? agKod(Input.sample(0), ek) : agKod({ x: 0, y: 0 }, ek); }
    if (m.var <= m.n) { const t = performance.now(); if (!m.dur0) m.dur0 = t; if (t - (m.gon || 0) > 40) this.gonder(); if (t - m.dur0 > 600 || this.rakipDur) this.perde(this.rakipDur ? 'Arkadaşın durdurdu' : 'Arkadaşın bekleniyor'); if (t - m.dur0 > 25000 && !this.rakipDur) this.koptu(); return false; }
    if (m.dur0) { m.dur0 = 0; this.perde(''); }
    const a = m.ben[m.n], b = m.el[m.n], q = agCoz(a), r = agCoz(b); G.inputs = this.ben ? [r, q] : [q, r]; if ((a | b) & AG_ATLA) G.skip = 1;
    Saf.yap(m.tohum + Math.imul(m.n + 1, 0x9E3779B1), () => { if ((a | b) & AG_BASTAN && G.phase === 'fight') { const k = G.f.map(f => f.meter); G.startRound(); G.f.forEach((f, i) => f.meter = k[i]); } G.tick(last); });
    if (this.m !== m) return true; m.sk = G.skip; m.n++; delete m.ben[m.n - 200]; delete m.el[m.n - 200]; this.gonder();
    if (m.n % 30 === 0) { const v = this.ozet(G); if (!this.ben) { if (m.n % 60 === 0) this.yolla({ t: 'd', no: m.no, n: m.n, v }); } else if (m.n % 60 === 0) { m.an[m.n] = v; delete m.an[m.n - 1200]; const L = m.bek; m.bek = []; L.forEach(x => this.denetle(x)); } if (this.pe) this.pe.textContent = Math.round(this.rtt) + ' ms'; }
    return true;
  },
  // önde giden cihaz biraz yavaşlar, takılma olmaz
  hiz() { const m = this.m; if (!m) return 1; const f = m.n - ((m.kars || 0) + this.rtt / 33.4); return f > 4 ? .9 : f > 1.5 ? .97 : 1; },
  gonder() { const m = this.m; m.gon = performance.now(); if (!this.h || this.h.readyState !== 'open' || this.h.bufferedAmount > 20000) return; const bas = Math.max(m.onay, m.yaz - 60), c = m.yaz - bas, d = new DataView(new ArrayBuffer(16 + c * 2)); d.setUint8(0, 7); d.setUint8(1, m.no & 255); d.setUint16(2, c); d.setUint32(4, bas); d.setUint32(8, m.var); d.setUint32(12, m.n); for (let i = 0; i < c; i++) d.setUint16(16 + i * 2, m.ben[bas + i] || 5); try { this.h.send(d.buffer); } catch (e) { } },
  paket(b) {
    const m = this.m; if (!m || !(b instanceof ArrayBuffer) || b.byteLength < 16) return; const d = new DataView(b), c = d.getUint16(2), bas = d.getUint32(4); if (d.getUint8(0) !== 7 || d.getUint8(1) !== (m.no & 255) || b.byteLength < 16 + c * 2 || c > 64 || bas > m.var || bas + c > m.n + 400) return;
    for (let i = 0; i < c; i++) if (bas + i >= m.var) { m.el[bas + i] = d.getUint16(16 + i * 2); m.var = bas + i + 1; } const o = d.getUint32(8); if (o > m.onay && o <= m.yaz) m.onay = o; m.kars = Math.max(m.kars || 0, d.getUint32(12)); this.son = performance.now();
  },
  // ---- denetim: iki cihaz aynı şeyi mi görüyor? Olmadıysa odayı kuranın hesabı geçerli ----
  ozet(G) { return [G.phase, G.round, G.time, ...G.f.flatMap(f => [f.hp, f.meter, f.x, f.y, f.wins, f.st])]; },
  denetle(d) {
    const m = this.m, v = m.an[d.n]; if (!v) { if (d.n > m.n && m.bek.length < 20) m.bek.push(d); return; } delete m.an[d.n]; if (JSON.stringify(v) === JSON.stringify(d.v)) { m.fark = 0; m.ayni = (m.ayni || 0) + 1; return; }
    m.fark++; m.farkT = (m.farkT || 0) + 1; console.warn('çevrimiçi fark', d.n, v, d.v); const G = m.G, sayi = (x, a, b) => typeof x === 'number' && x === x ? clamp(x, a, b) : null; G.f.forEach((f, i) => { const k = 3 + i * 6, hp = sayi(d.v[k], 0, f.max), mt = sayi(d.v[k + 1], 0, USTA), x = sayi(d.v[k + 2], -WALL, WALL); if (hp !== null && f.hp > 0) f.hp = clamp(f.hp + hp - v[k], 1, f.max); if (mt !== null) f.meter = clamp(f.meter + mt - v[k + 1], 0, USTA); if (x !== null) f.x = clamp(f.x + x - v[k + 2], -WALL, WALL); const w = sayi(d.v[k + 4], 0, 3); if (w !== null) f.wins += w - v[k + 4]; }); if (m.fark >= 3) { m.fark = 0; this.yolla({ t: 'esit' }); }
  },
  perde(t) { let p = this.pr; if (!t) { if (p) { p.remove(); this.pr = null; } return; } if (!p) { p = this.pr = el('agperde', '<p></p>'); const b = el('devam', 'Maçtan çık', 'button'); b.onclick = () => { this.perde(''); this.cik(); }; p.append(b); document.body.append(p); } p.firstChild.textContent = t; },
};
{ const o = new URLSearchParams(location.search).get('oda'); if (o && /^\d{5}$/.test(o)) Ag.davet = o; }
// davet linkiyle gelen, oyunu açar açmaz odaya girer
{ const menu = App.menu; App.menu = function () { menu.call(this); if (Ag.davet && !Ag.kapali) { const k = Ag.davet; Ag.davet = null; try { history.replaceState(null, '', location.pathname); } catch (e) { } Ag.katilEkran(k); Ag.katil(k); } }; }
addEventListener('pagehide', () => { if (Ag.acik) Ag.yolla({ t: 'cik' }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Ag.kod && !Ag.acik && !Ag.ws && !Ag.pc) Ag.baglan(Ag.id); });
