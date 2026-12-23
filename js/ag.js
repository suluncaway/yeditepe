// YEDİTEPE — çevrimiçi: iki ayrı telefon ya da bilgisayar, beş haneli oda koduyla.
// Ağdan yalnız tuşlar geçer: iki cihaz da aynı tohumla, aynı matematikle, aynı kareyi hesaplar (hattın kendisi hat.js'te).
// Karşının tuşu beklenmez: son bastığı tuşu tuttuğu varsayılır. Varsayım tutmazsa oyun o kareye döner ve doğrusunu yeniden oynar (geri.js).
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
  dis(o, on, L) { for (const k of L || Object.keys(o)) { const f = o[k]; if (typeof f !== 'function') continue; o[k] = function (...a) { if (!Saf.on) return f.apply(this, a); const r = Math.random; Math.random = Saf.rast; try { return Geri.acik ? Geri.cagri(on + k, f, this, a) : f.apply(this, a); } finally { Math.random = r; } }; } },
};
// modeller ilk kullanımda üretilir ve üç boyut kitaplığı her nesneye rastgele kimlik verir: o sayılar da ortak diziden çekilmesin, yoksa hareketi daha önce görmüş cihaz ayrışır
for (const [o, k] of [[KIT, 'get'], [R, 'geo']]) { const f = o[k]; o[k] = function (...a) { if (!Saf.on) return f.apply(this, a); const r = Math.random; Math.random = Saf.rast; try { return f.apply(this, a); } finally { Math.random = r; } }; }
Saf.dis(FX, 'FX.'); Saf.dis(SFX, 'SFX.'); Saf.dis(App, '', ['olay']);

const AG_ATLA = 1 << 10, AG_BASTAN = 1 << 11, AG_BOS = 5; // AG_BASTAN: raunt baştan, 12–15. bitler odayı kuranın raunt sayıları
const agKod = (q, ek = 0) => { let v = (q.x + 1) | (q.y + 1) << 2 | ek; BTN.forEach((b, i) => { if (q[b]) v |= 16 << i; }); return v; };
const agCoz = v => { const q = { x: clamp((v & 3) - 1, -1, 1), y: clamp((v >> 2 & 3) - 1, -1, 1) }; BTN.forEach((b, i) => { q[b] = v >> 4 + i & 1; }); return q; };
const LAF = ['Kolay gelsin', 'Helal olsun', 'Şanslıydın', 'Bir el daha', 'Çay koy, geliyorum', 'Yavaş gel'];

