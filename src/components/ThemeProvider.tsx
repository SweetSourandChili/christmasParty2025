"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getThemeById, ThemeDefinition, ThemeId } from "@/lib/themes2026";
import { playThemeShift } from "@/lib/soundFx";

const THEME_STORAGE_KEY = "kiki26_theme_id";
const BG_STORAGE_KEY = "kiki26_bg_enabled";

export type TransitionMode = "portal" | "pixel" | "curtain" | "vice";

export interface ThemeTransitionState {
  targetTheme: ThemeDefinition;
  mode: TransitionMode;
  key: number;
}

function getTransitionMode(id: ThemeId): TransitionMode {
  if (id === "gta6") return "vice";
  if (id === "doomsday" || id === "lotr" || id === "stranger") return "portal";
  if (id === "pixel" || id === "arcade" || id === "cyberpunk" || id === "matrix") {
    return "pixel";
  }
  return "curtain";
}

interface ThemeContextValue {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  bgEnabled: boolean;
  setBgEnabled: (enabled: boolean) => void;
  pickerOpen: boolean;
  setPickerOpen: (open: boolean) => void;
  activeTheme: ThemeDefinition;
  transition: ThemeTransitionState | null;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>("obsidian");
  const [bgEnabled, setBgEnabledState] = useState<boolean>(true);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState(false);
  const [transition, setTransition] = useState<ThemeTransitionState | null>(
    null
  );

  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const savedBg = localStorage.getItem(BG_STORAGE_KEY);
      if (savedTheme) {
        setThemeIdState(getThemeById(savedTheme).id);
      }
      if (savedBg === "0") {
        setBgEnabledState(false);
      }
    } catch {
      // silent
    }
    setHydrated(true);

    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const effectiveTheme = bgEnabled ? themeId : "obsidian";
    document.documentElement.dataset.theme = effectiveTheme;
    document.documentElement.dataset.bgEnabled = bgEnabled ? "1" : "0";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
      localStorage.setItem(BG_STORAGE_KEY, bgEnabled ? "1" : "0");
    } catch {
      // silent
    }
  }, [themeId, bgEnabled, hydrated]);

  const scheduleSwitch = useCallback(
    (nextTheme: ThemeId, nextBg: boolean, autoClosePicker: boolean) => {
      const currentEffective = bgEnabled ? themeId : "obsidian";
      const nextEffective = nextBg ? nextTheme : "obsidian";

      if (currentEffective === nextEffective && nextBg === bgEnabled) {
        if (autoClosePicker) setPickerOpen(false);
        return;
      }

      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        setThemeIdState(nextTheme);
        setBgEnabledState(nextBg);
        if (autoClosePicker) setPickerOpen(false);
        return;
      }

      playThemeShift(nextEffective);
      setTransition({
        targetTheme: getThemeById(nextEffective),
        mode: getTransitionMode(nextEffective),
        key: Date.now(),
      });

      swapTimerRef.current = setTimeout(() => {
        setThemeIdState(nextTheme);
        setBgEnabledState(nextBg);
        if (autoClosePicker) setPickerOpen(false);
      }, 220);

      endTimerRef.current = setTimeout(() => {
        setTransition(null);
      }, 720);
    },
    [themeId, bgEnabled]
  );

  const setThemeId = useCallback(
    (id: ThemeId) => {
      const nextBg = id === "obsidian" ? true : true;
      scheduleSwitch(id, nextBg, true);
    },
    [scheduleSwitch]
  );

  const setBgEnabled = useCallback(
    (enabled: boolean) => {
      scheduleSwitch(themeId, enabled, false);
    },
    [themeId, scheduleSwitch]
  );

  const activeTheme = useMemo(
    () => getThemeById(bgEnabled ? themeId : "obsidian"),
    [themeId, bgEnabled]
  );

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        setThemeId,
        bgEnabled,
        setBgEnabled,
        pickerOpen,
        setPickerOpen,
        activeTheme,
        transition,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme2026(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      themeId: "obsidian",
      setThemeId: () => {},
      bgEnabled: true,
      setBgEnabled: () => {},
      pickerOpen: false,
      setPickerOpen: () => {},
      activeTheme: getThemeById("obsidian"),
      transition: null,
    };
  }
  return ctx;
}
