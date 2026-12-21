# Yuvarlama — Ajan Rehberi

Bu dosya projede çalışan tüm ajanlar için giriş noktasıdır. Kullanıcının global `C:\Users\esat0\.config\opencode\AGENTS.md` kuralları her şeyden önce gelir.

## Kimlik ve konum

- Proje aktif geliştirme konumu: `C:\Users\esat0\OneDrive\Masaüstü\yuvarlama`.
- `C:\Users\esat0` içinde yeni proje/file oluşturma; `C:\Users\esat0\Desktop` kullanma.
- Yanıtlar ve düşünme Türkçe; kod, teknik terim ve değişken adları İngilizce kalabilir.
- Dosya üstü yorum blokları, `export function` alt başlıkları ve yasak yorum tipleri global kurallara göre uygulanır.

## Katmanlar

| Katman | Sorumluluk | Dokunmadan önce |
|---|---|---|
| `crates/core` | RNG, rank, stil, değerleme, ekonomi, yetenek, füzyon | Saf mantık; yan etki yok |
| `crates/runtime` | `Game`, komutlar, event'ler, otomatik döngü, kayıt | `Snapshot` sözleşmesini koru |
| `crates/state` | JSON kalıcılık | `SAVE_VERSION` değişirse eski kayıt sıfırlanır |
| `crates/net` | `Transport`, `LocalTransport`, `Envelope` | Çok oyunculu sonradan buraya takılır |
| `apps/desktop` | Tauri kabuğu, komut/event köprüsü | `invoke('command', { cmd })` ve `game_event` adları sabit |
| `apps/desktop/frontend` | React arayüz, demo motoru | `types.ts` sözleşmesiyle ilerle |

## Değişiklik kuralları

1. Yeni bir `Snapshot` alanı ekliyorsan üç yeri birlikte güncelle: Rust `Snapshot`, `frontend/src/types.ts`, `frontend/src/demo.ts`.
2. Yeni event ekliyorsan Rust `GameEvent`, `types.ts` ve gerekirse `App.tsx` eşleşmesini ekle.
3. Oyun kurallarını hem gerçek motorda hem demo motorunda aynı tut; tarayıcı demosu üretim davranışından sapmasın.
4. Kilitli öğeler kilitliyken içerik göstermesin. Arayüzde olasılık açıklaması, olay akışı ve ilk adımlar paneli bulunmasın.
5. Roll animasyonu biterken fiyat/rank/stil gizli kalır; backend `reveal_until` cooldown'u ile üst üste roll engeller.
6. Kayıt kapasitesi 10'dan başlar; kuşanma slotu 1, yetenek ile en fazla 4. Slotlar yataydır, kapalı olanlar kesik çizgili ve etkileşimsizdir. Kuşanlı isimler listelerde gözükmez, satış/füzyona girmez; temizleme butonu arayüzde yoktur.
7. Oyun 25 rollük evrelerle ilerler; ilk evrede ücret 1 ve en yüksek rank Epik'tir. Rank/stil ağırlıklarını `crates/core` ve `demo.ts` içinde aynı değiştir.
8. Şans katkısı roll kartında, kayıt listesinde ve dolu slotlarda `🍀 +%N` olarak görünür. Kilitli kart/slot kilit simgesi dışında içerik göstermez.
9. Para tam sayıdır; `kr` ve küsürat gösterilmez. Cüzdan üst barda belirgin durur.

## Doğrulama

Her görev sonunda, yeni bir kabukta ve tam komutlarla:

```powershell
cargo check --workspace
cd apps\desktop\frontend; npm run build
node scripts\version.mjs --check
```

Tauri `npm run dev` sürecinde Rust kaynağı değiştiyse süreci durdurup yeniden başlat. Yalnızca frontend değiştiyse Vite HMR yeterlidir.

## Sürüm ve yayın

- Sürüm kaynağı `VERSION`; `Cargo.toml`, iki `package.json`, iki `package-lock.json` ve `tauri.conf.json` `scripts/version.mjs --sync` ile eşitlenir.
- Etiket biçimi `vX.Y.Z`. `v*` push'u GitHub Actions `release` işini tetikler.
- Yayın akışı taslak bırakmaz: `gh release edit --draft=false --prerelease=false`.
- Delta yamaları `tools/delta` (bsdiff) ile üretilir ve doğrulanır; önceki sürüm ikilisi yoksa atlanır.
- Değişiklik kaydı `CHANGELOG.md` içinde Keep a Changelog biçiminde tutulur.

## Yasaklar

- `target/`, `node_modules/`, `dist/`, `*.log`, `.env*` dosyalarını commit etme.
- `SAVE_VERSION` değerini sebepsiz yükseltme; kullanıcı kaydını sıfırlar.
- `tauri.conf.json` içine `devWatcherIgnore` ekleme; Tauri reddeder.
- Üretim koduna `// TODO`, `// FIXME`, `// @ts-ignore` veya satır sonu yorumu ekleme.
