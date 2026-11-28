export interface FlashMissionClaimData {
  id: string;
  userId: string;
  userName: string;
  avatarUrl: string | null;
  proofNote: string | null;
  pointsAwarded: number;
  createdAt: string;
}

export interface FlashMissionData {
  id: string;
  title: string;
  description: string;
  rewardPoints: number;
  maxWinners: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  claims: FlashMissionClaimData[];
  claimedByMe?: boolean;
}

export interface FlashMissionPreset {
  title: string;
  description: string;
  rewardPoints: number;
  maxWinners: number;
  durationMinutes: number;
}

export const FLASH_MISSION_PRESETS: FlashMissionPreset[] = [
  {
    title: "2026 Pozu Flaş Görevi",
    description: "İlk 3 kişi biriyle 2026 pozunu çekip Duvar’a atsın.",
    rewardPoints: 150,
    maxWinners: 3,
    durationMinutes: 10,
  },
  {
    title: "Grup Şerefe Anı",
    description: "İlk 4 kişi en az 3 kişilik kadeh/içecek fotoğrafı yüklesin.",
    rewardPoints: 140,
    maxWinners: 4,
    durationMinutes: 10,
  },
  {
    title: "DJ Kabini İstek Yağmuru",
    description: "İlk 5 kişi Program & DJ sekmesine gecenin yükselten parçasını yazsın.",
    rewardPoints: 100,
    maxWinners: 5,
    durationMinutes: 8,
  },
  {
    title: "En İyi Kombin Yakalaması",
    description: "İlk 3 kişi gecenin en iddialı kombinini yakalayıp Duvar’da etiketlesin.",
    rewardPoints: 180,
    maxWinners: 3,
    durationMinutes: 12,
  },
  {
    title: "Mantar Pano İmzası",
    description: "İlk 5 kişi Ana Sayfa panosuna geceye dair hızlı bir not bıraksın.",
    rewardPoints: 110,
    maxWinners: 5,
    durationMinutes: 10,
  },
];

export type FlashMissionStatus = "ACTIVE" | "FULL" | "EXPIRED" | "CLOSED";

export function evaluateFlashMissionState(
  mission: Pick<
    FlashMissionData,
    "isActive" | "endsAt" | "maxWinners" | "claims"
  > | null | undefined,
  nowMs: number = Date.now()
): {
  status: FlashMissionStatus;
  remainingMs: number;
  remainingLabel: string;
  spotsLeft: number;
  isClaimable: boolean;
} {
  if (!mission || !mission.isActive) {
    return {
      status: "CLOSED",
      remainingMs: 0,
      remainingLabel: "00:00",
      spotsLeft: 0,
      isClaimable: false,
    };
  }

  const endMs = new Date(mission.endsAt).getTime();
  const remainingMs = Math.max(0, endMs - nowMs);
  const totalSecs = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const remainingLabel = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const spotsLeft = Math.max(0, mission.maxWinners - mission.claims.length);

  if (remainingMs <= 0) {
    return {
      status: "EXPIRED",
      remainingMs: 0,
      remainingLabel: "00:00",
      spotsLeft,
      isClaimable: false,
    };
  }

  if (spotsLeft <= 0) {
    return {
      status: "FULL",
      remainingMs,
      remainingLabel,
      spotsLeft: 0,
      isClaimable: false,
    };
  }

  return {
    status: "ACTIVE",
    remainingMs,
    remainingLabel,
    spotsLeft,
    isClaimable: true,
  };
}
