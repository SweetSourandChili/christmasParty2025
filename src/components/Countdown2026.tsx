"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageProvider";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
}

export default function Countdown2026({
  targetDate = "2026-12-31T20:00:00+03:00",
  compact = false,
}: {
  targetDate?: string;
  compact?: boolean;
}) {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    started: false,
  });

  useEffect(() => {
    setMounted(true);
    const targetMs = new Date(targetDate).getTime();

    const calc = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
      }
      return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        started: false,
      };
    };

    setTimeLeft(calc());
    const id = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const labels =
    language === "tr"
      ? { d: "GÜN", h: "SAAT", m: "DK", s: "SN", live: "KAPI AÇILDI · İÇERİDEYİZ" }
      : { d: "DAYS", h: "HRS", m: "MIN", s: "SEC", live: "DOORS OPEN · WE ARE LIVE" };

  if (!mounted) {
    return (
      <div className="grid grid-cols-4 border border-[#ECE9E1]/15 divide-x divide-[#ECE9E1]/15">
        {[labels.d, labels.h, labels.m, labels.s].map((l) => (
          <div key={l} className="px-3 py-3 text-center">
            <div className="font-serif-editorial text-3xl text-[#ECE9E1]">--</div>
            <div className="font-mono-code text-[10px] tracking-widest text-[#9A968C] mt-1">
              {l}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (timeLeft.started) {
    return (
      <div className="inline-flex items-center gap-2.5 px-4 py-2 border border-[#E52E2D] bg-[#E52E2D]/15 text-[#ECE9E1] font-mono-code text-xs tracking-widest">
        <span className="w-2 h-2 rounded-full bg-[#E52E2D] animate-pulse" />
        {labels.live}
      </div>
    );
  }

  const cells = [
    { value: timeLeft.days, label: labels.d },
    { value: timeLeft.hours, label: labels.h },
    { value: timeLeft.minutes, label: labels.m },
    { value: timeLeft.seconds, label: labels.s },
  ];

  return (
    <div className="grid grid-cols-4 border border-[#ECE9E1]/15 divide-x divide-[#ECE9E1]/15 bg-[#151513]">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className={`text-center min-w-0 ${compact ? "px-1.5 sm:px-2.5 py-2 sm:py-2.5" : "px-2 sm:px-3 py-4"}`}
        >
          <div
            className={`font-serif-editorial tabular-nums leading-none text-[#ECE9E1] ${
              compact ? "text-xl sm:text-3xl" : "text-2xl sm:text-5xl"
            }`}
          >
            {String(cell.value).padStart(2, "0")}
          </div>
          <div className="text-[10px] font-mono-code tracking-[0.18em] text-[#9A968C] mt-1.5">
            {cell.label}
          </div>
        </div>
      ))}
    </div>
  );
}
