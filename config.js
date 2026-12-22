/* ============================================================
   白夜堂 웹 배포판 설정 — 여기 네 곳만 채우면 오늘 주문을 받을 수 있습니다.
   1) OPENCHAT_URL  2) BANK  3) CONTACT/DM_URL  4) BIZ(사업자 정보)
   ============================================================ */
window.BYD_CONFIG = {
  brand: "白夜堂",
  OPENCHAT_URL: "",
  BANK: { bank: "", account: "", holder: "" },
  CONTACT: "그로블 상품 페이지에서 문의해 주세요",
  DM_URL: "",                // 인스타 DM 링크 (예: https://ig.me/m/baekyadang)
  replyHours: "24",
  BIZ: { name: "", ceo: "", address: "", regNo: "", mailOrder: "", contact: "" },
  preview: false,
  print: true,
  useClipboard: true,
  video: { hero: "assets/hero.mp4", panels: { "panel-elements": "assets/panel-elements.mp4" } },

  /* ============================================================
     결제 — 지금은 크몽(Kmong) + 열람 코드 방식입니다.
       사업자등록 없이 카드·간편결제를 받으려면 외부 판매 플랫폼(크몽·숨고 등)에서
       결제를 받고, 구매자에게 열람 코드를 알려 주는 방식이 가장 빠릅니다.

       paymentMode : "kmong"     크몽에서 결제 → 받은 열람 코드 입력 → 전체 열람 (지금 기본값)
                     "toss_test" 토스 테스트 결제창 → 복귀 즉시 열람 (사업자 없이 테스트만)
                     "toss_live" 토스 실결제 (사업자등록·전자결제 심사 후, verifyEndpoint 필요)
                     "manual"    결제창 없이 오픈채팅·계좌이체 주문서만

       kmongUrl     크몽 상품(긱) 주소. 비워 두면 '상품 링크 준비 중' 안내와 함께
                    오픈채팅·DM 주문 버튼이 나옵니다.  예) "https://kmong.com/gig/123456"

       unlockCodes  결제 후 구매자에게 알려 줄 열람 코드. 문자열 또는
                    { code:"<코드>", product:"love", until:"2027-12-31" } 형태.
                      · product 를 적으면 그 비책만 열립니다(없으면 지금 보고 있는 비책).
                      · until 을 적으면 그 날까지 유효합니다.
                    ⚠ config.js 는 누구나 볼 수 있습니다(브라우저 소스). 코드를 숨기려면
                    unlockCodeHashes 에 SHA-256 해시를 넣고 unlockCodes 는 비우세요.
                    만드는 법은 DEPLOY_PAYMENT.md '크몽 + 열람 코드' 항목 참고.
       unlockCodeHashes  ["<sha256 hex>", ...] — 정규화(대문자·공백/하이픈 제거)한 코드의 해시

       ── 토스페이먼츠 (사업자등록 후 쓰는 길, 지금은 꺼 둠) ──
       tossClientKey : 개발자센터 > API 키 > API 개별 연동 키 (test_ck_… / live_ck_…)
                       지금 값은 토스 공식 샘플 저장소의 데모 상점 테스트 키입니다
                       (결제창이 실제로 열리는 것을 확인한 값 — 2026-12-13 검증).
                       시크릿 키(sk_)는 절대 이 파일에 넣지 마세요. 서버 환경변수로만 씁니다.
       verifyEndpoint: 결제 승인·조회를 처리하는 서버리스 함수 주소
                       예) "https://baekyadang-pay.vercel.app/api/confirm-payment"
     전환 절차는 DEPLOY_PAYMENT.md 참고.
     ============================================================ */
  paymentMode: "kmong",
  kmongUrl: "", /* 크몽 재심사 승인 전 공개 404라 숨김. 승인 후 https://kmong.com/gig/914299 복원 */
  /* 그로블 상품 (2026-12-20 판매자 인증 승인, 판매 시작)
     총운 리포트 5,000원(크레딧 10개 포함) ID HR8xMr / 신년 핵심풀이 3,000원 ID cjhSev / 입문 1,000원 / AI 대화 크레딧 10개 5,000원·20개 9,000원·30개 12,000원·50개 17,500원·100개 25,000원 */
  grobleUrls: {
    "love-mini": "https://www.groble.im/products/HRPNMr",
    "dawn-mini": "https://www.groble.im/products/cjhSev",
    classic: "https://www.groble.im/payment/GkeeC9",
    question: "https://www.groble.im/payment/RtgNzG",
    love: "https://www.groble.im/products/95hTRh",
    dawn: "https://www.groble.im/products/FHXQYD",
    timing: "https://www.groble.im/products/QZWdnF",
    wealth: "https://www.groble.im/products/EYibVv",
    match: "https://www.groble.im/products/4E5wBV",
    marriage: "https://www.groble.im/products/qgM5SP",
    lifetime: "https://www.groble.im/products/VA8qLk",
    b2: "https://www.groble.im/products/JWwZkR",
    b3: "https://www.groble.im/products/CFeqEY",
    all: "https://www.groble.im/products/BVtnKG"
  },
  /* 그로블 결제창 (2026-12-22): ref 파라미터로 구매자 매칭·자동 충전. 크레딧 5단계+총운 */
  groblePaymentUrls: {
    credit10: "https://www.groble.im/payment/RtgNzG",
    credit20: "https://www.groble.im/payment/8NL47f",
    credit30: "https://www.groble.im/payment/h4RHft",
    credit50: "https://www.groble.im/payment/HRq2Mr",
    credit100: "https://www.groble.im/payment/Wsn2vT",
    classic: "https://www.groble.im/payment/GkeeC9"
  },
  grobleMarketUrl: "https://www.groble.im/baekyadang",
  /* AI 크레딧 코드: { "<sha256 hex>": 크레딧개수 } — 그로블 주문 확인 후 구매자에게 코드를 보내고, 해시만 여기에 추가해 배포하세요. 평문 코드는 저장소에 적지 마세요. */
  creditCodeHashes: {},
  grobleNote: "그로블에서 바로 결제할 수 있습니다",
  /* 열람 코드는 평문 없이 SHA-256 해시로만 둡니다(소스 열람으로 무단 열람되는 것을 막기 위함).
     새 코드를 추가할 때: 정규화(대문자, 공백·하이픈·밑줄 제거)한 값의 sha256만 이 파일에 넣고,
     평문 코드는 이 파일·저장소 어디에도 적지 마세요(비공개 메모에만 보관).
       printf 'CODE' | sha256sum        (또는 python3 -c "import hashlib;print(hashlib.sha256(b'CODE').hexdigest())") */
  unlockCodes: [],
  unlockCodeHashes: [
    "8c199bda10e249525f99eb99cb23b9bfcb2da5608c63c36d446247e6792f209d",
    "fd5f478074a52f4fe1217a1f6e00105672b510ba5a8ee4b9bcdf367dd9d05e56"
  ],
  tossClientKey: "test_ck_D4yKeq5bgrplRRJjKGArGX0lzW6Y",
  verifyEndpoint: ""
};
