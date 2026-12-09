# Faz 3: Öneri API + TMDB doğrulama (Hafta 2, Salı-Çarşamba, ~4 sa)

Branch: `phase/3-recommend-api` • Kriter odağı: güvenlik, hız

## Görevler

- [ ] **3.1 (Gün 1, 2 sa)** `src/lib/claude.ts` + `/api/recommend/route.ts`: yalnızca JSON iste, zod ile parse et, `max_tokens: 600`, kullanıcı metni yalnızca `user` rolünde, kriz sinyalinde nazik destek mesajı.
- [ ] **3.2 (Gün 2, 1 sa)** `src/lib/tmdb.ts` (sunucu tarafı): ad+yıl araması, TMDB id, afiş yolu `w342`, `revalidate: 86400`.
- [ ] **3.3 (Gün 2, 1 sa)** Önerileri `Promise.all` ile doğrula, bulunamayanı ele, 3'ten az kalırsa bir kez yeniden dene.

## Kabul kriterleri

- [ ] `curl` ile `{"mood":"mutsuzum, ağlamalı aşk filmi"}` → 3-5 doğrulanmış film (id, afiş, yıl, neden).
- [ ] Uydurma film listede yok. Boş/uzun mood → 400, limit aşımı → 429.
- [ ] API anahtarları tarayıcı bundle'ında yok.
- [ ] `lint`, `typecheck`, `build` temiz.

## Devir notu (Faz 4'e)

Faz 4, `/api/recommend` yanıt şemasını (id, title, year, posterUrl, reason) sabit kabul eder. Şema değişirse `schemas.ts` güncellenir.
