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

## [0.1.3] - 2026-12-21

- Dört sayfa üstte yatay sıralandı; yalnızca aktif sayfa tam boyutta gösteriliyor.
- Sekme ve panel başlıkları eşitlendi; turkuaz alt başlıklar kaldırıldı.
- Kart oluşumundaki 3B zoom animasyonu kaldırıldı; rank çerçevesi büyütülüp kalınlaştırıldı.
- Şans ve değer kartın sağ altında aynı satırda, kayıt listesinde aynı stilde gösteriliyor.
- Altını sat bölümü ve yıldız favorileme kaldırıldı; kuşanma/satma işlemleri sadeleştirildi.
- Çanta kapasitesi 10'dan başlıyor, Kayıt Hazinesi yeteneğiyle 5'er artıyor ve araç çubuğunda gösteriliyor.
- Kayıt satırlarında rank rengi yalnızca solda değil tüm çerçevede.

<!-- SÜRÜMLER -->

## [0.1.0] - 2026-12-21

- Rust çekirdek, Tauri masaüstü arayüzü ve yerel kayıt sistemi.
- Manuel roll, karakter oluşum animasyonu, örüntü değerleme ve yetenek ağacı.
- Kayıt Defteri, kuşanma slotları, füzyon ve dönüşüm.
- Delta yama aracı, sürüm tutarlılığı kontrolü ve otomatik yayın akışı.
