// YEDİTEPE — telefon: tam ekran, yatay kilit, ana ekrana kurma, dokunmatik kontrol tablosu, çevrimdışı açılma
'use strict';
const Mobil = {
  kurulum: null,
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  get uygulama() { return navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches; },
  get kol() { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean); } catch (e) { return false; } },
  tamEkran() { const e = document.documentElement; if (!document.fullscreenEnabled || document.fullscreenElement) return; try { e.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch (x) { } },
  yatay() { try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p) p.catch(() => { }); } catch (e) { } },
};

const DOKTABLE = `<table class="tus dokt">${[
  ['Yürü', 'Soldaki çubuğu iki yana it'], ['Zıpla, çömel', 'Çubuğu yukarı ya da aşağı it'], ['Blok', 'Çubuğu rakibin tersine it'], ['Atılma', 'Aynı yöne iki kere hızlı it'],
  ['Hafif, Ağır, Tekme', 'Sağdaki yıldızlar'], ['Özel', 'Yıldıza bas. Çubukla yön verirsen başka bir hareket çıkar'], ['Usta', 'Bir bar dolunca yetenek, iki bar dolunca usta vuruşu'], ['Tut', 'Yakındaki rakibi tutup fırlatır']
].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;

// dokunmatikte klavye tablosu yerine dokunmatik tablo göster
{ const pano = UI.pano; UI.pano = function (h, ...n) { return pano.call(this, h, ...(h === 'Kontroller' && Dok.on ? [el('', DOKTABLE)] : n)); }; }
// iki oyunculu mod klavye ya da oyun kolu ister: yalnız dokunmatik varsa menüde yer tutmasın
{ const list = UI.list; UI.list = function (L, ...n) { return list.call(this, MOBIL && !Mobil.kol ? L.filter(x => !x || x[0] !== 'İki oyuncu') : L, ...n); }; }
// ana menünün altına telefona özel satır
{ const menu = App.menu; App.menu = function () {
  menu.call(this); if (!MOBIL) return; const alt = $('.menu .alt'); if (!alt) return;
  if (Mobil.kurulum) { const b = el('devam', 'Telefona kur', 'button'); b.style.margin = 0; b.onclick = async () => { const k = Mobil.kurulum; if (!k) return; Mobil.kurulum = null; b.remove(); try { await k.prompt(); } catch (e) { } }; alt.append(b); }
  if (Mobil.ios && !Mobil.uygulama) alt.append(el('ipc', 'Tam ekran için Safari’de Paylaş, sonra Ana Ekrana Ekle', 'p'));
  alt.append(el('ipc dik', 'Telefonu yan çevirirsen sahne büyür', 'p'));
}; }

if (MOBIL) {
  // tarayıcı tam ekranı yalnız dokunmayla açar: oyuna ilk dokunuş bunu da yapar
  addEventListener('click', () => { if (!Mobil.uygulama) Mobil.tamEkran(); }, { once: true });
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) Mobil.yatay(); });
  if (Mobil.uygulama) Mobil.yatay();
}
// dövüşün ortasında telefon çevrilirse kamera yeni orana uysun
addEventListener('resize', () => { const gen = innerWidth > innerHeight, G = App.G; S.asp = innerWidth / innerHeight; if (!G) return; if (App.mode === 'defter') { G.ox = gen ? -1.5 : 0; G.oy = gen ? 0 : -1.5; } else if (G.ox || (UI.cur && UI.cur.classList.contains('sonuc'))) G.ox = gen ? -.95 : 0; });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Mobil.kurulum = e; });
// iPhone: telefon araması ya da uygulama değiştirme sesi "interrupted" durumunda bırakır
addEventListener('pointerup', () => { const a = SFX.ctx; if (a && a.state !== 'running' && a.state !== 'closed') a.resume().catch(() => { }); });
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

if ('serviceWorker' in navigator && location.protocol === 'https:' && /\.github\.io$/.test(location.hostname)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
