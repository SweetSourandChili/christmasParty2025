# KIKI // AFTER HOURS 2026 — Changelog

All notable updates to this repository are recorded here chronologically.

---

## [2026-12-06] Canlı Ekran Dikey Fotoğraf Düzeltmesi, Çoklu Fotoğraf Vitrini, Canlı Duvar Mesajları/Uyarılar & Admin Duvar Temizliği
- **Dikey Fotoğraf Kesilme Düzeltmesi + En Yeni Önde & Kademeli Yığın (`src/app/live-screen/page.tsx`)**: `/live-screen` fotoğraf alanı `object-cover` yerine ortam bulanıklaştırmalı (`blur-2xl` arka plan + `object-contain` ön plan) kesintisiz kadrajlamaya geçirildi; dikey (9:16 / 3:4) fotoğrafların alt ve üst kısımları artık kesilmez. Varsayılan olarak **En Yeni Önde (`latest`)** modunda en taze kare büyük vitrinde sabit durur, önceki 4 kare sağda kademeli/tıklanabilir Polaroid yığını olarak gösterilir; yeni fotoğraf geldiğinde vitrin otomatik en yeni kareye (`YENİ KARE` rozetiyle) döner ve tek tıkla **OTO DÖNGÜ** moduna geçirilebilir.
- **Canlı Duvar Mesajları & Anlık Uyarı Akışı (`src/lib/liveScreenFeed.ts`, `src/app/api/2026/live-screen/route.ts`, `src/app/live-screen/page.tsx`, `src/app/social/page.tsx`, `tests/liveScreenFeed.test.ts`)**: `GET /api/2026/live-screen` artık `BoardNote` notlarına ek olarak `/social` (`SocialPost`) duvar yazılarını (`wallMessages`) da canlı çeker. `mergeLiveMessages` ve `isUrgentWallMessage` yardımcıları duyuruları ve pratik uyarı/çağrı mesajlarını (*“bardak kırıldı”, “peçete”, “acil”, “gel” vb.*) yakalayıp merkez panelin en üstünde yüksek kontrastlı **`CANLI UYARI`** bandıyla öne çıkarır.
- **Admin Test Duvar Paylaşımı Temizlendi**: `Admin User` hesabına ait test `SocialPost` gönderisi (`"Yılbaşı lets goooo"`) canlı veritabanından silindi (`Remaining: 0`); 2025 arşivi ve diğer kullanıcı paylaşımları korundu.

---

