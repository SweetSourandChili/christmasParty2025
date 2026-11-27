import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prisma2027v2?: PrismaClient;
  prisma2027v3?: PrismaClient;
  prisma2027v4?: PrismaClient;
  prisma2027v5?: PrismaClient;
  prisma2027v6?: PrismaClient;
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
if (globalForPrisma.prisma2027v3) {
  globalForPrisma.prisma2027v3.$disconnect().catch(() => {});
  globalForPrisma.prisma2027v3 = undefined;
}
if (globalForPrisma.prisma2027v4) {
  globalForPrisma.prisma2027v4.$disconnect().catch(() => {});
  globalForPrisma.prisma2027v4 = undefined;
}
if (globalForPrisma.prisma2027v5) {
  globalForPrisma.prisma2027v5.$disconnect().catch(() => {});
  globalForPrisma.prisma2027v5 = undefined;
}

export const prisma = globalForPrisma.prisma2027v6 ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma2027v6 = prisma;
}

export default prisma;
