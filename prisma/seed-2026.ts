import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding kiki '26 (non-destructive)...");

  const existingSettings = await prisma.edition2026Settings.findFirst();
  if (!existingSettings) {
    await prisma.edition2026Settings.create({
      data: {
        eventTitle: "kiki ’26 — yılbaşı evi",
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
            description:
              "We’re renting a house together for New Year’s Eve — once we know the final headcount, we’ll split the house cost fairly among everyone.",
            descriptionTr:
              "Yılbaşı gecesi hep birlikte kalacağımız evi tutacağımız için bir miktar ev masrafımız olacak; kesinleşen kişi sayısına göre aramızda adilce bölüşüp hesaplaşacağız.",
            pricingMode: "SPLIT",
            price: 0,
            totalPool: 0,
          },
        ]),
        paymentNote:
          "Ev ve ortak masraflar kesinleşen kişi sayısına göre aramızda hesaplanıp sonradan IBAN ile paylaşılacak. Şimdilik sadece gelmen ve keyfine bakman yeterli.",
        secretSantaBudget: "500 ₺",
        gamesPrizeTitle: "Büyük Ödül & 2027 Şampiyonluk Kupası",
        gamesPrizeDescription:
          "31 Aralık gecesi 03:00 itibarıyla KIKI Puanı lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor. Canlı Masa (Rulet, Blackjack 21, Çarkıfelek), İddia Borsası ve Gizli Görevler ile KP topla. İstersen 200 ₺ KP Oyunları Büyük Ödül Havuzu'na katılabilir, katılmadan da tüm oyunları oynayabilirsin.",
      },
    });
    console.log("Created default Edition2026Settings");
  }

  const existingEventsCount = await prisma.event2026.count();
  if (existingEventsCount === 0) {
    const starterEvents = [
      {
        title: "Yılbaşı Akşam Yemeği",
        description:
          "Masa etrafında uzun yılbaşı yemeği, sıcak mezeler ve gece yarısı sonrası atıştırmalıklar.",
        category: "DINNER",
        icon: "🍽",
        startTime: "20:30",
        endTime: "22:30",
        sortOrder: 1,
        pricingMode: "FIXED",
        price: 650,
        isMandatory: false,
        isActive: true,
        isFeatured: true,
      },
      {
        title: "Ortak Bar & İçecek Havuzu",
        description:
          "Gece boyu ortak içecekler ve buz havuzu — detaylar grupça netleşince açılacaktır.",
        category: "DRINKS",
        icon: "🥂",
        startTime: "20:00",
        endTime: "04:00",
        sortOrder: 2,
        pricingMode: "TBA",
        price: 0,
        isMandatory: false,
        isActive: false,
        isFeatured: false,
      },
      {
        title: "Canlı Rap Seti",
        description: "Gece yarısına doğru alt katta yüksek tempolu canlı rap seti.",
        category: "RAP",
        icon: "🎤",
        startTime: "22:45",
        endTime: "23:45",
        sortOrder: 3,
        pricingMode: "FREE",
        price: 0,
        isMandatory: false,
        isActive: true,
        isFeatured: true,
      },
      {
        title: "00:00 Geri Sayım & DJ Kabini",
        description: "Yeni yıla giriş ve sabaha kadar kesintisiz DJ setleri.",
        category: "DJ",
        icon: "🎧",
        startTime: "23:55",
        endTime: "05:00",
        sortOrder: 4,
        pricingMode: "FREE",
        price: 0,
        isMandatory: true,
        isActive: true,
        isFeatured: true,
      },
      {
        title: "Yılbaşı Hediye Çekilişi",
        description:
          "İsteğe bağlı yılbaşı hediye çekilişi etkinliği (500 ₺). Hediye ipuçlarını ve istemediklerini Çekiliş & Plan sayfasından bırakabilirsin.",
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
      },
      {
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
      },
    ];

    for (const ev of starterEvents) {
      await prisma.event2026.create({ data: ev });
    }
    console.log(`Created ${starterEvents.length} starter 2026 events`);
  }

  const existingAwardsCount = await prisma.awardCategory.count();
  if (existingAwardsCount === 0) {
    const awards = [
      { title: "Gecenin Kombini", description: "En iyi giyinen", emoji: "🖤" },
      { title: "Pistten İnmeyen", description: "Hoparlörün önünden ayrılmayan", emoji: "🔥" },
      { title: "Kaos Mimarı", description: "Her efsane anı başlatan", emoji: "⚡" },
      { title: "Sabahçı", description: "Kahvaltıya kadar ayakta kalan", emoji: "☕" },
    ];
    for (const a of awards) {
      await prisma.awardCategory.create({ data: a });
    }
  }

  const admin = await prisma.user.findFirst({ where: { isAdmin: true } });

  const existingPollsCount = await prisma.poll.count();
  if (existingPollsCount === 0 && admin) {
    await prisma.poll.create({
      data: {
        question: "Bu sene gece yarısı sonrası nasıl bir müzik ağırlığı olsun?",
        optionsJson: JSON.stringify([
          { id: "opt1", label: "House & Melodic Techno" },
          { id: "opt2", label: "Türkçe Rap & Trap" },
          { id: "opt3", label: "2000ler & Karışık Club" },
        ]),
        isActive: true,
        createdById: admin.id,
      },
    });
  }

  // Starter Mission Templates
  const existingMissions = await prisma.missionTemplate.count();
  if (existingMissions === 0) {
    const missions = [
      {
        title: "DJ Kabinine İlk Dokunuş",
        description: "Kabine gidip 1 şarkı öner ve en az 2 kişiden oy al.",
        difficulty: "EASY",
        points: 100,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "İlan Panosunu İşaretle",
        description: "Ana sayfadaki etkileşimli ilan panosuna komik bir not veya iddia yapıştır.",
        difficulty: "EASY",
        points: 80,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "Duvara İlk Kare",
        description: "Duvar’a kombini, hazırlığı veya eski bir 2026 anısını anlatan paylaşım bırak.",
        difficulty: "MEDIUM",
        points: 140,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "2027 Zarfını Aç",
        description: "Ana sayfadan 2027 Yeni Yıl Mesajımı Gör ekranına gir, mührü kır ve 2027 kartını aç.",
        difficulty: "EASY",
        points: 80,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "Arkadaş Defterine İz Bırak",
        description: "Duvar → Kimler Geliyor listesinden en az 2 arkadaşının profiline eğlenceli bir not bırak.",
        difficulty: "EASY",
        points: 100,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "İlk Tahminini Yap",
        description: "İddia Borsası sekmesindeki açık sorulardan birine KP yatır ve kulis yorumu bırak.",
        difficulty: "EASY",
        points: 100,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "Çekiliş İpucunu Yaz",
        description: "Çekiliş & Plan sekmesinde yılbaşı hediyesi için nelerden hoşlandığını kısaca yaz.",
        difficulty: "EASY",
        points: 90,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "Kendi Evrenini Seç",
        description: "Üst menüdeki palet ikonundan 13 temadan birini dene ve sana en uyan tasarımı seç.",
        difficulty: "EASY",
        points: 80,
        phase: "PREPARTY",
        needsTarget: false,
      },
      {
        title: "2026 Nostalji Tuzağı",
        description: "Hedef kişiye hiç çaktırmadan geçen seneki (2026) partiden bir olayı kendi ağzıyla anlattır.",
        difficulty: "MEDIUM",
        points: 200,
        phase: "PARTY",
        needsTarget: true,
      },
      {
        title: "Aynı Anda Kadeh",
        description: "Hedef kişiyle göz göze gelip tam aynı saniyede kadeh kaldır, başka kimseye çaktırma.",
        difficulty: "EASY",
        points: 120,
        phase: "PARTY",
        needsTarget: true,
      },
      {
        title: "Gizli Selfie",
        description: "Hedef kişi kadrajdayken ama farkında değilken fotoğraf çekip Duvar’a yükle.",
        difficulty: "CHAOS",
        points: 260,
        phase: "PARTY",
        needsTarget: true,
      },
      {
        title: "Yanlış Şarkı Savunması",
        description: "Herkesin önünde en alakasız şarkının o gecenin en iyi parçası olduğunu 30 saniye ciddiyetle savun.",
        difficulty: "MEDIUM",
        points: 180,
        phase: "PARTY",
        needsTarget: false,
      },
      {
        title: "Gizli DJ Talebi",
        description: "Hedef kişiye kendi adını vermeden onun adına kabine şarkı ekletmesini sağla.",
        difficulty: "CHAOS",
        points: 250,
        phase: "PARTY",
        needsTarget: true,
      },
    ];
    for (const m of missions) {
      await prisma.missionTemplate.create({ data: m });
    }
    console.log(`Created ${missions.length} starter MissionTemplate items`);
  }

  // Starter Prediction Markets
  const existingPredictions = await prisma.predictionMarket.count();
  if (existingPredictions === 0 && admin) {
    const markets = [
      {
        question: "31 Aralık gecesi eve en son kim adım atar?",
        description: "Kapı QR okutma saatine göre belirlenir.",
        optionsJson: JSON.stringify([
          { id: "p1_a", label: "22:00 öncesi herkes içeride olur" },
          { id: "p1_b", label: "22:00 – 23:30 arası son gelen çıkar" },
          { id: "p1_c", label: "00:00'ı dışarıda yakalayan mutlaka olur" },
        ]),
        createdById: admin.id,
      },
      {
        question: "Saat 03:30'da hâlâ ayakta kaç kişi kalır?",
        description: "Salonda müzik dinleyen veya mutfakta sohbet eden herkes sayılır.",
        optionsJson: JSON.stringify([
          { id: "p2_a", label: "5 kişiden az (erken dağılırız)" },
          { id: "p2_b", label: "5 – 12 kişi arası (sağlam çekirdek)" },
          { id: "p2_c", label: "12+ kişi (sabah kahvaltısı garanti)" },
        ]),
        createdById: admin.id,
      },
      {
        question: "Gece ilk kadehi / bardağı kim düşürür?",
        description: "Ufak kazalar puan kazandırır.",
        optionsJson: JSON.stringify([
          { id: "p3_a", label: "00:00 öncesi mutfakta gider" },
          { id: "p3_b", label: "00:00 – 02:00 arası pistte gider" },
          { id: "p3_c", label: "Hiçbir şey kırılmaz (imkansız ama)" },
        ]),
        createdById: admin.id,
      },
      {
        question: "DJ kabininde geceye damga vuran tür hangisi olur?",
        description: "En çok kalabalık toplayan set.",
        optionsJson: JSON.stringify([
          { id: "p4_a", label: "Türkçe Rap & Trap" },
          { id: "p4_b", label: "House / Melodic Techno" },
          { id: "p4_c", label: "2000'ler Türkçe Pop (her zaman kazanır)" },
        ]),
        createdById: admin.id,
      },
    ];
    for (const m of markets) {
      await prisma.predictionMarket.create({ data: m });
    }
    console.log(`Created ${markets.length} starter PredictionMarket items`);
  }

  // Starter Bulletin Board Notes
  const existingBoard = await prisma.boardNote.count();
  if (existingBoard === 0 && admin) {
    const notes = [
      {
        authorId: admin.id,
        content: "Bu sene sahne performansı yok — erken gelip yemek masasını kuran kazanır.",
        color: "cream",
        sticker: "★ 2026",
        posX: 8,
        posY: 14,
        rotation: -2.5,
      },
      {
        authorId: admin.id,
        content: "Büyük ödül açıklandı: 03:00 lideri büyük ödül ve şampiyonluk kupasının sahibi oluyor. İddia Borsası açık.",
        color: "vermilion",
        sticker: "ÖDÜL",
        posX: 38,
        posY: 22,
        rotation: 2,
      },
      {
        authorId: admin.id,
        content: "Sabah kahvaltısı için sucuk + filtre kahve lobisi kuruluyor, not bırakın.",
        color: "kraft",
        sticker: "06:00",
        posX: 66,
        posY: 12,
        rotation: -1.5,
      },
    ];
    for (const n of notes) {
      await prisma.boardNote.create({ data: n });
    }
    console.log(`Created ${notes.length} starter BoardNote pins`);
  }

  console.log("2026 seed complete.");
}

main()
  .catch((e) => {
    console.error("2026 seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
