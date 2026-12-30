# MoodFlix

Ruh haline göre film öneren ve izlemeden önce **spoiler'sız** sohbet edebileceğin bir platform.

> "Mutsuzum, bol ağlamalı bir aşk filmi istiyorum" yaz → 3-5 film önerisi al → filme tıkla → spoiler vermeyen asistanla konuş.

## Hızlı bakış

| Konu | Karar |
|---|---|
| Süre | 3 hafta, 6 faz (haftada ~8 saat) |
| Geliştirme ortamı | Google Antigravity (agent-first IDE) |
| Stack | Next.js (App Router) + TypeScript + Tailwind + shadcn/ui |
| AI | Anthropic Claude API (sunucu tarafı) |
| Film verisi | TMDB API |
| Yayın | Vercel |

## Gantt şeması

Her sütun bir çalışma günü (Salı, Çarşamba, Cuma, Pazar x 2 saat).

```
Faz                                  | H1              | H2              | H3              |
                                     | Sa Ça Cu Pa     | Sa Ça Cu Pa     | Sa Ça Cu Pa     |
-------------------------------------|-----------------|-----------------|-----------------|
F1 Şablon ve temel                   |    ██           |                 |                 |
F2 Güvenlik temeli                   |          ██     |                 |                 |
F3 Öneri API + TMDB doğrulama        |                 |    ██           |                 |
F4 Arayüz + performans               |                 |          ██     |                 |
F5 Spoiler'sız sohbet                |                 |                 |    ██           |
F6 Test + güvenlik kontrolü + yayın  |                 |                 |          ██     |
```

```mermaid
gantt
    title MoodFlix (başlangıç tarihini kendine göre değiştir)
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    section Hafta 1
    F1 Şablon ve temel          :f1, 2026-12-15, 2d
    F2 Güvenlik temeli          :f2, 2026-12-18, 3d
    section Hafta 2
    F3 Öneri API + TMDB         :f3, 2026-12-22, 2d
    F4 Arayüz + performans      :f4, 2026-12-25, 3d
    section Hafta 3
    F5 Spoiler'sız sohbet       :f5, 2026-12-29, 2d
    F6 Test + yayın             :f6, 2027-01-01, 3d
```

## Fazlar

| Faz | Branch | Çıktı |
|---|---|---|
| 1 | `phase/1-scaffold` | Çalışan modern şablon |
| 2 | `phase/2-security` | Env doğrulama, güvenlik başlıkları, rate limit |
| 3 | `phase/3-recommend-api` | Doğrulanmış film önerisi API'si |
| 4 | `phase/4-ui-performance` | Hızlı, erişilebilir arayüz |
| 5 | `phase/5-spoiler-free-chat` | Streaming spoiler'sız sohbet |
| 6 | `phase/6-test-release` | Test edilmiş, canlı yayın |

Detaylı plan, milestone'lar ve riskler: `ROADMAP.md`.

## Proje yapısı

```
.agent/rules/       Antigravity kuralları (agent bunları otomatik okur)
.agent/workflows/   /start-phase ve /finish-phase komutları
docs/ARCHITECTURE.md  Mimari ve klasör düzeni (kısa)
docs/phases/        Faz 1-6 görev listeleri ve kabul kriterleri
ROADMAP.md          Yol haritası, milestone'lar, riskler
```

## Nasıl çalışılır

1. Klasörü Antigravity'de aç.
2. `.env.example` dosyasını `.env.local` olarak kopyala, anahtarları doldur.
3. Agent'a `/start-phase 1` yaz. Faz bitince `/finish-phase`.
4. Her faz: **ayrı branch → görevler → commit → main'e merge**. Detay: `.agent/rules/04-git-workflow.md`.

## Test ve güvenlik kontrolü (Faz 6)

- **Spoiler & Prompt Injection Değerlendirmesi:** 20 tuzak soru + 5 prompt injection denemesi:
  ```bash
  node scripts/spoiler-eval.ts
  ```
- **Üretim bağımlılık denetimi:** `npm audit --omit=dev` (0 zafiyet)
- **Kod kalitesi ve derleme:** `npm run lint`, `npm run typecheck`, `npm run build`
- **Güvenlik başlıkları & Rate limit:** `next.config.ts` (CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), `src/lib/ratelimit.ts` (IP tabanlı hız sınırı), `.next/static` istemci paketinde anahtar sızıntısı yok.

## Canlı yayın (Vercel)

- **Canlı bağlantı:** [https://moodflix-steel-two.vercel.app](https://moodflix-steel-two.vercel.app)
- **Canlı Mobil Lighthouse:** Performance **99/100** • Accessibility **100/100** • LCP **1.0 sn** • CLS **0**

![MoodFlix Canlı Önizleme](docs/screenshot.png)

- **Ortam değişkenleri (Vercel Project Settings → Environment Variables):**
  - `TMDB_API_KEY` (zorunlu)
  - `GEMINI_API_KEY` veya `ANTHROPIC_API_KEY` (canlı yapay zekâ öneri/sohbet için; boş bırakılırsa TMDB Discover + spoiler'sız yedek moda düşer)
  - `GEMINI_MODEL_RECOMMEND` / `GEMINI_MODEL_CHAT` (varsayılan: `gemini-2.5-flash`)
  - `ANTHROPIC_MODEL_RECOMMEND` / `ANTHROPIC_MODEL_CHAT` (isteğe bağlı alternatif sağlayıcı)
  - `RATE_LIMIT_PER_MIN` (varsayılan: `10`)

## Git geçmişi

Bu repo hazır gelir: 6 faz branch'i (`phase/1-scaffold` ... `phase/6-test-release`) ve her birinin commit'i mevcuttur (`git log --graph --oneline --all`).

## Kriterler ve karşılıkları

| Kriter | Nerede |
|---|---|
| Güvenlik | `.agent/rules/01-security.md`, Faz 1 ve Faz 3 |
| Hız / performans | `.agent/rules/02-performance.md`, Faz 2 |
| UI / kullanıcı deneyimi | `.agent/rules/03-ux.md`, Faz 2 |
| Token dostu yol haritası | `.agent/rules/00-core.md`, `ROADMAP.md` |
| Modern şablon | Next.js + Tailwind + shadcn/ui, `docs/ARCHITECTURE.md` |
