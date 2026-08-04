/**
 * CLI entry point for publishLaunchContent (see src/lib/launchContent.ts).
 * The same logic also runs from a button in /admin/settings — this script
 * is kept for anyone who prefers the command line.
 *
 * Usage:
 *   DATABASE_URL="<your production url>" npx tsx prisma/launch-content.ts
 */
import { PrismaClient } from "@prisma/client";
import { publishLaunchContent } from "../src/lib/launchContent";

const prisma = new PrismaClient();

async function main() {
  const result = await publishLaunchContent(prisma);

  if (result.instructorCreated) {
    console.log(`Created instructor account: ${result.instructorEmail}`);
    console.log(`  Temporary password: ${result.instructorTemporaryPassword}`);
    console.log(`  (Log in once and change this, or reassign these courses to a named instructor later.)`);
  } else {
    console.log(`Using existing instructor account: ${result.instructorEmail}`);
  }

  for (const title of result.published) console.log(`Published "${title}"`);
  for (const title of result.deepened) console.log(`Deepened "${title}" with new modules/lessons.`);
  for (const title of result.skipped) console.log(`Skipping "${title}" — already up to date.`);

  console.log("\nDone. These courses are now live in the catalog.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
