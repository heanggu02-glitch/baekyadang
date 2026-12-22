// One-time credit claim after Groble payment.
// GET /api/credit-claim?ref=<sellerReference> -> { ok, status: pending|claimed|not_configured, credits }

const { kv, kvConfig, REF_RE, cors } = require("./_credit-store");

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
  if (req.method !== "GET") return send(405, { ok: false });
  if (!kvConfig()) return send(200, { ok: true, status: "not_configured", credits: 0 });

  const url = new URL(req.url, "https://baekyadang.vercel.app");
  const ref = url.searchParams.get("ref") || "";
  if (!REF_RE.test(ref)) return send(400, { ok: false, status: "bad_ref", credits: 0 });

  try {
    // GETDEL: the grant can be claimed exactly once.
    const got = await kv(["GETDEL", "byd:claim:" + ref]);
    if (!got.result) return send(200, { ok: true, status: "pending", credits: 0 });
    const grant = JSON.parse(got.result);
    return send(200, { ok: true, status: "claimed", credits: Number(grant.credits) || 0 });
  } catch (e) {
    return send(502, { ok: false, status: "error", credits: 0 });
  }
}

module.exports = handler;
