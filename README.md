# Yuvarlama — İsim Avı

Rust çekirdekli, Tauri masaüstü arayüzlü yuvarlama/koleksiyon oyunu.

## Çalıştırma

VS Code ile `yuvarlama.code-workspace` dosyasını aç, ardından terminalde:

```powershell
cd apps\desktop
npm run dev
```

İlk açılışta Rust derlemesi biraz sürer. Sonrasında Vite HMR sayesinde `apps/desktop/frontend/src` içindeki değişiklikler anında ekrana yansır. Rust tarafında değişiklik yaptıysan `npm run dev` işlemini durdurup yeniden başlat.

Tarayıcıda hızlı demo için:

```powershell
cd apps\desktop\frontend
npm run dev
```

`http://localhost:1420` adresinde Rust olmadan demo motoruyla oynanır (üstte `TARAYICI DEMOSU` rozeti görünür).

Doğrulama:

```powershell
cargo check --workspace
cd apps\desktop\frontend
npm run build
```

## Oyun döngüsü

- Başlangıç kasası **10**, ilk evrede roll ücreti sabit **1**; ilk 10 roll başlangıç kasasından karşılanır. Oyun her **25 roll**'de bir evre ilerler; ücret sonraki evrelerde 2 gold artar. Roll yalnızca tıklamayla atılır; otomatik akış sonradan yetenek ile açılır. Üst barda yalnızca cüzdan ve pasif gelir artışı gösterilir.
- İsim anında belirmez: önce kaç karakter olacağı görünür, ardından harfler değişe değişe dönerek soldan sağa yerine oturur. Fiyat ve rank yalnızca oluşum bitince açıklanır.
- Oluşum süresi başlangıçta **4 saniye**; Hızlı Geliştirme yeteneğiyle 400'er ms kısalarak **2 saniyeye** iner. Manuel ve otomatik roll aynı animasyondan geçer; backend yeni roll'u animasyon bitmeden başlatmaz.
- Paneller kademeli açılır: 1 roll → Kayıt Defteri, 3 roll → Yetenek Ağacı, 8 isim → Füzyon, 15 roll → Otomatik Roll. Otomatik satış her zaman açık ayardır.
- Para tam sayıdır; en küçük birim **1**, üst sınır **1.000.000.000**. Arayüzde küsürat veya `kr` kullanılmaz.
- İsimler sözlüksüz üretilir: `@` + rastgele küçük harf/rakam dizisi (ör. `@k7m42`). Alt çizgi ve hazır kelime yok. `sibel` gibi bir metin ancak olasılık içinde, milyonlarca kombinasyon arasında keşfedilebilir.
- Rank taban ağırlıkları: Sıradan 60, Sıradışı 25, Nadir 10, Epik 3.5, Efsanevi 1, Mitik 0.35, Kutsal 0.1, Kadim 0.05. Yonca, İsim Avcısı, pity ve kuşanlı isimler üst rank ağırlıklarını artırır. Evre tavanı rankları sınırlar: ilk evrede en yüksek **Epik** çıkar; Efsanevi 26. roll'den, Mitik 51. roll'den açılır. Erken roll'de yüksek rank gelmez.
- 8 stil: İtalik, Kalın, Altı Çizili, Üstü Çizili, Rainbow, Celestial, Neon, Glitch. Özel stiller roll'de yaklaşık **%0.004** ihtimalle görülür; asıl yolları füzyondur. Stil efekti `@` dâhil tüm isme uygulanır.
- Değerleme; harf sayısı, benzersiz harf, rakam, `123456` gibi artan rakam dizisi, `abcdfg` gibi artan harf dizisi, `xxx` gibi tekrar ve palindrom örüntülerini ödüllendirir. Rank ve stil çarpanları uygulanır. Örüntü yakalanırsa oluşum animasyonu hızlanır, parlar ve sinyal rozeti çıkar.
- Kayıt Defteri başlangıçta **10 isim** saklar; Kayıt Hazinesi yeteneğiyle 5'er, en fazla 25'e çıkar. Kapasite `SIRALA` ve `Toplu Sat`ın sağında `kullanılan/kapasite` biçiminde görünür. Kuşanma Slots yeteneğiyle 4 slota çıkılır. Slotlar yatay `[][][][]` dizilir; ilk slot açık, diğerleri kesik çizgili kilitli ve etkileşimsiz. Kuşanlı isimler listelerde gözükmez. `EN İYİSİNİ KUŞAN` her zaman en değerli isimleri seçer; satırdan `KUŞAN` ile değersiz isim de kuşanılabilir, slot'a tıklayınca sökülür. Kuşanlı isimler satış/füzyona girmez; temizleme butonu yoktur.
- Şans katkısı kartta `🍀 +%N`, kayıt listesinde ve dolu slotlarda aynı biçimde görünür; kartın sağ altında şans ve `🪙` değer yan yana, aynı stilde durur. Yıldız favorileme sistemi yoktur.
- Roll Sahnesi, Kayıt Defteri, Yetenek Ağacı ve Füzyon üstte yatay sıralanır; yalnızca aktif sayfa altta tam boyutta gösterilir. Sekme ve panel başlıkları aynıdır.
- Roll, otomatik roll ve otomatik satış alt kontrol çubuğundan yönetilir; bu çubuk her sayfada görünür. Roll sahnesinde roll butonu yoktur.
- Otomatik satış her zaman kullanılabilir: rank'lar ayrı ayrı açılır/kapatılır ve seçilen fiyat sınırının altındaki isimler anında satılır. Otomatik roll yetenek ağacından açıldıktan sonra burada görünür.
- Füzyon: hedef ismin adı korunur; fedalar yanar. Stil füzyonu özel stillerden birini verir. Ayrıca 25 aynı rank isim, Yıldız Toplayıcı ile 1 üst rank isme dönüşür.
- Pasif gelir Akış yeteneğiyle artar; cüzdanda yeşil `+N` animasyonu olarak görünür.
- Yetenek ağacı ikiye ayrılır: oynanışı açan dönüm noktaları ve döngüde tekrar eden şans/gelir/hız bonusları. Kilitli kartlar içeriğini göstermez.

