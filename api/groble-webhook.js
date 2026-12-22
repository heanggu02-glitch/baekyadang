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
      const first = await kv(["SET", "byd:paid:" + merchantUid,
        JSON.stringify({ ref, credits }), "NX", "EX", 2592000]);
      if (first.result) {
        await kv(["SET", "byd:claim:" + ref,
          JSON.stringify({ credits, merchantUid }), "EX", 2592000]);
      }
      return send(200, { ok: true });
    }
    if (event.type === "payment.refunded" && merchantUid) {
      // Mark first: a claim racing this webhook checks the flag and the
      // byd:clawed:<uid> NX below decides who performs the one clawback.
      await kv(["SET", "byd:refunded:" + merchantUid, "1", "EX", 7776000]);
      const paid = await kv(["GET", "byd:paid:" + merchantUid]);
      if (paid.result) {
        let ref = paid.result;
        try { ref = JSON.parse(paid.result).ref || ref; } catch (e) { /* legacy plain ref */ }
        // Not claimed yet: deleting the grant is the whole clawback.
        await kv(["DEL", "byd:claim:" + ref]);
      }
      // Already claimed into a device balance: take the credits back.
      // Balance may go negative; the next purchase offsets the debt first,
      // so refund-then-spend cannot keep the credits.
      const grant = await kv(["GET", "byd:grant:" + merchantUid]);
      if (grant.result) {
        const g = JSON.parse(grant.result);
        const first = await kv(["SET", "byd:clawed:" + merchantUid, "1", "NX", "EX", 7776000]);
        if (first.result && g.device && Number(g.credits) > 0) {
          await kv(["INCRBY", "byd:bal:" + g.device, -Number(g.credits)]);
          await kv(["SET", "byd:notice:" + g.device, String(g.credits), "EX", 2592000]);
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
