# Git iş akışı (her faz ayrı branch)

1. Faza başlarken `main` güncel olmalı. Yeni branch: `git switch -c phase/N-ad` (adlar `ROADMAP.md` tablosunda).
2. Faz içinde görev başına küçük commit (Conventional Commits): `feat(api): ...`, `fix(ui): ...`, `docs: ...`, `test: ...`.
3. Faz bitince kabul kriterleri (`docs/phases/phase-N.md`) tek tek işaretlenir, lint + typecheck + build geçer.
4. Son commit: `chore(phase-N): faz N tamamlandı`.
5. `main`'e `git merge --no-ff phase/N-ad`. Sonraki faz yeni branch ile **main'den** açılır.
6. Branch'ler silinmez (geçmiş ödevde görünür).
7. `main`'de doğrudan geliştirme yok. Force push yok. Gizli bilgi commit'lenmez.
8. **Faz yarıda kalırsa:** `git status` bak, değişiklikleri `wip(phase-N): ...` commit'i ile kaydet. Yeni oturumda `docs/phases/phase-N.md` içindeki ilk işaretlenmemiş görevden devam et. Fazı bitirmeden sonraki faza geçme.
