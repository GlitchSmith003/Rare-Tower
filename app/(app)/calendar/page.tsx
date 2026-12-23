import { CalendarBoard } from "@/components/app/calendar-board";
import { loadCalendarData } from "@/lib/page-data";
import { Suspense } from "react";

async function CalendarContent() {
  const data = await loadCalendarData();
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <p className="text-sm text-[oklch(48%_0.03_255)]">
          {data.universal ? "Universal View across every active job." : data.selectedJob?.name}
        </p>
      </div>
      <CalendarBoard
        events={data.events}
        jobs={data.jobs}
        contacts={data.contacts}
        universal={data.universal}
        selectedJobId={data.selectedJobId}
      />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[oklch(48%_0.03_255)]">Loading calendar…</p>}>
      <CalendarContent />
    </Suspense>
  );
}
