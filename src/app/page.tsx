import { ShieldCheck } from "lucide-react";
import { MoodForm } from "@/components/MoodForm";

export default function HomePage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 py-10 sm:px-6 sm:py-16"
    >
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

      <div className="w-full max-w-4xl">
        <MoodForm />
      </div>
    </main>
  );
}
