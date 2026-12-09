import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const requiredEnvironment = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_APP_URL",
];

const missing = requiredEnvironment.filter(
  (name) => !process.env[name]?.trim(),
);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}`,
  );
}

const appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL);
if (
  appUrl.protocol !== "https:" ||
  appUrl.pathname !== "/" ||
  appUrl.username ||
  appUrl.password ||
  appUrl.hostname === "localhost" ||
  appUrl.hostname === "127.0.0.1" ||
  appUrl.hostname === "::1"
) {
  throw new Error(
    "NEXT_PUBLIC_APP_URL must be a public HTTPS origin without a path.",
  );
}

const webhookUrl = `${appUrl.origin}/api/stripe/webhook`;
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

await stripe.balance.retrieve();
console.log("Stripe secret key: reachable");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);

const tableChecks = [
  ["seller_stripe_accounts", "seller_email"],
  ["orders", "id"],
  ["listings", "id,status"],
];

for (const [table, columns] of tableChecks) {
  const { error } = await supabase
    .from(table)
    .select(columns)
    .limit(1);
  if (error) {
    throw new Error(`Supabase table check failed for ${table}: ${error.code ?? error.message}`);
  }
  console.log(`Supabase table reachable: ${table}`);
}

const rpcCheck = await supabase
  .from("orders")
  .select("status")
  .limit(1);
if (rpcCheck.error) {
  throw new Error(`Supabase order status check failed: ${rpcCheck.error.message}`);
}
console.log("Supabase order status reachable");

const webhookEndpoints = await stripe.webhookEndpoints.list({ limit: 100 });
const webhookEndpoint = webhookEndpoints.data.find(
  (endpoint) => endpoint.url === webhookUrl,
);
if (!webhookEndpoint) {
  throw new Error(
    `No Stripe webhook endpoint is registered for ${webhookUrl}.`,
  );
}
if (!webhookEndpoint.connect) {
  throw new Error("The production webhook endpoint is not configured for Connect events.");
}

const requiredEvents = new Set([
  "checkout.session.completed",
  "checkout.session.expired",
  "account.updated",
]);
const missingEvents = [...requiredEvents].filter(
  (event) => !webhookEndpoint.enabled_events.includes(event),
);
if (missingEvents.length > 0) {
  throw new Error(
    `Production webhook is missing events: ${missingEvents.join(", ")}`,
  );
}
console.log(`Stripe webhook endpoint: ${webhookEndpoint.id}`);

const successResponse = await fetch(
  `${appUrl.origin}/checkout/success?session_id=invalid`,
);
if (!successResponse.ok) {
  throw new Error(
    `Production success route returned HTTP ${successResponse.status}.`,
  );
}
const successHtml = await successResponse.text();
if (!successHtml.includes("Order confirmation")) {
  throw new Error("Production success route did not render the order confirmation page.");
}
console.log("Production success route: reachable");
