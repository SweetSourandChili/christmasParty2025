import { PrismaClient } from "@prisma/client";
import {
  HOUSE_EXPENSE_NOTE_EN,
  HOUSE_EXPENSE_NOTE_TR,
} from "../src/lib/pricing2026";

const prisma = new PrismaClient();

const SHARED_HOUSE_TIER = [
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
  console.log("Applying non-destructive 2027 pricing, events & missions update...");

  const stayTiersJson = JSON.stringify(SHARED_HOUSE_TIER);
  const gamesPrizeTitle = "Büyük Ödül & 2027 Şampiyonluk Kupası";
  const gamesPrizeDescription =
    "31 Aralık gecesi 03:00 itibarıyla KIKI Puanı lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor. Canlı Masa (Rulet, Blackjack 21, Çarkıfelek), İddia Borsası ve Gizli Görevler ile KP topla. İstersen 200 ₺ KP Oyunları Büyük Ödül Havuzu'na katılabilir, katılmadan da tüm oyunları oynayabilirsin.";
  const venueTitle = "Yılbaşı Evi · Gölbaşı, Ankara";
  const venueAddress = "Gölbaşı, Ankara — Eymir doğu girişine 1 km";
  const venueTeaser =
    "Gölbaşı’nda, Eymir doğu girişine 1 km mesafede — hep birlikte kalacağımız ev, sağlam ses sistemi ve sabah kahvaltısına kadar bizim.";
  const paymentNote =
    "Yalnızca isteğe bağlı Yılbaşı Hediye Çekilişi (500 ₺) veya KP Büyük Ödül Havuzu’na (200 ₺) katılmak seçtiysen açıklama kısmına adını yazarak iletebilirsin.";

  const settings = await prisma.edition2026Settings.findFirst();
  if (settings) {
    await prisma.edition2026Settings.update({
      where: { id: settings.id },
      data: {
        venueTitle,
        venueAddress,
        venueTeaser,
        baseExpensePrice: 0,
        housePricingMode: "FREE",
        houseFixedPrice: 0,
        houseTotalPool: 0,
        stayTiersJson,
        paymentNote,
        secretSantaBudget: "500 ₺",
        gamesPrizeTitle,
        gamesPrizeDescription,
      },
    });
    console.log("Updated Edition2026Settings:", settings.id);
  } else {
    const created = await prisma.edition2026Settings.create({
      data: {
        venueTitle,
        venueAddress,
        venueTeaser,
        baseExpensePrice: 0,
        housePricingMode: "FREE",
        houseFixedPrice: 0,
        houseTotalPool: 0,
        stayTiersJson,
        paymentNote,
        secretSantaBudget: "500 ₺",
        gamesPrizeTitle,
        gamesPrizeDescription,
      },
    });
    console.log("Created Edition2026Settings:", created.id);
  }

  const activatedPending = await prisma.enrollment2026.updateMany({
    where: { ticketStatus: "PAYMENT_PENDING" },
    data: { ticketStatus: "ACTIVATED", paymentConfirmedAt: new Date() },
  });
  console.log(
    "Migrated PAYMENT_PENDING enrollments to ACTIVATED:",
    activatedPending.count
  );

  await prisma.boardNote.updateMany({
    where: { content: { contains: "içecek payını bizden" } },
    data: {
      content:
        "Büyük ödül açıklandı: 03:00 lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor. İddia Borsası açık.",
    },
  });

  const migratedEnrollments = await prisma.enrollment2026.updateMany({
    where: { stayTierId: "party-only" },
    data: { stayTierId: "overnight" },
  });
  console.log(
    "Migrated party-only enrollments to overnight:",
    migratedEnrollments.count
  );

  // Deactivate placeholder / cocktail events non-destructively
  const deactivated = await prisma.event2026.updateMany({
    where: {
      title: {
        in: [
          "Midnight Christmas Feast",
          "Live Rap Showcase",
          "Group Bar & Craft Cocktails",
          "Ortak Bar & İçecek Havuzu",
        ],
      },
    },
    data: { isActive: false },
  });
  console.log("Deactivated placeholder/cocktail events:", deactivated.count);

  await prisma.event2026.updateMany({
    where: { title: "Midnight Countdown & DJ Set" },
    data: {
      description:
        "00:00 geri sayımı ve sabaha kadar kendi DJ kabinimiz — çalınacak şarkıları istek listesinden hep birlikte seçiyoruz.",
    },
  });

  const giftEvent = await upsertEventByTitle({
    title: "Yılbaşı Hediye Çekilişi",
    description:
      "İsteğe bağlı yılbaşı hediye çekilişi etkinliği (500 ₺). Katılmak isteyenler seçebilir; hediye ipuçlarını Çekiliş & Plan sayfasından bırakabilirsin.",
    category: "GIFT",
    icon: "🎁",
    startTime: "00:30",
    endTime: "01:15",
    sortOrder: 5,
    pricingMode: "FIXED",
    price: 500,
    isMandatory: false,
    isActive: true,
    isFeatured: true,
  });

  const kpPrizeEvent = await upsertEventByTitle({
    title: "KP Oyunları Büyük Ödül Havuzu",
    description:
      "Gece boyunca oyunlardan KP puanı toplayıp 03:00 lideri olan kişiye alınacak büyük ödül havuzuna katıl (200 ₺). Katılım isteğe bağlıdır; havuza katılmadan da ücretsiz 1.000 KP ile tüm oyunları oynayabilirsin.",
    category: "GAME",
    icon: "🏆",
    startTime: "21:00",
    endTime: "03:00",
    sortOrder: 6,
    pricingMode: "FIXED",
    price: 200,
    isMandatory: false,
    isActive: true,
    isFeatured: true,
  });

  // Update mission copy referencing 2025 -> 2026 (passed year is 2026)
  await prisma.missionTemplate.updateMany({
    where: { title: "2025 Nostalji Tuzağı" },
    data: {
      title: "2026 Nostalji Tuzağı",
      description:
        "Hedef kişiye hiç çaktırmadan geçen seneki (2026) partiden bir olayı kendi ağzıyla anlattır.",
    },
  });
  await prisma.missionTemplate.updateMany({
    where: { title: "Duvara İlk Kare" },
    data: {
      description:
        "Duvar’a kombini, hazırlığı veya eski bir 2026 anısını anlatan paylaşım bırak.",
    },
  });

  // Restore Emre's Kİ/Kİ Cocktail full prompt & approve it for Party night
  await prisma.missionTemplate.updateMany({
    where: { title: "Kİ/Kİ Cocktail" },
    data: {
      description:
        'Bir içecek hazırla ve birisine denet ardından "sence buna ne koymak lazım, bir şey eksik gibi sanki" de. Ardından o kişi ne derse ekle (sadece 1 şey) ve başka birisine denettir. Eğer birisi yok ya güzel böyle derse o kişiye bu bardağı ver ve içmek zorunda olduğunu söyle, kendine de aynı içeceği yap.',
      needsTarget: false,
      isApproved: true,
      phase: "PARTY",
      difficulty: "CHAOS",
      points: 260,
    },
  });

  // Non-destructively upsert 5 new PREPARTY warmup missions so pre-party pool has 8 missions
  const warmupMissions = [
    {
      title: "2027 Zarfını Aç",
      description:
        "Ana sayfadan 2027 Yeni Yıl Mesajımı Gör ekranına gir, mührü kır ve 2027 kartını aç.",
      difficulty: "EASY",
      points: 80,
      phase: "PREPARTY",
      needsTarget: false,
    },
    {
      title: "Arkadaş Defterine İz Bırak",
      description:
        "Duvar → Kimler Geliyor listesinden en az 2 arkadaşının profiline eğlenceli bir not bırak.",
      difficulty: "EASY",
      points: 100,
      phase: "PREPARTY",
      needsTarget: false,
    },
    {
      title: "İlk Tahminini Yap",
      description:
        "İddia Borsası sekmesindeki açık sorulardan birine KP yatır ve kulis yorumu bırak.",
      difficulty: "EASY",
      points: 100,
      phase: "PREPARTY",
      needsTarget: false,
    },
    {
      title: "Çekiliş İpucunu Yaz",
      description:
        "Çekiliş & Plan sekmesinde yılbaşı hediyesi için nelerden hoşlandığını kısaca yaz.",
      difficulty: "EASY",
      points: 90,
      phase: "PREPARTY",
      needsTarget: false,
    },
    {
      title: "Kendi Evrenini Seç",
      description:
        "Üst menüdeki palet ikonundan 13 temadan birini dene ve sana en uyan tasarımı seç.",
      difficulty: "EASY",
      points: 80,
      phase: "PREPARTY",
      needsTarget: false,
    },
  ];

  for (const m of warmupMissions) {
    const exists = await prisma.missionTemplate.findFirst({
      where: { title: m.title },
    });
    if (!exists) {
      await prisma.missionTemplate.create({
        data: { ...m, isApproved: true },
      });
    }
  }

  console.log("Upserted events:", {
    giftEvent: { id: giftEvent.id, title: giftEvent.title, price: giftEvent.price },
    kpPrizeEvent: {
      id: kpPrizeEvent.id,
      title: kpPrizeEvent.title,
      pricingMode: kpPrizeEvent.pricingMode,
      price: kpPrizeEvent.price,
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
