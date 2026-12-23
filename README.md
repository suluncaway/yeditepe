# Yeditepe

![Yeditepe](gorsel/kapak.jpg)

İstanbul'da geçen, tarayıcıda çalışan 3 boyutlu dövüş oyunu. Yedi tepe, yedi mühür, bir rüzgâr.

**[Oyna: suluncaway.github.io/yeditepe](https://suluncaway.github.io/yeditepe/)**

Bilgisayarda ve telefonda çalışır, kurulum istemez.

- 24 usta: Simitçi Selim, Nuriye Teyze, Kara Bekir, Tekir, Taksici Rıza, Medusa, M-34, E-35, Hürrem Sultan, Piksel ve diğerleri. Hepsinin kendi hareketleri, yeteneği, usta vuruşu ve hikâyesi var.
- 8 mekân: Galata Köprüsü, Kız Kulesi, İstiklal, Yerebatan, Kapalıçarşı ve daha fazlası.
- Hikâye, hızlı dövüş, arkadaşınla çevrimiçi, aynı klavyede iki oyuncu, antrenman ve ustalar defteri.

![Dövüş](gorsel/dovus.jpg)

## Arkadaşınla çevrimiçi

Menüde "Arkadaşınla oyna"ya gir. Biriniz oda kurar, öbürü beş haneli kodu yazar ya da gönderilen linke dokunur. Telefon ve bilgisayar birlikte oynayabilir.

Oyuncular birbirine doğrudan bağlanır. Buluşma için PeerJS'in herkese açık sunucusu, adres bulmak için Google ve Cloudflare'in STUN sunucuları kullanılır. Hatlar doğrudan bağlantıya izin vermezse oyun, HiveMQ ve EMQX'in herkese açık sunucuları üzerinden şifreli yedek hatta geçer. Bu sunucuların kesintisiz çalışma garantisi yoktur.

Bağlantı koparsa oyun durur ve kendiliğinden yeniden bağlanır. Sayfa yenilenirse oda 90 saniye açık kalır.

## Telefonda

Adresi aç, ekrana dokun. Telefonu yan çevirmek sahneyi büyütür.

- **Android:** Menüdeki "Telefona kur" düğmesi oyunu ana ekrana ekler.
- **iPhone ve iPad:** Safari'de Paylaş, sonra Ana Ekrana Ekle. Oyun o zaman tam ekran açılır.

Bir kez açtıktan sonra internet olmadan da çalışır.

## Kontroller

| Hareket | 1. oyuncu | 2. oyuncu | Dokunmatik |
| --- | --- | --- | --- |
| Yürü, zıpla, çömel | W A S D | ↑ ← ↓ → | Soldaki çubuk |
| Hafif, ağır, tekme | J, K, L | 1, 2, 3 | Hafif, Ağır, Tekme |
| Özel hareket (yön ekle) | I | 5 | Özel |
| Yetenek (bir bar), usta vuruşu (iki bar) | O ya da Boşluk | 6 | Usta |
| Tutma | U | 4 | Tut |
| Blok | Geriye bas | Geriye bas | Çubuğu geriye it |

2. oyuncunun rakamları sağdaki sayı takımındadır. Oyun kolu da çalışır.

## Nasıl yapıldı

Bu oyun **Claude** ile, **extrahigh düşünme** modunda, **tek bir prompt** ile yaklaşık **1 saatte** yapıldı. Sonradan ek olarak kanal maskotu (**Piksel**) karakter olarak eklendi.

Hazır model ya da doku yok. Karakterler, mekânlar ve efektler kodla üretiliyor, Three.js ile çiziliyor. Derleme adımı yok. Doğrudan tarayıcıdan oynayabilirsin: https://suluncaway.github.io/yeditepe/

| Dosya | İçinde ne var |
| --- | --- |
| `js/roster-sculpt.js`, `js/ustalar-sculpt.js` | Karakterlerin 3B modelleri |
| `js/chars.js`, `js/ustalar.js`, `js/yetenek.js` | Hareketler, yetenekler, usta vuruşları, replikler |
| `js/story.js` | Hikâye |
| `js/stages.js` | Mekânlar |
| `js/motor.js`, `js/shaders.js` | Çizim (Three.js) |
| `js/game.js` | Dövüş kuralları |
| `js/ag.js`, `js/hat.js`, `js/geri.js` | Çevrimiçi oyun: akış, bağlantı, geri sarma |
| `js/derli/`, `dev/derle.js` | Hareket kodunun geri sarılabilen hâli. `js/chars.js`, `js/ustalar.js`, `js/yetenek.js` ya da `js/game.js` değişince `node dev/derle.js` çalıştır |
| `js/mobil.js`, `css/mobil.css` | Telefon düzeni |

## Teşekkür

- Çizim: [Three.js](https://threejs.org) (MIT)
- Müzikteki çalgılar: FluidR3 GM (Frank Wen, CC BY 3.0) ve VCSL (Versilian Studios, CC0)
- Çevrimiçi buluşma: [PeerJS](https://peerjs.com) herkese açık sunucusu
