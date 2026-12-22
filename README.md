# Yeditepe

![Yeditepe](gorsel/kapak.jpg)

İstanbul'da geçen, tarayıcıda çalışan 3 boyutlu dövüş oyunu. Yedi tepe, yedi mühür, bir rüzgâr.

**[Oyna: suluncaway.github.io/yeditepe](https://suluncaway.github.io/yeditepe/)**

Bilgisayarda ve telefonda çalışır, kurulum istemez.

- 15 usta: Simitçi Selim, Nuriye Teyze, Kara Bekir, Tekir, Taksici Rıza, Medusa, M-34, Piksel ve diğerleri. Hepsinin kendi hareketleri, usta vuruşu ve hikâyesi var.
- 8 mekân: Galata Köprüsü, Kız Kulesi, İstiklal, Yerebatan, Kapalıçarşı ve daha fazlası.
- Hikâye, hızlı dövüş, iki oyuncu, antrenman ve ustalar defteri.

![Dövüş](gorsel/dovus.jpg)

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
| Usta vuruşu | O ya da Boşluk | 6 | Usta |
| Tutma | U | 4 | Tut |
| Blok | Geriye bas | Geriye bas | Çubuğu geriye it |

2. oyuncunun rakamları sağdaki sayı takımındadır. Oyun kolu da çalışır.

## Nasıl yapıldı

Bu oyun **Claude** ile, **extrahigh düşünme** modunda, **tek bir prompt** ile yaklaşık **1 saatte** yapıldı. Sonradan ek olarak kanal maskotu (**Piksel**) karakter olarak eklendi.

Oyun motoru, hazır model ya da doku yok. Karakterler, mekânlar ve efektler kodla üretiliyor, WebGL 2 ile çiziliyor. Derleme adımı ve bağımlılık da yok.

Kendi bilgisayarında çalıştırmak için:

```
node dev/server.js
```

Sonra tarayıcıda `http://localhost:8347` adresini aç.

| Dosya | İçinde ne var |
| --- | --- |
| `js/roster-sculpt.js` | Karakterlerin 3B modelleri |
| `js/chars.js` | Hareketler, usta vuruşları, replikler |
| `js/stages.js` | Mekânlar |
| `js/shaders.js`, `js/gl.js` | Çizim |
| `js/game.js` | Dövüş kuralları |
| `js/mobil.js`, `css/mobil.css` | Telefon düzeni |
