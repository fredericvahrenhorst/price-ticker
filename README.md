# Price alarm

Watch prices on pages you choose. A product has several sources. Each source is a URL plus a selector. A worker checks due sources on its own and can send mail when the price reaches a target or when a price changes.

Built with Nuxt 3, Vue 3, JavaScript, Tailwind CSS, Nuxt UI, Pinia, and MongoDB. Meant for Docker hosting through Coolify. The browser runs only in the worker.

The interface is German or English. `NUXT_PUBLIC_LANG` chooses the language for the whole instance. There is no language switcher. Without that variable the interface stays German.

Secrets stay in `.env`. Git ignores that file. The publish checklist is at the end.

## Requirements

- Node.js 20.12 or newer. `pnpm worker` uses `node --env-file`.
- pnpm 9.5, for example through Corepack.
- MongoDB 7 at `mongodb://localhost:27017`.
- Google Chrome on the machine, if the worker should read pages in a browser.

Docker Compose starts the app, the worker, and Mongo together. For day-to-day work with `pnpm dev`, run Mongo yourself.

```bash
corepack enable
corepack prepare pnpm@9.5.0 --activate
```

## MongoDB for development

If Mongo is not already running, one container is enough. It publishes the database port only, not the app.

```bash
docker run -d --name pricealarm-mongo -p 27017:27017 mongo:7
```

The database name is `pricealarm`. Mongo creates it on the first connection.

## Run it locally

```bash
pnpm install
cp .env.example .env
```

Set two values in `.env` before the app is reachable from anywhere but your machine:

- `NUXT_SESSION_PASSWORD`: at least 32 characters. `openssl rand -base64 32` prints one.
- `ADMIN_PASSWORD`: any value is enough for `pnpm dev`. Docker and production require at least 12 characters, and they reject `change-me` and `root`.

Start the app and the worker in two terminals:

```bash
pnpm dev
pnpm worker
```

`pnpm dev` and `pnpm worker` are two processes. Without the worker the interface still works, and nothing is checked. There is no seed. Add the first product in the interface.

