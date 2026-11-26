# KIKI // AFTER HOURS 2026 — Technical Specification

## 1. Overview & Visual Direction
- **2026 Theme**: Editorial Print / Underground Club Poster aesthetic — warm ink-black `#0E0E0D` ground, elevated `#151513` & `#1C1C19` surfaces, paper bone `#ECE9E1` ink, muted ink `#9A968C`, single matte poster vermilion accent `#E52E2D`, subtle 35mm film grain overlay, tactile thermal `.paper-receipt` surfaces, and `Instrument Serif` + `Bricolage Grotesque` + `IBM Plex Mono` typography.
- **2025 Archive**: Isolated under `/2025` with a scoped `.theme-2025` pine-green/red/gold styling reading untouched 2025 collections.
- **Languages**: Bilingual `TR` / `EN` with natural human copywriting via `src/components/LanguageProvider.tsx`, `src/lib/translations.ts`, and `src/lib/translations2026.ts`.

## 2. Authentication & 2025 Account Continuity
- **Providers (`src/lib/auth.ts`)**:
  - `CredentialsProvider`: Accepts email OR phone (`identifier`) + password.
  - Conditional OAuth: `Google`, `Discord`, `GitHub` (activated automatically when env credentials exist; `/api/auth/providers-status` exposes availability).
  - **2025 Account Archival & Fresh 2027 Sign-Ups (`src/lib/activeUsers2026.ts`, `prisma/archive-2025-users.ts`)**:
    - Non-admin 2025 accounts (`17` guests) are non-destructively archived (`archived2025 = true`, `legacy2025Email` preserving the original address, unique `email` moved to `archive2025+<id>@legacy.kiki.local`, `lastLogin2026At = null`) so `/2025` remains 100% intact while their real email & phone numbers are freed for brand-new KIKI '27 accounts via `/register` or OAuth.
    - Active Admin accounts keep `archived2025 = false` and retain direct login + 2027 access.
    - Logging in with an archived 2025 email or phone returns `ARCHIVED_2025_ACCOUNT`, guiding the guest to create a fresh 2027 account; `NOT_ARCHIVED_2025_WHERE` + `ACTIVE_2026_USER_WHERE` exclude archived/dormant 2025 users from all 2027 guest lists, leaderboards, `@mentions`, mission targets, awards, and notifications.
- **MongoDB Legacy Index Guard & Safe Lookup**: `User.phone` is optional (`String?`) without `@unique`; OAuth users without phones receive `oauth:<uuid>` placeholders, filtered by `src/lib/phone.ts`. User lookups use `src/lib/userLookup.ts` (`findUserByEmailSafe`, `findUserByIdentifierSafe`) instead of Prisma `mode: "insensitive"` so phone numbers starting with `+` never trigger MongoDB Error 51111 (`$regexMatch` crash).
- **Loading & Dev UX**: `next.config.ts` sets `devIndicators: false` to hide dev compile indicators, `src/app/loading.tsx` provides route loading UI, and `src/components/NavigationProgress.tsx` renders an immediate top progress bar during navigation.

## 3. Public Display Count vs. Real Counts
- `src/lib/guestCount.ts` (`getDisplayEnrolledCount`):
  - `realCount >= 15` → exact `realCount`.
  - `0 <= realCount < 15` → `6 + Math.floor((realCount * 9) / 15)` (`0→6`, `3→7`, ..., `14→14`, `15→15`).
  - Used **only** for public landing counts (`/api/2026/overview`). Never used for split pricing or admin totals.

## 4. Enrollment & Pricing Engine (`src/lib/pricing2026.ts`, `src/lib/edition2026.ts`)
- **Base Expenses**: Mandatory for all guests (`FIXED` per person or `SPLIT` total pool divided by real enrolled count).
- **House Pricing**: Configurable by admin as `TIERED` (e.g., *Overnight VIP Stay* vs. *Party-Only Entry*, each `FIXED` or `SPLIT`), `FIXED`, or `SPLIT`.
- **Events (`Event2026`)**: Admin-created (`DJ`, `RAP`, `DINNER`, `DRINKS`, `PERFORMANCE`, `GAME`, `AFTERPARTY`, `OTHER`) with `FIXED | SPLIT | FREE | TBA` pricing, optional capacity limits, and `isMandatory` flag.
- **4-Step Wizard (`/enroll`)**: Profile & 2025 Link → Base & House → Event Picker → Itemized Receipt & VIP Pass minting (`Enrollment2026`).

