# Güvenlik

- API anahtarları yalnızca sunucuda (`process.env`). `NEXT_PUBLIC_` ile anahtar **asla**.
- `.env*` commit'lenmez (`.env.example` hariç). Anahtar loglanmaz.
- Env değişkenleri `src/lib/env.ts` içinde zod ile doğrulanır; eksikse uygulama açılışta hata verir.
- Her API route: (1) zod ile giriş doğrulama, (2) IP başına rate limit, (3) boyut sınırı (mood ≤ 300, mesaj ≤ 500 karakter), (4) genel hata mesajı (iç detay sızdırma).
- Güvenlik başlıkları `next.config`: CSP, HSTS, X-Content-Type-Options, X-Frame-Options (DENY), Referrer-Policy, Permissions-Policy.
- Kullanıcı metni her zaman `user` rolünde gider; sistem prompt'una birleştirilmez (prompt injection önlemi).
- Model çıktısı güvenilmez: JSON'u zod ile parse et, HTML olarak render etme (`dangerouslySetInnerHTML` yasak).
- Dış istekler yalnızca izinli alanlara: Anthropic, TMDB.
- Kriz sinyali (kendine zarar vb.) → film önerisi yerine nazik, kısa bir destek mesajı göster.
- `npm audit --omit=dev` faz sonunda çalıştırılır, yüksek riskli açık varsa düzeltilir.
