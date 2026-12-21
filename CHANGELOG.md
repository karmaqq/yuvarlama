# Değişiklikler

Tüm önemli değişiklikler bu dosyada kaydedilir. Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/), sürümleme: [Semantic Versioning](https://semver.org/lang/tr/).

## [0.1.1] - 2026-12-21

- Erken roll'de yüksek rank ve özel stil çıkışı engellendi; değer çarpanları dengelendi.
- Oyun 25 rollük evrelerle ilerliyor; ilk evrede roll ücreti sabit 1 gold.
- Roll kartı, kayıt listesi ve kuşanma slotlarında şans katkısı gösteriliyor.
- Kayıt defteri yatay dört slot kullanıyor; kapalı slotlar kilitli ve etkileşimsiz.
- Temizleme butonu kaldırıldı; kuşanılmış isimler listelerde gözükmüyor.
- Menü sola yaslı ikişli kare kutulara alındı; roll sahnesi ortalandı.
- Yetenek kilitlerinin açılma koşulları kutuların ortasında görünüyor.
- Ekonomi kuralları değiştiği için eski kayıtlar sıfırlanıyor (`SAVE_VERSION = 5`).

## [0.1.2] - 2026-12-21

- Windows yayın akışındaki başarısız WebView2 kurulum adımı kaldırıldı.
- Frontend bağımlılıkları artık workflow'da ayrıca kuruluyor.
- Node sürümü 24'e yükseltildi; önceki sürümlerde yayın adımına ulaşılamadı.

<!-- SÜRÜMLER -->

## [0.1.0] - 2026-12-21

- Rust çekirdek, Tauri masaüstü arayüzü ve yerel kayıt sistemi.
- Manuel roll, karakter oluşum animasyonu, örüntü değerleme ve yetenek ağacı.
- Kayıt Defteri, kuşanma slotları, füzyon ve dönüşüm.
- Delta yama aracı, sürüm tutarlılığı kontrolü ve otomatik yayın akışı.
