/* ============================================================
   白夜堂 웹 배포판 설정 — 여기 네 곳만 채우면 오늘 주문을 받을 수 있습니다.
   1) OPENCHAT_URL  2) BANK  3) CONTACT/DM_URL  4) BIZ(사업자 정보)
   ============================================================ */
window.BYD_CONFIG = {
  brand: "白夜堂",
  OPENCHAT_URL: "https://open.kakao.com/o/REPLACE_ME",   // ← 대표 오픈채팅 주소
  BANK: { bank: "카카오뱅크", account: "3333-00-0000000", holder: "강태양" },
  CONTACT: "@baekyadang · 인스타 DM",
  DM_URL: "",                // 인스타 DM 링크 (예: https://ig.me/m/baekyadang)
  replyHours: "24",
  BIZ: { name: "", ceo: "", address: "", regNo: "", mailOrder: "", contact: "" },
  preview: false,
  print: true,
  useClipboard: true,
  video: { hero: "assets/hero.mp4", panels: { "panel-elements": "assets/panel-elements.mp4" } }
};
