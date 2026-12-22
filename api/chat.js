/**
 * 백야당 AI 대화 서버리스 함수 (Vercel, Node 20)
 * POST /api/chat { question, context, history, device, spendToken }
 * 크레딧 방어: 1회용 토큰을 device와 대조해 소비한 경우에만 AI 호출, 토큰 없으면 402. AI 실패 시 1개 복구.
 * 환경변수: GEMINI_API_KEY (필수), GEMINI_MODEL (선택, 기본 gemini-3.5-flash-lite, 사용 불가 시 gemini-flash-lite-latest로 재시도),
 *           ALLOWED_ORIGINS (선택, 쉼표 구분)
 * 키는 환경변수로만 읽습니다. 저장소·클라이언트에 넣지 마세요.
 */
const { kv, kvConfig } = require("./_credit-store");
const DEVICE_RE = /^byd_dev_[a-f0-9]{32}$/;
const TOKEN_RE = /^[a-f0-9]{32}$/;
const DEFAULT_ORIGINS = [
  "https://heanggu02-glitch.github.io",
  "https://baekyadang.vercel.app",
  "http://localhost:8000",
  "http://localhost:3000",
  "http://127.0.0.1:8000"
];
const SYSTEM = [
  "너는 백야당(白夜堂)의 사주 상담 AI다. 따뜻하고 차분한 존댓말로 답한다.",
  "반드시 제공된 원국 맥락(연주·월주·일주·시주, 일간, 오행, 십성, 대운)을 근거로 답하고, 근거를 짧게 밝힌다.",
  "미래를 확정 예언하지 않는다. 의료 진단·치료, 투자 종목·수익 보장, 법률 확정 조언은 하지 않고 전문가 상담을 권한다.",
  "사주는 선택에 참고하는 자료이며 미래를 확정하지 않는다는 취지를 필요할 때 짧게 덧붙인다.",
  "답변은 500자 이내, 핵심 구조 → 시기 → 실천 순서로 간결하게 쓴다."
].join("\n");

function origins() {
  const env = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return Array.from(new Set(DEFAULT_ORIGINS.concat(env)));
}
function cors(origin) {
  const list = origins();
  return {
    "Access-Control-Allow-Origin": list.includes(origin || "") ? origin : list[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}
function send(res, status, body, origin) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { return null; }
}
function clip(v, n) { return typeof v === "string" ? v.slice(0, n) : ""; }

async function handler(req, res) {
  const origin = req.headers.origin;
  if (req.method === "OPTIONS") { res.writeHead(204, cors(origin)); res.end(); return; }
  if (req.method !== "POST") return send(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", message: "POST만 지원합니다." }, origin);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 501, { ok: false, code: "NO_API_KEY", message: "AI 서버 연결이 잠시 원활하지 않습니다. 잠시 후 다시 시도해 주세요." }, origin);
  const body = await readBody(req);
  if (!body || typeof body !== "object") return send(res, 400, { ok: false, code: "BAD_BODY", message: "JSON 본문이 필요합니다." }, origin);
  const question = clip(body.question, 500).trim();
  const context = clip(body.context, 2000).trim();
  if (!question) return send(res, 400, { ok: false, code: "BAD_QUESTION", message: "질문이 필요합니다." }, origin);
  const device = String(body.device || "");
  const spendToken = String(body.spendToken || "");
  if (!DEVICE_RE.test(device) || !TOKEN_RE.test(spendToken)) {
    return send(res, 402, { ok: false, code: "CREDIT_REQUIRED", message: "크레딧 확인이 필요합니다. 화면을 새로고침한 뒤 다시 질문해 주세요." }, origin);
  }
  if (!kvConfig()) return send(res, 503, { ok: false, code: "CREDIT_NOT_CONFIGURED", message: "크레딧 서버가 준비되지 않았습니다." }, origin);
  let tokenOwner = null;
  try {
    const got = await kv(["GETDEL", "byd:spend:" + spendToken]);
    tokenOwner = got.result;
  } catch (e) {
    return send(res, 503, { ok: false, code: "CREDIT_CHECK_FAILED", message: "크레딧 확인에 실패했습니다. 잠시 후 다시 질문해 주세요." }, origin);
  }
  if (tokenOwner !== device) {
    return send(res, 402, { ok: false, code: "CREDIT_REQUIRED", message: "크레딧이 부족하거나 이미 사용된 요청입니다." }, origin);
  }
  const refundCredit = async () => {
    try { await kv(["INCRBY", "byd:bal:" + device, 1]); } catch (e) { /* 복구 실패는 다음 sync에서 드러남 */ }
  };
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
  const contents = [];
  contents.push({ role: "user", parts: [{ text: SYSTEM + "\n\n[원국 맥락]\n" + (context || "원국 정보 없음") }] });
  contents.push({ role: "model", parts: [{ text: "알겠습니다. 원국을 근거로 참고 자료 범위에서 답하겠습니다." }] });
  for (const h of history) {
    const role = h && h.role === "model" ? "model" : "user";
    const text = clip(h && h.text, 800).trim();
    if (text) contents.push({ role, parts: [{ text }] });
  }
  contents.push({ role: "user", parts: [{ text: question }] });
  const models = [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-flash-lite-latest"];
  try {
    let r = null, data = {};
    for (const model of models) {
      r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 700, temperature: 0.7 } })
      });
      data = await r.json().catch(() => ({}));
      if (r.ok) break;
      const msg = (data.error && data.error.message) || "";
      if (!/no longer available|not found|not supported|model/i.test(msg)) break;
    }
    if (!r.ok) { await refundCredit(); return send(res, 502, { ok: false, code: "GEMINI_FAILED", message: (data.error && data.error.message) || "AI 호출에 실패했습니다." }, origin); }
    const parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    const answer = parts.map((p) => p.text || "").join("").trim();
    if (!answer) { await refundCredit(); return send(res, 502, { ok: false, code: "EMPTY_ANSWER", message: "AI 답변이 비어 있습니다." }, origin); }
    let remainingCredits = null;
    try { const bal = await kv(["GET", "byd:bal:" + device]); remainingCredits = Number(bal.result) || 0; } catch (e) {}
    return send(res, 200, { ok: true, answer, remainingCredits }, origin);
  } catch (e) {
    await refundCredit();
    return send(res, 502, { ok: false, code: "NETWORK_FAILED", message: "AI 서버 연결에 실패했습니다." }, origin);
  }
}
module.exports = handler;
