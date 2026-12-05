import { defineConfig } from "vitest/config";

// Globals, and never `import ... from "vitest"` in tests: on Windows a lowercase drive letter
// in cwd (c:\ vs C:\) loads a second vitest instance and every suite fails with
// "Cannot read properties of undefined (reading 'config')".
export default defineConfig({ test: { globals: true } });
