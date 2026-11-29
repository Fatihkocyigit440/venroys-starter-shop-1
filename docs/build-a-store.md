# Build a Venroys store with an AI coding agent

A step-by-step playbook for Claude Code, Codex or any coding agent that can run commands. Follow it in order.
The goal: a website for the user's Venroys store where a purchase is **paid**. A store that is already fully set up
in Venroys takes two prompts and goes live directly (the fast path). Other stores practise in the sandbox first.

The user does five things themselves. Everything else is yours.

| The user does | Why |
|---|---|
| Approves the Venroys connection in their browser | MCP sign-in is their consent |
| Approves the shop's API keys in the browser when you run `npm run connect` | Secret keys never go through the chat |
| Finishes Venroys Payments onboarding | Identity and bank checks are legal steps only they can do |
| Approves every change you make in their Venroys store | They own the store |
| Pays for the first real order | Proof that real money arrives |

## Rules

- **Never ask for API keys in the chat** and never write them into code, commits or logs. Run
  `npm run connect` (step 3): the user approves in the browser and the keys go straight into `.env.local`. Don't
  read or print `.env.local`. Only if that isn't available does the user type keys into `npm run setup` in their
  own terminal (in Claude Code: `! npm run setup`).
- **Ask before every change in Venroys** (products, prices, delivery, publishing). Say exactly what will change.
- **Practice store first, unless the store is ready.** When `get_store_profile` returns
  `recommended_path: "build_live"`, the store is verified and fully set up: build with live keys directly. Its
  payment test is the user's first real order, which they refund. Otherwise use the sandbox until a test purchase
  is paid, and only then switch to live keys.
