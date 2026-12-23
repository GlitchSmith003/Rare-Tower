import { PrismaClient } from "@prisma/client";
import { runSeed } from "../prisma/seed-lib";

const prisma = new PrismaClient();

export async function ensureBootSeed() {
  if (!process.env.DATABASE_URL) return;
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return;
  }
  const users = await prisma.user.count().catch(() => 0);
  if (users === 0) {
    await runSeed();
  }
}
