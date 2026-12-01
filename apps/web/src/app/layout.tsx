import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CityProvider } from "@/hooks/use-city-preference";
import "./globals.css";

export const metadata: Metadata = {
  title: "VISTACINÉ — Cinemas & Entertainment",
  description:
    "Luxury cinema discovery, flagship auditoriums, and thoughtfully engineered theatrical experiences.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth antialiased">
      <body className="min-h-full flex flex-col bg-[var(--vc-bg)] text-[var(--vc-text-primary)]">
        <CityProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[var(--vc-champagne)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--vc-obsidian)]"
          >
            Skip to content
          </a>
          <SiteHeader />
          <div id="main-content" className="flex flex-1 flex-col">
            {children}
          </div>
          <SiteFooter />
        </CityProvider>
      </body>
    </html>
  );
}
