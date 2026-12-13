/* 백야당 심층 리딩 엔진 v2.0
   - 만세력 위에 명리 고전의 층을 얹는다.
     ① 지장간(여기·중기·정기, 30일 배분) · 12운성 · 신살 · 귀인
     ② 신강·신약(세력 비율) · 억부 용신/희신/기신
     ③ 조후 — 궁통보감(난강망) 십간×십이월 조후표 + 원국의 투출/지장간 확인 + 한난조습
     ④ 원국 합·충·형·파·해 + 궁위(년=초년·월=사회·일=나·배우자·시=말년)
     ⑤ 대운·세운(2026 병오·2027 정미)과 원국의 작용
     ⑥ 십성·12운성 실전 풀이, 월운 13개월
   문장은 모두 아래 표와 계산값에서 나온다. 화면에 기준을 함께 적는다. */
(function () {
  "use strict";

  var W = window.WHD;
  var STEM = W.STEM, BRANCH = W.BRANCH, EL = W.EL;
  var STEM_EL = W.STEM_EL, BRANCH_EL = W.BRANCH_EL;
  var mod = W.mod;
  var KO_STEM = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var KO_BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];

  /* ================= 1. 지장간 ================= */
  var JIJANG = {
    0: [[10, "壬", "여기"], [20, "癸", "정기"]],
    1: [[9, "癸", "여기"], [3, "辛", "중기"], [18, "己", "정기"]],
    2: [[7, "戊", "여기"], [7, "丙", "중기"], [16, "甲", "정기"]],
    3: [[10, "甲", "여기"], [20, "乙", "정기"]],
    4: [[9, "乙", "여기"], [3, "癸", "중기"], [18, "戊", "정기"]],
    5: [[7, "戊", "여기"], [7, "庚", "중기"], [16, "丙", "정기"]],
    6: [[10, "丙", "여기"], [9, "己", "중기"], [11, "丁", "정기"]],
    7: [[9, "丁", "여기"], [3, "乙", "중기"], [18, "己", "정기"]],
    8: [[7, "戊", "여기"], [7, "壬", "중기"], [16, "庚", "정기"]],
    9: [[10, "庚", "여기"], [20, "辛", "정기"]],
    10: [[9, "辛", "여기"], [3, "丁", "중기"], [18, "戊", "정기"]],
    11: [[7, "戊", "여기"], [7, "甲", "중기"], [16, "壬", "정기"]]
  };
  function stemIdx(han) { for (var i = 0; i < 10; i++) if (STEM[i] === han) return i; return 0; }
  function jijanggan(branch) {
    return (JIJANG[branch] || []).map(function (row) {
      return { stem: row[1], idx: stemIdx(row[1]), el: STEM_EL[stemIdx(row[1])], days: row[0], role: row[2] };
    });
  }

  /* ================= 2. 12운성 ================= */
  var UNSUNG = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
  var JANGSAENG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  var YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  var UNSUNG_M = {
    "장생": "시작과 생기 — 새것이 자연스럽게 열리는 자리",
    "목욕": "설렘과 흔들림 — 감정과 관계가 요동치는 자리",
    "관대": "성장과 예복 — 사람 앞에 서는 자리",
    "건록": "자기 몫 — 스스로 벌어 세우는 자리",
    "제왕": "정점 — 힘이 가장 센 자리, 독단을 조심할 것",
    "쇠": "성숙 — 속도를 줄이고 지키는 자리",
    "병": "정리 — 몸과 마음의 휴식이 필요한 자리",
    "사": "전환 — 끝과 시작이 겹치는 자리",
    "묘": "저장 — 드러나지 않게 쌓는 자리",
    "절": "끊김 — 방향을 새로 잡는 자리",
    "태": "잉태 — 아직 보이지 않는 준비",
    "양": "다음 장생을 기다리는 자리"
  };
  var UNSUNG_DEEP = {
    "장생": "새 일을 시작할 때 운이 따라오는 자리입니다. 다만 시작만 반복하면 뿌리가 얕으니, 하나를 골라 3년은 이어 가야 합니다.",
    "목욕": "감정의 파도가 큰 자리입니다. 관계와 취향에서 흔들리기 쉬워, 결정을 감정의 정점에서 하지 않는 훈련이 필요합니다.",
    "관대": "사람 앞에 서면 힘이 나는 자리입니다. 발표·영업·교육처럼 드러내는 일에서 성과가 나고, 뒤에 숨으면 답답해집니다.",
    "건록": "내 손으로 벌어 세우는 자리입니다. 월급이든 사업이든 '내 몫'이 분명할 때 안정되고, 공동의 성과에는 예민해집니다.",
    "제왕": "힘이 정점인 자리입니다. 밀어붙이면 되는 대신, 그 힘이 사람을 누르기 쉬워 한 번씩 주변을 확인해야 합니다.",
    "쇠": "속도를 줄이는 것이 지혜인 자리입니다. 확장보다 정비, 새 사람보다 오래된 사람에게 시간을 쓰면 결실이 남습니다.",
    "병": "몸과 마음이 먼저 신호를 보내는 자리입니다. 일을 줄이면 회복이 빠르고, 버티면 오래 앓습니다.",
    "사": "끝과 시작이 겹치는 자리입니다. 정리하지 않은 것을 붙들고 있으면 새 일이 들어올 자리가 없습니다.",
    "묘": "드러나지 않게 쌓는 자리입니다. 남들이 볼 때는 느려 보여도, 쌓인 것이 한 번에 값을 합니다.",
    "절": "끊고 새로 잡는 자리입니다. 방향을 바꾸는 결단이 운을 열고, 미루면 같은 자리에서 맴돕니다.",
    "태": "아직 보이지 않는 준비의 자리입니다. 남에게 설명하기보다 혼자 익히는 시간이 길어야 완성됩니다.",
    "양": "다음 시작을 기다리는 자리입니다. 조급함이 가장 큰 적이고, 순서를 지키면 다음 장생이 자연스럽게 옵니다."
  };
  function unsung(dayStem, branch) {
    var js = JANGSAENG[dayStem];
    var d = YANG[dayStem] ? mod(branch - js, 12) : mod(js - branch, 12);
    return UNSUNG[d];
  }

  /* ================= 3. 신살 ================= */
  var CHEONEUL = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [5, 3], 9: [5, 3], 7: [2, 6] };
  var MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  var BAEKHO = { "0辰": 1, "1未": 1, "2戌": 1, "3丑": 1, "4辰": 1, "5未": 1, "6戌": 1, "7丑": 1, "8辰": 1, "9未": 1 };
  var GOEGANG = { "6辰": 1, "6戌": 1, "8辰": 1, "8戌": 1, "4戌": 1, "4辰": 1 };
  var SAL_NOTE = {
    "도화": "사람을 끄는 힘 — 인연·노출·홍보의 자리. 수를 늘리지만 질은 따로 골라야 합니다.",
    "역마": "옮기는 힘 — 이동·이사·출장·해외. 한자리에 묶으면 오히려 답답해집니다.",
    "화개": "혼자만의 몫 — 예술·종교·연구. 사람들 사이에서도 한 겹 비어 있는 자리입니다.",
    "천을귀인": "막힐 때 사람이 들어오는 자리 — 위기에서 도움을 받는 복입니다.",
    "문창귀인": "배움과 글의 재능 — 시험·자격·집필에서 값이 납니다.",
    "백호": "강한 기세 — 몸과 말의 속도가 빠릅니다. 조절하면 추진력, 놓으면 사고입니다.",
    "괴강": "밀어붙이는 힘 — 고집이 무기가 되고 독이 됩니다. 큰 판에서 강하고 가까운 관계에서 거칩니다."
  };
  function sinsalAll(p, dm) {
    var out = [], keys = ["year", "month", "day", "hour"];
    var heads = { year: "년지", month: "월지", day: "일지", hour: "시지" };
    function put(name, where) {
      for (var i = 0; i < out.length; i++) if (out[i].name === name) {
        if (out[i].where.indexOf(where) < 0) out[i].where.push(where); return;
      }
      out.push({ name: name, where: [where], note: SAL_NOTE[name] || "" });
    }
    var groups = [[8, 0, 4], [11, 4, 8], [2, 6, 10], [5, 10, 2]];
    var base = p.day ? p.day.branch : p.year.branch, gi = -1;
    for (var i = 0; i < 4; i++) if (groups[i].indexOf(base) >= 0) { gi = i; break; }
    if (gi >= 0) {
      keys.forEach(function (k) {
        if (!p[k]) return;
        var b = p[k].branch;
        if (b === groups[gi][1]) put("도화", heads[k]);
        if (b === groups[gi][2]) put("역마", heads[k]);
        if (b === groups[gi][0]) put("화개", heads[k]);
      });
    }
    keys.forEach(function (k) {
      if (!p[k]) return;
      if (CHEONEUL[dm].indexOf(p[k].branch) >= 0) put("천을귀인", heads[k]);
      if (p[k].branch === MUNCHANG[dm]) put("문창귀인", heads[k]);
    });
    if (p.day) {
      var key = dm + BRANCH[p.day.branch];
      if (BAEKHO[key]) put("백호", "일지");
      if (GOEGANG[key]) put("괴강", "일지");
    }
    return out;
  }

  /* ================= 4. 신강·신약 ================= */
  function strength(r) {
    var dm = r.pillars.day.stem, de = STEM_EL[dm];
    var inEl = mod(de + 4, 5);
    var w = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    ["year", "month", "day", "hour"].forEach(function (k) {
      var pl = r.pillars[k]; if (!pl) return;
      w[STEM_EL[pl.stem]] += 1.0;
      jijanggan(pl.branch).forEach(function (j) {
        w[j.el] += j.role === "정기" ? 0.8 : (j.role === "중기" ? 0.3 : 0.15);
      });
    });
    var support = w[de] + w[inEl];
    var use = w[mod(de + 1, 5)] + w[mod(de + 2, 5)] + w[mod(de + 3, 5)];
    var total = support + use || 1;
    var ratio = support / total;
    var grade = ratio >= 0.56 ? "신강" : (ratio <= 0.44 ? "신약" : "중화");
    var yongsin, huisin, gisin, why;
    if (grade === "신강") {
      var gwanEl = mod(de + 3, 5), sikEl = mod(de + 1, 5);
      yongsin = w[gwanEl] >= w[sikEl] ? gwanEl : sikEl;
      huisin = yongsin === gwanEl ? sikEl : gwanEl; gisin = mod(de + 4, 5);
      why = "일간을 돕는 기운이 " + Math.round(ratio * 100) + "%로 두터우니, 힘을 덜어 내는 쪽(설기·제압)이 균형을 만듭니다.";
    } else if (grade === "신약") {
      yongsin = inEl; huisin = de; gisin = mod(de + 2, 5);
      why = "일간을 돕는 기운이 " + Math.round(ratio * 100) + "%로 얇으니, 생조하는 쪽(인성·비겁)이 균형을 만듭니다.";
    } else {
      var weak = 0;
      for (var i = 1; i < 5; i++) if (w[i] < w[weak]) weak = i;
      yongsin = weak; huisin = mod(weak + 1, 5); gisin = mod(weak + 3, 5);
      why = "일간을 돕는 기운이 " + Math.round(ratio * 100) + "%로 중간이니, 가장 얇은 기운을 채우는 것이 균형을 만듭니다.";
    }
    return {
      weights: w, support: Math.round(support * 100) / 100, use: Math.round(use * 100) / 100,
      ratio: Math.round(ratio * 100), grade: grade, yongsin: yongsin, huisin: huisin, gisin: gisin,
      controller: mod(yongsin + 3, 5), why: why, inEl: inEl
    };
  }

  /* ================= 5. 조후 — 궁통보감 십간×십이월 ================= */
  /* 열: 인 묘 진 사 오 미 신 유 술 해 자 축 (지지 index 2,3,4,5,6,7,8,9,10,11,0,1) */
  var JOHU_ORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1];
  var JOHU_TABLE = {
    0: [["丙", "癸"], ["庚", "戊"], ["庚", "壬"], ["癸", "丁"], ["癸", "丁", "庚"], ["丁", "庚"], ["丁", "庚"], ["丁", "丙", "庚"], ["丁", "壬", "癸"], ["庚", "丁", "丙", "戊"], ["丁", "庚", "丙"], ["庚", "丁"]],
    1: [["丙", "癸"], ["丙", "癸"], ["癸", "丙"], ["癸", "辛"], ["癸", "丙"], ["丙", "癸"], ["丙", "癸", "己"], ["癸", "丙"], ["癸", "辛"], ["丙", "戊"], ["丙"], ["丙"]],
    2: [["壬", "庚"], ["壬"], ["壬", "甲"], ["壬", "庚"], ["壬", "庚"], ["壬", "庚"], ["壬"], ["壬"], ["甲", "壬"], ["甲", "戊", "庚", "壬"], ["壬", "戊"], ["壬", "甲"]],
    3: [["甲", "庚"], ["庚", "甲"], ["甲", "庚"], ["甲", "庚"], ["庚", "壬", "癸"], ["甲", "壬"], ["甲", "庚", "丙"], ["甲", "丙", "庚"], ["甲", "庚"], ["庚", "甲"], ["庚", "甲"], ["庚", "甲"]],
    4: [["丙", "甲", "癸"], ["丙", "甲", "癸"], ["甲", "丙", "癸"], ["甲", "丙", "癸"], ["壬", "甲", "丙"], ["癸", "丙", "甲"], ["丙", "癸", "甲"], ["丙", "癸"], ["甲", "癸"], ["甲", "丙"], ["丙", "甲"], ["丙", "甲"]],
    5: [["丙", "戊"], ["甲", "癸"], ["丙", "癸", "甲"], ["癸", "丙"], ["癸", "丙"], ["癸", "丙"], ["丙", "癸"], ["丙", "癸"], ["丙", "癸"], ["丙", "甲", "戊"], ["丙", "甲"], ["丙", "甲"]],
    6: [["丙", "甲", "丁"], ["丁", "甲", "庚"], ["甲", "丁"], ["壬", "戊", "丙"], ["壬", "癸"], ["丁", "甲"], ["丁", "甲"], ["丁", "甲", "丙"], ["甲", "壬"], ["丁", "丙"], ["丁", "甲", "丙"], ["丙", "丁", "甲"]],
    7: [["己", "壬", "庚"], ["壬", "甲"], ["壬", "甲"], ["壬"], ["壬", "癸", "己"], ["壬", "庚"], ["壬", "甲", "戊"], ["壬"], ["甲", "壬"], ["壬", "丙"], ["壬", "丙"], ["丙", "壬", "戊", "己"]],
    8: [["庚", "丙", "戊"], ["戊", "辛", "庚"], ["甲", "庚"], ["壬", "辛"], ["癸", "庚"], ["辛", "甲", "癸"], ["戊", "丁"], ["甲", "庚"], ["甲", "丙"], ["戊", "庚"], ["戊", "丙"], ["丙", "丁", "甲"]],
    9: [["辛", "庚", "丙"], ["庚", "辛"], ["丙", "辛", "甲"], ["辛", "庚"], ["庚", "辛", "壬"], ["庚", "辛"], ["丁", "甲"], ["辛", "丙"], ["辛", "甲"], ["庚", "辛"], ["丙", "辛"], ["丙"]]
  };
  var MONTH_CLIMATE = {
    2: { name: "인월(초봄)", c: "남은 추위가 가시지 않는 때", warm: 0, dry: 0 },
    3: { name: "묘월(한봄)", c: "목 기운이 절정인 때", warm: 1, dry: 0 },
    4: { name: "진월(늦봄)", c: "습한 흙이 달을 잡은 때", warm: 1, dry: -1 },
    5: { name: "사월(초여름)", c: "불 기운이 일어나는 때", warm: 2, dry: 1 },
    6: { name: "오월(한여름)", c: "타는 듯 더운 때", warm: 3, dry: 1 },
    7: { name: "미월(늦여름)", c: "마른 흙이 달을 잡은 때", warm: 2, dry: 1 },
    8: { name: "신월(초가을)", c: "쇠 기운이 일어나는 때", warm: 0, dry: 1 },
    9: { name: "유월(한가을)", c: "쇠 기운이 절정인 때", warm: -1, dry: 1 },
    10: { name: "술월(늦가을)", c: "마른 흙이 달을 잡은 때", warm: -1, dry: 1 },
    11: { name: "해월(초겨울)", c: "물 기운이 왕한 때", warm: -2, dry: -1 },
    0: { name: "자월(한겨울)", c: "혹한", warm: -3, dry: -1 },
    1: { name: "축월(늦겨울)", c: "얼어붙은 흙의 때", warm: -2, dry: -1 }
  };
  /* 월별 조후 이유 — 오행(0목 1화 2토 3금 4수) × 12월 */
  var JOHU_REASON = {
    0: ["봄의 나무는 아직 찬 기운이 남아 있어, 볕으로 데우고 물로 적셔야 뿌리가 내립니다.",
        "나무가 절정인 달이라, 칼로 다듬고 흙으로 물을 막아야 넘치지 않습니다.",
        "늦봄 습한 흙에 나무가 지치니, 쇠로 다듬고 물로 다시 흘려보내야 합니다.",
        "초여름 불이 달을 잡아 나무가 마르니, 물로 적시고 불로 꽃을 피웁니다.",
        "한여름 나무는 속이 타니, 물이 먼저이고 불은 꽃을 위한 보조입니다.",
        "늦여름 마른 흙이라, 불로 열기를 거두고 쇠로 가지를 칩니다.",
        "가을 쇠가 나무를 치니, 불로 나무를 지키고 쇠로 다듬습니다.",
        "나무가 갇히고 쇠가 왕한 때라, 불로 나무를 살리고 쇠로 결실을 맺습니다.",
        "나무가 시드는 늦가을, 불로 온기를 남기고 물로 뿌리를 적십니다.",
        "초겨울 나무는 얼어붙으니, 불로 녹이고 쇠로 가지를 치며 흙으로 물을 막습니다.",
        "한겨울 나무는 차갑기만 하니, 불이 먼저이고 쇠는 다음입니다.",
        "얼어붙은 흙 속의 나무라, 쇠로 쪼개야 불이 들어옵니다."],
    1: ["불이 막 일어나는 때라, 물로 고르게 하고 쇠로 물줄기를 열어야 오래 탑니다.",
        "볕이 오르는 달이라, 물 하나로 충분히 고릅니다.",
        "늦봄 흙이 불빛을 가리니, 물로 씻고 나무로 불을 돕습니다.",
        "불이 가장 성한 때라, 물로 식히고 쇠로 근원을 댑니다.",
        "한여름 불은 사방을 태우니, 물이 으뜸이고 쇠가 거듭니다.",
        "불이 물러나는 늦여름, 물로 식히고 쇠로 받칩니다.",
        "해가 서쪽으로 기우는 때라, 물에 비추어 빛을 받칩니다.",
        "해 질 녘의 불이라, 남은 빛을 물에 비춥니다.",
        "불이 물러나고 흙이 빛을 가리니, 나무로 불을 끌어올리고 물로 씻습니다.",
        "해가 힘을 잃은 달이라, 나무·흙·쇠·물을 형편에 따라 씁니다.",
        "동지에 볕이 돌아오니, 물이 으뜸이고 흙이 거듭니다.",
        "눈서리를 이기는 불이라, 물로 고르고 흙이 많으면 나무를 더합니다."],
    2: ["봄 흙은 얼어 있어, 불로 데우고 나무로 갈며 물로 적십니다.",
        "나무가 흙을 뚫는 때라, 불로 데우고 나무로 갈아야 합니다.",
        "습한 흙이 달을 잡아, 나무로 갈고 불로 데우며 물로 고릅니다.",
        "불이 흙을 마르게 하니, 나무로 불을 빼고 물로 적십니다.",
        "한여름 흙은 갈라지니, 물로 적시고 나무로 갈며 불로 돕습니다.",
        "마른 흙이 달을 잡아, 물로 적시고 불로 데우며 나무로 갈아야 합니다.",
        "가을 쇠가 흙의 기운을 빼니, 불로 데우고 물로 적시며 나무로 돕니다.",
        "서리 내리는 흙이라, 불로 데우고 물로 적십니다.",
        "마른 흙이 달을 잡아, 나무로 갈고 물로 적십니다.",
        "초겨울 흙이 얼어, 나무로 갈고 불로 데웁니다.",
        "한겨울 흙은 얼음장이라, 불로 데우고 나무로 갈아야 합니다.",
        "얼어붙은 흙이라, 불로 데우고 나무로 갈아야 합니다."],
    3: ["봄 쇠는 아직 차고 무르니, 불로 벼리고 나무로 시험합니다.",
        "나무가 왕한 때라, 불로 나무를 태워 쇠를 지키고 스스로를 벼립니다.",
        "늦봄 흙이 쇠를 묻으니, 나무로 흙을 뚫고 불로 벼립니다.",
        "불이 쇠를 녹이니, 물로 식히고 흙으로 받치며 불로 벼립니다.",
        "한여름 쇠는 물러지니, 물로 식히는 것이 먼저입니다.",
        "마른 흙이 쇠를 벼리니, 불로 벼리고 나무로 시험합니다.",
        "쇠가 절정인 때라, 불로 벼리고 나무로 씁니다.",
        "한가을 쇠는 날카로우니, 불로 벼려 사람을 해치지 않게 합니다.",
        "늦가을 쇠라, 나무로 시험하고 물로 씻습니다.",
        "초겨울 쇠는 차니, 불로 데우고 다시 불로 벼립니다.",
        "한겨울 쇠는 얼음 같으니, 불로 데우고 나무로 씁니다.",
        "얼어붙은 쇠라, 불로 데우고 불로 벼립니다."],
    4: ["봄 물은 맑아지려면 쇠가 필요하고, 데우려면 불이 필요합니다.",
        "나무가 물을 빨아들이니, 쇠로 근원을 대고 흙으로 막습니다.",
        "늦봄 흙탕물이라, 나무로 흘려보내고 쇠로 맑힙니다.",
        "여름 물은 마르기 쉬워, 쇠로 근원을 대고 물로 보충합니다.",
        "한여름 물은 증발하니, 쇠로 근원을 대고 물로 채웁니다.",
        "마른 흙이 물을 빨아들이니, 쇠로 맑히고 나무로 흐르게 합니다.",
        "가을 쇠가 물을 맑히니, 흙으로 둑을 쌓고 불로 데웁니다.",
        "맑은 가을 물이라, 나무로 흐르게 하고 쇠로 맑힙니다.",
        "마른 흙이 물을 막으니, 나무로 뚫고 불로 고릅니다.",
        "겨울 물이 넘치니, 흙으로 막고 쇠로 맑힙니다.",
        "한겨울 물은 얼음이라, 흙으로 막고 불로 데웁니다.",
        "얼어붙은 물이라, 불로 데우고 나무로 흐르게 합니다."]
  };

  /* 필요한 글자가 그대에게 어떤 역할인지 — 십성 × 오행 결 */
  var NEED_MEAN = {
    "비견": "자기 힘을 세우는 글자", "겁재": "경쟁과 추진을 부르는 글자",
    "식신": "재능을 편안히 풀어내는 글자", "상관": "표현과 기술로 드러내는 글자",
    "편재": "판을 키우는 돈의 글자", "정재": "쌓고 지키는 돈의 글자",
    "편관": "압박을 뚫고 자리를 얻는 글자", "정관": "질서와 신뢰를 만드는 글자",
    "편인": "비정형의 직관과 학습의 글자", "정인": "기반을 다지는 배움과 보호의 글자"
  };
  var EL_NATURE = {
    0: "나무 — 뻗고 시작하는 기운", 1: "불 — 데우고 드러내는 기운",
    2: "흙 — 받치고 담는 기운", 3: "쇠 — 자르고 세우는 기운", 4: "물 — 흐르고 적시는 기운"
  };

  function johu(dm, monthBranch) {
    var col = JOHU_ORDER.indexOf(monthBranch);
    var need = (JOHU_TABLE[dm] && JOHU_TABLE[dm][col]) || [];
    var climate = MONTH_CLIMATE[monthBranch] || { name: "", c: "", warm: 0, dry: 0 };
    var col2 = [2,3,4,5,6,7,8,9,10,11,0,1].indexOf(monthBranch);
    var reasonText = (JOHU_REASON[STEM_EL[dm]] || [])[col2] || "";
    return { need: need, reason: reasonText, needKo: need.map(function (h) { return STEM[stemIdx(h)] + "(" + KO_STEM[stemIdx(h)] + ")"; }), climate: climate };
  }

  /* 원국에서 그 글자가 있는지: 천간 투출 / 지장간 / 없음 */
  function presenceOf(r, han) {
    var idx = stemIdx(han), found = { exposed: [], hidden: [], count: 0 };
    ["year", "month", "day", "hour"].forEach(function (k) {
      var pl = r.pillars[k]; if (!pl) return;
      if (pl.stem === idx) found.exposed.push({ k: k, pos: "천간" });
      jijanggan(pl.branch).forEach(function (j) {
        if (j.idx === idx) found.hidden.push({ k: k, role: j.role });
      });
    });
    found.count = found.exposed.length + found.hidden.length;
    return found;
  }

  function climateOf(r) {
    var c = r.elements.counts;
    var hot = c[1] - c[4];           // 화 - 수
    var dry = c[3] - c[0];           // 금 - 목 (토는 중립)
    var temp = hot >= 2 ? "더운 편" : (hot <= -2 ? "찬 편" : "고른 편");
    var humid = dry >= 2 ? "건조한 편" : (dry <= -2 ? "습한 편" : "고른 편");
    var note = [];
    if (temp === "더운 편") note.push("화 기운이 수보다 많아 몸과 말이 먼저 달립니다. 열을 식히는 휴식이 약이 됩니다.");
    if (temp === "찬 편") note.push("수 기운이 화보다 많아 속이 차고 시작이 느립니다. 온기(사람·햇빛·온도)가 곧 운입니다.");
    if (humid === "건조한 편") note.push("금·토가 목보다 많아 결단은 빠르나 유연함이 부족합니다. 물과 관계가 윤활유입니다.");
    if (humid === "습한 편") note.push("목·수가 금보다 많아 생각이 많고 실행이 늦습니다. 마감과 정리가 약입니다.");
    if (!note.length) note.push("한난조습이 크게 치우치지 않아 어느 환경에서도 적응하는 편입니다.");
    return { temp: temp, humid: humid, hot: hot, dry: dry, note: note.join(" ") };
  }

  /* ================= 6. 합·충·형·파·해 ================= */
  var GAN_HAP = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
  var GAN_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9]];
  var ZHI_HAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var ZHI_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var ZHI_PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
  var ZHI_HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var ZHI_HYEONG_SAM = [[2, 5, 8], [1, 10, 7]];
  var ZHI_HYEONG_SANG = [[0, 3]];
  var ZHI_HYEONG_JA = [4, 6, 9, 11];
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var BANGHAP = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];

  var PALACE = {
    year: "년주(초년·집안·바깥 환경)",
    month: "월주(부모·직장·사회)",
    day: "일주(나·배우자)",
    hour: "시주(자녀·말년·결과)"
  };
  var PALACE_SHORT = { year: "초년·바깥", month: "직장·사회", day: "나·배우자", hour: "말년·결과" };
  var KIND_MEAN = {
    "천간합": "두 글자가 묶여 하나로 흐릅니다 — 인연·계약·협력이 생기는 자리",
    "천간충": "위에서 정면으로 부딪힙니다 — 관계의 재편, 말로 인한 마찰",
    "육합": "가까이 붙습니다 — 사람과 일이 이어지는 자리",
    "삼합": "세 글자가 한 기운으로 모입니다 — 판이 커지고 일이 커지는 자리",
    "반합": "두 글자가 한 기운을 이룹니다 — 삼합보다 약하지만 방향이 생깁니다",
    "방합": "같은 계절의 기운이 모입니다 — 가족·동료의 결이 강해집니다",
    "충": "정면 충돌입니다 — 자리·관계의 변화, 이동",
    "형": "틀어짐입니다 — 구설·법적 문제·반복되는 갈등",
    "파": "깨짐입니다 — 약속이 어긋나고 관계가 흐려짐",
    "해": "은근한 상처입니다 — 배신·오해, 말이 새는 자리"
  };
  var KIND_CAUTION = {
    "천간합": "합이 많으면 정이 많은 대신 끊어야 할 인연을 못 끊습니다.",
    "천간충": "충한 자리의 사람과는 말의 속도를 늦추게.",
    "육합": "합한 자리에 기대다 보면 내 몫을 놓칩니다.",
    "삼합": "판이 커질수록 회수와 관리가 필요합니다.",
    "반합": "방향은 생기지만 완성은 아니니 마무리를 사람에게 맡기지 마세요.",
    "방합": "가족·동료의 영향이 커지니 경계를 정해 두게.",
    "충": "충은 나쁜 것이 아니라 움직이는 것입니다. 준비된 사람에게는 이동이 기회입니다.",
    "형": "형은 같은 실수를 반복할 때 커집니다. 문서와 말을 조심하게.",
    "파": "파는 약속을 어기거나 미룰 때 생깁니다. 마감을 지키는 것만으로 절반이 막힙니다.",
    "해": "해는 정면이 아니라 뒤에서 옵니다. 계약·비밀을 가볍게 다루지 마세요."
  };
  var PALACE_EVENT = {
    "충": { year: "집안·바깥 환경의 변화(이사·가족사)", month: "직장·사회에서 자리 이동(이직·부서)", day: "배우자·가까운 사람과의 거리, 분리·이사", hour: "결과·말년의 계획이 흔들림, 자녀·후배 문제" },
    "형": { year: "집안의 구설·오래된 갈등", month: "직장 내 구설·규정 문제", day: "가까운 사이의 반복되는 다툼", hour: "후배·자녀와의 말 실수" },
    "파": { year: "집안 약속이 어긋남", month: "계약·일정이 깨짐", day: "관계의 약속이 흐려짐", hour: "계획이 미뤄짐" },
    "해": { year: "바깥 사람에게 말이 샘", month: "직장에서 오해·배신", day: "가까운 사람의 은근한 상처", hour: "후배·자녀와의 서운함" },
    "육합": { year: "집안·바깥에서 사람이 들어옴", month: "직장·사회에서 인연", day: "배우자·연인과의 결속", hour: "후배·자녀와 가까워짐" },
    "삼합": { year: "집안·바깥의 판이 커짐", month: "직장·사회에서 일이 커짐", day: "관계가 깊어짐", hour: "결과가 모임" },
    "천간합": { year: "집안과 바깥이 묶임", month: "직장·사회에서 계약·협력", day: "나와 배우자가 묶임", hour: "말년의 인연이 묶임" },
    "천간충": { year: "바깥과의 마찰", month: "직장에서 말로 인한 갈등", day: "가까운 사이의 언쟁", hour: "후배·자녀와의 언쟁" }
  };

  function pairsOf(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) out.push([list[i], list[j]]);
    return out;
  }
  function hasPair(table, a, b) {
    for (var i = 0; i < table.length; i++) {
      if ((table[i][0] === a && table[i][1] === b) || (table[i][0] === b && table[i][1] === a)) return true;
    }
    return false;
  }

  function analyze(r) {
    var p = r.pillars, keys = ["year", "month", "day", "hour"].filter(function (k) { return p[k]; });
    var natal = [];
    var stems = keys.map(function (k) { return { k: k, s: p[k].stem }; });
    var branches = keys.map(function (k) { return { k: k, b: p[k].branch }; });

    pairsOf(stems).forEach(function (pr) {
      var a = pr[0], b = pr[1];
      if (hasPair(GAN_HAP, a.s, b.s)) natal.push({ kind: "천간합", a: a, b: b, palaces: [a.k, b.k] });
      else if (hasPair(GAN_CHUNG, a.s, b.s)) natal.push({ kind: "천간충", a: a, b: b, palaces: [a.k, b.k] });
    });
    pairsOf(branches).forEach(function (pr) {
      var a = pr[0], b = pr[1];
      if (hasPair(ZHI_HAP, a.b, b.b)) natal.push({ kind: "육합", a: a, b: b, palaces: [a.k, b.k] });
      else if (hasPair(ZHI_CHUNG, a.b, b.b)) natal.push({ kind: "충", a: a, b: b, palaces: [a.k, b.k] });
      else if (hasPair(ZHI_PA, a.b, b.b)) natal.push({ kind: "파", a: a, b: b, palaces: [a.k, b.k] });
      else if (hasPair(ZHI_HAE, a.b, b.b)) natal.push({ kind: "해", a: a, b: b, palaces: [a.k, b.k] });
      var hyeong = false;
      if (a.b !== b.b) {
        ZHI_HYEONG_SAM.forEach(function (g) {
          if (g.indexOf(a.b) >= 0 && g.indexOf(b.b) >= 0) hyeong = true;
        });
        ZHI_HYEONG_SANG.forEach(function (g) { if (g.indexOf(a.b) >= 0 && g.indexOf(b.b) >= 0) hyeong = true; });
      }
      if (a.b === b.b && ZHI_HYEONG_JA.indexOf(a.b) >= 0) hyeong = true;
      if (hyeong && !hasPair(ZHI_HAP, a.b, b.b) && !hasPair(ZHI_CHUNG, a.b, b.b)) natal.push({ kind: "형", a: a, b: b, palaces: [a.k, b.k] });
    });
    // 삼합·방합 (2글자 이상)
    SAMHAP.forEach(function (g) {
      var seen = {}, hit = [];
      branches.forEach(function (x) { if (g.indexOf(x.b) >= 0 && !seen[x.b]) { seen[x.b] = 1; hit.push(x); } });
      if (hit.length >= 2) natal.push({ kind: hit.length === 3 ? "삼합" : "반합", a: hit[0], b: hit[1], palaces: hit.map(function (x) { return x.k; }), group: g });
    });
    BANGHAP.forEach(function (g) {
      var seen2 = {}, hit = [];
      branches.forEach(function (x) { if (g.indexOf(x.b) >= 0 && !seen2[x.b]) { seen2[x.b] = 1; hit.push(x); } });
      if (hit.length >= 3) natal.push({ kind: "방합", a: hit[0], b: hit[1], palaces: hit.map(function (x) { return x.k; }) });
    });

    // 같은 조합이 궁위만 바꿔 중복되면 하나로 묶는다
    var merged = [];
    natal.forEach(function (it) {
      var aHan = it.a && it.a.s != null ? STEM[it.a.s] : (it.a && it.a.b != null ? BRANCH[it.a.b] : "");
      var bHan = it.b && it.b.s != null ? STEM[it.b.s] : (it.b && it.b.b != null ? BRANCH[it.b.b] : "");
      var key = it.kind + "|" + [aHan, bHan].sort().join("-");
      for (var i = 0; i < merged.length; i++) {
        if (merged[i]._key === key) {
          it.palaces.forEach(function (pk) { if (merged[i].palaces.indexOf(pk) < 0) merged[i].palaces.push(pk); });
          return;
        }
      }
      it._key = key; merged.push(it);
    });
    return { natal: merged, keys: keys };
  }

  function withPalaces(r, item, label) {
    var p = r.pillars;
    var aText = item.a && item.a.k ? PALACE_SHORT[item.a.k] : "";
    var bText = item.b && item.b.k ? PALACE_SHORT[item.b.k] : "";
    var ev = PALACE_EVENT[item.kind] || {};
    var evText = (item.a && item.a.k && ev[item.a.k]) ? ev[item.a.k] : "";
    var aHan = item.a && item.a.s != null ? STEM[item.a.s] : (item.a && item.a.b != null ? BRANCH[item.a.b] : "");
    var bHan = item.b && item.b.s != null ? STEM[item.b.s] : (item.b && item.b.b != null ? BRANCH[item.b.b] : "");
    return {
      label: (label ? label + " · " : "") + item.kind + " " + aHan + "–" + bHan,
      where: [aText, bText].filter(Boolean).join(" ↔ "),
      meaning: KIND_MEAN[item.kind] || "",
      event: evText,
      caution: KIND_CAUTION[item.kind] || ""
    };
  }

  /* 운(대운·세운)과 원국의 작용 */
  function against(r, stem, branch, label) {
    var p = r.pillars, out = [];
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (!p[k]) return;
      if (hasPair(GAN_HAP, p[k].stem, stem)) out.push({ kind: "천간합", a: { k: k, s: p[k].stem }, b: { s: stem }, palaces: [k] });
      else if (hasPair(GAN_CHUNG, p[k].stem, stem)) out.push({ kind: "천간충", a: { k: k, s: p[k].stem }, b: { s: stem }, palaces: [k] });
      if (hasPair(ZHI_HAP, p[k].branch, branch)) out.push({ kind: "육합", a: { k: k, b: p[k].branch }, b: { s: null, b: branch }, palaces: [k] });
      else if (hasPair(ZHI_CHUNG, p[k].branch, branch)) out.push({ kind: "충", a: { k: k, b: p[k].branch }, b: { b: branch }, palaces: [k] });
      else if (hasPair(ZHI_PA, p[k].branch, branch)) out.push({ kind: "파", a: { k: k, b: p[k].branch }, b: { b: branch }, palaces: [k] });
      else if (hasPair(ZHI_HAE, p[k].branch, branch)) out.push({ kind: "해", a: { k: k, b: p[k].branch }, b: { b: branch }, palaces: [k] });
    });
    var mergedOut = [];
    out.forEach(function (x) {
      var key = x.kind + "|" + x.a.k;
      for (var i = 0; i < mergedOut.length; i++) if (mergedOut[i]._k === key) return;
      x._k = key; mergedOut.push(x);
    });
    return mergedOut.map(function (x) {
      var aHan = x.a.s != null ? STEM[x.a.s] : BRANCH[x.a.b];
      return {
        kind: x.kind, short: "원국 " + aHan + "(" + PALACE_SHORT[x.a.k] + ")",
        label: label + " " + STEM[stem] + BRANCH[branch] + " ↔ " + aHan + "(" + PALACE_SHORT[x.a.k] + ")",
        palace: x.a.k, meaning: KIND_MEAN[x.kind] || "", event: (PALACE_EVENT[x.kind] || {})[x.a.k] || "",
        caution: KIND_CAUTION[x.kind] || ""
      };
    });
  }

  /* ================= 7. 월운 ================= */
  var HAP = {}; ZHI_HAP.forEach(function (x) { HAP[x[0] + "," + x[1]] = 1; HAP[x[1] + "," + x[0]] = 1; });
  function relOf(a, b) {
    if (a === b) return "same";
    if (mod(a - b, 12) === 6) return "충";
    if (HAP[a + "," + b]) return "합";
    return "무관";
  }
  var SIPSUNG_TONE = {
    "비견": "내 힘이 앞서는 달. 밀어붙이면 되지만 독단은 값을 치릅니다.",
    "겁재": "경쟁과 지출이 같이 오는 달. 계약서를 두 번 읽게 됩니다.",
    "식신": "편안히 풀리는 달. 만들고 배우고 먹이는 일이 잘 붙습니다.",
    "상관": "말과 표현이 날카로워지는 달. 실력은 드러나고 구설도 따릅니다.",
    "편재": "판이 커지는 달. 큰돈의 유혹이 오니 회수 계획을 먼저 적어 두게.",
    "정재": "쌓이는 달. 저축·계약·정리에 가장 유리합니다.",
    "편관": "압박이 들어오는 달. 버티면 자리가 바뀝니다.",
    "정관": "질서가 잡히는 달. 승진·시험·공식 절차에 유리합니다.",
    "편인": "생각이 깊어지는 달. 혼자만의 몫을 확보하게 됩니다.",
    "정인": "배움과 보호의 달. 자격·공부·웃사람의 도움이 붙습니다."
  };
  function monthPillarAt(y, m) {
    var pl = W.pillars(y, m, 15, 12, 0);
    return { y: y, m: m, stem: pl.month.stem, branch: pl.month.branch };
  }
  function dohwaOf(branch) {
    var g = [[8, 0, 4, 4], [11, 4, 8, 8], [2, 6, 10, 6], [5, 10, 2, 10]];
    for (var i = 0; i < 4; i++) if (g[i].indexOf(branch) >= 0) return g[i][3];
    return -1;
  }
  function monthRows(r, fromY, fromM, count) {
    var dm = r.pillars.day.stem, dayBr = r.pillars.day.branch;
    var dohwaBr = dohwaOf(dayBr);
    var rows = [], y = fromY, m = fromM;
    for (var i = 0; i < count; i++) {
      var mp = monthPillarAt(y, m);
      var sip = W.sipsungOf(dm, mp.stem), uns = unsung(dm, mp.branch), rel = relOf(mp.branch, dayBr);
      var isDohwa = mp.branch === dohwaBr, mark = "";
      if (rel === "충") mark = "자리·관계의 변화";
      else if (rel === "합" && (sip === "정관" || sip === "편관")) mark = "계약·시험의 달";
      else if (rel === "합") mark = "사람이 들어오는 달";
      else if (isDohwa) mark = "인연·노출의 달";
      else if (sip === "편관") mark = "압박을 뚫는 달";
      rows.push({
        y: y, m: m, key: y + "." + m, stem: mp.stem, branch: mp.branch,
        han: STEM[mp.stem] + BRANCH[mp.branch], sip: sip, uns: uns, rel: rel,
        dohwa: isDohwa, mark: mark, tone: SIPSUNG_TONE[sip]
      });
      m++; if (m > 12) { m = 1; y++; }
    }
    return rows;
  }

  /* ================= 8. 대운 ================= */
  var DAEUN_THEME = {
    "비견": { t: "자기 이름으로 서는 10년", d: "내 힘으로 밀어붙이는 구간입니다. 조직보다 자기 판이 편해지고, 동업은 몫을 먼저 정해야 오래 갑니다." },
    "겁재": { t: "경쟁 속에서 자리를 다지는 10년", d: "빼앗고 빼앗기는 구간입니다. 지출과 계약이 늘어나니 문서와 사람을 함께 살펴야 합니다." },
    "식신": { t: "재능이 값이 되는 10년", d: "만들고 가르치고 먹이는 일이 돈이 됩니다. 몸을 쓰는 일이 길게 갑니다." },
    "상관": { t: "기존 질서를 흔드는 10년", d: "표현과 기술로 이름을 얻습니다. 다만 말이 앞서면 조직과 부딪힙니다." },
    "편재": { t: "판이 커지는 10년", d: "큰돈과 큰 거래가 오갑니다. 회수와 관리가 없으면 벌어도 남지 않습니다." },
    "정재": { t: "쌓고 지키는 10년", d: "안정된 수입과 자산이 자랍니다. 크게 벌기보다 오래 남기는 구간입니다." },
    "편관": { t: "압박을 뚫고 자리를 얻는 10년", d: "험한 자리에서 힘이 붙습니다. 무리한 확장은 몸과 관계를 함께 상하게 합니다." },
    "정관": { t: "틀이 잡히는 10년", d: "조직·자격·공식 절차에서 인정을 받습니다. 규칙을 지키는 사람이 이깁니다." },
    "편인": { t: "깊이 파고드는 10년", d: "전문성과 직관이 자랍니다. 사람보다 혼자 있는 시간이 길어집니다." },
    "정인": { t: "배우고 보호받는 10년", d: "공부·자격·집·가족의 도움이 커집니다. 시작보다 기반을 다지는 때입니다." }
  };
  function daeunRows(r) {
    var dm = r.pillars.day.stem;
    return r.daeun.list.map(function (d) {
      var sip = W.sipsungOf(dm, d.stem), uns = unsung(dm, d.branch);
      return {
        stem: d.stem, branch: d.branch, han: STEM[d.stem] + BRANCH[d.branch],
        fromAge: d.fromAge, toAge: d.toAge, fromYear: d.fromYear, toYear: d.toYear,
        sip: sip, uns: uns, now: r.currentDaeun && d.fromAge === r.currentDaeun.fromAge,
        theme: (DAEUN_THEME[sip] || { t: sip, d: "" }).t, desc: (DAEUN_THEME[sip] || { d: "" }).d
      };
    });
  }

  /* ================= 9. 십성 실전 ================= */
  var SIPSUNG_DEEP = {
    "비견": {
      self: "자기 기준이 먼저 서는 사람입니다. 남의 시선보다 '내가 어떻게 할 것인가'가 앞서, 결정이 빠른 대신 설명이 짧습니다.",
      work: "혼자 결정하는 자리, 1인 사업, 전문점에서 힘이 납니다. 여럿이 함께하는 자리에서는 몫이 흐려질 때 급격히 지칩니다.",
      money: "벌이의 주도권이 자기에게 있어야 합니다. 공동 지출·공동 계좌에는 예민해지고, 내 돈을 남에게 맡기면 새는 느낌이 듭니다.",
      love: "관계의 주도권을 나누는 법을 배워야 합니다. 좋아할수록 상대를 내 방식에 맞추려는 힘이 강해집니다.",
      shadow: "독단. 결정을 혼자 내리고 나중에 통보하는 습관이 관계를 상하게 합니다.",
      grow: "결정 전에 한 사람에게만이라도 묻는 연습. 그것이 비견을 고집에서 신뢰로 바꿉니다."
    },
    "겁재": {
      self: "경쟁 속에서 오히려 힘이 나는 사람입니다. 남이 있으면 속도가 붙고, 혼자면 늘어집니다.",
      work: "영업·판매·경쟁 입찰·스포츠처럼 상대가 있는 일. 승부가 없는 자리에서는 의욕이 죽습니다.",
      money: "돈이 사람을 따라 들어오고 나갑니다. 지출의 상당 부분이 관계·경쟁에서 생기니, 한도를 먼저 정해야 남습니다.",
      love: "연애에 긴장과 자극이 필요합니다. 편해지면 권태를 경쟁심으로 메우려는 습관이 있습니다.",
      shadow: "비교. 남의 것을 세다가 내 것을 놓칩니다.",
      grow: "경쟁을 사람에게서 일로 옮기게. 같은 에너지가 매출로 바뀝니다."
    },
    "식신": {
      self: "편안히 풀어내는 사람입니다. 급하지 않게, 오래, 맛있게 하는 재능이 있습니다.",
      work: "요리·교육·글·영상·제작처럼 손으로 만드는 일. 성과가 눈에 보이는 자리에서 오래 갑니다.",
      money: "기술이 돈이 됩니다. 크게 벌기보다 꾸준히 벌고, 그 돈으로 생활의 질을 올리는 방식입니다.",
      love: "먹이고 챙기는 방식으로 사랑을 표현합니다. 말보다 행동이 앞서, 표현을 못 읽는 상대에게는 무심해 보입니다.",
      shadow: "편안함에 머물러 판을 키우지 못합니다.",
      grow: "지금 잘하는 것을 하나 골라 가격을 붙이게. 재능은 값이 붙을 때 직업이 됩니다."
    },
    "상관": {
      self: "기존 질서가 답답해 먼저 말하는 사람입니다. 눈에 보이는 문제를 그냥 지나치지 못합니다.",
      work: "기획·마케팅·디자인·방송·비평처럼 표현이 값이 되는 일. 규칙만 있는 조직에서는 답답해합니다.",
      money: "재능과 입소문으로 돈이 옵니다. 다만 말로 인한 손실(구설·계약 파기)이 재물의 구멍이 됩니다.",
      love: "솔직함이 매력이자 무기입니다. 상대가 원하는 타이밍보다 내 말하고 싶은 타이밍이 앞섭니다.",
      shadow: "말이 앞서 관계와 계약을 깨뜨립니다.",
      grow: "같은 말을 하되 한 박자 늦추게. 상관의 힘은 속도가 아니라 정확도에 있습니다."
    },
    "편재": {
      self: "판을 키우는 사람입니다. 작은 것보다 큰 그림에 눈이 가고, 사람과 정보를 모으는 데 능합니다.",
      work: "사업·유통·영업기획·투자처럼 판을 키우는 일. 반복되는 관리 업무에서는 답답해합니다.",
      money: "큰돈이 오가고 회수 관리가 관건입니다. 벌이는 좋지만 새는 곳도 큽니다.",
      love: "관계를 넓게 만나다가 한 사람에게 정착하는 데 시간이 걸립니다. 자유를 존중받아야 오래 갑니다.",
      shadow: "여러 판을 벌여 관리가 흐트러집니다.",
      grow: "벌인 판의 수를 세고, 하나를 접게. 접는 결단이 편재의 완성입니다."
    },
    "정재": {
      self: "쌓고 지키는 사람입니다. 숫자에 강하고, 약속과 마감을 지킵니다.",
      work: "회계·재무·총무·공무처럼 관리가 값이 되는 일. 안정된 조직에서 오래 빛납니다.",
      money: "새지 않게 모읍니다. 큰 수익보다 꾸준한 적립이 맞고, 급한 투자는 대개 손해가 됩니다.",
      love: "한 사람에게 오래, 안정적으로. 다만 표현이 적어 상대가 확인을 원합니다.",
      shadow: "지나친 계산으로 기회를 놓칩니다.",
      grow: "한 번은 계산을 접고 크게 베팅하게. 정재도 문은 열려 있습니다."
    },
    "편관": {
      self: "압박 속에서 강해지는 사람입니다. 편한 자리보다 험한 자리에서 실력이 나옵니다.",
      work: "법·군경·스타트업·구조조정처럼 압박을 뚫는 일. 책임이 큰 자리에서 인정받습니다.",
      money: "위기에서 돈을 만드는 구조입니다. 다만 스트레스 지출이 크니, 회복 비용을 예산에 넣어야 합니다.",
      love: "강한 사람에게 끌리고, 강하게 표현합니다. 상대가 약해 보이면 신뢰가 흔들립니다.",
      shadow: "자신과 남을 함께 몰아붙입니다.",
      grow: "압박을 일에만 쓰고 사람에게는 쓰지 않게."
    },
    "정관": {
      self: "질서와 신뢰로 서는 사람입니다. 규칙을 지키고, 이름을 소중히 여깁니다.",
      work: "공공·관리직·대기업·자격직. 조직의 틀 안에서 승진의 길이 열립니다.",
      money: "안정된 수입과 직위가 재산입니다. 명예를 잃는 돈에는 손대지 마세요.",
      love: "책임 있는 관계를 원합니다. 결혼을 서두르는 편이고, 상대의 신뢰를 중요하게 봅니다.",
      shadow: "체면과 규칙에 갇혀 유연함을 잃습니다.",
      grow: "규칙 밖의 사람을 한 명 곁에 두게. 정관이 넓어집니다."
    },
    "편인": {
      self: "비정형으로 배우는 사람입니다. 남이 안 가는 길에서 답을 찾습니다.",
      work: "연구·의료·역술·데이터·전문직. 정해진 매뉴얼보다 자기 방식이 맞습니다.",
      money: "전문성과 직관이 돈이 됩니다. 다만 생활의 안정은 약해, 고정 수입 구조가 필요합니다.",
      love: "가까워지는 데 시간이 걸리고, 혼자만의 시간을 침범당하면 물러납니다.",
      shadow: "생각이 많아 실행이 늦습니다.",
      grow: "생각을 문서로 남기게. 편인의 직관은 기록할 때 값이 됩니다."
    },
    "정인": {
      self: "배우고 보호하는 사람입니다. 기반을 다지는 데 강하고, 윗사람의 도움을 잘 받습니다.",
      work: "교육·자격직·상담·복지·공공. 배움이 곧 커리어가 됩니다.",
      money: "급하게 벌기보다 기반이 자산이 됩니다. 공부·자격에 쓴 돈이 오래 남습니다.",
      love: "돌보고 챙기는 사랑. 다만 상대를 아이처럼 대하면 관계가 기웁니다.",
      shadow: "보호받으려는 마음이 결정을 미룹니다.",
      grow: "배운 것을 한 번 가르쳐 보게. 정인은 나눌 때 완성됩니다."
    }
  };
  var WORK_BY_SIP = {
    "비견": "내 이름을 걸고 하는 일 — 1인 사업·프리랜서·전문점",
    "겁재": "경쟁이 있는 자리 — 영업·판매·경매·스포츠",
    "식신": "기술과 콘텐츠 — 요리·교육·글·영상·제작",
    "상관": "표현과 기획 — 마케팅·디자인·방송·비평",
    "편재": "판을 키우는 일 — 사업·유통·영업기획",
    "정재": "관리와 안정 — 회계·재무·총무·공무",
    "편관": "압박을 뚫는 일 — 법·군경·스타트업·구조조정",
    "정관": "조직과 질서 — 공공·관리직·대기업",
    "편인": "비정형 전문직 — 연구·의료·역술·데이터",
    "정인": "배움과 보호 — 교육·자격직·상담·복지"
  };

  /* ================= 10. 궁합 ================= */
  function compat(a, b) {
    var ae = STEM_EL[a.pillars.day.stem], be = STEM_EL[b.pillars.day.stem];
    var gen = function (x) { return mod(x + 1, 5); };
    var dayRel, dayRelKo;
    if (ae === be) { dayRel = "비화"; dayRelKo = "같은 기운"; }
    else if (gen(ae) === be) { dayRel = "상생"; dayRelKo = "내가 상대를 살리는 결"; }
    else if (gen(be) === ae) { dayRel = "상생"; dayRelKo = "상대가 나를 살리는 결"; }
    else if (mod(ae + 3, 5) === be) { dayRel = "상극"; dayRelKo = "내가 상대를 누르는 결"; }
    else { dayRel = "상극"; dayRelKo = "상대가 나를 누르는 결"; }
    var brRel = relOf(a.pillars.day.branch, b.pillars.day.branch);
    var brKo = brRel === "합" ? "일지가 합을 이룹니다" : (brRel === "충" ? "일지가 정면으로 부딪힙니다" : (brRel === "same" ? "일지가 같은 글자입니다" : "일지가 서로 무관합니다"));
    var fill = [];
    (a.elements.missing || []).forEach(function (e) { if (b.elements.counts[e] > 0) fill.push(EL[e]); });
    var sameOver = [];
    for (var i = 0; i < 5; i++) if (a.elements.counts[i] >= 3 && b.elements.counts[i] >= 3) sameOver.push(EL[i]);
    // 두 사람 사이의 실제 합충
    var between = [];
    ["year", "month", "day", "hour"].forEach(function (ka) {
      if (!a.pillars[ka]) return;
      ["year", "month", "day", "hour"].forEach(function (kb) {
        if (!b.pillars[kb]) return;
        if (hasPair(GAN_HAP, a.pillars[ka].stem, b.pillars[kb].stem)) between.push({ kind: "천간합", pa: ka, pb: kb });
        if (hasPair(ZHI_HAP, a.pillars[ka].branch, b.pillars[kb].branch)) between.push({ kind: "육합", pa: ka, pb: kb });
        if (hasPair(ZHI_CHUNG, a.pillars[ka].branch, b.pillars[kb].branch)) between.push({ kind: "충", pa: ka, pb: kb });
      });
    });
    return {
      dayRel: dayRel, dayRelKo: dayRelKo, brRel: brRel, brKo: brKo,
      fill: fill, sameOver: sameOver, between: between,
      aEl: ae, bEl: be, aDm: a.pillars.day.stem, bDm: b.pillars.day.stem
    };
  }

  /* ================= 11. 문장 도우미 ================= */
  function ganji(stem, branch) { return KO_STEM[stem] + KO_BRANCH[branch] + "(" + STEM[stem] + BRANCH[branch] + ")"; }
  function seasonOf(branch) {
    if ([2, 3, 4].indexOf(branch) >= 0) return { s: "봄", e: 0 };
    if ([5, 6, 7].indexOf(branch) >= 0) return { s: "여름", e: 1 };
    if ([8, 9, 10].indexOf(branch) >= 0) return { s: "가을", e: 3 };
    return { s: "겨울", e: 4 };
  }
  function pillarName(k) { return { year: "년주", month: "월주", day: "일주", hour: "시주" }[k]; }
  var BR_BATCHIM = [0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0];
  function bJ(b, kind) {
    var w = KO_BRANCH[b], has = BR_BATCHIM[b];
    if (kind === "eun") return w + (has ? "은" : "는");
    if (kind === "i") return w + (has ? "이" : "가");
    if (kind === "eul") return w + (has ? "을" : "를");
    if (kind === "gwa") return w + (has ? "과" : "와");
    return w;
  }
  function hasBatchim(word) {
    var w = String(word || "").trim();
    if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 > 0;
  }
  function ieyo(word) {
    var w = String(word || "");
    return w + (hasBatchim(w) ? "이에요" : "예요");
  }
  function josa(word, kind) {
    var has = hasBatchim(word);
    if (kind === "i") return word + (has ? "이" : "가");
    if (kind === "eun") return word + (has ? "은" : "는");
    if (kind === "eul") return word + (has ? "을" : "를");
    if (kind === "gwa") return word + (has ? "과" : "와");
    if (kind === "ro") return word + (has ? "으로" : "로");
    return word;
  }

  function masterOf(r) {
    var m = W.MASTER[r.pillars.day.stem] || {};
    var body = (r.chapters.container && r.chapters.container.body) || [];
    return {
      title: m.title || r.dayMaster.title,
      desc: body[0] || m.desc || "", strength: body[1] || m.strength || "",
      shadow: (body[2] || "").replace(/^그림자:\s*/, "") || m.shadow || "",
      advice: (r.chapters.container && r.chapters.container.quote) || m.advice || "",
      work: m.work || "", money: m.money || "", love: m.love || "", key: m.key || ""
    };
  }

  /* ================= 12. 장 생성 — 쉬운 말 풀이 =================
     계산(1~11장)은 그대로 두고, 문장과 구조만 다시 쓴다.
     모든 장은 { title, tag, summary, paras[], cards[], list? } 로 나간다.
       summary — 그 장을 한 문장으로 줄인 '한 줄 요약'
       tag     — 고전 용어는 작은 라벨로만 (예: 調候 · 계절의 균형)
       paras   — 2~3문장짜리 짧은 문단
       cards   — 💚 강점 / ⚠️ 조심 / 💡 해볼 것 세 칸            */

  var PLAIN_TITLE = {
    wonguk: "여덟 글자, 이렇게 생겼어요",
    ilgan: "타고난 그릇 — 나는 어떤 사람인가",
    ohaeng: "다섯 기운 — 넘치는 것과 모자란 것",
    johu: "계절이 정한 처방 — 나에게 필요한 기운",
    hapchung: "여덟 글자 사이의 관계 — 붙는 곳, 부딪히는 곳",
    sipseong: "삶을 움직이는 아홉 가지 힘",
    daewun: "10년마다 바뀌는 인생의 배경",
    seun: "2027년, 나에게 어떤 해인가",
    monthly: "앞으로 13개월 달력",
    work: "재능이 돈이 되는 자리",
    money: "돈의 그릇과 새는 곳",
    love: "인연의 결 — 어떤 사람과 오래 가는가",
    health: "몸이 보내는 신호",
    chejung: "오늘부터 해볼 것 — 90일 처방",
    inner: "상대가 보는 나, 내가 느끼는 나",
    pattern: "같은 자리에서 넘어지는 세 가지",
    reunion: "다시 이어지려면 무엇이 달라져야 하나",
    partner: "상대라는 사람",
    timing: "옮기는 때, 머무는 때"
  };

  var EL_PLAIN = [
    "나무(시작·성장)", "불(열정·표현)", "흙(중심·신뢰)", "쇠(결단·기준)", "물(지혜·휴식)"
  ];
  var EL_SHORT = ["나무", "불", "흙", "쇠", "물"];
  var EL_FILL = [
    "아침에 몸을 펴는 10분, 새로 배우는 것 하나, 초록이 보이는 길로 걷기",
    "햇빛을 쬐는 시간, 사람을 만나 말하는 자리, 따뜻한 음식",
    "같은 시간에 먹고 자는 규칙, 약속을 적어 두는 습관, 손으로 만지는 일(요리·정리)",
    "정리하고 버리는 일, 마감을 정하는 일, 결정을 미루지 않는 연습",
    "혼자 조용히 있는 시간, 잠을 앞당기는 일, 물을 가까이 두는 습관"
  ];
  var SINSAL_PLAIN = {
    "도화": "사람을 끄는 힘", "역마": "옮기고 떠나는 힘", "화개": "혼자만의 몫",
    "천을귀인": "막힐 때 돕는 사람", "문창귀인": "배움과 글재주",
    "백호": "빠르고 센 기세", "괴강": "밀어붙이는 힘"
  };
  var UNSUNG_PLAIN = {
    "장생": "새로 시작하는 자리", "목욕": "감정이 흔들리는 자리", "관대": "사람 앞에 서는 자리",
    "건록": "내 몫으로 버는 자리", "제왕": "힘이 가장 센 자리", "쇠": "속도를 줄이는 자리",
    "병": "쉬어야 하는 자리", "사": "끝과 시작이 겹치는 자리", "묘": "조용히 쌓는 자리",
    "절": "방향을 새로 잡는 자리", "태": "아직 보이지 않는 준비의 자리", "양": "다음 시작을 기다리는 자리"
  };
  var SIPSUNG_PLAIN = {
    "비견": "내 힘으로 서기", "겁재": "경쟁하고 나누기",
    "식신": "만들고 먹이기", "상관": "말하고 드러내기",
    "편재": "큰돈 굴리기", "정재": "모으고 지키기",
    "편관": "압박을 뚫고 자리 잡기", "정관": "규칙과 신뢰로 인정받기",
    "편인": "혼자 파고들어 배우기", "정인": "배우고 보호받기"
  };
  var KIND_TEXT = {
    "천간합": "두 글자가 한 덩어리로 묶여요. 인연·계약·협력이 생기는 자리예요.",
    "천간충": "위에서 정면으로 부딪혀요. 관계가 다시 짜이고 말로 마찰이 생겨요.",
    "육합": "가까이 붙어요. 사람과 일이 이어지는 자리예요.",
    "삼합": "세 글자가 한 기운으로 모여요. 판이 커지고 일이 커져요.",
    "반합": "두 글자가 힘을 모아요. 삼합보다 약하지만 방향이 생겨요.",
    "방합": "같은 계절의 기운이 모여요. 가족·동료의 결이 강해져요.",
    "충": "정면으로 부딪혀요. 자리와 관계가 바뀌고 이동이 생겨요.",
    "형": "틀어져요. 구설·법적 문제·반복되는 갈등이 생겨요.",
    "파": "깨져요. 약속이 어긋나고 관계가 흐려져요.",
    "해": "은근히 상처가 나요. 배신·오해, 말이 새는 자리예요."
  };
  var SHORT_TAG = {
    wonguk: "여덟 글자", ilgan: "타고난 결", ohaeng: "기운의 세력",
    johu: "계절의 균형", hapchung: "관계의 움직임", sipseong: "쓰이는 힘",
    daewun: "10년의 배경", seun: "한 해의 문", monthly: "달의 결",
    work: "일의 자리", money: "돈의 그릇", love: "배우자 자리",
    health: "몸의 리듬", chejung: "일상의 개운", inner: "안과 밖",
    pattern: "반복되는 자리", reunion: "이어지는 조건", partner: "두 사람의 결",
    timing: "옮기는 때"
  };
  var KIND_PLAIN = {
    "천간합": "위에서 묶임", "천간충": "위에서 부딪힘", "육합": "가까이 붙음",
    "삼합": "세 글자가 힘을 모음", "반합": "두 글자가 힘을 모음", "방합": "같은 계절끼리 모임",
    "충": "정면으로 부딪힘", "형": "틀어짐", "파": "깨짐", "해": "은근한 상처"
  };
  var MONTH_TITLE = {
    "비견": "내 힘이 세지는 달", "겁재": "경쟁과 지출이 오는 달",
    "식신": "편안히 풀리는 달", "상관": "말과 실력이 드러나는 달",
    "편재": "큰돈이 오가는 달", "정재": "모으고 지키는 달",
    "편관": "압박이 들어오는 달", "정관": "질서와 계약의 달",
    "편인": "혼자 파고드는 달", "정인": "배우고 보호받는 달"
  };
  var MONTH_ADVICE = {
    "비견": "내 힘이 세지는 달 — 밀고 나가되 독단은 값을 치러요.",
    "겁재": "경쟁과 지출이 같이 와요 — 큰 결제는 하루만 미뤄 보세요.",
    "식신": "만들고 먹이는 일이 잘 풀리는 달 — 재능을 꺼내기 좋아요.",
    "상관": "말과 실력이 드러나는 달 — 칭찬과 구설이 함께 와요.",
    "편재": "큰돈이 오가는 달 — 회수 계획을 먼저 적어 두세요.",
    "정재": "모으고 정리하기 좋은 달 — 저축·계약·서류를 끝내기 좋아요.",
    "편관": "압박이 들어오는 달 — 버티면 자리가 바뀌어요.",
    "정관": "규칙과 신뢰가 힘이 되는 달 — 시험·승진·계약에 유리해요.",
    "편인": "혼자 깊이 파고드는 달 — 생각이 많아지니 결정은 천천히.",
    "정인": "배움과 보호의 달 — 공부·자격·윗사람의 도움이 붙어요."
  };

  function card(icon, kind, title, text) { return { icon: icon, kind: kind, title: title, text: text }; }

  /* 엔진이 만든 '~습니다 / ~입니다 / ~ㅂ니다' 문장을 해요체로 바꾼다 */
  var NI_PLAIN = {
    "갈라집": "갈라져요", "갑": "가요", "강해집": "강해져요", "거듭": "거둬요",
    "거칩": "거쳐요", "걸립": "걸려요", "고릅": "골라요", "굴립": "굴려요",
    "기웁": "기워요", "길어집": "길어져요", "까다로워집": "까다로워져요",
    "깨뜨립": "깨뜨려요", "끌립": "끌려요", "끌어당깁": "끌어당겨요",
    "나갑": "나가요", "나옵": "나와요", "납": "나요", "내립": "내려요",
    "냅": "내요", "넓어집": "넓어져요", "놓칩": "놓쳐요", "느낍": "느껴요",
    "느립": "느려요", "늘어집": "늘어져요", "다릅": "달라요", "달라집": "달라져요",
    "달립": "달려요", "담깁": "담겨요", "답답해집": "답답해져요", "댑": "대요",
    "데웁": "데워요", "돌아갑": "돌아가요", "돕": "도와요", "됩": "돼요",
    "둡": "둬요", "들어옵": "들어와요", "듭": "들어요", "따라옵": "따라와요",
    "따릅": "따라요", "뛰어납": "뛰어나요", "막힙": "막혀요", "만듭": "만들어요",
    "맑힙": "맑혀요", "맴돕": "맴돌아요", "모읍": "모아요", "몰립": "몰려요",
    "물러납": "물러나요", "미룹": "미뤄요", "바꿉": "바꿔요", "바뀝": "바뀌어요",
    "받칩": "받쳐요", "버립": "버려요", "벼립": "벼려요", "봅": "봐요",
    "부딪힙": "부딪혀요", "불가능해집": "불가능해져요", "비웁": "비워요",
    "비춥": "비춰요", "빛납": "빛나요", "빠릅": "빨라요", "생깁": "생겨요",
    "씁": "써요", "아닙": "아니에요", "알아차립": "알아차려요", "앞섭": "앞서요",
    "어울립": "어울려요", "여깁": "여겨요", "열립": "열려요", "예민해집": "예민해져요",
    "오갑": "오가요", "옵": "와요", "완성됩": "완성돼요", "이깁": "이겨요",
    "이룹": "이뤄요", "이어집": "이어져요", "자랍": "자라요", "잡아냅": "잡아내요",
    "적십": "적셔요", "좁아집": "좁아져요", "줍": "줘요", "지나갑": "지나가요",
    "지칩": "지쳐요", "지킵": "지켜요", "찾아옵": "찾아와요", "채웁": "채워요",
    "챙깁": "챙겨요", "치릅": "치려요", "칩": "쳐요", "커집": "커져요",
    "큽": "커요", "키웁": "키워요", "탑": "타요", "피웁": "피워요",
    "흐릅": "흘러요", "흐트러집": "흐트러져요", "흔들립": "흔들려요", "흘러갑": "흘러가요"
  };
  function polite(s) {
    if (!s) return "";
    var t = String(s);
    var IRREG = { "돕": "도와", "쉽": "쉬워", "어렵": "어려워", "춥": "추워", "덥": "더워", "맵": "매워" };
    t = t.replace(/([가-힣]+)습니다/g, function (all, stem) {
      var last = stem.charAt(stem.length - 1);
      var code = last.charCodeAt(0) - 0xAC00;
      if (code < 0 || code > 11171) return all;
      var vowel = Math.floor(code / 28) % 21;
      for (var k in IRREG) {
        if (stem.slice(-k.length) === k) return stem.slice(0, -k.length) + IRREG[k] + "요";
      }
      return stem + ((vowel === 0 || vowel === 8) ? "아요" : "어요");
    });
    t = t.replace(/([가-힣])입니다/g, function (_, a) {
      var jong = (a.charCodeAt(0) - 0xAC00) % 28;
      return a + (jong > 0 ? "이에요" : "예요");
    });
    t = t.replace(/([가-힣]+)니다/g, function (all, w) { return NI_PLAIN[w] || all; });
    t = t.replace(/합니다/g, "해요").replace(/됩니다/g, "돼요");
    return t;
  }
  function polishChapter(b) {
    var f = function (x) { return typeof x === "string" ? polite(x) : x; };
    if (!b) return b;
    b.summary = f(b.summary || "");
    b.paras = (b.paras || []).filter(Boolean).map(f);
    b.quote = f(b.quote || "");
    b.cards = (b.cards || []).filter(Boolean).map(function (c) {
      return { icon: c.icon, kind: f(c.kind), title: f(c.title), text: f(c.text) };
    });
    if (b.list) b.list = b.list.map(function (x) { return { k: f(x.k), badge: f(x.badge), text: f(x.text) }; });
    if (b.steps) b.steps = b.steps.map(function (x) { return { n: x.n, range: f(x.range), text: f(x.text) }; });
    if (b.months) b.months = b.months.map(function (x) { var y = {}; for (var k in x) y[k] = f(x[k]); return y; });
    if (b.daeunList) b.daeunList = b.daeunList.map(function (x) { var y = {}; for (var k in x) y[k] = f(x[k]); return y; });
    return b;
  }
  function plainTag(t) { return String(t || "").replace(/^[^·]*·\s*/, "").trim(); }
  /* 월운 한 줄 조언 · 신호등 */
  function monthAdvice(x) {
    var t;
    if (x.rel === "충") t = "자리와 관계가 흔들리는 달 — 이사·이직·계약을 여기에 맞추면 오히려 흐름이 열려요.";
    else if (x.rel === "합" && (x.sip === "정관" || x.sip === "편관")) t = "계약·시험에 좋은 달 — 미뤄 둔 서류를 끝내기 좋아요.";
    else if (x.rel === "합") t = "사람이 들어오는 달 — 소개·면접·약속을 미루지 마세요.";
    else if (x.dohwa) t = "인연과 노출의 달 — 만남의 자리를 한 번 만들어 보세요.";
    else t = MONTH_ADVICE[x.sip] || "";
    return t.indexOf(" — ") >= 0 ? t.split(" — ").slice(1).join(" — ") : t;
  }
  function monthLight(x) {
    if (x.rel === "충" || x.sip === "겁재" || (x.sip === "편관" && x.rel !== "합")) return "red";
    if (["정재", "정관", "식신", "정인"].indexOf(x.sip) >= 0) return "green";
    return "amber";
  }
  var LIGHT_KO = { green: "좋은 달", amber: "무난한 달", red: "조심할 달" };

  /* ================= 13. 기본 계산 확장 ================= */
  function enhance(base, opt) {
    opt = opt || {};
    var p = base.pillars, dm = p.day.stem;
    base.sinsal = sinsalAll(p, dm);
    base.strength = strength(base);
    base.yongsin = base.strength;
    base.johu = johu(dm, p.month.branch);
    base.climate = climateOf(base);
    base.months = monthRows(base, 2026, 12, 13);
    base.daeunRows = daeunRows(base);
    base.acts = analyze(base);
    base.jijang = {}; base.unsung = {};
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (p[k]) { base.jijang[k] = jijanggan(p[k].branch); base.unsung[k] = unsung(dm, p[k].branch); }
    });
    base.year2027 = { stem: mod(2027 - 4, 10), branch: mod(2027 - 4, 12) };
    if (opt.partner) base.compat = compat(base, opt.partner);
    return base;
  }

  /* ================= 14. 장 본문 (쉬운 말) ================= */
  function buildChapters(r, product, ctx) {
    ctx = ctx || {};
    var m = masterOf(r);
    var p = r.pillars, el = r.elements, st = r.strength, ys = r.yongsin;
    var dm = p.day.stem, dmEl = STEM_EL[dm];
    var jh = johu(dm, p.month.branch);
    var cl = climateOf(r);
    var acts = analyze(r);
    var months = r.months || [];
    var daeuns = daeunRows(r);
    var out = [];

    var cur = r.currentDaeun;
    var curRow = null;
    daeuns.forEach(function (x) { if (x.now) curRow = x; });
    var nextRow = null;
    if (curRow) daeuns.forEach(function (x) { if (x.fromYear > curRow.fromYear && (!nextRow || x.fromYear < nextRow.fromYear)) nextRow = x; });
    var sc = r.sipseong.count, top = r.sipseong.top;
    var marks = months.filter(function (x) { return x.mark; });
    var y2027 = { s: mod(2027 - 4, 10), b: mod(2027 - 4, 12) };
    var sip2027 = W.sipsungOf(dm, y2027.s);

    var R = {
      /* ---------- 1. 원국 ---------- */
      wonguk: function () {
        var season = seasonOf(p.month.branch);
        var unsDay = unsung(dm, p.day.branch);
        var unsList = ["year", "month", "day", "hour"].filter(function (k) { return p[k]; }).map(function (k) {
          return pillarName(k) + " " + KO_BRANCH[p[k].branch] + " — " + unsung(dm, p[k].branch);
        }).join(" · ");
        var salNames = (r.sinsal || []).map(function (s) { return s.name; });
        var salText = salNames.length
          ? salNames.map(function (n) { return n + "(" + (SINSAL_PLAIN[n] || "") + ")"; }).join(", ")
          : "두드러진 신살은 없어요";
        var jjDay = jijanggan(p.day.branch).map(function (j) { return KO_STEM[j.idx] + "(" + j.role + ")"; }).join(" · ");
        var hourText = p.hour
          ? ganji(p.hour.stem, p.hour.branch) + "시"
          : "시각을 적지 않으셔서 시주를 비우고 세 기둥으로 읽었어요";
        return {
          summary: "년 " + ganji(p.year.stem, p.year.branch) + " · 월 " + ganji(p.month.stem, p.month.branch) +
            " · 일 " + ganji(p.day.stem, p.day.branch) + (p.hour ? " · 시 " + ganji(p.hour.stem, p.hour.branch) : "") +
            " — " + season.s + "의 기운이 배경에 깔린 사주예요.",
          paras: [
            "여덟 글자는 네 칸으로 나뉘어요. 태어난 해(년주), 달(월주), 날(일주), 시각(시주)이고, 칸마다 인생의 다른 자리를 맡아요.",
            "년주는 어릴 때와 바깥 환경, 월주는 사회와 부모, 일주는 **나와 배우자**, 시주는 말년과 결과예요. 그래서 같은 글자라도 어느 칸에 있느냐에 따라 하는 일이 달라져요.",
            "가운데 일주 위쪽 글자인 **" + STEM[dm] + "(" + KO_STEM[dm] + ")**" + (hasBatchim(KO_STEM[dm]) ? "이" : "가") + " 곧 '나'예요. 한마디로 **" + m.title + "** — " + m.desc.split(". ")[0] + ".",
            "지지 속에는 글자가 두세 개씩 숨어 있어요(지장간). 일지 " + KO_BRANCH[p.day.branch] + "에는 " + jjDay + (hasBatchim(jjDay) ? "이" : "가") + " 들어 있어요. 겉으로 보이는 글자보다 이 숨은 글자가 속마음과 가까운 사람을 대하는 방식을 더 많이 만들어요.",
            "일지 " + KO_BRANCH[p.day.branch] + "은 열두 자리 중 '" + unsDay + "' — " + (UNSUNG_PLAIN[unsDay] || "") + "이고, 평생 되돌아오는 자리예요. 네 기둥의 열두 자리는 아래 표에서 한 줄로 볼 수 있어요.",
            "기운에 붙은 별(신살)은 " + salText + "."
          ],
          cards: [
            card("💚", "강점", "드러내는 힘이 있어요", m.title + " — " + (m.strength || "")),
            card("⚠️", "조심", "같은 실수를 반복할 때", (r.sinsal || []).length
              ? salNames.join("·") + (hasBatchim(salNames[salNames.length - 1] || "") ? "은" : "는") + " 나쁜 별이 아니라 '반복되는 습관'이에요. 같은 자리에서 넘어질 때 이 별이 커져요."
              : "눈에 띄는 별은 없지만, 강한 기운이 과해지는 때가 조심할 지점이에요."),
            card("💡", "해볼 것", "표를 한 번만 천천히", "바로 아래 원국표에서 내 일주(나)와 숨은 글자(지장간)를 먼저 찾아보세요. 나머지는 그다음에 읽어도 늦지 않아요.")
          ],
          quote: "여덟 글자는 명령이 아니라 지도예요. 지도는 길을 보여 주지만, 걷는 건 그대 몫이에요."
        };
      },

      /* ---------- 2. 일간 ---------- */
      ilgan: function () {
        var unsDay = unsung(dm, p.day.branch);
        var season = seasonOf(p.month.branch);
        var same = season.e === dmEl;
        return {
          summary: "한마디로 — **" + m.title + "**. " + (m.strength || "자기 결이 또렷한 사람이에요."),
          paras: [
            m.desc,
            "이 그릇의 강점은 이래요. " + (m.strength || ""),
            "그림자는 이래요. " + (m.shadow || ""),
            "여기에 일지 " + KO_BRANCH[p.day.branch] + "(" + unsDay + ")" + (hasBatchim(unsDay) ? "이" : "가") + " 겹쳐요. " + (UNSUNG_PLAIN[unsDay] || "") + "라서, " +
              (unsDay === "묘" ? "겉으로 드러내기보다 안에 쌓아 두는 힘이 있어요. 느려 보여도 쌓인 것은 한 번에 값이 돼요."
                : unsDay === "제왕" ? "힘이 센 만큼 주변을 누르기 쉬워요. 한 번씩 '지금 내가 세게 말했나'를 확인해 보세요."
                  : unsDay === "건록" ? "내 몫이 분명할 때 안정돼요. 공동의 성과에서는 몫을 먼저 정해 두세요."
                    : UNSUNG_DEEP[unsDay] || ""),
            "태어난 계절은 " + season.s + " — " + EL_SHORT[season.e] + "의 기운이 배경에 깔린 때예요. " +
              (same ? "일간과 같은 계절이라 자기 결이 자연스럽게 자라요. 다만 같은 기운이 겹치면 과열되기 쉬우니 속도를 늦춰 주는 사람이 곁에 있으면 좋아요."
                : "일간과 다른 계절이라 그 기운을 밖에서 얻어요. 그래서 어떤 자리에 놓이느냐가 결과를 크게 바꿔요."),
            "이 그릇이 값이 되는 자리는 " + (m.work || "") + " 무엇을 하든 **사람 앞에 보이는 일**에서 힘이 나요."
          ],
          cards: [
            card("💚", "강점", m.key + "의 힘", (m.strength || "")),
            card("⚠️", "그림자", "여기서 자주 미끄러져요", (m.shadow || "")),
            card("💡", "해볼 것", "오늘 한 문장", (m.advice || "") + " 말로 꺼내는 연습이 이 그릇을 가장 빨리 자라게 해요.")
          ],
          quote: m.advice
        };
      },

      /* ---------- 3. 오행 ---------- */
      ohaeng: function () {
        var cnt = el.counts;
        var strongest = el.strongest, weakest = el.weakest;
        var countsText = [0, 1, 2, 3, 4].map(function (i) { return EL_SHORT[i] + " " + cnt[i]; }).join(" · ");
        return {
          summary: countsText + " — " + josa(EL_SHORT[strongest], "i") + " 가장 두껍고, " + josa(EL_SHORT[weakest], "i") + " 가장 얇아요.",
          paras: [
            "여덟 글자를 다섯 기운으로 나눠 세면 " + countsText + "개예요. 많은 기운은 그 사람이 자주 쓰는 힘이고, 적은 기운은 스스로 채워야 하는 자리예요.",
            "이 사주는 **" + EL_SHORT[strongest] + "이 가장 두터워요**. " + W.EL_TEXT[strongest].theme + " 쪽으로 자연스럽게 힘이 실려요. " + W.EL_TEXT[strongest].good,
            "반대로 **" + josa(EL_SHORT[weakest], "eun") + " 얇아요**. " + W.EL_TEXT[weakest].lack + " 이건 약점이 아니라 '채우는 방향'이에요.",
            "일간을 돕는 기운과 쓰는 기운의 무게를 재면 " + Math.round(st.support) + " 대 " + Math.round(st.use) + " — 비율로 " + st.ratio + "% 대 " + (100 - st.ratio) + "%예요. 그래서 이 사주는 **" + st.grade + "**으로 봐요. " +
              (st.grade === "신강" ? "배터리가 넉넉한 대신, 쓰지 않으면 안에서 열이 돌아요. 밖으로 쓰는 일이 곧 건강이에요."
                : st.grade === "신약" ? "배터리가 크지 않은 대신, 충전을 잘하면 오래 가요. 잠·식사·사람이 곧 연료예요."
                  : "균형이 잡힌 대신, 스스로 방향을 정하지 않으면 남의 판에서 살게 돼요."),
            "그래서 필요한 기운(용신)은 **" + EL_PLAIN[ys.yongsin] + "**, 도와주는 기운(희신)은 " + EL_PLAIN[ys.huisin] + "이에요. 반대로 과해지면 먼저 흔들리는 기운(기신)은 " + EL_PLAIN[ys.gisin] + "이고요.",
            "온도는 " + cl.temp + ", 습도는 " + cl.humid + "이에요. " + cl.note
          ],
          cards: [
            card("💚", "강점", EL_SHORT[strongest] + "의 힘", W.EL_TEXT[strongest].theme + " — 이 기운을 쓰는 자리에서 사람들이 나를 찾아요."),
            card("⚠️", "조심", josa(EL_SHORT[weakest], "i") + " 비는 순간", W.EL_TEXT[weakest].lack),
            card("💡", "해볼 것", EL_SHORT[weakest] + " 채우기 3가지", EL_FILL[weakest].split(", ").map(function (t, i) { return ["① ", "② ", "③ "][i] + t; }).join("  ") + " — 셋 중 하나만 90일 지켜 보세요.")
          ],
          quote: "부족한 기운은 약점이 아니라 방향이에요. 채우는 사람에게 그 기운이 들어와요."
        };
      },

      /* ---------- 4. 조후 ---------- */
      johu: function () {
        var need = jh.need || [];
        var parts = need.map(function (han) {
          var idx = stemIdx(han), sip = W.sipsungOf(dm, idx), pr = presenceOf(r, han);
          var where = pr.exposed.length ? "여덟 글자에 떠 있어요" : (pr.hidden.length ? "숨은 글자로만 있어요" : "여덟 글자에 없어요");
          return { han: STEM[idx], ko: KO_STEM[idx], mean: SIPSUNG_PLAIN[sip] || "", where: where, there: pr.count > 0 };
        });
        var first = need[0] ? stemIdx(need[0]) : ys.yongsin;
        var sameAsYong = need[0] && STEM_EL[first] === ys.yongsin;
        var needText = need.map(function (han) {
          var idx = stemIdx(han);
          return STEM[idx] + "(" + KO_STEM[idx] + "·" + EL_SHORT[STEM_EL[idx]] + ")";
        }).join(", ");
        return {
          summary: jh.climate.name.replace(/\(.*\)/, "") + "에 태어난 " + STEM[dm] + " — 필요한 건 **" +
            (parts[0] ? josa(parts[0].ko, "i") + " 장작, " : "") + (parts[1] ? parts[1].ko + "이 물" : "") + "**이에요.",
          paras: [
            "태어난 달이 **" + jh.climate.name + "** 이에요. " + jh.climate.c + "라, 주변의 온도와 습도가 지금의 나를 만들었어요.",
            "그래서 이 사주에 필요한 글자는 " + needText + "예요. 옛 조후표는 이 상황을 ‘" + (jh.reason || "").replace(/[.]$/, "").replace(/습니다$/, "는다").replace(/입니다$/, "이다") + "’라고 적었어요. 쉽게 말하면, 장작을 넣어 불을 살리고 물로 열을 식히라는 뜻이에요.",
            parts.length > 1
              ? "**" + parts[0].ko + "(나무)**는 새로 시작하고 키우는 쪽 — 불이 계속 타도록 장작을 넣는 역할이에요. **" + parts[1].ko + "(물)**은 흐르고 씻는 쪽 — 타는 불을 식혀 주는 역할이고요."
              : "이 달에는 " + (parts[0] ? parts[0].ko : "") + " 하나만 있어도 숨이 쉬어져요.",
            "내 여덟 글자를 확인해 보면 이래요. " + parts.map(function (x) { return x.han + "(" + x.ko + ")" + (hasBatchim(x.ko) ? "은" : "는") + " " + x.where; }).join(". ") + ". " +
              (parts[0] && !parts[0].there
                ? "그래서 **" + parts[0].ko + "을 일상에서 일부러 꺼내 써야 해요.** 새로 배우고, 계획을 세우고, 뭔가를 키우는 일이 이 사주의 충전기예요."
                : parts[0] && parts[0].there
                  ? "이미 절반은 갖고 태어났어요. 그 글자가 가리키는 방식(" + parts[0].mean + ")" + (hasBatchim(parts[0].mean) ? "을" : "를") + " 일에서 쓰면 오래 갑니다."
                  : ""),
            "억부로 잡은 필요한 기운은 " + EL_SHORT[ys.yongsin] + ", 계절이 요구하는 글자는 " + ieyo(need[0] ? EL_SHORT[STEM_EL[first]] : "") + ". " +
              (sameAsYong ? "둘이 같은 방향이라, 버는 방식과 회복하는 방식이 하나예요. 그 기운을 쓰는 일이 곧 개운이에요."
                : "둘이 달라요. 그래서 '버는 방식(" + EL_SHORT[ys.yongsin] + ")'과 '회복하는 방식(" + (need[0] ? EL_SHORT[STEM_EL[first]] : "") + ")'이 따로 있어요. 일에서는 앞의 것을, 쉼에서는 뒤의 것을 쓰세요."),
            "참고로 계절 처방(조후)은 유파마다 보조 글자가 조금씩 달라요. 이 리포트는 궁통보감 표를 기준으로 하고, 세력(억부)과 함께 읽어요."
          ],
          cards: [
            card("💚", "강점", "이미 가진 처방", (parts[0] && parts[0].there ? parts[0].ko + "을 갖고 태어났어요. " : "") + "필요한 기운을 알고 있다는 것만으로 절반은 해결돼요."),
            card("⚠️", "조심", "열만 올리고 물 없이 달리기", "불은 물 없이 오래 못 타요. 일정을 꽉 채우고 쉼을 뒤로 미루면 먼저 몸이 신호를 보내요."),
            card("💡", "해볼 것", "장작 하나 넣기", "이번 주에 새로 배우는 것 하나, 또는 계획 하나를 종이에 적어 보세요. 그게 " + (need[0] ? parts[0].ko : "필요한 기운") + "을 채우는 가장 쉬운 방법이에요.")
          ],
          quote: "같은 나무도 겨울에 태어났으면 불이 먼저고, 여름에 태어났으면 물이 먼저예요."
        };
      },

      /* ---------- 5. 합충 ---------- */
      hapchung: function () {
        var natal = acts.natal.slice(0, 5).map(function (it) { return withPalaces(r, it, ""); });
        var list = natal.map(function (x) {
          var kind = x.label.split(" ")[0];
          return {
            k: x.where || "", badge: KIND_PLAIN[kind] || kind,
            text: (KIND_TEXT[kind] || x.meaning) + (x.event ? " 실제로는 " + x.event + " 같은 일로 나타나요." : "")
          };
        });
        var withD = cur ? against(r, cur.stem, cur.branch, "지금 대운") : [];
        var w26 = against(r, mod(2026 - 4, 10), mod(2026 - 4, 12), "2026년");
        var w27 = against(r, mod(2027 - 4, 10), mod(2027 - 4, 12), "2027년");
        function brief(arr) {
          return arr.slice(0, 2).map(function (x) { return x.short.replace("원국 ", "") + " — " + x.meaning; }).join(" / ");
        }
        return {
          summary: list.length
            ? "여덟 글자 안에서 서로 붙거나 부딪히는 자리가 " + acts.natal.length + "곳. " + (withD.length ? "지금 대운이 원국에 닿는 곳은 " + withD.length + "곳이에요." : "지금 대운은 조용한 편이에요.")
            : "여덟 글자가 서로 크게 부딪히지 않는 드문 구조예요 — 큰 변동보다 완만한 흐름이 이어져요.",
          paras: [
            "여덟 글자는 서로 붙기도 하고(합) 부딪히기도 해요(충). 붙으면 사람과 일이 이어지고, 부딪히면 자리가 바뀌어요.",
            "중요한 건 **부딪힘이 나쁜 게 아니라 '움직임'**이라는 점이에요. 준비된 사람에게는 이동이 기회가 되고, 준비 없는 사람에게는 사고가 돼요.",
            list.length ? "이 사주에서 눈에 띄는 자리는 아래에 정리했어요. 어느 칸에서 생기는 일인지가 중요해요 — 월주면 직장, 일주면 가까운 사람이에요." : "이 사주는 여덟 글자가 서로 부딪히지 않아요. 그래서 큰 사건보다 스스로 움직여야 변화가 생기는 편이에요.",
            cur
              ? "지금 대운 " + josa(ganji(cur.stem, cur.branch), "eun") + " 원국의 " + withD.length + "곳에 닿아요. " +
                (withD.length ? "그 자리의 일은 한 해로 끝나지 않고 10년에 걸쳐 길게 이어져요." : "지금은 배경이 조용한 대신, 내가 움직여야 변화가 생겨요.")
              : "아직 첫 대운 전이라, 배경보다 내 선택이 더 크게 작용하는 때예요.",
            "2026년 병오년은 " + (w26.length ? "원국과 " + w26.length + "곳에서 맞물려 바쁜 해" : "원국과 직접 부딪히지 않아 바깥일로 바쁜 해") +
              ", 2027년 정미년은 " + (w27.length ? "원국과 " + w27.length + "곳에서 맞물리는 해" : "원국과 직접 부딪히지 않아 준비와 정리에 맞는 해") + "예요."
          ],
          list: list,
          cards: [
            card("💚", "강점", "붙는 자리에서 오는 복", "합이 있는 자리에는 사람과 일이 따라와요. 인연이 끊기지 않는 게 이 사주의 재산이에요."),
            card("⚠️", "조심", "부딪히는 자리의 말", "충·형이 있는 자리에서는 말의 속도가 빨라져요. 그 자리 사람과는 한 박자 늦게 말해 보세요."),
            card("💡", "해볼 것", "문서와 마감", "형·파·해는 같은 실수를 반복할 때 커져요. 약속을 적고 마감을 지키는 것만으로 절반이 막혀요.")
          ],
          quote: "충은 나쁜 것이 아니라 움직이는 것이에요. 준비된 사람에게는 이동이 기회가 돼요."
        };
      },

      /* ---------- 6. 십성 ---------- */
      sipseong: function () {
        var all = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
        var absent = all.filter(function (k) { return !sc[k]; });
        var lines = all.filter(function (k) { return sc[k]; }).map(function (k) { return k + " " + sc[k]; }).join(", ");
        var main = top[0], second = top[1];
        var d1 = SIPSUNG_DEEP[main] || {}, d2 = SIPSUNG_DEEP[second] || {};
        var glossary = all.map(function (k) {
          return { k: k, text: SIPSUNG_PLAIN[k] + (sc[k] ? " · " + sc[k] + "개" : "") };
        });
        return {
          summary: "겉으로 드러난 힘은 **" + top.slice(0, 3).join("·") + "** — 그중 '" + SIPSUNG_PLAIN[main] + "'가 중심이에요.",
          paras: [
            "십성은 여덟 글자가 삶에서 어떤 역할로 쓰이는지 열 가지로 이름 붙인 거예요. 어렵게 들리지만, 한 줄로 줄이면 아래 사전과 같아요.",
            "이 사주에서 가장 두터운 힘은 **" + main + "(" + SIPSUNG_PLAIN[main] + ")** 이에요. " + (d1.self || ""),
            second ? "그 뒤를 받치는 건 **" + second + "(" + SIPSUNG_PLAIN[second] + ")** 이에요. " + (d2.self || "") : "",
            (d1.work ? "일에서는 " + d1.work : "") + (d1.money ? " 돈에서는 " + d1.money : ""),
            "그림자는 " + (d1.shadow || "") + " 그래서 " + (d1.grow || ""),
            absent.length
              ? "반대로 " + absent.join("·") + "은 겉으로 드러나지 않았어요. 없는 게 아니라 앞에 나서지 않는 것이라, 필요할 때 사람이나 환경을 통해 들어와요."
              : "열 가지가 모두 조금씩 있어요. 어느 하나에 몰리지 않은 사주라 역할을 바꿔 가며 살 수 있어요."
          ],
          list: glossary,
          cards: [
            card("💚", "강점", main + "의 힘", (d1.self || SIPSUNG_PLAIN[main])),
            card("⚠️", "조심", "그 힘이 과해질 때", (d1.shadow || "")),
            card("💡", "해볼 것", "한 가지만 바꾸기", (d1.grow || ""))
          ],
          quote: "힘은 많은 게 좋은 게 아니라, 쓰는 자리에 있는 게 좋아요."
        };
      },

      /* ---------- 7. 대운 ---------- */
      daewun: function () {
        var remain = curRow ? Math.max(0, curRow.toYear - r.thisYear) : 0;
        return {
          summary: curRow
            ? "지금은 **" + curRow.han + " 대운(" + curRow.fromAge + "~" + curRow.toAge + "세)** — '" + curRow.theme + "' 구간이에요. " + remain + "년 남았어요."
            : "첫 대운은 " + r.daeun.startAge + "세에 시작해요.",
          paras: [
            "대운은 10년마다 바뀌는 **인생의 배경 음악** 같아요. 같은 성격이라도 배경이 바뀌면 결과가 달라져요.",
            curRow
              ? "지금 구간은 " + curRow.han + " 대운, " + curRow.fromAge + "~" + curRow.toAge + "세(" + curRow.fromYear + "~" + curRow.toYear + ")예요. 주제는 '" + curRow.theme + "'. " + curRow.desc
              : "아직 첫 대운 전이에요. " + r.daeun.startAge + "세에 " + (r.daeun.list[0] ? ganji(r.daeun.list[0].stem, r.daeun.list[0].branch) : "") + " 대운이 열려요.",
            nextRow
              ? "다음은 **" + nextRow.han + " 대운(" + nextRow.fromAge + "세, " + nextRow.fromYear + "년부터)** — '" + nextRow.theme + "'. " + nextRow.desc
              : "지금 표에 적힌 구간이 마지막이에요.",
            nextRow ? "대운이 바뀌는 해는 이사·이직·관계 변화가 겹쳐요. 그 전후 1년은 큰 결정을 서두르지 말고, 6개월 전부터 다음 판을 준비하는 게 좋아요." : "",
            "지금 구간에서 심은 것이 다음 구간에서 결실이 돼요. 그래서 지금 10년의 마지막 2년은 '준비'에 쓰는 게 남는 장사예요."
          ],
          daeunList: daeuns,
          cards: [
            card("💚", "지금 10년", curRow ? curRow.theme : "시작 전", curRow ? curRow.desc : ""),
            card("⚠️", "조심", "대운이 바뀌는 해", "배경이 바뀌는 해에는 이사·이직·관계 변화가 겹쳐요. 준비 없이 옮기면 배경만 바뀌고 결과는 그대로예요."),
            card("💡", "해볼 것", "지금 구간의 마지막 2년", "다음 10년에 무엇을 심을지 지금 적어 두세요. 그 준비가 다음 구간의 첫 결실이 돼요.")
          ],
          quote: "운은 문이지 길이 아니에요. 문을 지나 어디로 갈지는 그대가 정해요."
        };
      },

      /* ---------- 8. 세운 ---------- */
      seun: function () {
        var s = y2027.s, b = y2027.b;
        var uns = unsung(dm, b), rel = relOf(b, p.day.branch);
        var yongHit = (BRANCH_EL[b] === ys.yongsin || STEM_EL[s] === ys.yongsin);
        var d1 = SIPSUNG_DEEP[sip2027] || {};
        var relText = rel === "합" ? "붙어요 — 사람과 자리가 함께 움직여요"
          : rel === "충" ? "부딪혀요 — 자리와 관계가 흔들려요"
            : rel === "same" ? "같은 글자예요 — 내 자리가 또렷해져요"
              : "직접 얽히지 않아요 — 바깥일로 바빠요";
        return {
          summary: "2027 정미년 — **" + sip2027 + "(" + SIPSUNG_PLAIN[sip2027] + ")**" + (hasBatchim(sip2027) ? "이" : "가") + " 들어오는 해예요. 크게 벌이기보다 준비가 값을 하는 해예요.",
          paras: [
            "2027년은 정미(丁未)년이에요. 정화는 촛불, 미토는 마른 땅 — 크게 타오르지 않고 **오래 비추는 불**이 흙 위에 앉은 해예요.",
            "그대의 일간 " + STEM[dm] + "에게 이 해는 " + sip2027 + "(" + SIPSUNG_PLAIN[sip2027] + ")" + (hasBatchim(SIPSUNG_PLAIN[sip2027]) ? "이" : "가") + " 들어오는 때예요. " + (d1.self || ""),
            "지지 " + bJ(b, "eun") + " 일지 " + bJ(p.day.branch, "gwa") + " " + relText + ". 열두 자리로는 " + uns + " — " + (UNSUNG_PLAIN[uns] || "") + "예요.",
            yongHit
              ? "게다가 이 해의 기운이 필요한 기운(" + EL_SHORT[ys.yongsin] + ")과 같은 결이라, 미뤄 둔 일을 꺼내기 좋아요. 다만 좋은 해일수록 결정을 많이 하지 말고 하나에 몰아야 남아요."
              : "이 해의 기운은 필요한 기운(" + EL_SHORT[ys.yongsin] + ")과 같은 결은 아니에요. 그래서 크게 벌이기보다 **준비와 정리**에 쓰면, 그 준비가 다음 해에 값을 해요.",
            "올해 남은 12월은 정리와 마감의 달이에요. 미완을 하나만 끝내 두면 2027년 1월의 문이 가벼워져요."
          ],
          cards: [
            card("💚", "강점", sip2027 + "의 해", (d1.self || "")),
            card("⚠️", "조심", "좋은 해의 함정", "좋은 해일수록 일을 많이 벌여요. 결정을 세 개 이상 동시에 하지 마세요."),
            card("💡", "해볼 것", "1월에 할 일", "연초에 큰 계약을 몰지 말고, 12월에 끝낸 일을 정리해 1월을 가볍게 시작하세요.")
          ],
          quote: "좋은 해는 기다리는 사람에게 오지 않아요. 준비한 사람에게만 좋은 해가 돼요."
        };
      },

      /* ---------- 9. 월운 ---------- */
      monthly: function () {
        var green = months.filter(function (x) { return monthLight(x) === "green"; });
        var red = months.filter(function (x) { return monthLight(x) === "red"; });
        var rows = months.map(function (x) {
          return {
            key: x.key, y: x.y, m: x.m, han: x.han, sip: x.sip, uns: x.uns, rel: x.rel,
            light: monthLight(x), lightKo: LIGHT_KO[monthLight(x)],
            title: x.mark ? x.mark : (MONTH_TITLE[x.sip] || SIPSUNG_PLAIN[x.sip]),
            advice: monthAdvice(x)
          };
        });
        var fmt = function (x) { return x.y + "년 " + x.m + "월"; };
        return {
          summary: "13개월 중 **좋은 달 " + green.length + "개, 조심할 달 " + red.length + "개**. 문턱은 " + (marks.length ? fmt(marks[0]) + "(" + marks[0].mark + ")" : "두드러지지 않는 편") + "이에요.",
          paras: [
            "아래 달력은 2026년 12월부터 2027년 12월까지 열세 달이에요. 달마다 기운이 다르고, 그 기운이 나에게 어떤 역할로 들어오는지가 달라요.",
            green.length ? "결정과 계약에 좋은 달은 " + green.slice(0, 4).map(fmt).join(", ") + "이에요. 서류와 돈이 함께 움직이는 달이라, 미뤄 둔 절차를 여기서 끝내면 좋아요." : "",
            red.length ? "속도를 늦출 달은 " + red.slice(0, 4).map(fmt).join(", ") + "이에요. 말과 지출이 함께 커지니, 이 달에 한 약속은 다음 달에 후회로 돌아오기 쉬워요." : "",
            "달을 고를 때는 '좋은 달'을 찾기보다 **손해가 적은 달**을 고르세요. 같은 결정도 어느 달에 하느냐에 따라 결과가 달라져요."
          ],
          months: rows,
          cards: [
            card("💚", "좋은 달", green.length ? green.slice(0, 3).map(fmt).join(" · ") : "두드러지지 않아요", "계약·시험·정리·저축에 유리해요."),
            card("⚠️", "조심할 달", red.length ? red.slice(0, 3).map(fmt).join(" · ") : "두드러지지 않아요", "큰 지출과 큰 약속을 피하고, 이미 한 일을 마무리하세요."),
            card("💡", "해볼 것", "달력에 세 개만 표시", "🟢 두 달과 🔴 한 달을 휴대폰 달력에 표시해 두면, 나머지는 저절로 굴러가요.")
          ],
          quote: "때를 아는 사람은 조급해하지 않아요. 준비한 사람만 그 문을 지나가요.",
          table: "monthly"
        };
      },

      /* ---------- 10. 직업 ---------- */
      work: function () {
        var d1 = SIPSUNG_DEEP[top[0]] || {};
        var domains = top.slice(0, 3).map(function (k) { return WORK_BY_SIP[k]; }).filter(Boolean).map(function (d) {
          var parts = d.split("—");
          return { name: (parts[0] || "").trim(), where: (parts[1] || "").trim() };
        });
        var hasYeokma = (r.sinsal || []).some(function (s) { return s.name === "역마"; });
        return {
          summary: domains[0]
            ? "이 사주가 힘을 내는 자리는 **" + domains[0].name + "** 쪽 — " + domains[0].where + "이에요."
            : "혼자 결정하는 몫이 있는 자리보다, 만들어서 보여 주는 자리에서 힘이 나요.",
          paras: [
            (m.work || "") + " 여기에 " + top.slice(0, 2).join("·") + "이 두터워서, " + (domains[0] ? domains[0].name + "(" + domains[0].where + ")" : "") + " 쪽이 특히 잘 맞아요.",
            (d1.work ? "가장 두터운 " + top[0] + "의 일 방식은 이래요. " + d1.work : ""),
            "환경은 " + (st.grade === "신강" ? "혼자 결정할 몫이 있는 곳" : "뒤에서 받쳐 주는 사람이 있는 곳") + "이 맞아요. " +
              (el.counts[2] >= 2 ? "흙 기운이 두터워 조직의 틀 안에서도 오래 버텨요." : "흙 기운이 얇아, 규칙만 있고 변화가 없는 곳에서는 빨리 지쳐요."),
            (sc["정관"] || sc["편관"])
              ? "관성(규칙·책임)이 있어 조직·자격·직책이 어울려요. " + ((sc["편관"] || 0) > (sc["정관"] || 0) ? "다만 편관이 더 두터워, 압박이 센 자리에서 힘을 쓰되 오래 머물면 몸이 상해요." : "정관이 두터워, 규칙이 분명한 곳에서 인정을 받아요.")
              : "관성이 겉으로 드러나지 않아, 서열보다 자기 이름으로 하는 일이 편해요. 직함보다 결과물로 평가받는 자리를 고르세요.",
            hasYeokma
              ? "역마가 있어 이동·출장·현장이 있는 일이 오히려 리듬을 맞춰요. 한자리에 묶어 두는 직무는 피하세요."
              : "역마가 두드러지지 않아 한자리에서 깊어지는 일이 맞아요. 잦은 이동이 있는 일은 피로가 오래 남아요.",
            "피해야 할 자리는 **성과가 보이지 않는 반복 업무**예요. " + (m.key || "") + "의 힘을 쓰지 못하면 같은 일을 해도 두 배로 피곤해져요."
          ],
          cards: [
            card("💚", "잘 맞는 자리", domains[0] ? domains[0].name : "만들어서 보여 주는 일", domains[0] ? domains[0].where : ""),
            card("⚠️", "피할 자리", "반복만 있는 업무", "성과가 보이지 않으면 이 사주는 빨리 지쳐요. 같은 일이어도 결과를 눈으로 볼 수 있게 만들어 보세요."),
            card("💡", "해볼 것", "포트폴리오 3개", "지금 잘하는 것을 세 개만 골라 남에게 보여 줄 형태로 만들어 두세요. 재능은 보일 때 직업이 돼요.")
          ],
          quote: "잘하는 일이 아니라, 오래 견딜 수 있는 일을 골라야 그 일이 값을 만들어요."
        };
      },

      /* ---------- 11. 재물 ---------- */
      money: function () {
        var jae = (sc["편재"] || 0) + (sc["정재"] || 0);
        var leak = [
          EL_SHORT[el.strongest] + "의 소비 — " + W.EL_TEXT[el.strongest].theme + " 쪽으로 마음이 쏠려 계획에 없던 지출이 생겨요.",
          (el.counts[0] >= 2 ? "사람을 위한 지출 — 나무 기운이 강해 관계를 넓히는 데 쓰는 돈이 많아요." : "관계 유지비 — 인연에 쓰는 돈은 손해가 아니지만, 경계를 정하지 않으면 조용히 커져요."),
          EL_SHORT[el.weakest] + "의 부재 — " + W.EL_TEXT[el.weakest].lack
        ];
        var jaeText = jae > 0
          ? "겉으로 드러난 재물의 힘은 " + jae + "개예요. " + (sc["편재"] ? "편재는 판을 키워 크게 버는 결, " : "") + (sc["정재"] ? "정재는 새지 않게 쌓는 결이에요. " : "")
          : "겉으로 드러난 재물의 힘은 뚜렷하지 않아요. 돈이 없다는 뜻이 아니라, **돈이 일과 사람을 통해 들어오는 구조**라는 뜻이에요. 직접 쫓을수록 멀어지고, 잘하는 일을 깊게 할수록 따라와요.";
        return {
          summary: jae > 0 ? "재물의 힘 " + jae + "개 — 버는 방식은 분명하고, 문제는 **새는 곳 세 군데**예요." : "큰돈을 쫓는 구조가 아니라, **잘하는 일이 돈이 되는 구조**예요.",
          paras: [
            jaeText,
            (m.money || ""),
            "돈이 새는 곳은 셋이에요. " + leak.map(function (t, i) { return "(" + (i + 1) + ") " + t; }).join(" "),
            (st.grade === "신강"
              ? "재물을 지키는 힘은 있어요. 새는 건 관리가 아니라 **결정의 속도** 때문이에요. 큰 결정 앞에 하루를 두는 것만으로 새는 돈이 줄어요."
              : "재물을 지키는 힘은 얇아요. 버는 힘보다 지키는 장치가 먼저예요. 자동이체·한도·분리 통장처럼 기계가 막아 주는 구조를 만드세요."),
            "빌려주기와 보증은 이 사주에서 특히 조심할 자리예요. " + (sc["겁재"] ? "겁재가 있어 사람과 돈이 함께 흔들리는 달이 있어요. 그 달에 한 약속은 돌아오지 않을 수 있으니, 문서 없는 돈은 나가게 하지 마세요." : "관계에서 오는 부탁은 거절이 어려워요. 금액을 정해 두고 그 이상은 문서로 남기세요."),
            "돈이 움직이는 달은 " + ((months || []).filter(function (x) { return x.sip === "정재" || x.sip === "편재"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; }).join(", ") || "재물의 힘이 도는 달") + "이에요. 이 달에 회수와 정리를 하면 나머지 달이 편해져요."
          ],
          cards: [
            card("💚", "강점", "버는 힘", jae > 0 ? "재물의 결이 분명해요. 어디서 돈이 들어오는지 알고 있어요." : "돈이 사람과 일을 따라와요. 쫓지 않아도 잘하는 일에서 들어와요."),
            card("⚠️", "조심", "새는 곳 3", leak.map(function (t) { return t.split(" — ")[0]; }).join(" · ")),
            card("💡", "해볼 것", "기계로 막기", "분리 통장 하나, 카드 한도 하나, 자동이체 하나. 의지보다 장치가 오래가요.")
          ],
          quote: "버는 힘은 재능이고, 남기는 힘은 습관이에요."
        };
      },

      /* ---------- 12. 인연 ---------- */
      love: function () {
        var spouseBr = p.day.branch, sEl = BRANCH_EL[spouseBr];
        var dohwa = (r.sinsal || []).some(function (s) { return s.name === "도화"; });
        var hapMonths = months.filter(function (x) { return x.rel === "합"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var dohwaMonths = months.filter(function (x) { return x.dohwa; }).slice(0, 2).map(function (x) { return x.y + "년 " + x.m + "월"; });
        return {
          summary: "일지 " + KO_BRANCH[spouseBr] + "(" + EL_SHORT[sEl] + ") — 곁에 두고 싶은 사람은 **" + (sEl === 2 ? "약속을 지키고 현실을 챙기는" : sEl === 3 ? "기준이 분명하고 정리하는" : sEl === 0 ? "새로 시작하는" : sEl === 1 ? "밝게 표현하는" : "생각이 깊은") + " 사람**이에요.",
          paras: [
            "일지 " + KO_BRANCH[spouseBr] + "은 배우자 자리예요. 평생 옆에 두고 싶어 하는 사람의 결을 여기서 봐요. 이 사주는 " + EL_SHORT[sEl] + "의 기운을 삶의 방식으로 삼는 사람에게서 안정을 느껴요.",
            "그런데 실제로 마음을 흔드는 사람은 조금 달라요. " + josa(EL_SHORT[el.weakest], "i") + " 얇은 사주는 그 기운을 가진 사람에게 무의식적으로 끌려요. 그래서 **'편한 사람'과 '끌리는 사람'이 자주 갈라져요.**",
            (m.love || ""),
            dohwa ? "도화가 있어 사람을 끄는 힘이 커요. 다만 도화는 인연의 '수'를 늘리는 힘이지 '질'을 보장하지 않아요. 고르는 기준을 먼저 세우세요."
              : "신살로는 도화가 두드러지지 않아요. 인연이 화려하게 들어오기보다 한 사람에게 오래 머무는 쪽이에요.",
            "결혼으로 이어지는 조건은 두 가지예요. 하나는 일지가 붙는 해를 지나가는 것, 다른 하나는 그대가 " + EL_SHORT[el.weakest] + "을 스스로 채우는 것이에요. " +
              (hapMonths.length ? "이 기간에는 " + hapMonths.join(", ") + "이 일지와 붙는 달이에요." : "이 기간에는 일지와 붙는 달이 뚜렷하지 않아요.") +
              (dohwaMonths.length ? " " + dohwaMonths.join(", ") + "은 사람을 만날 자리가 생기는 달이니 약속을 미루지 마세요." : ""),
            "그리고 하나 더. 이 사주는 " + (st.grade === "신강" ? "스스로 서는 힘이 세서, 상대가 없어도 삶이 무너지지 않아요. 그래서 '있으면 좋은 사람'과 '없으면 안 되는 사람'을 구분해 보세요." : "혼자서 중심을 잡기 어려운 편이라, 사람에게 기대는 만큼 실망도 커요. 기대를 나눠 가질 사람 셋을 먼저 만드세요.")
          ],
          cards: [
            card("💚", "강점", "오래 가는 쪽", "한 사람에게 오래 머무는 결이에요. 화려하진 않아도 깊어져요."),
            card("⚠️", "조심", "편한 사람과 끌리는 사람", "이 둘이 다르게 느껴지는 건 " + josa(EL_SHORT[el.weakest], "i") + " 얇아서예요. 끌림만 따라가면 같은 자리에서 멈춰요."),
            card("💡", "해볼 것", "기준 세 줄", "고르는 기준을 세 줄로 적어 보세요. 만남의 자리에서 흔들리지 않는 건 기준뿐이에요.")
          ],
          quote: "끌림은 약한 기운이 부르는 소리이고, 오래가는 인연은 일지가 데려오는 사람이에요."
        };
      },

      /* ---------- 13. 건강 ---------- */
      health: function () {
        var organ = ["간과 눈, 힘줄", "심장과 혈관, 잠", "위와 비장, 소화", "폐와 피부, 호흡", "신장과 허리, 수분"];
        var strong = el.strongest, weak = el.weakest;
        var season = seasonOf(p.month.branch);
        return {
          summary: "흙이 두텁고 나무가 얇아 — **소화와 허리, 그리고 '쉬는 시간'**이 숙제예요.",
          paras: [
            "명리에서 오행은 몸의 리듬과 대응해 읽어요. 이 사주는 " + josa(EL_SHORT[strong], "i") + " 두터워 " + organ[strong] + " 쪽에 부담이 쌓이기 쉽고, " + josa(EL_SHORT[weak], "i") + " 얇아 " + organ[weak] + " 쪽이 먼저 지쳐요. 이건 진단이 아니라 생활의 경향이에요.",
            "가장 조심할 때는 " + josa(EL_SHORT[strong], "i") + " 세운에서 겹치는 달이에요. 그 달에는 잠과 식사 시간을 30분이라도 앞당겨 두면 덜 무너져요.",
            "몸을 쓰는 방식은 " + (st.grade === "신강" ? "강도를 높이기보다 회복을 먼저 정하는 쪽" : "무리한 강도보다 짧고 자주 하는 쪽") + "이 맞아요. " + EL_SHORT[ys.yongsin] + "의 활동 — " +
              (ys.yongsin === 0 ? "걷기·스트레칭처럼 몸을 펴는 일" : ys.yongsin === 1 ? "햇빛을 보고 사람을 만나는 일" : ys.yongsin === 2 ? "규칙적인 식사와 같은 시간의 생활" : ys.yongsin === 3 ? "정리하고 버리는 일" : "혼자 조용히 쉬는 시간") + "이 회복을 도와요.",
            "계절 리듬은 태어난 " + season.s + "의 결을 따르세요. " + (season.e === 1 ? "여름생은 열이 오르는 오후를 피해 아침에 몸을 쓰고," : season.e === 4 ? "겨울생은 해가 짧은 때 컨디션이 처지니 아침 햇빛을 먼저 쬐고," : season.e === 0 ? "봄생은 시작이 많은 대신 마무리에서 지치니 저녁을 비워 두고," : "가을생은 건조해지는 때 호흡과 수분을 먼저 챙기고") + " 잠은 같은 시각에 드세요."
          ],
          cards: [
            card("💚", "강점", "버티는 힘", josa(EL_SHORT[strong], "i") + " 두터워 쉽게 무너지지 않아요. 대신 신호가 늦게 와요."),
            card("⚠️", "조심", organ[weak], josa(EL_SHORT[weak], "i") + " 얇아 " + organ[weak] + "이 먼저 지쳐요. 반복되는 신호가 있으면 병원이 먼저예요."),
            card("💡", "해볼 것", "잠 30분 앞당기기", "사주가 말하는 몸의 숙제는 결국 '회복의 시간을 먼저 정하는 일'이에요.")
          ],
          quote: "몸은 여덟 글자의 숙제를 가장 먼저 알려 주는 곳이에요."
        };
      },

      /* ---------- 14. 처방 ---------- */
      chejung: function () {
        var colorByEl = ["초록·청록", "붉은·주황", "노랑·베이지", "흰색·은색", "검정·남색"];
        var dirByEl = ["동쪽", "남쪽", "중앙·사방", "서쪽", "북쪽"];
        var actByEl = ["새로운 것을 배우고 시작하기", "사람을 만나고 드러내기", "규칙을 정하고 지키기", "정리하고 끊어 내기", "혼자 생각하고 쉬기"];
        var y = ys.yongsin;
        var firstMark = marks[0];
        var gisinMonths = months.filter(function (x) { return BRANCH_EL[x.branch] === ys.gisin || STEM_EL[x.stem] === ys.gisin; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var gisinKey = {};
        gisinMonths.forEach(function (k) { gisinKey[k] = 1; });
        var goodMonths = months.filter(function (x) {
          var k = x.y + "년 " + x.m + "월";
          return monthLight(x) === "green" && !gisinKey[k];
        }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var paras = [
          "개운은 큰 부적이 아니라 작은 반복이에요. 이 사주에 필요한 기운은 " + EL_PLAIN[y] + ", 계절이 요구하는 글자는 " + jh.needKo.join("·") + "예요.",
          "색은 " + colorByEl[y] + ", 방향은 " + dirByEl[y] + ", 활동은 " + actByEl[y] + " — 눈에 보이는 곳에 하나씩만 두세요. 한꺼번에 다 하려고 하면 오래 못 가요.",
          "사람으로 보면, " + EL_SHORT[y] + "의 결을 가진 사람 — " + (y === 0 ? "시작을 잘하는" : y === 1 ? "표현이 밝은" : y === 2 ? "약속을 지키는" : y === 3 ? "정리가 빠른" : "생각이 깊은") + " 사람과 함께할 때 결정이 덜 흔들려요.",
          gisinMonths.length ? "기신 " + josa(EL_SHORT[ys.gisin], "i") + " 겹치는 달은 " + gisinMonths.join(", ") + "이에요. 이 달에는 새 계약·새 인연·큰 지출을 피하고, 이미 한 일을 마무리하는 데 쓰세요." : "기신이 겹치는 달은 두드러지지 않아요. 그래서 지금이 습관을 바꾸기에 가장 조용한 때예요."
        ];
        var cards = [
          card("💚", "오늘부터", actByEl[y], "크게 바꾸지 않아도 돼요. 이번 주에 한 번이면 충분해요."),
          card("⚠️", "피할 것", EL_SHORT[ys.gisin] + "의 과함", "기신이 과해지는 때에 판단이 흐려져요. 큰 결정은 그 달을 피하세요."),
          card("💡", "기억할 것", "더하기보다 빼기", "개운은 무엇을 더하는 일보다, 무엇을 줄이는 일에서 먼저 와요.")
        ];
        if (ctx.concern) {
          paras.push("그대가 적은 물음 — ‘" + ctx.concern + "’ — 에 방향만 짚어 볼게요. 이 사주는 " + st.grade + "이라 " + josa(EL_SHORT[ys.gisin], "i") + " 과해지는 때 판단이 흐려져요. 그래서 " +
            (gisinMonths.length ? gisinMonths.join(", ") + "에는 결정을 미루고, " : "") +
            (goodMonths.length ? goodMonths.join(", ") + "에 결정하세요." : "결이 좋은 달에 결정하세요.") +
            " 답을 미루는 게 회피가 아니라, 나쁜 달을 피하는 일이에요.");
          cards.push(card("💡", "물음에 대한 답", "결정의 달을 고르세요", (gisinMonths.length ? gisinMonths.join(", ") + "은 피하고, " : "") + (goodMonths.length ? goodMonths.join(", ") + "에 결정하면 흔들림이 적어요." : "결이 좋은 달에 결정하세요.")));
        }
        return {
          summary: "처방은 거창하지 않아요. **" + josa(EL_SHORT[y], "eul") + " 일상에 하나 두는 것** — 색은 " + colorByEl[y] + ", 방향은 " + dirByEl[y] + ", 활동은 " + actByEl[y] + ".",
          paras: paras,
          steps: [
            { n: "1", range: "1~30일", text: actByEl[y] + "를 주 1회, 정해진 요일에 해요. 요일을 정하는 게 절반이에요." },
            { n: "2", range: "31~60일", text: "그 요일을 지키면서, 지출과 약속을 하나씩 줄여요. 기신인 " + josa(EL_SHORT[ys.gisin], "i") + " 덜 쓰는 거예요." },
            { n: "3", range: "61~90일", text: "60일 동안 남은 것을 적고, " + (firstMark ? firstMark.y + "년 " + firstMark.m + "월(" + firstMark.mark + ")" : "다음 문턱의 달") + "에 할 결정을 미리 적어 둬요." }
          ],
          cards: cards,
          quote: m.advice || "좋은 운은 큰일이 아니라 작은 습관을 통해 들어와요."
        };
      },

      /* ---------- 연애 상품: 속마음 ---------- */
      inner: function () {
        var out = sc["상관"] ? "상관이 있어 겉으로는 말과 표정이 또렷해요. 사람들은 그대를 '속을 다 보여 주는 사람'으로 기억해요."
          : (sc["정관"] ? "정관이 있어 겉으로는 단정해요. 사람들은 그대를 '흔들리지 않는 사람'으로 기억해요." : "겉으로 드러나는 힘이 강하지 않아, 처음에는 조용한 사람으로 보여요.");
        return {
          summary: "겉으로는 " + (sc["상관"] ? "말과 표정이 또렷한 사람" : sc["정관"] ? "단정하고 흔들리지 않는 사람" : "조용한 사람") + ", 속으로는 계산과 생각이 계속 돌아가는 사람이에요.",
          paras: [
            out + " 그런데 안쪽에서는 " + (sc["편인"] ? "편인의 직관" : (sc["정인"] ? "정인의 생각" : "말하지 않는 계산")) + "이 계속 돌아가고 있어요.",
            "그래서 가까워질수록 온도차가 생겨요. 상대는 이미 충분히 표현했다고 느끼고, 그대는 아직 다 말하지 않았다고 느껴요. 그 간격이 관계의 온도를 조용히 떨어뜨려요.",
            "이 간격을 줄이는 방법은 표현을 늘리는 게 아니라, 지금 느낀 것을 **한 문장으로 미리 정해 두는 것**이에요. 길게 설명하려 하면 다시 닫혀요.",
            "상대 유형별로도 달라요. " + (sc["상관"] ? "말이 빠른 상대에게는 한 박자 늦게 답하면 힘이 덜 들어요." : "조용한 상대에게는 먼저 한 문장을 꺼내야 관계가 시작돼요.") + " " + (sc["정관"] ? "규칙을 중시하는 상대에게는 약속을 문서로 남기면 신뢰가 빨리 쌓여요." : "자유로운 상대에게는 간섭 대신 초대를 쓰세요.")
          ],
          cards: [
            card("💚", "강점", "관찰", "상대의 작은 변화를 먼저 알아차려요. 그게 이 사주의 다정함이에요."),
            card("⚠️", "조심", "말하지 않는 계산", "생각이 길어지면 상대는 '관심이 없다'고 느껴요. 침묵도 하나의 대답이에요."),
            card("💡", "해볼 것", "한 문장", "오늘 느낀 것을 '나는 지금 ~해요'로 한 문장 적어 보세요. 그걸 그대로 말하면 돼요.")
          ],
          quote: "마음은 설명이 아니라 반복으로 전해져요."
        };
      },

      /* ---------- 연애 상품: 반복 습관 ---------- */
      pattern: function () {
        var hard = months.filter(function (x) { return ["편관", "겁재", "상관"].indexOf(x.sip) >= 0; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var salNames = (r.sinsal || []).map(function (x) { return x.name; });
        return {
          summary: "같은 자리에서 넘어지는 이유는 세 가지 — **" + josa(EL_SHORT[el.strongest], "i") + " 과해질 때, " + josa(EL_SHORT[el.weakest], "i") + " 비었을 때, 그리고 그 둘이 겹치는 달**이에요.",
          paras: [
            "첫째, " + EL_SHORT[el.strongest] + "이 과해질 때예요. " + W.EL_TEXT[el.strongest].over + " 이때 관계의 속도가 어긋나요.",
            "둘째, " + josa(EL_SHORT[el.weakest], "i") + " 비거나 얇을 때예요. " + W.EL_TEXT[el.weakest].lack + " 상대는 이 빈자리를 채워 주는 사람처럼 보이지만, 실제로는 그대가 스스로 채워야 하는 자리예요.",
            "셋째, " + (sc["겁재"] ? "겁재의 달에 사람과 돈이 함께 흔들려요. 그 달에 한 약속은 다음 달에 부담이 돼요." : "정관·편관이 겹치는 달에 책임이 몰려요. 거절을 미루면 관계가 아니라 일이 무너져요."),
            salNames.length ? "신살로 보면 " + salNames.join("·") + (hasBatchim(salNames[salNames.length - 1]) ? "이" : "가") + " 반복을 만들어요. 도화가 있으면 사람 문제로, 역마가 있으면 이동 문제로 같은 자리에서 넘어져요." : "두드러진 신살이 없어서, 반복은 사람보다 습관에서 와요.",
            "이 셋을 미리 알면 같은 자리에서 덜 넘어져요. 넘어지는 것보다 **같은 자리에서 넘어지는 게 오래 아파요.**",
            hard.length ? "이 셋이 겹치는 달은 " + hard.join(", ") + "이에요. 이 달에는 새 약속을 잡지 말고 이미 한 약속을 지키는 데 쓰세요." : "앞으로 이 셋이 크게 겹치는 달은 없어요. 지금이 습관을 바꾸기에 가장 조용한 때예요."
          ],
          cards: [
            card("💚", "알아두면", "반복은 예측할 수 있어요", "세 가지 조건이 보이면 그 자리를 피할 수 있어요."),
            card("⚠️", "조심", "빈자리를 채워 주는 사람", "그 사람이 좋은 게 아니라, 그대의 빈자리가 크게 느껴지는 것일 수 있어요."),
            card("💡", "해볼 것", "한 가지만 다르게", "상황을 바꾸려 하지 말고, 같은 상황에서 한 번만 다르게 반응해 보세요.")
          ],
          quote: "습관을 바꾸면 사주가 허락한 범위 안에서 결과가 바뀌어요."
        };
      },

      /* ---------- 연애 상품: 재회 ---------- */
      reunion: function () {
        var hapMonths = months.filter(function (x) { return x.rel === "합"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        return {
          summary: "재회는 감정이 아니라 **구조**의 문제예요. 헤어진 이유의 구조가 그대로면 다시 이어져도 같은 곳에서 멈춰요.",
          paras: [
            "헤어진 이유가 일지의 충이었다면 같은 자리에서 다시 부딪히고, 표현의 과함이었다면 같은 말이 또 나와요. 그래서 '다시 만나자'보다 '무엇이 달라졌나'가 먼저예요.",
            "이 사주에서 관계가 흔들리는 지점은 " + (sc["상관"] ? "말이 앞서는 순간" : (sc["편관"] ? "상대를 압박하는 순간" : "감정을 늦게 꺼내는 순간")) + "이에요. 이 한 가지가 달라지지 않으면 다시 이어져도 같은 곳에서 멈춰요.",
            hapMonths.length ? "연락과 만남이 자연스러워지는 달은 " + hapMonths.join(", ") + "이에요. 이 달에 먼저 연락하기보다, 그때까지 무엇을 바꿨는지 준비해 두세요."
              : "앞으로 붙는 달이 뚜렷하지 않아요. 내년 상반기까지 준비를 쓰는 편이 좋아요.",
            "연락하기 전에 셋만 확인하세요. 첫째, 그 사람이 아니라 그 시간이 그리운 건 아닌지. 둘째, 헤어진 이유가 내 쪽에 있었다면 그 한 가지를 실제로 바꿨는지. 셋째, 다시 만났을 때 첫 30분에 무엇을 말할지 정해 두었는지.",
            "셋 다 '예'라면 그때 연락하세요. 하나라도 아니면, 아직은 준비의 시간이에요."
          ],
          cards: [
            card("💚", "먼저 볼 것", "헤어진 이유의 구조", "감정이 아니라 구조를 보면, 같은 실수를 반복하지 않을 수 있어요."),
            card("⚠️", "조심", "그리움과 사람의 혼동", "그 사람이 그리운 게 아니라 그때의 내가 그리운 경우가 많아요."),
            card("💡", "해볼 것", "첫 30분 대본", "다시 만났을 때 첫 30분에 할 말을 세 문장으로 적어 두세요.")
          ],
          quote: "다시 만나는 건 운이지만, 다시 이어지는 건 그대가 바뀐 몫이에요."
        };
      },

      /* ---------- 궁합 상품: 상대 ---------- */
      partner: function () {
        var other = ctx.partner;
        if (!other) {
          return {
            summary: "상대의 명부를 적지 않으셔서, 이 장은 그대의 배우자 자리가 그리는 '상대의 결'로 대신해요.",
            paras: [
              "상대의 생년월일시를 적으면 두 사람의 원국을 나란히 놓고 읽을 수 있어요. 지금은 그대의 일지만으로 '어떤 결의 사람과 오래 사는지'를 읽어요.",
              (m.love || ""),
              "배우자 자리는 " + KO_BRANCH[p.day.branch] + "(" + EL_SHORT[BRANCH_EL[p.day.branch]] + ") — " + EL_SHORT[BRANCH_EL[p.day.branch]] + "의 기운을 삶의 방식으로 삼는 사람에게서 안정을 느껴요."
            ],
            cards: [
              card("💚", "편한 사람", EL_SHORT[BRANCH_EL[p.day.branch]] + "의 결", "약속과 현실을 챙기는 사람, 또는 밝게 표현하는 사람이에요."),
              card("⚠️", "끌리는 사람", EL_SHORT[el.weakest] + "의 결", "없는 기운을 가진 사람에게 끌리지만, 그 끌림이 오래가려면 내가 그 기운을 채워야 해요."),
              card("💡", "해볼 것", "상대 명부 적기", "상대의 생년월일시를 적으면 두 사람의 일간·일지 관계까지 볼 수 있어요.")
            ],
            quote: "상대를 고르는 기준은 사주가 아니라 그대가 정해요."
          };
        }
        var om = masterOf(other), cm = ctx.compat || compat(r, other);
        var ops = other.pillars, oel = other.elements;
        return {
          summary: "상대의 일간은 " + STEM[ops.day.stem] + "(" + KO_STEM[ops.day.stem] + ") — '" + om.title + "'. 두 사람의 일간은 " + cm.dayRelKo + "이에요.",
          paras: [
            "상대의 일간은 " + STEM[ops.day.stem] + "(" + KO_STEM[ops.day.stem] + "), " + EL_SHORT[STEM_EL[ops.day.stem]] + "의 기운을 가진 '" + om.title + "'이에요. " + om.desc,
            "상대의 원국은 " + ieyo(ganji(ops.year.stem, ops.year.branch) + "년 " + ganji(ops.month.stem, ops.month.branch) + "월 " + ganji(ops.day.stem, ops.day.branch) + "일" + (ops.hour ? " " + ganji(ops.hour.stem, ops.hour.branch) + "시" : "")) + ". 오행은 " + oel.counts.join("/") + "로, " + josa(EL_SHORT[oel.strongest], "i") + " 강하고 " + josa(EL_SHORT[oel.weakest], "i") + " 얇아요.",
            "두 사람의 일간은 " + cm.dayRelKo + "(" + cm.dayRel + ")이에요. " + (cm.dayRel === "상생" ? "한쪽이 다른 쪽을 살리는 결이라 함께 있을 때 에너지가 덜 소모돼요." : (cm.dayRel === "상극" ? "서로를 누르는 결이라, 가까울수록 말의 속도와 방식을 맞추는 연습이 필요해요." : "같은 기운이라 이해는 빠르지만, 같은 약점이 함께 커질 수 있어요.")),
            cm.fill.length ? "상대는 그대에게 없는 " + cm.fill.join("·") + " 기운을 갖고 있어요. 이 기운이 빈자리를 채워 주는 사람이에요." : "상대가 그대의 빈 기운을 직접 채우지는 않아요. 그 자리는 두 사람이 함께 만드는 생활로 채워야 해요.",
            "일지끼리는 " + cm.brKo + ". " + (cm.brRel === "합" ? "생활의 리듬이 자연스럽게 맞는 편이에요." : (cm.brRel === "충" ? "생활 습관에서 부딪히기 쉬워요. 규칙을 정해 두면 충이 오히려 긴장을 만드는 힘이 돼요." : "생활의 결이 크게 부딪히지도, 크게 겹치지도 않아요.")),
            "상대의 성격은 " + (om.strength || "") + " 그림자로는 " + (om.shadow || "")
          ],
          cards: [
            card("💚", "맞는 지점", cm.dayRelKo, cm.dayRel === "상생" ? "한쪽이 다른 쪽을 살리는 결이라 함께 있을 때 덜 지쳐요."
              : cm.dayRel === "상극" ? "서로를 누르는 결이지만, 긴장이 있어 서로를 자극하는 힘도 커요. 말의 속도를 맞추면 오래가요."
                : "같은 기운이라 통하는 게 빨라요. 대신 같은 약점이 함께 커질 수 있어요."),
            card("⚠️", "조율할 지점", cm.brKo, cm.brRel === "충" ? "생활 습관에서 부딪혀요. 규칙을 정해 두세요." : "생활의 결이 다르면 작은 규칙이 필요해요."),
            card("💡", "해볼 것", "생활 규칙 세 줄", "돈·시간·가족, 이 셋에 대한 규칙을 함께 적어 두면 부딪힘이 줄어요.")
          ],
          quote: "궁합은 맞는 사람을 찾는 일이 아니라, 맞춰 가는 사람을 알아보는 일이에요."
        };
      },

      /* ---------- 재물 상품: 시기 ---------- */
      timing: function () {
        var chung = months.filter(function (x) { return x.rel === "충"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var hap = months.filter(function (x) { return x.rel === "합"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var gwan = months.filter(function (x) { return x.sip === "정관" || x.sip === "편관"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var yeokma = (r.sinsal || []).some(function (s) { return s.name === "역마"; });
        return {
          summary: "옮기는 문은 **" + (chung.length ? chung[0] : "대운 전환기") + "** — 그 달에 맞추면 흐름이 덜 꺾여요.",
          paras: [
            "이동은 대운·세운·달이 겹치는 지점에서 정해져요. 이 사주는 " + (yeokma ? "역마가 있어 이동 자체가 길한 쪽이에요. 옮기는 일이 리듬을 맞춰 줘요." : "역마가 두드러지지 않아, 옮길 때 준비가 더 필요해요."),
            "옮기는 창 — " + (chung.length ? chung.join(", ") + "이에요. 이 달은 자리가 바뀌는 달이라 이직·이사·계약을 여기에 맞추면 흐름이 덜 꺾여요. 다만 말이 세지는 달이라 협상은 서류로 남기세요." : "뚜렷한 충의 달이 없어요. 다음 대운 전환기를 기준으로 잡는 편이 좋아요."),
            "사람과 인연의 달 — " + (hap.length ? hap.join(", ") : "두드러지지 않아요") + ". 시험·면접·공식 절차는 " + (gwan.length ? gwan.join(", ") : "관성이 두터운 달") + "이 유리해요.",
            "머무는 달 — 편관이 겹치고 지출이 커지는 달이에요. 이 달에 계약을 서두르면 조건을 놓쳐요. 결정은 다음 달로 미루세요.",
            "실제로 옮길 때의 순서예요. ① 3개월 전 — 정리할 것과 넘길 것을 문서로 만들어요. ② 2개월 전 — 새 자리의 사람을 한 번 만나요(면접이 아니라 대화). ③ 1개월 전 — 돈 계산을 끝내요(이사비·보증금·생활비). 이 셋이 끝나지 않은 채 달만 맞추면 좋은 달도 손해가 돼요."
          ],
          cards: [
            card("💚", "옮기는 창", chung.length ? chung[0] : "대운 전환기", "자리가 바뀌는 달이에요. 계약·이사·이직을 여기에 맞추세요."),
            card("⚠️", "머무는 달", gwan.length ? gwan[0] : "관성이 겹치는 달", "계약을 서두르면 조건을 놓쳐요. 결정은 다음 달로."),
            card("💡", "해볼 것", "3개월 준비", "정리 → 만남 → 돈 계산. 이 순서만 지키면 좋은 달이 진짜 기회가 돼요.")
          ],
          quote: "좋은 달을 고르는 게 아니라, 손해가 적은 달을 고르는 거예요."
        };
      }
    };

    product.chapters.forEach(function (c, i) {
      var fn = R[c.r];
      if (!fn) return;
      var b = polishChapter(fn.call(null) || {});
      var tag = String(c.t || "");
      out.push({
        n: i + 1, role: c.r, r: c.r,
        title: PLAIN_TITLE[c.r] || plainTag(tag) || tag,
        tag: (tag.split("·")[0].trim() + " · " + (SHORT_TAG[c.r] || "")).replace(/ · $/, ""),
        titleHan: tag.split("·")[0].trim(),
        lead: b.summary || "",
        summary: b.summary || "",
        paras: (b.paras || []).filter(Boolean),
        cards: (b.cards || []).filter(Boolean),
        list: b.list || null,
        steps: b.steps || null,
        months: b.months || null,
        daeunList: b.daeunList || null,
        quote: b.quote || "",
        table: b.table || ""
      });
    });
    return out;
  }

  window.BYDR = {
    enhance: enhance, buildChapters: buildChapters, compat: compat, masterOf: masterOf,
    jijanggan: jijanggan, unsung: unsung, sinsalAll: sinsalAll,
    strength: strength, johu: johu, climateOf: climateOf, analyze: analyze,
    monthRows: monthRows, daeunRows: daeunRows, relOf: relOf,
    monthPillarAt: monthPillarAt, presenceOf: presenceOf,
    UNSUNG: UNSUNG, UNSUNG_M: UNSUNG_M, UNSUNG_DEEP: UNSUNG_DEEP, SIPSUNG_TONE: SIPSUNG_TONE,
    WORK_BY_SIP: WORK_BY_SIP, SIPSUNG_DEEP: SIPSUNG_DEEP, JOHU_TABLE: JOHU_TABLE,
    PLAIN_TITLE: PLAIN_TITLE, SIPSUNG_PLAIN: SIPSUNG_PLAIN, EL_SHORT: EL_SHORT
  };
})();
