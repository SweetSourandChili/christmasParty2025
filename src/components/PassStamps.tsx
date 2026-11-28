"use client";

export interface StampEventInput {
  eventId: string;
  title: string;
  category: string;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const CATEGORY_COLORS: Record<string, string> = {
  DJ: "border-[#E52E2D] text-[#E52E2D]",
  RAP: "border-[#ECE9E1] text-[#ECE9E1]",
  DINNER: "border-amber-300/80 text-amber-300",
  DRINKS: "border-emerald-300/80 text-emerald-300",
  GAME: "border-cyan-300/80 text-cyan-300",
  AFTERPARTY: "border-[#E52E2D] text-[#E52E2D]",
  OTHER: "border-[#9A968C] text-[#ECE9E1]",
};

export default function PassStamps({
  events,
  stayTierName,
  is2025Member,
  inSecretSanta,
  kikiPoints,
  completedMissionsCount,
}: {
  events: StampEventInput[];
  stayTierName: string;
  is2025Member: boolean;
  inSecretSanta: boolean;
  kikiPoints?: number;
  completedMissionsCount?: number;
}) {
  const stamps: {
    key: string;
    label: string;
    sub: string;
    colorClass: string;
    rotation: number;
    rounded: boolean;
  }[] = [];

  // Stay stamp
  stamps.push({
    key: "stay",
    label: stayTierName.slice(0, 18),
    sub: "KONAKLAMA",
    colorClass: "border-[#ECE9E1]/70 text-[#ECE9E1]",
    rotation: -2,
    rounded: false,
  });

  // Dynamic stamps for EVERY joined Event2026
  for (const ev of events) {
    const h = hashSeed(ev.eventId + ev.title);
    const rot = ((h % 9) - 4) * 1.1; // -4.4deg to +4.4deg
    stamps.push({
      key: ev.eventId,
      label: ev.title.slice(0, 20),
      sub: ev.category,
      colorClass: CATEGORY_COLORS[ev.category] || CATEGORY_COLORS.OTHER,
      rotation: rot,
      rounded: h % 2 === 0,
    });
  }

  if (is2025Member) {
    stamps.push({
      key: "vet25",
      label: "GEÇEN SENE ’26",
      sub: "ARŞİV",
      colorClass: "border-amber-400/80 text-amber-300",
      rotation: 3,
      rounded: true,
    });
  }

  if (inSecretSanta) {
    stamps.push({
      key: "santa",
      label: "ÇEKİLİŞTE",
      sub: "HEDİYE",
      colorClass: "border-[#E52E2D] text-[#E52E2D]",
      rotation: -3,
      rounded: false,
    });
  }

  if ((completedMissionsCount || 0) > 0) {
    stamps.push({
      key: "missions",
      label: `${completedMissionsCount} GÖREV`,
      sub: "AJAN",
      colorClass: "border-emerald-400/80 text-emerald-300",
      rotation: 2.5,
      rounded: true,
    });
  }

  if ((kikiPoints || 0) > 1000) {
    stamps.push({
      key: "kp",
      label: `${kikiPoints} KP`,
      sub: "BORSA",
      colorClass: "border-amber-300/80 text-amber-200",
      rotation: -1.5,
      rounded: false,
    });
  }

  return (
    <div className="pt-5 mt-5 border-t border-[#ECE9E1]/15">
      <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C] mb-3">
        KART MÜHÜRLERİ · {stamps.length} AKTİF DAMGA
      </div>
      <div className="flex flex-wrap gap-2.5">
        {stamps.map((s) => (
          <div
            key={s.key}
            style={{ transform: `rotate(${s.rotation}deg)` }}
            className={`stamp-badge ${s.colorClass} ${
              s.rounded ? "rounded-full px-3" : "rounded-[2px]"
            }`}
          >
            <span lang="en" className="opacity-65 text-[8px] uppercase">{s.sub}·</span>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
