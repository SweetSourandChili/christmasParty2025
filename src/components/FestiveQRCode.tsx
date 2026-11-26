"use client";

import { useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  QRCodeDecoderErrorCorrectionLevel,
  QRCodeEncoder,
} from "@zxing/library";

export type QRVariant = "champagne" | "crimson" | "classic";

interface FestiveQRCodeProps {
  value: string;
  size?: number;
  variant?: QRVariant;
  vipLabel?: string;
}

function inFinderZone(x: number, y: number, n: number): boolean {
  if (x < 8 && y < 8) return true;
  if (x >= n - 8 && y < 8) return true;
  if (x < 8 && y >= n - 8) return true;
  return false;
}

export default function FestiveQRCode({
  value,
  size = 160,
  variant = "champagne",
  vipLabel,
}: FestiveQRCodeProps) {
  const encoded = useMemo(() => {
    if (!value || variant === "classic") return null;
    try {
      const qr = QRCodeEncoder.encode(value, QRCodeDecoderErrorCorrectionLevel.H);
      const matrix = qr.getMatrix();
      const n = matrix.getWidth();
      const bits: boolean[][] = [];
      for (let y = 0; y < n; y++) {
        const row: boolean[] = [];
        for (let x = 0; x < n; x++) {
          row.push(matrix.get(x, y) === 1);
        }
        bits.push(row);
      }
      return { n, bits };
    } catch {
      return null;
    }
  }, [value, variant]);

  if (variant === "classic" || !encoded) {
    return (
      <div
        className="inline-flex flex-col items-center bg-[#FAF7F0] p-3 border border-black/20"
        style={{ width: size + 24 }}
      >
        <QRCodeSVG
          value={value || "https://kiki.local"}
          size={size}
          level="H"
          includeMargin={false}
          bgColor="#FAF7F0"
          fgColor="#0E0E0D"
        />
        <span
          lang="en"
          className="mt-1.5 font-mono text-[9px] tracking-[0.22em] text-black/60 uppercase"
        >
          {vipLabel || "KIKI ’27"}
        </span>
      </div>
    );
  }

  const { n, bits } = encoded;
  // 4-module quiet zone + 2.4-module outer decorative Art Deco frame on each side
  const quiet = 4;
  const outer = 2.4;
  const offset = quiet + outer;
  const total = n + offset * 2;
  const center = offset + n / 2;
  const clearRadius = n * 0.135;

  const isCrimson = variant === "crimson";
  const accentHex = isCrimson ? "#C82221" : "#B88A2E";
  const accentLightHex = isCrimson ? "#E52E2D" : "#D9B056";
  const gradStart = "#11100E";
  const gradEnd = isCrimson ? "#361111" : "#271F14";
  const gradId = isCrimson ? "kikiQrGradCrimson" : "kikiQrGradChampagne";

  const finderCoords: Array<[number, number]> = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ];

  const dataModules: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!bits[y][x]) continue;
      if (inFinderZone(x, y, n)) continue;
      const dist = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2);
      if (dist < clearRadius + 0.35) continue;
      dataModules.push({ x, y });
    }
  }

  return (
    <div
      className="inline-flex flex-col items-center bg-[#FAF7F0] p-2.5 border shadow-sm select-none"
      style={{
        borderColor: isCrimson ? "rgba(200,34,33,0.45)" : "rgba(184,138,46,0.5)",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${total} ${total}`}
        role="img"
        aria-label="KIKI 26 Designer QR Pass"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradStart} />
            <stop offset="100%" stopColor={gradEnd} />
          </linearGradient>
        </defs>

        {/* Warm Ivory Quiet Background */}
        <rect x={0} y={0} width={total} height={total} fill="#FAF7F0" />

        {/* Outer Art Deco New Year Hairline Frame (strictly outside the 4-module quiet zone) */}
        <rect
          x={0.75}
          y={0.75}
          width={total - 1.5}
          height={total - 1.5}
          fill="none"
          stroke={accentHex}
          strokeWidth={0.22}
          strokeOpacity={0.7}
        />
        <rect
          x={1.45}
          y={1.45}
          width={total - 2.9}
          height={total - 2.9}
          fill="none"
          stroke={accentLightHex}
          strokeWidth={0.12}
          strokeOpacity={0.55}
        />

        {/* Corner Art Deco Brackets & 4-Point New Year Stars */}
        {[
          [1.6, 1.6],
          [total - 1.6, 1.6],
          [1.6, total - 1.6],
          [total - 1.6, total - 1.6],
        ].map(([cx, cy], idx) => (
          <g key={idx} transform={`translate(${cx}, ${cy})`}>
            <path
              d="M 0 -0.95 L 0.22 -0.22 L 0.95 0 L 0.22 0.22 L 0 0.95 L -0.22 0.22 L -0.95 0 L -0.22 -0.22 Z"
              fill={accentHex}
            />
          </g>
        ))}

        {/* Festive Micro Stars along Top/Bottom outer rim */}
        <path
          d={`M ${center} 0.55 L ${center + 0.18} 0.98 L ${center + 0.62} 1.15 L ${center + 0.18} 1.32 L ${center} 1.75 L ${center - 0.18} 1.32 L ${center - 0.62} 1.15 L ${center - 0.18} 0.98 Z`}
          fill={accentHex}
        />
        <path
          d={`M ${center} ${total - 1.75} L ${center + 0.18} ${total - 1.32} L ${center + 0.62} ${total - 1.15} L ${center + 0.18} ${total - 0.98} L ${center} ${total - 0.55} L ${center - 0.18} ${total - 0.98} L ${center - 0.62} ${total - 1.15} L ${center - 0.18} ${total - 1.32} Z`}
          fill={accentHex}
        />

        {/* Rounded Facet Data Modules */}
        <g fill={`url(#${gradId})`}>
          {dataModules.map(({ x, y }) => (
            <rect
              key={`${x}-${y}`}
              x={offset + x + 0.08}
              y={offset + y + 0.08}
              width={0.84}
              height={0.84}
              rx={0.28}
            />
          ))}
        </g>

        {/* Three Ornate 7x7 Finder Eyes (exact 1:1:3:1:1 contrast maintained) */}
        {finderCoords.map(([fx, fy], idx) => (
          <g key={idx}>
            <rect
              x={offset + fx}
              y={offset + fy}
              width={7}
              height={7}
              rx={1.6}
              fill="#11100E"
            />
            <rect
              x={offset + fx + 1}
              y={offset + fy + 1}
              width={5}
              height={5}
              rx={1.0}
              fill="#FAF7F0"
            />
            <rect
              x={offset + fx + 2}
              y={offset + fy + 2}
              width={3}
              height={3}
              rx={0.75}
              fill="#11100E"
            />
            {/* Delicate inner accent glint at finder center */}
            <circle
              cx={offset + fx + 3.5}
              cy={offset + fy + 3.5}
              r={0.42}
              fill={accentLightHex}
            />
          </g>
        ))}

        {/* Center New Year '26 Medallion */}
        <g transform={`translate(${center}, ${center})`}>
          <circle r={clearRadius - 0.15} fill="#FAF7F0" />
          <circle
            r={clearRadius - 0.55}
            fill="#141311"
            stroke={accentHex}
            strokeWidth={0.35}
          />
          <circle
            r={clearRadius - 1.15}
            fill="none"
            stroke={accentLightHex}
            strokeWidth={0.14}
            strokeOpacity={0.75}
          />
          {/* Top mini New Year star inside crest */}
          <path
            d={`M 0 ${-(clearRadius - 1.55)} L 0.22 ${-(clearRadius - 2.05)} L 0.7 ${-(clearRadius - 2.2)} L 0.22 ${-(clearRadius - 2.35)} L 0 ${-(clearRadius - 2.85)} L -0.22 ${-(clearRadius - 2.35)} L -0.7 ${-(clearRadius - 2.2)} L -0.22 ${-(clearRadius - 2.05)} Z`}
            fill={accentLightHex}
          />
          <text
            x={0}
            y={clearRadius * 0.34}
            textAnchor="middle"
            fill="#FAF7F0"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="700"
            fontSize={clearRadius * 0.92}
            letterSpacing="-0.15"
          >
            ’27
          </text>
        </g>
      </svg>

      <div
        lang="en"
        className="mt-1.5 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.2em] uppercase text-[#271F14]/80"
      >
        <span style={{ color: accentHex }}>✦</span>
        <span>{vipLabel || "KIKI ’27 · NEW YEAR PASS"}</span>
        <span style={{ color: accentHex }}>✦</span>
      </div>
    </div>
  );
}
