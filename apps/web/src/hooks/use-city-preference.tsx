"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SAMPLE_CITIES } from "@/lib/catalog/fixtures";
import type { CityRecord } from "@/lib/catalog/types";
import {
  CITY_STORAGE_KEY,
  DEFAULT_CITY_SLUG,
  getCityBySlug,
  parseStoredCitySlug,
} from "@/lib/preferences/city";

interface CityContextValue {
  citySlug: string;
  activeCity: CityRecord;
  cities: readonly CityRecord[];
  setCitySlug: (slug: string) => void;
}

const CITY_CHANGE_EVENT = "vistacine:city-change";
let hasHydratedClientStorage = false;

function subscribeCityStore(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let frameId: number | null = null;
  if (!hasHydratedClientStorage) {
    frameId = window.requestAnimationFrame(() => {
      hasHydratedClientStorage = true;
      onStoreChange();
    });
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CITY_STORAGE_KEY || event.key === null) {
      hasHydratedClientStorage = true;
      onStoreChange();
    }
  };
  const handleLocalChange = () => {
    hasHydratedClientStorage = true;
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CITY_CHANGE_EVENT, handleLocalChange);
  return () => {
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId);
    }
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CITY_CHANGE_EVENT, handleLocalChange);
  };
}

function getClientCitySnapshot(): string {
  if (!hasHydratedClientStorage) {
    return DEFAULT_CITY_SLUG;
  }
  try {
    return parseStoredCitySlug(window.localStorage.getItem(CITY_STORAGE_KEY));
  } catch {
    return DEFAULT_CITY_SLUG;
  }
}

function getServerCitySnapshot(): string {
  return DEFAULT_CITY_SLUG;
}

const CityContext = createContext<CityContextValue | null>(null);

export function CityProvider({ children }: { children: ReactNode }) {
  const citySlug = useSyncExternalStore(
    subscribeCityStore,
    getClientCitySnapshot,
    getServerCitySnapshot
  );

  const setCitySlug = useCallback((nextSlug: string) => {
    const safeSlug = parseStoredCitySlug(nextSlug);
    hasHydratedClientStorage = true;
    try {
      window.localStorage.setItem(CITY_STORAGE_KEY, safeSlug);
    } catch {
      // Storage access may be restricted in private browsing.
    }
    window.dispatchEvent(new Event(CITY_CHANGE_EVENT));
  }, []);

  const value = useMemo<CityContextValue>(
    () => ({
      citySlug,
      activeCity: getCityBySlug(citySlug),
      cities: SAMPLE_CITIES,
      setCitySlug,
    }),
    [citySlug, setCitySlug]
  );

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}

export function useCityPreference(): CityContextValue {
  const ctx = useContext(CityContext);
  if (!ctx) {
    throw new Error("useCityPreference must be used within a CityProvider");
  }
  return ctx;
}
