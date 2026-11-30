import { Prisma } from "@prisma/client";

/**
 * Legacy 2025 non-admin accounts stay safely preserved in MongoDB (and remain
 * visible in the /2025 archive), while `archived2025: true` locks them out of
 * 2027 sign-in and releases their real email/phone so everyone creates a fresh
 * KIKI '27 account. Active Admin accounts keep `archived2025: false`.
 */
export const NOT_ARCHIVED_2025_WHERE: Prisma.UserWhereInput = {
  OR: [
    { archived2025: false },
    { archived2025: null },
    { archived2025: { isSet: false } },
  ],
};

export const NOT_DEACTIVATED_WHERE: Prisma.UserWhereInput = {
  OR: [
    { isDeactivated: false },
    { isDeactivated: null },
    { isDeactivated: { isSet: false } },
  ],
};

export const ACTIVE_2026_USER_WHERE: Prisma.UserWhereInput = {
  AND: [
    NOT_ARCHIVED_2025_WHERE,
    NOT_DEACTIVATED_WHERE,
    {
      OR: [
        { lastLogin2026At: { isSet: true, not: null } },
        { enrollment2026: { isNot: null } },
      ],
    },
  ],
};

/**
 * Excludes Admin accounts from public guest leaderboards, mission targets,
 * awards voting, and party-game rankings while keeping Admin accessible in DMs.
 */
export const ACTIVE_GUEST_2026_WHERE: Prisma.UserWhereInput = {
  AND: [ACTIVE_2026_USER_WHERE, { isAdmin: false }],
};

export const DORMANT_2025_USER_WHERE: Prisma.UserWhereInput = {
  OR: [
    { archived2025: true },
    {
      AND: [
        {
          OR: [
            { lastLogin2026At: null },
            { lastLogin2026At: { isSet: false } },
          ],
        },
        { enrollment2026: { is: null } },
      ],
    },
  ],
};
