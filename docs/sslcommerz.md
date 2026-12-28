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

## Before going live

- The order amount is sent by the browser to `/init`. Before live use, the backend must
  supply the amount from the saved order (or the server must look it up), so a customer
  cannot change the amount.
- The backend should mark the order as paid when the payment is verified, and accept
  `paymentMethod: "sslcommerz"`.
