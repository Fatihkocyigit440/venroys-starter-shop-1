// Shared by `npm run setup` and `npm run connect`: read and write .env.local (never
// committed, readable only by you) and print the readiness check. Keys are never printed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

export const ENV_FILE = ".env.local";

export function readEnvLocal(): Record<string, string> {
  return existsSync(ENV_FILE)
    ? (parseEnv(readFileSync(ENV_FILE, "utf8")) as Record<string, string>)
    : {};
}

export function saveEnvLocal(values: Record<string, string>, by: string) {
  writeFileSync(
    ENV_FILE,
    `# Written by ${by}. Never commit this file.\n` +
      Object.entries(values).map(([k, v]) => `${k}=${v}`).join("\n") +
      "\n",
    { mode: 0o600 },
  );
}

export const keyMode = (key: string) => (key.includes("_test_") ? "test" : "live");

export async function printChecks(values: Record<string, string>) {
  for (const [k, v] of Object.entries(values)) process.env[k] = v;
  const { runChecks } = await import("../lib/readiness.ts");
  const checks = await runChecks();
  const mark = { ok: "✓", todo: "✗", manual: "?" } as const;
  for (const c of checks) console.log(`${mark[c.status]} ${c.title}\n  ${c.detail}`);
  console.log("\nNext: npm run dev, then open http://127.0.0.1:3000 and /setup.");
}
