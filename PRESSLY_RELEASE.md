# Pressly Laundry release

This update changes the existing application in place. It does not deploy, reset the database, convert historical amounts, or enable online payment collection.

## What changed

- Pressly Laundry name across public pages, authentication, customer/admin workspaces and email subjects; shared confirmed Abuja contact details and clickable telephone, email and Instagram links.
- Shared responsive official-logo component with a text fallback. The official PNG was supplied during implementation as `Pressly-logo.png`; its filename is normalized to `pressly-logo.png` for Linux deployment. The artwork bytes are unchanged; CSS frames its transparent margins. Metadata, favicon and the manifest use this file.
- SEO title, description, Open Graph, business structured data and web manifest. No invented reviews, pricing, turnaround promises or policies.
- Washing and Ironing only for new bookings. Other existing service rows are disabled, never deleted. Existing order item snapshots remain intact.
- New orders use NGN through the shared `Intl.NumberFormat` utility. Existing orders retain GHS and their original values; they are explicitly displayed in that currency, not relabelled as naira.
- Existing service rates are preserved internally but hidden and unusable until an administrator explicitly enters confirmed NGN rates and pricing units. There are no client-side fallback prices.
- Pickup and return-delivery dates/windows are stored independently. Scheduling uses Abuja time, rejects Sundays, and accepts only configured windows within 08:00–17:00. Opening hours do not create slots automatically.
- Pickup and delivery fees are zero. `backend.operations.delivery_fee` is the strategy boundary for future distance pricing; quotes, order totals and stored fees use the same strategy. Future distance pricing still requires validated distance inputs and approved tariffs.
- Booking and pay-later approval gates default off. Express service and all online payment choices are rejected server-side. Every new order remains unpaid.
- Website support, account/session behavior, password resets, saved addresses, admin order/customer management and the existing Railway/API routing architecture remain in place.
- WhatsApp is identified as the preferred channel, with automated delivery explicitly inactive. No WhatsApp number, credential, delivery promise or active integration has been invented.

## Data migration

`backend/migrations/002_pressly.sql` adds the price-configuration flag, order currency, delivery date/window and delivery fee. It disables legacy services and activates Washing/Ironing. It does not delete accounts, addresses, services, orders, messages, payment aliases or history. Existing order amounts and item titles are unchanged.

The API startup runs numbered PostgreSQL migrations once, in the existing transaction mechanism. Local SQLite compatibility receives the same additive migration once. Production continues to use the existing `DATABASE_URL` and PostgreSQL service.

The historical GHS default is intentional for backfilling old orders. New booking creation explicitly writes NGN in the same transaction. Retained legacy identifiers (`dees_session`, `DeesWeb`, existing database names and local SQLite filename) preserve active sessions and deployment compatibility; they are not customer-facing branding.

Before release, test against a restored PostgreSQL staging backup and confirm legacy orders really originated in GHS. PostgreSQL migration execution has not been verified against a running PostgreSQL instance in this environment.

## Required client information

1. Washing/Ironing prices and billing units (kg or item supported by the current model).
3. Approved pickup/delivery windows and operational capacity. The existing pickup capacity of 10 bookings per window is preserved, not presented as a newly approved business rule; confirm it before launch. Delivery capacity/routing is not automated.
4. Turnaround arrangements and whether proposed delivery dates can be fulfilled. There is deliberately no invented minimum turnaround interval.
5. Approved terms/privacy, cancellation/refund/garment-care policies and hosting/data-processing decisions. Replace the clearly marked pending policy pages before launch.
6. Pay-later collection rules and approval to accept bookings.
7. Flutterwave merchant account, test/live credentials, currency support, webhook verification requirements, payment timing, refunds and settlement decisions. There is currently no Flutterwave SDK/API/webhook integration. `require_pay_later` is the disabled payment boundary; future implementation must verify provider transactions server-side (reference, currency, amount, status and replay protection) before recording payment. Merely supplying credentials must not enable collection.
8. Confirmed WhatsApp sender/provider, credentials, approved templates and customer consent/opt-out rules. Connect an asynchronous notification adapter after approval; the current `notification_status` boundary deliberately reports inactive. Keep any future messaging/payment credentials backend-only. The contact phone has not been assumed to be a WhatsApp number.

## New Railway variables (API service only)

Safe defaults, also documented in `.env.example`:

```dotenv
PRESSLY_BOOKING_ENABLED=false
PRESSLY_PAY_LATER_ENABLED=false
PRESSLY_SLOTS_JSON=[]
```

`PRESSLY_SLOTS_JSON` is a JSON array of client-approved `HH:MM-HH:MM` strings, using WAT/UTC+1. Empty means no scheduling. Windows must be unique and within business hours; invalid configuration fails startup. Do not copy invented example windows into production.

Enable `PRESSLY_PAY_LATER_ENABLED=true` only after payment rules are approved. Enable `PRESSLY_BOOKING_ENABLED=true` only after the policies, rates, units, windows, capacity and turnaround arrangements above are approved. A customer still cannot book an unconfigured service price. No new frontend secret/environment variables are required.

Keep existing `DATABASE_URL`, `API_INTERNAL_ORIGIN`, SMTP credentials and all service identifiers. Keep `DEMO_MODE=false` and `COOKIE_SECURE=true` in production. SMTP is still required for production reset/verification emails; WhatsApp does not replace those flows.

## Exact release procedure

