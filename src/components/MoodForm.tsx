"use client";

import { AlertCircle, Film, HeartHandshake, RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MovieCard } from "@/components/MovieCard";
import { MovieCardSkeletonGrid } from "@/components/Skeletons";
import { Button } from "@/components/ui/button";
import { MAX_MOOD_LENGTH } from "@/lib/constants";
import type { RecommendResponse, VerifiedMovie } from "@/lib/schemas";

const SAMPLE_MOODS = [
  "Hüzünlü bir akşam, içimi ısıtacak bir film",
  "Kafamı dağıtacak hafif ve zeki bir komedi",
  "Yağmurlu gecede gizemli ama yormayan bir gerilim",
  "Bol ağlamalı ama umut veren bir aşk filmi",
  "Adrenalini yüksek, tempolu bir aksiyon",
  "Gerçekten ürperten sürükleyici bir korku",
  "Zihnimi açacak atmosferik bir bilim kurgu",
  "Nostaljik ve masalsı bir animasyon",
] as const;

type RequestState =
  | { status: "idle" }
  | { status: "loading"; mood: string }
  | { status: "success"; mood: string; movies: VerifiedMovie[] }
  | { status: "crisis"; mood: string; supportMessage: string }
  | { status: "error"; mood: string; message: string };

export function MoodForm() {
  const [mood, setMood] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [state, setState] = useState<RequestState>({ status: "idle" });

  const inputId = useId();
  const counterId = useId();
  const errorId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchRecommendations = useCallback(
    async (rawMood: string, excludeTitles?: readonly string[]) => {
    const trimmed = rawMood.trim();
    if (!trimmed) {
      setValidationError("Lütfen ruh halinizi kısaca yazın.");
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length > MAX_MOOD_LENGTH) {
      setValidationError(`Ruh hali en fazla ${MAX_MOOD_LENGTH} karakter olabilir.`);
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setState({ status: "loading", mood: trimmed });

    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mood: trimmed,
          ...(excludeTitles && excludeTitles.length > 0 ? { excludeTitles } : {}),
        }),
        signal: controller.signal,
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const apiError =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Öneriler alınırken bir sorun oluştu. Lütfen tekrar deneyin.";
        setState({ status: "error", mood: trimmed, message: apiError });
        return;
      }

      const data = payload as RecommendResponse | null;
      if (data && "crisis" in data && data.crisis === true) {
        setState({
          status: "crisis",
          mood: trimmed,
          supportMessage: data.supportMessage,
        });
        return;
      }

      if (data && Array.isArray(data.movies) && data.movies.length > 0) {
        setState({
          status: "success",
          mood: trimmed,
          movies: data.movies,
        });
        return;
      }

      setState({
        status: "error",
        mood: trimmed,
        message: "Şu anda uygun film önerisi bulunamadı. Lütfen farklı bir ifade deneyin.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setState({
        status: "error",
        mood: trimmed,
        message: "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.",
      });
    }
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void fetchRecommendations(mood);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void fetchRecommendations(mood);
    }
  };

  const handleChipClick = (sampleMood: string) => {
    setMood(sampleMood);
    setValidationError(null);
    void fetchRecommendations(sampleMood);
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    setMood("");
    setValidationError(null);
    setState({ status: "idle" });
    textareaRef.current?.focus();
  };

  const isLoading = state.status === "loading";
  const remaining = MAX_MOOD_LENGTH - mood.length;
  const isNearLimit = remaining <= 30;

  return (
    <div className="mt-8 w-full space-y-8">
      <section
        aria-label="Ruh hali giriş formu"
        className="w-full rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={inputId} className="text-sm font-semibold text-card-foreground">
                Ruh halini anlat
              </label>
              <span
                id={counterId}
                aria-live="polite"
                className={`font-mono text-xs tabular-nums ${
                  isNearLimit ? "font-semibold text-destructive" : "text-muted-foreground"
                }`}
              >
                {mood.length} / {MAX_MOOD_LENGTH}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id={inputId}
              name="mood"
              rows={3}
              maxLength={MAX_MOOD_LENGTH}
              value={mood}
              onChange={(event) => {
                setMood(event.target.value);
                if (validationError) setValidationError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder='Örn: "Mutsuzum, bol ağlamalı ama sonunda umut veren bir aşk filmi istiyorum"'
              aria-invalid={validationError ? "true" : "false"}
              aria-describedby={validationError ? `${counterId} ${errorId}` : counterId}
              disabled={isLoading}
              className="min-h-24 w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
            />

            {validationError ? (
              <p
                id={errorId}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Enter ile gönder, yeni satır için Shift + Enter kullan.
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="min-h-11 w-full px-6 sm:w-auto"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              <span>{isLoading ? "Filmler Seçiliyor..." : "Film Öner"}</span>
            </Button>
          </div>
        </form>

        <div className="mt-5 border-t border-border/70 pt-4">
          <p className="mb-2.5 text-xs font-medium text-muted-foreground">Örnek ruh halleri</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Örnek ruh halleri">
            {SAMPLE_MOODS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={isLoading}
                onClick={() => handleChipClick(sample)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border bg-secondary/80 px-3.5 py-2 text-left text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </section>

      {state.status === "idle" ? (
        <section
          aria-label="Başlangıç bilgisi"
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center"
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Film className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Sana uygun filmler burada görünecek
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Ruh halini yaz veya yukarıdaki örneklerden birini seç; TMDB üzerinden doğrulanmış 3–5
            film önerisi hazırlayalım.
          </p>
        </section>
      ) : null}

      {state.status === "loading" ? (
        <section aria-label="Yüklenen film önerileri" aria-busy="true" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Öneriler hazırlanıyor...
            </h2>
          </div>
          <MovieCardSkeletonGrid count={3} />
        </section>
      ) : null}

      {state.status === "error" ? (
        <section
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">Öneriler alınamadı</h2>
              <p className="text-sm text-muted-foreground">{state.message}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void fetchRecommendations(state.mood)}
            className="min-h-11 shrink-0"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>Tekrar Dene</span>
          </Button>
        </section>
      ) : null}

      {state.status === "crisis" ? (
        <section
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <HeartHandshake className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-foreground">Yanındayız</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {state.supportMessage}
              </p>
              <Button type="button" variant="outline" onClick={handleReset} className="min-h-11">
                Yeni bir arama yap
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {state.status === "success" ? (
        <section aria-label="Önerilen filmler" aria-live="polite" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Sana Özel Film Önerileri
            </h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                {state.movies.length} film doğrulandı
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  void fetchRecommendations(
                    state.mood,
                    state.movies.map((movie) => movie.title)
                  )
                }
                className="min-h-9"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Farklı öneriler</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {state.movies.map((movie, index) => (
              <MovieCard key={movie.id} movie={movie} isFirst={index === 0} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
