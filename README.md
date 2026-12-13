# 白夜堂 (백야당) — 웹 배포판

정적 사이트입니다. 빌드 과정이 없고, 폴더를 그대로 올리면 동작합니다.

## 1. 폴더 구성

```
index.html          매장 · 상품 상세 · 명부 · 리딩 · 주문서
config.js           ★ 여기만 고치면 됩니다 (오픈채팅·계좌·사업자 정보·영상)
styles.css          디자인
app.js              화면 · 주문서 · PDF
reading.js          심층 해석 (지장간·12운성·신살·용신·월운·궁합)
catalog.js          상품 8종 (목차·추천대상·후기·FAQ·가격)
engine.js           만세력 계산 (절기표 1899–2101)
data.js             절기·음력 데이터
assets/             이미지 4장(webp) + 영상 2개(mp4, 약 1.7MB)
```

영상: `assets/hero.mp4` (히어로 12초 무음 루프), `assets/panel-elements.mp4` (1화 패널 루프).
`index.html`은 `<video autoplay muted loop playsinline>`로 재생하고, 재생이 안 되는 환경에서는
`body.no-video` 클래스로 정지 이미지(`portrait.webp`)로 자동 대체합니다.
`prefers-reduced-motion` 환경에서도 이미지로 대체됩니다.

## 2. 배포 (3분)

### Vercel
```bash
npm i -g vercel
cd projects/saju-webtoon-web
vercel deploy --prod
```
또는 vercel.com → Add New Project → 이 폴더를 드래그.

### Cloudflare Pages / Netlify
- Build command: 없음
- Output directory: `.` (이 폴더)

### 도메인
- Vercel/Cloudflare에서 도메인 연결 후, `index.html`의 `og:url`(추가 시)과
  운영 채널(인스타 프로필)의 링크를 새 주소로 교체.

## 3. 오늘 바로 주문 받기 (선오픈)

`config.js` 상단 네 곳만 채웁니다.

```js
OPENCHAT_URL: "https://open.kakao.com/o/...",   // 대표 오픈채팅
BANK: { bank: "카카오뱅크", account: "3333-...", holder: "강태양" },
CONTACT: "@baekyadang · 인스타 DM",
BIZ: { name: "...", ceo: "...", address: "...", regNo: "...", mailOrder: "...", contact: "..." }
```

주문 흐름 (기본: 크몽 + 열람 코드 — `config.js` 의 `paymentMode: "kmong"`):
1. 손님이 상품 선택 → 명부(생년월일시·성별·고민 한 줄) 입력 → 첫 1장 무료
2. 결과 화면 아래 **결제하고 전체 열기** → ① 주문 정보 복사 ② 크몽에서 결제 ③ 받은 **열람 코드** 입력
3. 코드가 맞으면 그 자리에서 14장 전체가 열립니다 (localStorage 에 권한 저장)
4. 코드 없이 계좌이체로 받고 싶으면 시트 아래 `계좌이체로 주문서 받기` → 오픈채팅 + 입금

토스페이먼츠(사업자 등록 후): `paymentMode: "toss_test"` / `"toss_live"` + `api/confirm-payment.js`.
자세한 절차는 **DEPLOY_PAYMENT.md**.

> 계좌·오픈채팅·사업자 정보가 비어 있으면 화면에 `REPLACE_ME` / 안내 문구가 그대로 보입니다.
> 손님에게 공개하기 전에 반드시 채우세요.

## 4. 배포 전 체크

- [ ] `config.js` 의 OPENCHAT_URL·BANK·CONTACT·BIZ 채움
- [ ] 사업자등록 · 통신판매업 신고 (전자상거래법 §13 표시)
- [ ] 환불·청약철회 문구 확인 (디지털 콘텐츠: 열람 시작 시 제한, 결제 전 고지)
- [ ] 개인정보 처리방침 페이지(별도 URL) 준비 — 오픈채팅으로 생년월일시를 받으므로 수집·이용·파기 명시
- [ ] 인스타 프로필 링크 → 배포 주소 또는 인포크 링크허브
- [ ] 테스트: 모바일 360/375/390/430, 데스크톱 1280에서 가로 스크롤 없음
- [ ] 영상 자동재생 확인 (iOS 저전력 모드에서는 자동재생이 막혀 정지 이미지로 표시됨 — 의도된 동작)

## 5. 알려진 한계 (선오픈 기준)

- 열람 코드는 기기(localStorage)에 저장됩니다 — 다른 기기·시크릿 모드에서는 코드를 다시 넣어야 합니다.
- `config.js` 는 공개 파일입니다. 코드를 숨기려면 `unlockCodeHashes`(SHA-256)를 쓰세요.
- 크몽 결제와 사이트 열람은 자동 연결되지 않습니다(구매 확인 → 코드 발송은 수동).
- 계좌이체 주문은 입금 확인·리포트 발송이 수동입니다.
- 리포트 전달: 결과 화면의 `PDF로 저장하기`(브라우저 인쇄 → PDF)로 만들어 보냅니다.
- 서버 저장 없음: 입력값은 손님 브라우저(localStorage)에만 남습니다. 운영자는 같은 값을 다시 입력해야 합니다.
- 만세력 기준: 절기표 1899–2101 KST, 음력 1900–2099, 대운 3일=1년·세는나이. 유파에 따라 1년 차이 가능.
