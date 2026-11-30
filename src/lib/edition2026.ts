import prisma from "@/lib/prisma";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";
import {
  calculateUserPricing,
  HOUSE_EXPENSE_NOTE_EN,
  HOUSE_EXPENSE_NOTE_TR,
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
        venueTitle: "Yılbaşı Evi · Gölbaşı, Ankara",
        venueAddress: "Gölbaşı, Ankara — Eymir doğu girişine 1 km",
        venueTeaser:
          "Gölbaşı’nda, Eymir doğu girişine 1 km mesafede — hep birlikte kalacağımız ev, sağlam ses sistemi ve sabah kahvaltısına kadar bizim.",
        baseExpensePrice: 300,
        baseExpensePricingMode: "FIXED",
        baseExpenseTotalPool: 0,
        housePricingMode: "TBA",
        houseFixedPrice: 0,
        houseTotalPool: 0,
        stayTiersJson: JSON.stringify([
          {
            id: "overnight",
            name: "Shared New Year’s House",
            nameTr: "Ortak Yılbaşı Evi",
            description: HOUSE_EXPENSE_NOTE_EN,
            descriptionTr: HOUSE_EXPENSE_NOTE_TR,
            pricingMode: "SPLIT",
            price: 0,
            totalPool: 0,
          },
        ]),
        paymentNote:
          "Ev ve ortak masraflar kesinleşen kişi sayısına göre aramızda hesaplanıp sonradan IBAN ile paylaşılacak. Şimdilik sadece gelmen ve keyfine bakman yeterli.",
        secretSantaBudget: "500 ₺",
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
      where: { completed: true, user: ACTIVE_2026_USER_WHERE },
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
