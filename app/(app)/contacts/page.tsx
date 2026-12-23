import { Suspense } from "react";
import { ContactsBoard } from "@/components/app/contacts-board";
import { loadContactsData } from "@/lib/page-data";

async function ContactsContent() {
  const data = await loadContactsData();
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <p className="text-sm text-[oklch(48%_0.03_255)]">
          {data.universal ? "Company-wide and job contacts." : `${data.selectedJob?.name} and company-wide`}
        </p>
      </div>
      <ContactsBoard
        contacts={data.contacts}
        jobs={data.jobs}
        universal={data.universal}
        selectedJobId={data.selectedJobId}
        canDelete={data.canManageJobs}
      />
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[oklch(48%_0.03_255)]">Loading contacts…</p>}>
      <ContactsContent />
    </Suspense>
  );
}
