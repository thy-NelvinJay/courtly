// Writes the seed Courts, seeded Players and the Demo Player into the Appwrite project in .env.local.
// Safe to re-run. Usage: npm run seed
import { readFileSync } from "node:fs";
import { appwriteDeps } from "../lib/appwrite.ts";
import { createCore } from "../lib/core/index.ts";

const csv = readFileSync(new URL("./seed-courts.csv", import.meta.url), "utf8");
await createCore(appwriteDeps()).seed(csv);
console.log("Seeded Courts, seeded Players and the Demo Player.");
