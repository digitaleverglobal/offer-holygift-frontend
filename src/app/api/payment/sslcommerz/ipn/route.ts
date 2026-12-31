import { settleSslcommerzCallback } from "@/lib/sslcommerzSettle";

export const runtime = "nodejs";

// Server-to-server notification from SSLCommerz. It works even when the customer's browser
// never returns to the site. The same validation as the success callback applies. A 500
// makes SSLCommerz retry the notification.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  try {
    await settleSslcommerzCallback(form);
    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("[sslcommerz] IPN failed:", error instanceof Error ? error.message : error);
    return new Response("Retry", { status: 500 });
  }
}
