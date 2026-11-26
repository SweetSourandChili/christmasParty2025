import { Prisma } from "@prisma/client";

/**
 * Legacy 2025 accounts stay safely preserved in MongoDB (and remain visible
 * in the /2025 archive and able to sign in anytime), but are excluded from all
 * active 2027 guest lists, leaderboards, @mentions, mission targets, awards,
 * and notifications until they sign in or enroll for the new edition at least once.
 */
export const ACTIVE_2026_USER_WHERE: Prisma.UserWhereInput = {
  OR: [
    { lastLogin2026At: { isSet: true, not: null } },
    { enrollment2026: { isNot: null } },
  ],
};

export const DORMANT_2025_USER_WHERE: Prisma.UserWhereInput = {
  AND: [
    {
      OR: [{ lastLogin2026At: null }, { lastLogin2026At: { isSet: false } }],
    },
    { enrollment2026: { is: null } },
  ],
};
