import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, canAccessJob } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

export async function GET(request: Request, context: { params: Promise<{ key: string[] }> }) {
  const user = await requireUser();
  const { key } = await context.params;
  const storageKey = key.join("/");
  const document = await prisma.document.findFirst({ where: { storageKey } });
  if (!document || !canAccessJob(user, document.jobId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const file = await readUpload(document.storageKey, document.storageUrl);
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new NextResponse(file.body, {
    headers: {
      "Content-Type": document.mimeType || file.contentType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${document.name.replace(/"/g, "")}"`,
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
