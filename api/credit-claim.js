// Server-side credit balance, keyed by a random device id the browser keeps.
// GET  /api/credit-claim?device=<id>[&ref=<sellerReference>]
//        -> { ok, status: synced|pending|claimed|refunded, credits, balance, clawed }
//        Claims a paid grant into the server balance exactly once and returns
//        the authoritative balance (localStorage is only a display cache).
// POST /api/credit-claim { device, action: "spend" }
//        -> { ok, status: spent|insufficient, balance, token }
// POST /api/credit-claim { device, action: "unspend", token }
//        -> refunds one spend (answer failed), token is single-use.
// Refunds: groble-webhook decrements byd:bal:<device> (may go negative, so a
// later purchase first offsets the debt) and leaves a one-time notice that
// the next sync returns as `clawed`.

const crypto = require("crypto");
const { kv, kvConfig, REF_RE, cors } = require("./_credit-store");

const DEVICE_RE = /^byd_dev_[a-f0-9]{32}$/;
const FREE_TRIAL = 1;

async function balanceOf(device) {
  // First sight of a device: seed the free trial credit once.
  await kv(["SET", "byd:bal:" + device, String(FREE_TRIAL), "NX"]);
  const got = await kv(["GET", "byd:bal:" + device]);
  return Number(got.result) || 0;
}

async function claimIntoBalance(device, ref) {
  const got = await kv(["GETDEL", "byd:claim:" + ref]);
  if (!got.result) return { status: "pending", credits: 0 };
  const grant = JSON.parse(got.result);
  const credits = Number(grant.credits) || 0;
  const merchantUid = String(grant.merchantUid || "");
  if (!credits || !merchantUid) return { status: "pending", credits: 0 };
  // A partial refund before claiming already shrank this grant; record the
  // original total so a later full refund claws back the right remainder.
  const refundTarget = Number((await kv(["GET", "byd:refundtarget:" + merchantUid])).result) || 0;
  // Record who received it before adding, so a refund webhook can find the
  // device and claw the credits back even after they were claimed.
  await kv(["SET", "byd:grant:" + merchantUid,
    JSON.stringify({ device, credits: credits + refundTarget, ref }), "EX", 7776000]);
  const added = await kv(["INCRBY", "byd:bal:" + device, credits]);
  // Refund may have landed while claiming: whoever wins byd:clawed:<uid>
  // (this handler or the webhook) performs the single clawback.
  const refunded = await kv(["GET", "byd:refunded:" + merchantUid]);
  if (refunded.result) {
    const first = await kv(["SET", "byd:clawed:" + merchantUid, "1", "NX", "EX", 7776000]);
    if (first.result) await kv(["INCRBY", "byd:bal:" + device, -credits]);
    return { status: "refunded", credits: 0, balance: Number(added.result) - credits };
  }
  return { status: "claimed", credits, balance: Number(added.result) };
}

async function handler(req, res) {
  const origin = req.headers.origin;
  const send = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store", ...cors(origin)
    });
    res.end(JSON.stringify(body));
  };
  if (req.method === "OPTIONS") { res.writeHead(204, cors(origin)); return res.end(); }
  if (!kvConfig()) return send(200, { ok: true, status: "not_configured", credits: 0 });

  try {
    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      body = body || {};
      const device = String(body.device || "");
      if (!DEVICE_RE.test(device)) return send(400, { ok: false, status: "bad_device" });
      await balanceOf(device);
      if (body.action === "spend") {
        const after = await kv(["INCRBY", "byd:bal:" + device, -1]);
        if (Number(after.result) < 0) {
          const restored = await kv(["INCRBY", "byd:bal:" + device, 1]);
          return send(200, { ok: true, status: "insufficient", balance: Number(restored.result) });
        }
        const token = crypto.randomBytes(16).toString("hex");
        await kv(["SET", "byd:spend:" + token, device, "EX", 600]);
        return send(200, { ok: true, status: "spent", balance: Number(after.result), token });
      }
      if (body.action === "unspend") {
        const token = String(body.token || "");
        if (!/^[a-f0-9]{32}$/.test(token)) return send(400, { ok: false, status: "bad_token" });
        const got = await kv(["GETDEL", "byd:spend:" + token]);
        if (got.result !== device) {
          return send(200, { ok: true, status: "ignored", balance: await balanceOf(device) });
        }
        const after = await kv(["INCRBY", "byd:bal:" + device, 1]);
        return send(200, { ok: true, status: "unspent", balance: Number(after.result) });
      }
      if (body.action === "redeem") {
        // Manual credit codes are verified on the server only. The browser
        // used to check hashes locally and bump a localStorage balance that
        // the next server sync overwrote, so codes never really worked and
        // reuse across devices was unchecked. Env CREDIT_CODE_HASHES is a
        // JSON map of sha256(code) hex -> credits; empty means no codes.
        const code = String(body.code || "").trim().toUpperCase().replace(/[\s\-_]/g, "");
        if (!code || code.length > 64) return send(400, { ok: false, status: "bad_code" });
        let map = {};
        try { map = JSON.parse(process.env.CREDIT_CODE_HASHES || "{}"); } catch (e) { map = {}; }
        const hash = crypto.createHash("sha256").update(code).digest("hex");
        const amount = Number(map[hash]) || 0;
        if (!amount) return send(200, { ok: true, status: "invalid_code", balance: await balanceOf(device) });
        const first = await kv(["SET", "byd:codeused:" + hash, device, "NX"]);
        if (!first.result) return send(200, { ok: true, status: "used_code", balance: await balanceOf(device) });
        const after = await kv(["INCRBY", "byd:bal:" + device, amount]);
        return send(200, { ok: true, status: "redeemed", credits: amount, balance: Number(after.result) });
      }
      return send(400, { ok: false, status: "bad_action" });
    }

    if (req.method !== "GET") return send(405, { ok: false });
    const url = new URL(req.url, "https://baekyadang.vercel.app");
    const device = url.searchParams.get("device") || "";
    const ref = url.searchParams.get("ref") || "";

    // Legacy cached clients (no device): one-time claim as before, but a
    // refunded payment no longer grants credits.
    if (!device) {
      if (!REF_RE.test(ref)) return send(400, { ok: false, status: "bad_ref", credits: 0 });
      const got = await kv(["GETDEL", "byd:claim:" + ref]);
      if (!got.result) return send(200, { ok: true, status: "pending", credits: 0 });
      const grant = JSON.parse(got.result);
      const refunded = grant.merchantUid
        ? await kv(["GET", "byd:refunded:" + grant.merchantUid]) : { result: null };
      if (refunded.result) return send(200, { ok: true, status: "refunded", credits: 0 });
      return send(200, { ok: true, status: "claimed", credits: Number(grant.credits) || 0 });
    }

    if (!DEVICE_RE.test(device)) return send(400, { ok: false, status: "bad_device", credits: 0 });
    let result = { status: "synced", credits: 0 };
    if (ref) {
      if (!REF_RE.test(ref)) return send(400, { ok: false, status: "bad_ref", credits: 0 });
      await balanceOf(device);
      result = await claimIntoBalance(device, ref);
    }
    const balance = result.balance !== undefined ? result.balance : await balanceOf(device);
    const notice = await kv(["GETDEL", "byd:notice:" + device]);
    return send(200, {
      ok: true, status: result.status, credits: result.credits || 0,
      balance, clawed: Number(notice.result) || 0
    });
  } catch (e) {
    return send(502, { ok: false, status: "error", credits: 0 });
  }
}

module.exports = handler;
