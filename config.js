/* ============================================================
   白夜堂 선오픈 설정 — 여기 세 줄만 바꾸면 바로 주문을 받을 수 있습니다.
   1) OPENCHAT_URL : 대표 오픈채팅방 주소 (open.kakao.com/o/...)
   2) BANK         : 입금받을 계좌 (은행 / 계좌번호 / 예금주)
   3) CONTACT      : 고객센터(인스타 DM·카카오 채널 등)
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
  replyHours: "24",          // 입금 확인 후 리포트를 보내기까지 (시간)
  preview: true,             // 체험판(전체 열람) 버튼 노출 — 선오픈 기간 true
  video: {}                  // 미니앱에는 영상이 들어가지 않습니다 (웹 배포판에서만)
};
