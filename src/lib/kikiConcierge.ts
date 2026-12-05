import { THEMES_2026, ThemeId } from "@/lib/themes2026";

export interface ConciergeContext {
  language: "tr" | "en";
  isAuthenticated: boolean;
  isAdmin: boolean;
  enrolled: boolean | null;
  totalAmount?: number | null;
  ticketStatus?: string | null;
  enrolledCount?: number;
  eventTitles?: string[];
  gamesPrizeTitle?: string;
  currentThemeId?: ThemeId;
  currentThemeName?: string;
  lastIntent?: string | null;
  turnIndex?: number;
}

export type ConciergeThemeAction =
  | { type: "open_picker" }
  | { type: "set_theme"; themeId: ThemeId }
  | { type: "toggle_bg"; enabled: boolean };

export interface ConciergeReply {
  intentId: string;
  text: string;
  links?: { label: string; href: string }[];
  themeAction?: ConciergeThemeAction;
  followUps?: string[];
}

export const QUICK_PROMPTS_TR = [
  "Başka tema nasıl seçebilirim?",
  "Site nasıl işliyor?",
  "Ne kadar ödeyeceğim?",
  "Oyunlar & Büyük Ödül ne?",
  "Kaç gün kaldı?",
];

export const QUICK_PROMPTS_EN = [
  "How do I switch themes?",
  "How does the site work?",
  "How much will I pay?",
  "What are Games & Grand Prize?",
  "How many days left?",
];

const STOP_WORDS = new Set([
  "baska",
  "nasil",
  "nedir",
  "ne",
  "nerede",
  "nereye",
  "daha",
  "bir",
  "cok",
  "acaba",
  "lutfen",
  "ya",
  "mi",
  "mu",
  "misin",
  "musun",
  "yapabilirim",
  "edebilirim",
  "secebilirim",
  "degistirebilirim",
  "gecebilirim",
  "gorebilirim",
  "olur",
  "var",
  "yok",
  "icin",
  "ile",
  "bu",
  "su",
  "ben",
  "sen",
  "biz",
  "ve",
  "veya",
  "ama",
  "peki",
  "olan",
  "seyler",
  "how",
  "what",
  "where",
  "when",
  "can",
  "could",
  "would",
  "the",
  "for",
  "with",
  "another",
  "other",
  "some",
  "this",
  "that",
  "are",
  "is",
  "do",
  "you",
]);

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[a.length];
}

function matchDomainToken(
  tokens: string[],
  keyword: string,
  allowSubstring: boolean
): boolean {
  const normKw = normalizeText(keyword);
  if (!normKw) return false;
  return tokens.some((tok) => {
    if (tok === normKw) return true;
    if (allowSubstring && normKw.length >= 4 && tok.startsWith(normKw)) {
      return true;
    }
    // Only allow 1-typo tolerance on domain nouns length >= 6
    if (
      allowSubstring &&
      normKw.length >= 6 &&
      tok.length >= 6 &&
      levenshtein(tok, normKw) <= 1
    ) {
      return true;
    }
    return false;
  });
}

function pickVariant<T>(arr: T[], turnIndex = 0): T {
  return arr[Math.abs(turnIndex) % arr.length];
}

function pickDifferentRandomTheme(currentId?: ThemeId) {
  const pool = THEMES_2026.filter(
    (t) => t.id !== currentId && t.id !== "obsidian"
  );
  return pool[Math.floor(Math.random() * pool.length)] || THEMES_2026[1];
}

