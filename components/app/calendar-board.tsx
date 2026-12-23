"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteEventAction, saveEventAction } from "@/lib/actions/calendar";
import { selectJobAction } from "@/lib/actions/jobs";
import { EVENT_CATEGORIES, EVENT_STATUSES } from "@/lib/constants";
import { labelize, toDateInput } from "@/lib/format";

type EventItem = {
  id: string;
  jobId: string;
  jobName: string;
  jobColor: string;
  title: string;
  category: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  notes: string;
  assignedContactId: string | null;
  assignedContactName: string | null;
  status: string;
};

type Job = { id: string; name: string; color: string };

function startOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function CalendarBoard({
  events,
  jobs,
  contacts,
  universal,
  selectedJobId,
}: {
  events: EventItem[];
  jobs: Job[];
  contacts: { id: string; name: string }[];
  universal: boolean;
  selectedJobId: string;
}) {
  const router = useRouter();
  const today = useMemo(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }, []);
  const [view, setView] = useState<"month" | "week" | "agenda">("month");
  const [cursor, setCursor] = useState(today);
  const [jobFilter, setJobFilter] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [active, setActive] = useState<EventItem | "new" | null>(null);

  const filtered = events.filter((event) => {
    if (jobFilter.length && !jobFilter.includes(event.jobId)) return false;
    if (categoryFilter.length && !categoryFilter.includes(event.category)) return false;
    return true;
  });

  const monthDays = useMemo(() => {
    const start = startOfMonth(cursor);
    const startWeekday = start.getUTCDay();
    const gridStart = addDays(start, -startWeekday);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [cursor]);

  const weekDays = useMemo(() => {
    const weekday = cursor.getUTCDay();
    const start = addDays(cursor, -weekday);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursor]);

  function eventsOn(day: Date) {
    const key = isoDay(day);
    return filtered.filter((event) => toDateInput(event.date) === key);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["month", "week", "agenda"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setView(item)}
            className={`rounded-full px-3 py-2 text-sm capitalize ${view === item ? "bg-[oklch(20%_0.06_258)] text-white" : "bg-white border border-[oklch(89%_0.01_85)]"}`}
          >
            {item === "agenda" ? "Agenda / Day" : item}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] bg-white px-3 py-2" onClick={() => setCursor(addDays(cursor, view === "month" ? -30 : -7))}>
            ‹
          </button>
          <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] bg-white px-3 py-2 text-sm" onClick={() => setCursor(today)}>
            Today
          </button>
          <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] bg-white px-3 py-2" onClick={() => setCursor(addDays(cursor, view === "month" ? 30 : 7))}>
            ›
          </button>
        </div>
        <button
          type="button"
          onClick={() => setActive("new")}
          className="tap rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-2 font-semibold text-white"
        >
          Add event
        </button>
      </div>

      {universal ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {jobs.map((job) => {
            const on = jobFilter.includes(job.id);
            return (
              <button
                key={job.id}
                type="button"
                onClick={() => setJobFilter((current) => (on ? current.filter((id) => id !== job.id) : [...current, job.id]))}
                className={`rounded-full border px-3 py-1 text-xs ${on ? "text-white" : ""}`}
                style={{ background: on ? job.color : "white", borderColor: job.color }}
              >
                {job.name}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        {EVENT_CATEGORIES.map((category) => {
          const on = categoryFilter.includes(category.value);
          return (
            <button
              key={category.value}
              type="button"
              onClick={() =>
                setCategoryFilter((current) => (on ? current.filter((value) => value !== category.value) : [...current, category.value]))
              }
              className={`rounded-full px-3 py-1 text-xs ${on ? "bg-[oklch(38%_0.11_258)] text-white" : "border border-[oklch(89%_0.01_85)] bg-white"}`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      {view === "month" ? (
        <div className="overflow-hidden rounded-2xl border border-[oklch(89%_0.01_85)] bg-white">
          <div className="grid grid-cols-7 border-b border-[oklch(89%_0.01_85)] text-center text-xs text-[oklch(48%_0.03_255)]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map((day) => {
              const inMonth = day.getUTCMonth() === cursor.getUTCMonth();
              const items = eventsOn(day);
              return (
                <button
                  key={isoDay(day)}
                  type="button"
                  onClick={() => {
                    setCursor(day);
                    setView("agenda");
                  }}
                  className={`min-h-20 border-t border-r border-[oklch(89%_0.01_85)] p-1 text-left ${inMonth ? "" : "bg-[oklch(99%_0.005_85)] text-[oklch(48%_0.03_255)]"}`}
                >
                  <div className="text-xs font-semibold">{day.getUTCDate()}</div>
                  <div className="mt-1 space-y-1">
                    {items.slice(0, 3).map((event) => (
                      <div key={event.id} className="truncate rounded px-1 text-[10px] text-white" style={{ background: event.jobColor }}>
                        {event.title}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {view === "week" ? (
        <div className="grid gap-2 md:grid-cols-7">
          {weekDays.map((day) => (
            <div key={isoDay(day)} className="rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-3">
              <p className="text-xs text-[oklch(48%_0.03_255)]">
                {day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
              </p>
              <div className="mt-2 space-y-2">
                {eventsOn(day).map((event) => (
                  <button key={event.id} type="button" onClick={() => setActive(event)} className="block w-full rounded-lg px-2 py-2 text-left text-xs text-white" style={{ background: event.jobColor }}>
                    {event.startTime ? `${event.startTime} · ` : ""}
                    {event.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {view === "agenda" ? (
        <div className="space-y-2">
          <p className="text-sm text-[oklch(48%_0.03_255)]">
            {cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}
          </p>
          {eventsOn(cursor).length === 0 ? (
            <EmptyState title="No events this day" body="Add an inspection, pour, delivery, or walkthrough." />
          ) : (
            eventsOn(cursor).map((event) => (
              <button key={event.id} type="button" onClick={() => setActive(event)} className="flex w-full items-start gap-3 rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-4 text-left">
                <span className="mt-1 h-3 w-3 rounded-full" style={{ background: event.jobColor }} />
                <span>
                  <span className="block font-semibold">{event.title}</span>
                  <span className="text-sm text-[oklch(48%_0.03_255)]">
                    {event.startTime || "All day"} · {labelize(event.category)} · {event.jobName}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}

      {active ? (
        <EventDrawer
          event={active === "new" ? null : active}
          jobs={jobs}
          contacts={contacts}
          defaultJobId={universal ? jobs[0]?.id ?? "" : selectedJobId}
          onClose={() => setActive(null)}
          onJump={async (jobId) => {
            await selectJobAction(jobId);
            setActive(null);
            router.refresh();
          }}
          onSaved={(date) => {
            if (date) {
              const [year, month, day] = date.split("-").map(Number);
              setCursor(new Date(Date.UTC(year, month - 1, day)));
              setView("agenda");
            }
            setActive(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function EventDrawer({
  event,
  jobs,
  contacts,
  defaultJobId,
  onClose,
  onSaved,
  onJump,
}: {
  event: EventItem | null;
  jobs: Job[];
  contacts: { id: string; name: string }[];
  defaultJobId: string;
  onClose: () => void;
  onSaved: (date?: string) => void;
  onJump: (jobId: string) => void;
}) {
  const [error, setError] = useState("");
  return (
    <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose}>
      <form
        className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-auto rounded-t-3xl bg-white p-4 safe-bottom md:inset-y-0 md:right-0 md:left-auto md:w-[420px] md:rounded-none"
        onClick={(e) => e.stopPropagation()}
        action={async (formData) => {
          try {
            await saveEventAction(formData);
            onSaved(String(formData.get("date") || ""));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save event");
          }
        }}
      >
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-2 flex items-center justify-between bg-white px-4 py-3">
          <h2 className="text-lg font-semibold">{event ? "Event detail" : "New event"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-[oklch(48%_0.03_255)]">
            Close
          </button>
        </div>
        {event ? <input type="hidden" name="id" value={event.id} /> : null}
        <label className="mt-3 block text-sm">
          Job
          <select name="jobId" defaultValue={event?.jobId ?? defaultJobId} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.name}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Title
          <input name="title" defaultValue={event?.title} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block text-sm">
            Date
            <input type="date" name="date" defaultValue={event ? toDateInput(event.date) : toDateInput(new Date())} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
          </label>
          <label className="block text-sm">
            Time
            <input type="time" name="startTime" defaultValue={event?.startTime ?? ""} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
          </label>
        </div>
        <label className="mt-3 block text-sm">
          End time
          <input type="time" name="endTime" defaultValue={event?.endTime ?? ""} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Category
          <select name="category" defaultValue={event?.category ?? "INSPECTION"} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {EVENT_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Status
          <select name="status" defaultValue={event?.status ?? "SCHEDULED"} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {EVENT_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Assigned contact
          <select name="assignedContactId" defaultValue={event?.assignedContactId ?? ""} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            <option value="">None</option>
            {contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.name}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Notes
          <textarea name="notes" defaultValue={event?.notes} rows={4} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        {event ? (
          <button type="button" className="mt-3 text-sm text-[oklch(38%_0.11_258)]" onClick={() => onJump(event.jobId)}>
            Jump to {event.jobName}
          </button>
        ) : null}
        {error ? <p className="mt-2 text-sm text-[oklch(53%_0.22_27.5)]">{error}</p> : null}
        <div className="sticky bottom-0 mt-4 flex gap-2 bg-white py-3">
          <button type="submit" className="tap flex-1 rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
            Save
          </button>
          {event ? (
            <button
              type="button"
              className="tap rounded-xl border border-[oklch(89%_0.01_85)] px-4 py-3"
              onClick={async () => {
                await deleteEventAction(event.id);
                onSaved();
              }}
            >
              Delete
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[oklch(89%_0.01_85)] bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/pool-lanai.jpg" alt="" className="h-36 w-full object-cover" />
      <div className="p-4">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-[oklch(48%_0.03_255)]">{body}</p>
      </div>
    </div>
  );
}
