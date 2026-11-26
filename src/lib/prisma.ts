import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prisma2027v2?: PrismaClient;
};

// Disconnect any stale HMR client from older schema revisions cleanly
if (globalForPrisma.prisma) {
  globalForPrisma.prisma.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma2027v2 ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma2027v2 = prisma;
}

export default prisma;
