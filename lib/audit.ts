import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export async function writeAudit(entry: {
  action: string;
  userId?: string | null;
  email?: string | null;
  jobId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
}) {
  await prisma.auditLog.create({
    data: {
      action: entry.action,
      userId: entry.userId ?? undefined,
      email: entry.email ?? undefined,
      jobId: entry.jobId ?? undefined,
      ip: entry.ip ?? undefined,
      userAgent: entry.userAgent ?? undefined,
      metadata: (entry.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}