function handleThemeActions(
  normalized: string,
  tokens: string[],
  ctx: ConciergeContext
): ConciergeReply | null {
  const tr = ctx.language === "tr";

  const wantsOff =
    normalized.includes("arka plani kapat") ||
    normalized.includes("arka plan kapat") ||
    normalized.includes("arkaplani kapat") ||
    normalized.includes("efekti kapat") ||
    normalized.includes("temayi kapat") ||
    normalized.includes("sade siyah") ||
    normalized.includes("turn off background") ||
    normalized.includes("disable background") ||
    (ctx.lastIntent === "themes" &&
      (normalized.includes("nasil kapat") || normalized === "kapat"));

  if (wantsOff) {
    return {
      intentId: "themes",
      text: tr
        ? "Arka plan efektlerini kapattım ve sade editöryal siyaha geçtin. İstediğin an üst menüdeki palet ikonundan tekrar açabilirsin."
        : "Turned off animated backdrops — back to crisp editorial Noir. Re-enable anytime from the palette icon in the navbar.",
      themeAction: { type: "toggle_bg", enabled: false },
      followUps: tr
        ? ["Temaları göster", "Rastgele tema seç"]
        : ["Browse all themes", "Pick a random theme"],
    };
  }

  // Random / "begenmedim baska yap" requests
  const asksRandomTheme =
    normalized.includes("rastgele tema") ||
    normalized.includes("surpriz tema") ||
    normalized.includes("random theme") ||
    normalized.includes("baska tema yap") ||
    normalized.includes("tema degistir") ||
    (ctx.lastIntent === "themes" &&
      (normalized.includes("begenmedim") ||
        normalized.includes("degistir") ||
        normalized.includes("baska yap") ||
        normalized.includes("surpriz")));

  if (
    asksRandomTheme &&
    !normalized.includes("nasil") &&
    !normalized.includes("how")
  ) {
    const next = pickDifferentRandomTheme(ctx.currentThemeId);
    const label = tr ? next.nameTr : next.nameEn;
    return {
      intentId: "themes",
      text: tr
        ? `Atmosferi **${label}** yaptım! (${next.taglineTr}). Beğenmezsen başka bir tane deneyebilir veya sade siyaha dönebilirsin.`
        : `Flipped your universe to **${label}**! (${next.taglineEn}). Try another or go back to Noir anytime.`,
      themeAction: { type: "set_theme", themeId: next.id },
      followUps: tr
        ? ["Bunu da değiştir", "Arka planı kapat", "Tema Stüdyosunu aç"]
        : ["Try another", "Turn off background", "Open Theme Studio"],
    };
  }

  // Direct mention of any specific theme name/keyword
  for (const theme of THEMES_2026) {
    const matched = theme.keywords.some((kw) => {
      const nkw = normalizeText(kw);
      return nkw.includes(" ")
        ? normalized.includes(nkw)
        : matchDomainToken(tokens, nkw, nkw.length >= 5);
    });
    if (matched) {
      const label = tr ? theme.nameTr : theme.nameEn;
      return {
        intentId: "themes",
        text: tr
          ? `Tamamdır, tüm siteyi **${label}** evrenine çevirdim — arka plan, yazı tipi ve kartlar güncellendi.`
          : `Done! Transformed the whole site into **${label}** — backdrop, typography, and cards updated.`,
        themeAction: { type: "set_theme", themeId: theme.id },
        followUps: tr
          ? ["Başka tema nasıl seçebilirim?", "Arka planı kapat"]
          : ["How do I pick another theme?", "Turn off background"],
      };
    }
  }

  return null;
}

function getCountdownText(tr: boolean): string {
  const target = new Date("2026-12-31T20:00:00+03:00").getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  if (diff <= 0) {
    return tr
      ? "Kapılar çoktan açıldı — parti gecesinin içindeyiz!"
      : "Doors are already open — the night is live!";
  }
  return tr
    ? `**31 Aralık 2026 → 2027** kapı açılışına (20:00) tam **${days} gün ${hours} saat** kaldı.`
    : `Exactly **${days} days and ${hours} hours** left until doors open on **Dec 31, 2026 → 2027 (20:00)**.`;
}

interface IntentRule {
  id: string;
  phrases: string[];
  strongWords: string[];
  helperWords?: string[];
  respond: (ctx: ConciergeContext) => Omit<ConciergeReply, "intentId">;
}

