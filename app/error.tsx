"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <section className="w-full max-w-md border-l-8 border-[#e4572e] bg-[#f4efe4] p-6 text-[#2c241c]">
        <h1 className="font-heading text-4xl uppercase">The climb stalled</h1>
        <p className="mt-3 text-sm leading-6">The tower view failed to open. Try it again.</p>
        <button type="button" className="mt-5 h-11 bg-[#e4572e] px-4 text-sm font-medium text-white" onClick={reset}>
          Try again
        </button>
      </section>
    </main>
  );
}
