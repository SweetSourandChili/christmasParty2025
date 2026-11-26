import prisma from "../src/lib/prisma";
import { NOT_ARCHIVED_2025_WHERE } from "../src/lib/activeUsers2026";

/**
 * Non-destructively archives legacy 2025 non-admin user accounts so every guest
 * creates a fresh KIKI '27 account with their real email and phone number, while
 * 100% of 2025 archive data (/2025 tickets, performances, votes, comments, tasks)
 * and active Admin accounts stay completely intact.
 *
 * Safe & idempotent: re-running archives 0 additional users.
 */
async function main() {
  const cutoff2026 = new Date("2026-01-01T00:00:00.000Z");

  const candidates = await prisma.user.findMany({
    where: {
      AND: [
        NOT_ARCHIVED_2025_WHERE,
        {
          isAdmin: false,
          createdAt: { lt: cutoff2026 },
          enrollment2026: { is: null },
        },
      ],
    },
    select: {
      id: true,
      name: true,
      email: true,
      legacy2025Email: true,
    },
    orderBy: { createdAt: "asc" },
  });

  let archivedCount = 0;
  for (const user of candidates) {
    const preservedEmail = user.legacy2025Email || user.email;
    const archivedAddress = `archive2025+${user.id}@legacy.kiki.local`;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        archived2025: true,
        legacy2025Email: preservedEmail,
        lastLogin2026At: null,
        email: archivedAddress,
      },
    });
    archivedCount += 1;
  }

  const adminUpdate = await prisma.user.updateMany({
    where: { isAdmin: true },
    data: { archived2025: false },
  });

  const totalArchived = await prisma.user.count({
    where: { archived2025: true },
  });

  console.log(
    JSON.stringify(
      {
        newlyArchivedCount: archivedCount,
        totalArchived2025Users: totalArchived,
        preservedAdminsCount: adminUpdate.count,
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error("Failed to archive 2025 users:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
