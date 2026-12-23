import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import path from "path";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob } from "@/lib/auth";
import { ALLOWED_UPLOADS, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { storeUpload } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";

export async function POST(request: Request) {
  const user = await requireUser();
  const form = await request.formData();
  const file = form.get("file");
  const jobId = String(form.get("jobId") || "");
  const folderId = String(form.get("folderId") || "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (!canAccessJob(user, jobId)) {
    return NextResponse.json({ error: "You cannot upload to that job." }, { status: 403 });
  }

  const folder = await prisma.documentFolder.findFirst({ where: { id: folderId, jobId } });
  if (!folder) {
    return NextResponse.json({ error: "Folder not found." }, { status: 404 });
  }

  const ext = path.extname(file.name).toLowerCase();
  const allowedExts = Object.values(ALLOWED_UPLOADS).flat();
  const mimeOk = Boolean(ALLOWED_UPLOADS[file.type]) || allowedExts.includes(ext);
  if (!mimeOk) {
    return NextResponse.json({ error: "Use PDF, JPG, PNG, XLSX, or DOCX." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Files must be 15 MB or smaller." }, { status: 400 });
  }

  const key = `${jobId}/${folder.slug}/${randomUUID()}${ext || ""}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storeUpload({
    key,
    body: buffer,
    contentType: file.type || "application/octet-stream",
  });

  const document = await prisma.document.create({
    data: {
      jobId,
      folderId,
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      storageKey: stored.key,
      storageUrl: stored.url,
      uploadedById: user.id,
    },
  });

  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "DOCUMENT_UPLOADED",
    userId: user.id,
    email: user.email,
    jobId,
    ip,
    userAgent,
    metadata: { name: file.name, documentId: document.id },
  });

  return NextResponse.json({ id: document.id });
}
