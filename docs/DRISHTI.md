# DRISHTI — Product Vision & Design Direction

**Document:** `docs/DRISHTI.md`  
**Blueprint Ref:** `VST-ARCH-001` Sections 1 & 6  

## 1. Product Vision

VISTACINÉ (**CINEMAS & ENTERTAINMENT**) connects movie audiences with cinema venues, screenings, seat selection, food & beverages, and verifiable digital ticketing through two complementary experiences:

1. **Conventional Booking Interface:** A fast, keyboard-accessible, low-friction discovery and 2D booking experience.
2. **Spatial & 3D Auditorium Experience:** Optional interactive 3D exploration (and Phase 1 panorama experiment) that enhances spatial clarity without obstructing discovery or checkout.

## 2. Core Objectives

- Present currently showing and upcoming cinema programming with clear metadata hierarchy.
- Support intuitive search and filtering across titles, languages, genres, and development fixture cities.
- Showcase participating venues, auditorium formats, and accessibility details.
- Maintain luxury international multiplex character with subtle Indian-global sensibility.

## 3. Target Users

- **Moviegoers & General Customers:** Seeking effortless film discovery, clear showtimes, and reliable seat selection.
- **Cinema-Chain Patrons:** Exploring premium formats, recliners, and signature venues.
- **Theatre Operators & Administrators (Phase 7):** Managing venues, screens, schedules, and seat inventory.
- **Platform Operations & Support (Phase 7):** Assisting bookings, refunds, and ticket validation.

## 4. Product Boundaries (Phase 0 & Phase 1)

- Phase 1 establishes the brand system, responsive navigation, editorial homepage, fixture-backed movie/venue discovery, search, city selector, and an isolated optional panorama experiment.
- Live TMDB integration (Phase 2), live theatre schedules (Phase 3), full Three.js auditoriums (Phase 4), transactional seat holds (Phase 5), and Razorpay payments/QR tickets (Phase 6) are explicitly deferred and never simulated as live production behavior.

## 5. Design System Direction

- **Palette (`@vistacine/design-tokens`):** Obsidian `#101010`, Charcoal `#1A1A1A`, Champagne `#C9A96E`, Ivory `#F4F0E8`, Bronze `#78634A`, Burgundy `#431F2A`.
- **Typography:** Display serif for editorial headlines, crisp geometric sans-serif for navigation/body, and `tabular-nums` monospace for runtimes, showtimes, and pricing.
- **Guardrails:** Respect `prefers-reduced-motion`, avoid excessive glassmorphism/neon, avoid scroll-jacking, and keep 2D usability paramount.
