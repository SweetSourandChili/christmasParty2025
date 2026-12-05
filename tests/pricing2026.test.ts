import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_STAY_TIERS,
  HOUSE_2027_BASE_HEADCOUNT,
  HOUSE_2027_PER_PERSON,
  HOUSE_2027_TOTAL_POOL,
  calculateUserPricing,
  formatTicketStatusLabel,
  isKpPrizeEvent,
  parseStayTiers,
} from "../src/lib/pricing2026";

test("parseStayTiers falls back cleanly and normalizes SPLIT vs FIXED tiers", () => {
  assert.deepEqual(parseStayTiers(null), DEFAULT_STAY_TIERS);
  assert.deepEqual(parseStayTiers("{invalid-json"), DEFAULT_STAY_TIERS);

  const custom = parseStayTiers(
    JSON.stringify([
      {
        id: "villa-split",
        name: "Shared Villa",
        nameTr: "Ortak Villa",
        pricingMode: "SPLIT",
        price: 0,
        totalPool: 12000,
      },
    ])
  );
  assert.equal(custom.length, 1);
  assert.equal(custom[0].pricingMode, "SPLIT");
  assert.equal(custom[0].totalPool, 12000);
});

test("calculateUserPricing computes FIXED, SPLIT, FREE, TBA, and mandatory events", () => {
  const settings = {
    baseExpensePrice: 0,
    baseExpensePricingMode: "SPLIT",
    baseExpenseTotalPool: 10000,
    housePricingMode: "TIERED",
    houseFixedPrice: 1500,
    houseTotalPool: 20000,
    stayTiersJson: JSON.stringify([
      {
        id: "overnight",
        name: "Overnight Stay",
        nameTr: "Gece Konaklamalı",
        pricingMode: "FIXED",
        price: 1800,
        totalPool: 0,
      },
      {
        id: "party-only",
        name: "Party-Only",
        nameTr: "Sadece Parti",
        pricingMode: "FIXED",
        price: 750,
        totalPool: 0,
      },
    ]),
  };

  const events = [
    {
      id: "ev-mandatory-dinner",
      title: "Yılbaşı Yemeği",
      category: "DINNER",
      icon: "utensils",
      pricingMode: "SPLIT",
      price: 5000,
      isMandatory: true,
      isActive: true,
      joiningCount: 10,
    },
    {
      id: "ev-free-dj",
      title: "DJ Kabini",
      category: "DJ",
      icon: "music",
      pricingMode: "FREE",
      price: 0,
      isMandatory: false,
      isActive: true,
      joiningCount: 5,
    },
    {
      id: "ev-tba",
      title: "Sürpriz",
      category: "OTHER",
      icon: "sparkles",
      pricingMode: "TBA",
      price: 0,
      isMandatory: false,
      isActive: true,
      joiningCount: 2,
    },
    {
      id: "ev-inactive",
      title: "Kapalı",
      category: "OTHER",
      icon: "x",
      pricingMode: "FIXED",
      price: 9999,
      isMandatory: true,
      isActive: false,
      joiningCount: 1,
    },
  ];

  const breakdown = calculateUserPricing({
    settings,
    events,
    selectedEventIds: ["ev-free-dj", "ev-tba"],
    stayTierId: "overnight",
    totalEnrolledCount: 10,
    tierCounts: { overnight: 6, "party-only": 4 },
  });

  // 10000/10 = 1000 base, 1800 fixed overnight, 5000/10 = 500 mandatory dinner
  assert.equal(breakdown.baseExpense.amount, 1000);
  assert.equal(breakdown.house.amount, 1800);
  assert.equal(breakdown.eventsSubtotal, 500);
  assert.equal(breakdown.totalAmount, 3300);
  assert.equal(breakdown.hasTba, true);
  assert.equal(
    breakdown.events.some((e) => e.eventId === "ev-inactive"),
    false
  );
  assert.equal(
    breakdown.events.some((e) => e.eventId === "ev-mandatory-dinner"),
    true
  );
});

test("calculateUserPricing guards against 0 guest count in SPLIT mode", () => {
  const res = calculateUserPricing({
    settings: {
      baseExpensePrice: 0,
      baseExpensePricingMode: "SPLIT",
      baseExpenseTotalPool: 3000,
      housePricingMode: "SPLIT",
      houseFixedPrice: 0,
      houseTotalPool: 9000,
      stayTiersJson: "[]",
    },
    events: [],
    selectedEventIds: [],
    stayTierId: "overnight",
    totalEnrolledCount: 0,
    tierCounts: {},
  });

  assert.equal(res.baseExpense.amount, 3000);
  assert.equal(res.house.amount, 9000);
  assert.equal(res.totalAmount, 12000);
});

