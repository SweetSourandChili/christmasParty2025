export type ThemeId =
  | "obsidian"
  | "daylight"
  | "gta6"
  | "doomsday"
  | "dune"
  | "lotr"
  | "arcade"
  | "pixel"
  | "matrix"
  | "cyberpunk"
  | "gotham"
  | "stranger"
  | "winter"
  | "vapor";

export type ThemeCategory = "editorial" | "cinema" | "retro" | "holiday";

export type EasterEggEffect =
  | "burst"
  | "glitch"
  | "ring"
  | "bat"
  | "snow"
  | "matrix"
  | "coin"
  | "vice";

export interface ThemeEasterEggDef {
  icon: string;
  labelTr: string;
  labelEn: string;
  secretTr: string;
  secretEn: string;
  effect: EasterEggEffect;
}

export interface ThemeGalleryItem {
  src: string;
  titleTr: string;
  titleEn: string;
  station: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  nameTr: string;
  nameEn: string;
  taglineTr: string;
  taglineEn: string;
  badgeLabel: string;
  category: ThemeCategory;
  featured?: boolean;
  swatches: [string, string, string];
  previewImage?: string;
  galleryImages?: ThemeGalleryItem[];
  fontFamilyPreview: string;
  keywords: string[];
  easterEgg: ThemeEasterEggDef;
}

