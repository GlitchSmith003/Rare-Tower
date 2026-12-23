import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { DOCUMENT_FOLDERS, JOB_COOKIE, UNIVERSAL_JOB } from "./constants";
import { canAccessJob, canSeeUniversal, type AuthUser } from "./auth";

export async function listVisibleJobs(user: AuthUser, includeArchived = false) {
  const where =
    user.role === "FIELD"
      ? {
          archived: includeArchived ? undefined : false,
          assignments: { some: { userId: user.id } },
        }
      : { archived: includeArchived ? undefined : false };

  return prisma.job.findMany({
    where,
    orderBy: { name: "asc" },
  });
}

export async function getSelectedJobId(user: AuthUser, jobs: { id: string }[]) {
  const store = await cookies();
  const raw = store.get(JOB_COOKIE)?.value;
  if (raw === UNIVERSAL_JOB && canSeeUniversal(user.role)) return UNIVERSAL_JOB;
  if (raw && jobs.some((job) => job.id === raw) && canAccessJob(user, raw)) return raw;
  if (canSeeUniversal(user.role)) return UNIVERSAL_JOB;
  return jobs[0]?.id ?? UNIVERSAL_JOB;
}

export async function ensureJobFolders(jobId: string) {
  for (const folder of DOCUMENT_FOLDERS) {
    await prisma.documentFolder.upsert({
      where: { jobId_slug: { jobId, slug: folder.slug } },
      update: { name: folder.name, sortOrder: folder.sortOrder },
      create: { jobId, name: folder.name, slug: folder.slug, sortOrder: folder.sortOrder },
    });
  }
}

export function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}