const INTENTS: IntentRule[] = [
  {
    id: "themes",
    phrases: [
      "baska tema",
      "tema sec",
      "tema nasil",
      "temalar neler",
      "arka plan",
      "yazi tipi",
      "gorunum degis",
      "theme picker",
      "switch theme",
      "change theme",
    ],
    strongWords: [
      "tema",
      "temalar",
      "temalari",
      "temayi",
      "arkaplan",
      "tasarim",
      "font",
      "gorunum",
      "theme",
      "themes",
      "wallpaper",
      "backdrop",
      "palet",
    ],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? `Üst menünün sağındaki **palet ikonuna** tıklayarak **12 hazır evren** (Avengers Doomsday, Dune, Yüzüklerin Efendisi, Arcade, Pixel, Matrix, Cyberpunk, Gotham, Upside Down, Alpine, Tokyo ve Noir) arasından seçim yapabilir ya da arka planı tek tuşla kapatabilirsin.\nİstersen hemen alttaki **Tema Stüdyosunu Aç** butonuna bas, ya da bana doğrudan *"Dune yap"* yaz!`
          : `Click the **palette icon** in the top-right navbar to browse **12 full-site themes** (Avengers Doomsday, Dune, LOTR, Arcade, Pixel, Matrix, Cyberpunk, Gotham, Stranger, Alpine, Tokyo, Noir) or toggle effects off.\nTap **Open Theme Studio** below or tell me *"Dune"* right here!`,
        themeAction: { type: "open_picker" },
        followUps: tr
          ? ["Avengers Doomsday yap", "Dune yap", "8-Bit Pixel yap", "Arka planı kapat"]
          : ["Switch to Doomsday", "Switch to Dune", "8-Bit Pixel", "Turn off background"],
      };
    },
  },
  {
    id: "greeting",
    phrases: ["merhaba", "selam", "naber", "nasilsin", "hi there", "good evening"],
    strongWords: ["selam", "merhaba", "slm", "mrb", "hello", "hey", "hi"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? pickVariant(
              [
                "Selam! Ben **kiki ’27** rehberi. Arkadaş grubumuzun yılbaşı evi planında tema değiştirmekten ortak hesap detaylarına kadar her konuda buradayım.",
                "Hoş geldin! Katılım, ortak ev hesabı, Gizli Görevler, İddia Borsası ya da yeni temalar hakkında ne merak ediyorsan sor.",
              ],
              ctx.turnIndex
            )
          : "Hey! I'm the **kiki ’27** local concierge. Ask about our friends’ NYE house plan, shared split, Secret Missions, Prediction Bourse, or switching themes.",
        followUps: tr ? QUICK_PROMPTS_TR.slice(0, 4) : QUICK_PROMPTS_EN.slice(0, 4),
      };
    },
  },
  {
    id: "countdown",
    phrases: ["kac gun kaldi", "ne zaman basliyor", "tarih ne", "saat kacta", "when is it"],
    strongWords: ["tarih", "geri sayim", "sayim", "kac gun", "countdown", "aralik"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text:
          getCountdownText(tr) +
          (tr
            ? " Ankara'daki yılbaşı evinde 20:00'dan sabaha kadar sürüyor."
            : " Starts at 20:00 in Ankara and runs till morning."),
        links: [{ label: tr ? "Programı Gör" : "View Lineup", href: "/lineup" }],
      };
    },
  },
  {
    id: "guest_count",
    phrases: ["kac kisi geliyor", "kimler geliyor", "liste kac kisi", "how many guests"],
    strongWords: ["kac kisi", "kimler", "katilimci", "guests", "misafir"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      const count = ctx.enrolledCount ?? 6;
      return {
        text: tr
          ? `Vitrinde şu an **${count} kişi** listede görünüyor. Sayı arttıkça ortak ev gideri ve paylaşımlı etkinliklerin kişi başı maliyeti düşüyor.`
          : `Public counter currently shows **${count} people** in. The more people join, the cheaper split-pool expenses become per person.`,
        links: [
          { label: tr ? "Listeye Yazıl" : "Join the List", href: "/enroll" },
          { label: tr ? "Duvara Bak" : "Party Wall", href: "/social" },
        ],
      };
    },
  },
  {
    id: "tour",
    phrases: [
      "site nasil",
      "nasil calisiyor",
      "nasil isliyor",
      "ne yapmaliyim",
      "nereden basla",
      "how does",
      "what to do",
      "kiki nedir",
    ],
    strongWords: ["rehber", "acikla", "anlat", "akis", "ozet", "overview", "tour", "basla"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "3 adımda **kiki ’27**:\n1) **Katılım**: Adını listeye yazdır; katılmak istersen isteğe bağlı Yılbaşı Hediye Çekilişi veya KP Büyük Ödül Havuzu’nu işaretle.\n2) **Parti Öncesi & Canlı Oyunlar**: Ana sayfadaki İlan Panosuna not as (**+30 KP**), **Oyunlar** bölümünde **1.000 KP** ile İddia Borsası, Gizli Görevler ve Rulet/Blackjack oyna.\n3) **Katılım Kartım**: Gölbaşı ev konumu, Google Maps linki ve kapı QR kodun anında burada açılır."
          : "**kiki ’27** in 3 quick steps:\n1) **Join**: Put your name on the list and toggle any optional activities you want in on.\n2) **Pre-Party & Games**: Pin a note on the Home Bulletin Board (+30 KP), and play Secret Missions, Prediction Bourse & Live Casino under **Games**.\n3) **My Card**: View the Gölbaşı house map, QR pass, and dynamic stamps.",
        links: [
          { label: tr ? "Katılıma Geç" : "Go to Join", href: "/enroll" },
          { label: tr ? "Oyunlara Bak" : "Open Games", href: "/games" },
        ],
      };
    },
  },
  {
    id: "pricing",
    phrases: [
      "kac para",
      "ne kadar ode",
      "ucret ne",
      "fiyatlar ne",
      "how much",
      "ev ucreti",
      "ortak gider",
    ],
    strongWords: [
      "ucret",
      "para",
      "fiyat",
      "fiyatlar",
      "maliyet",
      "hesap",
      "tutar",
      "havuz",
      "split",
      "price",
      "cost",
      "money",
    ],
    helperWords: ["ode", "odeyecegim"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      const personal =
        ctx.totalAmount !== null &&
        ctx.totalAmount !== undefined &&
        ctx.totalAmount > 0
          ? tr
            ? ` Senin seçtiğin isteğe bağlı havuz toplamı **${ctx.totalAmount.toLocaleString()} ₺**.`
            : ` Your selected optional pools total **${ctx.totalAmount.toLocaleString()} TRY**.`
          : "";
      return {
        text: tr
          ? `Ev buluşması ve katılım için sitede herhangi bir ücret yok — doğrudan listeye adını yazdırman yeterli! Yalnızca katılmak isteyenler için **Yılbaşı Hediye Çekilişi (500 ₺)** ve **KP Oyunları Büyük Ödül Havuzu (200 ₺)** isteğe bağlı seçimlerdir; katılmadan da tüm oyunları oynayabilirsin.${personal}`
          : `There is zero house or ticket fee on the site — just put your name down! Only the **Gift Exchange (500 ₺)** and **KP Grand Prize Pool (200 ₺)** are optional choices if you want in.${personal}`,
        links: [
          { label: tr ? "Katılım Seçimlerim" : "Open Join", href: "/enroll" },
          { label: tr ? "Katılım Kartım" : "My Card", href: "/ticket" },
        ],
      };
    },
  },
  {
    id: "payment",
    phrases: ["nereye ode", "odeme nasil", "onay ne zaman", "iban nerede"],
    strongWords: ["iban", "odeme", "dekont", "aktivasyon", "payment", "pending", "fast"],
    helperWords: ["onay"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Katılımını onayladığında anında **ONAYLANDI ✓** olursun ve Gölbaşı ev konumu **Katılım Kartım** ekranında açılır. Yalnızca isteğe bağlı hediye çekilişi veya ödül havuzunu seçtiysen IBAN bilgisini orada görebilirsin."
          : "Confirming puts you on the list immediately and unlocks the Gölbaşı house map on **My Card**. IBAN details only appear if you opted into an optional gift or prize pool.",
        links: [{ label: tr ? "Katılım Kartım" : "Open My Card", href: "/ticket" }],
      };
    },
  },
  {
    id: "ticket_qr",
    phrases: ["qr kod", "giris karti", "kapi kontrol", "muhurler ne"],
    strongWords: ["qr", "bilet", "biletim", "kart", "pass", "ticket", "muhur", "muhurler", "damga", "stamp", "bodyguard"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      const statusText = ctx.ticketStatus
        ? tr
          ? ` Mevcut durumun: **${ctx.ticketStatus}**.`
          : ` Status: **${ctx.ticketStatus}**.`
        : "";
      return {
        text: tr
          ? `Yılbaşı tasarımlı özel QR kartın **Katılım Kartım** sayfasında. Büyütüp *Şampanya*, *Kızıl Gece* veya *Klasik* mod seçebilirsin. Katıldığın her etkinlik ve görev kartına otomatik damgalanır.${statusText}`
          : `Your festive New Year QR card lives under **My Card**. Tap to enlarge and toggle *Champagne*, *Crimson*, or *Classic* mode. Your joined events & missions stamp dynamically onto it.${statusText}`,
        links: [{ label: tr ? "Katılım Kartımı Aç" : "Open My Card", href: "/ticket" }],
      };
    },
  },
  {
    id: "venue_address",
    phrases: ["nerede yapiliyor", "acik adres", "ev nerede"],
    strongWords: ["adres", "mekan", "konum", "address", "venue", "location", "harita"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Yılbaşı gecesi **31 Aralık 2026 → 2027**'de Ankara'da tutacağımız evde buluşuyoruz. Gizlilik için açık adres ve Google Maps konumu onaylanan arkadaşların **Katılım Kartım** ekranında açılır."
          : "We're celebrating **Dec 31, 2026 → 2027** at our house in Ankara. For privacy, the street address & map link unlock on **My Card** once confirmed.",
        links: [{ label: tr ? "Katılım Kartıma Bak" : "Check My Card", href: "/ticket" }],
      };
    },
  },
  {
    id: "games_general",
    phrases: ["oyunlar ne", "buyuk odul", "kp nedir", "kiki puan"],
    strongWords: ["oyun", "oyunlar", "kp", "puan", "odul", "lider", "leaderboard", "game", "games", "prize", "rulet", "blackjack", "cark", "casino"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      const prize = ctx.gamesPrizeTitle ? ` (**${ctx.gamesPrizeTitle}**)` : "";
      return {
        text: tr
          ? `**Oyunlar** alanında herkes **1.000 KP** ile başlar. Puanları **Gizli Görevler**, **İddia Borsası** ve salondaki TV'de canlı büyüyen **Canlı Masa (Rulet · Blackjack · Çarkıfelek 50x)** oyunlarıyla katlarsın. Gece **03:00** lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor${prize}!`
          : `Everyone starts with **1,000 KP** in **Games**. Stack points via **House Missions**, **Prediction Bourse**, and the TV-synced **Live Casino (Roulette · Blackjack · Holiday Wheel)**. Whoever leads at **03:00** wins the Grand Prize & Championship Trophy${prize}!`,
        links: [
          { label: tr ? "Oyunlara Gir" : "Enter Games Hub", href: "/games" },
          { label: tr ? "Canlı Masa" : "Live Casino", href: "/games?tab=casino" },
        ],
        followUps: tr
          ? ["Canlı masa nasıl çalışır?", "Gizli görevler nasıl işler?", "İddia borsası nedir?"]
          : ["How does Live Casino work?", "How do Secret Missions work?", "What is Prediction Bourse?"],
      };
    },
  },
  {
    id: "missions",
    phrases: ["gizli gorev", "busted ne", "gorev oner", "gorevler nasil"],
    strongWords: ["gorev", "gorevler", "mission", "missions", "busted", "ifsala", "yakala", "pas"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "**Gizli Görevler**: Parti öncesi ısınma görevleri hemen açık; yılbaşı gecesi rastgele hedefli gizli görevler aktifleşir. Max **2 pas** hakkın var. Birinin görev yaptığını çakarsan **İfşala (Busted)** basıp **+150 KP** alırsın (yanlış ihbar -30 KP). Yeni görev önermek +50 KP kazandırır."
          : "**House Missions**: Pre-party warmups are live now; party-night secret missions target random guests on Dec 31. Max **2 skips**. Catch someone doing a mission? Hit **Bust** for **+150 KP** (false callout -30 KP). Approved mission ideas earn **+50 KP**.",
        links: [{ label: tr ? "Görevlerimi Gör" : "View My Missions", href: "/games" }],
      };
    },
  },
  {
    id: "predictions",
    phrases: ["iddia borsasi", "oranlar nasil", "bahis nasil"],
    strongWords: ["iddia", "borsa", "borsasi", "bahis", "tahmin", "prediction", "bet", "odds", "kulis"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "**KIKI İddia Borsası** gerçek para değil **KP** ile oynanan havuz tahmin piyasasıdır. Seçeneğine KP yatır, kulis yorumu bırak; admin sonucu açıkladığında kazananlar havuzu oranlarına göre bölüşür."
          : "**KIKI Prediction Bourse** is a pari-mutuel KP market (no real cash). Stake KP, drop kulis comments, and split the pool when admin settles the outcome.",
        links: [{ label: tr ? "Piyasaya Gir" : "Open Bourse", href: "/games" }],
      };
    },
  },
  {
    id: "lineup_dj",
    phrases: ["program ne", "sarki ekle", "dj kabini", "hangi etkinlikler"],
    strongWords: ["program", "lineup", "etkinlik", "etkinlikler", "dj", "sarki", "muzik", "rap", "song"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      const list =
        ctx.eventTitles && ctx.eventTitles.length > 0
          ? tr
            ? `\nŞu anki programda: ${ctx.eventTitles.slice(0, 5).join(", ")}.`
            : `\nCurrent lineup: ${ctx.eventTitles.slice(0, 5).join(", ")}.`
          : "";
      return {
        text: tr
          ? `Saat saat akış ve herkesin oy verebildiği **DJ Kabini Sırası** hemen **Program & DJ** bölümünde. İstediğin parçayı şimdiden sıraya atabilirsin.${list}`
          : `Night schedule and upvotable **DJ Booth Queue** live in **Lineup & DJ**. Add tracks to the deck anytime.${list}`,
        links: [{ label: tr ? "Program & DJ Kabini" : "Lineup & DJ Queue", href: "/lineup" }],
      };
    },
  },
  {
    id: "food_drinks",
    phrases: ["yemek var mi", "icecek var mi", "alkol getir", "kahvalti"],
    strongWords: ["yemek", "icecek", "alkol", "dinner", "drink", "drinks", "kahvalti", "ac", "menu"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Bu sene sahne stresi yok — akşam yemeği, atıştırmalıklar ve içecek organizasyonu **Kayıt Ol** ve **Program** sayfalarından seçiliyor. Ekstra bir şey getirmek istersen **İhtiyaç Listesi**ne yazabilirsin."
          : "No performances this year — dinner, drinks, and night bites are organized right inside **Enroll** and **Lineup**. Bringing extra bottles or snacks? Add them to **Bring & Logistics**.",
        links: [
          { label: tr ? "Etkinlikleri Gör" : "See Lineup", href: "/lineup" },
          { label: tr ? "İhtiyaç Listesi" : "Bring & Logistics", href: "/playground?tab=logistics" },
        ],
      };
    },
  },
  {
    id: "dress_code",
    phrases: ["ne giyeyim", "dress code", "kiyafet ne"],
    strongWords: ["kiyafet", "giy", "giyeyim", "kombin", "dress", "outfit"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Resmi bir üniforma yok ama ev sabaha kadar açık — şık rahat (*after-hours* kulüp havası) her zaman kazanır. Kombini karar verince **Parti Duvarı**na Polaroid atmayı unutma!"
          : "No strict uniform, though *midnight after-hours* club style fits the room best. Once locked in, drop a fit check Polaroid on the **Party Wall**!",
        links: [{ label: tr ? "Parti Duvarı" : "Party Wall", href: "/social" }],
      };
    },
  },
  {
    id: "social_board",
    phrases: ["ilan panosu", "fotograf paylas", "parti duvari"],
    strongWords: ["pano", "panosu", "duvar", "foto", "fotograf", "polaroid", "yorum", "social", "board", "not"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Ana sayfadaki **İlan Panosu**na not iğneleyip masaüstünde sürükleyebilirsin (ilk notun **+30 KP** kazandırır). Fotoğraflı paylaşımlar ve etiket sohbetleri ise **Parti Duvarı**nda."
          : "Pin draggable notes on the home **Bulletin Board** (+30 KP for your first note!). For Polaroid photo posts & mentions, open the **Party Wall**.",
        links: [
          { label: tr ? "İlan Panosu" : "Bulletin Board", href: "/" },
          { label: tr ? "Parti Duvarı" : "Party Wall", href: "/social" },
        ],
      };
    },
  },
  {
    id: "playground",
    phrases: ["gizli hediye", "secret santa", "arac paylasim"],
    strongWords: ["santa", "cekilis", "hediye", "anket", "anketler", "carpool", "araba", "playground"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "**Etkinlik Masası** içinde **Secret Santa** hediye notları (çekiliş gece canlı yapılıyor!), **Anketler & Ödüller** ve **Yol Paylaşımı** var."
          : "Our **Playground** holds **Secret Santa** gift hints (drawn live at the party!), **Live Polls & Party Awards**, and **Carpool Rides**.",
        links: [{ label: tr ? "Etkinlik Masasını Aç" : "Open Playground", href: "/playground" }],
      };
    },
  },
  {
    id: "fortune",
    phrases: ["yeni yil mesaj", "2027 mesaj", "sans mesaji", "falim ne"],
    strongWords: ["mesajim", "fal", "zarf", "sans", "fortune", "kader", "niyet"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Sana özel mühürlenmiş **2027 Yeni Yıl Mesajın** seni bekliyor! Beğenmezsen evrene itiraz edip zarfı değiştirmen için tam **1 hak** tanıyoruz."
          : "Your sealed **2027 New Year Message** is waiting! Didn't vibe with the first pull? You get **one cheeky reroll**.",
        links: [{ label: tr ? "2027 Mesajımı Gör" : "See My 2027 Message", href: "/fortune" }],
      };
    },
  },
  {
    id: "live_screen",
    phrases: ["canli ekran", "tv ekrani", "parti ekrani"],
    strongWords: ["canli", "tv", "ekran", "projektor", "live", "screen"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "**Canlı TV Ekranı**, parti gecesi salondaki TV veya projektöre yansıtılan tam ekran paneldir: geri sayım, check-in, etkinlikler, DJ sırası, fotoğraflar, pano notları ve **Canlı Masa (Rulet/Blackjack/Çarkıfelek)** burada oynanır."
          : "The **Live TV Screen** is the room projector dashboard for Dec 31: countdown, check-ins, timetable, DJ deck, photos, notes, and the **Live Casino**.",
        links: [{ label: tr ? "Canlı TV Ekranını Aç" : "Launch Live Screen", href: "/live-screen" }],
      };
    },
  },
  {
    id: "archive_2025",
    phrases: ["gecen yil", "2025 arsiv", "eski hesap", "gecen sene"],
    strongWords: ["2025", "arsiv", "gecmis", "archive", "legacy", "birlestir"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Geçen yılki tüm anılar ve performanslar **2025 Arşivi**nde duruyor. Bu yıl herkes **Yeni Hesap Oluştur** diyerek sıfırdan kendi **kiki ’27** hesabını açıyor (aynı mail ve telefonla açabilirsin)."
          : "All 2025 memories & performances live safely in the **2025 Archive**. Everyone creates a fresh **kiki ’27** account via **Create Account** using their email or phone.",
        links: [
          { label: tr ? "2025 Arşivi" : "2025 Archive", href: "/2025" },
          { label: tr ? "Yeni Hesap Aç" : "Create Account", href: "/register" },
        ],
      };
    },
  },
  {
    id: "admin_help",
    phrases: ["admin panel", "yonetici giris"],
    strongWords: ["admin", "yonetici", "etkinlik ekle", "bilet onayla"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? ctx.isAdmin
            ? "Admin yetkin açık — **Admin Paneli** üzerinden etkinlikleri, ev fiyatını, IBAN'ı, bilet onaylarını (**ACTIVATED**) ve Oyunlar/Büyük Ödülü yönetebilirsin."
            : "Yönetim araçları sadece organizatör hesaplarına açık **Admin Paneli**ndedir."
          : ctx.isAdmin
          ? "You're an admin — open **Admin Room** for event builder, pricing, IBAN, ticket activations, and Games manager."
          : "Organizer tools live inside the admin-only **Admin Room**.",
        links: ctx.isAdmin ? [{ label: tr ? "Admin Paneli" : "Admin Room", href: "/admin" }] : undefined,
      };
    },
  },
  {
    id: "bot_meta",
    phrases: ["yapay zeka misin", "kim yapti", "ucretli mi", "api kullaniyor"],
    strongWords: ["llm", "yapay", "api", "maliyet", "bot", "robot", "sen kimsin"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "Harici AI API'si kullanmayan, tarayıcının içinde çalışan hızlı bir rehber motoruyum — sıfır maliyet, sıfır gecikme! Doğrudan tema değiştirir, canlı hesabını ve program başlıklarını okuyabilirim."
          : "I'm a zero-cost local concierge running right inside your browser — no external AI API bills, instant answers, and direct theme switching!",
        followUps: tr ? QUICK_PROMPTS_TR.slice(0, 3) : QUICK_PROMPTS_EN.slice(0, 3),
      };
    },
  },
  {
    id: "thanks",
    phrases: ["tesekkur ederim", "cok sagol", "eline saglik"],
    strongWords: ["tesekkur", "tesekkurler", "sagol", "eyvallah", "super", "harika", "thanks", "thank"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? pickVariant(
              [
                "Rica ederim! Yılbaşı gecesi için aklına başka bir şey takılırsa buradayım.",
                "Ne demek — iyi eğlenceler! İstediğin an yeni tema deneyebilir ya da **Oyunlar** tarafında puan kasabilirsin.",
              ],
              ctx.turnIndex
            )
          : "Anytime! Ping me whenever you need help or want to flip themes.",
      };
    },
  },
  {
    id: "bored",
    phrases: ["canim sikildi", "ne yapsam"],
    strongWords: ["sikildim", "bored", "eglence"],
    respond: (ctx) => {
      const tr = ctx.language === "tr";
      return {
        text: tr
          ? "3 hızlı hamle öneriyorum: Ana sayfadaki panoya gizli bir not bırak (**+30 KP**), İddia Borsasında bir tahmine KP bas ya da temayı *80s Arcade*'e çevir!"
          : "Try three quick moves: pin a cheeky note on the **Bulletin Board** (+30 KP), bet on the **Prediction Bourse**, or flip the theme to *80s Arcade*!",
        links: [
          { label: tr ? "İddia Borsası" : "Open Games", href: "/games" },
        ],
        followUps: tr
          ? ["80s Arcade yap", "Rastgele tema seç"]
          : ["Switch to Arcade", "Random theme"],
      };
    },
  },
];