Open [http://localhost:3000](http://localhost:3000). Sign in at `/login`. The password is `ADMIN_PASSWORD` from `.env`. The database does not store a second password.

Restart the dev server and the worker after a change to `.env`. The app reads the language at startup.

`pnpm test` checks the price parser, selectors, private addresses, images, history, the chart axis, and the Browserless request. `pnpm lint` checks the source.

## Environment variables

Nuxt reads its own values only when the name starts with `NUXT_`. Compose therefore sets the same value under both names where the app reads it. The worker reads `SMTP_*` and `MONGODB_*` without a prefix. Compose reads an existing `.env` for the `${...}` entries. Do not set `NODE_ENV` in `.env`. `pnpm dev` is development. The Docker image sets `NODE_ENV=production`.

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | Mongo connection. In Coolify also set `NUXT_MONGODB_URI`. Locally `mongodb://localhost:27017`. In Compose `mongodb://mongo:27017`. |
| `MONGODB_DB` | Database name. Default `pricealarm`. Also set `NUXT_MONGODB_DB`. |
| `ADMIN_PASSWORD` | Password for `/login` and for every API route except login, logout, and the session check. Also set `NUXT_ADMIN_PASSWORD`. Production: at least 12 characters, not `change-me` and not `root`. |
| `NUXT_SESSION_PASSWORD` | Signs the HttpOnly session cookie. At least 32 characters. This is not the login password. Production rejects the `.env.example` placeholder and the Docker build placeholder. |
| `NUXT_PUBLIC_BASE_URL` | Public base URL, no trailing slash. |
| `NUXT_PUBLIC_LANG` | `de` or `en`. Default `de`. Used for the interface, API messages, and mail. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Outgoing mail. Leave them empty to keep alarms on screen. Also set the same names with a `NUXT_` prefix. |
| `NOTIFICATION_EMAIL` | Recipient. Also set `NUXT_NOTIFICATION_EMAIL`. |
| `BROWSERLESS_TOKEN` | Optional. The worker calls Browserless Smart Scrape only after HTTP and Chrome fail. Empty keeps every check local. Compose passes it to the worker. |

## What the interface does

Every page except `/login` requires the session. The API requires the same session. A request without the cookie goes to the sign-in page or returns 401.

### Overview

- All products, with optional filters for active, below the target, or errors.
- Lowest price in the product currency, source count, last check, and next check.
- Create a product without a template.

### Product

- Name, notes, currency, interval, optional target price, optional mail on price change, and pause.
- "Mails today" against the limit from Settings.
- "Check now" queues every active source. The worker picks them up.
- Sources with their own selector, fetch mode, optional interval, and optional currency.
- A source in another currency stays visible and is left out of the lowest price.
- Price chart for today, one week, 1 month, 3 months, and 6 months. Today labels the axis with times. Longer ranges use dates. The axis shows at most six steps.
- History of recent checks, and a small history on each source.
- One failed source does not stop the others.

### Settings

- How many price mails one product may receive per day. Default 1, range 0 to 24. `0` turns sending off. The interface still shows the alarm.
- Whether SMTP is set, and a test mail. The test mail does not count toward the daily limit.
- No password change. The password stays in the environment.

## When the worker checks

The worker is a loop, not a cron job. While it is running and nothing is due, it looks again every 5 seconds. After a check it waits 1 second and takes the next due source. It checks one source at a time.

A source is due when the product is active, the source is active, no check is already in progress, and `nextCheckAt` is in the past. The oldest due source goes first.

The next check is scheduled for now plus the interval. The interval is the source interval, otherwise the product interval, otherwise 360 minutes. The allowed range is 15 to 10080 minutes. A new source, "Check now", and "Check this source" set `nextCheckAt` to now, so the next loop picks them up. A check that stays marked in progress for 10 minutes is released.

## Docker Compose

Inside the container `NODE_ENV=production`. The app exits if the environment still has a placeholder from `.env.example` or the build placeholder from the Dockerfile. Set your own admin password of at least 12 characters and your own session password of at least 32 characters first.

```bash
docker compose up --build
```

Local `docker compose` also loads `docker-compose.override.yaml` and publishes the app on port `3000`. Coolify uses only `docker-compose.yaml`, so the app is reached through the proxy and does not bind port `3000` on the host. The worker has no port. Mongo stays on the Compose network at `mongo:27017`, publishes no port, and stores data in the volume `pricealarm-mongo`.

The worker is a long-running Node process. Compose starts it and brings it back after a crash (`restart: unless-stopped`). The host does not need a cron job. After deploy the worker checks due sources on its own.

## Deploy with Coolify

Use the public repository, source "Public GitHub", and the Docker Compose build pack from `docker-compose.yaml`. A deploy key is not required. Coolify clones the repository without an SSH key.

The branch is `main`. Automatic deploy is a switch on the app. GitHub reports a push only when the repository has this webhook:

- Payload URL: `https://<coolify-host>/webhooks/source/github/events/manual`
- Content type: `application/json`
- Secret: the app's GitHub webhook secret in Coolify. It stays in Coolify and does not go into the repository.
- Event: push only

Without that webhook the switch does nothing. A push to another branch does not deploy.

1. Create the repository in Coolify as Docker Compose from `docker-compose.yaml`.
2. Set the environment variables again. Do not copy `ADMIN_PASSWORD` or `NUXT_SESSION_PASSWORD` from a local `.env` or from `.env.example`.
3. Set `NUXT_PUBLIC_BASE_URL` to the public app domain, for example `https://price-alarm.example.com`.
4. Set `NUXT_PUBLIC_LANG` to `de` or `en`.
5. Set SMTP and `NOTIFICATION_EMAIL` when mail should go out.
6. Set the domain on the Compose service `app`, port `3000`. The general domains field does not apply to Docker Compose. The worker and Mongo stay internal and have no public port.
7. Keep the volume `pricealarm-mongo`. The next deploy would otherwise start with an empty database.
8. Add the webhook above to the GitHub repository so a push to `main` deploys again.

Run one app replica and one worker replica. The worker claims a source in Mongo so a second process does not send the same check twice.

Production starts with no products. The first data comes from the interface.

Compose does not start while `ADMIN_PASSWORD` or `NUXT_SESSION_PASSWORD` is missing. If the placeholders are still in the environment, the app exits at startup.

## Scraper

HTTP and Chrome run first. Browserless is only the fallback:

1. HTTP reads the selector from the first HTML response.
2. Google Chrome through Playwright when the mode is `browser`, or when `auto` finds no price. `auto` switches to the browser on HTTP 403, 503, or a Cloudflare page. Mode `http` does not open Chrome.
3. When `BROWSERLESS_TOKEN` is set and that local result has no price, the worker asks Browserless Smart Scrape for the rendered HTML and reads the same selector. No token means the check stops after the local result.

The worker launches the installed Chrome (`channel: 'chrome'`), not the Chromium build shipped with Playwright. Locally that is the Chrome on the machine. The worker image installs `google-chrome-stable` on amd64. On arm64 it installs Debian Chromium, because Google Chrome publishes no arm64 package, and the worker uses that binary. `pnpm exec playwright install` is not required. If the headless check stays on a bot page, the same check opens one visible window and closes it afterwards. Without a display that window fails and, when a token is set, the Browserless call still runs.

Selector kinds:

- Attribute: name and value, for example `data-cy` and `product-price-container`.
- Class contains: only the stable fragment, for example `ModelPrice-`. The hashed class list from the browser is not stored.
- CSS: one free selector.

The reader takes the text of the first match, or a named attribute such as `content`. The shortened raw text is stored on the source, so a wrong selector is visible.

Three public pages of the same article, checked on 8 December 2026, are examples of these kinds only:

- rebuy: attribute `data-cy` = `product-price-container`. HTTP is enough.
- backmarket: attribute `data-qa` = `productpage-product-price`. Plain HTTP is blocked.
- swappie: class contains `ModelPrice-`. Plain HTTP is blocked.

Further pages use the same fields. There is no code per domain. Login walls, variant clicks, and a stealth plugin are not built in. The stored result is the Browserless check when a token is set and the local check missed. Otherwise the local error stays on the source.

Only `http` and `https`. Loopback, private networks, link-local, and metadata addresses are rejected, including after a redirect. The minimum interval is 15 minutes.

Prices are stored as cents. The parser accepts `1.299,00 €`, `€ 12.99`, `1,299.00`, `999 €`, `12,99`, `ab 19,99`, and `from 19.99`.

Mail goes out when the lowest successful price in the product currency falls to the target or below it, or when mail on price change is on and a price actually changes. While the price stays under the target, a second target mail is not sent. Both reasons share the daily limit per product. The day is Europe/Berlin. When the limit is reached, or SMTP is empty, the price is still saved.

## Data model (MongoDB)

| Collection | Fields |
| --- | --- |
| `products` | `name`, `notes`, `currency`, `intervalMinutes`, `targetPriceCents`, `notifyOnChange`, `active`, `alarmLatched`, `lastCheckedAt`, `cheapestPriceCents`, `cheapestSourceId`, `mailDay`, `mailCount`, timestamps |
| `sources` | `productId`, `label`, `url`, `match`, `selectorKey`, `selectorValue`, `read`, `readAttribute`, `mode`, `intervalMinutes`, `currency`, `active`, `sortOrder`, `nextCheckAt`, `checking`, last price, raw text, status, error, `lastModeUsed` |
| `checks` | one document per run: price, raw text, status, error, duration, path, `checkedAt`. TTL 180 days |
| `settings` | one document `key: default` with `maxMailsPerProductPerDay` |

`mailDay` is `YYYY-MM-DD` in Europe/Berlin. A new day sets the counter back to 0 on the next attempt. The login password is not stored in `settings`.

Limits: 20 sources per product, interval 15 to 10080 minutes, at most 24 mails per product per day.

## Where to change things

| Task | File |
| --- | --- |
| Interface and mail copy | `locales/de.json` and `locales/en.json`, the same keys |
| Instance language | `NUXT_PUBLIC_LANG`, read in `plugins/locale.js` |
| Session on every page except `/login` | `middleware/auth.global.js` |
| Session on every API route except login, logout, and `GET /api/auth/me` | `server/middleware/auth.js` |
| Password check | `server/utils/password.js`, value from `ADMIN_PASSWORD` |
| Production rejects placeholder passwords | `server/plugins/production-secrets.js` |
| Input validation | `server/utils/schemas.js` |
| Price in cents | `lib/price.js` |
| Build a selector | `lib/selector.js` |
| Reject private addresses | `lib/ssrf.js` |
| HTTP, then Chrome, then Browserless | `lib/scrape.js`, `lib/browser.js`, `lib/browserless.js` |
| Alarm and daily limit | `lib/alarm.js` |
| The long-running check loop | `worker/index.js` |
| SMTP | `lib/mail.js`, values from the environment |
| Product list | `stores/products.js`, `pages/index.vue` |
| Product, sources, history | `pages/products/[id].vue` |
| Daily limit and test mail | `pages/settings.vue` |
| Nuxt, modules, `runtimeConfig` | `nuxt.config.js` |
| Nuxt UI colors `primary` and `neutral` | `app.config.js` |
| Surface colors | `assets/css/main.css` |

## Project layout

```text
locales/          de.json and en.json, same keys
plugins/          locale.js, pinia.js
stores/           products.js
composables/      readError, useFormat
components/       product and source forms, small history
layouts/          default, plain
pages/            /, /login, /products/:id, /settings
middleware/       auth.global.js
lib/              price, selector, SSRF, scrape, alarm, mail
worker/           long-running Node process
server/api/       REST for products, sources, checks, settings, auth
server/models/    Mongoose: Product, Source, Check, Setting
server/utils/     auth, Zod, records
server/middleware auth.js and security.js
assets/css/       Tailwind 4 theme, no tailwind.config.js
```

## API

Every route except the three auth exceptions requires the session. The gate is `server/middleware/auth.js`, not only the individual handlers. Five login attempts per minute and IP, kept in process memory.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/login`, `/api/auth/logout` | Login is public. Logout works with or without a session. |
| GET | `/api/auth/me` | Public. Responds `{ admin: true|false }`. |
| GET, POST | `/api/products` | Session |
| GET, PUT, DELETE | `/api/products/:id` | Session. DELETE also removes sources and checks. |
| POST | `/api/products/:id/check` | Session. Queues active sources for an immediate check. |
| POST | `/api/products/:id/sources` | Session. At most 20 sources. |
| GET | `/api/products/:id/checks` | Session. At most 200 entries. |
| PUT, DELETE | `/api/sources/:id` | Session |
| POST | `/api/sources/:id/check` | Session |
| GET, PUT | `/api/settings` | Session. No secrets. PUT sets only the daily limit. |
| POST | `/api/settings/test-mail` | Session |

## Before you push

This repository can be public. Real secrets must not go with it.

- `.env` is in `.gitignore` and in `.dockerignore`. `git status` must not list it as a new file. A local image build does not copy it into the image.
- `.env.example` contains placeholders only. Production rejects those same values.
- `docker-compose.yaml` sets passwords and SMTP only through `${...}`.
- `node_modules`, `.nuxt`, `.output`, and `.data` stay local.
- Do not commit real mailboxes, personal product lists, saved shop HTML, or screenshots of a real mailbox.
- Logs do not print passwords, SMTP credentials, or the Browserless token.

## License

Public repository. This guide is enough to run your own instance. The repository does not include an open-source license.
