"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteDocumentAction } from "@/lib/actions/documents";
import { fileSize, formatDateTime } from "@/lib/format";
import { EmptyState } from "./calendar-board";

type Folder = { id: string; jobId: string; jobName: string; jobColor: string; name: string; slug: string };
type Doc = {
  id: string;
  jobId: string;
  jobName: string;
  jobColor: string;
  folderId: string;
  folderName: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploader: string;
  previewUrl: string;
  downloadUrl: string;
};

export function DocumentsBoard({
  folders,
  documents,
  universal,
  selectedJobId,
}: {
  folders: Folder[];
  documents: Doc[];
  universal: boolean;
  selectedJobId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [folderSlug, setFolderSlug] = useState<string>("all");
  const [preview, setPreview] = useState<Doc | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  const visibleFolders = useMemo(() => {
    const unique = new Map<string, Folder>();
    for (const folder of folders) {
      if (!unique.has(folder.slug)) unique.set(folder.slug, folder);
    }
    return [...unique.values()];
  }, [folders]);

  const filtered = documents.filter((doc) => {
    if (folderSlug !== "all" && folders.find((folder) => folder.id === doc.folderId)?.slug !== folderSlug) return false;
    if (query && !doc.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  async function uploadFiles(fileList: FileList | File[], folderId: string, jobId: string) {
    setError("");
    for (const file of Array.from(fileList)) {
      const data = new FormData();
      data.set("file", file);
      data.set("folderId", folderId);
      data.set("jobId", jobId);
      const res = await fetch("/api/documents/upload", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Upload failed");
        return;
      }
    }
    router.refresh();
  }

  const targetFolder =
    folders.find((folder) => folder.slug === (folderSlug === "all" ? "site-photos" : folderSlug) && (universal || folder.jobId === selectedJobId)) ??
    folders.find((folder) => folder.jobId === selectedJobId) ??
    folders[0];

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search documents"
          className="w-full rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3"
        />
        <div className="flex gap-2">
          <label className="tap inline-flex cursor-pointer items-center rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white">
            Upload
            <input
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.xlsx,.docx,application/pdf,image/jpeg,image/png"
              multiple
              onChange={(event) => {
                if (event.target.files && targetFolder) uploadFiles(event.target.files, targetFolder.id, targetFolder.jobId);
              }}
            />
          </label>
          <label className="tap inline-flex cursor-pointer items-center rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-4 py-3">
            Camera
            <input
              type="file"
              className="hidden"
              accept="image/*"
              capture="environment"
              onChange={(event) => {
                if (event.target.files && targetFolder) uploadFiles(event.target.files, targetFolder.id, targetFolder.jobId);
              }}
            />
          </label>
        </div>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => setFolderSlug("all")} className={`whitespace-nowrap rounded-full px-3 py-2 text-sm ${folderSlug === "all" ? "bg-[oklch(20%_0.06_258)] text-white" : "border border-[oklch(89%_0.01_85)] bg-white"}`}>
          All folders
        </button>
        {visibleFolders.map((folder) => (
          <button
            key={folder.slug}
            type="button"
            onClick={() => setFolderSlug(folder.slug)}
            className={`whitespace-nowrap rounded-full px-3 py-2 text-sm ${folderSlug === folder.slug ? "bg-[oklch(20%_0.06_258)] text-white" : "border border-[oklch(89%_0.01_85)] bg-white"}`}
          >
            {folder.name}
          </button>
        ))}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (event.dataTransfer.files && targetFolder) uploadFiles(event.dataTransfer.files, targetFolder.id, targetFolder.jobId);
        }}
        className={`mb-4 rounded-2xl border border-dashed p-4 text-sm ${dragOver ? "border-[oklch(53%_0.22_27.5)] bg-white" : "border-[oklch(89%_0.01_85)] bg-white"}`}
      >
        Drop PDF, JPG, PNG, XLSX, or DOCX files here. On a phone, use Upload or Camera.
        {universal ? " Universal View uploads into the matching folder on the first listed job unless you open a job first." : ""}
      </div>
      {error ? <p className="mb-3 text-sm text-[oklch(53%_0.22_27.5)]">{error}</p> : null}

      {filtered.length === 0 ? (
        <EmptyState title="No documents yet" body="Plans, permits, photos, and invoices for this job will land here." />
      ) : (
        <div className="space-y-2">
          {filtered.map((doc) => (
            <div key={doc.id} className="rounded-2xl border border-[oklch(89%_0.01_85)] bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <button type="button" className="min-w-0 text-left" onClick={() => setPreview(doc)}>
                  <p className="truncate font-semibold">{doc.name}</p>
                  <p className="text-sm text-[oklch(48%_0.03_255)]">
                    {doc.folderName} · {fileSize(doc.size)} · {doc.uploader} · {formatDateTime(doc.createdAt)}
                  </p>
                </button>
                {universal ? (
                  <span className="rounded-full px-2 py-1 text-[11px] text-white" style={{ background: doc.jobColor }}>
                    {doc.jobName}
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex gap-2">
                <a href={doc.downloadUrl} className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm">
                  Download
                </a>
                <button
                  type="button"
                  className="rounded-lg border border-[oklch(89%_0.01_85)] px-3 py-2 text-sm"
                  onClick={async () => {
                    await deleteDocumentAction(doc.id);
                    router.refresh();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {preview ? (
        <div className="fixed inset-0 z-40 bg-black/70 p-4" onClick={() => setPreview(null)}>
          <div className="mx-auto flex h-full max-w-3xl flex-col rounded-2xl bg-white p-3" onClick={(event) => event.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold">{preview.name}</p>
              <button type="button" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
            {preview.mimeType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.previewUrl} alt={preview.name} className="min-h-0 flex-1 object-contain" />
            ) : preview.mimeType === "application/pdf" ? (
              <iframe title={preview.name} src={preview.previewUrl} className="min-h-0 flex-1 rounded-xl" />
            ) : (
              <p className="p-6 text-sm text-[oklch(48%_0.03_255)]">Preview is available for PDF and images. Download this file to open it.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
