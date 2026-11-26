const USER_MINUTE_LIMIT = 5;
const USER_DAILY_LIMIT = 20;
const GLOBAL_MINUTE_LIMIT = 10;
const GLOBAL_DAILY_LIMIT = 200;
const WINDOW_MS = 60_000;

interface UserBucket {
  day: string;
  dayCount: number;
  minuteTimestamps: number[];
}

interface GlobalBucket {
  day: string;
  dayCount: number;
  minuteTimestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __kikiChatUsers?: Map<string, UserBucket>;
  __kikiChatGlobal?: GlobalBucket;
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface ChatLimitResult {
  allowed: boolean;
  reason?: "user_minute" | "user_daily" | "global_minute" | "global_daily";
  remainingUserToday: number;
  remainingGlobalToday: number;
}

export function checkAndConsumeChatLimit(clientKey: string): ChatLimitResult {
  const now = Date.now();
  const today = todayKey();

  if (!globalForRateLimit.__kikiChatUsers) {
    globalForRateLimit.__kikiChatUsers = new Map();
  }
  if (!globalForRateLimit.__kikiChatGlobal) {
    globalForRateLimit.__kikiChatGlobal = {
      day: today,
      dayCount: 0,
      minuteTimestamps: [],
    };
  }

  const users = globalForRateLimit.__kikiChatUsers;
  const globalBucket = globalForRateLimit.__kikiChatGlobal;

  if (globalBucket.day !== today) {
    globalBucket.day = today;
    globalBucket.dayCount = 0;
    globalBucket.minuteTimestamps = [];
    users.clear();
  }

  globalBucket.minuteTimestamps = globalBucket.minuteTimestamps.filter(
    (t) => now - t < WINDOW_MS
  );

  let userBucket = users.get(clientKey);
  if (!userBucket || userBucket.day !== today) {
    userBucket = { day: today, dayCount: 0, minuteTimestamps: [] };
    users.set(clientKey, userBucket);
  }
  userBucket.minuteTimestamps = userBucket.minuteTimestamps.filter(
    (t) => now - t < WINDOW_MS
  );

  if (globalBucket.dayCount >= GLOBAL_DAILY_LIMIT) {
    return {
      allowed: false,
      reason: "global_daily",
      remainingUserToday: Math.max(0, USER_DAILY_LIMIT - userBucket.dayCount),
      remainingGlobalToday: 0,
    };
  }

  if (globalBucket.minuteTimestamps.length >= GLOBAL_MINUTE_LIMIT) {
    return {
      allowed: false,
      reason: "global_minute",
      remainingUserToday: Math.max(0, USER_DAILY_LIMIT - userBucket.dayCount),
      remainingGlobalToday: Math.max(0, GLOBAL_DAILY_LIMIT - globalBucket.dayCount),
    };
  }

  if (userBucket.dayCount >= USER_DAILY_LIMIT) {
    return {
      allowed: false,
      reason: "user_daily",
      remainingUserToday: 0,
      remainingGlobalToday: Math.max(0, GLOBAL_DAILY_LIMIT - globalBucket.dayCount),
    };
  }

  if (userBucket.minuteTimestamps.length >= USER_MINUTE_LIMIT) {
    return {
      allowed: false,
      reason: "user_minute",
      remainingUserToday: Math.max(0, USER_DAILY_LIMIT - userBucket.dayCount),
      remainingGlobalToday: Math.max(0, GLOBAL_DAILY_LIMIT - globalBucket.dayCount),
    };
  }

  globalBucket.dayCount += 1;
  globalBucket.minuteTimestamps.push(now);
  userBucket.dayCount += 1;
  userBucket.minuteTimestamps.push(now);

  return {
    allowed: true,
    remainingUserToday: Math.max(0, USER_DAILY_LIMIT - userBucket.dayCount),
    remainingGlobalToday: Math.max(0, GLOBAL_DAILY_LIMIT - globalBucket.dayCount),
  };
}
