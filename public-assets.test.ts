import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

test("every file in public/ is 1 MB or less: git history keeps big files forever", () => {
  const big = readdirSync("public", { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && statSync(join(e.parentPath, e.name)).size > 1024 * 1024)
    .map((e) => e.name);
  expect(big).toEqual([]);
});
