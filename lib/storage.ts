import "server-only";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { del, get, put } from "@vercel/blob";

const LOCAL_ROOT = path.join(process.cwd(), ".data", "uploads");

export function usingBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function localPath(key: string) {
  const resolved = path.resolve(LOCAL_ROOT, key);
  if (!resolved.startsWith(path.resolve(LOCAL_ROOT))) {
    throw new Error("Invalid storage key");
  }
  return resolved;
}

export async function storeUpload(opts: {
  key: string;
  body: Buffer;
  contentType: string;
}) {
  if (usingBlobStorage()) {
    const blob = await put(opts.key, opts.body, {
      access: "private",
      addRandomSuffix: false,
      contentType: opts.contentType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return { key: blob.pathname, url: blob.url };
  }

  const filePath = localPath(opts.key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, opts.body);
  return { key: opts.key, url: `/api/files/${opts.key}` };
}

export async function readUpload(key: string, storageUrl: string) {
  if (usingBlobStorage()) {
    const result = await get(storageUrl.startsWith("http") ? storageUrl : key, {
      access: "private",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    if (!result || !result.stream) {
      throw new Error("File not found");
    }
    const body = Buffer.from(await new Response(result.stream).arrayBuffer());
    return {
      body,
      contentType: result.blob.contentType || "application/octet-stream",
    };
  }

  const body = await readFile(localPath(key));
  return { body, contentType: "application/octet-stream" };
}

export async function deleteUpload(key: string, storageUrl: string) {
  if (usingBlobStorage()) {
    await del(storageUrl, { token: process.env.BLOB_READ_WRITE_TOKEN });
    return;
  }
  await unlink(localPath(key)).catch(() => undefined);
}