test("2027 overnight house constants split 25,000 TL across 14 guests cleanly", () => {
  assert.equal(HOUSE_2027_TOTAL_POOL, 25000);
  assert.equal(HOUSE_2027_BASE_HEADCOUNT, 14);
  assert.equal(HOUSE_2027_PER_PERSON, 1786);
});

test("isKpPrizeEvent identifies KP and GAME events without false positives", () => {
  assert.equal(
    isKpPrizeEvent({ category: "GAME", title: "KP Oyunları Büyük Ödül Havuzu" }),
    true
  );
  assert.equal(
    isKpPrizeEvent({ category: "OTHER", title: "Kiki Puan Ödülü" }),
    true
  );
  assert.equal(
    isKpPrizeEvent({ category: "OTHER", title: "Özel kp yarışı" }),
    true
  );
  assert.equal(
    isKpPrizeEvent({ category: "GIFT", title: "Yılbaşı Hediye Çekilişi" }),
    false
  );
  assert.equal(
    isKpPrizeEvent({ category: "DINNER", title: "Yılbaşı Akşam Yemeği" }),
    false
  );
});

test("calculateUserPricing handles 2027 FIXED overnight house, 500 TL gift exchange, and 200 TL KP prize pool opt-in vs opt-out", () => {
  const singleTierJson = JSON.stringify([
    {
      id: "overnight",
      name: "Overnight Villa Stay (25,000 ₺ / 14 guests)",
      nameTr: "Gece Konaklamalı · Tam Ev (25.000 ₺ / 14 kişi)",
      pricingMode: "FIXED",
      price: HOUSE_2027_PER_PERSON,
      totalPool: HOUSE_2027_TOTAL_POOL,
    },
  ]);

  const settings = {
    baseExpensePrice: 300,
    baseExpensePricingMode: "FIXED",
    baseExpenseTotalPool: 0,
    housePricingMode: "FIXED",
    houseFixedPrice: HOUSE_2027_PER_PERSON,
    houseTotalPool: HOUSE_2027_TOTAL_POOL,
    stayTiersJson: singleTierJson,
  };

  const events = [
    {
      id: "gift-500",
      title: "Yılbaşı Hediye Çekilişi",
      category: "GIFT",
      icon: "🎁",
      pricingMode: "FIXED",
      price: 500,
      isMandatory: false,
      isActive: true,
      joiningCount: 8,
    },
    {
      id: "kp-prize-200",
      title: "KP Oyunları Büyük Ödül Havuzu",
      category: "GAME",
      icon: "🏆",
      pricingMode: "FIXED",
      price: 200,
      isMandatory: false,
      isActive: true,
      joiningCount: 6,
    },
  ];

  const optedIn = calculateUserPricing({
    settings,
    events,
    selectedEventIds: ["gift-500", "kp-prize-200"],
    stayTierId: "overnight",
    totalEnrolledCount: 10,
    tierCounts: { overnight: 10 },
  });

  assert.equal(optedIn.house.amount, 1786);
  assert.equal(
    optedIn.house.stayTierNameTr,
    "Gece Konaklamalı · Tam Ev (25.000 ₺ / 14 kişi)"
  );
  assert.equal(optedIn.eventsSubtotal, 700);
  assert.equal(optedIn.totalAmount, 300 + 1786 + 700);
  assert.equal(optedIn.hasTba, false);

  const optedOut = calculateUserPricing({
    settings,
    events,
    selectedEventIds: [],
    stayTierId: "overnight",
    totalEnrolledCount: 10,
    tierCounts: { overnight: 10 },
  });

  assert.equal(optedOut.house.amount, 1786);
  assert.equal(optedOut.eventsSubtotal, 0);
  assert.equal(optedOut.totalAmount, 300 + 1786);
  assert.equal(optedOut.hasTba, false);
});