- **A redirect is not a payment.** Confirm "paid" with the MCP tool `list_orders` or the `order.paid` webhook.
- Read [venroys.md → Things that surprise people](venroys.md#things-that-surprise-people) before you change
  checkout code.

## No sandbox yet?

Some accounts don't have the practice store yet (no **Test sandbox** in the store menu, or it says "setup
pending"). Then:

1. Tell the user to ask Venroys to enable it (info@venroys.com). It is the only way to test payments safely.
2. Meanwhile, work with **live** keys but change nothing that costs money: run `npm run check`, run the shop
   locally and click through it up to the checkout page. **Do not submit the checkout form**: in live mode it
   creates a real order.
3. Skip step 7. In step 10 the user's own first real order is the payment test; they refund it afterwards.

## 0. Read the store first

1. **Read the store.** Connect the **live** MCP server (`venroys`, see step 2) and call `get_store_profile`. If the
   user only wants to practise, or MCP isn't available, go to "Store brief" below.
2. **`ready: true` with `recommended_path: "build_live"`: fast path.** Don't send the store brief. Send **one**
   message, then end your turn:
   - What you'll build: the starter's pages (home, shop, product pages, bag, checkout, account, about, shipping,
     returns), the shop name, the products (`catalog`: how many, own stock or Printful, collections), where it
     ships from and to (`shipping`), the currency, and checkout on the Venroys payment page.
   - The business details for the legal pages: legal name, address and contact email from `business`. If
     `business.confirm_with_seller` is `true`, ask the user to confirm them: they come from the company settings,
     and `contact_email` may be their sign-in address rather than a shop address.
   - The look you'll go for, from `brand` (logo, `primary_color`, `font_family`, `logo_metadata.dominantColor`),
     and one question: *"Anything about the look? Otherwise I'll go with this."*
   - What they'll do themselves: approve the MCP connection, approve the shop's keys in the browser
     (`npm run connect`), and place and refund the first real order.
   - *"Say yes to start."*

   When they answer, save the plan and their answers as `store-brief.md` (no secrets) so later sessions build from
   the same answers. Then do steps 1, 3, 5, 6, 8 and 9 with live keys. Skip step 4 (the store is already set up;
   propose a change only if the user asked for one) and step 7 (no sandbox). Step 10 is the payment test.
3. **`ready: false`:** tell the user, in one message, each check whose `status` is `missing` (use its `message`),
   and any `missing_permissions` (they reconnect and tick those). They can fix them in Venroys and say "done"
   (call `get_store_profile` again), or fill in the store brief instead.

| Profile | Goes to |
|---|---|
| `brand.name` (or `store.name`), `brand.description` | `shop.name`, `shop.description`; draft `tagline` and `home` from them |
| `business.legal_name`, `business.address_text`, `business.contact_email` | `shop.legalName`, `shop.address`, `shop.contact` |
| `store.currency`, `business.address.country` | `shop.currency`, `shop.locale`, `shop.timeZone` |
| `shipping.ships_from`, `shipping.delivery_countries` | `shop.location`, `shop.shipping.lines` |
| `catalog.published_by_source` | `shop.shipping.lines` wording (Printful orders ship from Printful) |
| `brand.primary_color`, `brand.logo_url`, `brand.font_family` | `shop.theme.accent` (pick `onAccent` for contrast); logo and font are code changes in `components/` |
| `catalog.collections` | Nothing to set: the shop page reads collections from Venroys |

### Store brief

Don't start building from a one-line request like *"I want a fully working webshop."* for a store that isn't
ready. First get a filled-in [store brief](store-brief.md). It is published at
https://docs.venroys.com/developers/build-with-ai.

1. **Look for a brief.** If the user pasted one, or there is a `store-brief.md` in the working folder with the
   **(required)** lines filled in, go to point 3.
2. **Otherwise, hand it out and stop.** Send the user the brief (the full text of
   [store-brief.md](store-brief.md), or the link `https://docs.venroys.com/developers/store-brief.md`) with one
   short line:
   *"Fill this in (about 15 minutes) and send it back, or save it as store-brief.md here. Leave out anything
   you're unsure about; I'll pick defaults."* Then end your turn. Don't copy the starter or change anything yet.
3. **When it comes back,** ask only about missing **(required)** lines, in one message. Never ask for keys,
   passwords or bank details; if the brief contains any, tell the user to remove them and create new keys.
4. **Confirm the plan in one message:** what you will build, which defaults you picked for empty lines, which
   Venroys changes you will propose (products, delivery prices, collections), and the five things the user does
   themselves (see the table above). Start with step 1 once they say yes.

Keep the brief in the project as `store-brief.md` (it has no secrets) so later sessions build from the same
answers. Where the brief maps onto settings:

| Brief | Goes to |
|---|---|
| 1. Shop, 7. Pages and texts | `shop.config.ts` (`name`, `tagline`, `home`, `about`, `contact`, `legalName`, `address`, `returns`, `locale`, `currency`) |
| 2. Venroys account | Which of steps 2–4 and "No sandbox yet?" apply |
| 3. Products | Step 4: `create_draft_product`, `upload_product_image`, `update_product_size_chart`, `create_collection` |
| 4. Delivery | Step 4: `save_shipping_zone`; wording in `shop.shipping.lines` |
| 5. Payment and checkout | `NEXT_PUBLIC_VENROYS_CHECKOUT_MODE`; payment methods are the user's job in the dashboard |
| 6. Look and feel | `shop.theme`; a logo, fonts or layout changes are code changes in `components/` and `app/` |
| 8. Web address | `NEXT_PUBLIC_SITE_URL`, the publishable key's allowed origins, step 8 |
| 9. When is it done | Your checklist for the final report |

## 1. Copy the starter

```sh
gh repo create my-shop --template Venroys/venroys-starter-shop --private --clone
cd my-shop && npm install
```

Without the GitHub CLI: `npx degit Venroys/venroys-starter-shop my-shop`, then `cd my-shop && npm install`.

## 2. Connect the Venroys MCP server

The MCP server lets you read and change the user's store with their approval. On the fast path, connect the
**live** server (`venroys`). Otherwise connect the **sandbox** first.

- **Claude Code:** this repository's `.mcp.json` already lists `venroys-sandbox` and `venroys`. Ask the user to
  approve them when Claude Code asks, or run:
  `claude mcp add --transport http venroys-sandbox https://sandbox.venroys.com/api/mcp`
- **Codex:** add to `~/.codex/config.toml`, then restart Codex:

  ```toml
  [mcp_servers.venroys-sandbox]
  url = "https://sandbox.venroys.com/api/mcp"
  ```

A browser window opens. The user signs in and approves. If the URL returns "not found", MCP isn't enabled for
their account yet: continue without it and tell the user which steps they must do in the dashboard.

Then call `get_store_profile` (step 0). `get_store` shows just the name, currency, verification and payouts.

## 3. Keys

Run this in the shop's folder (in the sandbox first: add `-- --sandbox`; on the fast path, without it):

```sh
npm run connect                 # live store
npm run connect -- --sandbox    # practice store
```

It prints a Venroys link and opens it in the browser. Tell the user to sign in as the store owner and click
**Approve and create keys**. Venroys creates a publishable and a secret key with exactly the permissions this
starter needs and sends them straight to the command, which writes `.env.local` and runs the readiness check.
Neither you nor the chat sees the keys. The command waits up to 10 minutes for the approval: run it in the
background if your tool has a shorter timeout, or ask the user to run it (in Claude Code: `! npm run connect`).

- Sandbox keys accept `http://127.0.0.1:3000`. Live keys get no allowed origins, because the Venroys payment
  page needs none. When the user wants payment on their own site and the address is known, run
  `npm run connect -- --site https://their-domain` (origins can't be edited afterwards; this makes a new pair,
  and the old pair can be revoked in **Developers → API keys**).
- `--name "Shop name"` overrides the key name (default: `shop.name` from `shop.config.ts`).

**Fallback** when `npm run connect` says the Venroys server doesn't support it yet: ask the user to open
**Venroys → Developers → API keys** (in the sandbox first) and create:

- a **publishable key** whose allowed origins include `http://127.0.0.1:3000` (local testing, sandbox only)
  and, later, the shop's `https://` address. Origins can't be edited afterwards; a new key is fine.
- a **secret key** with `locations:read`, `customers:read`, `customers:write`, `carts:write` and
  `checkout:create`. Keys never gain permissions later.

On the fast path the keys are **live** keys (`vr_pk_live_`, `vr_sk_live_`). The Venroys payment page needs no
allowed origins, so the publishable key can have none for now; add the shop's `https://` address only when the
user wants payment on their own site (live keys never accept `127.0.0.1`).

Then the user runs `npm run setup` in their own terminal and types both keys. It writes `.env.local` and runs
the readiness check.

## 4. Set up the store (MCP, with the user's approval)

Skip what already exists. For each change, say what you will do and wait for a yes.

| What | Tool |
|---|---|
| Products: create, add photos, size charts, then publish | `create_draft_product`, `upload_product_image`, `update_product_size_chart`, `set_product_status` |
| Where orders ship from | `list_locations` (the user adds a location in Warehouse if there is none and they ship themselves) |
| Delivery prices for each country | `list_shipping_zones`, `save_shipping_zone` |
| Collections | `create_collection`, `set_collection_products` |
| Payments | The user finishes Venroys Payments setup in the dashboard. Check with `get_store`. |

## 5. Make it theirs

Change `shop.config.ts` only: name, tagline, texts, colors, returns and shipping wording. Then:

```sh
npm run dev
```

Open http://127.0.0.1:3000 (not `localhost`: sandbox keys only accept `127.0.0.1`) and check the home page, a product page, the bag and `/setup`.
With live keys, click through up to the checkout page but **don't pay**: that would be a real order.
Product photos beyond the first go in `public/products/` and `shop.extraPhotos`.

## 6. Ready-to-sell check

```sh
npm run check -- --json
```

Fix every item with `"status": "todo"`. Items with `"status": "manual"` are for the user in the dashboard; tell
them which ones are left.

## 7. Test purchase in the sandbox

Skip this step on the fast path: step 10 is the payment test.

The user buys one product on http://127.0.0.1:3000 with the Stripe test card `4242 4242 4242 4242`, any future
date and any CVC. Then confirm with `list_orders` that its payment status is **paid**. If it isn't, read the
checkout error and [the surprises list](venroys.md#things-that-surprise-people) before changing code.

## 8. Deploy

With Vercel (the user logs in once with `npx vercel login`):

```sh
npx vercel link
npx vercel env add VENROYS_PUBLISHABLE_KEY production   # the user pastes the key in their terminal
npx vercel env add VENROYS_SECRET_KEY production        # same
npx vercel env add NEXT_PUBLIC_SITE_URL production      # https://their-domain
npx vercel --prod
```

Open the deployed `/setup` page. Make sure the publishable key allows that exact `https://` address.

## 9. Webhooks (optional, recommended)

The user adds a webhook in **Developers → Webhooks** for `https://their-domain/api/webhooks/venroys` with at
least `order.paid`, `product.updated` and `inventory.updated`, then puts the signing secret in
`VENROYS_WEBHOOK_SECRETS` (`npx vercel env add …`) and redeploys.

## 10. Go live

On the fast path you are already live: do points 3 and 4 only.

1. Repeat steps 2, 3 and 8 with the **live** MCP server (`venroys`) and live keys (`vr_pk_live_`,
   `vr_sk_live_`).
2. Run `npm run check` against the live keys.
3. The user places one real order with their own card. Confirm it is **paid** with `list_orders`.
4. The user refunds it in the dashboard if it shouldn't ship.

Tell the user what is done, what they still need to do, and the address of their shop.
