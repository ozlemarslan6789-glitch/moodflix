# Yol haritası (3 hafta, 6 faz)

Çalışma günleri: Salı, Çarşamba, Cuma, Pazar (2 saat). Her faz = 2 gün = ~4 saat. Toplam ~24 saat.

## Gantt

Her sütun bir çalışma günü (2 saat).

```
Faz                                  | H1              | H2              | H3              |
                                     | Sa Ça Cu Pa     | Sa Ça Cu Pa     | Sa Ça Cu Pa     |
-------------------------------------|-----------------|-----------------|-----------------|
F1 Şablon ve temel                   | ██ ██           |                 |                 |
F2 Güvenlik temeli                   |       ██ ██     |                 |                 |
F3 Öneri API + TMDB doğrulama        |                 | ██ ██           |                 |
F4 Arayüz + performans               |                 |       ██ ██     |                 |
F5 Spoiler'sız sohbet                |                 |                 | ██ ██           |
F6 Test + güvenlik kontrolü + yayın  |                 |                 |       ██ ██     |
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

| Faz | Gün | Branch | Çıktı | Detay |
|---|---|---|---|---|
| 1 | H1 Sa-Ça | `phase/1-scaffold` | Çalışan modern şablon | `docs/phases/phase-1.md` |
| 2 | H1 Cu-Pa | `phase/2-security` | Env doğrulama, başlıklar, rate limit | `docs/phases/phase-2.md` |
| 3 | H2 Sa-Ça | `phase/3-recommend-api` | Doğrulanmış film önerisi API'si | `docs/phases/phase-3.md` |
| 4 | H2 Cu-Pa | `phase/4-ui-performance` | Hızlı, erişilebilir arayüz | `docs/phases/phase-4.md` |
| 5 | H3 Sa-Ça | `phase/5-spoiler-free-chat` | Streaming spoiler'sız sohbet | `docs/phases/phase-5.md` |
| 6 | H3 Cu-Pa | `phase/6-test-release` | Test edilmiş, canlı yayın | `docs/phases/phase-6.md` |

## Milestone'lar

- **F2 sonu (H1):** Güvenli, boş ama çalışan uygulama iskeleti.
- **F3 sonu (H2 başı):** `curl` ile ruh hali gönder → doğrulanmış 3-5 film JSON'u.
- **F4 sonu (H2):** Tarayıcıda afişli kartlar, Lighthouse mobil ≥ 90.
- **F5 sonu (H3 başı):** Filme tıkla → spoiler vermeyen sohbet.
- **F6 sonu (H3):** Vercel'de canlı, test raporu hazır.

## Faz bütünlüğü (yarıda kesilmesin)

- Her faz bağımsız ve test edilebilir bir çıktıyla biter; sonraki faz önceki fazın çıktısına yaslanır.
- Her faz 2 oturuma bölünür (gün başına 1). Görev başına commit atılır, yarıda kalan işte `wip(phase-N)` commit'i bırakılır.
- Her faz dosyasında "Devir notu" vardır: sonraki faz neyle başlıyor.

## Token bütçesi

Faz başına ~2 agent oturumu, oturum başına 1 görev grubu, ≤ 15 dosya okuma. Faz bitince yeni oturum aç.

## Kapsam dışı (v2)

Kullanıcı hesapları, favori listesi, sohbet geçmişi kaydı, mobil uygulama. Stretch (F6'da zaman kalırsa): "izledim / izlemedim" modu.

## Riskler

| Risk | Önlem |
|---|---|
| Model spoiler sızdırır | F6 test seti (20 tuzak soru) + sistem prompt sertleştirme |
| Model var olmayan film uydurur | F3 TMDB doğrulaması |
| API maliyeti artar | Rate limit, `max_tokens`, ucuz model, önbellek |
| Süre yetmez | Stretch en sona, kapsam dışı liste |
