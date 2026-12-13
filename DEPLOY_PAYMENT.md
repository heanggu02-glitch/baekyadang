# 결제 가이드 — 크몽(열람 코드) · 토스페이먼츠

白夜堂 웹 배포판(`projects/saju-webtoon-web`)은 **결제 방식 한 줄(`config.js` 의 `paymentMode`)** 로
네 가지 길을 오갑니다.

| 모드 | 결제가 일어나는 곳 | 구매자가 보는 것 | 지금 상태 |
| --- | --- | --- | --- |
| **`kmong`** | **크몽(개인 전문가, 사업자 없이 카드·간편결제)** | 주문 정보 복사 → 크몽 결제 → **열람 코드 입력 → 전체 열람** | **기본값(사용 중)** |
| `toss_test` | 토스페이먼츠 테스트 결제창 | 카드/간편결제 창 → 복귀 즉시 전체 열람(테스트 배너) | 준비됨 · 꺼 둠 |
| `toss_live` | 토스페이먼츠 실결제 | 카드/간편결제/가상계좌 → 서버 승인 후 전체 열람 | 사업자 등록 후 사용 |
| `manual` | 없음 | 오픈채팅 + 계좌이체 주문서 복사 | 대체 경로로 유지 |

```
[지금]  명부 입력 → 첫 1장 무료 → [결제하고 전체 열기]
        → ① 주문 정보 복사  ② 크몽에서 결제  ③ 받은 열람 코드 입력  → 14장 전체 열람
[나중]  사업자 등록 → 토스 전자결제 심사 → paymentMode:"toss_live" → 카드 결제 즉시 열람
```

---

# 1. 크몽 + 열람 코드 (지금 쓰는 방식)

## 1-1. 왜 이 방식인가

- 사업자등록 없이 **개인 전문가**로 크몽에 등록하면 카드·간편결제·무통장 결제를 받을 수 있습니다
  (본인 인증 + 본인 명의 출금 계좌만 필요).
- 결제·현금영수증·환불·분쟁을 크몽이 처리합니다. 사이트는 "결제 확인 + 열람"만 하면 됩니다.
- 정산: **구매 확정 후 2일 내 수익금 정산**, 출금 신청은 매일 18:00~다음날 12:00, 입금까지 영업일 1~2일.
- 수수료: 서비스 이용료(판매금액 구간·카테고리별) + 결제망 이용료(약 3.3%) + 그 부가세.
  **정확한 금액은 크몽 전문가센터 → 판매 관리 → 수익 관리 → 수익금 계산기**에서 확인하세요(정책은 바뀝니다).
- 매출 신고는 수수료를 뺀 입금액이 아니라 **판매금액 기준**입니다. 월별 수수료 세금계산서를 내려받아 두세요.
- 사업자등록·통신판매업 신고 의무는 판매의 반복성·규모에 따라 달라집니다. 계속 판매할 계획이면
  국세청/관할 기관 기준을 확인하세요(크몽도 개인 전문가 안내에서 같은 취지로 권고합니다).

## 1-2. 준비 (10분)

1. <https://kmong.com> 가입 → **전문가 등록**(개인) → 본인 인증 → 출금 계좌 등록.
2. 판매할 **서비스(긱)** 를 상품별로 하나씩 등록합니다. 예:
   - `정통 사주 · 평생 총운` — 15,900원
   - `연애 · 속마음` — 14,900원
   - `재물 · 사업 · 이직` — 15,900원
   - `궁합 · 둘의 사주` — 15,900원
   가격은 `catalog.js` 의 `price` 와 같게 두는 것이 안내하기 쉽습니다.
3. 서비스 설명에 **"결제 후 크몽 메시지로 열람 코드를 보내 드립니다. 사이트에서 명부를 적고 코드를 넣으면 바로 전체가 열립니다."**
   와 사이트 주소(`https://heanggu02-glitch.github.io/baekyadang/`)를 적습니다.
4. 긱 주소(`https://kmong.com/gig/123456`)를 `config.js` 의 `kmongUrl` 에 넣습니다.

