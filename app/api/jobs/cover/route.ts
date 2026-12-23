import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import path from "path";
import { requireUser, canManageJobs } from "@/lib/auth";
import { storeUpload } from "@/lib/storage";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!canManageJobs(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a photo." }, { status: 400 });
  }
  const ext = path.extname(file.name).toLowerCase() || ".jpg";
  if (![".jpg", ".jpeg", ".png"].includes(ext)) {
    return NextResponse.json({ error: "Cover photos must be JPG or PNG." }, { status: 400 });
  }
  const key = `covers/${randomUUID()}${ext}`;
  const stored = await storeUpload({
    key,
    body: Buffer.from(await file.arrayBuffer()),
    contentType: file.type || "image/jpeg",
  });
  return NextResponse.json({ url: `/api/covers/${stored.key}`, storageUrl: stored.url });
}
