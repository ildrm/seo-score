import { PrismaClient } from '@prisma/client';

const globalDatabase = globalThis as unknown as { northstarPrisma?: PrismaClient };

export const prisma = globalDatabase.northstarPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalDatabase.northstarPrisma = prisma;
}

export * from '@prisma/client';
