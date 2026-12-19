import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MovieDetailView } from "@/components/movies/MovieDetailView";
import { DiscoveryErrorState } from "@/components/ui/ErrorBoundary";
import { SAMPLE_MOVIES } from "@/lib/catalog/fixtures";
import { loadMovieDetailBySlug } from "@/lib/catalog/movies-service";

export function generateStaticParams() {
  return SAMPLE_MOVIES.map((movie) => ({ slug: movie.slug }));
}

async function MovieDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await loadMovieDetailBySlug(slug);

  if (!result.movie) {
    if (result.errorMessage) {
      return (
        <main className="mx-auto flex w-full max-w-[var(--vc-container-max)] flex-1 flex-col px-4 py-12 sm:px-8 lg:px-12">
          <DiscoveryErrorState
            title="Unable to load film details"
            message={result.errorMessage}
          />
        </main>
      );
    }
    notFound();
  }

  return (
    <MovieDetailView
      movie={result.movie}
      connectionMode={result.connectionMode}
    />
  );
}

function MovieDetailFallback() {
  return (
    <main className="mx-auto flex w-full max-w-[var(--vc-container-max)] flex-1 flex-col px-4 py-12 sm:px-8 lg:px-12">
      <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
        <div className="aspect-[2/3] w-full animate-pulse rounded-2xl bg-[var(--vc-surface-elevated)]" />
        <div className="space-y-4">
          <div className="h-8 w-1/2 animate-pulse rounded bg-[var(--vc-surface-elevated)]" />
          <div className="h-24 w-full animate-pulse rounded bg-[var(--vc-surface-elevated)]" />
        </div>
      </div>
    </main>
  );
}

export default function MovieDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<MovieDetailFallback />}>
      <MovieDetailLoader params={params} />
    </Suspense>
  );
}
