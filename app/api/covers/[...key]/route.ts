import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  await requireUser();
  const { key } = await context.params;
  const storageKey = key.join("/");
  if (!storageKey.startsWith("covers/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const job = await prisma.job.findFirst({
    where: { coverPhotoUrl: `/api/covers/${storageKey}` },
  });
  const storageUrl = job ? storageKey : storageKey;
  try {
    const file = await readUpload(storageKey, storageUrl);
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