test("calculateUserPricing keeps house expense pending (by headcount) in TBA and 0-pool SPLIT modes", () => {
  const tbaRes = calculateUserPricing({
    settings: {
      baseExpensePrice: 300,
      baseExpensePricingMode: "FIXED",
      baseExpenseTotalPool: 0,
      housePricingMode: "TBA",
      houseFixedPrice: 0,
      houseTotalPool: 0,
      stayTiersJson: JSON.stringify(DEFAULT_STAY_TIERS),
    },
    events: [
      {
        id: "gift-500",
        title: "Yılbaşı Hediye Çekilişi",
        category: "GIFT",
        icon: "🎁",
        pricingMode: "FIXED",
        price: 500,
        isMandatory: false,
        isActive: true,
        joiningCount: 5,
      },
    ],
    selectedEventIds: ["gift-500"],
    stayTierId: "overnight",
    totalEnrolledCount: 8,
    tierCounts: { overnight: 8 },
  });

  assert.equal(tbaRes.house.amount, 0);
  assert.equal(tbaRes.house.isTba, true);
  assert.equal(tbaRes.hasTba, true);
  assert.equal(tbaRes.totalAmount, 300 + 500);

  const zeroSplitRes = calculateUserPricing({
    settings: {
      baseExpensePrice: 300,
      baseExpensePricingMode: "FIXED",
      baseExpenseTotalPool: 0,
      housePricingMode: "SPLIT",
      houseFixedPrice: 0,
      houseTotalPool: 0,
      stayTiersJson: JSON.stringify(DEFAULT_STAY_TIERS),
    },
    events: [],
    selectedEventIds: [],
    stayTierId: "overnight",
    totalEnrolledCount: 8,
    tierCounts: { overnight: 8 },
  });

  assert.equal(zeroSplitRes.house.amount, 0);
  assert.equal(zeroSplitRes.house.isTba, true);
  assert.equal(zeroSplitRes.hasTba, true);
  assert.equal(zeroSplitRes.totalAmount, 300);
});

test("calculateUserPricing charges 0 in FREE house mode with 0 base expense unless optional gift/prize pools are selected", () => {
  const settings = {
    baseExpensePrice: 0,
    baseExpensePricingMode: "FIXED",
    baseExpenseTotalPool: 0,
    housePricingMode: "FREE",
    houseFixedPrice: 0,
    houseTotalPool: 0,
    stayTiersJson: JSON.stringify(DEFAULT_STAY_TIERS),
  };
  const events = [
    {
      id: "gift-500",
      title: "Yılbaşı Hediye Çekilişi",
      category: "GIFT",
      icon: "🎁",
      pricingMode: "FIXED",
      price: 500,
      isMandatory: false,
      isActive: true,
      joiningCount: 6,
    },
    {
      id: "kp-200",
      title: "KP Oyunları Büyük Ödül Havuzu",
      category: "GAME",
      icon: "🏆",
      pricingMode: "FIXED",
      price: 200,
      isMandatory: false,
      isActive: true,
      joiningCount: 5,
    },
  ];

  const baseOnly = calculateUserPricing({
    settings,
    events,
    selectedEventIds: [],
    stayTierId: "overnight",
    totalEnrolledCount: 10,
    tierCounts: { overnight: 10 },
  });
  assert.equal(baseOnly.baseExpense.amount, 0);
  assert.equal(baseOnly.house.amount, 0);
  assert.equal(baseOnly.house.isTba, false);
  assert.equal(baseOnly.hasTba, false);
  assert.equal(baseOnly.totalAmount, 0);

  const bothOptional = calculateUserPricing({
    settings,
    events,
    selectedEventIds: ["gift-500", "kp-200"],
    stayTierId: "overnight",
    totalEnrolledCount: 10,
    tierCounts: { overnight: 10 },
  });
  assert.equal(bothOptional.eventsSubtotal, 700);
  assert.equal(bothOptional.totalAmount, 700);
  assert.equal(bothOptional.hasTba, false);
});

test("formatTicketStatusLabel converts internal enum codes into friendly TR/EN labels", () => {
  assert.equal(formatTicketStatusLabel("ACTIVATED", "tr"), "ONAYLANDI ✓");
  assert.equal(formatTicketStatusLabel("PAYMENT_PENDING", "tr"), "ONAYLANDI ✓");
  assert.equal(formatTicketStatusLabel("NOT_ACTIVATED", "tr"), "KAYIT AÇIK");
  assert.equal(formatTicketStatusLabel("ACTIVATED", "en"), "CONFIRMED ✓");
  assert.equal(formatTicketStatusLabel(null, "en"), "OPEN");
});
