import Image from "next/image";
import { LoginForm } from "@/components/app/login-form";
import { RegisterSW } from "@/components/app/register-sw";

export default function LoginPage() {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <RegisterSW />
      <Image
        src="/photos/estate-front.jpg"
        alt="Maverick custom home"
        fill
        priority
        className="object-cover"
      />
      <div className="absolute inset-0 bg-[oklch(20%_0.06_258_/_0.72)]" />
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10 safe-top safe-bottom">
        <div className="mb-8 text-center">
          <Image
            src="/brand/logo-nav.png"
            alt="Maverick Design & Construction"
            width={280}
            height={80}
            className="mx-auto h-16 w-auto"
            priority
          />
          <p className="mt-4 text-sm tracking-[0.18em] text-white/80 uppercase">Operations</p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white p-6 shadow-xl">
          <h1 className="text-xl font-semibold text-[oklch(18%_0.035_258)]">Sign in</h1>
          <p className="mt-1 text-sm text-[oklch(48%_0.03_255)]">
            Use the account your administrator created. Public registration is closed.
          </p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
