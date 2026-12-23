export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureBootSeed } = await import("./lib/boot");
    await ensureBootSeed();
  }
}
