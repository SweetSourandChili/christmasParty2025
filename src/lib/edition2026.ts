import prisma from "@/lib/prisma";
import {
  calculateUserPricing,
  PricingEventInput,
  PricingSettingsInput,
} from "@/lib/pricing2026";

export async function getOrCreateEditionSettings() {
  let settings = await prisma.edition2026Settings.findFirst();
  if (!settings) {
    settings = await prisma.edition2026Settings.create({
      data: {
        eventTitle: "kiki ’27 — Yeni Yıl Evi",
        eventDate: "2026-12-31T20:00:00+03:00",
        venueTitle: "Yılbaşı Evi · İstanbul",
        venueAddress: "Konum, kaydı onaylananlara burada açılır",
        venueTeaser:
          "İki katlı ev, sağlam ses sistemi, teras ve ertesi gün kahvaltısına kadar bizim.",
        baseExpensePrice: 500,
        baseExpensePricingMode: "FIXED",
        baseExpenseTotalPool: 0,
        housePricingMode: "FIXED",
        houseFixedPrice: 1786,
        houseTotalPool: 25000,
        stayTiersJson: JSON.stringify([
          {
            id: "overnight",
            name: "Overnight Villa Stay (25,000 ₺ / 14 guests)",
            nameTr: "Gece Konaklamalı · Tam Ev (25.000 ₺ / 14 kişi)",
            description:
              "Full house access + overnight stay + morning breakfast. 25,000 ₺ split across 14 guests; lowered if headcount exceeds 14.",
            descriptionTr:
              "Tam ev erişimi + gece konaklama + ertesi gün kahvaltı. 25.000 ₺ ev kirası 14 kişi üzerinden bölündü; katılım 14'ü aşarsa kişi başı pay düşürülür.",
            pricingMode: "FIXED",
            price: 1786,
            totalPool: 25000,
          },
        ]),
        paymentNote:
          "Send your total via FAST/IBAN with your full name in the transfer description.",
        secretSantaBudget: "400 ₺",
      },
    });
  }
  return settings;
}

export async function getPricingContext() {
  const [settings, events, enrollments] = await Promise.all([
    getOrCreateEditionSettings(),
    prisma.event2026.findMany({
      include: {
        registrations: {
          where: { joining: true },
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.enrollment2026.findMany({
      where: { completed: true },
      select: { userId: true, stayTierId: true },
    }),
  ]);

  const tierCounts: Record<string, number> = {};
  for (const enr of enrollments) {
    tierCounts[enr.stayTierId] = (tierCounts[enr.stayTierId] || 0) + 1;
  }

  const totalEnrolledCount = enrollments.length;

  const eventInputs: PricingEventInput[] = events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    category: ev.category,
    icon: ev.icon,
    pricingMode: ev.pricingMode,
    price: ev.price,
    isMandatory: ev.isMandatory,
    isActive: ev.isActive,
    joiningCount: ev.isMandatory
      ? Math.max(ev.registrations.length, totalEnrolledCount)
      : ev.registrations.length,
  }));

  return {
    settings,
    events,
    eventInputs,
    totalEnrolledCount,
    tierCounts,
  };
}

export function computeBreakdownForUser({
  settings,
  eventInputs,
  selectedEventIds,
  stayTierId,
  totalEnrolledCount,
  tierCounts,
}: {
  settings: PricingSettingsInput;
  eventInputs: PricingEventInput[];
  selectedEventIds: string[];
  stayTierId: string;
  totalEnrolledCount: number;
  tierCounts: Record<string, number>;
}) {
  return calculateUserPricing({
    settings,
    events: eventInputs,
    selectedEventIds,
    stayTierId,
    totalEnrolledCount,
    tierCounts,
  });
}
