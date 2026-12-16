# Faz 2: Güvenlik temeli (Hafta 1, Cuma-Pazar, ~4 sa)

Branch: `phase/2-security` • Kriter odağı: güvenlik

## Görevler

- [x] **2.1 (Gün 1, 1 sa)** `src/lib/env.ts`: zod ile env doğrulama (eksikse açılışta hata). `.env.local` git'te yok.
- [x] **2.2 (Gün 1, 1 sa)** `src/lib/schemas.ts`: giriş (mood ≤ 300, mesaj ≤ 500) ve çıkış (`{title, year, reason}[]`, 3-5) şemaları.
- [x] **2.3 (Gün 2, 1 sa)** `next.config`: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- [x] **2.4 (Gün 2, 1 sa)** `src/lib/ratelimit.ts` (IP başına dakikada `RATE_LIMIT_PER_MIN`) ve genel hata yardımcısı (iç detay sızdırmaz).

## Kabul kriterleri

- [x] Eksik env ile uygulama anlaşılır hata verir.
- [x] Yanıt başlıklarında güvenlik başlıkları görünür.
- [x] Rate limit aşımı 429 döner (kısa script ile doğrula).
- [x] `lint`, `typecheck`, `build` temiz.

## Devir notu (Faz 3'e)

Faz 3, `env.ts`, `schemas.ts`, `ratelimit.ts` ve hata yardımcısını hazır bulur; API route'ları bunları doğrudan kullanır.
