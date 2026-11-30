"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme2026 } from "@/components/ThemeProvider";
import { GTA6_SCENE_EVENT } from "@/components/Gta6Overlay";

interface SeedParticle {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
}

function makeParticles(count: number, seedOffset = 1): SeedParticle[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + seedOffset * 17;
    const pseudo1 = ((n * 37 + 13) % 97) / 97;
    const pseudo2 = ((n * 53 + 29) % 89) / 89;
    const pseudo3 = ((n * 71 + 7) % 83) / 83;
    return {
      id: i,
      left: `${Math.round(pseudo1 * 96 + 2)}%`,
      top: `${Math.round(pseudo2 * 90 + 4)}%`,
      size: 2 + (n % 4),
      duration: `${7 + Math.round(pseudo3 * 9)}s`,
      delay: `${-((pseudo2 * 10).toFixed(1))}s`,
      opacity: 0.22 + pseudo1 * 0.45,
    };
  });
}

const SPARKS = makeParticles(18, 2);
const SNOW_FLAKES = makeParticles(24, 5);
const PIXEL_STARS = makeParticles(28, 9);
const RAIN_STREAKS = makeParticles(26, 13);
const SPORES = makeParticles(20, 21);

function MatrixRainCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const fontSize = 15;
    let columns = Math.ceil(width / fontSize);
    let drops = Array.from({ length: columns }, (_, i) => ((i * 7) % 40) - 20);
    const chars = "KIKI27アイウエオカキクケコ0123456789ABCDEF";

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      columns = Math.ceil(width / fontSize);
      drops = Array.from({ length: columns }, (_, i) => ((i * 7) % 40) - 20);
    };

    window.addEventListener("resize", handleResize);

    let lastTick = 0;
    const draw = (ts: number) => {
      animId = requestAnimationFrame(draw);
      if (ts - lastTick < 58) return;
      lastTick = ts;

      ctx.fillStyle = "rgba(4, 10, 5, 0.14)";
      ctx.fillRect(0, 0, width, height);
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor((drops[i] * 7 + i * 3) % chars.length) || 0];
        const isHead = drops[i] % 11 === 0;
        ctx.fillStyle = isHead ? "rgba(180, 255, 200, 0.72)" : "rgba(0, 230, 100, 0.34)";
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > height && ((drops[i] + i) % 19 === 0)) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    if (prefersReduced) {
      ctx.fillStyle = "rgba(4, 10, 5, 1)";
      ctx.fillRect(0, 0, width, height);
      ctx.font = `${fontSize}px monospace`;
      ctx.fillStyle = "rgba(0, 230, 100, 0.25)";
      for (let i = 0; i < columns; i++) {
        const y = ((i * 19) % Math.max(10, Math.floor(height / fontSize))) * fontSize;
        ctx.fillText(chars[i % chars.length], i * fontSize, y);
      }
    } else {
      animId = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full opacity-55"
      aria-hidden="true"
    />
  );
}

