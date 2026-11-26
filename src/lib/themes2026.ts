export type ThemeId =
  | "obsidian"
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

export interface ThemeDefinition {
  id: ThemeId;
  nameTr: string;
  nameEn: string;
  taglineTr: string;
  taglineEn: string;
  badgeLabel: string;
  category: ThemeCategory;
  swatches: [string, string, string];
  previewImage?: string;
  fontFamilyPreview: string;
  keywords: string[];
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
  },
];

export function getThemeById(id: string | null | undefined): ThemeDefinition {
  return THEMES_2026.find((t) => t.id === id) || THEMES_2026[0];
}
