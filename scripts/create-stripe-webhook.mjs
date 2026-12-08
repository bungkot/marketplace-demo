import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;

if (!secretKey) {
  throw new Error("STRIPE_SECRET_KEY is required.");
}

const webhookUrl =
  process.env.STRIPE_WEBHOOK_URL ??
  (process.env.NEXT_PUBLIC_APP_URL
    ? `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/stripe/webhook`
    : undefined);

if (!webhookUrl) {
  throw new Error(
    "Set STRIPE_WEBHOOK_URL or NEXT_PUBLIC_APP_URL before registering the webhook.",
  );
}

let parsedUrl;
try {
  parsedUrl = new URL(webhookUrl);
} catch {
  throw new Error("STRIPE_WEBHOOK_URL must be a valid absolute URL.");
}

if (parsedUrl.protocol !== "https:" || parsedUrl.hostname === "localhost") {
  throw new Error(
    "Stripe webhook registration requires a public HTTPS Production URL.",
  );
}

if (
  parsedUrl.hostname.includes("localhost") ||
  parsedUrl.hostname.endsWith(".127.0.0.1.nip.io")
) {
  throw new Error("Local URLs cannot be registered as Stripe webhooks.");
}

const stripe = new Stripe(secretKey);
const enabledEvents = [
  "checkout.session.completed",
  "checkout.session.expired",
  "account.updated",
];

const existingEndpoints = await stripe.webhookEndpoints.list({ limit: 100 });
const existingEndpoint = existingEndpoints.data.find(
  (endpoint) => endpoint.url === webhookUrl,
);

if (existingEndpoint) {
  const endpoint = await stripe.webhookEndpoints.update(existingEndpoint.id, {
    enabled_events: enabledEvents,
  });

  console.log(`Webhook endpoint reused: ${endpoint.id}`);
  console.log(`URL: ${endpoint.url}`);
  console.log(
    "Use the signing secret already stored as STRIPE_WEBHOOK_SECRET.",
  );
  process.exit(0);
}

const endpoint = await stripe.webhookEndpoints.create({
  url: webhookUrl,
  connect: true,
  enabled_events: enabledEvents,
});

console.log(`Webhook endpoint created: ${endpoint.id}`);
console.log(`URL: ${endpoint.url}`);
console.log("Signing secret:", endpoint.secret);