export const THEMES_2026: ThemeDefinition[] = [
  {
    id: "obsidian",
    nameTr: "KIKI Noir (Varsayılan)",
    nameEn: "KIKI Noir (Default)",
    taglineTr: "Sade 35mm kulüp posteri, editöryal serif & keskin mürekkep",
    taglineEn: "Clean 35mm club poster, editorial serif & crisp ink",
    badgeLabel: "NOIR",
    category: "editorial",
    swatches: ["#0E0E0D", "#ECE9E1", "#E52E2D"],
    fontFamilyPreview: "var(--font-serif-display), Georgia, serif",
    keywords: ["noir", "obsidian", "siyah", "varsayilan", "default", "sade", "kiki"],
    easterEgg: {
      icon: "✦",
      labelTr: "35mm Karanlık Oda İzi",
      labelEn: "35mm Darkroom Relic",
      secretTr: "Saat 01:00'den sonra slow şarkı çalınması hâlâ kesinlikle yasak — kural değişmedi.",
      secretEn: "House rule still stands: strictly no slow songs after 01:00.",
      effect: "burst",
    },
  },
  {
    id: "daylight",
    nameTr: "KIKI Gündüz (Aydınlık)",
    nameEn: "KIKI Daylight (Light)",
    taglineTr: "Sıcak kemik kağıt zemini, yüksek kontrastlı mürekkep & temiz gündüz modu",
    taglineEn: "Warm editorial paper ground, crisp dark ink & bright daylight mode",
    badgeLabel: "GÜNDÜZ",
    category: "editorial",
    swatches: ["#F6F3EC", "#171614", "#D62828"],
    fontFamilyPreview: "var(--font-serif-display), Georgia, serif",
    keywords: ["light", "day", "gunduz", "aydinlik", "beyaz", "acik", "white", "daylight"],
    easterEgg: {
      icon: "☀",
      labelTr: "Sabah Kahvaltısı Güneşi",
      labelEn: "Morning Sun",
      secretTr: "Gündüz modu açıldı — gece uzarsa ertesi sabah kahvaltısı da burada planlanıyor.",
      secretEn: "Light mode enabled — crisp daylight paper for planning before midnight.",
      effect: "burst",
    },
  },
  {
    id: "gta6",
    nameTr: "GTA VI · Vice City",
    nameEn: "GTA VI · Vice City",
    taglineTr: "Leonida gün batımı, 3 sahneli Vice City manzarası, Aranma Yıldızları & Radyo HUD",
    taglineEn: "Leonida sunset, 3-scene Vice City backdrops, Wanted Stars & Radio HUD",
    badgeLabel: "VICE ’26",
    category: "retro",
    featured: true,
    swatches: ["#110818", "#FF4DA6", "#2EE6D6"],
    previewImage: "/themes/gta6.png",
    galleryImages: [
      {
        src: "/themes/gta6.png",
        titleTr: "Vice Gün Batımı Bulvarı",
        titleEn: "Vice Sunset Blvd",
        station: "FLASH FM 86",
      },
      {
        src: "/themes/gta6-ocean.png",
        titleTr: "Leonida Keys Köprüsü",
        titleEn: "Leonida Keys Causeway",
        station: "LEONIDA KEYS",
      },
      {
        src: "/themes/gta6-night.png",
        titleTr: "Ocean Beach Gece Neonları",
        titleEn: "Ocean Beach Neon",
        station: "VICE NIGHTS",
      },
    ],
    fontFamilyPreview: "var(--font-theme-gta-display), sans-serif",
    keywords: [
      "gta",
      "gta6",
      "gta 6",
      "gta vi",
      "vice",
      "vice city",
      "leonida",
      "miami",
      "lucia",
      "jason",
      "rockstar",
      "palmiye",
      "flamingo",
    ],
    easterEgg: {
      icon: "🌴",
      labelTr: "Leonida Kartpostalı",
      labelEn: "Leonida Postcard",
      secretTr:
        "GÖREV TAMAMLANDI! Vice City sırrı: sağ üstteki Aranma Yıldızlarını 5★ yapabilir, radyo ile 3 farklı sahneyi değiştirebilir veya bilgisayarda 'hesoyam' / 'leavemealone' yazabilirsin!",
      secretEn:
        "MISSION PASSED! Vice secret: crank your Wanted Stars to 5★, switch all 3 scenes via the radio pill, or type 'hesoyam' / 'leavemealone' on desktop!",
      effect: "vice",
    },
  },
  {
    id: "doomsday",
    nameTr: "Avengers: Doomsday",
    nameEn: "Avengers: Doomsday",
    taglineTr: "Latveria kalesi, zümrüt portal halkaları & askeri sci-fi tipografi",
    taglineEn: "Latveria citadel, emerald portal rings & sci-fi typography",
    badgeLabel: "LATVERIA",
    category: "cinema",
    swatches: ["#060D09", "#1ED77A", "#94A3B8"],
    previewImage: "/themes/doomsday.png",
    fontFamilyPreview: "var(--font-theme-scifi), sans-serif",
    keywords: ["avengers", "doomsday", "doom", "marvel", "dr doom", "latveria", "yesil"],
    easterEgg: {
      icon: "⬡",
      labelTr: "Latveria Mührü",
      labelEn: "Latveria Seal",
      secretTr: "Victor'un yılbaşı protokolü aktif: bu gece herkes aynı evin zaman çizgisinde buluşuyor.",
      secretEn: "Doomsday protocol online: all timelines converge inside the midnight house tonight.",
      effect: "glitch",
    },
  },
  {
    id: "dune",
    nameTr: "Dune: Arrakis",
    nameEn: "Dune: Arrakis",
    taglineTr: "Çift güneş ufku, epik hanedan serifleri & baharat tozu",
    taglineEn: "Twin suns, noble house serifs & drifting spice dust",
    badgeLabel: "ARRAKIS",
    category: "cinema",
    swatches: ["#120C07", "#DF9A3E", "#F5DEC4"],
    previewImage: "/themes/dune.png",
    fontFamilyPreview: "var(--font-theme-epic), Georgia, serif",
    keywords: ["dune", "arrakis", "col", "kum", "spice", "baharat", "paul", "atreides"],
    easterEgg: {
      icon: "☀",
      labelTr: "Kum Solucanı Sinyali",
      labelEn: "Thumper Signal",
      secretTr: "KP baharat gibidir — ritimsiz yürü ki rulette kasayı yakalama şansın artsın.",
      secretEn: "KP flows like spice — walk without rhythm and stay lucky at the tables.",
      effect: "burst",
    },
  },
  {
    id: "lotr",
    nameTr: "Yüzüklerin Efendisi",
    nameEn: "Lord of the Rings",
    taglineTr: "Orta Dünya dağları, Tek Yüzük yazıtı & efsanevi serifler",
    taglineEn: "Middle-earth peaks, One Ring script & legendary serifs",
    badgeLabel: "MIDDLE-EARTH",
    category: "cinema",
    swatches: ["#0C0906", "#E5A93C", "#8C3B1A"],
    previewImage: "/themes/lotr.png",
    fontFamilyPreview: "var(--font-theme-epic), Georgia, serif",
    keywords: ["lotr", "yuzuk", "yuzuklerin", "ring", "mordor", "gandalf", "orta dunya"],
    easterEgg: {
      icon: "◎",
      labelTr: "Tek Yüzük Yazıtı",
      labelEn: "Script of the One Ring",
      secretTr: "İkinci kahvaltı 06:00'da kuruluyor — sabahçı ödülüne göz dikenler şimdiden kahveyi demlesin.",
      secretEn: "Second breakfast at 06:00 — only the Fellowship of Night Owls makes it there.",
      effect: "ring",
    },
  },
  {
    id: "arcade",
    nameTr: "80s Synthwave Arcade",
    nameEn: "80s Synthwave Arcade",
    taglineTr: "Retrowave güneş, lazer ızgarası & 80'ler arcade fontu",
    taglineEn: "Retrowave sun, neon grid & 80s arcade display type",
    badgeLabel: "ARCADE ’84",
    category: "retro",
    swatches: ["#090616", "#FF2E93", "#22D3EE"],
    previewImage: "/themes/arcade.png",
    fontFamilyPreview: "var(--font-theme-arcade), sans-serif",
    keywords: ["arcade", "synthwave", "80ler", "80s", "retro", "neon", "outrun", "atari"],
    easterEgg: {
      icon: "◈",
      labelTr: "Gizli Jeton Yuvası",
      labelEn: "Insert Coin Slot",
      secretTr: "INSERT COIN: Canlı Masa'da 50x Yılbaşı Çarkıfelek turunu açmak için 10 KP bile yeter.",
      secretEn: "INSERT COIN: just 10 KP unlocks the 50x New Year Wheel on the live stage.",
      effect: "coin",
    },
  },
  {
    id: "pixel",
    nameTr: "8-Bit Pixel Night",
    nameEn: "8-Bit Pixel Night",
    taglineTr: "Gerçek 8-bit piksel yazı tipi, kartuş gölgeler & piksel şehir",
    taglineEn: "Authentic 8-bit pixel fonts, cartridge shadows & city skyline",
    badgeLabel: "8-BIT",
    category: "retro",
    swatches: ["#0D1021", "#38BDF8", "#FACC15"],
    previewImage: "/themes/pixel.png",
    fontFamilyPreview: "var(--font-theme-pixel), var(--font-theme-pixel-sans), monospace",
    keywords: ["pixel", "piksel", "8bit", "8-bit", "kartus", "nintendo", "atari"],
    easterEgg: {
      icon: "👾",
      labelTr: "Gizli 1-UP Mantarı",
      labelEn: "Hidden 1-UP Cartridge",
      secretTr: "+1UP! Kartuşa üfledin: Gizli Görevler'de yakalanırsan puan gider ama avcı olup +150 KP kapabilirsin.",
      secretEn: "+1UP! Blow on the cartridge: dodge busts or catch agents in Secret Missions for +150 KP.",
      effect: "coin",
    },
  },
  {
    id: "matrix",
    nameTr: "The Matrix",
    nameEn: "The Matrix",
    taglineTr: "Fosfor yeşil dijital yağmur & baştan aşağı terminal fontu",
    taglineEn: "Phosphor green digital rain & full terminal monospace",
    badgeLabel: "MATRIX",
    category: "cinema",
    swatches: ["#040A05", "#00E664", "#15803D"],
    fontFamilyPreview: "var(--font-mono-code), monospace",
    keywords: ["matrix", "neo", "kod", "hacker", "terminal"],
    easterEgg: {
      icon: "⌘",
      labelTr: "Beyaz Tavşan Düğümü",
      labelEn: "White Rabbit Node",
      secretTr: "Kırmızı hap mı mavi hap mı? Asıl soru 03:00'te KP liderinin kim olacağı.",
      secretEn: "Wake up, Neo… follow the white rabbit straight to the 03:00 KP leaderboard.",
      effect: "matrix",
    },
  },
  {
    id: "cyberpunk",
    nameTr: "Night City 2077",
    nameEn: "Night City 2077",
    taglineTr: "Yağmurlu siber şehir, elektrik sarısı HUD & köşeli çizgiler",
    taglineEn: "Rainy megacity skyline, electric yellow HUD & sharp cuts",
    badgeLabel: "NIGHT CITY",
    category: "retro",
    swatches: ["#0A0912", "#FCEE0A", "#FF2A6D"],
    previewImage: "/themes/cyberpunk.png",
    fontFamilyPreview: "var(--font-theme-scifi), sans-serif",
    keywords: ["cyberpunk", "2077", "night city", "siber", "cyber", "sari"],
    easterEgg: {
      icon: "⚡",
      labelTr: "Siber Kiosk Çipi",
      labelEn: "Blackwall Shard",
      secretTr: "Samurai protokolü devrede: DJ istek panosuna bırakılan en yüksek oylu parçalar seti ateşler.",
      secretEn: "Wake the house up, samurai — top-voted tracks in the DJ board guide the booth.",
      effect: "glitch",
    },
  },
  {
    id: "gotham",
    nameTr: "Gotham Noir",
    nameEn: "Gotham Noir",
    taglineTr: "Art-Deco çatılar, kehribar projektör & gotik başlıklar",
    taglineEn: "Art-Deco rooftops, amber searchlight & gothic display",
    badgeLabel: "GOTHAM",
    category: "cinema",
    swatches: ["#070A10", "#D4A24C", "#64748B"],
    previewImage: "/themes/gotham.png",
    fontFamilyPreview: "var(--font-theme-epic), Georgia, serif",
    keywords: ["gotham", "batman", "bruce", "dc", "projektor", "kara sovalye"],
    easterEgg: {
      icon: "🦇",
      labelTr: "Çatı Projektörü",
      labelEn: "Rooftop Signal",
      secretTr: "Projektör yandı: parti gecesi ajanları ortaya çıkaran dedektifler +150 KP ödül alır.",
      secretEn: "Signal lit: detectives who bust undercover agents earn +150 KP.",
      effect: "bat",
    },
  },
  {
    id: "stranger",
    nameTr: "Upside Down",
    nameEn: "Upside Down",
    taglineTr: "Kızıl fırtına ormanı, gerilim serifi & süzülen karanlık sporlar",
    taglineEn: "Crimson lightning woods, retro horror serifs & ash spores",
    badgeLabel: "HAWKINS",
    category: "cinema",
    swatches: ["#09050B", "#E50914", "#7C3AED"],
    previewImage: "/themes/stranger.png",
    fontFamilyPreview: "var(--font-theme-epic), Georgia, serif",
    keywords: ["stranger", "upside", "hawkins", "vecna", "kizil firtina"],
    easterEgg: {
      icon: "✧",
      labelTr: "Hawkins Geçidi",
      labelEn: "Hawkins Rift",
      secretTr: "Noel ışıkları titredi — saatin ters döndüğü anda Yeni Yıl Mesajını kontrol etmeyi unutma.",
      secretEn: "The string lights flickered — don't forget to check your sealed 2027 message.",
      effect: "glitch",
    },
  },
  {
    id: "winter",
    nameTr: "Alpine Midnight",
    nameEn: "Alpine Midnight",
    taglineTr: "Yılbaşı çam gecesi, şampanya havai fişekleri & kar yağışı",
    taglineEn: "Alpine midnight pines, champagne fireworks & snowfall",
    badgeLabel: "ALPINE ’27",
    category: "holiday",
    swatches: ["#071112", "#E2C178", "#E6F4F1"],
    previewImage: "/themes/winter.png",
    fontFamilyPreview: "var(--font-serif-display), Georgia, serif",
    keywords: ["winter", "kar", "yilbasi", "champagne", "sampanya", "alpine", "kis", "christmas"],
    easterEgg: {
      icon: "❄",
      labelTr: "İlk Kar Kristali",
      labelEn: "Midnight Snowflake",
      secretTr: "Şampanya soğuyor — 00:00 geri sayımı sıfırlandığında tüm ekranlarda yılbaşı kutlaması açılır.",
      secretEn: "Champagne is chilling — midnight fireworks fire across every connected screen at 00:00.",
      effect: "snow",
    },
  },
  {
    id: "vapor",
    nameTr: "Tokyo After-Hours",
    nameEn: "Tokyo After-Hours",
    taglineTr: "Yağmurlu Tokyo sokağı, sakura pembesi & fener ışıkları",
    taglineEn: "Rainy Tokyo alley, sakura pink glow & warm lantern bokeh",
    badgeLabel: "TOKYO",
    category: "holiday",
    swatches: ["#0F0914", "#FF6FA8", "#F59E0B"],
    previewImage: "/themes/vapor.png",
    fontFamilyPreview: "var(--font-sans-body), sans-serif",
    keywords: ["tokyo", "vapor", "japan", "sakura", "yagmur", "bokeh", "japonya", "after hours"],
    easterEgg: {
      icon: "🏮",
      labelTr: "Sakura Feneri",
      labelEn: "Lantern Charm",
      secretTr: "Gece yağmuru altında gizli dilek: her tema arka plandan başka bir gizli iz saklar.",
      secretEn: "Midnight lantern wish: every theme hides its own secret relic around the site.",
      effect: "burst",
    },
  },
];

export function getThemeById(id: string | null | undefined): ThemeDefinition {
  return THEMES_2026.find((t) => t.id === id) || THEMES_2026[0];
}
