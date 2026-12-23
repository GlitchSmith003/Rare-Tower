import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { RegisterSW } from "@/components/app/register-sw";
import { loadAppContext } from "@/lib/page-data";

async function Shell({ children }: { children: React.ReactNode }) {
  const ctx = await loadAppContext();
  return (
    <AppShell
      user={ctx.user}
      jobs={ctx.jobs}
      allJobs={ctx.allJobs}
      selectedJobId={ctx.selectedJobId}
      canUniversal={ctx.canUniversal}
      canManageJobs={ctx.canManageJobs}
    >
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RegisterSW />
      <Suspense fallback={<div className="min-h-dvh bg-[oklch(99%_0.005_85)]" />}>
        <Shell>{children}</Shell>
      </Suspense>
    </>
  );
}
