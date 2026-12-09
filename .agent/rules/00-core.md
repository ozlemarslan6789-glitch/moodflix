# Çekirdek kurallar (her zaman geçerli)

## Proje
MoodFlix: ruh haline göre film önerisi + spoiler'sız film sohbeti.
Stack: Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui, Claude API, TMDB.
Mimari: `docs/ARCHITECTURE.md`. Plan: `ROADMAP.md`. Aktif faz: `docs/phases/`.

## Token dostu çalışma
- Önce yalnızca aktif fazın dosyasını oku (`docs/phases/phase-N.md`). Tüm repo'yu tarama.
- Bir oturum = bir görev. Bitince commit at, yeni oturum öner.
- Dosya okumadan önce `grep`/dosya adıyla hedefle; tam klasör dökümü alma.
- Dosyalar ≤ 150 satır. Büyürse böl.
- Açıklama kısa olsun: ne değişti, neden, nasıl test edildi (en çok 5 satır).
- Aynı kodu tekrar yazma, mevcut yardımcıyı kullan. Gereksiz bağımlılık ekleme.
- Büyük çıktıları (log, build çıktısı) özetle, yapıştırma.
- Emin olmadığın varsayımı yapma, tek soru sor.

## Kod kalitesi
- TypeScript `strict`, `any` yasak. Her dış girdi zod ile doğrulanır.
- İsimler İngilizce, kullanıcıya görünen metinler Türkçe.
- Her görev sonunda: `npm run lint && npm run typecheck` temiz olmalı.