1. Review the diff, including the pre-existing user changes in `backend/main.py` and `next-env.d.ts`. Do not reset or overwrite those changes. Finalize approved policy text, and run `npm run build`, `python -m compileall -q backend tests`, and `python -m unittest discover -s tests -v` with the backend dependencies plus httpx installed.
2. Back up the existing Railway PostgreSQL service and restore to an isolated staging database. Deploy the API revision to staging with its staging `DATABASE_URL`. Confirm `/api/health`, `/api/setup`, migration `002_pressly` in `schema_migrations`, preserved row counts/history, and unset service prices. Do not run an importer or database-reset command.
3. In the existing production API service, retain its reference `DATABASE_URL`. Set the three new safe-default variables above, `DEMO_MODE=false`, and `COOKIE_SECURE=true`. Retain existing origin/internal-network settings until the custom domain is ready. Use the existing `backend/Dockerfile`, root build context and private port 8000.
4. After explicit release approval, deploy the API revision. Startup applies migration 002 once. Verify health, setup blockers, preserved customer login and historical order values before deploying web. On rollback, keep the additive schema and booking disabled; do not drop columns or restore over live data casually.
5. Deploy the web revision using the existing root `Dockerfile`. Preserve `API_INTERNAL_ORIGIN` pointing at the existing private API host/port (8000 for the supplied backend Dockerfile). The duplicate build-time rewrite was removed after browser testing found it overriding the runtime proxy with an incorrect hardcoded host/port. The existing runtime proxy now handles API traffic. Its same-origin check uses the actual HTTP Host and proxy protocol instead of Next?s normalized internal hostname; foreign origins remain rejected. Do not rename services or replace the PostgreSQL service.
6. For the custom domain cutover, attach `presslylaundry.com` and `www.presslylaundry.com` to the existing web service, apply the DNS records shown for that service, and wait for HTTPS readiness. Set API `PUBLIC_ORIGIN=https://presslylaundry.com`. Set `ALLOWED_ORIGINS` to the comma-separated HTTPS origins for both domains and any Railway web origin still intentionally in use. Redeploy API after variable changes. Keep browser requests on the same web origin via `/api`; do not expose the private API. Verify login/logout, reset links and cookie behavior separately on each domain. Existing host-only cookies will not transfer from the Railway hostname to the custom domain; users must sign in on the new hostname.
7. Sign in with an existing admin. Under Service Pricing, enter each approved NGN rate and confirmed unit. Original order snapshots must remain unchanged. Configure only approved scheduling windows and enable pay-later after approval. Replace pending policy copy and obtain launch approval before setting `PRESSLY_BOOKING_ENABLED=true` and redeploying API.
8. Verify customer registration/login/reset, customer-vs-admin access, an NGN quote, free pickup/delivery, Sunday rejection, a scheduled delivery, unpaid payment state, tracking and support. Confirm unconfigured prices and all online payment requests are rejected. Keep live payment and WhatsApp integrations inactive until implemented and separately verified.

No push or deployment has been performed by this task.

## Validation

- Production frontend build and TypeScript checking: passed (existing CSS autoprefixer warnings about start/end alignment).
- Python compilation: passed.
- Backend unittest suite: 14 passed, covering login/registration/reset/logout, access controls, addresses/payment aliases, support/inquiries, admin status transitions, booking calculations, pending-price gates, disabled online payment/express, Sunday rejection, slot validation and historical currencies.
- Shared currency utility: passed for NGN zero/fractional values and legacy GHS values.
- Local test dependencies: initial backend run was blocked by missing `email-validator`; installed the existing dependency into ignored `.test-deps` and reran successfully. No project runtime dependency added.
- Browser checks: passed for 13 public routes at 1440px and 390px, seven authenticated customer routes, customer/admin login through the runtime proxy, booking setup blockers, foreign-origin rejection, and absence of horizontal overflow or JavaScript exceptions. Homepage, booking and admin screenshots inspected; official logo verified on light and dark surfaces. Screenshots are in ignored `.test-artifacts/`.
- Initial browser checks failed on a build-time API rewrite and normalized-host origin comparison; both were corrected and the complete browser suite passed afterward.
- Production PostgreSQL migration, real SMTP, custom domains, live payments and WhatsApp delivery: not verified here.

## Files changed

`backend/main.py` and `next-env.d.ts` already contained user changes when work started. Their existing changes were preserved.

- `.dockerignore`
- `.env.example`
- `.gitignore`
- `PRESSLY_RELEASE.md`
- `RAILWAY_SETUP.md`
- `README.md`
- `app/about/page.tsx`
- `app/account-settings/page.tsx`
- `app/admin/page.tsx`
- `app/api/[...path]/route.ts`
- `app/book-a-pickup/page.tsx`
- `app/components/BrandLogo.tsx`
- `app/components/BusinessContact.tsx`
- `app/components/PublicLayout.tsx`
- `app/contact/page.tsx`
- `app/corporate/page.tsx`
- `app/dashboard/dashboard.module.css`
- `app/dashboard/page.tsx`
- `app/faq/page.tsx`
- `app/globals.css`
- `app/home.module.css`
- `app/how-it-works/page.tsx`
- `app/layout.tsx`
- `app/lib/api.ts`
- `app/lib/business.ts`
- `app/locations/page.tsx`
- `app/login/page.tsx`
- `app/manifest.ts`
- `app/my-orders/OrdersShell.tsx`
- `app/my-orders/[id]/page.tsx`
- `app/my-orders/order-data.ts`
- `app/my-orders/page.tsx`
- `app/page.tsx`
- `app/privacy/page.tsx`
- `app/register/page.tsx`
- `app/register/register.module.css`
- `app/saved-addresses/new/page.tsx`
- `app/services/page.tsx`
- `app/support/page.tsx`
- `app/terms/page.tsx`
- `backend/bootstrap_admin.py`
- `backend/main.py`
- `backend/migrations/002_pressly.sql`
- `backend/operations.py`
- `next-env.d.ts`
- `next.config.mjs`
- `package.json`
- `public/images/pressly-logo.png`
- `scripts/pressly_browser_check.cjs`
- `tests/test_api.py`
