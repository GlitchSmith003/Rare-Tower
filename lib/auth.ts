import "server-only";
import { redirect } from "next/navigation";
import type { Role, User } from "@prisma/client";
import { readSessionUser } from "./session";

export type AuthUser = User & { assignments: { jobId: string }[] };

export async function getCurrentUser(): Promise<AuthUser | null> {
  return readSessionUser();
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/calendar");
  return user;
}

export function canManageJobs(role: Role) {
  return role === "ADMIN" || role === "MANAGER";
}

export function canSeeUniversal(role: Role) {
  return role === "ADMIN" || role === "MANAGER";
}

export function canAccessJob(user: AuthUser, jobId: string) {
  if (user.role === "ADMIN" || user.role === "MANAGER") return true;
  return user.assignments.some((assignment) => assignment.jobId === jobId);
}
