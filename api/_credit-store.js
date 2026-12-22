// Shared helpers for Groble webhook -> credit claim.
// Storage: Upstash Redis REST (Vercel KV naming also accepted).
// Env: KV_REST_API_URL / KV_REST_API_TOKEN
//   or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN

function kvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function kv(command) {
  const cfg = kvConfig();
  if (!cfg) return { configured: false, result: null };
  const r = await fetch(cfg.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + cfg.token, "Content-Type": "application/json" },
    body: JSON.stringify(command)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("KV error " + r.status);
  return { configured: true, result: data.result };
}

// Amount (KRW) -> credits. 5,000 covers both credit-10 and 총운(credit 10 included).
const AMOUNT_CREDITS = { 5000: 10, 9000: 20, 12000: 30, 17500: 50, 25000: 100 };

function creditsFor(object) {
  // Optional exact mapping by Groble content id: GROBLE_CREDIT_PRODUCTS="id:10,id2:20"
  const map = {};
  (process.env.GROBLE_CREDIT_PRODUCTS || "").split(",").forEach((pair) => {
    const [id, n] = pair.split(":").map((s) => (s || "").trim());
    if (id && Number(n) > 0) map[id] = Number(n);
  });
  const contentId = object && object.content && object.content.id;
  if (contentId && map[contentId]) return map[contentId];
  const pricing = (object && object.pricing) || {};
  const finalAmount = Number(pricing.finalAmount) || 0;
  if (AMOUNT_CREDITS[finalAmount]) return AMOUNT_CREDITS[finalAmount];
  // Coupon discounts lower finalAmount below the list price; the buyer still
  // bought the same credit pack, so restore the pre-coupon amount
  // (Groble webhook docs: pricing.couponDiscountAmount, pricing.originalAmount,
  // pricing.optionDiscountAmount excludes coupon discounts).
  const coupon = Number(pricing.couponDiscountAmount) || 0;
  if (coupon > 0 && AMOUNT_CREDITS[finalAmount + coupon]) {
    return AMOUNT_CREDITS[finalAmount + coupon];
  }
  const original = Number(pricing.originalAmount) || 0;
  const optionDiscount = Number(pricing.optionDiscountAmount) || 0;
  if (original > 0 && AMOUNT_CREDITS[original - optionDiscount]) {
    return AMOUNT_CREDITS[original - optionDiscount];
  }
  if (original > 0 && AMOUNT_CREDITS[original]) return AMOUNT_CREDITS[original];
  return 0;
}

const REF_RE = /^[A-Za-z0-9\-_.:=~]{16,128}$/;

function cors(origin) {
  const allowed = [
    "https://baekyadang.vercel.app",
    "https://heanggu02-glitch.github.io"
  ];
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin || "") ? origin : allowed[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin"
  };
}

module.exports = { kv, kvConfig, creditsFor, REF_RE, cors };