```js
paymentMode: "kmong",
kmongUrl: "https://kmong.com/gig/123456",   // 비워 두면 '상품 링크 준비 중' 안내가 나갑니다
unlockCodes: [],
unlockCodeHashes: ["<64자 sha256>"],       // 2026-12-13부터 평문 대신 해시만 둡니다(아래 1-3 참고)
```

`kmongUrl` 이 비어 있으면 결제 시트는 **"크몽 상품 링크 준비 중"** 안내와 함께 오픈채팅/DM 주문 버튼을 보여 줍니다
(깨진 링크로 손님을 보내지 않습니다).
결제 시트의 **`계좌이체로 주문서 받기`** 버튼은 `BANK.account` 가 실제 계좌로 채워졌을 때만 나타납니다
(자리표시자 `3333-00-0000000` 처럼 0이 연속된 값이면 숨김 — 가짜 계좌로 입금을 유도하지 않기 위함).

## 1-3. 열람 코드 운영

### 코드 종류

```js
unlockCodes: [
  "BYD2027",                                              // 어떤 비책이든 지금 보고 있는 비책 1권을 연다
  { code: "LOVE2027", product: "love" },                  // '연애 · 속마음' 전용
  { code: "BUNDLE3", items: ["classic", "love", "wealth"] }, // 묶음 구매 — 세 권을 함께 연다
  { code: "JAN2027", until: "2027-01-31" }                // 그날까지 유효(이후 자동 만료)
]
```

- 입력은 **대소문자·공백·하이픈을 무시**합니다(`byd-2027` → `BYD2027`).
- 코드 1개 = 1회용이 아닙니다. 한 구매자가 같은 기기에서 다시 열 때도 필요하니 **재사용 가능**하게 두었습니다.
- 구매자 1명당 코드 1개를 발급하고 싶으면, 판매할 때마다 목록에 코드를 추가하고
  `{ code: "K-20261213-01", product: "classic" }` 처럼 주문번호를 붙여 두면 나중에 대조하기 쉽습니다.

### 코드를 소스에서 숨기려면 (권장)

> **2026-12-13 적용 완료** — 현재 `config.js` 는 `unlockCodes: []` + `unlockCodeHashes` 두 개
> (`BYD2027` = `36ba6dc6…46af9`, `BAEK100` = `f7959ff6…089150`). 구매자가 입력하는 코드는 예전과 같습니다.
> 새 코드를 추가할 때는 아래 순서로 해시를 만들어 `unlockCodeHashes` 배열에 넣고 배포하세요.

`config.js` 는 누구나 볼 수 있습니다(브라우저 소스). 코드가 그대로 보이면 결제 없이 열 수 있습니다.
그럴 때는 **해시**만 남기세요.

1. 브라우저 콘솔(사이트에서 F12 → Console)에서 코드의 SHA-256을 구합니다:

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("BYD2027"))
  .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
```

2. 나온 64자리를 넣고 평문 목록은 비웁니다:

```js
unlockCodes: [],
unlockCodeHashes: ["9f2c…(64자)…a71"],
```

- 해시는 정규화(대문자·공백/하이픈 제거)한 코드로 계산합니다. 위 콘솔 코드에 넣는 값도 `BYD2027` 처럼 정규화된 형태로 넣으세요.
- 짧은 코드는 이론상 대입 공격이 가능합니다. **8자 이상 + 숫자·영문 혼합**을 권합니다(예: `BYD7K2M9`).
- 해시 모드에서도 `product` / `items` / `until` 을 함께 쓰려면 객체 형태로:
  `unlockCodeHashes: [{ hash: "9f2c…", product: "love", until: "2027-03-31" }]`

### 코드 전달 문구(복사해서 쓰세요)

```
결제 확인되었습니다. 열람 코드: BYD2027
① https://heanggu02-glitch.github.io/baekyadang/ 접속
② 비책 선택 → 명부(이름·생년월일시) 입력 → 첫 1장 열기
③ 맨 아래 [결제하고 전체 열기] → 3️⃣ 열람 코드 칸에 위 코드 입력 → 전체 열람
```

## 1-4. 손님이 보는 화면

`#btn-unlock` → 시트 하나에 세 단계가 모두 들어 있습니다.