## [2026-12-05] Ev & Ortak Masraf Yazıları Kaldırıldı, Moduna Göre Tasarım Bildirimi, 5 Adımlı Gece Rehberi, UI Denetimi & Zengin Easter Egg Koleksiyonu
- **Ev & Ortak Masraflar Tamamen Kaldırıldı — Sadece İsteğe Bağlı Hediye & Ödül Havuzu (`prisma/schema.prisma`, `src/lib/pricing2026.ts`, `src/lib/edition2026.ts`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`, `src/app/page.tsx`, `src/app/enroll/page.tsx`, `src/app/ticket/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/admin/page.tsx`, `src/lib/translations2026.ts`, `src/lib/kikiConcierge.ts`, `src/app/api/chat/route.ts`, `tests/pricing2026.test.ts`)**: `baseExpensePrice: 0` ve `housePricingMode: "FREE"` kod ve canlı veritabanına işlendi; `/`, `/enroll`, `/ticket`, `/dashboard` ve asistan metinlerindeki tüm *"300 ₺ ortak masraf"*, *"+ ev payı"*, *"kişi sayısına göre bölünecek"*, *"PAY DÖKÜMÜN"* ifadeleri kaldırıldı. Sadece isteğe bağlı **Yılbaşı Hediye Çekilişi (`500 ₺`)** ve **KP Büyük Ödül Havuzu (`200 ₺`)** seçildiğinde gösterilir; hiçbir havuz seçmeyenlerin ekranında ve katılım kartında para/IBAN yazmaz.
- **Yeni Hesap Açanlara “Şu Anda Nasıl Hissediyorsun?” Mod → Tasarım Kişiselleştirici (`src/components/MoodThemePrompt.tsx`, `src/app/register/page.tsx`, `src/app/layout.tsx`, `src/app/profile/page.tsx`)**: İlk kez hesap açan / giriş yapan kullanıcılara 6 farklı ruh haline göre (Enerjik/GTA VI, Kış/Alpine, Aydınlık/Gündüz, Retro/Arcade, Sinematik/Dune, Gece Kulübü/Noir) tek tıkla siteyi dönüştüren bildirim penceresi ve `/profile` tekrar açma tuşu eklendi.
- **Kullanıcı Gözünden Anlaşılırlık, Sosyal Kanıt & Cep Hızlı Erişim (`src/app/dashboard/page.tsx`, `src/app/page.tsx`, `src/app/ticket/page.tsx`, `src/app/api/2026/overview/route.ts`, `src/app/api/2026/enrollment/route.ts`, `src/app/profile/page.tsx`)**: `/dashboard` ekranına canlı tiklenen **5 Adımlı Yılbaşı Hazırlık Rehberi** (Katılım, 2027 Zarfı `/fortune`, DJ İstek, Oyunlar, Duvar), `/` ve `/dashboard` üzerine **Şimdiden Listede Olanlar Avatar Şeridi** (`/social?tab=guests` bağlantılı), `/ticket` üzerine **1-Tık Kapı QR / Yol Tarifi / Adres Kopyala** şeridi ve `/profile` içine net **Google Hesabımı Bağla** açıklaması eklendi.
- **UI Çakışma & Pil Düzeltmeleri (`src/components/FirstVisitWelcomeModal.tsx`, `src/components/SmartGuideNudge.tsx`, `src/components/Navbar.tsx`)**: `/login` ve `/register` formlarında karşılama modalı çakışması önlendi; `/enroll` mobil sabit barı üzerinde yüzen kartların `bottom` mesafeleri düzeltildi; `Navbar` bildirim penceresine dışarı tıklama & `Escape` ile kapanma ve arka plan sekmelerde pil koruyucu `visibilitychange` yoklama duraklatması eklendi.
- **Çok Katmanlı 14 Tema Easter Egg Koleksiyonu (`src/components/ThemeEasterEgg.tsx`, `src/components/Navbar.tsx`)**: 8 farklı tema görsel efekti (`ring`, `bat`, `matrix`, `glitch`, `coin`, `snow`, `vice`, `burst`), 14 yuvalı tıklanabilir **Gizli İz Koleksiyon Damga Tablosu**, üstteki `kiki ’27` logosuna **3 kez tıklama gizli ev kuralı** ve masaüstü **Konami Kodu (`↑↑↓↓←→←→BA`)** eklendi.

---

## [2026-11-30] GTA VI · Vice City (`gta6`) Amiral Gemisi Tema Deneyimi (3 Sahne, Vice HUD, Radyo, Aranma Yıldızları & Hileler)
- **3 Özel 16:9 Key-Art Sahne (`public/themes/gta6.png`, `public/themes/gta6-ocean.png`, `public/themes/gta6-night.png`, `src/lib/themes2026.ts`)**: *Vice Sunset Blvd*, *Leonida Keys Causeway* ve *Ocean Beach Neon Midnight* için sıfırdan yüksek çözünürlüklü 3 özel sahne oluşturuldu; `gta6` (`VICE ’26`, `featured: true`) 14. tema olarak eklendi ve `src/lib/email.ts` tema sayısı `14` olarak güncellendi.
- **Vice City Tipografi, Gün Batımı Paleti & Özel Nişangah İmleci (`src/app/layout.tsx`, `src/app/globals.css`)**: Google Fonts’a `Barlow Condensed` & `Outfit` eklendi; neon pembe (`#FF4DA6`) → şeftali (`#FF8A4C`) gradyan butonlar, turkuaz (`#2EE6D6`) kenarlıklar, ince neon başlık gölgesi, özel SVG hedef nişangahı (`pointer: fine`) ve 24sn Ken Burns / palmiye sallanma / polis ışığı animasyonları eklendi.
- **3 Sahneli Geçişli Arka Plan, Vice Synth Sesleri & "WELCOME TO VICE CITY" Geçişi (`src/components/ClubAtmosphere.tsx`, `src/components/ThemeProvider.tsx`, `src/components/ThemeTransitionOverlay.tsx`, `src/lib/soundFx.ts`)**: `ClubAtmosphere` 3 Vice City sahnesi arasında 24 saniyede bir (veya Radyo çubuğuyla anında) yumuşak geçiş yapar, kenarlara sallanan palmiye silüetleri ve gün batımı bokeh parçacıkları ekler; `mode: "vice"` tam ekran `VI` filigranlı Vice geçişi ve özel synthwave ses efektleri (`playGtaRadioClick`, `playGtaStarTick`, `playGtaMissionPassed`) eklendi.
- **Etkileşimli Vice HUD, Aranma Yıldızları, Radyo İstasyonları, "GÖREV TAMAMLANDI" & Hile Kodları (`src/components/Gta6Overlay.tsx`, `src/components/ThemeEasterEgg.tsx`, `src/components/ThemeSwitcher.tsx`)**: Masaüstünde küçültülebilir sağ üst Vice HUD (`1–5★` tıklanabilir Aranma Seviyesi, `FLASH FM 86 / LEONIDA KEYS / VICE NIGHTS` sahne değiştirici, Vice saati), mobilde diğer yüzen tuşlarla çakışmayan minik açılır `VI` çipi, gizli izde **"GÖREV TAMAMLANDI / SAYGI +"** afişi ve masaüstü klavye hileleri (`hesoyam`, `leavemealone`, `vice` / `leonida`) eklendi; Tema Stüdyosu'nda **`★ ÖZEL · 3 SAHNE`** vitrin kartı oluşturuldu.

---

## [2026-11-30] Anlık Onay ("Ödeme Bekleniyor" Kaldırıldı), Gerçek Resend OTP, Admin Hesap Deaktivasyonu, Gölbaşı Evi & PWA Bildirim Modalı
- **Anlık Katılım Onayı & Samimi Arkadaş Grubu Dili (`src/app/api/2026/enrollment/route.ts`, `src/lib/pricing2026.ts`, `src/app/api/2026/ticket/route.ts`, `src/app/ticket/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/enroll/page.tsx`, `src/app/games/page.tsx`, `prisma/update-2027-pricing.ts`)**: `PUT /api/2026/enrollment` artık katılım onaylandığında doğrudan `ticketStatus: "ACTIVATED"` (`ONAYLANDI ✓`) olarak kaydeder; mevcut 4 `PAYMENT_PENDING` kaydı da non-destructive olarak `ACTIVATED` durumuna geçirildi. Ev konumu onaylanan arkadaşlara anında açılır; ortak masraf/IBAN alanı baskısız biçimde *"kişi sayısı netleşince aramızda hesaplanıp sonradan IBAN ile paylaşılacak"* notuyla sunulur. `/games` görev önerisi bildirimi fikirlerin *"admin onayına gönderildiğini"* netleştirir.
- **Gerçek Resend E-posta Doğrulama Kodu (`src/app/api/auth/send-code/route.ts`, `src/app/register/page.tsx`, `src/components/Link2025Widget.tsx`, `src/lib/authErrors.ts`, `tests/authAndPhone.test.ts`)**: Geçici `520260` doğrulama kodu kaldırılarak `sendVerificationEmail()` (Resend `merhaba@kikichristmas.club`, 6 haneli 15 dk geçerli kod) devreye alındı; `/register` doğrulama adımına **“Kodu tekrar gönder”** butonu ve Spam/Gereksiz kontrol uyarısı eklendi.
- **Admin Hesap Deaktive Etme / Aktifleştirme (`prisma/schema.prisma`, `src/lib/activeUsers2026.ts`, `src/lib/edition2026.ts`, `src/lib/auth.ts`, `src/app/api/admin/2026/users/[userId]/route.ts`, `src/app/api/admin/2026/overview/route.ts`, `src/app/admin/page.tsx`)**: `User.isDeactivated` alanı eklendi (`NOT_DEACTIVATED_WHERE`, `ACTIVE_2026_USER_WHERE`); deaktive edilen hesaplar giriş yapamaz (`ACCOUNT_DEACTIVATED`) ve 2027 listelerinden, sıralamalardan ve kişi sayısından düşer (admin hesapları deaktive edilemez, 2025 arşivi korunur). `/admin → Guests & Passes` içinde **Deaktive Et** ve **Deaktive Edilmiş Hesaplar → Aktifleştir** kontrolleri eklendi.
- **Gölbaşı Ev Konumu (`prisma/update-2027-pricing.ts`, `src/lib/edition2026.ts`, `prisma/seed-2026.ts`)**: Mekan başlığı `Yılbaşı Evi · Gölbaşı, Ankara`, adres `Gölbaşı, Ankara — Eymir doğu girişine 1 km`, teaser metni ise *“Gölbaşı’nda, Eymir doğu girişine 1 km mesafede — hep birlikte kalacağımız ev...”* olarak güncellendi ve canlı veritabanına işlendi.
- **Ana Ekran (PWA) Kullanıcıları İçin Belirgin Bildirim İzni Modalı (`src/components/PushPermissionPrompt.tsx`)**: Uygulamayı ana ekranından (`isStandalone`) açan kullanıcılara ince üst şerit yerine belirgin bir **“Uygulama hazır — bildirimleri aç! / Bildirimlere İzin Ver 🔔”** penceresi (ve reddedilmişse Ayarlar yönlendirmesi) gösterilir hale getirildi.

---

## [2026-11-30] Arkadaş Planı Dili (Ev Fiyatı Kaldırıldı & Kokteyl İptal), Görev Havuzu Düzeltmesi, TV-First Canlı Ekran & Mobil Denetim
- **Ev Fiyatı Kaldırıldı, Kokteyl Kapatıldı & Arkadaş Planı Dili (`src/lib/pricing2026.ts`, `src/lib/edition2026.ts`, `prisma/schema.prisma`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`, `src/lib/translations2026.ts`, `src/app/page.tsx`, `src/app/enroll/page.tsx`, `src/app/ticket/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/lineup/page.tsx`, `src/components/MobileBottomNav.tsx`, `src/components/FirstVisitWelcomeModal.tsx`, `src/components/SmartGuideNudge.tsx`, `src/lib/kikiConcierge.ts`, `src/app/api/chat/route.ts`, `src/app/verify/[ticketId]/page.tsx`, `src/app/admin/page.tsx`, `src/app/api/admin/2026/enrollment/[userId]/route.ts`, `tests/pricing2026.test.ts`)**: `housePricingMode` yeni varsayılan **`TBA` (`Kişi sayısına göre`)** moduna alındı ve ev fiyatı (`25.000 ₺ / 14 kişi / 1.786 ₺`) ile `Group Bar & Craft Cocktails` etkinliği (`isActive: false`) kaldırıldı; "bilet/satış" çağrışımlı metinler arkadaşça **Katılımım / Katılım Kartım** diline geçirildi (`300 ₺` ortak ev masrafı + kişi sayısına göre paylaşılacak ev masrafı mesajı).
- **Görev Havuzu Tekrarsız Çekim, Öneri Limitleri & Admin Onay Kuyruğu (`src/app/api/games/missions/action/route.ts`, `src/app/api/games/missions/route.ts`, `src/app/api/admin/2026/missions/route.ts`, `src/components/AdminGamesManager.tsx`, `src/app/games/page.tsx`, `prisma/update-2027-pricing.ts`, `prisma/seed-2026.ts`)**: Tamamlanan görevlerin tekrar havuzdan gelmesi engellendi; `PREPARTY` havuzuna 5 yeni ısınma görevi eklendi; öneri karakter sınırı `220 → 600` karakter yapılıp `phase` & `needsTarget` seçimi açıldı; Emre’nin kesilen *"Kİ/Kİ Cocktail"* görevi tam metniyle onarılıp onaylandı; `/admin` içine **Onay Bekleyen Görev Önerileri** + satır içi düzenleme eklendi ve `/games` içine önerilen görevlerin durum listesi eklendi.
- **TV-First Canlı Ekran (`src/app/globals.css`, `src/app/live-screen/page.tsx`, `src/components/LiveCasinoStage.tsx`, `src/components/FlashMissionBanner.tsx`, `src/components/Countdown2026.tsx`, `src/components/SiteFooter.tsx`, `src/app/layout.tsx`)**: `/live-screen` Smart TV’lerde (960×540, 720p, 1080p, 4K) dar mobil/tek kolon görünümüne düşmeyecek şekilde 12 kolonlu **TV-First** CSS grid (`.tv-live-grid`, `.tv-casino-split`) ve sabit koyu yayın teması (`.tv-screen-shell`) ile yeniden düzenlendi; üst bara **TV Ölçek (`90% / 100% / 110%`)** düğmesi eklendi ve site alt bilgisi (`<SiteFooter />`) canlı ekrandan gizlendi.
- **Mobil-First Kapsamlı Denetim (`src/components/Navbar.tsx`, `src/components/KikiConcierge.tsx`, `src/components/ThemeEasterEgg.tsx`, `src/components/SmartGuideNudge.tsx`, `src/app/messages/page.tsx`, `src/app/playground/page.tsx`, `src/app/social/page.tsx`, `src/components/LiveCasinoPanel.tsx`, `src/app/profile/page.tsx`, `src/app/login/page.tsx`, `src/app/register/page.tsx`)**: iPhone safe-area alt yüzen buton hizaları, kaydırılabilir mobil menü (ses kontrolü dahil), `/messages` eşit sekme çubuğu, `/playground` Ankara araç formu & mobil tab etiketleri, `/social` taşmayan başlık/yorum düzeni, `/live-screen` dışı sayfaların mobil `.env bekleniyor` temizliği ve Blackjack mobil aksiyon butonları iyileştirildi.

---

## [2026-11-30] Admin "Oyunlar & KP" Sekmesi, 300 ₺ Temel Harcama & Sıralamada Kumar Net
- **Ayrı `/admin` Oyunlar & KP Sekmesi (`src/app/admin/page.tsx`)**: `<AdminGamesManager />` `Santa & Polls` sekmesinden çıkarılıp üst sekme çubuğuna **`Oyunlar & KP`** (`lg:grid-cols-7`) olarak taşındı; Flaş Görevler, Telefon Push, Casino Limitleri ve KP Denetimi artık tek tıkla görünür.
- **Temel Harcamalar 500 ₺ → 300 ₺ (`prisma/schema.prisma`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`, `src/lib/edition2026.ts`, `src/app/api/chat/route.ts`, `tests/pricing2026.test.ts`)**: Zorunlu temel ortak harcama (`baseExpensePrice`) kod, veritabanı (`Edition2026Settings`) ve testlerde **`300 ₺`** yapıldı (`Yılbaşı Hediye Çekilişi` bütçesi `500 ₺` olarak korundu).
- **Sıralamada Kumar Net Durumu (`src/app/api/games/missions/route.ts`, `src/app/games/page.tsx`)**: `/games` Leaderboard tablosuna her oyuncunun `CasinoEntry.netDelta` toplamını ve el sayısını gösteren **`Kumar Net`** sütunu (`+X KP` / `-X KP`, `(N el)`) eklendi.

---

## [2026-11-29] Kumar Bakiyesi Sıfırlama, H17 & Düşük Bahis Limiti, Admin KP Denetimi & Aydınlık Mod Kontrastı
- **Gerçek Casino Oranları & Oyun Başına Min/Max Bahis Limitleri (`prisma/schema.prisma`, `src/lib/casinoEngine.ts`, `src/lib/casinoServer.ts`, `src/app/api/games/casino/route.ts`, `src/app/api/games/casino/join/route.ts`, `src/app/api/admin/2026/settings/route.ts`, `src/components/LiveCasinoPanel.tsx`)**: Çarkıfelek `25x` ödemesi `25` çarpanına (%92.6 RTP), tüm oyunların varsayılan üst bahis limiti görevleri gölgelememesi için **`10–100 KP`** aralığına indirildi; Blackjack krupiyesi gerçek Vegas **H17** (soft 17’de çeker) kuralına geçirildi ve `/admin` üzerinden `ROULETTE`, `BLACKJACK`, `WHEEL` için ayrı Min/Max KP limiti belirlenebilir hale getirildi.
- **KP Denetimi, Ekonomi Geçmişi & Kumar Puanı Sıfırlama (`src/lib/pointsLedger.ts`, `src/app/api/admin/2026/points/route.ts`, `src/components/AdminGamesManager.tsx`, `prisma/reset-casino-points.ts`)**: Admin paneline herkesin parasının kaynağını (Başlangıç `1.000` + Görev + Flaş + İddia + Pano vs Kumar) gösteren denetim, el geçmişi, tekil KP düzenleme ve *“Kumar Paralarını Sıfırla (Görevler Kalsın)”* araçları eklendi; canlı hesapların kumar farkları sıfırlanıp görev puanları korundu.
- **Production DB Test Koruması (`tests/integration/casinoFlow.test.ts`, `AGENTS.md`)**: Entegrasyon testlerinin canlı production MongoDB üzerinde çalışıp oyuncuları bölmesi engellendi (`ALLOW_LOCAL_DB_TESTS=1` veya localhost DB gerekir).
- **Aydınlık Mod Kontrast Düzeltmesi (`src/app/globals.css`)**: `[data-theme="daylight"]` içinde beyaz/açık kalan tüm metinler, durum rozetleri (`emerald`/`amber`/hata renkleri), kart/input arka planları ve placeholder kontrastı temizlendi.

---

## [2026-11-29] Blackjack Kasa Sırası & Erken Açılma Yarış Koşulu Düzeltmesi
- **Erken Kasa Açılması & Null `handStatus` Düzeltmesi (`src/lib/casinoEngine.ts`, `src/lib/casinoServer.ts`, `src/app/api/games/casino/join/route.ts`, `src/app/api/games/casino/action/route.ts`, `tests/casinoEngine.test.ts`, `tests/integration/casinoFlow.test.ts`)**: `isBlackjackHandDone` (`STAND | BUST | BLACKJACK`) eklendi; yeni masaya otururken `handStatus: "ACTIVE"` başlatılarak lobi→oyun geçişindeki milisaniyelik `null` penceresinde kasanın oyuncudan önce açılması engellendi. Ayrıca tüm oyuncular `BUST` veya doğal `BLACKJACK` iken kasanın fazladan kart çekmemesi sağlandı.
- **Sıralı Kart Açılışı & Spoiler Kaldırma (`src/components/CasinoVisuals.tsx`, `src/components/LiveCasinoPanel.tsx`, `src/components/LiveCasinoStage.tsx`)**: Kasa kartları artık gerçekten en son, tek tek açılarak (`visibleDealerCount = 1 → 2 → 3...`) gösteriliyor ve toplam puan yalnızca açık kartlardan hesaplanıyor.

---

## [2026-11-28] Eşzamanlı Flaş Görevler ("Admin Çağrılı Mini Görevler") & Gerçek Web Push Bildirimleri
- **Eşzamanlı Flaş Görevler (`prisma/schema.prisma`, `src/lib/flashMission.ts`, `src/app/api/games/flash-mission/route.ts`, `src/components/FlashMissionBanner.tsx`, `src/components/AdminGamesManager.tsx`, `src/components/PartyLiveOverlay.tsx`, `src/app/games/page.tsx`, `src/app/live-screen/page.tsx`, `src/app/api/2026/live/route.ts`, `src/app/api/2026/live-screen/route.ts`, `tests/flashMission.test.ts`)**: Admin'in hazır şablonlarla veya özel içerikle tek tıkla başlattığı, herkese aynı anda düşen süreli ortak mini görevler (`FlashMission` & `FlashMissionClaim`) eklendi — üst bant, `/games` sekmesi ve `/live-screen` TV ekranında geri sayımla ve ilk X kazanan kontenjanıyla canlı akıyor.
- **Gerçek Web Push Bildirimleri & PWA İzin Aksiyonu (`public/sw.js`, `src/lib/webPush.ts`, `src/lib/notifications.ts`, `src/app/api/push/subscribe/route.ts`, `src/app/api/admin/2026/push/route.ts`, `src/components/PushPermissionPrompt.tsx`, `src/components/InstallAppBanner.tsx`, `src/app/profile/page.tsx`, `src/app/layout.tsx`)**: `web-push` + VAPID altyapısı, Service Worker `push`/`notificationclick` dinleyicileri ve Android ile Ana Ekrana eklenmiş iOS PWA kullanıcılarına tek dokunuş **“Bildirimleri Aç”** aksiyon barı + Profil açma/kapama kontrolü ve Admin Push duyuru aracı eklendi.

---

## [2026-11-28] Ankara Konumu, Evrensel 2027 Mesajları (+Sınırsız Admin), İlk Giriş Rehberi & Gerçekçi Canlı Casino Düzeltmeleri
- **Evrensel & Anlamlı 2027 Mesajları + Sınırsız Admin Test Hakkı (`src/lib/newYearFortunes.ts`, `src/app/api/fortune/route.ts`, `src/app/fortune/page.tsx`)**: 36 mesaj daha evrensel, derin ve motive edici 2027 dilekleriyle yenilendi; admin hesapları tüm mesajları test edebilmesi için `fortuneRerollUsed` kilidinden muaf tutulup UI’da sınırsız yenileme butonu eklendi.
- **Ankara Konumu & Büyük Ödül İfadesi (`prisma/schema.prisma`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`, `src/lib/edition2026.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/translations2026.ts`, `src/lib/kikiConcierge.ts`, `src/app/api/chat/route.ts`, `src/components/KpGamesInfoTooltip.tsx`)**: Parti şehri `İstanbul` → `Ankara` olarak güncellendi ve ödül metinleri *"gece içecek payı bizden"* yerine **“büyük ödül ve şampiyonluk kupasının sahibi oluyor”** şeklinde güncellendi.
- **TV Ekranı Merkez Pano & Oyun Çakışma Düzeltmesi (`src/app/live-screen/page.tsx`)**: `PANO NOTLARI & UYARILAR` bölümü sağ alttaki Canlı Masa kutusunun altından alınıp orta sütunda fotoğrafların altına taşındı (`sm:grid-cols-2`); sağ alt köşe Canlı Masa kutusu için boş bırakıldı.
- **İlk Giriş Hoş Geldin Modalı (`src/components/FirstVisitWelcomeModal.tsx`, `src/app/layout.tsx`)**: Siteyi ilk kez açanlara *"2027 için heyecanlı mısın? Hepimiz çok heyecanlıyız."* mesajı ve sitenin 3 temel alanını anlatan, tek tıkla / `Geç` / `Esc` ile kolayca kapanan (`localStorage` kayıtlı) karşılama kartı eklendi.
- **Canlı Masa Çark Hizası, Gerçek Casino RTP Oranları, Yükleniyor İmleci & "Sabırsızım, hemen başlat" (`src/lib/casinoEngine.ts`, `src/components/CasinoVisuals.tsx`, `src/app/api/games/casino/action/route.ts`, `src/components/LiveCasinoPanel.tsx`, `tests/casinoEngine.test.ts`, `tests/casinoAnimation.test.ts`)**:
  - `FestiveWheel` üst okundaki çift `-translate-x-1/2` hizalama hatası ve 1.5s poll sırasındaki spin reset titremesi düzeltilerek ibrenin tam kazanan dilimin ortasında durması sağlandı.
  - Çarkıfelek 36 dilimden (144% RTP açığı vardı) gerçek las vegas oranlı **54 dilimli** sisteme geçirilerek tüm bahislerde %81–96 RTP garantilendi.
  - Lobi `START_NOW` kilidi açıldı; masadaki oyuncular 30 saniyeyi beklemeden **“Sabırsızım, hemen başlat”** diyebiliyor ve tüm hazır/oyun/bahis butonlarında canlı `Loader2` yükleniyor imleci gösteriliyor.

---

## [2026-11-28] iOS PWA Safe-Area, Aydınlık Mod, Kimler Geliyor + Profil Notları, Harita Linki & Havuzdan Görev Al
- **iOS PWA Üst Çentik & Mobil Overflow Düzeltmeleri (`src/components/Navbar.tsx`, `src/app/live-screen/page.tsx`, `src/app/enroll/page.tsx`, `src/components/KikiConcierge.tsx`, `src/components/ThemeEasterEgg.tsx`)**: Kurulmuş iPhone PWA'da üst saat/pil alanının Navbar tıklamalarını ezmesini önlemek için `pt-[env(safe-area-inset-top)]` eklendi; `/enroll` tek ekran düzenine taşmayı önleyen `overflow-x-hidden` + `min-w-0` korumaları, profil kartı içine doğrudan **"Bilgileri Kaydet"** butonu ve *"yeni etkinlikler belli oldukça buraya eklenecektir"* bilgilendirmesi eklendi, floating butonlar mobilde sabit onay barının üstüne taşındı.
- **Aydınlık Mod (`daylight`) + Mobil Tema Kaydırma Düzeltmesi (`src/lib/themes2026.ts`, `src/app/globals.css`, `src/components/ThemeSwitcher.tsx`, `src/components/Navbar.tsx`, `tests/conciergeAndThemes.test.ts`)**: `THEMES_2026` listesine 13. tema olarak Aydınlık Mod (`daylight`) eklendi ve Navbar'a tek dokunuş Güneş/Ay geçişi bağlandı; `ThemeSwitcher` penceresi açıldığında hem `html` hem `body` scroll'u kilitlenip modal grid'ine `overscroll-contain touch-pan-y pr-5` uygulanarak mobil sayfa kaydırma çubuğu çakışması çözüldü.
- **Ev Google Maps Konumu (`prisma/schema.prisma`, `src/app/api/admin/2026/settings/route.ts`, `src/app/admin/page.tsx`, `src/app/api/2026/ticket/route.ts`, `src/app/ticket/page.tsx`)**: `Edition2026Settings.venueMapsUrl` alanı eklendi; admin'den girilen Google Maps linki, onaylı katılımcıların (`/ticket`) biletinde açık adresle birlikte **"Google Maps’te Aç ↗"** butonu olarak gösterilir.
- **Bildirim Silme & Okundu İşaretleme (`src/app/api/notifications/route.ts`, `src/components/Navbar.tsx`, `src/app/messages/page.tsx`)**: `DELETE /api/notifications` (tekil `?id=` ve tümünü temizle) eklendi; Navbar bildirim penceresi mobilde ortalı fixed panel olarak düzeltildi, tıklayınca okundu işareti, tekil `X` silme ve **Temizle** aksiyonları eklendi.
- **Kimler Geliyor Rehberi, Telefonlar & Profil Notları (`prisma/schema.prisma`, `src/app/api/social/guests/route.ts`, `src/app/api/social/users/[id]/route.ts`, `src/app/api/social/users/[id]/notes/route.ts`, `src/app/social/page.tsx`, `src/app/profile/page.tsx`)**: `/social` içine `Duvar` ve `Kimler Geliyor` sekmeleri açıldı; katılımcı profillerinde telefon/WhatsApp linkleri ve hem arkadaş profillerine hem kendi profiline yazılabilen **`ProfileNote`** defteri eklendi.
- **500 ₺ Hediye, 200 ₺ KP Ödül Havuzu, 2026 Arşiv İsimlendirmesi, Geniş DJ Türleri & Etkinlik Temizliği (`prisma/update-2027-pricing.ts`, `prisma/seed-2026.ts`, `src/app/page.tsx`, `src/app/lineup/page.tsx`, `src/app/2026/page.tsx`, `src/lib/translations2026.ts`, `src/components/MobileBottomNav.tsx`, `src/components/PassStamps.tsx`, `tests/pricing2026.test.ts`)**: `Midnight Christmas Feast` ve `Live Rap Showcase` kaldırıldı; hediye etkinliği `500 ₺`, KP ödül havuzu `200 ₺` opsiyonel olarak ayarlandı; DJ türleri 11 kapsayıcı türe çıkarıldı; kullanıcı arayüzündeki geçen sene referansları `2026` / `’26 Arşivi` olarak güncellenip `/2026` yönlendirmesi eklendi (`/2025` arşivi korundu).
- **Opt-In "Havuzdan Görev Al" (`src/app/api/games/missions/route.ts`, `src/app/api/games/missions/action/route.ts`, `src/app/games/page.tsx`)**: Sayfa açılışında otomatik görev atama kaldırıldı; oyuncular hazır olduklarında **"Havuzdan Görev Al"** (`action: "draw"`) butonuyla havuzdan kendi gizli görevini çeker.

---

## [2026-11-28] Arşivlenen 2025 Telefon Çakışması Düzeltmesi (`/enroll` & `/profile`)
- **Aktif Kullanıcı Telefon Kontrolü (`src/lib/userLookup.ts`, `src/app/api/2026/enrollment/route.ts`, `src/app/api/profile/route.ts`, `src/app/api/auth/register/route.ts`, `tests/authAndPhone.test.ts`)**: Ortak `isPhoneTakenByOtherActiveUser` yardımcısı eklendi ve tüm telefon çakışma kontrolleri `NOT_ARCHIVED_2025_WHERE` ile sınırlandırıldı; böylece 2025 arşivindeki kendi eski kaydı yüzünden 2027 kullanıcılarının `/enroll` ve `/profile` kayıtlarında `"That phone number is already in use"` hatası alması kalıcı olarak çözüldü.

---

## [2026-11-28] Primary Inbox Samimi & Rastgele Temalı Karşılama Maili
- **Gmail Birincil Kutusu Odaklı Tasarım (`src/lib/email.ts`, `prisma/send-welcome-emails.ts`, `tests/emailTemplate.test.ts`)**: `noreply@` yerine kişisel gönderici (`Arda · kiki ’27 <merhaba@kikichristmas.club>` + `reply_to`) ve hafif kağıt mektup düzenine geçildi; fiyat, ödül ve 2025 referansları kaldırıldı. Her mail `THEMES_2026` havuzundan rastgele bir temayla süslenip kullanıcıyı siteye girip kendi temasını seçmeye davet edecek şekilde güncellendi.

---

## [2026-11-28] Resend Karşılama Maili Şablonu, Otomatik Kayıt Maili & Test Gönderimi
- **Resend Karşılama & Doğrulama Maili (`src/lib/email.ts`, `prisma/send-welcome-emails.ts`)**: `KIKI ’27 <noreply@kikichristmas.club>` göndericisiyle editoryal karanlık temalı `buildWelcomeEmail` & `sendWelcomeEmail` fonksiyonları, HTML/metin şablonu ve `--to` / `--target=2027` / `--target=all` destekli tekil & toplu gönderim scripti eklendi.
- **Yeni Kayıtlara Otomatik Karşılama Maili (`src/app/api/auth/register/route.ts`)**: Yeni hesap oluşturan arkadaşlara kayıt sonrası bloklamayan otomatik karşılama maili (`sendWelcomeEmail`) bağlandı.
- **Unit Test (`tests/emailTemplate.test.ts`)**: `escapeEmailHtml` ve `buildWelcomeEmail` çıktı kontrolleri eklendi.

---

## [2026-11-28] 500 ₺ Ortak Masraf, Arkadaş Dili/Biletim Terminolojisi, Eşit Sekmeler & Tek Ekran Express `/enroll`
- **Ortak Ev Masrafı 500 ₺ & Samimi Dil (`prisma/schema.prisma`, `src/lib/edition2026.ts`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`)**: `baseExpensePrice` `1200 ₺` → `500 ₺`, `venueTitle` `"Yılbaşı Evi · İstanbul"` olarak güncellendi.
- **Terminoloji & Arkadaş Grubu Dili (`src/lib/translations2026.ts`, `src/lib/pricing2026.ts`, `MobileBottomNav.tsx`, `ticket/page.tsx`, `dashboard/page.tsx`, `page.tsx`, `SmartGuideNudge.tsx`, `kikiConcierge.ts`, `api/chat/route.ts`)**: `"Kartım / Giriş Kartım / Misafir"` terimleri `"Biletim / Katılımcı / Arkadaş"` olarak güncellendi; ham `ACTIVATED`/`PAYMENT_PENDING`/`NOT_ACTIVATED` durum kodları `formatTicketStatusLabel` ile Türkçe/İngilizce okunaklı rozetlere çevrildi.
- **Eşit Genişlikli Sekme Barları (`games/page.tsx`, `lineup/page.tsx`, `playground/page.tsx`, `admin/page.tsx`, `Navbar.tsx`)**: Tüm sayfalardaki sekme barları eşit kolonlu (`grid`) segmented yapıya geçirildi, masaüstü navbar öğeleri eşit pill boşluklarıyla dengelendi.
- **Tek Ekran Express Katılım Akışı (`/enroll`) (`src/app/enroll/page.tsx`)**: 4 ayrı adım sihirbazı tek akıcı ekrana indirildi — açılır/kapanır profil özeti, 500 ₺ + 1.786 ₺ sabit paylar, tek dokunuşla seçilen etkinlik kartları, sağda yapışkan fiş/IBAN ve mobilde alt sabit onay barı ile hızlı onay akışı kuruldu.

---

## [2026-11-28] Asistan Kota İyileştirmesi, Tema İmleç & Easter Egg'leri, Etkinlik Çağrısı, Dürüst DJ Sırası & Mobile-First Audit
- **Asistan Sadeleştirmesi & Kota Düşüşü (`src/lib/chatRateLimit.ts`, `src/app/api/chat/route.ts`, `src/components/KikiConcierge.tsx`)**: Kişi başı `20 hak` sınırı ve `$0` / `ücretsiz kota` etiketleri kaldırıldı; Gemini 429 döndüğünde kısa cooldown (`markGeminiQuotaCooldown`) ile lokal rehber kesintisiz devreye girer.
- **Tema İmleçleri & 12 Gizli Tema İzi (`src/lib/themes2026.ts`, `src/app/globals.css`, `src/components/ThemeEasterEgg.tsx`, `src/app/layout.tsx`)**: Tüm 12 tema için özel masaüstü SVG imleçleri (`@media (pointer: fine)`), tema renkli `::selection` / scrollbar ve sayfalarda gizli koleksiyon ikonları (`X/12`) eklendi.
- **Admin Canlı Etkinlik Çağrısı & Esnek Program (`prisma/schema.prisma`, `src/lib/prisma.ts`, `src/lib/eventCallout.ts`, `src/components/EventCalloutBanner.tsx`, `src/components/PartyLiveOverlay.tsx`, `src/app/page.tsx`, `src/app/lineup/page.tsx`, `src/app/enroll/page.tsx`, `src/app/live-screen/page.tsx`, `src/app/admin/page.tsx`, API routes)**: Saat saat katı takvim görünümü kaldırıldı; `/admin` → *Live Party* sekmesinden seçilen etkinlik için canlı geri sayımlı **Etkinlik Çağrısı** başlatma / bitirme eklendi (ana ekran, üst bant ve canlı TV ekranında görünür).
- **Dürüst DJ İstek Panosu (`src/app/lineup/page.tsx`, `src/app/live-screen/page.tsx`)**: Sahte `"Şu an çalıyor"` durumu kaldırılıp çalınan parçaların Rekordbox üzerinden yönetildiği netleştirildi; en çok oy alan istekler öne çıkarıldı.
- **Mobile-First Ergonomi (`globals.css`, `games/page.tsx`, `admin/page.tsx`, `playground/page.tsx`, `lineup/page.tsx`, `page.tsx`, `LiveCasinoPanel.tsx`, `SmartGuideNudge.tsx`)**: Yatay taşma kilitlendi, sekme barları mobilde yatay kaydırılabilir & büyük dokunma hedefli yapıldı, hero CTA'lar ve mobil alt boşluklar hizalandı.

---

## [2026-11-28] 2027 House Pricing (25.000 ₺ / 14), 400 ₺ Hediye & KP Ödül Havuzu Tooltip'i
- **Ev Fiyatlandırması (`src/lib/pricing2026.ts`, `prisma/schema.prisma`, `src/lib/edition2026.ts`, `prisma/seed-2026.ts`, `prisma/update-2027-pricing.ts`)**: `HOUSE_2027_TOTAL_POOL = 25000` ve `HOUSE_2027_BASE_HEADCOUNT = 14` üzerinden kişi başı `1.786 ₺` (`FIXED`) tek gece konaklamalı ev düzenine geçildi; `party-only` kayıtları güvenli şekilde `overnight`'a taşındı ve tek tier başlığı fiş/kayıt ekranına yansıtıldı.
- **400 ₺ Hediye Çekilişi & KP Büyük Ödül Havuzu Seçeneği (`prisma/update-2027-pricing.ts`, `src/app/admin/page.tsx`)**: `secretSantaBudget` `"400 ₺"` olarak güncellendi; isteğe bağlı `Yılbaşı Hediye Çekilişi` (`400 ₺`) ve `KP Oyunları Büyük Ödül Havuzu` (`TBA` / `GAME`) etkinlikleri eklendi.
- **Etkileşimli KP & Oyunlar Rehberi (`src/components/KpGamesInfoTooltip.tsx`, `src/app/enroll/page.tsx`, `src/app/lineup/page.tsx`, `src/app/page.tsx`)**: `/enroll` ve `/lineup` üzerindeki KP Ödül Havuzu seçeneğine masaüstü hover + mobil/masaüstü modal destekli `KP & Oyunlar Nedir?` bilgi penceresi eklendi (1.000 KP, Canlı Masa Rulet/Blackjack/Çarkıfelek, İddia Borsası, Gizli Görevler ve 03:00 ödül havuzu mantığı); `/enroll` Adım 2 ve `/` örnek fişi yeni ev kirası ve `TBA` gösterimiyle güncellendi.
- **Birim Testleri (`tests/pricing2026.test.ts`)**: `25.000 ₺ / 14 = 1.786 ₺` sabitleri, `isKpPrizeEvent` ve KP havuzu + 400 ₺ hediye katılım/katılmama hesapları için unit testler eklendi.

---

## [2026-11-28] Natural Copy, Admin Exclusion, Dynamic Odds, Mission Waves & 2027 Fortune
- **Admin Exclusion & Natural Navigation Copy (`activeUsers2026.ts`, `kikiConcierge.ts`, `api/chat/route.ts`, `api/social/guests/route.ts`, `api/awards/route.ts`, `api/2026/live-screen/route.ts`, `messages/page.tsx`, `LiveCasinoStage.tsx`, `LiveCasinoPanel.tsx`, `login/page.tsx`)**: Added `ACTIVE_GUEST_2026_WHERE` (`isAdmin: false`) to hide `Admin User` from KP leaderboards, mission assignments/targets, awards, and social guest lists while keeping Admin reachable in Messages (`?includeAdmins=1`); replaced raw `/route` jargon in UI/concierge text with natural labels.
- **Layered Bulletin Board & TV Message Wall (`BulletinBoard.tsx`, `live-screen/page.tsx`)**: Rendered up to 18 desktop / 14 mobile corkboard notes and 10 TV wall notes with `YENİ` highlight tags, z-index layering, and graceful opacity fade on older notes.
- **Dynamic Odds & Fair Mission Wave Rotation (`predictionOdds.ts`, `missionRotation.ts`, `missionWaveServer.ts`, `api/games/predictions/*`, `api/games/missions/*`, `games/page.tsx`)**: Added liquidity-seeded parimutuel dynamic odds + live bet-impact preview (`İddia Borsası`), and fair round-robin `PARTY` wave rotation (~35% active agents at once vs ~65% hunters/civilians) with live Wave Radar UI.
- **Physical Secret Santa & 2027 Fortune Keepsake (`prisma/schema.prisma`, `newYearFortunes.ts`, `api/fortune/route.ts`, `fortune/page.tsx`, `playground/page.tsx`, `page.tsx`)**: Kept Secret Santa wishlist/feedback for the physical live draw, and built the celestial `/fortune` keepsake experience with wax-seal unsealing, persistent 2027 fortune cards, and a 1-time reroll right.
- **New Unit Tests (`tests/predictionOdds.test.ts`, `tests/missionRotation.test.ts`, `tests/newYearFortunes.test.ts`, updated `tests/conciergeAndThemes.test.ts` & `tests/authAndPhone.test.ts`)**: Added full coverage across odds math, rotation fairness, 36 fortunes, and raw-route-free chatbot replies.

---

## [2026-11-28] 60fps Live Casino Animations & Comprehensive Test Suite
- **60fps StrictMode-Safe Casino Animations (`src/lib/casinoAnimation.ts`, `src/components/CasinoVisuals.tsx`, `src/components/LiveCasinoStage.tsx`, `src/components/LiveCasinoPanel.tsx`, `src/app/globals.css`)**: Replaced CSS-transition spin logic with pure `requestAnimationFrame` physics (`computeRouletteFrame` with 37-pocket alignment & orbiting ball deflector bounce, `computeWheelFrame` with flexing golden flapper, staggered card-deal & 3D dealer flip reveals, bust shake, confetti burst, and KP count-up).
- **Automated Unit & Integration Test Suite (`package.json`, `tests/*.test.ts`, `tests/integration/casinoFlow.test.ts`)**: Added `npm test` covering casino payout math, roulette/wheel angular physics, pricing engine, guest display counts, phone/auth error mapping, link tokens, theme definitions, rate limiter, and KIKI concierge, plus `npm run test:integration` for live self-cleaning MongoDB casino lifecycles.

---

## [2026-11-27] KIKI Canlı Masa — TV-Synced Multiplayer Roulette, Blackjack & Yılbaşı Çarkıfelek
- **Database & Audio (`prisma/schema.prisma`, `src/lib/prisma.ts`, `src/lib/soundFx.ts`)**: Added `User.lastBailoutAt`, `CasinoRound`, and `CasinoEntry` models (`prisma2027v4` HMR client key) plus Web Audio `playWheelTick`, `playCardFlip`, and `playCasinoWin` cues.
- **Casino Engine & APIs (`src/lib/casinoEngine.ts`, `src/lib/casinoDeck.ts`, `src/lib/casinoServer.ts`, `/api/games/casino/*`)**: Built cryptographic RNG & payout math for European Roulette (`0–36`), Interactive Blackjack (`HIT`/`STAND`/`DOUBLE`), and Yılbaşı Çarkıfelek (`1x–50x`), 30s countdown + post-30s Ready/latecomer grace lobby, `10–500 KP` limits, daily `+200 KP` bailout when `< 10 KP`, and atomic `payoutsSettled` credit locking.
- **TV Theater Stage & Phone Controller (`CasinoVisuals.tsx`, `LiveCasinoStage.tsx`, `LiveCasinoPanel.tsx`, `live-screen/page.tsx`, `games/page.tsx`, `globals.css`, `kikiConcierge.ts`)**: Added corner-docked ready widget on `/live-screen` that zooms into a full-center TV theater stage (`casinoStageExpand`) during live rounds, plus a synced `Canlı Masa` controller tab in `/games`.

---

## [2026-11-27] Turbopack Google Fonts Fix (`layout.tsx`, `globals.css`)
- **Resolved `@vercel/turbopack-next/internal/font/google/font` Module Not Found Crash (`src/app/layout.tsx`, `src/app/globals.css`)**: Replaced `next/font/google` virtual CSS loaders (which triggered Turbopack's *"next/font/google queries have exactly one entry"* failure when Google Fonts returned `/l/font?kit=...&skey=...` URLs containing `&`) with a direct Google Fonts CSS2 `<link>` stylesheet and `:root` `--font-*` CSS variables, keeping all 11 theme font stacks working without Turbopack font query failures.

---

## [2026-11-26] Non-Destructive 2025 Account Archival & Fresh 2027 Guest Sign-Ups
- **Archive Schema & Idempotent Script (`prisma/schema.prisma`, `prisma/archive-2025-users.ts`, `package.json`, `src/lib/prisma.ts`)**: Added `User.archived2025` (nullable `Boolean?`) and `User.legacy2025Email`, bumped Prisma dev singleton to `prisma2027v3`, and added `npm run archive:2025-users` to archive all 17 non-admin 2025 guests cleanly (freeing their original email & phone numbers without deleting any 2025 data) while preserving `Admin User`.
- **Auth, Lookups & Copy (`src/lib/activeUsers2026.ts`, `src/lib/userLookup.ts`, `src/lib/auth.ts`, `src/app/api/auth/register/route.ts`, `src/lib/authErrors.ts`, `login/page.tsx`, `enroll/page.tsx`, `profile/page.tsx`, `admin/page.tsx`, `kikiConcierge.ts`)**: Scoped active user lookups and phone duplicate checks via `NOT_ARCHIVED_2025_WHERE`, added `isArchived2025Identifier` + `ARCHIVED_2025_ACCOUNT` friendly TR/EN prompt on `/login`, mapped registration/verification/server errors (`Invalid or expired verification code`, `Failed to process request`, `Failed to register user`), and removed 2025 account merge prompts from `/enroll` & `/profile`.

---

## [2026-11-26] Vercel Build Script & Release Prep
- **Prisma Generate on Build (`package.json`)**: Updated `scripts.build` to `prisma generate && next build` and added `"postinstall": "prisma generate"` so Vercel always regenerates the Prisma Client for 2026/2027 models during deployment.

---

## [2026-11-26] Auth Error Mapping, Show/Hide Password & Flexible Turkish Phone Matching
- **Human Auth Error Mapping (`src/lib/authErrors.ts`, `src/lib/auth.ts`, `src/app/login/page.tsx`, `src/app/register/page.tsx`)**: Replaced raw server exception strings with clean auth codes (`MISSING_CREDENTIALS`, `USER_NOT_FOUND`, `OAUTH_ONLY`, `EMAIL_NOT_VERIFIED`, `INVALID_PASSWORD`), mapped all login/registration errors into friendly `TR`/`EN` messages, and added show/hide password eye toggles.
- **Flexible Phone Matching (`src/lib/phone.ts`, `src/lib/userLookup.ts`, `src/app/api/auth/register/route.ts`)**: Added `extractTurkishCore10` and `getPhoneLookupVariants` so login and duplicate-checks match seamlessly across `+905...`, `905...`, `05...`, bare `5...` (10-digit legacy format), and formatted numbers with spaces/dashes/parentheses.

---

## [2026-11-26] Live Screen Dev Prisma HMR Singleton Fix & Resilience
- **Prisma HMR Refresh (`src/lib/prisma.ts`)**: Bumped dev singleton key to `prisma2027v2` (disconnecting stale prior HMR clients) so schema updates like `User.lastLogin2026At` work immediately in running dev servers without manual restart crashes.
- **Hardened Live Screen (`src/app/api/2026/live-screen/route.ts`, `src/app/live-screen/page.tsx`)**: Added safe author fallbacks, fallback leaderboard query guard, and an explicit retry / back-home state instead of an infinite spinner when `/api/2026/live-screen` errors.

---

## [2026-11-26] Mobile Login Navigation Fix & Active 2027 User Filtering (`lastLogin2026At`)
- **Mobile "Katıl" & Back-Loop Fix (`MobileBottomNav.tsx`, `login/page.tsx`, `register/page.tsx`, protected pages)**: Kept bottom nav visible on `/login` & `/register`, pointed logged-out `Katıl` directly to `/register?next=/enroll`, added `← Ana sayfaya dön` exit links, and converted unauthenticated client redirects from `router.push` to `router.replace`.
- **Dormant 2025 Account Filtering (`prisma/schema.prisma`, `src/lib/activeUsers2026.ts`, `src/lib/auth.ts`, `register/route.ts`, `link-legacy/route.ts`, `guests`, `missions`, `live-screen`, `awards`, `overview`, `admin`, `notifications`)**: Added nullable `User.lastLogin2026At`, recorded it on sign-in/sign-up/merge, and filtered all 2027 lists, leaderboards, mission targets, mentions, awards, notifications, and counts by `ACTIVE_2026_USER_WHERE` without altering 2025 collections or archive login access.

---

## [2026-11-26] Wired Live `GEMINI_API_KEY` & Switched `/api/chat` to `gemini-3.5-flash-lite`
- **Environment & Model Fix (`.env`, `src/app/api/chat/route.ts`)**: Added `GEMINI_API_KEY` and `GEMINI_MODEL="gemini-3.5-flash-lite"` to `.env`, and updated `/api/chat`'s default model to `gemini-3.5-flash-lite` after live probing showed `gemini-2.5-flash-lite` returned 404 while `gemini-3.5-flash-lite` returned HTTP 200 with structured JSON output.

---

## [2026-11-26] Mobile-First Ergonomics, Installable PWA & Live-Backend Native Wrapper
- **PWA & Icons (`src/app/manifest.ts`, `public/sw.js`, `public/icons/*.png`, `src/app/layout.tsx`)**: Added Web App Manifest, non-API-caching service worker, `viewportFit: "cover"`, Apple Web App meta tags, and generated `180/192/512px` KIKI ’27 app icons.
- **Mobile Navigation & Touch UX (`MobileBottomNav.tsx`, `InstallAppBanner.tsx`, `Navbar.tsx`, `KikiConcierge.tsx`, `SmartGuideNudge.tsx`, `globals.css`, `messages/page.tsx`, `games/page.tsx`, `admin/page.tsx`)**: Added 5-tab thumb-friendly bottom nav bar (`xl:hidden`), Android 1-click install / iPhone Safari 2-step install modal, 16px iOS-zoom-safe inputs, WhatsApp-style DM thread view on mobile, min-width table scrolling, and non-overlapping floating button heights.
- **Live-Backend Mobile Distribution (`capacitor.config.ts`, `MOBILE_APP.md`)**: Configured Capacitor pointing to a single live backend URL for standalone Android `.apk` generation and documented local Wi-Fi testing + store-less iOS/Android distribution.

---

## [2026-11-26] Navbar Overflow Fix, Pixelify Turkish Font, Dotted-`İ` Cleanup & Free-Tier Gemini Chat
- **Uniform Pixel Font (`src/app/layout.tsx`, `src/app/globals.css`, `src/lib/themes2026.ts`)**: Replaced `Silkscreen` (missing `Ğ ğ İ ı Ş ş`) with `Pixelify Sans` (verified 100% Turkish glyph support) alongside `Press Start 2P`, and added `latin-ext` subsets to all loaded fonts so every letter renders uniformly.
- **Navbar Overflow Fix (`src/components/Navbar.tsx`, `src/app/globals.css`)**: Moved desktop navigation to `xl:flex` with inner `overflow-x-auto no-scrollbar`, concise link labels, compact `matrix`/`pixel` nav sizing, and `shrink-0` right controls so icons/buttons never overflow off-screen.
- **Turkish Dotted-`İ` Fix (`LanguageProvider.tsx`, `dashboard`, `ticket`, `enroll`, `PassStamps.tsx`, `ThemeTransitionOverlay.tsx`, `FestiveQRCode.tsx`, etc.)**: Synced `<html lang>`, replaced `kiki ’27` in `uppercase` headers with ASCII `KIKI ’27`, added `lang="en"` on English uppercase badges/labels, removed CSS `uppercase` from dynamic `.stamp-badge`, and updated `Edition2026Settings.gamesPrizeTitle` to `2027`.
- **Free-Tier Rate-Limited AI Concierge (`src/app/api/chat/route.ts`, `src/lib/chatRateLimit.ts`, `src/components/KikiConcierge.tsx`)**: Added `/api/chat` wired to `gemini-2.5-flash-lite` under dual free-tier limits (`5/min · 20/day` per user, `10/min · 200/day` global) with live pricing/event context, whitelisted JSON theme/navigation actions, and automatic local NLU fallback when unconfigured or rate-limited.

---

## [2026-11-26] Full-Site Thematic Font Cascade & Choreographed Switch Animations
- **All-Site Typography Enforcement (`src/app/layout.tsx`, `src/app/globals.css`)**: Added Turkish-ready `Silkscreen`, `Chakra_Petch`, and `Lora` fonts and wired CSS variable cascades across headings, body text, buttons, inputs, and mono labels (making `8-Bit Pixel` 100% pixel across the entire site, `Matrix` 100% monospace, `Doomsday`/`Cyberpunk`/`Arcade` angular tech, and `Dune`/`LOTR`/`Gotham`/`Upside Down` epic serif).
- **Theme Transition Animations & Audio (`src/components/ThemeTransitionOverlay.tsx`, `src/components/ThemeProvider.tsx`, `src/lib/soundFx.ts`, `src/components/ThemeSwitcher.tsx`, `src/components/KikiConcierge.tsx`)**: Added a ~720ms choreographed portal/pixel-shutter/editorial-curtain transition overlay triggered smoothly on theme switches (`220ms` swap point) along with `playThemeShift()` synthesized sound cues.

---

## [2026-11-26] Full-Site Multi-Theme Overhaul, Chrome Portal Fix, Smarter Bot & `kiki ’27` Rebrand
- **Chrome Theme Studio Portal Fix (`src/components/ThemeSwitcher.tsx`, `src/components/Navbar.tsx`)**: Moved Theme Studio modal into `createPortal(..., document.body)` with `z-[9999]`, sticky header, and body scroll lock so Chrome nav/bars never clip or crush theme options; tightened desktop navbar spacing and added active universe pill.
- **Full-Site Theme Transformation (`public/themes/*.png`, `src/app/layout.tsx`, `src/lib/themes2026.ts`, `src/app/globals.css`, `src/components/ClubAtmosphere.tsx`)**: Generated 10 dark widescreen theme artworks (`doomsday`, `dune`, `lotr`, `arcade`, `pixel`, `cyberpunk`, `gotham`, `stranger`, `winter`, `vapor`), added 5 Turkish-ready Google Fonts (`Cinzel`, `Oxanium`, `Audiowide`, `Press Start 2P`, `VT323`), mapped per-theme typography/corner/shadow tokens, and harmonized global utility classes while keeping `/2025`, thermal receipts, and the Theme Studio legible.
- **Smarter Zero-Cost Local NLU (`src/lib/kikiConcierge.ts`, `src/components/KikiConcierge.tsx`)**: Added Turkish/English stop-word filtering (fixing `"Başka tema nasıl seçebilirim"` vs `"başla"` collisions), restricted typo fuzzy-matching to domain nouns, added conversational `lastIntent` memory, random theme switching, live countdown, and natural party FAQs.
- **`kiki ’27` / `2027` Rebrand**: Updated user-facing branding, Festive QR center medallion (`’27`), Bulletin stickers, headings, and `Edition2026Settings.eventTitle` to `kiki ’27` / `2027` while leaving MongoDB schema, API paths, and 2025 archive untouched.

---

## [2026-11-26] Zero-Cost Concierge Bot, Festive QR Pass & 12-Theme Atmosphere Engine
- **Zero-Cost Local Chatbot (`src/lib/kikiConcierge.ts`, `src/components/KikiConcierge.tsx`, `src/components/SmartGuideNudge.tsx`)**: Added an instant bilingual (`TR`/`EN`) site-guide chatbot with fuzzy intent matching, live pricing/lineup/prize awareness, clickable route shortcuts, and direct voice/text theme switching — running 100% locally with `$0` external AI API usage. Repositioned `SmartGuideNudge` above the floating assistant button.
- **New-Year Designer QR (`src/components/FestiveQRCode.tsx`, `src/app/ticket/page.tsx`)**: Replaced the plain QR box with an ECC-`H` SVG designer QR matrix featuring an Art Deco champagne/crimson New Year filigree frame, ornate finder eyes, `’26` center medallion, and one-tap switcher (`Champagne`, `Crimson`, or `Classic`).
- **Toggleable 12-Theme Backdrop Studio (`src/lib/themes2026.ts`, `src/components/ThemeProvider.tsx`, `src/components/ThemeSwitcher.tsx`, `src/components/ClubAtmosphere.tsx`, `src/app/globals.css`, `src/components/Navbar.tsx`, `src/app/layout.tsx`)**: Added curated themes (`KIKI Noir`, `Avengers: Doomsday`, `Dune: Arrakis`, `Lord of the Rings`, `80s Arcade`, `8-Bit Pixel`, `The Matrix`, `Night City 2077`, `Gotham Noir`, `Upside Down`, `Alpine Midnight`, `Tokyo After-Hours`) with CSS token theming, custom atmospheric layers, and an explicit Background ON/OFF switch.

---

## [2026-11-26] Pre-Party Games, Interactive Board, Live TV Screen & Tactile UX
- **Database & Seed (`prisma/schema.prisma`, `prisma/seed-2026.ts`)**:
  - Added `User.kikiPoints` (`1000` default), `Edition2026Settings` fields (`gamesPrizeTitle`, `gamesPrizeDescription`, `missionsLiveMode`), and 6 new collections (`BoardNote`, `MissionTemplate`, `MissionAssignment`, `PredictionMarket`, `PredictionBet`, `PredictionComment`).
  - Seeded 8 starter missions, 4 pre-party prediction markets, and 3 starter bulletin notes non-destructively via `npm run seed:2026`.
- **Games, Board & Live APIs**:
  - `src/app/api/board/route.ts` & `[id]/route.ts`: Pinned notes CRUD with drag coordinates and +30 KP first-note reward.
  - `src/app/api/games/missions/route.ts`, `action/route.ts`, & `src/app/api/admin/2026/missions/route.ts`: Pre-party & party secret mission assignment, completion, skipping (max 2), busting (+150 KP / -100 KP), guest suggestions (+50 KP royalty), and admin management.
  - `src/app/api/games/predictions/route.ts`, `[id]/route.ts`, `[id]/bet/route.ts`, `[id]/comment/route.ts`, `[id]/resolve/route.ts`: Pari-mutuel prediction bourse, atomic KP bets, kulis comments, refunds on delete, and payout settlement.
  - `src/app/api/2026/live-screen/route.ts`, `src/app/api/2026/ticket/route.ts`, `src/app/api/admin/2026/settings/route.ts`, `src/lib/notifications.ts`: Live screen aggregator, extended ticket telemetry, prize/missions settings persistence, and `MISSION`/`PREDICTION` notifications.
- **UI, Tactile Animations, Sound & Copywriting**:
  - Built `/games` (`src/app/games/page.tsx`), `/live-screen` (`src/app/live-screen/page.tsx`), `src/components/BulletinBoard.tsx`, `src/components/PassStamps.tsx`, `src/components/SmartGuideNudge.tsx`, `src/components/AdminGamesManager.tsx`, and `src/lib/soundFx.ts`.
  - Updated `src/app/globals.css`, `src/app/layout.tsx`, `src/components/Navbar.tsx`, `src/app/page.tsx`, `src/app/enroll/page.tsx`, `src/app/ticket/page.tsx`, `src/app/admin/page.tsx`, `src/app/profile/page.tsx`, and `src/lib/translations2026.ts` with tactile receipt/stamp animations, synthesized audio feedback, dynamic event stamps on passes, smart guide popups, and confident/witty copy.

---

## [2026-11-26] Post-Login Redirect & Form Clearing Fix
- **Auth Redirect & State Reset (`src/app/login/page.tsx`, `src/app/register/page.tsx`)**: Sanitized `next` / `callbackUrl` targets (defaulting login to `/`), cleared form inputs upon successful credentials login/registration, and switched to full `window.location.assign(nextUrl)` navigation so the NextAuth session cookie hydrates immediately without bouncing back to `/login`.

---

## [2026-11-26] Login MongoDB Regex Fix, Loading UI & Navigation Speedup
- **MongoDB Error 51111 Fix (`src/lib/userLookup.ts`)**: Added `findUserByEmailSafe` and `findUserByIdentifierSafe` and removed all `mode: "insensitive"` Prisma filters from `src/lib/auth.ts`, `src/app/api/auth/link-legacy/route.ts`, `src/app/api/auth/register/route.ts`, and `src/app/api/auth/send-code/route.ts` so phone logins containing `+` never fail `$regexMatch`.
- **Loading UX & Speed (`src/app/loading.tsx`, `src/components/NavigationProgress.tsx`, `next.config.ts`, `src/components/Navbar.tsx`)**: Added an editorial loading screen and instant top progress bar, set `devIndicators: false` to hide the `"Compiling"` badge, and removed redundant badge re-fetches on every route change.

---

## [2026-11-26] Editorial Print Redesign & Natural Human Copywriting
- **Visual System (`src/app/layout.tsx`, `src/app/globals.css`, `ClubAtmosphere.tsx`)**: Replaced neon-glow/glassmorphism styling with an editorial club-poster aesthetic (`#0E0E0D` warm ink-black, `#ECE9E1` paper bone, `#E52E2D` matte vermilion, `Instrument Serif` + `Bricolage Grotesque` + `IBM Plex Mono`, 35mm film grain texture, serrated thermal `.paper-receipt` cards, and sharp hairline borders).
- **Navigation, Countdown & Live Bar (`Navbar.tsx`, `Countdown2026.tsx`, `PartyLiveOverlay.tsx`)**: Replaced glowing boxes with typographic `kiki ’26` wordmark, hairline tabular countdown, and clean announcement ticker.
- **Natural Copy & Page Layouts (`src/lib/translations2026.ts`, `prisma/seed-2026.ts`, `page.tsx`, `login/page.tsx`, `register/page.tsx`, `enroll/page.tsx`, `dashboard/page.tsx`, `social/page.tsx`, `lineup/page.tsx`, `playground/page.tsx`, `ticket/page.tsx`, `messages/page.tsx`, `profile/page.tsx`, `admin/page.tsx`, `verify/[ticketId]/page.tsx`, `Link2025Widget.tsx`)**: Rewrote all Turkish & English UI copy in a natural, human friend-group tone and redesigned layouts into asymmetric poster grids, Resident Advisor–style hairline tables, printed receipts, and heavyweight cardstock guest passes.

---

## [2026-11-26] Smart Public Guest Count & Project Governance Docs
- **Smart Guest Count Curve (`src/lib/guestCount.ts`)**: Added `getDisplayEnrolledCount(realCount)` so public landing metrics show `6` initially and scale smoothly (`0→6`, `3→7`, ..., `14→14`) until reaching `15+`, after which the exact real count is shown.
- **API & Admin Visibility**:
  - Updated `src/app/api/2026/overview/route.ts` to expose the curved count for public landing display.
  - Updated `src/app/api/admin/2026/overview/route.ts` and `src/app/admin/page.tsx` so admin sees both the true enrolled count (`realCount`, used for all financial & split math) and `(public shows X)`.
- **Documentation & Antigravity Auto-Rules**:
  - Added `AGENTS.md` at repository root so every future Antigravity chat reads project rules, preserves 2025 data, and updates docs after each step.
  - Added `SPEC.md`, `TODO.md`, and `CHANGELOG.md`.

---

## [2026-11-26] KIKI // AFTER HOURS 2026 Full Rebuild & 2025 Archive
- **Database & Seed (`prisma/schema.prisma`, `prisma/seed-2026.ts`)**:
  - Extended Prisma MongoDB schema with 2026 models (`OAuthAccount`, `Edition2026Settings`, `Event2026`, `Event2026Registration`, `Enrollment2026`, `SocialPost`, `SocialComment`, `SocialReaction`, `SongRequest`, `SongVote`, `SecretSantaParticipant`, `Poll`, `PollVote`, `AwardCategory`, `AwardVote`, `Notification`, `DirectMessage`, `CarpoolRide`, `CarpoolPassenger`, `Contribution2026`).
  - Preserved all 2025 models untouched and pushed schema via `npx prisma db push` + `npm run seed:2026`.
- **Auth & 2025 Account Linking (`src/lib/auth.ts`, `src/lib/linkToken.ts`, `src/lib/phone.ts`, `src/app/api/auth/*`)**:
  - Added email-or-phone credentials login plus conditional Google/Discord/GitHub OAuth.
  - Added automatic email matching for 2025 accounts, `POST /api/auth/link-intent`, `POST /api/auth/link-legacy`, and `Link2025Widget.tsx`.
- **UI & Pages**:
  - Styled Neon After-Hours Club global shell (`src/app/globals.css`, `src/app/layout.tsx`, `Navbar.tsx`, `ClubAtmosphere.tsx`, `PartyLiveOverlay.tsx`, `Countdown2026.tsx`).
  - Built `/`, `/login`, `/register`, `/enroll`, `/dashboard`, `/social`, `/lineup`, `/playground`, `/ticket`, `/messages`, `/profile`, `/admin`, `/verify/[ticketId]`, and read-only `/2025` archive.
  - Redirected legacy routes `/performances` → `/2025`, `/events` → `/lineup`, `/tasks` → `/playground?tab=logistics`.
