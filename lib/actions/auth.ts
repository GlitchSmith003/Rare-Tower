"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/request-meta";
import { createSession, destroySession } from "@/lib/session";
import { isLoginThrottled } from "@/lib/login-rate-limit";

export type LoginState = { error?: string } | undefined;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const { ip, userAgent } = await getRequestMeta();

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  if (await isLoginThrottled(email, ip)) {
    return { error: "Too many sign-in attempts. Try again in 15 minutes." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !valid || !user.active) {
    await writeAudit({
      action: "SIGN_IN_FAILURE",
      userId: user?.id,
      email,
      ip,
      userAgent,
      metadata: { reason: !user ? "unknown_email" : !user.active ? "inactive" : "bad_password" },
    });
    return { error: "Those credentials did not match an active account." };
  }

  await createSession(user.id, ip, userAgent);
  await writeAudit({
    action: "SIGN_IN_SUCCESS",
    userId: user.id,
    email: user.email,
    ip,
    userAgent,
  });
  redirect("/calendar");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
