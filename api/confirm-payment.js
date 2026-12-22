/**
 * 白夜堂 (백야당) — 토스페이먼츠 결제 승인 서버리스 함수 (Vercel, Node 20)
 *
 *   POST /api/confirm-payment   { paymentKey, orderId, amount }
 *        → 토스 결제 승인 API 호출 → { ok:true, payment } / { ok:false, code, message }
 *   GET  /api/confirm-payment?orderId=BYD-...
 *        → 결제 상태 조회(가상계좌 입금 확인 폴링용) → { ok:true, status, payment }
 *   OPTIONS  → CORS preflight
 *
 * 환경변수 (Vercel > Project > Settings > Environment Variables)
 *   TOSS_SECRET_KEY   API 개별 연동 키의 시크릿 키 (test_sk_… / live_sk_…)
 *   ALLOWED_ORIGINS   쉼표로 구분한 허용 오리진 (기본: GitHub Pages + 로컬 개발)
 *
 * 주의: 시크릿 키는 절대 저장소·클라이언트 코드에 넣지 마세요. 이 파일은 process.env 로만 읽습니다.
 */

const TOSS_API = "https://api.tosspayments.com/v1/payments";
const ORDER_PREFIX = "BYD-";           // app.js newOrderId() 와 같은 접두사 — 우리 주문만 승인
const ORDER_RE = /^[A-Za-z0-9\-_=]{6,64}$/;

/* 가격표 — catalog.js 의 판매가와 같아야 합니다.
   클라이언트가 amount 를 조작해 낮은 금액으로 결제를 승인받는 일을 막습니다.
   상품 가격을 바꾸면 이 목록도 함께 바꾸세요. (묶음: b2 / b3 / all) */
const ALLOWED_AMOUNTS = new Set([1000, 3000, 3900, 4900, 5000, 7900, 9900, 11900, 24900, 9000, 12000, 17500, 25000]);

const DEFAULT_ORIGINS = [
  "https://heanggu02-glitch.github.io",
  "http://localhost:8000",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:8000"
];

function allowedOrigins() {
  const env = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return env.length ? env : DEFAULT_ORIGINS;
}

function corsHeaders(origin) {
  const list = allowedOrigins();
  const allow = list.includes(origin || "") ? origin : list[0];
  return {
    "Access-Control-Allow-Origin": allow || "",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}

function send(res, status, body, origin) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...corsHeaders(origin)
  });
  res.end(JSON.stringify(body));
}

function authHeader(secret) {
  // Basic base64(secret + ":")  — 콜론을 빠뜨리면 INCORRECT_BASIC_AUTH_FORMAT
  return "Basic " + Buffer.from(secret + ":", "utf8").toString("base64");
}

/** 브라우저로 돌려보내도 되는 필드만 추린 Payment 객체 */
function trimPayment(p) {
  if (!p || typeof p !== "object") return null;
  const out = {
    paymentKey: p.paymentKey,
    orderId: p.orderId,
    orderName: p.orderName,
    status: p.status,
    method: p.method,
    totalAmount: p.totalAmount,
    approvedAt: p.approvedAt || null,
    requestedAt: p.requestedAt || null
  };
  if (p.receipt && p.receipt.url) out.receipt = { url: p.receipt.url };
  if (p.virtualAccount) {
    out.virtualAccount = {
      bank: p.virtualAccount.bank || "",
      accountNumber: p.virtualAccount.accountNumber || "",
      customerName: p.virtualAccount.customerName || "",
      dueDate: p.virtualAccount.dueDate || "",
      expired: !!p.virtualAccount.expired
    };
  }
  if (p.easyPay && p.easyPay.provider) out.easyPay = { provider: p.easyPay.provider };
  if (p.card && p.card.cardType) out.card = { cardType: p.card.cardType };
  return out;
}

