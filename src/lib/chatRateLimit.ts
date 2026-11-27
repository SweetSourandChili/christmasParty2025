const USER_MINUTE_LIMIT = 15;
const GLOBAL_MINUTE_LIMIT = 60;
const WINDOW_MS = 60_000;

interface UserBucket {
  minuteTimestamps: number[];
}

interface GlobalBucket {
  minuteTimestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __kikiChatUsers?: Map<string, UserBucket>;
  __kikiChatGlobal?: GlobalBucket;
  __kikiGeminiCooldownUntil?: number;
};

export interface ChatLimitResult {
  allowed: boolean;
  reason?: "user_minute" | "global_minute";
}

export function markGeminiQuotaCooldown(durationMs = 60_000): void {
  globalForRateLimit.__kikiGeminiCooldownUntil = Date.now() + Math.max(5_000, durationMs);
}

export function isGeminiInCooldown(now = Date.now()): boolean {
  const until = globalForRateLimit.__kikiGeminiCooldownUntil || 0;
  return until > now;
}

export function resetGeminiQuotaCooldown(): void {
  globalForRateLimit.__kikiGeminiCooldownUntil = 0;
}

export function checkAndConsumeChatLimit(clientKey: string): ChatLimitResult {
  const now = Date.now();

  if (!globalForRateLimit.__kikiChatUsers) {
    globalForRateLimit.__kikiChatUsers = new Map();
  }
  if (!globalForRateLimit.__kikiChatGlobal) {
    globalForRateLimit.__kikiChatGlobal = {
      minuteTimestamps: [],
    };
  }

  const users = globalForRateLimit.__kikiChatUsers;
  const globalBucket = globalForRateLimit.__kikiChatGlobal;

  globalBucket.minuteTimestamps = globalBucket.minuteTimestamps.filter(
    (t) => now - t < WINDOW_MS
  );

  let userBucket = users.get(clientKey);
  if (!userBucket) {
    userBucket = { minuteTimestamps: [] };
    users.set(clientKey, userBucket);
  }
  userBucket.minuteTimestamps = userBucket.minuteTimestamps.filter(
    (t) => now - t < WINDOW_MS
  );

  if (globalBucket.minuteTimestamps.length >= GLOBAL_MINUTE_LIMIT) {
    return {
      allowed: false,
      reason: "global_minute",
    };
  }

  if (userBucket.minuteTimestamps.length >= USER_MINUTE_LIMIT) {
    return {
      allowed: false,
      reason: "user_minute",
    };
  }

  globalBucket.minuteTimestamps.push(now);
  userBucket.minuteTimestamps.push(now);

  return {
    allowed: true,
  };
}
