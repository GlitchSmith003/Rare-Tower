"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/lib/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined as LoginState);

  return (
    <form action={action} className="mt-5 space-y-4">
      <label className="block text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3 outline-none focus:border-[oklch(38%_0.11_258)]"
        />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full rounded-xl border border-[oklch(89%_0.01_85)] bg-white px-3 py-3 outline-none focus:border-[oklch(38%_0.11_258)]"
        />
      </label>
      {state?.error ? <p className="text-sm text-[oklch(53%_0.22_27.5)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="tap w-full rounded-xl bg-[oklch(53%_0.22_27.5)] px-4 py-3 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
