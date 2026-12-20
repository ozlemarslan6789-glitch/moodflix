import { ArrowRight, Film } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { VerifiedMovie } from "@/lib/schemas";

interface MovieCardProps {
  movie: VerifiedMovie;
  isFirst?: boolean;
}

export function MovieCard({ movie, isFirst = false }: MovieCardProps) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-shadow duration-200 hover:shadow-md">
      <Link
        href={`/film/${movie.id}`}
        className="flex flex-1 flex-col rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted">
          {movie.posterUrl ? (
            <Image
              src={movie.posterUrl}
              alt={`${movie.title} (${movie.year}) film afişi`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              preload={isFirst}
              fetchPriority={isFirst ? "high" : undefined}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
              <Film className="size-10 opacity-60" aria-hidden="true" />
              <span className="text-xs font-medium">Afiş bulunamadı</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary">
              {movie.title}
            </h3>
            <span className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-secondary-foreground">
              {movie.year}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">{movie.reason}</p>

          <div className="mt-auto flex items-center gap-1.5 pt-2 text-xs font-semibold text-primary">
            <span>Spoiler&apos;sız sohbet et</span>
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
