import "server-only";
import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./constants";
import { prisma } from "./db";

const SESSION_DAYS = 14;
const MIN_SECRET_LENGTH = 32;

const globalForSession = globalThis as unknown as { mavDevSessionSecret?: string };

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  const isProduction = process.env.NODE_ENV === "production";

  if (isProduction) {
    if (!secret || secret.length < MIN_SECRET_LENGTH) {
      throw new Error(
        "SESSION_SECRET is missing or shorter than 32 characters. Refusing to sign or verify sessions in production.",
      );
    }
    return secret;
  }

  if (secret) return secret;

  if (!globalForSession.mavDevSessionSecret) {
    globalForSession.mavDevSessionSecret = randomBytes(32).toString("hex");
  }
  return globalForSession.mavDevSessionSecret;
}

export function hashToken(token: string) {
  const secret = getSessionSecret();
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
      tokenHash: hashToken(token),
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
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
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
    where: { tokenHash: hashToken(token) },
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
