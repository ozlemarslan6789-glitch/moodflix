# Faz 4: Arayüz + performans (Hafta 2, Cuma-Pazar, ~4 sa)

Branch: `phase/4-ui-performance` • Kriter odağı: UX, hız

## Görevler

- [ ] **4.1 (Gün 1, 2 sa)** `MoodForm`: büyük kutu, örnek ifade chip'leri, karakter sayacı; loading skeleton, hata + tekrar dene, boş durum.
- [ ] **4.2 (Gün 1, 1 sa)** `MovieCard`: `next/image` afiş, ad, yıl, neden metni, `/film/[id]` bağlantısı, ilk kart `priority`.
- [ ] **4.3 (Gün 2, 1 sa)** Erişilebilirlik ve tema: klavye gezinmesi, odak halkası, kontrast, `prefers-reduced-motion`.
- [ ] **4.4 (Gün 2, 1 sa)** Performans turu: Lighthouse mobil, bundle boyutu, gereksiz `"use client"` temizliği.

## Kabul kriterleri

- [ ] Tarayıcıda ruh hali yaz → afişli 3-5 kart görünür.
- [ ] Lighthouse mobil: Performance ≥ 90, Accessibility ≥ 95, LCP < 2.5 sn, CLS < 0.1.
- [ ] İlk JS ≤ 150 KB (gzip); 360px genişlikte düzen bozulmaz.
- [ ] `lint`, `typecheck`, `build` temiz.

## Devir notu (Faz 5'e)

Kartlar `/film/[id]` adresine gider; bu sayfa Faz 5'te oluşturulur. O zamana dek bağlantı 404 verebilir, bu beklenen durumdur.