const Ag = {
  SITE: 'https://suluncaway.github.io/yeditepe/', ILERI: 8, // karşıdan tuş gelmeden en çok bu kadar kare oynanır
  m: null, uz: null, uzak: null, hazirlar: {}, istek: [0, 0], skor: [0, 0], secen: 0, oyn: 0, davet: null, yarim: null, rakip: '', rakipDur: 0, pk: '', pm: '',
  get acik() { return Hat.acik; }, get ben() { return Hat.ben; }, get kod() { return Hat.kod; }, get rtt() { return Hat.rtt; }, get o() { return this.rakip || 'Arkadaşın'; },
  // yapay sayfa çerçevesinde dış bağlantı kapalı: orada oyun sitesine yönlendir
  get kapali() { return window.top !== window.self || !!window.claude || /claude(usercontent)?\.(ai|com)$/.test(location.hostname) || typeof RTCPeerConnection === 'undefined'; },
  temiz: s => String(s || '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12),
  yolla(m) { Hat.yolla(m); },

  // ---- ekranlar ----
  menu() {
    if (this.kapali) { const p = el('', `Çevrimiçi oyun için iki telefon da oyunun kendi sitesini açmalı: <a href="${this.SITE}" target="_blank" rel="noopener">${this.SITE.replace('https://', '')}</a>`, 'p'); UI.over(UI.pano('Arkadaşınla oyna', p, UI.list([['Tamam', () => UI.close()]], 'yat'))); return; }
    const a = el('agad', '<span>Adın</span>', 'label'), i = el('', '', 'input'); Object.assign(i, { type: 'text', maxLength: 12, value: Kayit.get('takma', ''), placeholder: 'istersen yaz', autocomplete: 'nickname', spellcheck: false }); i.oninput = () => Kayit.set('takma', this.temiz(i.value)); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); i.blur(); UI.foc(p); } }; a.append(i);
    const p = UI.pano('Arkadaşınla oyna', el('', 'Biriniz oda kurar, öbürü beş haneli kodu yazar. Herkes kendi telefonundan ya da bilgisayarından oynar.', 'p'), a, UI.list([['Oda kur', () => this.kur()], ['Odaya katıl', () => this.katilEkran()], ['Geri', () => UI.close()]])); UI.over(p);
  },
  durum(t) { this.sonDurum = t; const e = $('.agdurum'); if (e) e.textContent = t; },
  kapat() { this.birak(); UI.close(); },
  kur() {
    this.birak(); const kod = String(10000 + Math.random() * 90000 | 0), link = location.origin + location.pathname + '?oda=' + kod;
    const p = UI.pano('Oda kodun', el('odakod', [...kod].map(c => `<span class="yildiz"><span></span><b>${c}</b></span>`).join('')), el('agdurum', 'Oda hazırlanıyor', 'p'), UI.list([[navigator.share ? 'Linki gönder' : 'Linki kopyala', async b => { try { if (navigator.share) await navigator.share({ title: 'Yeditepe', text: `Yeditepe'de dövüşelim. Oda kodu: ${kod}`, url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Link kopyalandı'; } } catch (e) { if (e && e.name !== 'AbortError') this.durum(link); } }], ['Vazgeç', () => this.kapat()]], 'yat'));
    $('.odakod', p).setAttribute('aria-label', 'Oda kodu ' + kod); p.key = a => { if (a === 'back') { this.kapat(); return true; } }; if (UI.ov.length) UI.close(); UI.over(p); Hat.ac({ kod, ben: 0 });
  },
  katilEkran(kod = '') {
    const i = el('odagir', '', 'input'); Object.assign(i, { type: 'text', inputMode: 'numeric', maxLength: 5, placeholder: '00000', value: kod, autocomplete: 'off' }); i.setAttribute('aria-label', 'Beş haneli oda kodu'); i.setAttribute('pattern', '[0-9]*'); i.dataset.f = 1;
    const git = () => { const v = i.value.replace(/\D/g, ''); if (v.length !== 5) { this.durum('Kod beş rakam olmalı.'); i.focus(); return; } i.blur(); this.katil(v); };
    i.oninput = () => { i.value = i.value.replace(/\D/g, '').slice(0, 5); if (i.value.length === 5) git(); }; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); git(); } else if (e.key === 'Escape') this.kapat(); e.stopPropagation(); };
    const p = UI.pano('Oda kodunu yaz', i, el('agdurum', 'Kod, odayı kuran arkadaşının ekranında.', 'p'), UI.list([['Katıl', git], ['Vazgeç', () => this.kapat()]], 'yat')); $$('.liste button', p).forEach(b => delete b.dataset.f); p.key = a => { if (a === 'back') { this.kapat(); return true; } }; if (UI.ov.length) UI.close(); UI.over(p);
  },
  katil(kod) { this.birak(); this.durum('Oda aranıyor'); Hat.ac({ kod, ben: 1 }); },
  // sayfa yenilendiyse ya da yanlışlıkla kapandıysa oda bir süre açık kalır
  yarimSor() {
    const y = this.yarim; this.yarim = null; const p = UI.pano('Odan hâlâ açık', el('', '', 'p'), UI.list([['Geri dön', () => { UI.close(); this.don(y); }], ['Boş ver', () => { this.sil(); UI.close(); }]], 'yat')); $('p', p).textContent = `${this.temiz(y.rakip) || 'Arkadaşın'} odada bekliyor olabilir.`; UI.over(p);
  },
  don(y) { this.birak(); this.skor = Array.isArray(y.skor) ? y.skor.map(v => clamp(v | 0, 0, 999)) : [0, 0]; this.rakip = this.temiz(y.rakip); this.geriDon = 1; const p = UI.pano('Odaya dönülüyor', el('agdurum', 'Bağlanıyor', 'p'), UI.list([['Vazgeç', () => this.kapat()]], 'yat')); p.key = a => { if (a === 'back') { this.kapat(); return true; } }; UI.over(p); Hat.ac({ ...y, donus: 1 }); },
  sakla() { if (!Hat.acik) return; try { sessionStorage.setItem('yeditepe.oda', JSON.stringify({ ...Hat.bilgi(), skor: this.skor, rakip: this.rakip, z: Date.now() })); } catch (e) { } },
  sil() { try { sessionStorage.removeItem('yeditepe.oda'); } catch (e) { } },

  // ---- hattan gelen haberler ----
  baglandi(ilk) { // ilk değilse karşının sayfası yenilenmiştir: oda ve skor durur, yeniden usta seçilir
    if (!ilk) this.bildir(this.o + ' geri döndü'); else { if (!this.geriDon) { this.skor = [0, 0]; this.rakip = ''; } SFX.play('gong'); this.durum('Bağlandınız'); } this.geriDon = 0; this.oyn = Math.random() * 1e6 | 0; this.hazirlar = {}; this.secen = 0; this.rakipDur = 0; this.pk = ''; this.yolla({ t: 'selam', ad: this.temiz(Kayit.get('takma', '')) }); this.sakla(); this.secime(1);
  },
  hatDegisti(h, e) { if (h === 'y') this.bildir('Yedek hatta geçildi'); else if (h === 'd' && e === 'y') this.bildir('Doğrudan hat kuruldu'); if (h) { this.pk = ''; this.perde(); } this.rozetYaz(); },
  // saniyede dört kez, oda açıkken
  nabiz() {
    const m = this.m, k = Hat.kopuk; Hat.esik = m && m.n > 60 && !this.rakipDur && !App.paused ? 1500 : 4000; const s = Math.ceil(Hat.BEKLE - k), pk = k < 1 ? '' : Hat.gitti ? `${this.rakip || 'Arkadaşın'} sayfayı kapattı. Dönerse odanız açık. ${s}` : `Bağlantı koptu, yeniden bağlanıyor. ${s}`; if (pk !== this.pk) { this.pk = pk; this.perde(); } this.rozetYaz(); if (!(this.sz = (this.sz || 0) + 1 & 15)) this.sakla();
  },
  surumFark() { if (Hat.acik || Hat.kod) { const a = Hat.acik; Hat.kapat(); this.sonlan('Sürümleriniz farklı', 'Biriniz oyunun eski hâlini açmış. İkiniz de sayfayı yenileyip yeniden buluşun.', a); } },
  macBitir() { this.m = null; this.pm = ''; Geri.bitir(); },
  birak() { Hat.kapat(); this.macBitir(); this.uz = null; this.istek = [0, 0]; this.pk = ''; this.rakipDur = 0; this.sil(); this.perde(); if (this.bg) { this.bg.remove(); this.bg = null; } $$('.agbalon,.agsozler').forEach(e => e.remove()); },
  koptu(neden, alt) { if (!Hat.acik) return; Hat.kapat(); this.sonlan(neden, alt, 1); },
  sonlan(neden, alt) { this.birak(); App.live = false; App.paused = false; Dok.show(false); const p = UI.pano(neden || 'Bağlantı koptu', el('', alt ? alt : neden ? 'Yeni bir oda kurup yine çağırabilirsin.' : 'Arkadaşının interneti gitmiş ya da oyunu kapatmış olabilir.', 'p'), UI.list([['Yeni oda', () => { this.sonra(() => { App.menu(); this.kur(); }); }], ['Ana menü', () => this.sonra(() => App.menu())]], 'yat')); p.key = a => { if (a === 'back') { this.sonra(() => App.menu()); return true; } }; UI.over(p); },
  async sonra(f) { while (App.gec) await bekle(50); App.gecis(f); },
  cik() { Hat.ayril(); this.birak(); this.sonra(() => App.menu()); },

  // ---- karşıdan gelen (güvenilmez: her değer sınırlanır) ----
  mesaj(m) {
    if (!Hat.acik) return; const usta = i => Number.isInteger(i) && i >= 0 && i < ROSTER.length; switch (m.t) {
      case 'selam': this.rakip = this.temiz(m.ad); this.sakla(); if (this.uzak) this.uzak(1); break;
      case 'im': case 'kilit': if (!usta(m.i)) return; this.uz = { i: m.i, k: m.t === 'kilit' ? 1 : 0 }; if (this.uzak) this.uzak(); break;
      case 'sec': this.secime(1); break;
      case 'mekan': if (!this.ben && STAGES[m.st] && this.secen === 1) this.baslat(m.st); break;
      case 'mac': if (!this.ben || !CHARS[m.a] || !CHARS[m.b] || !STAGES[m.st] || !Number.isInteger(m.no)) return; this.oyna({ no: m.no, a: m.a, b: m.b, st: m.st, tohum: m.tohum | 0, sure: clamp(+m.sure || 99, 30, 180), raunt: clamp(m.raunt | 0, 1, 3), giris: !!m.giris }); break;
      case 'hazir': this.hazirlar[m.no] = 1; break;
      case 'dur': this.rakipDur = m.v ? 1 : 0; break;
      case 'iste': this.istek[1 - this.ben] = 1; this.rovans(); break;
      case 'd': if (this.m && this.ben && m.no === this.m.no && Array.isArray(m.v) && Number.isInteger(m.n)) this.denetle(m); break;
      case 'esit': if (this.m && !this.ben) this.m.bastan = 1; break;
      case 'son': if (this.m && m.no === this.m.no) this.m.son = { w: m.w === 0 || m.w === 1 ? m.w : -1, t: performance.now() }; break;
      case 'laf': if (LAF[m.i] && performance.now() - (this.lafT || 0) > 700) { this.lafT = performance.now(); this.balon(1 - this.ben, LAF[m.i]); } break;
      case 'cik': this.koptu(this.o + ' ayrıldı'); break;
    }
  },

  saf(o, fn) { return Saf.yap(o.tohum, fn); }, duz(o, fn) { return fn(); },

  // ---- akış ----
  async secime(q) { if (!q) this.yolla({ t: 'sec' }); this.macBitir(); this.uz = null; this.istek = [0, 0]; this.oyn++; this.perde(); while (App.gec) await bekle(40); if (Hat.acik) App.secim('ag'); },
  // ilk maçta mekânı odayı kuran, sonra kaybeden seçer
  mekanda() { if (this.ben !== this.secen) { const s = UI.cur, e = s && $('.ust', s); if (e) e.textContent = 'Mekânı ' + (this.rakip || 'arkadaşın') + ' seçiyor'; } else App.mekan(); },
  baslat(st, giris = 1) { if (!Hat.acik) return; if (this.ben) { this.yolla({ t: 'mekan', st }); return; } const o = { t: 'mac', no: ++this.oyn, a: App.P[0], b: App.P[1], st, tohum: Math.random() * 2 ** 31 | 0, sure: Ayar.sure, raunt: Ayar.raunt, giris }; this.yolla(o); this.oyna(o); },
  async oyna(o) { this.istek = [0, 0]; this.oyn = o.no; this.rakipDur = 0; while (App.gec) await bekle(40); if (!Hat.acik || this.oyn !== o.no) return; App.P = [o.a, o.b]; App.stage = o.st; App.mode = 'ag'; App.dovus({ ag: o, noIntro: !o.giris }); },
  // iki taraf da mekânı yükleyince aynı anda başla
  async esles(G, o) {
    this.yolla({ t: 'hazir', no: o.no }); const v = $('.vs'); let e = null; while (Hat.acik && !this.hazirlar[o.no] && this.oyn === o.no) { if (!e && v) { e = el('agbek'); e.textContent = this.o + ' mekânı yüklüyor'; v.append(e); } await bekle(20); } if (e) e.remove(); if (!Hat.acik || this.oyn !== o.no) return false;
    Geri.baslat(); G.duz = [[0, 0], [0, 0]]; this.m = { G, no: o.no, tohum: o.tohum, n: 0, D: this.gecikme, yaz: 0, var: 0, onay: 0, kes: 0, oz: 0, yanlis: Infinity, ben: [], el: [], kul: new Uint16Array(16), kay: Array.from({ length: this.ILERI + 2 }, () => Geri.yeni()), an: {}, bek: [], sk: 0, fark: 0, farkT: 0, ayni: 0, dur0: 0, gon: 0, av: 0, avK: 0, kars: 0, karsT: 0, sy: 0, ks: 0, gs: 0, gk: 0, gm: 0, gelenP: 0, kayipP: 0 }; return true;
  },
  rozet(G) { const s = HUD.s; HUD.r.classList.add('ben' + this.ben); $('.ad', s[this.ben].y).append(el('sen', 'Sen', 'i')); if (this.rakip) { const e = el('sen o', '', 'i'); e.textContent = this.rakip; $('.ad', s[1 - this.ben].y).append(e); } },
  sonuc(w) {
    const m = this.m; this.macBitir(); App.live = false; Dok.show(false); HUD.hide(true); const G = App.G, d = w < 0 ? null : G.f[w], ben = w === this.ben; G.ox = innerWidth > innerHeight ? -.95 : 0; if (w >= 0) { this.skor[w]++; this.secen = 1 - w; } this.sakla();
    // karşı taraf son kareleri kaçırmış olabilir: sonucu söyle, tuşları bir süre daha gönder
    if (m) { this.yolla({ t: 'son', no: m.no, w }); let c = 0; const z = setInterval(() => { if (++c > 25 || !Hat.acik || this.m) clearInterval(z); else this.gonder(m); }, 40); }
    const s = el('scr sonuc', `<h2>${d ? ben ? 'Kazandın' : ad(d.id) + ' kazandı' : 'Berabere'}</h2><p>${d ? pick(d.d.lines.win) : 'İki usta, bir çay. Tekrar?'}</p><p class="soz"></p>`); $('.soz', s).textContent = `Sen ${this.skor[this.ben]}, ${this.rakip || 'arkadaşın'} ${this.skor[1 - this.ben]}`;
    const b = UI.list([['Rövanş', b => { if (this.istek[this.ben]) return; this.istek[this.ben] = 1; b.textContent = 'Rövanş: ' + (this.rakip || 'arkadaşın') + ' bekleniyor'; this.yolla({ t: 'iste' }); this.rovans(); }], ['Karakter değiştir', () => this.secime()], ['Laf at', () => this.lafAc()], ['Ayrıl', () => this.cik()]]), e = el('agdurum', '', 'p'); e.textContent = this.istek[1 - this.ben] ? this.o + ' rövanş istiyor' : ''; s.append(b, e); s.back = () => this.cik(); UI.open(s); if (d) SFX.announce(ad(d.id) + ' kazandı');
  },
  rovans() { if (this.istek[0] && this.istek[1]) { if (!this.ben) this.baslat(App.stage, 0); } else if (this.istek[1 - this.ben]) this.durum(this.o + ' rövanş istiyor'); },

  // ---- laf atma ----
  lafAc() { const v = $('.agsozler'); if (v) return v.remove(); const d = el('agsozler'); LAF.forEach((t, i) => { const b = el('', t, 'button'); b.tabIndex = -1; b.onclick = e => { e.stopPropagation(); d.remove(); if (performance.now() - (this.lafB || 0) < 1000) return; this.lafB = performance.now(); this.yolla({ t: 'laf', i }); this.balon(this.ben, t); }; d.append(b); }); document.body.append(d); setTimeout(() => addEventListener('pointerdown', e => { if (!d.contains(e.target)) d.remove(); }, { once: true }), 0); },
  lafDugme() { const b = el('devam', 'Laf at', 'button'); b.style.cssText = 'margin:0;background:var(--turkuaz)'; b.tabIndex = -1; b.onclick = () => this.lafAc(); return b; },
  balon(p, t) { $$('.agbalon.p' + p).forEach(e => e.remove()); const e = el('agbalon p' + p); e.textContent = t; document.body.append(e); SFX.play('uiMove'); setTimeout(() => e.remove(), 2800); },
  bildir(t) { $$('.agnot').forEach(e => e.remove()); const e = el('agnot'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2600); },

  // ---- bağlantı göstergesi ----
  rozetYaz() {
    if (!Hat.acik) return; let e = this.bg; if (!e) { e = this.bg = el('agbag', '<b><i></i><i></i><i></i><i></i></b><span></span>'); document.body.append(e); } const h = Hat.hat, r = Hat.rtt + Hat.sap * 2, k = !h ? 0 : r < 90 ? 4 : r < 150 ? 3 : r < 240 ? 2 : 1, y = !h ? 'bağlantı yok' : Math.round(Hat.rtt) + ' ms' + (h === 'y' ? ', yedek hat' : ''), c = 'agbag k' + k + (this.m ? ' mac' : '');
    if (e.className !== c) e.className = c; if (e.lastChild.textContent !== y) e.lastChild.textContent = y;
  },
  perde() { const t = this.pk || this.pm; let p = this.pr; if (!t || !Hat.acik) { if (p) { p.remove(); this.pr = null; } return; } if (!p) { p = this.pr = el('agperde', '<p></p>'); const b = el('devam', 'Maçtan çık', 'button'); b.onclick = () => this.cik(); p.append(b); document.body.append(p); } p.firstChild.textContent = t; },

  // ---- geri sarmalı oynatma ----
  // kendi tuşun kaç kare sonra işler: kısa yolda 1 kare. Uzun yolda biraz artar ki geri sarmalar kısa kalsın.
  get gecikme() { const k = Math.ceil((Hat.rtt / 2 + Math.min(40, Hat.sap) + (Hat.hat === 'y' ? 24 : 0)) / 16.7); return Math.max(clamp(k - 3, 1, 4), Math.min(9, k + 1 - this.ILERI)); },
  adim(G) {
    const m = this.m; if (G.skip && !m.sk) { G.skip = 0; m.atla = 1; } if (m.n % 45 === 0 && m.dn !== m.n) { m.dn = m.n; m.D += Math.sign(this.gecikme - m.D); }
    while (m.yaz <= m.n + m.D) { let ek = 0; if (m.atla) { ek |= AG_ATLA; m.atla = 0; } if (m.bastan) { ek |= AG_BASTAN | (G.f[0].wins & 3) << 12 | (G.f[1].wins & 3) << 14; m.bastan = 0; } m.ben[m.yaz++] = m.n ? agKod(Input.sample(0), ek) : AG_BOS | ek; }
    if (m.yanlis < m.n) this.duzelt(G, m); this.kesinles(m); if (this.m !== m) return true;
    if (m.n - m.var >= this.ILERI) { const t = performance.now(); if (!m.dur0) m.dur0 = t; if (t - m.gon > 33) this.gonder(m); const p = this.rakipDur ? this.o + ' durdurdu' : t - m.dur0 > 700 ? this.o + ' bekleniyor' : ''; if (p !== this.pm) { this.pm = p; this.perde(); } if (m.son && t - m.son.t > 1500) App.bitti(m.son.w); return false; }
    if (m.dur0) { m.dur0 = 0; this.pm = ''; this.perde(); }
    for (const u of G.duz) { u[0] *= .8; u[1] *= .8; if (Math.abs(u[0]) + Math.abs(u[1]) < .002) u[0] = u[1] = 0; }
    this.kareYap(G, m, m.n); m.sk = G.skip; m.n++; const q = m.n - 120; delete m.ben[q]; delete m.el[q]; delete m.an[q - 600]; this.gonder(m); this.kesinles(m); return true;
  },
  // i. kareyi hesapla; karşının tuşu henüz gelmediyse önce durumu kaydet
  kareYap(G, m, i) {
    const tam = i < m.var, a = m.ben[i], b = tam ? m.el[i] : (m.var ? m.el[m.var - 1] : AG_BOS) & 1023; m.kul[i & 15] = b; if (!tam) { const s = m.kay[i % m.kay.length]; Geri.al(G, s); s.n = i; }
    const q = agCoz(a), r = agCoz(b); G.inputs = this.ben ? [r, q] : [q, r]; if ((a | b) & AG_ATLA) G.skip = 1; Geri.kare = i;
    Saf.yap(m.tohum + Math.imul(i + 1, 0x9E3779B1), () => { const e = this.ben ? b : a; if (e & AG_BASTAN) this.bastanAl(G, e); G.tick(false); }); if ((i + 1) % 60 === 0) m.an[i + 1] = this.ozet(G);
  },
  // tahmin tutmadı: o kareye dön, gelen gerçek tuşlarla bugüne kadar yeniden hesapla
  duzelt(G, m) {
    const j = m.yanlis, n = m.n, s = m.kay[j % m.kay.length], e = G.f.map(f => [f.x, f.y]); m.yanlis = Infinity; if (s.n !== j) { console.warn('çevrimiçi: kayıt yok', j, n); if (this.ben) this.yolla({ t: 'esit' }); else m.bastan = 1; return; }
    Geri.geriAl(j, n); Geri.yukle(s); for (let i = j; i < n; i++) this.kareYap(G, m, i); Geri.havuz = null; m.sk = G.skip; m.gs++; m.gk += n - j; m.gm = Math.max(m.gm, n - j);
    // yer değişikliği göze batmasın: görüntü birkaç karede yeni yerine kayar
    G.f.forEach((f, i) => { const u = G.duz[i], dx = e[i][0] - f.x, dy = e[i][1] - f.y; if (Math.abs(dx) < 1.2 && Math.abs(dy) < 1.2) { u[0] = clamp(u[0] + dx, -.8, .8); u[1] = clamp(u[1] + dy, -.8, .8); } });
  },
  // iki tarafın tuşları da bilinen kareler değişmez: bekleyen olaylar (nakavt, raunt, sonuç) şimdi duyurulur, özetler karşılaştırılır
  kesinles(m) {
    const k = Math.min(m.var, m.n, m.yanlis); if (k <= m.kes) return; m.kes = k; Geri.kesinles(k); if (this.m !== m) return;
    while (m.oz + 60 <= k) { m.oz += 60; const v = m.an[m.oz]; if (!this.ben) { if (v) this.yolla({ t: 'd', no: m.no, n: m.oz, v }); } else { const L = m.bek; m.bek = []; for (const x of L) this.denetle(x); if (this.m !== m) return; } }
  },
  // öndeki cihaz biraz yavaşlar, arkadaki biraz hızlanır: ikisi de aynı kadar tahmin yapar
  hiz() { const m = this.m; if (!m || !m.karsT) return 1; const k = m.kars + Math.min(12, (performance.now() - m.karsT + Hat.rtt / 2) / 16.7); m.av = lerp(m.av, m.n - k, .08); const f = (m.av - m.avK) / 2; return f > 3 ? .9 : f > .7 ? .975 : f < -3 ? 1.06 : f < -.7 ? 1.02 : 1; },
  // paket: 28 baytlık başlık + henüz onaylanmamış bütün tuşlar (kaybolan paketin içeriği bir sonrakinde yine gider)
  gonder(m) {
    const t = performance.now(); m.gon = t; const bas = Math.max(m.onay, m.yaz - 60), c = m.yaz - bas, d = new DataView(new ArrayBuffer(28 + c * 2)); d.setUint8(0, 8); d.setUint8(1, m.no & 255); d.setUint8(2, c); d.setInt8(3, clamp(Math.round(m.av * 4), -127, 127)); d.setUint32(4, bas); d.setUint32(8, m.var); d.setUint32(12, m.n); d.setUint32(16, t >>> 0); d.setUint32(20, m.yk || 0); d.setUint16(24, m.yk ? Math.min(65535, t - m.ykT) : 0); d.setUint16(26, m.sy = m.sy + 1 & 65535); for (let i = 0; i < c; i++) d.setUint16(28 + i * 2, m.ben[bas + i] ?? AG_BOS); Hat.ham(d.buffer);
  },
  paket(b) {
    const m = this.m; if (!m || !(b instanceof ArrayBuffer) || b.byteLength < 28) return; const d = new DataView(b), c = d.getUint8(2), bas = d.getUint32(4), t = performance.now(); if (d.getUint8(0) !== 8 || d.getUint8(1) !== (m.no & 255) || b.byteLength < 28 + c * 2 || c > 64 || bas > m.var || bas + c > m.n + 400) return;
    for (let i = m.var - bas; i < c; i++) { const n = bas + i, v = d.getUint16(28 + i * 2); m.el[n] = v; m.var = n + 1; if (n < m.n && m.kul[n & 15] !== v && n < m.yanlis) m.yanlis = n; }
    const o = d.getUint32(8); if (o > m.onay && o <= m.yaz) m.onay = o; const sy = d.getUint16(26), ds = sy - m.ks & 65535; if (!ds || ds > 3000) return; m.ks = sy; m.gelenP++; m.kayipP += ds - 1; m.yk = d.getUint32(16); m.ykT = t; m.avK = d.getInt8(3) / 4; const n = d.getUint32(12); if (n > m.kars && n < m.n + 400 || !m.karsT) { m.kars = n; m.karsT = t; } const y = d.getUint32(20); if (y) Hat.olc((t >>> 0) - y - d.getUint16(24));
  },
  // ---- denetim: iki cihaz aynı şeyi mi görüyor? Olmadıysa raunt, odayı kuranın skoruyla baştan başlar ----
  ozet(G) { return [G.phase, G.round, G.time, ...G.f.flatMap(f => [f.hp, f.meter, f.x, f.y, f.wins, f.st])]; },
  denetle(d) {
    const m = this.m; if (!m || d.n % 60) return; if (d.n > m.kes) { if (m.bek.length < 30) m.bek.push(d); return; } const v = m.an[d.n]; if (!v) return; if (JSON.stringify(v) === JSON.stringify(d.v)) { m.fark = 0; m.ayni++; return; }
    m.farkT++; console.warn('çevrimiçi fark', d.n, v, d.v); if (++m.fark >= 2 && performance.now() - (m.esT || -1e9) > 4000) { m.fark = 0; m.esT = performance.now(); this.yolla({ t: 'esit' }); }
  },
  bastanAl(G, e) { G.f[0].wins = e >> 12 & 3; G.f[1].wins = e >> 14 & 3; G.round = G.f[0].wins + G.f[1].wins + 1; G.winner = null; G.rate = 1; G.frz = G.stop = G.yv = G.dark = G.cineL = 0; G.cut = G.kam = null; G.startRound(true); G.phase = 'ready'; for (const f of G.f) { f.meter = 100; f.beden.sifir(); f.rig.mix = null; } },
};
{ const o = new URLSearchParams(location.search).get('oda'); if (o && /^\d{5}$/.test(o)) Ag.davet = o; try { const y = JSON.parse(sessionStorage.getItem('yeditepe.oda')); if (y && /^\d{5}$/.test(y.kod) && Date.now() - y.z < Hat.BEKLE * 1000 && !Ag.kapali) { Ag.yarim = y; Ag.davet = null; } } catch (e) { } }
// davet linkiyle gelen, oyunu açar açmaz odaya girer
{ const menu = App.menu; App.menu = function () { menu.call(this); if (Ag.kapali) return; if (Ag.yarim) Ag.yarimSor(); else if (Ag.davet) { const k = Ag.davet; Ag.davet = null; try { history.replaceState(null, '', location.pathname); } catch (e) { } Ag.katilEkran(k); Ag.katil(k); } }; }
addEventListener('pagehide', () => { if (Hat.acik) { Ag.sakla(); Hat.ham({ g: 1 }); } });
// başka sekmeye ya da uygulamaya geçen maçı durdurmuş sayılır
document.addEventListener('visibilitychange', () => { if (Ag.m && !App.paused) Ag.yolla({ t: 'dur', v: document.hidden ? 1 : 0 }); });
