import { disconnectSeed, runSeed } from "./seed-lib";

async function main() {
  const result = await runSeed();
  console.log(`Seeded Maverick Ops. Admin: ${result.adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectSeed();
  });
