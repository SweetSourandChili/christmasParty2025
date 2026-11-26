"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);

  // Clear loading bar when route changes
  useEffect(() => {
    setNavigating(false);
  }, [pathname, searchParams]);

  // Trigger top bar immediately on internal anchor clicks
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.getAttribute("target") === "_blank") return;

      const current =
        pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : "");
      if (href !== current && href !== pathname) {
        setNavigating(true);
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, searchParams]);

  // Safety timeout so it never stays stuck
  useEffect(() => {
    if (!navigating) return;
    const t = setTimeout(() => setNavigating(false), 8000);
    return () => clearTimeout(t);
  }, [navigating]);

  if (!navigating) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] pointer-events-none">
      <div className="h-[2px] w-full bg-[#ECE9E1]/15 overflow-hidden">
        <div className="h-full w-2/5 bg-[#E52E2D] animate-[marqueeScroll_0.9s_linear_infinite]" />
      </div>
    </div>
  );
}
