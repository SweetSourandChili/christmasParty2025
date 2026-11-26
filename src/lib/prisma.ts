import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prisma2027v2?: PrismaClient;
  prisma2027v3?: PrismaClient;
};

// Disconnect any stale HMR client from older schema revisions cleanly
if (globalForPrisma.prisma) {
  globalForPrisma.prisma.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}
if (globalForPrisma.prisma2027v2) {
  globalForPrisma.prisma2027v2.$disconnect().catch(() => {});
  globalForPrisma.prisma2027v2 = undefined;
}

export const prisma = globalForPrisma.prisma2027v3 ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma2027v3 = prisma;
}

export default prisma;
