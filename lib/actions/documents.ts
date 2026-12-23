"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";
import { deleteUpload } from "@/lib/storage";

export async function deleteDocumentAction(documentId: string) {
  const user = await requireUser();
  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document || !canAccessJob(user, document.jobId)) throw new Error("Document not found.");

  await deleteUpload(document.storageKey, document.storageUrl);
  await prisma.document.delete({ where: { id: documentId } });

  const { ip, userAgent } = await getRequestMeta();
  await writeAudit({
    action: "DOCUMENT_DELETED",
    userId: user.id,
    email: user.email,
    jobId: document.jobId,
    ip,
    userAgent,
    metadata: { name: document.name, documentId },
  });
  revalidatePath("/", "layout");
}