export default function ClubAtmosphere() {
  const pathname = usePathname();
  const { themeId, bgEnabled, activeTheme } = useTheme2026();
  const [gtaSceneIdx, setGtaSceneIdx] = useState(0);

  const isGtaActive = bgEnabled && themeId === "gta6";

  useEffect(() => {
    if (!isGtaActive) return;

    const handleSceneEvent = (e: Event) => {
      const idx = (e as CustomEvent<{ index?: number }>).detail?.index;
      if (typeof idx === "number") {
        setGtaSceneIdx(idx % 3);
      }
    };

    window.addEventListener(GTA6_SCENE_EVENT, handleSceneEvent);
    const interval = setInterval(() => {
      setGtaSceneIdx((prev) => {
        const next = (prev + 1) % 3;
        window.dispatchEvent(
          new CustomEvent(GTA6_SCENE_EVENT, { detail: { index: next } })
        );
        return next;
      });
    }, 24_000);

    return () => {
      window.removeEventListener(GTA6_SCENE_EVENT, handleSceneEvent);
      clearInterval(interval);
    };
  }, [isGtaActive]);

  if (pathname?.startsWith("/2025")) {
    return null;
  }

  const active = bgEnabled ? themeId : "obsidian";
  const gtaSlides = activeTheme.galleryImages || [];

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* GTA VI Multi-Scene Crossfading Vice City Artwork */}
      {active === "gta6" && gtaSlides.length > 0 ? (
        <>
          {gtaSlides.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt=""
              className={`absolute inset-0 w-full h-full object-cover gta-ken-burns transition-opacity duration-1000 ${
                idx === gtaSceneIdx % gtaSlides.length ? "opacity-55" : "opacity-0"
              }`}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(17,8,24,0.72) 0%, rgba(17,8,24,0.44) 48%, rgba(17,8,24,0.88) 100%)",
            }}
          />
        </>
      ) : (
        /* Generated High-Resolution Widescreen Artwork Layer (for custom themes) */
        active !== "obsidian" &&
        activeTheme.previewImage && (
          <>
            <img
              src={activeTheme.previewImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-45 transition-opacity duration-500"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--bg-ink) 74%, transparent) 0%, color-mix(in srgb, var(--bg-ink) 52%, transparent) 48%, color-mix(in srgb, var(--bg-ink) 88%, transparent) 100%)",
              }}
            />
          </>
        )
      )}

      {/* Subtle 35mm Film Grain always present */}
      <div className="absolute inset-0 film-grain" />

      {active === "doomsday" && (
        <>
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.06]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="doomHex"
                width="56"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M14 0 L42 0 L56 24 L42 48 L14 48 L0 24 Z"
                  fill="none"
                  stroke="#1ED77A"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#doomHex)" />
          </svg>
          <div className="absolute -right-28 top-10 w-[520px] h-[520px] opacity-25 theme-spin-slow">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <circle
                cx="100"
                cy="100"
                r="92"
                fill="none"
                stroke="#1ED77A"
                strokeWidth="0.7"
                strokeDasharray="6 4"
              />
              <circle
                cx="100"
                cy="100"
                r="76"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="0.5"
                strokeDasharray="2 5"
              />
              <polygon
                points="100,14 174,142 26,142"
                fill="none"
                stroke="#1ED77A"
                strokeWidth="0.5"
              />
            </svg>
          </div>
          {SPARKS.map((p) => (
            <span
              key={p.id}
              className="absolute bottom-0 rounded-full bg-[#1ED77A] theme-float-up"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
                opacity: p.opacity,
              }}
            />
          ))}
        </>
      )}

      {active === "dune" && (
        <>
          {SPARKS.map((p) => (
            <span
              key={p.id}
              className="absolute bottom-0 rounded-full bg-[#DF9A3E] theme-float-up"
              style={{
                left: p.left,
                width: `${Math.max(2, p.size - 1)}px`,
                height: `${Math.max(2, p.size - 1)}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
                opacity: p.opacity * 0.75,
              }}
            />
          ))}
        </>
      )}

      {active === "lotr" && (
        <>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] opacity-20 theme-spin-slow">
            <svg viewBox="0 0 300 300" className="w-full h-full">
              <defs>
                <path
                  id="ringScriptPath"
                  d="M150,150 m-118,0 a118,118 0 1,1 236,0 a118,118 0 1,1 -236,0"
                />
              </defs>
              <circle
                cx="150"
                cy="150"
                r="134"
                fill="none"
                stroke="#E5A93C"
                strokeWidth="1"
              />
              <circle
                cx="150"
                cy="150"
                r="102"
                fill="none"
                stroke="#E5A93C"
                strokeWidth="0.6"
                strokeDasharray="4 4"
              />
              <text
                fill="#E5A93C"
                fontSize="10.5"
                letterSpacing="7"
                fontFamily="serif"
                fontStyle="italic"
              >
                <textPath href="#ringScriptPath">
                  ASH NAZG DURBATULUK · ASH NAZG GIMBATUL · KIKI XXVII ·
                </textPath>
              </text>
            </svg>
          </div>
          {SPARKS.map((p) => (
            <span
              key={p.id}
              className="absolute bottom-0 rounded-full bg-[#E5A93C] theme-float-up"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
                opacity: p.opacity,
              }}
            />
          ))}
        </>
      )}

      {active === "arcade" && (
        <>
          <div
            className="absolute inset-x-0 bottom-0 h-[38vh] opacity-25 theme-grid-scroll"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(34,211,238,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,46,147,0.45) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              transform: "perspective(360px) rotateX(62deg) scale(1.7)",
              transformOrigin: "bottom center",
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 4px)",
            }}
          />
        </>
      )}

      {active === "pixel" && (
        <>
          {PIXEL_STARS.map((s) => (
            <span
              key={s.id}
              className="absolute bg-[#FACC15] theme-twinkle"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size + 1}px`,
                height: `${s.size + 1}px`,
                animationDuration: s.duration,
                animationDelay: s.delay,
              }}
            />
          ))}
          {SNOW_FLAKES.slice(0, 14).map((f) => (
            <span
              key={f.id}
              className="absolute top-0 bg-[#38BDF8] theme-snow-fall"
              style={{
                left: f.left,
                width: "4px",
                height: "4px",
                animationDuration: f.duration,
                animationDelay: f.delay,
                opacity: f.opacity,
              }}
            />
          ))}
        </>
      )}

      {active === "matrix" && <MatrixRainCanvas />}

      {active === "cyberpunk" && (
        <>
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(252,238,10,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,42,109,0.45) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
          {RAIN_STREAKS.map((r) => (
            <span
              key={r.id}
              className="absolute top-0 w-[1px] bg-gradient-to-b from-transparent via-[#05D9E8] to-transparent theme-rain-fall"
              style={{
                left: r.left,
                height: `${28 + r.size * 8}px`,
                animationDuration: `${2.2 + (r.id % 3)}s`,
                animationDelay: r.delay,
                opacity: r.opacity * 0.7,
              }}
            />
          ))}
        </>
      )}

      {active === "gotham" && (
        <>
          <div
            className="absolute left-1/2 bottom-[-15%] w-[420px] h-[115vh] -ml-[210px] origin-bottom theme-spotlight-sweep"
            style={{
              background:
                "linear-gradient(180deg, rgba(212,162,76,0.2) 0%, rgba(212,162,76,0.03) 70%, transparent 100%)",
              clipPath: "polygon(15% 0%, 85% 0%, 54% 100%, 46% 100%)",
            }}
          />
          {RAIN_STREAKS.map((r) => (
            <span
              key={r.id}
              className="absolute top-0 w-[1px] bg-[#94A3B8] theme-rain-fall"
              style={{
                left: r.left,
                height: `${24 + r.size * 6}px`,
                animationDuration: `${1.8 + (r.id % 3) * 0.6}s`,
                animationDelay: r.delay,
                opacity: r.opacity * 0.35,
              }}
            />
          ))}
        </>
      )}

      {active === "stranger" && (
        <>
          <div
            className="absolute inset-0 theme-storm-pulse"
            style={{
              background:
                "radial-gradient(circle at 50% 88%, rgba(229,9,20,0.2) 0%, transparent 72%)",
            }}
          />
          {SPORES.map((s) => (
            <span
              key={s.id}
              className="absolute bottom-0 rounded-full bg-[#E2D9EC] blur-[0.5px] theme-float-up"
              style={{
                left: s.left,
                width: `${s.size + 1}px`,
                height: `${s.size + 1}px`,
                animationDuration: `${10 + (s.id % 7)}s`,
                animationDelay: s.delay,
                opacity: s.opacity * 0.55,
              }}
            />
          ))}
        </>
      )}

      {active === "winter" && (
        <>
          {SNOW_FLAKES.map((f) => (
            <span
              key={f.id}
              className="absolute top-0 rounded-full bg-[#EEF5F2] theme-snow-fall"
              style={{
                left: f.left,
                width: `${f.size + 1}px`,
                height: `${f.size + 1}px`,
                animationDuration: f.duration,
                animationDelay: f.delay,
                opacity: f.opacity,
              }}
            />
          ))}
        </>
      )}

      {active === "vapor" && (
        <>
          {RAIN_STREAKS.map((r) => (
            <span
              key={r.id}
              className="absolute top-0 w-[1px] bg-gradient-to-b from-transparent via-[#FF6FA8] to-transparent theme-rain-fall"
              style={{
                left: r.left,
                height: `${32 + r.size * 7}px`,
                animationDuration: `${2.5 + (r.id % 4) * 0.5}s`,
                animationDelay: r.delay,
                opacity: r.opacity * 0.55,
              }}
            />
          ))}
        </>
      )}

      {active === "gta6" && (
        <>
          {/* Warm Vice City tropical twilight horizon glow */}
          <div
            className="absolute inset-x-0 bottom-0 h-[42vh] opacity-40"
            style={{
              background:
                "radial-gradient(ellipse at 50% 100%, rgba(255,77,166,0.28) 0%, rgba(255,138,76,0.14) 38%, rgba(46,230,214,0.08) 65%, transparent 100%)",
            }}
          />

          {/* Swaying outer-corner palm silhouettes (never block center UI) */}
          <svg
            viewBox="0 0 220 260"
            className="hidden sm:block absolute -left-8 -bottom-6 w-52 h-64 opacity-[0.22] gta-palm-sway origin-bottom-left text-[#090311]"
            fill="currentColor"
          >
            <path d="M18 260 C28 190 42 135 66 84 C60 86 52 92 48 96 C58 76 74 62 94 56 C86 44 70 36 52 38 C76 26 98 30 114 48 C124 30 144 20 166 24 C146 32 134 44 128 58 C148 50 172 52 192 66 C166 64 146 70 130 82 C152 84 172 96 184 114 C162 104 140 98 118 98 C128 114 132 132 130 150 C118 130 104 112 88 96 C66 145 50 200 42 260 Z" />
          </svg>
          <svg
            viewBox="0 0 220 260"
            className="hidden sm:block absolute -right-8 -bottom-6 w-52 h-64 opacity-[0.22] gta-palm-sway origin-bottom-right text-[#090311] -scale-x-100"
            fill="currentColor"
          >
            <path d="M18 260 C28 190 42 135 66 84 C60 86 52 92 48 96 C58 76 74 62 94 56 C86 44 70 36 52 38 C76 26 98 30 114 48 C124 30 144 20 166 24 C146 32 134 44 128 58 C148 50 172 52 192 66 C166 64 146 70 130 82 C152 84 172 96 184 114 C162 104 140 98 118 98 C128 114 132 132 130 150 C118 130 104 112 88 96 C66 145 50 200 42 260 Z" />
          </svg>

          {/* Vice sunset bokeh particles (pink, golden peach, turquoise) */}
          {SPARKS.map((p) => {
            const colors = ["#FF4DA6", "#FFD166", "#2EE6D6"];
            return (
              <span
                key={p.id}
                className="absolute bottom-0 rounded-full theme-float-up"
                style={{
                  left: p.left,
                  width: `${p.size + 1}px`,
                  height: `${p.size + 1}px`,
                  backgroundColor: colors[p.id % colors.length],
                  animationDuration: p.duration,
                  animationDelay: p.delay,
                  opacity: p.opacity * 0.65,
                }}
              />
            );
          })}
        </>
      )}
    </div>
  );
}
