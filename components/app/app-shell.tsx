"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, FileText, LogOut, Shield, Users } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { logoutAction } from "@/lib/actions/auth";
import { archiveJobAction, saveJobAction, selectJobAction } from "@/lib/actions/jobs";
import { JOB_COLORS, JOB_STATUSES, UNIVERSAL_JOB } from "@/lib/constants";

type Job = {
  id: string;
  name: string;
  address: string;
  client: string;
  status: string;
  color: string;
  coverPhotoUrl: string | null;
  archived: boolean;
};

type User = { id: string; fullName: string; email: string; role: string };

const NAV = [
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Users },
];

export function AppShell({
  user,
  jobs,
  allJobs,
  selectedJobId,
  canUniversal,
  canManageJobs,
  children,
}: {
  user: User;
  jobs: Job[];
  allJobs: Job[];
  selectedJobId: string;
  canUniversal: boolean;
  canManageJobs: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [jobOpen, setJobOpen] = useState(false);
  const [editor, setEditor] = useState<Job | "new" | null>(null);

  const selected = useMemo(() => {
    if (selectedJobId === UNIVERSAL_JOB) return { name: "All Jobs", color: "oklch(78% 0.04 258)" };
    return jobs.find((job) => job.id === selectedJobId) ?? { name: "Select a job", color: "oklch(20% 0.06 258)" };
  }, [jobs, selectedJobId]);

  const nav = user.role === "ADMIN" ? [...NAV, { href: "/admin", label: "Admin", icon: Shield }] : NAV;

  function choose(jobId: string) {
    startTransition(async () => {
      await selectJobAction(jobId);
      setJobOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="min-h-dvh bg-[oklch(99%_0.005_85)] md:grid md:grid-cols-[84px_1fr]">
      <aside className="hidden border-r border-[oklch(89%_0.01_85)] bg-[oklch(20%_0.06_258)] text-white md:flex md:flex-col md:items-center md:gap-4 md:py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark-sidebar.png" alt="Maverick" width={48} height={48} className="h-12 w-12 rounded-xl" />
        <nav className="flex flex-1 flex-col gap-2">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${active ? "bg-[oklch(53%_0.22_27.5)]" : "hover:bg-white/10"}`}
                title={item.label}
              >
                <Icon size={20} />
              </Link>
            );
          })}
        </nav>
        <form action={logoutAction}>
          <button className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-white/10" title="Sign out">
            <LogOut size={18} />
          </button>
        </form>
      </aside>

      <div className="flex min-h-dvh flex-col pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-0">
        <header className="sticky top-0 z-30 border-b border-[oklch(89%_0.01_85)] bg-[oklch(20%_0.06_258)] text-white safe-top">
          <div className="flex items-center gap-3 px-4 py-3">
            <Image src="/brand/logo-nav.png" alt="Maverick Design & Construction" width={150} height={42} className="h-9 w-auto md:hidden" />
            <div className="hidden md:block">
              <p className="text-xs tracking-[0.16em] text-white/60 uppercase">Maverick Ops</p>
              <p className="text-sm font-semibold">{user.fullName}</p>
            </div>
            <button
              type="button"
              onClick={() => setJobOpen(true)}
              className="tap ml-auto flex min-w-0 flex-1 items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left md:max-w-md md:flex-none"
            >
              <span className="min-w-0">
                <span className="block text-[11px] tracking-wide text-white/60 uppercase">Job</span>
                <span className="flex items-center gap-2 truncate font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: selected.color }} />
                  {selected.name}
                </span>
              </span>
              <span className="pl-2 text-white/70">▾</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-4 md:px-6">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[oklch(89%_0.01_85)] bg-white safe-bottom md:hidden">
        <div className={`grid ${nav.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] ${active ? "text-[oklch(53%_0.22_27.5)]" : "text-[oklch(48%_0.03_255)]"}`}
              >
                <Icon size={20} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {jobOpen ? (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setJobOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-auto rounded-t-3xl bg-white p-4 safe-bottom md:inset-auto md:top-20 md:right-6 md:w-[420px] md:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Select job</h2>
              <button type="button" onClick={() => setJobOpen(false)} className="rounded-lg px-3 py-2 text-sm text-[oklch(48%_0.03_255)]">
                Close
              </button>
            </div>
            {canUniversal ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => choose(UNIVERSAL_JOB)}
                className="mb-2 flex w-full items-center justify-between rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3 text-left"
              >
                <span>
                  <span className="block font-semibold">All Jobs</span>
                  <span className="text-xs text-[oklch(48%_0.03_255)]">Manager Universal View</span>
                </span>
              </button>
            ) : null}
            <div className="space-y-2">
              {jobs.map((job) => (
                <div key={job.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => choose(job.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3 text-left"
                  >
                    <span className="h-10 w-10 overflow-hidden rounded-lg bg-[oklch(89%_0.01_85)]">
                      {job.coverPhotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={job.coverPhotoUrl} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: job.color }} />
                        {job.name}
                      </span>
                      <span className="block truncate text-xs text-[oklch(48%_0.03_255)]">{job.address}</span>
                    </span>
                  </button>
                  {canManageJobs ? (
                    <button type="button" className="rounded-lg px-2 py-2 text-sm text-[oklch(38%_0.11_258)]" onClick={() => setEditor(job)}>
                      Edit
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            {canManageJobs ? (
              <button
                type="button"
                onClick={() => setEditor("new")}
                className="tap mt-4 w-full rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white"
              >
                Create job
              </button>
            ) : null}
            <form action={logoutAction} className="mt-3 md:hidden">
              <button className="tap w-full rounded-xl border border-[oklch(89%_0.01_85)] px-4 py-3">Sign out</button>
            </form>
            {allJobs.some((job) => job.archived) && canManageJobs ? (
              <p className="mt-3 text-xs text-[oklch(48%_0.03_255)]">
                Archived jobs stay in Admin history and are hidden from this list.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {editor ? (
        <JobEditor
          job={editor === "new" ? null : editor}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function JobEditor({
  job,
  onClose,
  onSaved,
}: {
  job: Job | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [cover, setCover] = useState(job?.coverPhotoUrl ?? "");
  const [error, setError] = useState("");

  async function uploadCover(file: File) {
    const data = new FormData();
    data.set("file", file);
    const res = await fetch("/api/jobs/cover", { method: "POST", body: data });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Upload failed");
    setCover(json.url);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40" onClick={onClose}>
      <form
        className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-auto rounded-t-3xl bg-white p-4 safe-bottom md:inset-auto md:top-16 md:right-6 md:w-[440px] md:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
        action={async (formData) => {
          try {
            formData.set("coverPhotoUrl", cover);
            await saveJobAction(formData);
            onSaved();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save job");
          }
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{job ? "Edit job" : "Create job"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-[oklch(48%_0.03_255)]">
            Close
          </button>
        </div>
        {job ? <input type="hidden" name="id" value={job.id} /> : null}
        <label className="mt-3 block text-sm">
          Name
          <input name="name" defaultValue={job?.name} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Address
          <input name="address" defaultValue={job?.address} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Client
          <input name="client" defaultValue={job?.client} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Status
          <select name="status" defaultValue={job?.status ?? "ACTIVE"} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {JOB_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Color
          <select name="color" defaultValue={job?.color ?? JOB_COLORS[0]} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {JOB_COLORS.map((color) => (
              <option key={color} value={color}>
                {color}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Cover photo
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="mt-1 w-full text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) uploadCover(file).catch((err) => setError(err.message));
            }}
          />
        </label>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="mt-2 h-28 w-full rounded-xl object-cover" />
        ) : null}
        {error ? <p className="mt-2 text-sm text-[oklch(53%_0.22_27.5)]">{error}</p> : null}
        <div className="mt-4 flex gap-2">
          <button type="submit" className="tap flex-1 rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
            Save
          </button>
          {job ? (
            <button
              type="button"
              className="tap rounded-xl border border-[oklch(89%_0.01_85)] px-4 py-3"
              onClick={async () => {
                await archiveJobAction(job.id);
                onSaved();
              }}
            >
              Archive
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
