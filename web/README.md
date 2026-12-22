# VEYRA V11 — Catalogue

- Home rows, See all pages, title pages (?title=movie-ID), inline trailers.
- Playback: licensed services for Egypt (TMDB/JustWatch). The unofficial embed players were removed.
- Deploy to Cloudflare Pages with the TMDB_API_KEY secret.

# VEYRA V10.5 — Cinematic featured carousel

- Crossfading, slow-zoom backdrops; staggered text and buttons.
- 6s auto-rotation with progress bars, previous/next, pause, swipe and arrow keys.
- Pauses on hover, keyboard focus, open dialogs, hidden tab and other screens. No autoplay with reduced motion.
- Home is now a navigation item and the default screen.

# VYRA V10 — Services + simplified redesign

Built from the supplied VYRA V9 project while retaining its existing player integrations and playback flow.

## V10 updates
- Added a streaming-service browser for Netflix, Shahid, Apple TV+, and Disney+.
- Resolves service provider IDs from TMDB's provider directory instead of assuming fixed IDs.
- Filters discover results to subscription streaming (`flatrate`) in Egypt (`watch_region=EG`).
- Added movie / series and popularity / rating / newest controls.
- Extended the Cloudflare Worker allowlist and query forwarding for TMDB watch-provider discovery.
- Simplified the visual hierarchy, reduced oversized hero treatment, standardized poster cards, and added clearer service tabs and controls.
- Preserved the existing eight player integrations, source picker, title details, search, genres, watchlist, and playback progress behavior.

## Deployment
Deploy the ZIP contents to the existing Cloudflare Pages project using the same deployment mode as the current version. Keep the existing `TMDB_API_KEY` secret configured in the Production environment.

The Worker continues to proxy TMDB requests; the API key is not exposed to the browser.

## Provider availability
Provider categories use TMDB / JustWatch availability data for Egypt. Listings can vary by date and territory, and a title only appears when TMDB reports it as included with that subscription service. This is separate from the embedded playback-source selector.

## Playback
The app does not host or proxy video files. Existing embed integrations are retained; playback availability and distribution permissions remain with the selected provider.


## V10.1 visual refinement
- Reworked spacing, typography, navigation, hero hierarchy, poster cards, streaming service panel, controls, dialogs, and mobile navigation styling.
- CSS-only presentation update; existing app logic, playback integrations, provider lookup, and API behavior remain unchanged.


# V12 Appearance
Open the four-square feature menu and choose Appearance settings. Liquid Glass, blur, five backgrounds, accent colours and motion preferences are saved locally on the device. Existing TMDB deployment and secret requirements remain unchanged.

## V12.1 — Navigation settings shortcut
- Added a dedicated gear-shaped Appearance Settings button immediately beside Search in the top navigation, matching the supplied reference.
- The shortcut opens the existing Appearance dialog; the Appearance settings entry remains available in the four-square feature menu as well.
- No catalogue, playback, or personalization preference logic was changed.

## V12.5 — Dedicated streaming-service hubs

- The Streaming Services area now opens a full-page catalogue hub for each provider returned by TMDB's Egypt provider directory.
- Each service page has its own cinematic backdrop, service identity, Movies / TV Shows switch, and separate Popular, Top Rated, and Recently Added catalogue rows.
- Service catalogues are loaded from TMDB Discover using the selected provider ID and Egypt region. Services are not hard-coded to a short four-item list.
- The eight external iframe player sources and the player routing/progress logic are unchanged. These provider catalogue pages are for discovery; title playback still uses the existing player source selector.

## V12.9 Christmas logo visibility fix
The supplied Christmas wordmark is embedded directly in index.html, with explicit top-left positioning and a separate mobile navigation row. The green V favicon remains separate.

## Live TV (offside.st)
Live TV opens a sports schedule with sport/status filters, official embeds and source switching. No API key required. The Pages worker caches responses for 30 seconds, revalidates using ETag, and backs off on errors. Cloudflare Cache API is per data center, not globally coordinated; for high traffic use a shared Durable Object or equivalent single upstream cache. Concurrent cold requests may still reach the provider. Deploy the whole ZIP to Cloudflare Pages with the existing worker; keep TMDB_API_KEY configured. Live playback and provider availability have not been tested.
