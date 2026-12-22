// Groble payment webhook receiver.
// Register in Groble: 내 스토어 > 연동 > https://baekyadang.vercel.app/api/groble-webhook
// Events: payment.completed, payment.refunded
// Env: GROBLE_WEBHOOK_SECRET (issued once at registration), KV_* (see _credit-store.js)
// Signature: HEX(HMAC-SHA256(secret, "{timestamp}.{raw_body}")), timestamp within ±5 min.

const crypto = require("crypto");
const { kv, kvConfig, creditsFor, REF_RE } = require("./_credit-store");

module.exports.config = { api: { bodyParser: false } };

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function timingSafeEqualHex(a, b) {
  try {
    const ba = Buffer.from(String(a || ""), "hex");
    const bb = Buffer.from(String(b || ""), "hex");
    return ba.length > 0 && ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
  } catch (e) { return false; }
}

async function handler(req, res) {
  const send = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(body));
  };
  if (req.method !== "POST") return send(405, { ok: false });

  const secret = process.env.GROBLE_WEBHOOK_SECRET || "";
  if (!secret || !kvConfig()) {
    // Not activated yet: 503 makes Groble retry instead of dropping the event.
    return send(503, { ok: false, code: "NOT_CONFIGURED" });
  }

  const raw = await readRaw(req);
  const timestamp = req.headers["x-groble-timestamp"] || "";
  const signature = req.headers["x-groble-signature"] || "";
  const signaturePrev = req.headers["x-groble-signature-previous"] || "";
  const ts = Number(timestamp);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return send(401, { ok: false });

  const expected = crypto.createHmac("sha256", secret)
    .update(timestamp + "." + raw.toString("utf8")).digest("hex");
  if (!timingSafeEqualHex(expected, signature) && !timingSafeEqualHex(expected, signaturePrev)) {
    return send(401, { ok: false });
  }

  let event;
  try { event = JSON.parse(raw.toString("utf8")); } catch (e) { return send(400, { ok: false }); }
  const object = (event.data && event.data.object) || {};
  const merchantUid = String(object.merchantUid || "");
  const ref = String(object.sellerReference || "");

  try {
    if (event.type === "payment.completed") {
      const credits = creditsFor(object);
      if (!credits || !REF_RE.test(ref) || !merchantUid) {
        return send(200, { ok: true, ignored: true });
      }
      // Refund arrived first (out-of-order delivery): never grant.
      const refunded = await kv(["GET", "byd:refunded:" + merchantUid]);
      if (refunded.result) return send(200, { ok: true, ignored: true });
      // Idempotency: one grant per merchantUid, claim expires in 30 days.
      const paidAmount = Number(object.pricing && object.pricing.finalAmount) || 0;
      const first = await kv(["SET", "byd:paid:" + merchantUid,
        JSON.stringify({ ref, credits, amount: paidAmount }), "NX", "EX", 2592000]);
      if (first.result) {
        await kv(["SET", "byd:claim:" + ref,
          JSON.stringify({ credits, merchantUid }), "EX", 2592000]);
      }
      return send(200, { ok: true });
    }
    if (event.type === "payment.refunded" && merchantUid) {
      const refund = object.refund || {};
      const isPartial = refund.partialRefund === true && Number(refund.amount) > 0;
      const paid = await kv(["GET", "byd:paid:" + merchantUid]);
      let paidRef = "", paidCredits = 0, paidAmount = 0;
      if (paid.result) {
        try {
          const p = JSON.parse(paid.result);
          paidRef = p.ref || ""; paidCredits = Number(p.credits) || 0;
          paidAmount = Number(p.amount) || 0;
        } catch (e) { paidRef = paid.result; /* legacy plain ref */ }
      }
      if (!paidAmount) paidAmount = Number(object.pricing && object.pricing.finalAmount) || 0;

      if (isPartial) {
        // Partial refund: claw back only the proportional share, not all
        // credits. Groble sends one event per partial cancellation with
        // refund.amount = this event's amount; pricing stays the original
        // purchase amount. Idempotency key: merchantUid + refundedAt.
        const evtKey = "byd:refundevt:" + merchantUid + ":" + String(refund.refundedAt || refund.amount);
        const firstEvt = await kv(["SET", evtKey, "1", "NX", "EX", 7776000]);
        if (!firstEvt.result) return send(200, { ok: true, duplicate: true });
        const cum = await kv(["INCRBY", "byd:refundamt:" + merchantUid, Number(refund.amount)]);
        await kv(["EXPIRE", "byd:refundamt:" + merchantUid, 7776000]);
        const totalCredits = paidCredits;
        if (!totalCredits || !paidAmount) return send(200, { ok: true, ignored: true });
        const target = Math.min(totalCredits,
          Math.round(totalCredits * Math.min(Number(cum.result), paidAmount) / paidAmount));
        await kv(["SET", "byd:refundtarget:" + merchantUid, String(target), "EX", 7776000]);
        const already = Number((await kv(["GET", "byd:clawedcredits:" + merchantUid])).result) || 0;
        const delta = target - already;
        if (delta > 0) {
          const grant = await kv(["GET", "byd:grant:" + merchantUid]);
          if (grant.result) {
            const g = JSON.parse(grant.result);
            if (g.device) {
              await kv(["INCRBY", "byd:clawedcredits:" + merchantUid, delta]);
              await kv(["EXPIRE", "byd:clawedcredits:" + merchantUid, 7776000]);
              await kv(["INCRBY", "byd:bal:" + g.device, -delta]);
              await kv(["SET", "byd:notice:" + g.device, String(delta), "EX", 2592000]);
            }
          } else if (paidRef) {
            // Not claimed yet: shrink the pending grant instead. A later
            // claim also checks byd:refundtarget, so no double deduction.
            const claim = await kv(["GET", "byd:claim:" + paidRef]);
            if (claim.result) {
              const c = JSON.parse(claim.result);
              c.credits = Math.max(0, (Number(c.credits) || 0) - delta);
              await kv(["SET", "byd:claim:" + paidRef, JSON.stringify(c), "EX", 2592000]);
              await kv(["INCRBY", "byd:clawedcredits:" + merchantUid, delta]);
              await kv(["EXPIRE", "byd:clawedcredits:" + merchantUid, 7776000]);
            }
          }
        }
        return send(200, { ok: true, partial: true });
      }

      // Full refund. Mark first: a claim racing this webhook checks the flag.
      await kv(["SET", "byd:refunded:" + merchantUid, "1", "EX", 7776000]);
      if (paidRef) {
        // Not claimed yet: deleting the grant is the whole clawback.
        await kv(["DEL", "byd:claim:" + paidRef]);
      }
      // Already claimed into a device balance: take the credits back, minus
      // any share a previous partial refund already clawed. Balance may go
      // negative; the next purchase offsets the debt first.
      const grant = await kv(["GET", "byd:grant:" + merchantUid]);
      if (grant.result) {
        const g = JSON.parse(grant.result);
        const legacyClawed = await kv(["GET", "byd:clawed:" + merchantUid]);
        if (!legacyClawed.result && g.device && Number(g.credits) > 0) {
          const already = Number((await kv(["GET", "byd:clawedcredits:" + merchantUid])).result) || 0;
          const delta = Math.max(0, Number(g.credits) - already);
          if (delta > 0) {
            const first = await kv(["SET", "byd:clawed:" + merchantUid, "1", "NX", "EX", 7776000]);
            if (first.result) {
              await kv(["INCRBY", "byd:bal:" + g.device, -delta]);
              await kv(["SET", "byd:notice:" + g.device, String(delta), "EX", 2592000]);
            }
          }
        }
      }
      return send(200, { ok: true });
    }
    return send(200, { ok: true, ignored: true });
  } catch (e) {
    return send(500, { ok: false }); // Groble retries with backoff
  }
}

module.exports = handler;