## Yapı

```text
crates/core       RNG, rank, stil, değerleme, ekonomi, yetenek, füzyon
crates/state      JSON kalıcılık (sonra SQLite)
crates/runtime    komutlar, olaylar, otomatik döngü (sonradan açılır)
crates/net        Command/Event protokolü + LocalTransport
apps/desktop      Tauri kabuğu
apps/desktop/frontend  React + CSS arayüz
tools/delta       bsdiff tabanlı delta yama aracı
scripts           sürüm, yayın ve delta otomasyonu
.github/workflows tag tetikli yayın akışı
```

Kayıt dosyası Tauri `app_data_dir` altında `state.json` olarak tutulur.

## Sürümleme ve yayın

Tek doğruluk kaynağı `VERSION` dosyasıdır; `Cargo.toml`, iki `package.json`, iki `package-lock.json` ve `tauri.conf.json` aynı sürümü taşır.

```powershell
node scripts/version.mjs --check
node scripts/version.mjs --sync
node scripts/version.mjs --bump patch
git tag -a v0.1.1 -m "Yuvarlama v0.1.1"
git push origin main --tags
```

`v*` etiketi gönderildiğinde `.github/workflows/release.yml` tetiklenir. Akış önce sürüm tutarlılığını kontrol eder, Tauri paketini derler, önceki sürümün ikilisini indirip `tools/delta` ile `.bsdiff` yaması üretir, yamayı doğrular, `SHA256SUMS.txt` oluşturur ve GitHub Release'i **taslak olmadan** yayımlar. İlk sürümde önceki ikili yoksa delta atlanır.

Yamayı yerelde uygulamak için:

```powershell
cargo run -p yuvarlama-delta -- apply eski.exe delta-0.1.0-to-0.1.1.bsdiff yeni.exe
```

## Ajanlar için

Yeni bir ajan katkıya başlamadan önce `AGENTS.md` dosyasını okusun. Kısa özet:

- Oyun kuralları `crates/core`, komut/event akışı `crates/runtime`, UI sözleşmesi `apps/desktop/frontend/src/types.ts` içinde.
- Backend ve demo motoru aynı sözleşmeyi kullanır; yeni bir alan eklerken `types.ts`, `demo.ts` ve Rust `Snapshot` yapısını birlikte güncelle.
- Değişiklikten sonra `cargo check --workspace` ve `cd apps/desktop/frontend; npm run build` zorunlu.
- Yorum stili, dil ve proje konumu kullanıcının global `AGENTS.md` kurallarına tabidir.
- Sürüm değiştirmek için dosyaları elle düzenleme; `scripts/version.mjs --bump` kullan.
- Gizli anahtar, `target/`, `node_modules/`, `dist/` ve günlük dosyaları asla commit etme.

## Sonraki adımlar

- SQLite kalıcılığı ve çoklu profil
- WebSocket sunucusu + takas/global akış/sıralama
- Rank'a özel partikül yoğunluğu ve daha fazla ses katmanı
