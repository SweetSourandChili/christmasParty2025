# KIKI // AFTER HOURS 2026 — TODO & Improvement Backlog

## Pending Credentials & Launch Setup (User Action)
- [ ] **`kikichristmas.club` Domain, GoDaddy, Vercel & Resend Kurulumu**:
  - [ ] **GoDaddy Otomatik Yenilemeyi Kapat (27 Kasım 2027'de yenilenmesin)**: GoDaddy Alan Adı Portföyü (`https://dcc.godaddy.com/manage/kikichristmas.club/settings`) → **Yenileme (Renew)** → **Otomatik Yenileme (Auto-Renew)** seçeneğini **Kapalı (Off)** yap (*NOT: Abonelikler sayfasındaki "alan adını iptal et" linkine tıklama!*). Ardından istersen **Ödeme Yöntemleri** bölümünden kayıtlı kartı sil (auto-renew kapanınca kart kilidi kalkar).
  - [ ] **Vercel Özel Domain Bağlantısı**: Vercel → **Settings → Domains** üzerinden `kikichristmas.club` (ve `www.kikichristmas.club`) ekle; Vercel'in verdiği `A` (`@`) ve `CNAME` (`www`) kayıtlarını **GoDaddy → `kikichristmas.club` → DNS** sekmesine girip SSL'in yeşil (`Valid Configuration`) olmasını doğrula.
  - [ ] **Vercel Ortam Değişkenleri & Redeploy**: Vercel → **Settings → Environment Variables** içinde `NEXTAUTH_URL=https://kikichristmas.club`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite` (ve Resend doğrulamasından sonra `EMAIL_FROM="KIKI '27 <noreply@kikichristmas.club>"`) değerlerini kaydedip **Redeploy** tetikle.
  - [ ] **Resend Domain Doğrulama (`noreply@kikichristmas.club`)**: Resend (`resend.com/domains`, Region: `eu-west-1`) üzerinden `kikichristmas.club` ekle; verilen DKIM/SPF (`TXT` & `MX`) kayıtlarını GoDaddy DNS'e girip **Verify** et.
  - [ ] **Gerçek Mail Doğrulama & Şifremi Unuttum Akışı (Resend hazır olunca)**: `/api/auth/send-code` içindeki geçici `520260` kodunu `src/lib/email.ts` → `sendVerificationEmail()` ile değiştir, `/forgot-password` 6 haneli kodla şifre sıfırlama akışını ve `/admin` tek tık geçici şifre sıfırlama butonunu ekle.
- [ ] **Enable Google OAuth Login**: Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env` (and hosting env vars), and register callback URL `<NEXTAUTH_URL>/api/auth/callback/google` in Google Cloud Console.
- [ ] **Optional Extra OAuth Providers**: Add `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` and/or `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` if desired.
- [ ] **Admin Pre-Launch Configuration (`/admin` → Pricing & House)**:
  - Set final `baseExpensePrice`, `housePricingMode` & Stay Tier prices, `paymentIban`, `paymentRecipient`, `paymentNote`, and secret `venueAddress`.
  - Customize the 2026 `Event2026` lineup (DJ sets, Rap showcase, Dinner, Drinks, etc.) and real `eventDate`.

## Recently Completed
- [x] Full 2026 Neon After-Hours Club rebuild (`/` landing, `/enroll`, `/dashboard`, `/social`, `/lineup`, `/playground`, `/ticket`, `/messages`, `/profile`, `/admin`, `/verify/[ticketId]`).
- [x] Non-destructive `/2025` Time Capsule archive preserving all 2025 data & Illusion Mode replay.
- [x] OAuth (Google/Discord/GitHub) + 2025 legacy account auto-match & manual merge (`/api/auth/link-legacy`, `/api/auth/link-intent`).
- [x] Smart public guest counter (`src/lib/guestCount.ts`: `0→6`, scales smoothly up to `15+` exact).
- [x] Root Antigravity rules (`AGENTS.md`) + `SPEC.md`, `TODO.md`, `CHANGELOG.md`.
- [x] Editorial Print / Underground Club Poster redesign & natural human Turkish/English copywriting across all 2026 pages (eliminating generic AI gradients/glows and template phrasing).
- [x] Pre-party hype & multiplayer games upgrade: House Missions & KIKI Prediction Bourse (`/games`) with shared Grand Prize, interactive drag-and-drop Bulletin Board (`/`), Party-Day Live TV Screen (`/live-screen`), receipt-tear + stamp-slam sound/animations, dynamic event stamps on `/ticket`, non-intrusive `SmartGuideNudge`, and witty insider tone.
- [x] Zero-API-cost local concierge chatbot (`KikiConcierge`), New-Year Art Deco QR pass (`FestiveQRCode`) with Classic fallback, and toggleable 12-theme cinema/retro/holiday backdrop studio (`ThemeSwitcher`, `ClubAtmosphere`).
- [x] Full-site multi-theme overhaul (custom fonts, generated `public/themes/*.png` widescreen artwork, portal-fixed Chrome Theme Studio), smarter stop-word/memory NLU for `KikiConcierge`, and `kiki ’27` / `2027` branding refresh.
- [x] Full-site thematic font cascade (`Silkscreen` + `Press Start 2P` pixel mode everywhere, `Chakra Petch` sci-fi/arcade, `Lora` epic/noir) and ~720ms `ThemeTransitionOverlay` + `playThemeShift` theme-switching animations.
- [x] Navbar wide-font overflow fix, uniform full-Turkish `Pixelify Sans` typography, Turkish dotted-`İ` elimination on English labels, and free-tier rate-limited `/api/chat` Gemini concierge with automatic zero-cost fallback.
- [x] Mobile-first ergonomics, installable PWA (`src/app/manifest.ts`, `public/sw.js`, `public/icons/*.png`, `MobileBottomNav`, `InstallAppBanner`), and live-backend Capacitor config (`capacitor.config.ts`, `MOBILE_APP.md`) for Android `.apk` & iPhone PWA distribution.
- [x] **Real-Time Verification & Live Launch Docs Updated**: Added `kikichristmas.club` GoDaddy/Vercel/Resend launch checklist and archived 17 non-admin 2025 user accounts (`prisma/archive-2025-users.ts`) while keeping `Admin User` active so all guests register fresh `kiki ’27` accounts.
- [x] Fixed mobile "Katıl" tab login loop (`router.replace`, `/register?next=/enroll`, kept bottom bar visible on `/login` & `/register`) and added non-destructive `lastLogin2026At` filtering so dormant 2025 accounts stay preserved in DB/archive until their first sign-in this year.
- [x] Wired live `GEMINI_API_KEY` in `.env` and updated `/api/chat` to verified `gemini-3.5-flash-lite` (HTTP 200 JSON mode).

## Pending Admin Launch Tuning (Optional)
- [ ] **Set Real Grand Prize (`/admin` → Interactive & Games)**: Customize `gamesPrizeTitle` and `gamesPrizeDescription` for the KP leaderboard winner, and toggle `Missions Live Mode` to `PARTY` on December 31.

## Recommended Improvement Points (Next Iterations)
- [ ] **Real-Time Socket / SSE Updates**: Replace 8s–25s polling in `PartyLiveOverlay`, `/messages`, and `/social` with Server-Sent Events or Pusher/Ably for instant chat & midnight fireworks sync.
- [ ] **Cloud Object Storage for Photos**: Move base64 compressed images in `SocialPost.imageUrl` and `User.avatarUrl` to Cloudinary / UploadThing / Vercel Blob if guest photo volume grows large (avoids MongoDB 16MB document/payload bloat and speeds up feed queries).
- [ ] **Payment Proof Upload / Receipt Note**: Allow guests on `/ticket` or `/enroll` Step 4 to click *"I've Sent Payment"* with an optional receipt screenshot or transfer note, notifying admins immediately.
- [ ] **Automated Dynamic Pricing Recalculation Alerts**: When a `SPLIT` pool's guest count changes and lowers per-person cost, highlight the savings badge on `/ticket` and `/enroll`.
- [ ] **PWA & Push Notifications**: Add a Web App Manifest + Service Worker so guests can install `KIKI // 26` to their phone home screen and receive push notifications for live announcements and DMs.
- [ ] **Camera QR Scanner for Bodyguards**: Embed an in-app QR camera scanner page for Bodyguards (reusing `@zxing/browser` already in `package.json`) so they don't need to switch to the OS camera app.
- [ ] **Pre-Party Photo Gallery / Yearbook Export**: Add a one-click grid/collage view of all 2026 Polaroid photos after Jan 1, 2027.
