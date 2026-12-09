---
description: Bir fazı başlat (branch aç, görevleri oku)
---
Kullanım: `/start-phase N`

1. `git status` temiz mi kontrol et. Değilse dur ve bildir.
2. `git switch main`, ardından ROADMAP.md tablosundaki branch adıyla `git switch -c phase/N-ad`.
3. Yalnızca `docs/phases/phase-N.md` dosyasını oku.
4. İlk işaretlenmemiş görevi 3 satırda özetle ve onay iste.
5. Tek görev yap, test et, commit at. Sonra sıradaki görevi öner.
