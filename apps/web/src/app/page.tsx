import { Suspense } from "react";
import { HomeView } from "@/components/home/HomeView";
import { MovieCardSkeleton } from "@/components/movies/MovieCard";
import { MovieDiscoverySection } from "@/features/discovery/MovieDiscoverySection";
import { fixtureCatalogRepository } from "@/lib/catalog/fixtures";
import { loadInitialMovieCatalog } from "@/lib/catalog/movies-service";

async function DiscoverySectionLoader() {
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

function DiscoveryLoadingFallback() {
  return (
    <section
      aria-label="Loading movies"
      className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12"
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MovieCardSkeleton />
        <MovieCardSkeleton />
        <MovieCardSkeleton />
        <MovieCardSkeleton />
      </div>
    </section>
  );
}

export default function HomePage() {
  const cinemas = fixtureCatalogRepository.listCinemas();
  const formats = fixtureCatalogRepository.listExperienceFormats();

  return (
    <HomeView
      cinemas={cinemas}
      formats={formats}
      discoverySlot={
        <Suspense fallback={<DiscoveryLoadingFallback />}>
          <DiscoverySectionLoader />
        </Suspense>
      }
    />
  );
}
