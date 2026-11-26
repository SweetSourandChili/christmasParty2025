import prisma from "@/lib/prisma";
import {
  extractTurkishCore10,
  getPhoneLookupVariants,
  isPlaceholderPhone,
} from "@/lib/phone";

/**
 * Safely finds a User by email without using Prisma `mode: "insensitive"`
 * (which translates into an unescaped MongoDB `$regexMatch` and throws Error 51111
 * if user input contains regex characters such as `+`).
 */
export async function findUserByEmailSafe(email: string) {
  const raw = email.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // Fast indexed exact match on raw or lowercase
  const exact = await prisma.user.findFirst({
    where: {
      OR: [{ email: raw }, { email: lower }],
    },
    include: {
      ticket: { select: { id: true } },
    },
  });

  if (exact) return exact;

  // Fallback: compare lowercased emails in JS for mixed-case legacy records
  const candidates = await prisma.user.findMany({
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
 * Safely finds a User by email OR phone number (supporting +90, 90, 0,
 * or bare 10-digit formats and ignoring spaces/dashes) without `$regexMatch`.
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
        OR: phoneCandidates.map((p) => ({ phone: p })),
      },
      include: {
        ticket: { select: { id: true } },
      },
    });
    if (direct) return direct;
  }

  // Fallback for legacy DB phones containing spaces/dashes/parentheses
  const inputCore10 = extractTurkishCore10(raw);
  if (!inputCore10) return null;

  const usersWithPhones = await prisma.user.findMany({
    where: {
      phone: { not: null },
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
