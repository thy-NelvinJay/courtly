import { readFileSync } from "node:fs";

const readme = readFileSync("README.md", "utf8");

test("every npm script the README tells you to run exists in package.json", () => {
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  const named = [...readme.matchAll(/npm (?:run )?([\w:-]+)/g)].map((m) => m[1]).filter((s) => s !== "install");
  expect(named.filter((s) => !(s in scripts))).toEqual([]);
});

test("the README lists every env var the app reads from Appwrite", () => {
  const source = readFileSync("lib/appwrite.ts", "utf8");
  const vars = [...new Set(source.match(/\bAPPWRITE_\w+/g))];
  expect(vars.length).toBeGreaterThan(0);
  expect(vars.filter((v) => !readme.includes(v))).toEqual([]);
});
