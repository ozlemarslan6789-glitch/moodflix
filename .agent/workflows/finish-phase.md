---
description: Fazı bitir (kontrol, commit, merge)
---
Kullanım: `/finish-phase`

1. `npm run lint && npm run typecheck && npm run build` çalıştır. Hata varsa düzelt.
2. `npm audit --omit=dev` çalıştır, yüksek riskli açıkları raporla.
3. `docs/phases/phase-N.md` kabul kriterlerini işaretle, eksik varsa dur.
4. `git add -A && git commit -m "chore(phase-N): faz N tamamlandı"`.
5. `git switch main && git merge --no-ff phase/N-ad`.
6. Sonraki faz için `/start-phase N+1` öner. Bağlamı temiz tutmak için yeni oturum aç.