1. **① 주문 정보 복사하기** — 상품·이름·생년월일(양/음력)·시각·성별·사주·질문이 한 번에 복사됩니다.
2. **② 크몽에서 결제하기** — `kmongUrl` 새 탭. (없으면 준비 중 안내 + 오픈채팅)
3. **③ 열람 코드 입력 → [전체 열람하기]** — 유효하면 시트가 닫히고 모자이크가 모두 걷힌 14장이 그 자리에서 열립니다.

URL로도 열 수 있습니다: `…/baekyadang/?code=BYD2027` 또는 `?unlock=BYD2027`
(명부가 저장되어 있으면 바로 결과 화면, 없으면 "명부를 적으면 전체가 열립니다" 안내).

## 1-5. 한계 (꼭 알아 두세요)

- 코드는 기기(localStorage)에 저장됩니다. **다른 기기·브라우저·시크릿 모드에서는 코드를 다시 넣어야** 합니다.
- 코드를 아는 사람은 누구나 열 수 있습니다. 해시 + 코드 회전(분기별 새 코드)으로 관리하세요.
- 크몽 결제와 사이트 열람은 자동으로 연결되지 않습니다(구매 확인 → 코드 발송은 사람이 합니다).
  자동화하려면 크몽 API/웹훅이 아니라 **회원·주문 DB + 서버 검증**이 필요합니다(다음 단계).

---

# 2. 토스페이먼츠 (사업자 등록 후)

지금 코드는 그대로 살아 있습니다. `config.js` 세 줄만 바꾸면 됩니다.

| 모드 | 동작 | 서버 필요 | 실제 청구 |
| --- | --- | --- | --- |
| `toss_test` | 테스트 결제창 → 복귀 즉시 열람 + 테스트 배너 | 없음(선택) | 없음 |
| `toss_live` | 결제창 → **서버 승인 통과 시에만** 열람 | 필수 | 청구됨 |

> ⚠️ `toss_test` 는 서버 검증이 없어 주소창에 `?paymentKey=…&orderId=…&amount=…` 를 넣으면 열립니다.
> 손님에게 공개하는 순간 `toss_live` 로 바꾸세요.

## 2-1. 준비

1. <https://app.tosspayments.com/signup> 가입 → **전자결제 신청**(사업자등록증·통신판매업 신고증·대표 계좌).
2. 개발자센터 → **API 키** → 상점 선택 → **API 개별 연동 키**에서 `live_ck_…`(클라이언트) / `live_sk_…`(시크릿).
   - 결제창(구버전) SDK는 `ck`/`sk` 키를 씁니다. `gck`/`gsk` 키를 넣으면 `INVALID_CLIENT_KEY`.
3. 가상계좌를 쓸 경우 담당 매니저에게 **가상계좌 사용 설정**을 요청합니다.

## 2-2. 서버리스 함수 배포 (Vercel)

```bash
cd projects/saju-webtoon-web
npx vercel            # 로그인 · 프로젝트 생성 (Root Directory: 이 폴더)
npx vercel --prod
```

환경변수 (Settings → Environment Variables → Production):

| 이름 | 값 |
| --- | --- |
| `TOSS_SECRET_KEY` | `live_sk_…` (테스트 단계면 `test_sk_…`) |
| `ALLOWED_ORIGINS` | `https://heanggu02-glitch.github.io` (쉼표로 여러 개) |

바꾼 뒤 **Redeploy**. 확인: `https://<프로젝트>.vercel.app/api/confirm-payment?orderId=BYD-test` →
`{"ok":false,"code":"UNAUTHORIZED_KEY"…}` 처럼 함수가 응답하면 살아 있는 것입니다.

## 2-3. config.js

```js
paymentMode: "toss_live",
tossClientKey: "live_ck_…",
verifyEndpoint: "https://baekyadang-pay.vercel.app/api/confirm-payment",
```

`verifyEndpoint` 가 비어 있으면 `toss_live` 에서는 **절대 열리지 않습니다**(안전장치).
테스트 키로 서버 검증까지 미리 확인하려면 `toss_test` + `test_ck_…` + `verifyEndpoint` + `TOSS_SECRET_KEY=test_sk_…`.

## 2-4. 함수 동작 (`api/confirm-payment.js`)

