# SSLCommerz payment setup

Online payment flow: checkout creates the order → `POST /api/payment/sslcommerz/init`
→ redirect to SSLCommerz → SSLCommerz POSTs back to `/api/payment/sslcommerz/{success,fail,cancel}`
→ success is verified with SSLCommerz's validation API → `/payment/result`.

## Environment variables (server only, never `NEXT_PUBLIC_`)

Put these in `.env.local` for local dev and in the hosting provider's env settings for production:

```
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_IS_LIVE=false        # true only for live store credentials
SITE_URL=https://your-domain    # public origin used for SSLCommerz callbacks
```

Sandbox credentials are used while `SSLCOMMERZ_IS_LIVE` is not `true`.

## How the amount and status are protected

- Order and scratch-card amounts come from the backend (the server-priced order total or the
  saved delivery charge). The browser's amount is ignored.
- A payment counts only after SSLCommerz's validation API confirms it for the same record
  (`value_a`), the same amount, and a validation id that has not been used before.
- The result is saved on the order or claim by the backend's internal endpoints, which
  require `PROXY_SECRET`.
- Success/fail/cancel callbacks from the browser never write a failure on their own. The IPN
  (`/api/payment/sslcommerz/ipn`, sent as `ipn_url` on every session) is the server-to-server
  confirmation and uses the same checks. It returns 500 on internal errors so SSLCommerz retries.

## Before going live

- Set `SITE_URL` to the public site origin in production, and make sure the IPN URL is allowed
  for the store in SSLCommerz's merchant panel.
- Run one full order and one scratch-card payment on the sandbox (`SSLCOMMERZ_IS_LIVE=false`)
  before switching the store to live.
