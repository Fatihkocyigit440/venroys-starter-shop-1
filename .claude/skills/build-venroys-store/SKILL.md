---
name: build-venroys-store
description: Build and launch a webshop for the user's Venroys store from this starter, from copying the template to a paid test order and going live. Use when the user asks to make, set up, finish or launch a Venroys shop or store website.
---

Follow [docs/build-a-store.md](../../../docs/build-a-store.md) step by step. Keep its rules:

- Start with step 0: connect the live Venroys MCP server and call `get_store_profile`.
- `ready: true` with `recommended_path: "build_live"` is the fast path: no store brief. Send one plan message
  from the profile, ask only about the look (and to confirm business details marked `confirm_with_seller`), and
  end your turn. On yes, build with live keys and skip the sandbox; the first real order, refunded, is the test.
- Otherwise, without a filled-in [store brief](../../../docs/store-brief.md) (pasted, or `store-brief.md` in the
  folder), send the user the brief plus the missing checks and end your turn. Build only from their answers.
- Never ask for API keys in the chat. Run `npm run connect` (`-- --sandbox` for the practice store; it waits up to
  10 minutes, so run it in the background): the user approves in the browser and the keys go straight into
  `.env.local`. Don't read that file. Fallback: the user runs `! npm run setup` in their own terminal.
- Ask before every change in the Venroys store, and say exactly what will change.
- Off the fast path, work in the sandbox (`venroys-sandbox` MCP server, `vr_*_test_` keys) until a test
  purchase is paid.
- Confirm payments with the MCP tool `list_orders`, never from a browser redirect.
- Shop-specific changes go in `shop.config.ts`. Read `docs/venroys.md` before changing checkout code.

Use `npm run check -- --json` to see what is still missing. End by telling the user what is done, what only
they can do (keys, payments onboarding, the first real order), and their shop's address.