| 요청 | 하는 일 | 응답 |
| --- | --- | --- |
| `POST { paymentKey, orderId, amount }` | 토스 `POST /v1/payments/confirm` (Basic `base64(sk+":")`, `Idempotency-Key: orderId`) | `200 { ok:true, payment }` / `400`·`402`·`502 { ok:false, code, message }` |
| `GET ?orderId=BYD-…` | 토스 `GET /v1/payments/orders/{orderId}` | `200 { ok:true, status, payment }` |
| `OPTIONS` | CORS preflight | `204` |

- **금액 검증**: `ALLOWED_AMOUNTS`(14900·15900·26000·37000·79000) 밖의 금액은 거부. `catalog.js` 가격을 바꾸면 함께 고치세요.
- **주문 검증**: `orderId` 는 `BYD-` + `[A-Za-z0-9-_=]{6,64}` 만 승인.
- **중복 승인**: `ALREADY_PROCESSED_PAYMENT` 이면 결제를 조회해 `DONE` 일 때 성공으로 돌려줍니다.
- **응답 최소화**: 카드 번호 등 민감 필드는 브라우저로 보내지 않습니다.

## 2-5. Cloudflare Workers 대안

```js
// worker.js — verifyEndpoint 를 https://<worker>.workers.dev/confirm-payment 로
const TOSS = "https://api.tosspayments.com/v1/payments";
const ALLOWED = new Set([14900, 15900, 26000, 37000, 79000]);
const CORS = {
  "Access-Control-Allow-Origin": "https://heanggu02-glitch.github.io",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const auth = { Authorization: "Basic " + btoa(env.TOSS_SECRET_KEY + ":"), "Content-Type": "application/json" };
    const url = new URL(req.url);
    if (req.method === "GET") {
      const orderId = url.searchParams.get("orderId") || "";
      if (!/^BYD-[A-Za-z0-9\-_=]{2,60}$/.test(orderId)) return json({ ok: false, code: "BAD_ORDER_ID" }, 400);
      const r = await fetch(`${TOSS}/orders/${encodeURIComponent(orderId)}`, { headers: auth });
      const d = await r.json();
      return json(r.ok ? { ok: true, status: d.status, payment: d } : { ok: false, code: d.code }, r.ok ? 200 : 502);
    }
    if (req.method !== "POST") return json({ ok: false, code: "METHOD_NOT_ALLOWED" }, 405);
    const { paymentKey, orderId, amount } = await req.json().catch(() => ({}));
    if (typeof paymentKey !== "string" || !/^BYD-[A-Za-z0-9\-_=]{2,60}$/.test(String(orderId)) || !ALLOWED.has(Number(amount)))
      return json({ ok: false, code: "BAD_REQUEST" }, 400);
    const r = await fetch(`${TOSS}/confirm`, {
      method: "POST", headers: { ...auth, "Idempotency-Key": orderId },
      body: JSON.stringify({ paymentKey, orderId, amount: Number(amount) })
    });
    const d = await r.json();
    return json(r.ok ? { ok: true, payment: d } : { ok: false, code: d.code, message: d.message }, r.ok ? 200 : 402);
  }
};
```

시크릿은 `wrangler secret put TOSS_SECRET_KEY`.

## 2-6. 가상계좌 "자동 입금확인"

- 결제창에서 가상계좌를 고르면 successUrl 로 복귀하고, 서버가 승인 API로 **계좌번호·은행·기한**을 받아 옵니다. 이때는 열지 않습니다.
- 화면 위 배너에 계좌를 보여 주고, 15초마다 `GET /api/confirm-payment?orderId=…` 로 상태를 물어 `DONE` 이 되면 그때 엽니다. 닫았다 열어도 다시 확인합니다.
- 토스 웹훅(`DEPOSIT_CALLBACK`)은 **관리자 알림·정산 기록용**입니다. 이 사이트의 열람 권한은 구매자 브라우저(localStorage)에 있어 웹훅이 남의 브라우저를 열 수는 없습니다.
- 한계: 결제·열람 기록이 그 브라우저에만 남습니다. 없애려면 회원/주문 DB + 로그인이 필요합니다.

---