async function toss(path, init, secret) {
  const r = await fetch(TOSS_API + path, {
    ...init,
    headers: {
      Authorization: authHeader(secret),
      "Content-Type": "application/json",
      ...(init && init.headers)
    }
  });
  let data = null;
  try { data = await r.json(); } catch (e) { data = null; }
  return { status: r.status, ok: r.ok, data: data || {} };
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function handler(req, res) {
  const origin = req.headers.origin;
  const secret = process.env.TOSS_SECRET_KEY;

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders(origin));
    res.end();
    return;
  }
  if (!secret) {
    return send(res, 500, { ok: false, code: "NO_SECRET_KEY", message: "서버에 TOSS_SECRET_KEY 가 설정되지 않았습니다." }, origin);
  }

  /* ---------- 가상계좌 입금 확인 폴링 ---------- */
  if (req.method === "GET") {
    const orderId = (req.query && req.query.orderId) || "";
    if (typeof orderId !== "string" || !ORDER_RE.test(orderId) || !orderId.startsWith(ORDER_PREFIX)) {
      return send(res, 400, { ok: false, code: "BAD_ORDER_ID", message: "orderId 형식이 올바르지 않습니다." }, origin);
    }
    const r = await toss("/orders/" + encodeURIComponent(orderId), { method: "GET" }, secret);
    if (!r.ok) {
      return send(res, r.status === 404 ? 404 : 502, {
        ok: false, code: r.data.code || "LOOKUP_FAILED", message: r.data.message || "결제 조회에 실패했습니다."
      }, origin);
    }
    return send(res, 200, { ok: true, status: r.data.status, payment: trimPayment(r.data) }, origin);
  }

  if (req.method !== "POST") {
    return send(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", message: "POST 또는 GET 만 지원합니다." }, origin);
  }

  /* ---------- 결제 승인 ---------- */
  const body = await readBody(req);
  if (!body || typeof body !== "object") {
    return send(res, 400, { ok: false, code: "BAD_BODY", message: "JSON 본문이 필요합니다." }, origin);
  }
  const paymentKey = typeof body.paymentKey === "string" ? body.paymentKey.trim() : "";
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const amount = Number(body.amount);

  if (!paymentKey || paymentKey.length > 200 || /\s/.test(paymentKey)) {
    return send(res, 400, { ok: false, code: "BAD_PAYMENT_KEY", message: "paymentKey 가 올바르지 않습니다." }, origin);
  }
  if (!ORDER_RE.test(orderId) || !orderId.startsWith(ORDER_PREFIX)) {
    return send(res, 400, { ok: false, code: "BAD_ORDER_ID", message: "orderId 가 올바르지 않습니다." }, origin);
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return send(res, 400, { ok: false, code: "BAD_AMOUNT", message: "amount 가 올바르지 않습니다." }, origin);
  }
  if (!ALLOWED_AMOUNTS.has(amount)) {
    return send(res, 400, { ok: false, code: "AMOUNT_NOT_ALLOWED", message: "판매 가격과 다른 금액은 승인할 수 없습니다." }, origin);
  }

  const r = await toss("/confirm", {
    method: "POST",
    // 같은 주문을 두 번 승인하지 않도록 idempotency 키를 준다
    headers: { "Idempotency-Key": orderId },
    body: JSON.stringify({ paymentKey, orderId, amount })
  }, secret);

  if (r.ok) {
    return send(res, 200, { ok: true, payment: trimPayment(r.data) }, origin);
  }

  // 이미 승인된 결제(새로고침·재시도) → 승인 대신 조회해서 DONE 이면 성공으로 돌려준다
  if (r.data && r.data.code === "ALREADY_PROCESSED_PAYMENT") {
    const q = await toss("/" + encodeURIComponent(paymentKey), { method: "GET" }, secret);
    if (q.ok && q.data.status === "DONE") {
      return send(res, 200, { ok: true, already: true, payment: trimPayment(q.data) }, origin);
    }
  }

  const status = r.status >= 400 && r.status < 500 ? 402 : 502;
  return send(res, status, {
    ok: false,
    code: (r.data && r.data.code) || "CONFIRM_FAILED",
    message: (r.data && r.data.message) || "결제 승인에 실패했습니다."
  }, origin);
}

// Vercel Node 런타임(CommonJS) — package.json 에 type:module 이 없어도 그대로 배포됩니다.
module.exports = handler;
