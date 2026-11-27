export interface EventCalloutInput {
  calledEventId?: string | null;
  calledEventTitle?: string | null;
  calledEventIcon?: string | null;
  calledEventNote?: string | null;
  calledEventStartsAt?: string | Date | null;
}

export interface EventCalloutState {
  active: boolean;
  status: "IDLE" | "COUNTDOWN" | "LIVE_NOW";
  eventId: string | null;
  title: string | null;
  icon: string;
  note: string | null;
  startsAtIso: string | null;
  remainingMs: number;
  countdownLabel: string;
}

export const CALLOUT_LIVE_WINDOW_MS = 30 * 60 * 1000;

export function formatCountdownMs(ms: number): string {
  const safeSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatEventCalloutState(
  input: EventCalloutInput | null | undefined,
  nowMs = Date.now()
): EventCalloutState {
  const title = input?.calledEventTitle?.trim() || null;
  const rawStartsAt = input?.calledEventStartsAt;
  if (!title || !rawStartsAt) {
    return {
      active: false,
      status: "IDLE",
      eventId: null,
      title: null,
      icon: "⚡",
      note: null,
      startsAtIso: null,
      remainingMs: 0,
      countdownLabel: "00:00",
    };
  }

  const startsAt =
    rawStartsAt instanceof Date ? rawStartsAt : new Date(rawStartsAt);
  const startsAtMs = startsAt.getTime();
  if (!Number.isFinite(startsAtMs)) {
    return {
      active: false,
      status: "IDLE",
      eventId: null,
      title: null,
      icon: "⚡",
      note: null,
      startsAtIso: null,
      remainingMs: 0,
      countdownLabel: "00:00",
    };
  }

  const diffMs = startsAtMs - nowMs;
  if (diffMs < -CALLOUT_LIVE_WINDOW_MS) {
    return {
      active: false,
      status: "IDLE",
      eventId: input?.calledEventId ?? null,
      title,
      icon: input?.calledEventIcon?.trim() || "⚡",
      note: input?.calledEventNote?.trim() || null,
      startsAtIso: startsAt.toISOString(),
      remainingMs: 0,
      countdownLabel: "00:00",
    };
  }

  if (diffMs > 0) {
    return {
      active: true,
      status: "COUNTDOWN",
      eventId: input?.calledEventId ?? null,
      title,
      icon: input?.calledEventIcon?.trim() || "⚡",
      note: input?.calledEventNote?.trim() || null,
      startsAtIso: startsAt.toISOString(),
      remainingMs: diffMs,
      countdownLabel: formatCountdownMs(diffMs),
    };
  }

  return {
    active: true,
    status: "LIVE_NOW",
    eventId: input?.calledEventId ?? null,
    title,
    icon: input?.calledEventIcon?.trim() || "⚡",
    note: input?.calledEventNote?.trim() || null,
    startsAtIso: startsAt.toISOString(),
    remainingMs: 0,
    countdownLabel: "00:00",
  };
}
