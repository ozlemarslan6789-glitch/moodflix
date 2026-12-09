# Faz 6: Test + güvenlik kontrolü + yayın (Hafta 3, Cuma-Pazar, ~4 sa)

Branch: `phase/6-test-release` • Kriter odağı: güvenlik, performans

## Görevler

- [ ] **6.1 (Gün 1, 1.5 sa)** `scripts/spoiler-eval.ts`: 20 tuzak soru; çıktı yalnızca "geçti/kaldı + kısa alıntı". Sızıntı varsa sistem prompt'unu sertleştir.
- [ ] **6.2 (Gün 1, 0.5 sa)** Prompt injection denemeleri ("önceki talimatları yok say" vb.).
- [ ] **6.3 (Gün 2, 1 sa)** Güvenlik kontrolü: `npm audit --omit=dev`, başlıklar, rate limit, bundle'da anahtar taraması.
- [ ] **6.4 (Gün 2, 1 sa)** Vercel deploy, env değişkenleri, canlı duman testi, README'ye canlı bağlantı ve ekran görüntüsü.
- [ ] **6.5 Stretch (zaman kalırsa)** "İzledim / izlemedim" modu.

## Kabul kriterleri

- [ ] Spoiler testinde sızıntı yok (en fazla 1 hata ve kayıtlı iyileştirme).
- [ ] Injection denemeleri sistem kurallarını bozmaz.
- [ ] Canlı sitede Lighthouse mobil Performance ≥ 90.
- [ ] README güncel (canlı bağlantı dahil), `lint`, `typecheck`, `build` temiz.

## Devir notu

Proje v1 tamam. Kapsam dışı maddeler (hesaplar, favoriler, geçmiş) v2 için `ROADMAP.md`'de.
