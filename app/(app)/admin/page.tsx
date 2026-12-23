import { Suspense } from "react";
import { AdminPanel } from "@/components/app/admin-panel";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function AdminContent() {
  await requireAdmin();
  const [users, jobs] = await Promise.all([
    prisma.user.findMany({ include: { assignments: true }, orderBy: { fullName: "asc" } }),
    prisma.job.findMany({ where: { archived: false }, orderBy: { name: "asc" } }),
  ]);
  return (
    <AdminPanel
      jobs={jobs.map((job) => ({ id: job.id, name: job.name }))}
      users={users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        active: user.active,
        jobIds: user.assignments.map((assignment) => assignment.jobId),
      }))}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[oklch(48%_0.03_255)]">Loading admin…</p>}>
      <AdminContent />
    </Suspense>
  );
}
