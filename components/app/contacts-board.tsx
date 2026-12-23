"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteContactAction, saveContactAction } from "@/lib/actions/contacts";
import { CONTACT_CATEGORIES } from "@/lib/constants";
import { labelize } from "@/lib/format";
import { EmptyState } from "./calendar-board";

type Contact = {
  id: string;
  name: string;
  company: string;
  trade: string;
  category: string;
  phone: string;
  email: string;
  notes: string;
  companyWide: boolean;
  jobs: { id: string; name: string; color: string }[];
};

type Job = { id: string; name: string };

export function ContactsBoard({
  contacts,
  jobs,
  universal,
  selectedJobId,
  canDelete,
}: {
  contacts: Contact[];
  jobs: Job[];
  universal: boolean;
  selectedJobId: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [trade, setTrade] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
  const [editor, setEditor] = useState<Contact | "new" | null>(null);

  const trades = useMemo(() => [...new Set(contacts.map((contact) => contact.trade).filter(Boolean))], [contacts]);

  const filtered = contacts.filter((contact) => {
    if (category !== "all" && contact.category !== category) return false;
    if (trade && contact.trade !== trade) return false;
    if (universal && jobFilter !== "all" && !contact.companyWide && !contact.jobs.some((job) => job.id === jobFilter)) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
          <option value="all">All categories</option>
          {CONTACT_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <select value={trade} onChange={(event) => setTrade(event.target.value)} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
          <option value="">All trades</option>
          {trades.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {universal ? (
          <select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} className="rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3">
            <option value="all">All jobs</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.name}
              </option>
            ))}
          </select>
        ) : null}
        <button type="button" onClick={() => setEditor("new")} className="tap rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white md:ml-auto">
          Add contact
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No contacts match" body="Add subcontractors, suppliers, inspectors, and crew." />
      ) : (
        <div className="space-y-2">
          {filtered.map((contact) => (
            <article key={contact.id} className="rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{contact.name}</h2>
                  <p className="text-sm text-[oklch(48%_0.03_255)]">
                    {contact.company || "Independent"} · {contact.trade || labelize(contact.category)}
                  </p>
                </div>
                <span className="rounded-full bg-[oklch(99%_0.005_85)] px-2 py-1 text-[11px]">{labelize(contact.category)}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {contact.companyWide ? <span className="rounded-full bg-[oklch(20%_0.06_258)] px-2 py-1 text-[11px] text-white">Company-wide</span> : null}
                {contact.jobs.map((job) => (
                  <span key={job.id} className="rounded-full px-2 py-1 text-[11px] text-white" style={{ background: job.color }}>
                    {job.name}
                  </span>
                ))}
              </div>
              {contact.notes ? <p className="mt-2 text-sm">{contact.notes}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {contact.phone ? (
                  <>
                    <a href={`tel:${contact.phone}`} className="rounded-lg bg-[oklch(38%_0.11_258)] px-3 py-2 text-sm text-white">
                      Call
                    </a>
                    <a href={`sms:${contact.phone}`} className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm">
                      Text
                    </a>
                  </>
                ) : null}
                {contact.email ? (
                  <a href={`mailto:${contact.email}`} className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm">
                    Email
                  </a>
                ) : null}
                <button type="button" className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm" onClick={() => setEditor(contact)}>
                  Edit
                </button>
                {canDelete ? (
                  <button
                    type="button"
                    className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm"
                    onClick={async () => {
                      await deleteContactAction(contact.id);
                      router.refresh();
                    }}
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {editor ? (
        <ContactDrawer
          contact={editor === "new" ? null : editor}
          jobs={jobs}
          defaultJobId={universal ? "" : selectedJobId}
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

function ContactDrawer({
  contact,
  jobs,
  defaultJobId,
  onClose,
  onSaved,
}: {
  contact: Contact | null;
  jobs: Job[];
  defaultJobId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState("");
  const selected = new Set(contact?.jobs.map((job) => job.id) ?? (defaultJobId ? [defaultJobId] : []));

  return (
    <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose}>
      <form
        className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-auto rounded-t-3xl bg-white p-4 safe-bottom md:inset-y-0 md:right-0 md:left-auto md:w-[420px] md:rounded-none"
        onClick={(event) => event.stopPropagation()}
        action={async (formData) => {
          try {
            await saveContactAction(formData);
            onSaved();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save contact");
          }
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{contact ? "Edit contact" : "Add contact"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-[oklch(48%_0.03_255)]">
            Close
          </button>
        </div>
        {contact ? <input type="hidden" name="id" value={contact.id} /> : null}
        <label className="mt-3 block text-sm">
          Name
          <input name="name" defaultValue={contact?.name} required className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Company
          <input name="company" defaultValue={contact?.company} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Trade
          <input name="trade" defaultValue={contact?.trade} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Category
          <select name="category" defaultValue={contact?.category ?? "SUBCONTRACTOR"} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3">
            {CONTACT_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Phone
          <input name="phone" defaultValue={contact?.phone} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Email
          <input name="email" type="email" defaultValue={contact?.email} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm">
          Notes
          <textarea name="notes" defaultValue={contact?.notes} rows={3} className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] px-3 py-3" />
        </label>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" name="companyWide" defaultChecked={contact?.companyWide} />
          Company-wide contact
        </label>
        <fieldset className="mt-3">
          <legend className="text-sm">Linked jobs</legend>
          <div className="mt-2 space-y-2">
            {jobs.map((job) => (
              <label key={job.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="jobIds" value={job.id} defaultChecked={selected.has(job.id)} />
                {job.name}
              </label>
            ))}
          </div>
        </fieldset>
        {error ? <p className="mt-2 text-sm text-[oklch(53%_0.22_27.5)]">{error}</p> : null}
        <button type="submit" className="tap mt-4 w-full rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
          Save
        </button>
      </form>
    </div>
  );
}
