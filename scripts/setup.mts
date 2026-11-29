// npm run setup: type your two Venroys keys into your own terminal. They are saved in
// .env.local (never committed) and never shown on screen, so an AI agent helping you
// never sees them. Then the readiness check runs.
import { createInterface } from "node:readline";
import { ENV_FILE, keyMode as mode, printChecks, readEnvLocal, saveEnvLocal } from "./env-local.mts";

const current = readEnvLocal();

// Reads one line; on a terminal the typed characters are hidden.
function ask(question: string, hidden: boolean): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
    let prompted = false;
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
      if (!hidden || !prompted) write(s);
      prompted = true;
    };
    rl.question(question, (answer) => {
      if (hidden && process.stdin.isTTY) process.stdout.write("\n");
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function key(name: string, prefix: string, label: string) {
  const existing = current[name];
  const hint = existing ? ` (Enter keeps ${existing.slice(0, 12)}…)` : "";
  for (;;) {
    const value = (await ask(`${label}${hint}: `, true)) || existing || "";
    if (value.startsWith(prefix)) return value;
    console.log(`  That doesn't look right: it should start with ${prefix}. Copy it again from Venroys → Developers → API keys.`);
  }
}

console.log("\nConnect this shop to your Venroys store.");
console.log("Tip: npm run connect does this without copying keys: you approve in your browser.");
console.log("Create the keys in Venroys → Developers → API keys. Test keys (vr_pk_test_, vr_sk_test_) use the practice store.\n");
const pk = await key("VENROYS_PUBLISHABLE_KEY", "vr_pk_", "Publishable key");
const sk = await key("VENROYS_SECRET_KEY", "vr_sk_", "Secret key");
if (mode(pk) !== mode(sk)) {
  console.log("\nOne key is a test key and the other a live key. Use two of the same kind, then run npm run setup again.");
  process.exit(1);
}
const siteDefault = current.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const site = (await ask(`Website address (Enter keeps ${siteDefault}): `, false)) || siteDefault;

const values: Record<string, string> = {
  ...current,
  VENROYS_PUBLISHABLE_KEY: pk,
  VENROYS_SECRET_KEY: sk,
  NEXT_PUBLIC_SITE_URL: site.replace(/\/$/, ""),
};
saveEnvLocal(values, "npm run setup");
console.log(`\nSaved to ${ENV_FILE} (${mode(pk)} keys). Checking your store…`);
await printChecks(values);
