import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

async function AuditContent({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; action?: string; job?: string; from?: string; to?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [users, jobs] = await Promise.all([
    prisma.user.findMany({ orderBy: { fullName: "asc" } }),
    prisma.job.findMany({ orderBy: { name: "asc" } }),
  ]);

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(params.user ? { userId: params.user } : {}),
      ...(params.action ? { action: params.action } : {}),
      ...(params.job ? { jobId: params.job } : {}),
      ...(params.from || params.to
        ? {
            createdAt: {
              ...(params.from ? { gte: new Date(`${params.from}T00:00:00.000Z`) } : {}),
              ...(params.to ? { lte: new Date(`${params.to}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    },
    include: { user: true, job: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <p className="mb-4 text-sm text-[oklch(48%_0.03_255)]">Sign-ins, account changes, jobs, calendar, and documents.</p>
      <form className="mb-4 grid gap-2 md:grid-cols-5">
        <select name="user" defaultValue={params.user ?? ""} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
          <option value="">All users</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.fullName}
            </option>
          ))}
        </select>
        <select name="action" defaultValue={params.action ?? ""} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
          <option value="">All actions</option>
          {AUDIT_ACTIONS.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
        <select name="job" defaultValue={params.job ?? ""} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
          <option value="">All jobs</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.name}
            </option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={params.from ?? ""} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3" />
        <input type="date" name="to" defaultValue={params.to ?? ""} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3" />
        <button type="submit" className="rounded-xl bg-[oklch(20%_0.06_258)] px-4 py-3 text-white md:col-span-5">
          Filter
        </button>
      </form>
      <div className="space-y-2">
        {logs.map((log) => (
          <article key={log.id} className="rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-4">
            <p className="font-semibold">{log.action}</p>
            <p className="text-sm text-[oklch(48%_0.03_255)]">
              {formatDateTime(log.createdAt)} · {log.user?.fullName || log.email || "Unknown"} · {log.job?.name || "No job"}
            </p>
            <p className="text-xs text-[oklch(48%_0.03_255)]">
              IP {log.ip || "—"} · {log.userAgent || "—"}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; action?: string; job?: string; from?: string; to?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-[oklch(48%_0.03_255)]">Loading audit log…</p>}>
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
