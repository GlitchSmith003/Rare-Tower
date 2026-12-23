"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";

function refresh() {
  revalidatePath("/", "layout");
}

export async function createUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const fullName = String(formData.get("fullName") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "FIELD") as Role;
  const jobIds = formData.getAll("jobIds").map(String).filter(Boolean);

  if (!fullName || !email || password.length < 8) {
    throw new Error("Name, email, and a password of at least 8 characters are required.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      role,
      assignments: { create: jobIds.map((jobId) => ({ jobId })) },
    },
  });

  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "ACCOUNT_CREATED",
    userId: admin.id,
    email: admin.email,
    ip,
    userAgent,
    metadata: { createdUserId: user.id, createdEmail: user.email, role },
  });
  refresh();
}

export async function updateUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const fullName = String(formData.get("fullName") || "").trim();
  const role = String(formData.get("role") || "FIELD") as Role;
  const jobIds = formData.getAll("jobIds").map(String).filter(Boolean);
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new Error("User not found.");

  await prisma.user.update({
    where: { id },
    data: { fullName, role },
  });
  await prisma.jobAssignment.deleteMany({ where: { userId: id } });
  if (jobIds.length) {
    await prisma.jobAssignment.createMany({ data: jobIds.map((jobId) => ({ userId: id, jobId })) });
  }

  const { ip, userAgent } = await getRequestMeta();
  if (existing.role !== role) {
    await writeAudit({
      action: "ROLE_CHANGED",
      userId: admin.id,
      email: admin.email,
      ip,
      userAgent,
      metadata: { targetUserId: id, from: existing.role, to: role },
    });
  } else {
    await writeAudit({
      action: "USER_UPDATED",
      userId: admin.id,
      email: admin.email,
      ip,
      userAgent,
      metadata: { targetUserId: id, jobIds },
    });
  }
  refresh();
}

export async function resetPasswordAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const password = String(formData.get("password") || "");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.update({ where: { id }, data: { passwordHash } });
  await prisma.session.deleteMany({ where: { userId: id } });
  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "PASSWORD_RESET",
    userId: admin.id,
    email: admin.email,
    ip,
    userAgent,
    metadata: { targetUserId: user.id, targetEmail: user.email },
  });
  refresh();
}

export async function setUserActiveAction(userId: string, active: boolean) {
  const admin = await requireAdmin();
  if (userId === admin.id && !active) throw new Error("You cannot deactivate your own account.");
  const user = await prisma.user.update({ where: { id: userId }, data: { active } });
  if (!active) await prisma.session.deleteMany({ where: { userId } });
  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: active ? "USER_REACTIVATED" : "USER_DEACTIVATED",
    userId: admin.id,
    email: admin.email,
    ip,
    userAgent,
    metadata: { targetUserId: user.id, targetEmail: user.email },
  });
  refresh();
}
