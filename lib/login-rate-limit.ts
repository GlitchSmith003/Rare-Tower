import "server-only";
import { prisma } from "./db";

const WINDOW_MS = 15 * 60 * 1000;
const EMAIL_FAILURE_LIMIT = 5;
const IP_FAILURE_LIMIT = 20;

export async function isLoginThrottled(email: string, ip: string) {
  const since = new Date(Date.now() - WINDOW_MS);
  const [emailFailures, ipFailures] = await Promise.all([
    prisma.auditLog.count({
      where: {
        action: "SIGN_IN_FAILURE",
        email,
        createdAt: { gte: since },
      },
    }),
    prisma.auditLog.count({
      where: {
        action: "SIGN_IN_FAILURE",
        ip,
        createdAt: { gte: since },
      },
    }),
  ]);

  return emailFailures >= EMAIL_FAILURE_LIMIT || ipFailures >= IP_FAILURE_LIMIT;
}
