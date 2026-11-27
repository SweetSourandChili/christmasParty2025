import { PrismaClient } from "@prisma/client";
import {
  HOUSE_2027_BASE_HEADCOUNT,
  HOUSE_2027_PER_PERSON,
  HOUSE_2027_TOTAL_POOL,
} from "../src/lib/pricing2026";

const prisma = new PrismaClient();

const SINGLE_OVERNIGHT_TIER = [
  {
    id: "overnight",
    name: `Overnight Villa Stay (${HOUSE_2027_TOTAL_POOL.toLocaleString("en-US")} ₺ / ${HOUSE_2027_BASE_HEADCOUNT} guests)`,
    nameTr: `Gece Konaklamalı · Tam Ev (${HOUSE_2027_TOTAL_POOL.toLocaleString("tr-TR")} ₺ / ${HOUSE_2027_BASE_HEADCOUNT} kişi)`,
    description:
      "Full house access + overnight stay + morning breakfast. 25,000 ₺ split across 14 guests; lowered if headcount exceeds 14.",
    descriptionTr:
      "Tam ev erişimi + gece konaklama + ertesi gün kahvaltı. 25.000 ₺ ev kirası 14 kişi üzerinden bölündü; katılım 14'ü aşarsa kişi başı pay düşürülür.",
    pricingMode: "FIXED",
    price: HOUSE_2027_PER_PERSON,
    totalPool: HOUSE_2027_TOTAL_POOL,
  },
];

async function upsertEventByTitle(data: {
  title: string;
  description: string;
  category: string;
  icon: string;
  startTime: string;
  endTime: string;
  sortOrder: number;
  pricingMode: string;
  price: number;
  isMandatory: boolean;
  isActive: boolean;
  isFeatured: boolean;
}) {
  const existing = await prisma.event2026.findFirst({
    where: { title: data.title },
  });
  if (existing) {
    return prisma.event2026.update({
      where: { id: existing.id },
      data,
    });
  }
  return prisma.event2026.create({ data });
}

async function main() {
  console.log("Applying non-destructive 2027 pricing & events update...");

  const stayTiersJson = JSON.stringify(SINGLE_OVERNIGHT_TIER);
  const gamesPrizeDescription =
    "31 Aralık gecesi 03:00 itibarıyla KIKI Puanı lideri olan kişi ödülü alır. Canlı Masa (Rulet, Blackjack 21, Çarkıfelek), İddia Borsası ve Gizli Görevler ile KP topla.";
  const venueTitle = "Yılbaşı Evi · İstanbul";
  const venueTeaser =
    "İki katlı ev, sağlam ses sistemi, teras ve ertesi gün kahvaltısına kadar bizim.";
  const paymentNote =
    "Ödemeni FAST/IBAN ile gönderirken açıklama kısmına adını yazman yeterli; onaylanınca evin açık konumu biletinde açılır.";

  const settings = await prisma.edition2026Settings.findFirst();
  if (settings) {
    await prisma.edition2026Settings.update({
      where: { id: settings.id },
      data: {
        venueTitle,
        venueTeaser,
        baseExpensePrice: 500,
        housePricingMode: "FIXED",
        houseFixedPrice: HOUSE_2027_PER_PERSON,
        houseTotalPool: HOUSE_2027_TOTAL_POOL,
        stayTiersJson,
        paymentNote,
        secretSantaBudget: "400 ₺",
        gamesPrizeDescription,
      },
    });
    console.log("Updated Edition2026Settings:", settings.id);
  } else {
    const created = await prisma.edition2026Settings.create({
      data: {
        venueTitle,
        venueTeaser,
        baseExpensePrice: 500,
        housePricingMode: "FIXED",
        houseFixedPrice: HOUSE_2027_PER_PERSON,
        houseTotalPool: HOUSE_2027_TOTAL_POOL,
        stayTiersJson,
        paymentNote,
        secretSantaBudget: "400 ₺",
        gamesPrizeDescription,
      },
    });
    console.log("Created Edition2026Settings:", created.id);
  }

  const migratedEnrollments = await prisma.enrollment2026.updateMany({
    where: { stayTierId: "party-only" },
    data: { stayTierId: "overnight" },
  });
  console.log(
    "Migrated party-only enrollments to overnight:",
    migratedEnrollments.count
  );

  const giftEvent = await upsertEventByTitle({
    title: "Yılbaşı Hediye Çekilişi",
    description:
      "Fiziksel yılbaşı hediye çekilişi etkinliği (400 ₺ bütçe). Hediye ipuçlarını ve istemediklerini Oyun Alanı sayfasından bırakabilirsin.",
    category: "GIFT",
    icon: "🎁",
    startTime: "00:30",
    endTime: "01:15",
    sortOrder: 5,
    pricingMode: "FIXED",
    price: 400,
    isMandatory: false,
    isActive: true,
    isFeatured: true,
  });

  const kpPrizeEvent = await upsertEventByTitle({
    title: "KP Oyunları Büyük Ödül Havuzu",
    description:
      "Gece boyunca oyunlardan KP puanı toplayıp 03:00 lideri olan kişiye alınacak büyük ödül havuzuna katıl. Katılım isteğe bağlıdır; tüm oyunları ücretsiz 1.000 KP ile oynayabilirsin.",
    category: "GAME",
    icon: "🏆",
    startTime: "21:00",
    endTime: "03:00",
    sortOrder: 6,
    pricingMode: "TBA",
    price: 0,
    isMandatory: false,
    isActive: true,
    isFeatured: true,
  });

  console.log("Upserted events:", {
    giftEvent: { id: giftEvent.id, title: giftEvent.title, price: giftEvent.price },
    kpPrizeEvent: {
      id: kpPrizeEvent.id,
      title: kpPrizeEvent.title,
      pricingMode: kpPrizeEvent.pricingMode,
    },
  });
}

main()
  .catch((err) => {
    console.error("Update failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
