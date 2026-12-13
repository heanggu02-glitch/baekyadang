/* 백야당 심층 리딩 엔진 v1.0  (engine.js 위에 얹는 층)
   - 지장간 · 12운성 · 신살(귀인 포함) · 신강/신약 · 용신/희신/기신
   - 대운 8구간 해설, 2026.12~2027.12 월운, 세운, 이동 창
   - 12~16장 리포트 문장 생성 (상품별 목차)
   - 궁합(2인) 계산
   계산은 모두 아래에 적힌 표와 기준을 그대로 따르며, 화면에도 기준을 표시한다. */
(function () {
  "use strict";

  var W = window.WHD;
  var STEM = W.STEM, BRANCH = W.BRANCH, EL = W.EL;
  var STEM_EL = W.STEM_EL, BRANCH_EL = W.BRANCH_EL;
  var mod = W.mod;
  var KO_STEM = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var KO_BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var EL_HAN = ["木", "火", "土", "金", "水"];

  /* ---------- 지장간 (여기·중기·정기, 30일 배분) ---------- */
  /* [일수, 천간, 역할] — 30일 배분: 여기 → 중기 → 정기 */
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

  function jijanggan(branch) {
    return (JIJANG[branch] || []).map(function (row) {
      return { stem: row[1], el: STEM_EL[stemIdx(row[1])], days: row[0], role: row[2] };
    });
  }
  function stemIdx(han) { for (var i = 0; i < 10; i++) if (STEM[i] === han) return i; return 0; }

  /* ---------- 12운성 ---------- */
  var UNSUNG = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
  var JANGSAENG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];   // 갑해, 을오, 병인, 정유, 무인, 기유, 경사, 신자, 임신, 계묘
  var YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  var UNSUNG_M = {
    "장생": "시작과 생기 — 새로운 것이 자연스럽게 열리는 자리",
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
  function unsung(dayStem, branch) {
    var js = JANGSAENG[dayStem];
    var d = YANG[dayStem] ? mod(branch - js, 12) : mod(js - branch, 12);
    return UNSUNG[d];
  }

  /* ---------- 신살 ---------- */
  var CHEONEUL = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [5, 3], 9: [5, 3], 7: [2, 6] };
  var MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  var BAEKHO = { "0辰": 1, "1未": 1, "2戌": 1, "3丑": 1, "4辰": 1, "5未": 1, "6戌": 1, "7丑": 1, "8辰": 1, "9未": 1 };
  var GOEGANG = { "6辰": 1, "6戌": 1, "8辰": 1, "8戌": 1, "4戌": 1, "4辰": 1 };

  function sinsalAll(p, dm) {
    var out = [], put = function (name, where, note) {
      for (var i = 0; i < out.length; i++) if (out[i].name === name) { if (out[i].where.indexOf(where) < 0) out[i].where.push(where); return; }
      out.push({ name: name, where: [where], note: note });
    };
    var keys = ["year", "month", "day", "hour"];
    var heads = { year: "년지", month: "월지", day: "일지", hour: "시지" };

    // 도화·역마·화개 (년지·일지 삼합 기준)
    var groups = [[8, 0, 4], [11, 4, 8], [2, 6, 10], [5, 10, 2]];
    var base = p.day ? p.day.branch : p.year.branch;
    var gi = -1;
    for (var i = 0; i < 4; i++) if (groups[i].indexOf(base) >= 0) { gi = i; break; }
    if (gi >= 0) {
      keys.forEach(function (k) {
        if (!p[k]) return;
        var b = p[k].branch;
        if (b === groups[gi][1]) put("도화", heads[k], "사람을 끄는 힘, 노출과 인연의 자리");
        if (b === groups[gi][2]) put("역마", heads[k], "옮기는 힘, 이동·이사·출장");
        if (b === groups[gi][0]) put("화개", heads[k], "혼자만의 몫, 예술·종교·연구");
      });
    }
    // 천을귀인 (일간 기준)
    keys.forEach(function (k) {
      if (!p[k]) return;
      if (CHEONEUL[dm].indexOf(p[k].branch) >= 0) put("천을귀인", heads[k], "막힐 때 사람이 들어오는 자리");
    });
    // 문창귀인
    keys.forEach(function (k) {
      if (!p[k]) return;
      if (p[k].branch === MUNCHANG[dm]) put("문창귀인", heads[k], "배움과 글의 재능");
    });
    // 백호·괴강 (일주)
    if (p.day) {
      var key = dm + BRANCH[p.day.branch];
      if (BAEKHO[key]) put("백호", "일지", "강한 기세, 몸과 말의 속도를 조절할 것");
      if (GOEGANG[key]) put("괴강", "일지", "밀어붙이는 힘, 고집이 무기가 되고 독이 된다");
    }
    return out;
  }

  /* ---------- 신강·신약, 용신 ---------- */
  var EL_CYCLE = { 0: "성장", 1: "열정", 2: "중심", 3: "결단", 4: "지혜" };
  function strength(r) {
    var dm = r.pillars.day.stem, de = STEM_EL[dm];
    var inEl = mod(de + 4, 5);      // 인성(생하는 기운)
    var w = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    ["year", "month", "day", "hour"].forEach(function (k) {
      var pl = r.pillars[k]; if (!pl) return;
      w[STEM_EL[pl.stem]] += 1.0;
      jijanggan(pl.branch).forEach(function (j) {
        w[STEM_EL[stemIdx(j.stem)]] += j.role === "정기" ? 0.8 : (j.role === "중기" ? 0.3 : 0.15);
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
      huisin = yongsin === gwanEl ? sikEl : gwanEl;
      gisin = mod(de + 4, 5);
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

  /* ---------- 월 건 (절기 기준) ---------- */
  function monthPillarAt(y, m) {
    var d = 15;
    var pl = W.pillars(y, m, d, 12, 0);
    return { y: y, m: m, stem: pl.month.stem, branch: pl.month.branch };
  }

  var HAP = { "0,1": 1, "2,11": 1, "3,10": 1, "4,9": 1, "5,8": 1, "6,7": 1 };
  function pairKey(a, b) { return a + "," + b; }
  function relOf(a, b) {
    if (a === b) return "same";
    if (mod(a - b, 12) === 6) return "충";
    if (HAP[pairKey(a, b)] || HAP[pairKey(b, a)]) return "합";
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

  function monthRows(r, fromY, fromM, count) {
    var dm = r.pillars.day.stem, dayBr = r.pillars.day.branch;
    var dohwaBr = dohwaOf(dayBr);
    var rows = [];
    var y = fromY, m = fromM;
    for (var i = 0; i < count; i++) {
      var mp = monthPillarAt(y, m);
      var sip = W.sipsungOf(dm, mp.stem);
      var uns = unsung(dm, mp.branch);
      var rel = relOf(mp.branch, dayBr);
      var isDohwa = mp.branch === dohwaBr;
      var mark = "";
      if (rel === "충") mark = "자리·관계의 변화";
      else if (rel === "합" && (sip === "정관" || sip === "편관")) mark = "계약·시험의 달";
      else if (rel === "합") mark = "사람이 들어오는 달";
      else if (isDohwa) mark = "인연·노출의 달";
      else if (sip === "편관") mark = "압박을 뚫는 달";
      rows.push({
        y: y, m: m, key: y + "." + m,
        stem: mp.stem, branch: mp.branch, han: STEM[mp.stem] + BRANCH[mp.branch],
        sip: sip, uns: uns, rel: rel, dohwa: isDohwa, mark: mark, tone: SIPSUNG_TONE[sip]
      });
      m++; if (m > 12) { m = 1; y++; }
    }
    return rows;
  }

  function dohwaOf(branch) {
    var groups = [[8, 0, 4, 4], [11, 4, 8, 8], [2, 6, 10, 6], [5, 10, 2, 10]];
    for (var i = 0; i < 4; i++) if (groups[i].indexOf(branch) >= 0) return groups[i][3];
    return -1;
  }

  /* ---------- 대운 구간 해설 ---------- */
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
      var sip = W.sipsungOf(dm, d.stem);
      var uns = unsung(dm, d.branch);
      var now = r.currentDaeun && d.fromAge === r.currentDaeun.fromAge;
      return {
        stem: d.stem, branch: d.branch, han: STEM[d.stem] + BRANCH[d.branch],
        fromAge: d.fromAge, toAge: d.toAge, fromYear: d.fromYear, toYear: d.toYear,
        sip: sip, uns: uns, now: now,
        theme: (DAEUN_THEME[sip] || { t: sip, d: "" }).t,
        desc: (DAEUN_THEME[sip] || { d: "" }).d
      };
    });
  }

  /* ---------- 궁합 ---------- */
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
    (a.elements.missing || []).forEach(function (e) {
      if (b.elements.counts[e] > 0) fill.push(EL[e]);
    });
    var sameOver = [];
    for (var i = 0; i < 5; i++) if (a.elements.counts[i] >= 3 && b.elements.counts[i] >= 3) sameOver.push(EL[i]);

    return {
      dayRel: dayRel, dayRelKo: dayRelKo, brRel: brRel, brKo: brKo,
      fill: fill, sameOver: sameOver,
      aEl: ae, bEl: be,
      aDm: a.pillars.day.stem, bDm: b.pillars.day.stem
    };
  }

  /* ---------- 문장 도우미 ---------- */
  function ganji(stem, branch) { return KO_STEM[stem] + KO_BRANCH[branch] + "(" + STEM[stem] + BRANCH[branch] + ")"; }
  function elKo(i) { return EL[i]; }
  function seasonOf(branch) {
    if ([2, 3, 4].indexOf(branch) >= 0) return { s: "봄", e: 0 };
    if ([5, 6, 7].indexOf(branch) >= 0) return { s: "여름", e: 1 };
    if ([8, 9, 10].indexOf(branch) >= 0) return { s: "가을", e: 3 };
    if ([11, 0, 1].indexOf(branch) >= 0) return { s: "겨울", e: 4 };
    return { s: "환절기", e: 2 };
  }
  function pillarName(k) { return { year: "년주", month: "월주", day: "일주", hour: "시주" }[k]; }
  var BR_BATCHIM = [0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0];  // 자축인묘진사오미신유술해
  function bJ(b, kind) {
    var w = KO_BRANCH[b], has = BR_BATCHIM[b];
    if (kind === "eun") return w + (has ? "은" : "는");
    if (kind === "i") return w + (has ? "이" : "가");
    if (kind === "eul") return w + (has ? "을" : "를");
    if (kind === "gwa") return w + (has ? "과" : "와");
    return w;
  }

  function masterOf(r) {
    var m = W.MASTER[r.pillars.day.stem] || {};
    var body = (r.chapters.container && r.chapters.container.body) || [];
    return {
      title: m.title || r.dayMaster.title,
      desc: body[0] || m.desc || "",
      strength: body[1] || m.strength || "",
      shadow: (body[2] || "").replace(/^그림자:\s*/, "") || m.shadow || "",
      advice: (r.chapters.container && r.chapters.container.quote) || m.advice || "",
      work: m.work || "", money: m.money || "", love: m.love || "", key: m.key || ""
    };
  }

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


  /* ---------- 장별 보강 문단 (계산값에서 바로 이어 붙인다) ---------- */
  function extraPara(role, r, m, st, ys, p, el) {
    var months = r.months || [];
    var marks = months.filter(function (x) { return x.mark; });
    var fmt = function (x) { return x.y + "년 " + x.m + "월"; };
    if (role === "seun") {
      var feb = months.filter(function (x) { return x.sip === "편관"; })[0];
      return "2027년에 피할 것 셋. 첫째, 1월에 큰 계약을 몰지 마세요 — 해가 열리는 달은 결정보다 정리에 맞습니다. 둘째, " +
        (feb ? fmt(feb) + " 편관의 달" : "편관이 도는 달") + "에 사람과 다투면 그 말이 오래 남습니다. 셋째, 12월에 새 일을 벌이면 다음 해로 빚이 넘어갑니다. 대신 " +
        (marks.length ? marks.slice(0, 3).map(fmt).join(", ") + "에 미뤄 둔 절차를 끝내게." : "3월과 9월에 미뤄 둔 절차를 끝내게.");
    }
    if (role === "daewun") {
      var rows = r.daeunRows || [];
      var turns = rows.filter(function (x) { return x.fromYear >= r.thisYear - 2 && x.fromYear <= r.thisYear + 12; })
        .map(function (x) { return x.fromYear + "년(" + x.fromAge + "세)"; });
      return "전환기는 " + (turns.length ? turns.join(", ") : "표의 다음 구간") + "입니다. 대운이 바뀌는 해는 이사·이직·관계의 재편이 겹치므로, 6개월 전부터 새 판을 준비하고 6개월 뒤에 옮기게. 준비 없이 옮기면 배경만 바뀌고 결과는 그대로입니다.";
    }
    if (role === "monthly") {
      var good = months.filter(function (x) { return ["정재", "정관", "식신", "정인"].indexOf(x.sip) >= 0; }).length;
      return "이 " + months.length + "개월을 한 문장으로 줄이면 — 문턱은 " + marks.length + "번, 결정에 유리한 달은 " + good + "번입니다. 문턱의 달에는 방향을 정하고, 결정의 달에는 서류와 돈을 끝내게. 나머지 달은 쌓는 데 쓰면 됩니다.";
    }
    if (role === "health") {
      var season = seasonOf(p.month.branch);
      return "계절 리듬은 태어난 " + season.s + "의 결을 따르게. " + (season.e === 1 ? "여름생은 열이 오르는 오후를 피해 아침에 몸을 쓰고," : season.e === 4 ? "겨울생은 해가 짧은 때 컨디션이 처지니 아침 햇빛을 먼저 쬐고," : season.e === 0 ? "봄생은 시작이 많은 대신 마무리에서 지치니 저녁을 비워 두고," : "가을생은 건조해지는 때 호흡과 수분을 먼저 챙기고") +
        " 잠은 같은 시각에 들게. 사주가 말하는 몸의 숙제는 결국 '회복의 시간을 먼저 정하는 일'입니다.";
    }
    if (role === "sipseong") {
      var all = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
      var missing = all.filter(function (k) { return !r.sipseong.count[k]; });
      if (!missing.length) return "열 가지가 다 있어 대체로 무난합니다. 다만 어느 하나도 두텁지 않아, 한 가지 역할에 오래 묶이면 그 힘이 마릅니다. 3년마다 역할을 한 번씩 바꿔 보게.";
      return "없는 힘은 사람과 환경으로 채우게. " + missing.slice(0, 3).map(function (k) {
        return k + "이 없으니 " + (k === "정관" || k === "편관" ? "규칙을 정해 주는 사람(멘토·상사)" : k === "정재" || k === "편재" ? "돈을 관리해 주는 장치(자동이체·회계)" : k === "식신" || k === "상관" ? "만들어 내는 습관(글·요리·기록)" : k === "정인" || k === "편인" ? "배움의 자리(수업·독서)" : "함께 하는 동료") + "을 곁에 두게";
      }).join(". ") + ".";
    }
    if (role === "pattern") {
      var hard = months.filter(function (x) { return ["편관", "겁재", "상관"].indexOf(x.sip) >= 0; }).slice(0, 3).map(fmt);
      return hard.length ? "이 셋이 겹치는 달은 " + hard.join(", ") + "입니다. 이 달에는 새 약속을 잡지 말고, 이미 한 약속을 지키는 데 쓰게. 같은 자리에서 넘어지지 않는 것만으로 1년이 달라집니다." : "올해 남은 기간에는 이 셋이 크게 겹치지 않습니다. 지금이 습관을 바꾸기에 가장 조용한 때입니다.";
    }
    if (role === "reunion") {
      return "연락하기 전에 셋만 확인하게. 첫째, 그 사람이 아니라 그 시간이 그리운 것은 아닌지. 둘째, 헤어진 이유가 그대 쪽에 있었다면 그 한 가지를 실제로 바꿨는지. 셋째, 다시 만났을 때 첫 30분에 무엇을 말할지 정해 두었는지. 셋 다 '예'라면 그때 연락하게.";
    }
    if (role === "inner") {
      return "연습은 한 문장이면 됩니다. 오늘 느낀 것을 '나는 지금 ~하다'로 적어 보게. 상대에게 설명하려 들면 문장이 길어지고, 길어지면 닫힙니다. 짧은 문장 하나가 관계의 온도를 바꿉니다.";
    }
    return "";
  }

  /* ---------- 장 생성 ---------- */
  function buildChapters(r, product, ctx) {
    var m = masterOf(r);
    var p = r.pillars, el = r.elements, st = r.strength, ys = r.yongsin;
    var dm = p.day.stem;
    var out = [];

    var R = {
      wonguk: function () {
        var season = seasonOf(p.month.branch);
        var jjDay = jijanggan(p.day.branch).map(function (j) { return STEM[stemIdx(j.stem)] + "(" + j.role + ")"; }).join(" · ");
        var unsList = ["year", "month", "day", "hour"].filter(function (k) { return p[k]; }).map(function (k) {
          return pillarName(k) + " " + bJ(p[k].branch, "eun") + " " + unsung(dm, p[k].branch);
        }).join(", ");
        var salText = (r.sinsal && r.sinsal.length)
          ? r.sinsal.map(function (s) { return s.name + "(" + s.where.join("·") + ")"; }).join(", ") + "이 있습니다."
          : "두드러진 신살은 없습니다. 여덟 글자가 크게 기울지 않았다는 뜻입니다.";
        var salNote = (r.sinsal || []).map(function (s) { return s.name + " — " + s.note; }).join(" / ");
        return {
          lead: "년·월·일·시 네 기둥, 여덟 글자를 표 위에 펼칩니다.",
          paras: [
            "그대의 원국은 " + ganji(p.year.stem, p.year.branch) + "년, " + ganji(p.month.stem, p.month.branch) + "월, " + ganji(p.day.stem, p.day.branch) + "일" +
              (p.hour ? ", " + ganji(p.hour.stem, p.hour.branch) + "시" : " — 시각을 적지 않으셨으니 시주를 비우고 세 기둥으로 읽습니다") + "입니다. 태어난 달은 " +
              bJ(p.month.branch) + "월, " + season.s + "의 문턱이라 " + EL[BRANCH_EL[p.month.branch]] + "의 기운이 배경에 깔린 사람입니다.",
            "일지 " + bJ(p.day.branch) + "(" + BRANCH[p.day.branch] + ")에는 " + jjDay + "이 숨어 있습니다. 겉으로 드러난 글자보다 이 숨은 글자가 관계와 속마음에서 자주 나옵니다. 같은 일지라도 지장간의 어느 글자가 힘을 쓰느냐에 따라 사람을 대하는 방식이 달라집니다.",
            "일간 " + STEM[dm] + "을 기준으로 12운성을 세우면 " + unsList + "입니다. 일지가 " + unsung(dm, p.day.branch) + "인 것은 " + UNSUNG_M[unsung(dm, p.day.branch)] + "이라는 뜻으로, 그대가 평생 되돌아오는 자리입니다.",
            "신살로 보면 " + salText + (salNote ? " " + salNote + "." : "")
          ],
          quote: "여덟 글자는 명령이 아니라 지도입니다. 지도는 길을 보여 주지만 걷는 것은 그대의 몫입니다."
        };
      },

      ilgan: function () {
        var unsDay = unsung(dm, p.day.branch);
        var season = seasonOf(p.month.branch);
        var salAt = (r.sinsal || []).filter(function (s) { return s.where.indexOf("일지") >= 0; }).map(function (s) { return s.name; });
        var sameSeason = season.e === STEM_EL[dm];
        return {
          lead: "일간 " + STEM[dm] + " · " + m.title,
          paras: [
            m.desc,
            m.strength,
            "그림자로는 " + m.shadow,
            "일지 " + bJ(p.day.branch) + "(" + unsDay + ")에 앉아 " + UNSUNG_M[unsDay] + ". " +
              (salAt.length ? "여기에 " + salAt.join("·") + "이 겹쳐 그 결이 한 번 더 드러납니다. 가까운 사람에게 먼저 보이는 모습이 이 자리입니다." : "") +
              "그래서 이 그릇은 혼자 있을 때보다 누군가 곁에 있을 때 선명해집니다.",
            "태어난 계절은 " + season.s + " — " + EL[season.e] + "의 기운이 배경에 깔린 때입니다. " +
              (sameSeason ? "일간과 같은 계절이라 자기 결이 자연스럽게 자랍니다. 다만 같은 기운이 겹치면 과열되기 쉬우니, 속도를 늦추는 사람이 곁에 있어야 오래 갑니다."
                : "일간과 다른 계절이라 그 기운을 밖에서 얻어야 합니다. 환경과 사람의 영향을 크게 받는 대신, 어떤 자리에 놓이느냐에 따라 결과가 크게 달라집니다."),
            "이 그릇이 값이 되는 자리는 " + m.work
          ],
          quote: m.advice
        };
      },

      ohaeng: function () {
        var cnt = el.counts;
        var miss = el.missing.length ? el.missing.map(function (i) { return EL[i]; }).join("·") : null;
        var bars = [0, 1, 2, 3, 4].map(function (i) { return EL[i] + " " + cnt[i] + "개"; }).join(", ");
        return {
          lead: "다섯 기운의 세력 — " + bars,
          paras: [
            (miss ? "여덟 글자에 " + miss + " 기운이 아예 없습니다. 비어 있는 자리는 약점이 아니라, 평생 그 자리를 채우는 방식으로 삶이 짜여 있다는 뜻입니다."
              : "다섯 기운이 모두 들어 있습니다. 없는 기운이 없다는 것은 어떤 환경에도 적응할 바탕이 있다는 뜻입니다.") +
              " 가장 강한 기운은 " + EL[el.strongest] + "(" + cnt[el.strongest] + "개), 가장 약한 기운은 " + EL[el.weakest] + "(" + cnt[el.weakest] + "개)입니다.",
            "일간을 돕는 기운(비겁·인성)과 쓰는 기운(식상·재·관)의 무게를 지장간까지 넣어 세면 " + st.support + " 대 " + st.use + ", 비율로 " + st.ratio + "% 대 " + (100 - st.ratio) + "%입니다. 그래서 이 사주는 **" + st.grade + "**으로 봅니다. " + st.why,
            "그래서 이 사주의 용신은 " + EL[st.yongsin] + ", 희신은 " + EL[st.huisin] + ", 기신은 " + EL[st.gisin] + "입니다. 용신은 부족해서가 아니라 지금의 균형을 잡아 주는 기운입니다. " + EL[st.yongsin] + "의 색과 장소와 사람을 일상에 두면 같은 노력이 덜 미끄러집니다.",
            "주의할 것은 기신 " + EL[st.gisin] + "이 과해지는 때입니다. 이 기운이 세운에서 겹치는 해에는 결정을 하루 늦추고, 지출과 말을 함께 줄이면 손해가 작아집니다."
          ],
          quote: "부족한 기운은 약점이 아니라 방향입니다. 채우는 사람에게 그 기운이 들어옵니다."
        };
      },

      sipseong: function () {
        var sc = r.sipseong.count, top = r.sipseong.top;
        var all = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
        var absent = all.filter(function (k) { return !sc[k]; });
        var lines = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; }).map(function (k) { return k + " " + sc[k] + "개"; }).join(", ");
        var absentText = absent.length
          ? "반대로 " + absent.join("·") + "은 천간에 드러나지 않았습니다. 없는 것이 아니라 겉으로 나서지 않는 것이라, 그 힘은 필요할 때 사람이나 환경을 통해 들어옵니다."
          : "열 가지 힘이 모두 조금씩 있습니다. 어느 하나에 몰리지 않은 사주라 역할을 바꿔 가며 살아갈 수 있습니다.";
        return {
          lead: "천간에 드러난 십성 — " + lines,
          paras: [
            "십성은 여덟 글자가 삶에서 어떤 힘으로 쓰이는지를 보여 줍니다. 이 사주에서 가장 두터운 것은 " + top.slice(0, 2).join("·") + "입니다. " + (W.SIP_TEXT[top[0]] || "") + "이 기본 동력이 됩니다.",
            top.length > 1 ? "그 뒤를 " + (W.SIP_TEXT[top[1]] || "") + "이 받칩니다. 이 둘이 함께 있을 때 가장 자연스럽게 움직이고, 둘 중 하나가 꺾이는 해에 컨디션이 흔들립니다." : "",
            absentText,
            "역할로 옮기면 이렇습니다. " + (top.slice(0, 3).map(function (k) { return k + " — " + (W.SIP_TEXT[k] || ""); }).join(" / ")) + "."
          ],
          quote: "힘은 많은 것이 좋은 것이 아니라, 쓰는 자리에 있는 것이 좋습니다."
        };
      },

      daewun: function () {
        var cur = r.currentDaeun, list = r.daeun.list;
        var next = null;
        for (var i = 0; i < list.length; i++) if (cur && list[i].fromAge === cur.fromAge && list[i + 1]) next = list[i + 1];
        var rows = daeunRows(r);
        var curRow = null;
        rows.forEach(function (x) { if (x.now) curRow = x; });
        return {
          lead: cur ? "지금의 대운 — " + ganji(cur.stem, cur.branch) + " (" + cur.fromAge + "~" + cur.toAge + "세)" : "첫 대운은 " + r.daeun.startAge + "세에 시작합니다",
          paras: [
            "대운은 10년마다 바뀌는 삶의 배경입니다. " + (r.daeun.forward ? "순행 대운이라 월주 " + ganji(p.month.stem, p.month.branch) + "에서 다음 간지로 흘러갑니다." : "역행 대운이라 월주 " + ganji(p.month.stem, p.month.branch) + "에서 이전 간지로 거슬러 흘러갑니다.") + " 배경이 바뀌면 같은 성격이 다른 결과를 냅니다.",
            curRow ? ("지금은 " + curRow.han + " 대운, " + curRow.fromAge + "~" + curRow.toAge + "세(" + curRow.fromYear + "~" + curRow.toYear + ")입니다. " + curRow.sip + "의 결 — " + curRow.desc + " 남은 햇수는 " + Math.max(0, curRow.toYear - r.thisYear) + "년입니다.") : ("아직 첫 대운 전입니다. " + r.daeun.startAge + "세에 " + ganji(list[0].stem, list[0].branch) + " 대운이 열립니다."),
            next ? ("다음은 " + ganji(next.stem, next.branch) + " 대운(" + next.fromAge + "세, " + next.fromYear + "년부터)입니다. 대운이 바뀌는 해는 이사·이직·관계의 재편이 겹치는 때라, 그 전후 1년은 큰 결정을 서두르지 않는 편이 좋습니다.") : "지금 표에 적힌 구간이 마지막입니다.",
            "아래 표의 각 구간은 '그 10년의 주제'입니다. 지금 구간에서 심은 것이 다음 구간에서 결실이 되므로, 지금 구간의 마지막 2년을 준비에 쓰게."
          ],
          quote: "운은 문이지 길이 아닙니다. 문을 지나 어디로 갈지는 그대가 정합니다.",
          table: "daeun"
        };
      },

      seun: function () {
        var y = 2027, s = mod(y - 4, 10), b = mod(y - 4, 12);
        var sip = W.sipsungOf(dm, s), uns = unsung(dm, b), rel = relOf(b, p.day.branch);
        var relText = rel === "합" ? "일지와 합을 이뤄 사람과 자리가 함께 움직입니다" : (rel === "충" ? "일지와 정면으로 부딪혀 자리와 관계가 흔들립니다" : (rel === "same" ? "일지와 같은 글자라 자기 자리가 또렷해집니다" : "일지와 직접 얽히지 않아 바깥의 일로 바쁩니다"));
        var yongHit = (BRANCH_EL[b] === ys.yongsin || STEM_EL[s] === ys.yongsin);
        return {
          lead: y + "년 " + ganji(s, b) + " — " + sip + "의 해",
          paras: [
            "2027년은 정미(丁未)년입니다. 정화는 등불, 미토는 마른 땅 — 크게 타오르지 않지만 오래 비추는 불이 흙 위에 앉은 해입니다. 그대의 일간 " + STEM[dm] + "에게 이 해는 " + sip + "(" + (W.SIP_TEXT[sip] || "") + ")이 들어오는 때입니다.",
            "지지 " + bJ(b, "eun") + " 일지 " + bJ(p.day.branch, "gwa") + " " + (rel === "무관" ? "직접 얽히지 않습니다" : rel + "을 이룹니다") + ". " + relText + ". 세운의 12운성은 " + uns + " — " + UNSUNG_M[uns] + ".",
            yongHit ? "이 해의 기운이 그대의 용신 " + EL[ys.yongsin] + "과 같은 결이라, 미뤄 둔 일을 꺼내기에 좋은 해입니다. 다만 좋은 해일수록 결정을 많이 하지 말고 하나에 몰아야 남습니다."
              : "이 해의 기운은 용신 " + EL[ys.yongsin] + "과 같은 결이 아닙니다. 크게 벌이기보다 준비와 정리에 쓰면, 다음 해에 그 준비가 값을 합니다.",
            "2026년 남은 12월은 " + "정리와 마감의 달입니다. 올해의 미완을 하나만 끝내 두면 2027년 1월의 문이 가벼워집니다."
          ],
          quote: "좋은 해는 기다리는 사람에게 오지 않습니다. 준비한 사람에게만 그 해가 좋은 해가 됩니다."
        };
      },

      monthly: function () {
        var rows = r.months || [];
        var marks = rows.filter(function (x) { return x.mark; });
        var best = rows.filter(function (x) { return ["정재", "정관", "식신", "정인"].indexOf(x.sip) >= 0; }).slice(0, 3);
        var hard = rows.filter(function (x) { return ["편관", "겁재", "상관"].indexOf(x.sip) >= 0; }).slice(0, 3);
        var list = function (arr) { return arr.map(function (x) { return x.y + "년 " + x.m + "월(" + x.sip + ")"; }).join(", "); };
        return {
          lead: rows.length + "개월을 한 달씩 — " + (rows[0] ? rows[0].y + "." + rows[0].m : "") + " ~ " + (rows.length ? rows[rows.length - 1].y + "." + rows[rows.length - 1].m : ""),
          paras: [
            "달의 운은 그 달의 간지가 일간과 어떤 십성으로 만나고, 일지와 합·충을 이루는지로 읽습니다. 아래 표의 '표시'가 그 달에 먼저 볼 지점입니다.",
            marks.length ? ("이 기간의 분기점은 " + marks.slice(0, 5).map(function (x) { return x.y + "년 " + x.m + "월 — " + x.mark; }).join(", ") + "입니다. 분기점의 달에는 새 일을 벌이기보다 이미 벌인 일의 방향을 정하게.") : "이 기간에는 일지를 정면으로 치는 달이 없습니다. 큰 변화보다 쌓는 해로 보면 됩니다.",
            best.length ? ("결정과 계약에 유리한 달은 " + list(best) + "입니다. 서류와 돈이 함께 움직이는 달이라, 미뤄 둔 절차를 여기서 끝내면 좋습니다.") : "",
            hard.length ? ("반대로 " + list(hard) + "은 속도를 늦출 달입니다. 말과 지출이 함께 커지니, 이 달에 한 약속은 다음 달에 후회로 돌아오기 쉽습니다.") : ""
          ],
          quote: "때를 아는 사람은 조급해하지 않습니다. 준비한 사람만 그 문을 지나갑니다.",
          table: "monthly"
        };
      },

      work: function () {
        var top = r.sipseong.top;
        var sc = r.sipseong.count;
        var sc2 = function (k) { return sc[k] || 0; };
        var domains = top.slice(0, 3).map(function (k) { return WORK_BY_SIP[k]; }).filter(Boolean);
        return {
          lead: "재능이 값을 갖는 자리",
          paras: [
            m.work,
            "십성으로 보면 " + top.slice(0, 2).join("·") + "이 두터우니, " + domains.slice(0, 2).join(" / ") + " 같은 자리에서 힘이 납니다.",
            "환경은 " + (st.grade === "신강" ? "혼자 결정할 몫이 있는 곳" : "뒤에서 받쳐 주는 사람이 있는 곳") + "이 맞습니다. " + (el.counts[2] >= 2 ? "토 기운이 두터워 조직의 틀 안에서 오래 버팁니다." : "토 기운이 얇아, 규칙만 있고 변화가 없는 곳에서는 빨리 지칩니다."),
            "피해야 할 자리는 성과가 보이지 않는 반복 업무입니다. " + m.key + "의 힘을 쓰지 못하면 같은 일을 해도 두 배로 피곤해집니다.",
            (sc2("정관") || sc2("편관"))
              ? "관성이 있어 조직·자격·직책이 어울립니다. " + ((sc2("편관") || 0) > (sc2("정관") || 0)
                ? "다만 편관이 더 두터워, 압박이 센 자리에서 힘을 쓰되 오래 머물면 몸이 상합니다."
                : "정관이 두터워, 규칙이 분명한 곳에서 인정을 받습니다.")
              : "관성이 천간에 드러나지 않아, 서열보다 자기 이름으로 하는 일이 편합니다. 직함보다 결과물로 평가받는 자리를 고르게.",
            (r.sinsal || []).some(function (s) { return s.name === "역마"; })
              ? "역마가 있어 이동·출장·현장이 있는 일이 오히려 리듬을 맞춥니다. 한 자리에 묶어 두는 직무는 피하게."
              : "역마가 두드러지지 않아 한 자리에서 깊어지는 일이 맞습니다. 잦은 이동이 있는 일은 피로가 오래 남습니다."
          ],
          quote: "잘하는 일이 아니라, 오래 견딜 수 있는 일을 골라야 그 일이 값을 만듭니다."
        };
      },

      money: function () {
        var sc = r.sipseong.count;
        var jae = (sc["편재"] || 0) + (sc["정재"] || 0);
        var jaeText = jae > 0
          ? "천간에 재성이 " + jae + "개 있습니다. " + (sc["편재"] ? "편재는 판을 키워 크게 버는 결, " : "") + (sc["정재"] ? "정재는 새지 않게 쌓는 결입니다. " : "") + (jae >= 2 ? "두 결이 함께 있으면 벌이와 관리를 동시에 할 수 있는 구조입니다." : "이 하나의 결이 재물 방식을 끝까지 정합니다.")
          : "천간에 재성이 뚜렷하지 않습니다. 돈이 없다는 뜻이 아니라, 돈이 일과 사람을 통해 들어오는 구조라는 뜻입니다. 직접 쫓을수록 멀어지고 잘하는 일을 깊게 할수록 따라옵니다.";
        var leak = [
          EL[el.strongest] + "의 소비 — " + W.EL_TEXT[el.strongest].theme + " 쪽으로 마음이 쏠려 계획에 없던 지출이 생깁니다. 결제 전 하루를 두는 규칙만으로 절반이 막힙니다.",
          (el.counts[0] >= 2 ? "사람을 위한 지출 — 목 기운이 강해 관계를 넓히는 데 쓰는 돈이 많습니다. 낭비는 아니지만 이름을 붙여 두지 않으면 새는 돈이 됩니다." : "관계 유지비 — 인연에 쓰는 돈은 손해가 아니지만, 경계를 정해 두지 않으면 조용히 커집니다."),
          EL[el.weakest] + "의 부재 — " + W.EL_TEXT[el.weakest].lack
        ];
        return {
          lead: "돈의 그릇과 새는 세 곳",
          paras: [jaeText, m.money, "새는 곳은 셋입니다. " + leak.map(function (t, i) { return "(" + (i + 1) + ") " + t; }).join(" "),
            (st.grade === "신강"
              ? "재물을 지키는 힘은 있습니다. 벌어도 새는 것은 관리가 아니라 결정의 속도 때문입니다. 큰 결정 앞에 하루를 두는 것만으로 새는 돈이 줄어듭니다."
              : "재물을 지키는 힘이 얇습니다. 버는 힘보다 지키는 장치가 먼저입니다. 자동이체·한도·분리 통장처럼 기계가 막아 주는 구조를 만들게."),
            "빌려주기와 보증은 이 사주에서 특히 조심할 자리입니다. " + (sc["겁재"] ? "겁재가 있어 사람과 돈이 함께 흔들리는 달이 있습니다. 그 달에 한 약속은 돌아오지 않을 수 있으니, 문서 없는 돈은 나가게 하지 마세요." : "관계에서 오는 부탁은 거절이 어렵습니다. 금액을 정해 두고 그 이상은 문서로 남기게."),
            "시기로 보면 " + ((r.months || []).filter(function (x) { return x.sip === "정재" || x.sip === "편재"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; }).join(", ") || "재성이 도는 달") + "에 돈이 움직입니다. 이 달에 회수와 정리를 하면 나머지 달이 편해집니다."],
          quote: "버는 힘은 재능이고, 남기는 힘은 습관입니다. 재능은 타고나도 습관은 오늘 정할 수 있습니다."
        };
      },

      love: function () {
        var spouseBr = p.day.branch, sEl = BRANCH_EL[spouseBr];
        var dohwa = (r.sinsal || []).some(function (s) { return s.name === "도화"; });
        var hapMonths = (r.months || []).filter(function (x) { return x.rel === "합"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var dohwaMonths = (r.months || []).filter(function (x) { return x.dohwa; }).slice(0, 2).map(function (x) { return x.y + "년 " + x.m + "월"; });
        return {
          lead: "배우자 자리 — " + BRANCH[spouseBr] + "(" + EL[sEl] + ")",
          paras: [
            "일지에 " + bJ(spouseBr, "i") + " 앉아 있습니다. 이 자리는 평생 옆에 두고 싶어 하는 사람의 결을 보여 줍니다. " + EL[sEl] + "의 기운을 삶의 방식으로 삼는 사람에게서 안정을 느낍니다.",
            "그런데 실제로 마음을 흔드는 사람은 조금 다릅니다. " + EL[el.weakest] + "이 약한 사주는 그 기운을 가진 사람에게 무의식적으로 끌립니다. 그래서 '편한 사람'과 '끌리는 사람'이 자주 갈라집니다.",
            m.love,
            dohwa ? "도화가 있어 사람을 끄는 힘이 큽니다. 다만 도화는 인연의 수를 늘리는 힘이지, 인연의 질을 보장하지 않습니다. 고르는 기준을 먼저 세우게."
              : "신살로는 도화가 두드러지지 않습니다. 인연이 화려하게 들어오기보다 한 사람에게 오래 머무는 쪽입니다.",
            "결혼으로 이어지는 조건은 두 가지입니다. 하나는 일지가 합을 이루는 해를 지나가는 것, 다른 하나는 그대가 " + EL[el.weakest] + "을 스스로 채우는 것입니다. " +
              (hapMonths.length ? "이 기간에는 " + hapMonths.join(", ") + "이 일지와 합을 이루는 달입니다." : "이 기간에는 일지와 합을 이루는 달이 뚜렷하지 않습니다.") +
              (dohwaMonths.length ? " " + dohwaMonths.join(", ") + "은 사람을 만날 자리가 생기는 달이니, 약속을 미루지 마세요." : ""),
            "그리고 한 가지 더. 이 사주는 " + (st.grade === "신강" ? "스스로 서는 힘이 세서, 상대가 없어도 삶이 무너지지 않는 사람입니다. 그래서 '있으면 좋은 사람'과 '없으면 안 되는 사람'을 구분해 보게." : "혼자서는 중심을 잡기 어려운 사주라, 사람에게 기대는 만큼 실망도 큽니다. 기대를 나눠 가질 사람 셋을 먼저 만들게.")
          ],
          quote: "끌림은 약한 기운이 부르는 소리이고, 오래가는 인연은 일지가 데려오는 사람입니다."
        };
      },

      health: function () {
        var organ = ["간과 눈, 힘줄", "심장과 혈관, 잠", "위와 비장, 소화", "폐와 피부, 호흡", "신장과 허리, 수분"];
        var strong = el.strongest, weak = el.weakest;
        return {
          lead: "몸이 보내는 신호 — " + EL[strong] + "의 과함, " + EL[weak] + "의 얇음",
          paras: [
            "명리에서 오행은 몸의 리듬과 대응해 읽습니다. 이 사주는 " + EL[strong] + "이 두터워 " + organ[strong] + " 쪽에 부담이 쌓이기 쉽고, " + EL[weak] + "이 얇아 " + organ[weak] + " 쪽이 먼저 지칩니다. 이는 진단이 아니라 생활의 경향입니다.",
            "가장 조심할 때는 " + EL[strong] + "이 세운에서 겹치는 달입니다. 그 달에는 잠과 식사 시간을 30분이라도 앞당겨 두면 컨디션이 덜 무너집니다.",
            "몸을 쓰는 방식은 " + (st.grade === "신강" ? "강도를 높이기보다 회복을 먼저 정하는 쪽" : "무리한 강도보다 짧고 자주 하는 쪽") + "이 맞습니다. " + EL[ys.yongsin] + "의 활동 — " + (ys.yongsin === 0 ? "걷기·스트레칭처럼 몸을 펴는 일" : ys.yongsin === 1 ? "햇빛을 보고 사람을 만나는 일" : ys.yongsin === 2 ? "규칙적인 식사와 같은 시간의 생활" : ys.yongsin === 3 ? "정리하고 버리는 일" : "혼자 조용히 쉬는 시간") + "이 회복을 돕습니다."
          ],
          quote: "몸은 여덟 글자의 숙제를 가장 먼저 알려 주는 곳입니다."
        };
      },

      chejung: function () {
        var colorByEl = ["초록·청록", "붉은·주황", "노랑·베이지", "흰색·은색", "검정·남색"];
        var dirByEl = ["동쪽", "남쪽", "중앙·사방", "서쪽", "북쪽"];
        var actByEl = ["새로운 것을 배우고 시작하기", "사람을 만나고 드러내기", "규칙을 정하고 지키기", "정리하고 끊어 내기", "혼자 생각하고 쉬기"];
        var y = ys.yongsin;
        var firstMark = (r.months || []).filter(function (x) { return x.mark; })[0];
        var paras = [
          "개운은 큰 부적이 아니라 작은 반복입니다. 이 사주의 용신은 " + EL[y] + "이니, 색은 " + colorByEl[y] + ", 방향은 " + dirByEl[y] + ", 활동은 " + actByEl[y] + "입니다. 눈에 보이는 곳에 하나씩 두게.",
          "90일 실행표 — 1~30일: " + actByEl[y] + "를 주 1회 정해진 요일에 한다. 31~60일: 그 요일을 지키며, 기신 " + EL[ys.gisin] + "의 소비를 하나 줄인다(줄일 지출·줄일 약속을 각각 하나). 61~90일: 60일 동안 남은 것을 기록하고, 2027년 분기점 달의 결정을 미리 적어 둔다.",
          "사람으로 보면 " + EL[y] + "의 결을 가진 사람 — " + (y === 0 ? "시작을 잘하는 사람" : y === 1 ? "표현이 밝은 사람" : y === 2 ? "약속을 지키는 사람" : y === 3 ? "정리가 빠른 사람" : "생각이 깊은 사람") + " — 과 함께할 때 결정이 덜 흔들립니다."
        ];
        if (ctx && ctx.concern) {
          paras.push("그대가 적은 물음 — ‘" + ctx.concern + "’ — 에 대한 이 사주의 답은 이렇습니다. 이 사주는 " + ys.grade + "이라 " + EL[ys.gisin] + "이 과해지는 때에 판단이 흐려집니다. " +
            (firstMark ? (firstMark.y + "년 " + firstMark.m + "월(" + firstMark.mark + ")이 첫 번째 문턱이니, 이 달까지 답을 미루고 그 달에 결정하게.") : "결정은 새로 벌이는 달이 아니라 정리하는 달에 하게.") +
            " 답을 미루는 것이 회피가 아니라, 기신의 달을 피하는 일입니다.");
        }
        return {
          lead: "용신 " + EL[y] + "을 일상에 두는 법",
          paras: paras,
          quote: m.advice || "좋은 운은 큰일이 아니라 작은 습관을 통해 들어옵니다."
        };
      },

      inner: function () {
        var sc = r.sipseong.count;
        var out = sc["상관"] ? "상관이 있어 겉으로는 말과 표정이 또렷합니다. 사람들은 그대를 '속을 다 보여 주는 사람'으로 기억합니다."
          : (sc["정관"] ? "정관이 있어 겉으로는 단정합니다. 사람들은 그대를 '흔들리지 않는 사람'으로 기억합니다." : "겉으로 드러나는 힘이 강하지 않아, 처음에는 조용한 사람으로 보입니다.");
        return {
          lead: "상대가 보는 나, 내가 느끼는 나",
          paras: [
            out + " 그런데 안쪽에는 " + (sc["편인"] ? "편인의 직관" : (sc["정인"] ? "정인의 생각" : "말하지 않는 계산")) + "이 계속 돌아가고 있습니다.",
            "그래서 가까워질수록 온도차가 생깁니다. 상대는 이미 충분히 표현했다고 느끼고, 그대는 아직 다 말하지 않았다고 느낍니다. " + m.shadow,
            "이 간격을 줄이는 방법은 표현을 늘리는 것이 아니라, 지금 느낀 것을 한 문장으로 미리 정해 두는 것입니다. 길게 설명하려 하면 다시 닫히게 됩니다."
          ],
          quote: "마음은 설명이 아니라 반복으로 전해집니다."
        };
      },

      pattern: function () {
        var sc = r.sipseong.count;
        return {
          lead: "반복되는 세 가지",
          paras: [
            "첫째, " + EL[el.strongest] + "이 과해질 때입니다. " + W.EL_TEXT[el.strongest].over + " 이때 관계에서 속도가 어긋납니다.",
            "둘째, " + EL[el.weakest] + "이 비거나 얇을 때입니다. " + W.EL_TEXT[el.weakest].lack + " 상대는 이 빈자리를 채워 주는 사람처럼 보이지만, 실제로는 그대가 스스로 채워야 하는 자리입니다.",
            "셋째, " + (sc["겁재"] ? "겁재의 달에 사람과 돈이 함께 흔들립니다. 이 달의 약속은 다음 달에 부담이 됩니다." : "정관·편관이 겹치는 달에 책임이 몰립니다. 거절을 미루면 관계가 아니라 일이 무너집니다."),
            "이 셋을 미리 알면 같은 자리에서 덜 넘어집니다. 넘어지는 것보다, 같은 자리에서 넘어지는 것이 오래 아픕니다."
          ],
          quote: "습관을 바꾸면 사주가 허락한 범위 안에서 결과가 바뀝니다."
        };
      },

      reunion: function () {
        var relWithEx = relOf(p.day.branch, (p.day.branch + 6) % 12);
        var hapMonths = (r.months || []).filter(function (x) { return x.rel === "합"; }).slice(0, 3).map(function (x) { return x.y + "년 " + x.m + "월"; });
        return {
          lead: "다시 이어지는 조건",
          paras: [
            "재회는 감정의 문제가 아니라 구조의 문제입니다. 헤어진 이유가 일지의 충이었다면 같은 자리에서 다시 부딪히고, 식상의 과함이었다면 같은 말이 또 나옵니다.",
            "이 사주에서 관계가 흔들리는 지점은 " + (r.sipseong.count["상관"] ? "말이 앞서는 순간" : (r.sipseong.count["편관"] ? "상대를 압박하는 순간" : "감정을 늦게 꺼내는 순간")) + "입니다. 이 한 가지가 달라지지 않으면 다시 이어져도 같은 곳에서 멈춥니다.",
            hapMonths.length ? ("연락과 만남이 자연스러워지는 달은 " + hapMonths.join(", ") + "입니다. 이 달에 먼저 연락하는 것이 아니라, 이 달까지 그대가 무엇을 바꿨는지를 준비해 두게.") : "올해 남은 기간에는 합의 달이 뚜렷하지 않습니다. 내년 상반기까지 준비를 쓰는 편이 좋습니다.",
            "그리고 한 가지. 재회를 원하는 마음과 그 사람을 원하는 마음은 다를 때가 많습니다. 그 차이를 먼저 확인하게."
          ],
          quote: "다시 만나는 것은 운이지만, 다시 이어지는 것은 그대가 바뀐 몫입니다."
        };
      },

      partner: function () {
        var other = ctx && ctx.partner;
        if (!other) {
          return {
            lead: "상대라는 사람",
            paras: ["상대의 명부를 적지 않으셨으니, 이 장은 그대의 배우자 자리가 그리는 '상대의 결'로 대신합니다. " + m.love + " " + (ctx && ctx.note ? ctx.note : "")],
            quote: "상대를 고르는 기준은 사주가 아니라 그대가 정합니다."
          };
        }
        var om = masterOf(other);
        var cm = ctx.compat;
        return {
          lead: "상대 — " + om.title + " (" + STEM[other.pillars.day.stem] + ")",
          paras: [
            "상대의 일간은 " + STEM[other.pillars.day.stem] + "(" + KO_STEM[other.pillars.day.stem] + "), " + EL[STEM_EL[other.pillars.day.stem]] + "의 기운을 가진 '" + om.title + "'입니다. " + om.desc,
            "두 사람의 일간은 " + cm.dayRelKo + "(" + cm.dayRel + ")입니다. " + (cm.dayRel === "상생" ? "한쪽이 다른 쪽을 살리는 결이라, 함께 있을 때 에너지가 덜 소모됩니다." : (cm.dayRel === "상극" ? "서로를 누르는 결이라, 가까울수록 말의 속도와 방식을 맞추는 훈련이 필요합니다." : "같은 기운이라 이해는 빠르지만, 같은 약점이 함께 커질 수 있습니다.")),
            cm.fill.length ? ("상대는 그대에게 없는 " + cm.fill.join("·") + " 기운을 가지고 있습니다. 이 기운이 그대의 빈자리를 채워 주는 사람입니다.") : "상대가 그대의 빈 기운을 직접 채우지는 않습니다. 그 자리는 두 사람이 함께 만드는 생활로 채워야 합니다.",
            "일지로 보면 " + cm.brKo + ". " + (cm.brRel === "합" ? "생활의 리듬이 자연스럽게 맞는 편입니다." : (cm.brRel === "충" ? "생활 습관에서 부딪히기 쉽습니다. 규칙을 정해 두면 충이 오히려 긴장을 만드는 힘이 됩니다." : "생활의 결이 크게 부딪히지도, 크게 겹치지도 않습니다."))
          ],
          quote: "궁합은 맞는 사람을 찾는 일이 아니라, 맞춰 가는 사람을 알아보는 일입니다."
        };
      },

      timing: function () {
        var rows = r.months || [];
        var chung = rows.filter(function (x) { return x.rel === "충"; }).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var hap = rows.filter(function (x) { return x.rel === "합"; }).slice(0, 4).map(function (x) { return x.y + "년 " + x.m + "월"; });
        var gwan = rows.filter(function (x) { return x.sip === "정관" || x.sip === "편관"; }).slice(0, 4).map(function (x) { return x.y + "년 " + x.m + "월"; });
        return {
          lead: "옮기는 창과 머무는 달",
          paras: [
            "이동은 대운·세운·월이 겹치는 지점에서 정해집니다. 이 사주에서 옮기는 힘은 " + (r.sinsal.some(function (s) { return s.name === "역마"; }) ? "역마가 있어 이동 자체가 길한 쪽입니다" : "역마가 두드러지지 않아, 옮길 때 준비가 더 필요합니다") + ".",
            "옮기는 창 — " + (chung.length ? chung.slice(0, 3).join(", ") + "입니다. 이 달은 자리가 바뀌는 달이라 이직·이사·계약을 여기에 맞추면 흐름이 덜 꺾입니다." : "뚜렷한 충의 달이 없습니다. 다음 대운 전환기를 기준으로 잡는 편이 좋습니다."),
            "사람과 인연의 달 — " + (hap.length ? hap.join(", ") : "두드러지지 않습니다") + ". 시험·면접·공식 절차는 " + (gwan.length ? gwan.join(", ") : "관성이 두터운 달") + "이 유리합니다.",
            "머무는 달 — 편관이 겹치고 지출이 커지는 달입니다. 이 달에 계약을 서두르면 조건을 놓칩니다. 결정은 다음 달로 미루게."
          ],
          quote: "좋은 달을 고르는 것이 아니라, 손해가 적은 달을 고르는 것입니다."
        };
      }
    };

    product.chapters.forEach(function (c, i) {
      var fn = R[c.r];
      if (!fn) return;
      var body = fn.call(null);
      var extra = extraPara(c.r, r, m, st, ys, p, el);
      if (extra && body.paras) body.paras.push(extra);
      out.push({
        n: i + 1, role: c.r, r: c.r, title: c.t, lead: body.lead,
        paras: (body.paras || []).filter(Boolean), quote: body.quote || "", table: body.table || ""
      });
    });
    return out;
  }

  /* ---------- 기본 계산 확장 ---------- */
  function enhance(base, opt) {
    opt = opt || {};
    var p = base.pillars, dm = p.day.stem;
    base.sinsal = sinsalAll(p, dm);
    base.strength = strength(base);
    base.yongsin = base.strength;
    base.months = monthRows(base, 2026, 12, 13);
    base.daeunRows = daeunRows(base);
    base.jijang = {};
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (p[k]) base.jijang[k] = jijanggan(p[k].branch);
    });
    base.unsung = {};
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (p[k]) base.unsung[k] = unsung(dm, p[k].branch);
    });
    base.year2027 = { stem: mod(2027 - 4, 10), branch: mod(2027 - 4, 12) };
    if (opt.partner) {
      base.compat = compat(base, opt.partner);
    }
    return base;
  }

  window.BYDR = {
    enhance: enhance, buildChapters: buildChapters, compat: compat,
    jijanggan: jijanggan, unsung: unsung, sinsalAll: sinsalAll,
    strength: strength, monthRows: monthRows, daeunRows: daeunRows,
    masterOf: masterOf, relOf: relOf, monthPillarAt: monthPillarAt,
    UNSUNG: UNSUNG, UNSUNG_M: UNSUNG_M, SIPSUNG_TONE: SIPSUNG_TONE, WORK_BY_SIP: WORK_BY_SIP
  };
})();
