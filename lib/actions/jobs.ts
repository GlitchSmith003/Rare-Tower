"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { requireUser, canManageJobs, canSeeUniversal, canAccessJob } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";
import { JOB_COLORS, JOB_COOKIE, UNIVERSAL_JOB } from "@/lib/constants";
import { ensureJobFolders, slugify } from "@/lib/jobs";
import type { JobStatus } from "@prisma/client";

function refresh() {
  revalidatePath("/", "layout");
}

export async function selectJobAction(jobId: string) {
  const user = await requireUser();
  if (jobId === UNIVERSAL_JOB) {
    if (!canSeeUniversal(user.role)) throw new Error("Universal View is limited to admins and managers.");
  } else if (!canAccessJob(user, jobId)) {
    throw new Error("You are not assigned to that job.");
  }
  const store = await cookies();
  store.set(JOB_COOKIE, jobId, { path: "/", sameSite: "lax", httpOnly: false });
  refresh();
}

export async function saveJobAction(formData: FormData) {
  const user = await requireUser();
  if (!canManageJobs(user.role)) throw new Error("Only admins and managers can edit jobs.");

  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const client = String(formData.get("client") || "").trim();
  const status = String(formData.get("status") || "ACTIVE") as JobStatus;
  const color = String(formData.get("color") || JOB_COLORS[0]);
  const coverPhotoUrl = String(formData.get("coverPhotoUrl") || "").trim() || null;
  const archived = status === "ARCHIVED";

  if (!name) throw new Error("Job name is required.");

  const { ip, userAgent } = await getRequestMeta();

  if (id) {
    const job = await prisma.job.update({
      where: { id },
      data: { name, address, client, status, color, coverPhotoUrl, archived },
    });
    await writeAudit({
      action: archived ? "JOB_ARCHIVED" : "JOB_UPDATED",
      userId: user.id,
      email: user.email,
      jobId: job.id,
      ip,
      userAgent,
      metadata: { name },
    });
  } else {
    let slug = slugify(name) || `job-${Date.now()}`;
    const taken = await prisma.job.findUnique({ where: { slug } });
    if (taken) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    const job = await prisma.job.create({
      data: { name, slug, address, client, status, color, coverPhotoUrl, archived },
    });
    await ensureJobFolders(job.id);
    await writeAudit({
      action: "JOB_CREATED",
      userId: user.id,
      email: user.email,
      jobId: job.id,
      ip,
      userAgent,
      metadata: { name },
    });
  }

  refresh();
}

export async function archiveJobAction(jobId: string) {
  const user = await requireUser();
  if (!canManageJobs(user.role)) throw new Error("Only admins and managers can archive jobs.");
  const job = await prisma.job.update({
    where: { id: jobId },
    data: { archived: true, status: "ARCHIVED" },
  });
  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "JOB_ARCHIVED",
    userId: user.id,
    email: user.email,
    jobId: job.id,
    ip,
    userAgent,
    metadata: { name: job.name },
  });
  refresh();
}
