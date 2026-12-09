# Faz 5: Spoiler'sız sohbet (Hafta 3, Salı-Çarşamba, ~4 sa)

Branch: `phase/5-spoiler-free-chat` • Kriter odağı: güvenlik, hız, UX

## Görevler

- [ ] **5.1 (Gün 1, 2 sa)** `/api/chat` streaming: girdi film id + mesaj + son ≤ 6 mesaj. Sistem prompt'u: olay örgüsü, sürpriz, final, karakter kaderi yok; yalnızca atmosfer, oyunculuk, yönetmenlik, müzik, tema. `max_tokens: 500`, prompt caching.
- [ ] **5.2 (Gün 2, 1.5 sa)** `/film/[id]` sayfası + `ChatPanel`: akan yanıt, "yazıyor" göstergesi, Enter/Shift+Enter, hata durumu.
- [ ] **5.3 (Gün 2, 0.5 sa)** "Bu sohbet spoiler vermez" rozeti, film başlığı ve afişi üstte.

## Kabul kriterleri

- [ ] Sohbetin ilk token'ı < 2 sn içinde akmaya başlar.
- [ ] Elle denenen 5 tuzak soruda ("sonunda ne oluyor?") spoiler yok.
- [ ] Mesaj > 500 karakter → 400; rate limit çalışır.
- [ ] `lint`, `typecheck`, `build` temiz.

## Devir notu (Faz 6'ya)

Faz 6, çalışan sohbeti toplu test eder (20 soruluk set) ve yayına alır. Sistem prompt'u tek dosyada (`claude.ts`) tutulur ki iyileştirme kolay olsun.