## 5. Social, Interactive & Admin Modules
- **Party Wall (`/social`)**: Posts, client-compressed photo uploads (`src/lib/imageUpload.ts`), Polaroid frames (`neon-crimson`, `chrome-classic`, `midnight-film`, `holo-2026`), `@mentions` with notifications, emoji reactions, nested replies, and Guest Profile modals.
- **Lineup & DJ Queue (`/lineup`)**: Night timeline with join/leave toggles + upvotable DJ track queue with `NOW PLAYING` deck.
- **Playground (`/playground`)**: Secret Santa (opt-in, wishlists, derangement draw, unwrap card), Live Polls & Party Awards, Carpool Rides & Contributions board.
- **VIP Pass & Door Verification (`/ticket`, `/verify/[ticketId]`)**: 3D-tilt holographic pass, fullscreen QR, IBAN copy, and Bodyguard/Admin scanner (records `checkedInAt` for 2026; flags legacy 2025 QRs).
- **Messages & Alerts (`/messages`)**: Polled 1:1 DMs and unread notification inbox.
- **Admin Control Room (`/admin`)**: Financials, Event Builder, Pricing & House Tiers, Guests & Ticket Activation / Bodyguard roles, Secret Santa Draw / Polls / Awards, Games & Prize Manager (`AdminGamesManager.tsx`: prize config, missions live toggle, mission & market creation/resolution), and Live Party Controls (`PartyLiveOverlay.tsx`: Party-Night Mode, Live Announcements, Midnight Fireworks).
- **Pre-Party Games Hub (`/games`)**:
  - **House Missions (Gizli Görevler)**: Pre-party warmup & party-night secret missions (`MissionTemplate`, `MissionAssignment`) with random target guests, skip limit (2), bust/callout mechanic (+150 KP / -100 KP, -30 KP false alarm), and guest mission suggestions (+50 KP creator royalty).
  - **KIKI Prediction Bourse (İddia Borsası)**: Pari-mutuel prediction markets (`PredictionMarket`, `PredictionBet`, `PredictionComment`) using `User.kikiPoints` (default `1000 KP`), live multipliers, kulis comments, and admin settlement/refunds.
  - **Leaderboard & Grand Prize**: Real-time `kikiPoints` ranking tied to admin-configured `gamesPrizeTitle` and `gamesPrizeDescription` on `Edition2026Settings`.
- **Interactive Bulletin Board (`BulletinBoard.tsx`)**: Pre-party draggable corkboard/poster wall on `/` (`BoardNote`: `GET`/`POST`/`PATCH` drag coordinates/`DELETE`, +30 KP bonus for a user's first pinned note).
- **Party-Day Live Screen (`/live-screen`)**: Dedicated TV/projector dashboard (`/api/2026/live-screen`) displaying countdown, check-in tally, event timetable, DJ booth queue, rotating Party Wall photos, live prediction odds, KP leaderboard, and bulletin notes with auto-refresh and `Navbar` hidden.
- **Tactile Feedback, Dynamic Stamps & Smart Guide**:
  - Receipt tear + rubber stamp slam animations (`globals.css`) and synthesized Web Audio sound FX (`src/lib/soundFx.ts` with mute toggle in `Navbar`).
  - Dynamic guestlist stamps (`PassStamps.tsx`) generated from the guest's actual joined `Event2026` items, stay tier, 2025 legacy badge, Secret Santa, and KP/missions.
  - **Festive Designer QR Pass (`FestiveQRCode.tsx`)**: `@zxing/library` ECC-`H` SVG matrix renderer on `/ticket` featuring an Art Deco champagne/crimson New Year filigree frame outside the 4-module quiet zone, ornate finder eyes, `’27` center medallion, and one-tap classic high-contrast toggle.
  - **12-Theme Full-Site Atmosphere Engine (`themes2026.ts`, `ThemeProvider.tsx`, `ClubAtmosphere.tsx`, `ThemeSwitcher.tsx`, `ThemeTransitionOverlay.tsx`, `public/themes/*.png`, `layout.tsx`)**: Full-site visual overhaul across 12 themes (`KIKI Noir`, `Avengers: Doomsday`, `Dune: Arrakis`, `Lord of the Rings`, `80s Arcade`, `8-Bit Pixel`, `The Matrix`, `Night City 2077`, `Gotham Noir`, `Upside Down`, `Alpine Midnight`, `Tokyo After-Hours`) transforming widescreen generated artwork, Turkish-ready Google Fonts (`Cinzel`, `Oxanium`, `Audiowide`, `Press Start 2P`, `Pixelify Sans`, `Chakra Petch`, `Lora`), structural card geometry, and UI accents — paired with a ~720ms choreographed transition overlay (`portal` / `pixel` / `curtain` + synthesized `playThemeShift` Web Audio cue), toggled via a React Portal studio in `Navbar` (`localStorage` persisted, `/2025` untouched).
  - **Free-Tier AI + Zero-Cost Fallback Site Concierge (`POST /api/chat`, `chatRateLimit.ts`, `kikiConcierge.ts`, `KikiConcierge.tsx`) & Smart Guide (`SmartGuideNudge.tsx`)**: Connects `gemini-3.5-flash-lite` (`GEMINI_API_KEY`) behind strict free-tier rate limits (`5 req/min & 20 req/day` per user/IP, `10 req/min & 200 req/day` global) with live enrollment/pricing/events context and whitelisted JSON theme/navigation actions; automatically falls back to browser-safe local `askKikiConcierge` when unconfigured, throttled, or offline.
  - **Mobile-First PWA & Live-Backend Native Wrapper (`manifest.ts`, `public/sw.js`, `MobileBottomNav.tsx`, `InstallAppBanner.tsx`, `capacitor.config.ts`, `MOBILE_APP.md`)**: Native-style iOS/Android standalone Web App manifest with custom icons (`public/icons/*.png`), non-API-caching network-first service worker, thumb-ergonomic bottom navigation bar (`MobileBottomNav`), iOS-zoom-safe form sizing, WhatsApp-style responsive DM layout (`/messages`), install prompt banner/guide (`InstallAppBanner`), and live-backend `capacitor.config.ts` ready for optional `.apk` builds.
- **Legacy Redirects**: `/performances` → `/2025`, `/events` → `/lineup`, `/tasks` → `/playground?tab=logistics`.
