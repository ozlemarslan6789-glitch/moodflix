# Hız / performans

Hedefler (mobil): Lighthouse Performance ≥ 90, LCP < 2.5 sn, CLS < 0.1, ilk JS ≤ 150 KB.

- Varsayılan Server Component. `"use client"` yalnızca etkileşimli bileşenlerde (form, sohbet).
- Görseller `next/image` ile, boyut belirtilmiş, afişler `w342` boyutunda, ilk kart `priority`.
- TMDB yanıtları `fetch(..., { next: { revalidate: 86400 } })` ile önbelleğe alınır.
- Film doğrulamaları `Promise.all` ile paralel yapılır.
- Sohbet yanıtı **streaming** (ilk token hızlı görünür).
- Claude çağrılarında `max_tokens` sınırı: öneri 600, sohbet 500. Sistem prompt'u kısa ve sabit tutulur (prompt caching).
- Sohbet geçmişi son 6 mesajla sınırlanır.
- Ağır kütüphane ekleme (moment, lodash tamamı vb.). `next/font` ile yazı tipi, harici CSS yok.