export function askKikiConcierge(
  query: string,
  ctx: ConciergeContext
): ConciergeReply {
  const tr = ctx.language === "tr";
  const normalized = normalizeText(query);
  if (!normalized) {
    return {
      intentId: "empty",
      text: tr
        ? "Bir soru yaz veya alttaki başlıklardan birini seç."
        : "Ask a question or pick one of the quick prompts below.",
      followUps: tr ? QUICK_PROMPTS_TR : QUICK_PROMPTS_EN,
    };
  }

  const allTokens = normalized.split(" ").filter(Boolean);
  const meaningfulTokens = allTokens.filter((t) => !STOP_WORDS.has(t));

  // 1) Explicit theme commands & direct universe names
  const themeCommand = handleThemeActions(normalized, meaningfulTokens, ctx);
  if (themeCommand) return themeCommand;

  // 2) Conversational short follow-ups resolved against lastIntent
  if (ctx.lastIntent && allTokens.length <= 4) {
    if (
      (normalized.includes("nerede") || normalized.includes("where")) &&
      ctx.lastIntent !== "venue_address"
    ) {
      const prev = INTENTS.find((i) => i.id === ctx.lastIntent);
      if (prev) return { intentId: prev.id, ...prev.respond(ctx) };
    }
    if (normalized.includes("kac") && ctx.lastIntent === "tour") {
      const pricing = INTENTS.find((i) => i.id === "pricing")!;
      return { intentId: pricing.id, ...pricing.respond(ctx) };
    }
  }

  // 3) Weighted domain scoring (stop-words excluded)
  let bestIntent: IntentRule | null = null;
  let bestScore = 0;

  for (const intent of INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      const nPhrase = normalizeText(phrase);
      if (normalized.includes(nPhrase)) {
        score += 10;
      }
    }
    for (const w of intent.strongWords) {
      if (matchDomainToken(meaningfulTokens, w, true)) {
        score += 6;
      }
    }
    for (const hw of intent.helperWords || []) {
      if (matchDomainToken(allTokens, hw, false)) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  if (bestIntent && bestScore >= 4) {
    return { intentId: bestIntent.id, ...bestIntent.respond(ctx) };
  }

  return {
    intentId: "fallback",
    text: tr
      ? "Tam yakalayamadım ama bunlardan birine basabilirsin — ya da doğrudan *\"Dune yap\"*, *\"Kaç gün kaldı?\"*, *\"Ne kadar ödeyeceğim?\"* diye sorabilirsin:"
      : "Not 100% sure what you meant — tap one of these or try asking *\"Switch to Dune\"*, *\"How many days left?\"*, or *\"How much will I pay?\"*:",
    followUps: tr ? QUICK_PROMPTS_TR : QUICK_PROMPTS_EN,
  };
}
