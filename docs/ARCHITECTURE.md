# Mimari (kısa)

## Akış

```
Tarayıcı ──POST /api/recommend──▶ Sunucu ──▶ Claude (JSON film listesi)
                                     └────▶ TMDB (doğrula + afiş)
Tarayıcı ──POST /api/chat (stream)─▶ Sunucu ──▶ Claude (spoiler'sız sistem prompt)
```

API anahtarları yalnızca sunucuda. Tarayıcı hiçbir dış servisi doğrudan çağırmaz.

## Klasör düzeni

```
src/app/                 sayfalar (page.tsx, film/[id]/page.tsx)
src/app/api/recommend/   route.ts
src/app/api/chat/        route.ts
src/components/          MoodForm, MovieCard, ChatPanel, Skeletons
src/lib/env.ts           zod ile env doğrulama
src/lib/claude.ts        Anthropic istemcisi + prompt'lar
src/lib/tmdb.ts          TMDB istemcisi (cache'li)
src/lib/ratelimit.ts     IP başına limit
src/lib/schemas.ts       zod giriş/çıkış şemaları
scripts/spoiler-eval.ts  Faz 6 spoiler test seti
```

## Modeller (env ile değişir)

- Öneri: `ANTHROPIC_MODEL_RECOMMEND` (varsayılan `claude-haiku-5-5`, ucuz ve hızlı)
- Sohbet: `ANTHROPIC_MODEL_CHAT` (varsayılan `claude-sonnet-5-5`, daha iyi kural takibi)

## Veri

Veritabanı yok (v1). Durum yok. Önbellek: Next.js fetch cache + kısa ömürlü bellek içi map.
