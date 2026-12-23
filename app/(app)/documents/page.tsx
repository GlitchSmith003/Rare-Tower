import { Suspense } from "react";
import { DocumentsBoard } from "@/components/app/documents-board";
import { loadDocumentsData } from "@/lib/page-data";

async function DocumentsContent() {
  const data = await loadDocumentsData();
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Documents</h1>
        <p className="text-sm text-[oklch(48%_0.03_255)]">
          {data.universal ? "Cross-job library tagged by job." : data.selectedJob?.name}
        </p>
      </div>
      <DocumentsBoard
        folders={data.folders}
        documents={data.documents}
        universal={data.universal}
        selectedJobId={data.selectedJobId}
      />
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[oklch(48%_0.03_255)]">Loading documents…</p>}>
      <DocumentsContent />
    </Suspense>
  );
}
