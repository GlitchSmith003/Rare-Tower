import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const user = await requireUser();
  const { key } = await context.params;
  const storageKey = key.join("/");
  if (!storageKey.startsWith("covers/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const job = await prisma.job.findFirst({
    where: { coverPhotoUrl: `/api/covers/${storageKey}` },
  });
  if (!job || !canAccessJob(user, job.id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const file = await readUpload(storageKey, storageKey);
    const type = storageKey.endsWith(".png") ? "image/png" : "image/jpeg";
    return new NextResponse(file.body, {
      headers: {
        "Content-Type": file.contentType !== "application/octet-stream" ? file.contentType : type,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
