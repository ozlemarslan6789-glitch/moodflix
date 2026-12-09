# Faz 1: Şablon ve temel (Hafta 1, Salı-Çarşamba, ~4 sa)

Branch: `phase/1-scaffold` • Kriter odağı: modern şablon, token dostu yapı

## Görevler

- [x] **1.1 (Gün 1, 2 sa)** `create-next-app` (TypeScript, Tailwind, App Router, `src/`), shadcn/ui kurulumu, `typecheck` scripti, ESLint + Prettier.
- [x] **1.2 (Gün 2, 1 sa)** `ARCHITECTURE.md`'deki klasör iskeleti (boş dosyalar/klasörler), `next/font`, açık/koyu tema altyapısı.
- [x] **1.3 (Gün 2, 1 sa)** Basit `layout.tsx` + yer tutucu ana sayfa, `<html lang="tr">`, meta etiketleri.

## Kabul kriterleri

- [x] `npm run dev` açılır, yer tutucu sayfa görünür.
- [x] `lint`, `typecheck`, `build` temiz.
- [x] Gereksiz bağımlılık yok (`package.json` kısa).

## Devir notu (Faz 2'ye)

Faz 2, `src/lib/` iskeletini ve çalışan build'i varsayar. Yeni paket yalnızca `zod` ve `@anthropic-ai/sdk` eklenecek.
