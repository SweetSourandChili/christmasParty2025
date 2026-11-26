"use client";

export default function Avatar({
  name,
  avatarUrl,
  size = "md",
  is2025Member = false,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  is2025Member?: boolean;
}) {
  const sizes = {
    xs: "w-6 h-6 text-[10px]",
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };

  const initials = (name || "K")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative inline-flex shrink-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`${sizes[size]} rounded-full object-cover border border-white/20 bg-zinc-900`}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full bg-gradient-to-br from-[#ff124f] via-[#7c1238] to-[#1a1a2e] text-white font-bold flex items-center justify-center border border-white/20`}
        >
          {initials}
        </div>
      )}
      {is2025Member && (
        <span
          title="2025 Veteran"
          className="absolute -bottom-1 -right-1 px-1 py-[1px] rounded-full bg-amber-400 text-black text-[9px] font-mono-code font-bold border border-black leading-none"
        >
          25
        </span>
      )}
    </div>
  );
}
