"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createUserAction, resetPasswordAction, setUserActiveAction, updateUserAction } from "@/lib/actions/admin";
import { ROLES } from "@/lib/constants";
import { labelize } from "@/lib/format";

type Job = { id: string; name: string };
type UserRow = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  active: boolean;
  jobIds: string[];
};

export function AdminPanel({ users, jobs }: { users: UserRow[]; jobs: Job[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [resetting, setResetting] = useState<UserRow | null>(null);
  const [error, setError] = useState("");

  return (
    <div>
      <div className="mb-4 space-y-3">
        <div>
          <h1 className="text-2xl font-semibold">Admin</h1>
          <p className="text-sm text-[oklch(48%_0.03_255)]">Create accounts, reset passwords, and assign jobs.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/audit" className="tap inline-flex items-center rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-2 text-sm whitespace-nowrap">
            Audit log
          </Link>
          <button type="button" onClick={() => setCreating(true)} className="tap rounded-xl bg-[oklch(53%_0.22_27.5)] px-3 py-2 text-sm font-semibold whitespace-nowrap text-white">
            Add user
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {users.map((user) => (
          <article key={user.id} className="overflow-hidden rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{user.fullName}</h2>
                <p className="truncate text-sm text-[oklch(48%_0.03_255)]">{user.email}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] ${user.active ? "bg-[oklch(45%_0.12_155)] text-white" : "bg-[oklch(89%_0.01_85)]"}`}>
                {user.active ? labelize(user.role) : "Inactive"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm" onClick={() => setEditing(user)}>
                Edit
              </button>
              <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm" onClick={() => setResetting(user)}>
                Reset password
              </button>
              <button
                type="button"
                className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm"
                onClick={async () => {
                  await setUserActiveAction(user.id, !user.active);
                  router.refresh();
                }}
              >
                {user.active ? "Deactivate" : "Reactivate"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {creating || editing ? (
        <UserDrawer
          user={editing}
          jobs={jobs}
          error={error}
          onClose={() => {
            setCreating(false);
            setEditing(null);
            setError("");
          }}
          onSubmit={async (formData) => {
            try {
              if (editing) await updateUserAction(formData);
              else await createUserAction(formData);
              setCreating(false);
              setEditing(null);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not save user");
            }
          }}
        />
      ) : null}

      {resetting ? (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setResetting(null)}>
          <form
            className="absolute inset-x-4 top-24 rounded-2xl bg-white p-4 md:inset-auto md:right-6 md:w-[380px]"
            onClick={(event) => event.stopPropagation()}
            action={async (formData) => {
              formData.set("id", resetting.id);
              await resetPasswordAction(formData);
              setResetting(null);
              router.refresh();
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Reset password for {resetting.fullName}</h2>
              <button type="button" onClick={() => setResetting(null)} className="text-sm text-[oklch(48%_0.03_255)]">
                Close
              </button>
            </div>
            <input name="password" type="password" minLength={8} required placeholder="New password" className="mt-3 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
            <button type="submit" className="mt-3 w-full rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
              Save password
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function UserDrawer({
  user,
  jobs,
  error,
  onClose,
  onSubmit,
}: {
  user: UserRow | null;
  jobs: Job[];
  error: string;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose}>
      <form
        className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-auto rounded-t-3xl bg-white p-4 safe-bottom md:inset-y-0 md:right-0 md:left-auto md:w-[420px] md:rounded-none"
        onClick={(event) => event.stopPropagation()}
        action={onSubmit}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{user ? "Edit user" : "Create user"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-[oklch(48%_0.03_255)]">
            Close
          </button>
        </div>
        {user ? <input type="hidden" name="id" value={user.id} /> : null}
        <label className="mt-3 block text-sm">
          Full name
          <input name="fullName" defaultValue={user?.fullName} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        {!user ? (
          <>
            <label className="mt-3 block text-sm">
              Email
              <input name="email" type="email" required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
            </label>
            <label className="mt-3 block text-sm">
              Password
              <input name="password" type="password" minLength={8} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
            </label>
          </>
        ) : null}
        <label className="mt-3 block text-sm">
          Role
          <select name="role" defaultValue={user?.role ?? "FIELD"} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="mt-3">
          <legend className="text-sm">Assigned jobs</legend>
          {jobs.map((job) => (
            <label key={job.id} className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" name="jobIds" value={job.id} defaultChecked={user?.jobIds.includes(job.id)} />
              {job.name}
            </label>
          ))}
        </fieldset>
        {error ? <p className="mt-2 text-sm text-[oklch(53%_0.22_27.5)]">{error}</p> : null}
        <button type="submit" className="mt-4 w-full rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
          Save
        </button>
      </form>
    </div>
  );
}
