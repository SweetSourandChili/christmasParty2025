export const HOUSE_2027_TOTAL_POOL = 25000;
export const HOUSE_2027_BASE_HEADCOUNT = 14;
export const HOUSE_2027_PER_PERSON = Math.ceil(
  HOUSE_2027_TOTAL_POOL / HOUSE_2027_BASE_HEADCOUNT
); // 1786 ₺

export const HOUSE_EXPENSE_NOTE_TR =
  "Gölbaşı’nda, Eymir doğu girişine 1 km mesafede tuttuğumuz yılbaşı evinde sabaha kadar hep beraberiz.";
export const HOUSE_EXPENSE_NOTE_EN =
  "Hanging out together till morning at our New Year’s house in Gölbaşı (1 km from Eymir East Gate).";

export function isKpPrizeEvent(ev: {
  category?: string | null;
  title?: string | null;
}): boolean {
  if (ev.category?.toUpperCase() === "GAME") return true;
  const title = (ev.title || "").toLocaleLowerCase("tr-TR");
  return title.includes("kiki puan") || /\bkp\b/.test(title);
}

export function formatTicketStatusLabel(
  status: string | null | undefined,
  language: "tr" | "en" = "tr"
): string {
  const norm = (status || "").toUpperCase();
  if (norm === "ACTIVATED" || norm === "PAYMENT_PENDING") {
    return language === "tr" ? "ONAYLANDI ✓" : "CONFIRMED ✓";
  }
  if (norm === "ENROLLED") {
    return language === "tr" ? "LİSTEDE ✓" : "ON THE LIST ✓";
  }
  return language === "tr" ? "KAYIT AÇIK" : "OPEN";
}

export interface StayTier {
  id: string;
  name: string;
  nameTr: string;
  description: string;
  descriptionTr: string;
  pricingMode: "FIXED" | "SPLIT";
  price: number;
  totalPool: number;
}

export const DEFAULT_STAY_TIERS: StayTier[] = [
  {
    id: "overnight",
    name: "New Year’s House · Gölbaşı",
    nameTr: "Yılbaşı Evi · Gölbaşı",
    description: HOUSE_EXPENSE_NOTE_EN,
    descriptionTr: HOUSE_EXPENSE_NOTE_TR,
    pricingMode: "FIXED",
    price: 0,
    totalPool: 0,
  },
];

export function parseStayTiers(json?: string | null): StayTier[] {
  if (!json) return DEFAULT_STAY_TIERS;
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item) => ({
        id: String(item.id || "overnight"),
        name: String(item.name || "Stay Tier"),
        nameTr: String(item.nameTr || item.name || "Konaklama"),
        description: String(item.description || ""),
        descriptionTr: String(item.descriptionTr || item.description || ""),
        pricingMode: item.pricingMode === "SPLIT" ? "SPLIT" : "FIXED",
        price: Number(item.price) || 0,
        totalPool: Number(item.totalPool) || 0,
      }));
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_STAY_TIERS;
}

export interface EventPriceLine {
  eventId: string;
  title: string;
  category: string;
  icon: string;
  pricingMode: string;
  amount: number;
  isTba: boolean;
  isMandatory: boolean;
}

export interface PricingBreakdown {
  baseExpense: {
    mode: string;
    amount: number;
    isTba: boolean;
    totalPool: number;
  };
  house: {
    mode: string;
    stayTierId: string;
    stayTierName: string;
    stayTierNameTr: string;
    amount: number;
    isTba: boolean;
  };
  events: EventPriceLine[];
  eventsSubtotal: number;
  totalAmount: number;
  hasTba: boolean;
}

export interface PricingSettingsInput {
  baseExpensePrice: number;
  baseExpensePricingMode: string;
  baseExpenseTotalPool: number;
  housePricingMode: string;
  houseFixedPrice: number;
  houseTotalPool: number;
  stayTiersJson: string;
}

export interface PricingEventInput {
  id: string;
  title: string;
  category: string;
  icon: string;
  pricingMode: string;
  price: number;
  isMandatory: boolean;
  isActive: boolean;
  joiningCount: number;
}

