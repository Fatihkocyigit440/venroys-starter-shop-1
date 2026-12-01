// npm run connect: approve in your browser and this shop gets its two Venroys keys.
// Nobody copies a key: Venroys sends them straight to this command, which saves them in
// .env.local (never committed) and never shows them. An AI agent may run this for you.
//
//   npm run connect                                live store: real orders
//   npm run connect -- --sandbox                   practice store: test payments only
//   npm run connect -- --site https://my-shop.com  also let the shop's own address use the keys
//
// How it works (the same as signing in to a desktop app): this command waits on
// http://127.0.0.1, Venroys asks you to approve in the browser, the browser comes back
// here with a one-time code, and the command swaps that code for the keys. The code only
// works together with a secret this command never sends anywhere else (PKCE).
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { parseArgs } from "node:util";
import { ENV_FILE, keyMode, printChecks, readEnvLocal, saveEnvLocal } from "./env-local.mts";

const { values: args } = parseArgs({
  options: { sandbox: { type: "boolean", default: false }, site: { type: "string" }, name: { type: "string" } },
});

// VENROYS_CONNECT_ORIGIN is only for testing against a local Venroys server.
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1|app\.localhost):\d{2,5}$/;
const override = process.env.VENROYS_CONNECT_ORIGIN;
if (override && !LOCAL.test(override) && !["https://venroys.com", "https://sandbox.venroys.com"].includes(override))
  fail("VENROYS_CONNECT_ORIGIN must be https://venroys.com, https://sandbox.venroys.com or a local http address.");
const venroys = override || (args.sandbox ? "https://sandbox.venroys.com" : "https://venroys.com");
const { shop } = await import("../shop.config.ts");
const name = (args.name || shop.name || "My shop").trim().slice(0, 60);
const site = args.site?.replace(/\/+$/, "");
if (site && !/^https:\/\/[^/?#]+$/.test(site)) fail("--site must be your shop's https:// address, like https://my-shop.com.");

function fail(message: string): never {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

async function post(body: Record<string, unknown>) {
  let response: Response;
  try {
    response = await fetch(`${venroys}/api/developers/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(`Venroys (${venroys}) could not be reached. Check your internet connection and try again.`);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 404) throw new Error("This Venroys server doesn't support npm run connect yet. Use npm run setup instead.");
    throw new Error(result?.error?.message || `Venroys answered ${response.status}. Try again, or use npm run setup.`);
  }
  return result;
}

function openBrowser(url: string) {
  const [command, ...rest] =
    process.platform === "darwin" ? ["open", url]
    : process.platform === "win32" ? ["cmd", "/c", "start", "", url.replace(/&/g, "^&")]
    : ["xdg-open", url];
  try {
    spawn(command, rest, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
  } catch {
    // The link is printed as well.
  }
}

const page = (title: string, text: string) =>
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
  `<body style="font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem;color:#111">` +
  `<h1 style="font-size:1.5rem">${title}</h1><p>${text}</p></body>`;

const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const state = randomBytes(18).toString("base64url");

// One callback, then the server closes. Only 127.0.0.1 can reach it.
const keys = await new Promise<{ publishable_key: string; secret_key: string; store?: string; environment: string }>(
  (resolve) => {
    let redirect = "";
    const timer = setTimeout(() => fail("No approval within 10 minutes. Run npm run connect again."), 10 * 60 * 1000);
    const server = createServer(async (req, res) => {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (req.method !== "GET" || url.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }
      const reply = (status: number, title: string, text: string) =>
        res.writeHead(status, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(page(title, text));
      if (url.searchParams.get("state") !== state) {
        // Not from this run: ignore it and keep waiting.
        reply(400, "This link isn't for this connection", "Go back to your terminal and use the link npm run connect printed.");
        return;
      }
      clearTimeout(timer);
      server.close();
      if (url.searchParams.get("error")) {
        reply(200, "Cancelled", "Nothing was connected. You can close this tab.");
        fail("You cancelled in the browser. Nothing was changed.");
      }
      try {
        const result = await post({ action: "exchange", code: url.searchParams.get("code"), code_verifier: verifier, redirect_uri: redirect });
        reply(200, "Your shop is connected", "The keys are saved on your computer. You can close this tab and go back to your terminal.");
        resolve(result);
      } catch (error) {
        reply(500, "Something went wrong", "Go back to your terminal for details.");
        fail((error as Error).message);
      }
    });
    server.listen(0, "127.0.0.1", async () => {
      const address = server.address();
      if (!address || typeof address === "string") fail("Could not start the local callback.");
      redirect = `http://127.0.0.1:${address.port}/callback`;
      const started = await post({ action: "start", name, redirect_uri: redirect, code_challenge: challenge, state, ...(site ? { site_url: site } : {}) })
        .catch((error: Error) => fail(error.message));
      const kind = started.environment === "test" ? "practice store (test keys)" : "live store (live keys)";
      console.log(`\nConnect "${name}" to your Venroys ${kind}.`);
      console.log("Approve in your browser. If it doesn't open, open this link:\n");
      console.log(`  ${started.approve_url}\n`);
      console.log("Waiting for your approval…");
      openBrowser(started.approve_url);
    });
  },
);

const { publishable_key: pk, secret_key: sk } = keys;
if (!pk?.startsWith("vr_pk_") || !sk?.startsWith("vr_sk_") || keyMode(pk) !== keyMode(sk))
  fail("Venroys sent keys this shop doesn't recognise. Run npm run connect again, or use npm run setup.");

const current = readEnvLocal();
const values: Record<string, string> = {
  ...current,
  VENROYS_PUBLISHABLE_KEY: pk,
  VENROYS_SECRET_KEY: sk,
  NEXT_PUBLIC_SITE_URL: site || current.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
};
// A fixed API address for the other environment would reject the new keys.
if (values.VENROYS_API_BASE && values.VENROYS_API_BASE.includes("sandbox") !== (keyMode(pk) === "test")) delete values.VENROYS_API_BASE;
saveEnvLocal(values, "npm run connect");
console.log(`\n✓ Connected to ${keys.store || "your store"}. Saved ${keyMode(pk)} keys to ${ENV_FILE} (${pk.slice(0, 12)}…, ${sk.slice(0, 12)}…).`);
console.log("  See or revoke them any time in Venroys → Developers → API keys.\nChecking your store…\n");
await printChecks(values);