# 3. 테스트

| 하고 싶은 것 | 방법 |
| --- | --- |
| 크몽 흐름 | 상품 → 명부 입력 → [결제하고 전체 열기] → 시트의 1·2·3단계 확인 |
| 코드 열람 | 시트 3️⃣ 에 `BYD2027` 입력 → 모자이크가 모두 걷히고 14장 표시 |
| 코드 URL | `…/?code=BYD2027` (명부가 있으면 바로 결과) |
| 잘못된 코드 | `NOPE1234` → "등록되지 않은 코드입니다" |
| 토스 성공 복귀 | `?paymentKey=test_pk&orderId=<pending orderId>&amount=15900` (토스 모드에서만) |
| 토스 실패 화면 | `?code=PAY_PROCESS_CANCELED&message=…` |
| 잠금 초기화 | `?guest=1` 또는 개발자도구 → Local Storage → `whd.*` 삭제 |

`localStorage` 키

| 키 | 내용 |
| --- | --- |
| `whd.input.v1` | 마지막 명부 |
| `whd.unlock.v1` | 열람 권한 `{ 상품ID: { via:"kmong"\|"toss", code?, orderId?, amount } }` |
| `whd.pay.done.v1` | 열람 기록(최근 30건) |
| `whd.pay.pending.v1` / `whd.pay.wait.v1` | 토스 결제 직전 주문 / 가상계좌 입금 대기 |
| `whd.customer.v1` | 토스 customerKey(익명·기기 고유) |

---

# 4. 자주 나는 오류

| 증상/코드 | 뜻 | 해결 |
| --- | --- | --- |
| 코드가 안 먹힘 | 오타·다른 상품 전용 코드·만료 | 8자 이상 코드, `product`/`until` 확인, 대소문자 무시되는지 확인 |
| 코드가 소스에 보임 | `config.js` 는 공개 | `unlockCodeHashes` 로 전환 |
| 크몽 버튼이 안 보임 | `kmongUrl` 비었음 | 긱 주소 입력 후 캐시 무력화(`?v=`) |
| `INVALID_CLIENT_KEY` | 결제창용 `ck` 키가 아님 | API 개별 연동 키 사용 |
| `UNAUTHORIZED_KEY` | 시크릿/클라이언트 키 불일치·환경 혼합 | 같은 세트 키인지, Redeploy 여부 확인 |
| `NOT_FOUND_PAYMENT_SESSION` | 결제 요청 후 10분 초과 | 즉시 복귀·승인 |
| `PAY_PROCESS_CANCELED` | 고객이 결제창을 닫음 | 실패 배너(정상 동작) |
| 결제 후에도 잠김(토스) | `verifyEndpoint` 비었음 / CORS / 서버 500 | Vercel 로그, `curl -X POST` 로 확인 |

---

# 5. 공개 전 체크리스트

- [ ] 크몽 긱 주소를 `kmongUrl` 에 넣고 사이트에서 버튼 확인
- [ ] `unlockCodes`/`unlockCodeHashes` 를 실제 발급 코드로 교체, 코드 전달 문구 준비
- [ ] 크몽 서비스 설명에 사이트 주소·코드 사용법·환불 규정 기재
- [ ] 열람 시작 시 청약철회 제한 고지(시트 체크박스) 유지
- [ ] 개인정보 처리방침: 이름·생년월일시는 **브라우저에만** 저장, 크몽 결제 정보는 크몽이 처리
- [ ] `git log -p | grep -i "sk_\|secret"` 로 시크릿 키 커밋 여부 확인
- [ ] (사업자 전환 시) 토스 라이브 키·`verifyEndpoint`·`ALLOWED_AMOUNTS` 함께 갱신

---

*참고: [크몽 전문가 등록](https://kmong.com/seller/become-a-seller) ·
[토스페이먼츠 결제창 SDK](https://docs.tosspayments.com/sdk/v2/js/payment) ·
[결제 승인 API](https://docs.tosspayments.com/reference#결제-승인) ·
[API 키](https://docs.tosspayments.com/reference/using-api/api-keys) ·
[웹훅 이벤트](https://docs.tosspayments.com/reference/using-api/webhook-events)*
