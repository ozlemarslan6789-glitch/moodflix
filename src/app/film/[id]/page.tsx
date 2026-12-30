import { ArrowLeft, Clock, Film, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { movieIdSchema } from "@/lib/schemas";
import { getMovieById } from "@/lib/tmdb";

interface FilmDetailPageProps {
  params: Promise<{ id: string }>;
}

function parseRouteMovieId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = movieIdSchema.safeParse(Number(rawId));
  return parsed.success ? parsed.data : null;
}

export async function generateMetadata({ params }: FilmDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const movieId = parseRouteMovieId(id);
  if (!movieId) {
    return { title: "Film Bulunamadı" };
  }

  const movie = await getMovieById(movieId).catch(() => null);
  if (!movie) {
    return { title: "Film Bulunamadı" };
  }

  return {
    title: `${movie.title}${movie.year ? ` (${movie.year})` : ""} — Spoiler'sız Sohbet`,
    description: `${movie.title} hakkında spoiler vermeden atmosfer, oyunculuk ve tema sohbeti yap.`,
  };
}

function FilmDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Film bilgileri yükleniyor">
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div className="aspect-[2/3] w-28 shrink-0 animate-pulse rounded-xl bg-muted sm:w-32" />
        <div className="flex flex-1 flex-col gap-3">
          <div className="h-6 w-48 animate-pulse rounded-full bg-muted" />
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
          <div className="flex gap-2">
            <div className="h-6 w-16 animate-pulse rounded-md bg-muted" />
            <div className="h-6 w-20 animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </div>
      <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
    </div>
  );
}

async function FilmDetailContent({ params }: FilmDetailPageProps) {
  const { id } = await params;
  const movieId = parseRouteMovieId(id);
  if (!movieId) {
    notFound();
  }

  const movie = await getMovieById(movieId);
  if (!movie) {
    notFound();
  }

  return (
    <>
      <header className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-32">
          {movie.posterUrl ? (
            <Image
              src={movie.posterUrl}
              alt={`${movie.title}${movie.year ? ` (${movie.year})` : ""} film afişi`}
              fill
              sizes="(max-width: 640px) 112px, 128px"
              preload
              fetchPriority="high"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-2 text-center text-muted-foreground">
              <Film className="size-7 opacity-60" aria-hidden="true" />
              <span className="text-[11px] font-medium">Afiş yok</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Bu sohbet spoiler vermez</span>
            </span>
            {movie.year ? (
              <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-secondary-foreground">
                {movie.year}
              </span>
            ) : null}
            {movie.runtime ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                <Clock className="size-3" aria-hidden="true" />
                <span>{movie.runtime} dk</span>
              </span>
            ) : null}
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-card-foreground sm:text-3xl">
              {movie.title}
            </h1>
            {movie.originalTitle !== movie.title ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{movie.originalTitle}</p>
            ) : null}
          </div>

          {movie.genres.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {movie.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                  {genre}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <ChatPanel
        movie={{
          id: movie.id,
          title: movie.title,
          year: movie.year,
        }}
      />
    </>
  );
}

export default function FilmDetailPage({ params }: FilmDetailPageProps) {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Önerilere dön</span>
        </Link>
      </div>

      <Suspense fallback={<FilmDetailSkeleton />}>
        <FilmDetailContent params={params} />
      </Suspense>
    </main>
  );
}
