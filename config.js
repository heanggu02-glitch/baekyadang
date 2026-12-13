/* ============================================================
   白夜堂 웹 배포판 설정
   ▶ 아래 네 곳만 채우면 오늘 바로 주문을 받을 수 있습니다.
   1) OPENCHAT_URL : 대표 오픈채팅방 주소
   2) BANK         : 입금받을 계좌
   3) CONTACT/DM_URL : 고객센터
   4) BIZ          : 사업자 정보 (전자상거래법 표시 의무)
   ============================================================ */
window.BYD_CONFIG = {
  brand: "白夜堂",

  OPENCHAT_URL: "https://open.kakao.com/o/REPLACE_ME",   // ← 대표 오픈채팅 주소
  BANK: {
    bank: "카카오뱅크",                                    // ← 은행
    account: "3333-00-0000000",                          // ← 계좌번호
    holder: "강태양"                                      // ← 예금주
  },
  CONTACT: "@baekyadang · 인스타 DM",
  DM_URL: "",                // 인스타 DM 링크 (예: https://ig.me/m/baekyadang) — 비우면 버튼 숨김
  replyHours: "24",          // 입금 확인 후 발송까지

  /* 전자상거래법 §13 표시 항목 — 비어 있으면 화면에서 숨겨집니다 */
  BIZ: {
    name: "",                // 상호
    ceo: "",                 // 대표자
    address: "",             // 사업장 주소
    regNo: "",               // 사업자등록번호
    mailOrder: "",           // 통신판매업 신고번호
    contact: ""              // 고객센터 전화/채널
  },

  preview: true,             // 체험판(전체 열람) 버튼 노출
  print: true,               // 결과 화면에 "PDF로 저장" 버튼 노출
  useClipboard: true,        // https 웹에서는 clipboard API 사용
  video: {
    hero: "assets/hero.mp4",
    panels: { "panel-elements": "assets/panel-elements.mp4" }
  }
};
