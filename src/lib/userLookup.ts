import prisma from "@/lib/prisma";
import { NOT_ARCHIVED_2025_WHERE } from "@/lib/activeUsers2026";
import {
  extractTurkishCore10,
  getPhoneLookupVariants,
  isPlaceholderPhone,
  normalizePhone,
} from "@/lib/phone";

/**
 * Safely finds an active (non-archived) User by email without using Prisma
 * `mode: "insensitive"` (which translates into an unescaped MongoDB `$regexMatch`
 * and throws Error 51111 if user input contains regex characters such as `+`).
 */
export async function findUserByEmailSafe(email: string) {
  const raw = email.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // Fast indexed exact match on raw or lowercase
  const exact = await prisma.user.findFirst({
    where: {
      AND: [
        NOT_ARCHIVED_2025_WHERE,
        { OR: [{ email: raw }, { email: lower }] },
      ],
    },
    include: {
      ticket: { select: { id: true } },
    },
  });

  if (exact) return exact;

  // Fallback: compare lowercased emails in JS for mixed-case legacy records
  const candidates = await prisma.user.findMany({
    where: NOT_ARCHIVED_2025_WHERE,
    select: { id: true, email: true },
  });
  const match = candidates.find((u) => u.email.toLowerCase() === lower);
  if (!match) return null;

  return prisma.user.findUnique({
    where: { id: match.id },
    include: {
      ticket: { select: { id: true } },
    },
  });
}

/**
 * Safely finds an active (non-archived) User by email OR phone number (supporting
 * +90, 90, 0, or bare 10-digit formats and ignoring spaces/dashes) without `$regexMatch`.
 */
export async function findUserByIdentifierSafe(identifier: string) {
  const raw = identifier.trim();
  if (!raw) return null;

  if (raw.includes("@")) {
    return findUserByEmailSafe(raw);
  }

  const phoneCandidates = getPhoneLookupVariants(raw);

  if (phoneCandidates.length > 0) {
    const direct = await prisma.user.findFirst({
      where: {
        AND: [
          NOT_ARCHIVED_2025_WHERE,
          { OR: phoneCandidates.map((p) => ({ phone: p })) },
        ],
      },
      include: {
        ticket: { select: { id: true } },
      },
    });
    if (direct) return direct;
  }

  // Fallback for active DB phones containing spaces/dashes/parentheses
  const inputCore10 = extractTurkishCore10(raw);
  if (!inputCore10) return null;

  const usersWithPhones = await prisma.user.findMany({
    where: {
      AND: [NOT_ARCHIVED_2025_WHERE, { phone: { not: null } }],
    },
    select: { id: true, phone: true },
  });

  const matched = usersWithPhones.find(
    (u) =>
      !isPlaceholderPhone(u.phone) &&
      extractTurkishCore10(u.phone || "") === inputCore10
  );
  if (!matched) return null;

  return prisma.user.findUnique({
    where: { id: matched.id },
    include: {
      ticket: { select: { id: true } },
    },
  });
}

/**
 * Checks whether an email or phone number belongs to an archived 2025 account
 * so login can explain that guests need to open a fresh account for 2027.
 */
export async function isArchived2025Identifier(
  identifier: string
): Promise<boolean> {
  const raw = identifier.trim();
  if (!raw) return false;

  if (raw.includes("@")) {
    const lower = raw.toLowerCase();
    const direct = await prisma.user.findFirst({
      where: {
        archived2025: true,
        OR: [
          { legacy2025Email: raw },
          { legacy2025Email: lower },
          { email: raw },
          { email: lower },
        ],
      },
      select: { id: true },
    });
    if (direct) return true;

    const archivedUsers = await prisma.user.findMany({
      where: { archived2025: true },
      select: { email: true, legacy2025Email: true },
    });
    return archivedUsers.some(
      (u) =>
        (u.legacy2025Email && u.legacy2025Email.toLowerCase() === lower) ||
        u.email.toLowerCase() === lower
    );
  }

  const phoneCandidates = getPhoneLookupVariants(raw);
  if (phoneCandidates.length > 0) {
    const direct = await prisma.user.findFirst({
      where: {
        archived2025: true,
        OR: phoneCandidates.map((p) => ({ phone: p })),
      },
      select: { id: true },
    });
    if (direct) return true;
  }

  const inputCore10 = extractTurkishCore10(raw);
  if (!inputCore10) return false;

  const archivedPhones = await prisma.user.findMany({
    where: {
      archived2025: true,
      phone: { not: null },
    },
    select: { phone: true },
  });

  return archivedPhones.some(
    (u) =>
      !isPlaceholderPhone(u.phone) &&
      extractTurkishCore10(u.phone || "") === inputCore10
  );
}

/**
 * Checks whether a normalized phone number already belongs to another active
 * (non-archived 2027) user, ignoring archived 2025 guest records.
 */
export async function isPhoneTakenByOtherActiveUser(
  rawPhone: string,
  excludeUserId?: string
): Promise<boolean> {
  const cleanPhone = normalizePhone(rawPhone);
  if (!cleanPhone) return false;

  const variants = getPhoneLookupVariants(cleanPhone);
  const excludeClause = excludeUserId ? { id: { not: excludeUserId } } : {};

  if (variants.length > 0) {
    const direct = await prisma.user.findFirst({
      where: {
        AND: [
          NOT_ARCHIVED_2025_WHERE,
          excludeClause,
          { OR: variants.map((p) => ({ phone: p })) },
        ],
      },
      select: { id: true },
    });
    if (direct) return true;
  }

  const inputCore10 = extractTurkishCore10(cleanPhone);
  if (!inputCore10) return false;

  const activeWithPhones = await prisma.user.findMany({
    where: {
      AND: [NOT_ARCHIVED_2025_WHERE, excludeClause, { phone: { not: null } }],
    },
    select: { phone: true },
  });

  return activeWithPhones.some(
    (u) =>
      !isPlaceholderPhone(u.phone) &&
      extractTurkishCore10(u.phone || "") === inputCore10
  );
}