export function calculateUserPricing({
  settings,
  events,
  selectedEventIds,
  stayTierId,
  totalEnrolledCount,
  tierCounts,
}: {
  settings: PricingSettingsInput;
  events: PricingEventInput[];
  selectedEventIds: string[];
  stayTierId: string;
  totalEnrolledCount: number;
  tierCounts: Record<string, number>;
}): PricingBreakdown {
  const safeGuestCount = Math.max(1, totalEnrolledCount);

  // 1. Base Expenses
  let baseAmount = 0;
  let baseIsTba = false;
  if (settings.baseExpensePricingMode === "SPLIT") {
    if (settings.baseExpenseTotalPool > 0) {
      baseAmount = Math.ceil(settings.baseExpenseTotalPool / safeGuestCount);
    } else {
      baseIsTba = true;
    }
  } else {
    baseAmount = settings.baseExpensePrice || 0;
    if (baseAmount <= 0 && settings.baseExpenseTotalPool <= 0) {
      // 0 means free or TBA? Treat 0 as 0 unless explicitly needed; keep 0
      baseAmount = 0;
    }
  }

  // 2. House Pricing
  const tiers = parseStayTiers(settings.stayTiersJson);
  const chosenTier = tiers.find((t) => t.id === stayTierId) || tiers[0];
  let houseAmount = 0;
  let houseIsTba = false;
  let houseTierName = chosenTier.name;
  let houseTierNameTr = chosenTier.nameTr;

  if (settings.housePricingMode === "FREE") {
    houseAmount = 0;
    houseIsTba = false;
    houseTierName = "New Year’s House · Gölbaşı";
    houseTierNameTr = "Yılbaşı Evi · Gölbaşı";
  } else if (settings.housePricingMode === "TBA") {
    houseAmount = 0;
    houseIsTba = true;
    houseTierName = "Shared New Year’s House";
    houseTierNameTr = "Yılbaşı Evi · Kişi Sayısına Göre";
  } else if (settings.housePricingMode === "FIXED") {
    houseAmount = settings.houseFixedPrice || 0;
    if (houseAmount <= 0) {
      houseIsTba = true;
      houseTierName = "Shared New Year’s House";
      houseTierNameTr = "Yılbaşı Evi · Kişi Sayısına Göre";
    } else {
      houseTierName =
        tiers.length === 1 ? chosenTier.name : "Overnight House Share";
      houseTierNameTr =
        tiers.length === 1 ? chosenTier.nameTr : "Yılbaşı Evi Payı";
    }
  } else if (settings.housePricingMode === "SPLIT") {
    if (settings.houseTotalPool > 0) {
      houseAmount = Math.ceil(settings.houseTotalPool / safeGuestCount);
      houseTierName = "Shared House Split";
      houseTierNameTr = "Ortak Ev Paylaşımı";
    } else {
      houseIsTba = true;
      houseTierName = "Shared New Year’s House";
      houseTierNameTr = "Yılbaşı Evi · Kişi Sayısına Göre";
    }
  } else {
    // TIERED
    if (chosenTier.pricingMode === "SPLIT") {
      const tierHeadcount = Math.max(1, tierCounts[chosenTier.id] || 1);
      if (chosenTier.totalPool > 0) {
        houseAmount = Math.ceil(chosenTier.totalPool / tierHeadcount);
      } else {
        houseIsTba = true;
      }
    } else {
      houseAmount = chosenTier.price || 0;
    }
  }

  // 3. Events
  const selectedSet = new Set(selectedEventIds);
  const eventLines: EventPriceLine[] = [];
  let eventsSubtotal = 0;
  let anyEventTba = false;

  for (const ev of events) {
    if (!ev.isActive) continue;
    const isJoining = ev.isMandatory || selectedSet.has(ev.id);
    if (!isJoining) continue;

    let amount = 0;
    let isTba = false;

    if (ev.pricingMode === "FREE") {
      amount = 0;
    } else if (ev.pricingMode === "TBA") {
      amount = 0;
      isTba = true;
      anyEventTba = true;
    } else if (ev.pricingMode === "SPLIT") {
      const headcount = Math.max(1, ev.joiningCount || 1);
      if (ev.price > 0) {
        amount = Math.ceil(ev.price / headcount);
      } else {
        isTba = true;
        anyEventTba = true;
      }
    } else {
      // FIXED
      amount = ev.price || 0;
    }

    eventsSubtotal += amount;
    eventLines.push({
      eventId: ev.id,
      title: ev.title,
      category: ev.category,
      icon: ev.icon,
      pricingMode: ev.pricingMode,
      amount,
      isTba,
      isMandatory: ev.isMandatory,
    });
  }

  const totalAmount = baseAmount + houseAmount + eventsSubtotal;
  const hasTba = baseIsTba || houseIsTba || anyEventTba;

  return {
    baseExpense: {
      mode: settings.baseExpensePricingMode,
      amount: baseAmount,
      isTba: baseIsTba,
      totalPool: settings.baseExpenseTotalPool,
    },
    house: {
      mode: settings.housePricingMode,
      stayTierId: chosenTier.id,
      stayTierName: houseTierName,
      stayTierNameTr: houseTierNameTr,
      amount: houseAmount,
      isTba: houseIsTba,
    },
    events: eventLines,
    eventsSubtotal,
    totalAmount,
    hasTba,
  };
}
