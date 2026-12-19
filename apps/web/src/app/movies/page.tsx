import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MovieCardSkeleton } from "@/components/movies/MovieCard";
import { MovieDiscoverySection } from "@/features/discovery/MovieDiscoverySection";
import { loadInitialMovieCatalog } from "@/lib/catalog/movies-service";

async function MoviesCatalogueLoader() {
  const catalog = await loadInitialMovieCatalog();
  return (
    <MovieDiscoverySection
      initialNowShowing={catalog.nowShowing}
      initialComingSoon={catalog.comingSoon}
      genres={catalog.genres}
      initialConnectionMode={catalog.connectionMode}
    />
  );
}

function CatalogueSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[var(--vc-container-max)] px-4 py-12 sm:px-8 lg:px-12">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MovieCardSkeleton />
        <MovieCardSkeleton />
        <MovieCardSkeleton />
        <MovieCardSkeleton />
      </div>
    </div>
  );
}

export default function MoviesPage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[var(--vc-container-max)] px-4 pt-10 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <div className="mt-6 max-w-2xl space-y-3">
          <h1
            className="text-4xl font-semibold text-[var(--vc-ivory)] sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Movie Catalogue
          </h1>
          <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
            Explore currently showing and upcoming releases powered by
            VISTACINÉ&apos;s canonical discovery contracts and provider adapter.
          </p>
        </div>
      </div>

      <Suspense fallback={<CatalogueSkeleton />}>
        <MoviesCatalogueLoader />
      </Suspense>
    </main>
  );
}
