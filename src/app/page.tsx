import { ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const SAMPLE_MOODS = [
  "Hüzünlü bir akşam, içimi ısıtacak bir film",
  "Kafamı dağıtacak hafif ve zeki bir komedi",
  "Yağmurlu gecede gizemli ama yormayan bir gerilim",
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/70 px-3.5 py-1.5 text-xs font-medium text-accent-foreground">
        <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
        <span>Bu platform spoiler vermez</span>
      </div>

      <h1 className="mt-6 text-center text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
        Bugün nasıl hissediyorsun?
      </h1>

      <p className="mt-4 max-w-xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg">
        Ruh halini birkaç kelimeyle anlat. Sana özel doğrulanmış film önerileri sunalım ve izlemeden
        önce spoiler&apos;sız sohbet et.
      </p>

      <section
        aria-label="Ruh hali giriş alanı (önizleme)"
        className="mt-8 w-full rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            aria-disabled="true"
            className="flex min-h-12 flex-1 items-center rounded-xl border border-input bg-background px-4 text-sm text-muted-foreground"
          >
            Örn: &ldquo;Mutsuzum, bol ağlamalı bir aşk filmi istiyorum&rdquo;
          </div>
          <Button type="button" size="lg" disabled className="min-h-12 px-5">
            <Sparkles className="size-4" aria-hidden="true" />
            <span>Film Öner</span>
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" aria-label="Örnek ruh halleri">
          {SAMPLE_MOODS.map((mood) => (
            <span
              key={mood}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-secondary/70 px-3.5 text-xs font-medium text-secondary-foreground"
            >
              {mood}
            </span>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Faz 1 şablonu hazır — öneri motoru ve spoiler&apos;sız sohbet sonraki fazlarda aktif
          edilecek.
        </p>
      </section>
    </main>
  );
}
