import "server-only";
import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./constants";
import { prisma } from "./db";

const SESSION_DAYS = 14;
const SESSION_SECRET_KEY = "session_secret";

const globalForSession = globalThis as unknown as {
  mavDevSessionSecret?: string;
  mavPersistedSessionSecret?: string;
  mavPersistedSessionSecretPromise?: Promise<string>;
};

async function loadOrCreatePersistedSecret() {
  const existing = await prisma.appSetting.findUnique({
    where: { key: SESSION_SECRET_KEY },
  });
  if (existing?.value) return existing.value;

  const generated = randomBytes(32).toString("hex");
  try {
    await prisma.appSetting.create({
      data: { key: SESSION_SECRET_KEY, value: generated },
    });
    return generated;
  } catch {
    const raced = await prisma.appSetting.findUnique({
      where: { key: SESSION_SECRET_KEY },
    });
    if (raced?.value) return raced.value;
    throw new Error("Could not persist a session secret.");
  }
}

async function getSessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret) return secret;

  if (process.env.NODE_ENV !== "production") {
    if (!globalForSession.mavDevSessionSecret) {
      globalForSession.mavDevSessionSecret = randomBytes(32).toString("hex");
    }
    return globalForSession.mavDevSessionSecret;
  }

  if (globalForSession.mavPersistedSessionSecret) {
    return globalForSession.mavPersistedSessionSecret;
  }

  globalForSession.mavPersistedSessionSecretPromise ??= loadOrCreatePersistedSecret().catch(
    (error: unknown) => {
      globalForSession.mavPersistedSessionSecretPromise = undefined;
      throw error;
    },
  );
  const persisted = await globalForSession.mavPersistedSessionSecretPromise;
  globalForSession.mavPersistedSessionSecret = persisted;
  return persisted;
}

export async function hashToken(token: string) {
  const secret = await getSessionSecret();
  return createHash("sha256").update(`${secret}:${token}`).digest("hex");
}

export function createSessionToken() {
  return randomBytes(32).toString("hex");
}

export async function createSession(userId: string, ip?: string, userAgent?: string) {
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      tokenHash: await hashToken(token),
      userId,
      expiresAt,
      ip,
      userAgent,
    },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: await hashToken(token) } });
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

export async function readSessionUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: await hashToken(token) },
    include: {
      user: {
        include: { assignments: true },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.active) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    }
    return null;
  }

  return session.user;
}
