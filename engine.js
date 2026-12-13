/* 월하당 만세력 엔진 v1.0
   - 60갑자 년/월/일/시주 계산 (절기표 기반, 한국표준시 KST)
   - 음력 → 양력 변환 (1900~2099)
   - 오행 분포, 십성, 대운, 세운
   - 일간/오행 기반 리포트 문장 생성
   외부 통신 없음. */
(function () {
  "use strict";

  var D = window.WHD_DATA;

  var STEM = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var STEM_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var BRANCH = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var BRANCH_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var KO_STEM = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var KO_BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var ANIMAL = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  var EL = ["목", "화", "토", "금", "수"];
  var EL_HANJI = ["木", "火", "土", "金", "水"];
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var SIPSUNG = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];

  function mod(n, m) { return ((n % m) + m) % m; }

  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromJdn(J) {
    var a = J + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d2 = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d2 / 4), m = Math.floor((5 * e + 2) / 153);
    return {
      d: e - Math.floor((153 * m + 2) / 5) + 1,
      m: m + 3 - 12 * Math.floor(m / 10),
      y: 100 * b + d2 - 4800 + Math.floor(m / 10)
    };
  }

  /* ---------- 절기 (월을 여는 12절) ---------- */
  function termMin(year, i) {
    var row = D.TERMS.substr((year - D.TERM_Y0) * 36, 36);
    var p = i * 3, A = D.TERM_ALPH;
    var v = (A.indexOf(row.charAt(p)) << 12) | (A.indexOf(row.charAt(p + 1)) << 6) | A.indexOf(row.charAt(p + 2));
    var day = Math.floor(v / 1440), min = v % 1440;
    return jdn(year, i + 1, day) * 1440 + min;
  }

  /* ---------- 음력 <-> 양력 ---------- */
  function lInfo(y) { return D.LUNAR_INFO[y - D.LUNAR_Y0]; }
  function leapMonth(y) { return lInfo(y) & 0xf; }
  function leapDays(y) { if (!leapMonth(y)) return 0; return (lInfo(y) & 0x10000) ? 30 : 29; }
  function monthDays(y, m) { return (lInfo(y) & (0x10000 >> m)) ? 30 : 29; }
  function lunarYearDays(y) {
    var sum = 348;
    for (var i = 0x8000; i > 0x8; i >>= 1) { sum += (lInfo(y) & i) ? 1 : 0; }
    return sum + leapDays(y);
  }

  function lunarToSolar(ly, lm, ld, isLeap) {
    if (ly < 1900 || ly > 2099) return null;
    var offset = 0;
    for (var y = 1900; y < ly; y++) offset += lunarYearDays(y);
    var lp = leapMonth(ly);
    for (var m = 1; m < lm; m++) {
      offset += monthDays(ly, m);
      if (lp === m) offset += leapDays(ly);
    }
    if (isLeap && lp === lm) offset += monthDays(ly, lm);
    offset += (ld - 1);
    return fromJdn(jdn(1900, 1, 31) + offset);
  }

  function solarToLunar(y, m, d) {
    var offset = jdn(y, m, d) - jdn(1900, 1, 31);
    if (offset < 0) return null;
    var ly = 1900, days = 0;
    while (ly < 2100) {
      var yd = lunarYearDays(ly);
      if (offset < days + yd) break;
      days += yd; ly++;
    }
    if (ly >= 2100) return null;
    var rest = offset - days, lp = leapMonth(ly), isLeap = false, lm = 1;
    for (lm = 1; lm <= 12; lm++) {
      var md = monthDays(ly, lm);
      if (rest < md) break;
      rest -= md;
      if (lp === lm) {
        var lpd = leapDays(ly);
        if (rest < lpd) { isLeap = true; break; }
        rest -= lpd;
      }
    }
    return { y: ly, m: lm, d: rest + 1, leap: isLeap };
  }

  /* ---------- 사주 네 기둥 ---------- */
  function pillars(y, mo, d, h, mi) {
    var t = jdn(y, mo, d) * 1440 + h * 60 + mi;

    var sy = y;
    if (t < termMin(y, 1)) sy = y - 1;             // 입춘 전이면 전년
    var yStem = mod(sy - 4, 10), yBranch = mod(sy - 4, 12);

    // 월 경계: 전년 대설 → 소한 → 입춘 → … → 대설 → 다음해 소한
    var bounds = [[termMin(y - 1, 11), 10], [termMin(y, 0), 11]];
    for (var i = 1; i <= 11; i++) bounds.push([termMin(y, i), (i + 11) % 12]);
    bounds.push([termMin(y + 1, 0), 11]);
    var mi2 = 11;
    for (var b = 0; b < bounds.length; b++) { if (t >= bounds[b][0]) mi2 = bounds[b][1]; }
    var mStem = mod(yStem * 2 + 2 + mi2, 10), mBranch = mod(mi2 + 2, 12);

    var dIdx = mod(jdn(y, mo, d) + 49, 60);
    var dStem = dIdx % 10, dBranch = dIdx % 12;

    var hBranch = Math.floor(mod(h + 1, 24) / 2);
    var hStem = (h === 23) ? mod((mod(dStem + 1, 10)) * 2, 10) : mod(dStem * 2 + hBranch, 10);

    return {
      year: { stem: yStem, branch: yBranch },
      month: { stem: mStem, branch: mBranch },
      day: { stem: dStem, branch: dBranch },
      hour: { stem: hStem, branch: hBranch }
    };
  }

  /* ---------- 십성 ---------- */
  function sipsungOf(dayStem, stem) {
    var de = STEM_EL[dayStem], te = STEM_EL[stem];
    var same = (dayStem % 2) === (stem % 2);
    if (te === de) return same ? "비견" : "겁재";
    if (te === mod(de + 1, 5)) return same ? "식신" : "상관";
    if (te === mod(de + 2, 5)) return same ? "편재" : "정재";
    if (te === mod(de + 3, 5)) return same ? "편관" : "정관";
    return same ? "편인" : "정인";
  }

  /* ---------- 대운 ---------- */
  function daeun(p, y, mo, d, h, mi, gender, unknownTime) {
    var t = jdn(y, mo, d) * 1440 + h * 60 + mi;
    var yStem = p.year.stem;
    var yangYear = (yStem % 2) === 0;
    var forward = (yangYear && gender === "m") || (!yangYear && gender === "f");

    var next = null, prev = null;
    for (var i = 0; i < 12; i++) { var v = termMin(y, i); if (v > t && (next === null || v < next)) next = v; }
    if (next === null) next = termMin(y + 1, 0);
    for (var j = 11; j >= 0; j--) { var w = termMin(y, j); if (w <= t) { prev = w; break; } }
    if (prev === null) prev = termMin(y - 1, 11);

    var gapMin = forward ? (next - t) : (t - prev);
    var days = gapMin / 1440;
    var years = Math.floor(days / 3);
    var months = Math.floor((days - years * 3) * 4);
    var startAge = years + (months >= 6 ? 1 : 0) + 1;   // 세는나이 기준
    if (startAge < 1) startAge = 1;

    var list = [];
    for (var k = 1; k <= 8; k++) {
      var s = mod(p.month.stem + (forward ? k : -k), 10);
      var br = mod(p.month.branch + (forward ? k : -k), 12);
      var ageStart = startAge + (k - 1) * 10;
      list.push({
        stem: s, branch: br,
        fromAge: ageStart, toAge: ageStart + 9,
        fromYear: y + ageStart - 1, toYear: y + ageStart + 8
      });
    }
    return {
      forward: forward, years: years, months: months, startAge: startAge,
      list: list, unknownTime: !!unknownTime
    };
  }

  /* ---------- 오행 ---------- */
  function elementStats(p) {
    var counts = [0, 0, 0, 0, 0];
    var slots = [];
    ["year", "month", "day", "hour"].forEach(function (k) {
      var pl = p[k];
      if (!pl || pl.missing) return;
      counts[STEM_EL[pl.stem]]++;
      counts[BRANCH_EL[pl.branch]]++;
      slots.push({ pillar: k, kind: "stem", el: STEM_EL[pl.stem] });
      slots.push({ pillar: k, kind: "branch", el: BRANCH_EL[pl.branch] });
    });
    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var strongest = 0, weakest = 0;
    for (var i = 1; i < 5; i++) {
      if (counts[i] > counts[strongest]) strongest = i;
      if (counts[i] < counts[weakest]) weakest = i;
    }
    return {
      counts: counts, total: total,
      pct: counts.map(function (c) { return Math.round(c / total * 100); }),
      strongest: strongest, weakest: weakest,
      missing: counts.map(function (c, i) { return c === 0 ? i : -1; }).filter(function (i) { return i >= 0; })
    };
  }

  /* ---------- 신살(도화·역마·화개) ---------- */
  function sals(p) {
    var out = [];
    function check(base, label) {
      var g = [[8, 0, 4], [11, 4, 8], [2, 6, 10], [5, 10, 2]]; // 신자진 / 해묘미 / 인오술 / 사유축
      for (var i = 0; i < 4; i++) {
        if (g[i].indexOf(base) >= 0) {
          var brs = p.day.branch, yrs = p.year.branch, mbs = p.month.branch;
          if (brs === g[i][1] || yrs === g[i][1] || mbs === g[i][1]) out.push("도화");
          if (brs === g[i][2] || yrs === g[i][2]) out.push("역마");
          if (brs === g[i][0] || yrs === g[i][0]) out.push("화개");
          break;
        }
      }
    }
    check(p.year.branch);
    return out.filter(function (v, i, a) { return a.indexOf(v) === i; });
  }

  /* ---------- 문장 라이브러리 ---------- */
  var MASTER = {
    0: { title: "하늘로 곧게 자라는 큰 나무", key: "개척", animalish: "나무",
      desc: "한번 방향을 정하면 위로만 자라는 나무처럼, 갑목 일간은 자기 길을 스스로 세우는 사람입니다. 겉은 담백하고 단단해 쉽게 흔들리지 않지만, 속에는 '이렇게 살겠다'는 기준이 또렷하게 서 있습니다.",
      strength: "시작이 빠르고 책임을 피하지 않습니다. 조직에서든 혼자서든 '먼저 서는 사람' 자리에 어울립니다.",
      shadow: "휘어지는 법을 배우기 전에는 고집으로 읽히기 쉽습니다. 남의 속도보다 자기 속도를 앞세울 때 관계가 상합니다.",
      love: "좋아하는 사람에게는 직진합니다. 다만 표현이 '해결' 쪽으로 기울어, 상대가 원한 것은 위로였는데 방법을 내미는 일이 잦습니다.",
      money: "크게 벌고 크게 쓰는 쪽입니다. 작은 이익보다 판을 키우는 데 강하지만, 고정비를 가볍게 보는 습관이 발목을 잡습니다.",
      work: "기획·개척·교육처럼 처음부터 세우는 일에서 힘이 납니다. 성장이 보이지 않는 반복 업무에서는 급격히 지칩니다.",
      advice: "결정을 미루는 연습이 오히려 속도를 냅니다. 세 번 고민하고 한 번 접는 유연함이 갑목을 완성합니다." },
    1: { title: "바람을 타고 오르는 넝쿨", key: "적응", animalish: "풀",
      desc: "을목은 꺾이지 않고 휘어서 살아남는 사람입니다. 부드러운 말투 뒤에 현실적인 계산이 있고, 사람들 사이의 흐름을 읽는 감각이 뛰어납니다.",
      strength: "적응과 조율. 갈등의 한가운데서도 상대의 체면을 세워 주면서 자기 몫을 챙깁니다.",
      shadow: "속마음을 늦게 꺼내다 보니, 정작 가까운 사람이 '무슨 생각인지 모르겠다'고 느낄 수 있습니다.",
      love: "상대의 기분을 먼저 살피는 다정함입니다. 다만 서운함을 쌓아 두었다가 한 번에 터뜨리는 습관이 있습니다.",
      money: "작은 돈도 흘리지 않는 감각이 있습니다. 다만 사람 때문에 쓰는 지출이 통장을 조용히 비웁니다.",
      work: "기획을 다듬고 사람을 잇는 역할. 총괄보다 '없으면 안 되는 사람' 자리에서 오래 빛납니다.",
      advice: "필요 없다고 느끼는 순간에도 한 번 더 물어보세요. 을목의 힘은 관계를 오래 가게 하는 데 있습니다." },
    2: { title: "한낮의 태양", key: "표현", animalish: "불",
      desc: "병화는 숨길 수 없는 사람입니다. 기분도 의욕도 얼굴에 그대로 드러나고, 그 솔직함이 사람을 끌어당깁니다.",
      strength: "분위기를 밝히는 힘과 추진력. 어두운 자리에 들어가면 자연히 중심이 됩니다.",
      shadow: "감정의 기복이 그대로 실행력이 됩니다. 열이 식으면 그만큼 빠르게 흥미를 잃습니다.",
      love: "사랑도 정면돌파입니다. 좋아하면 온 세상이 알게 표현하지만, 서운한 것도 그 자리에서 말해 버립니다.",
      money: "쓰는 데 인색하지 않습니다. 베푸는 손이 커서 모으는 힘은 상대적으로 약합니다.",
      work: "영업·발표·콘텐츠처럼 사람 앞에 서는 일. 뒤에서 조용히 하는 일은 성에 차지 않습니다.",
      advice: "타오르는 마음을 하루만 늦춰 보세요. 병화의 불은 한 번 식으면 다시 붙이기 어렵습니다." },
    3: { title: "어둠을 밝히는 등불", key: "집중", animalish: "불",
      desc: "정화는 크게 타오르기보다 오래 비추는 사람입니다. 겉은 차분해 보이지만 안쪽에는 섬세한 관찰이 끊임없이 돌아갑니다.",
      strength: "집중과 배려. 한 사람의 작은 변화를 누구보다 먼저 알아차립니다.",
      shadow: "혼자 삭이는 시간이 길어지면 생각이 깊어지는 대신 좁아집니다.",
      love: "한 사람에게만 깊게 쏟는 타입입니다. 다만 확인받고 싶은 마음이 커서 표현이 시험처럼 비칠 때가 있습니다.",
      money: "안정 지향. 크게 잃지 않지만, 기회가 왔을 때 망설여 놓치는 경우가 있습니다.",
      work: "전문직·연구·상담처럼 깊이 파고드는 일. '잘하는 것'으로 인정받는 자리를 원합니다.",
      advice: "생각을 말로 꺼내는 연습이 필요합니다. 등불은 보여야 빛이 됩니다." },
    4: { title: "움직이지 않는 큰 산", key: "지속", animalish: "흙",
      desc: "무토는 쉽게 흔들리지 않는 중심입니다. 말수가 적고 판단이 느린 대신, 한 번 정한 것은 오래 지킵니다.",
      strength: "신뢰와 지속력. 사람들이 기대는 자리에 자연히 서게 됩니다.",
      shadow: "변화 앞에서 몸이 굳습니다. '지금이 아니다'라는 이유로 시작을 미루다 때를 놓칩니다.",
      love: "표현보다 행동으로 마음을 보입니다. 다만 상대는 그 행동을 말로 확인받고 싶어 합니다.",
      money: "축적형입니다. 크게 잃지 않는 대신 크게 벌 기회도 천천히 옵니다.",
      work: "관리·운영처럼 신뢰가 필요한 자리. 판을 새로 짜기보다 판을 지키는 데 강합니다.",
      advice: "작은 변화를 일부러 만들어 보세요. 산도 계절이 바뀌어야 새 옷을 입습니다." },
    5: { title: "사람을 키우는 기름진 밭", key: "현실", animalish: "흙",
      desc: "기토는 사람을 키우는 땅입니다. 눈치가 빠르고 실속이 있으며, 겉으로 드러나지 않는 자리에서 판을 정리합니다.",
      strength: "현실 감각과 수용력. 누구와도 무난하게 어울리며 실무를 흔들림 없이 굴립니다.",
      shadow: "속을 잘 드러내지 않아 계산적으로 보일 수 있습니다. 거절을 어려워해 일이 쌓입니다.",
      love: "챙기고 맞춰 주는 다정함입니다. 다만 서운함을 말하지 않아 관계가 조용히 식는 경우가 있습니다.",
      money: "생활 속 저축과 관리에 강합니다. 다만 큰 결정 앞에서는 지나치게 오래 재어 봅니다.",
      work: "총무·운영·서비스. 여러 사람의 요구를 조율하는 자리에서 대체 불가능해집니다.",
      advice: "지키는 것만으로는 부족한 때가 있습니다. 밭도 때로 갈아엎어야 다음 수확이 큽니다." },
    6: { title: "벼려진 칼", key: "결단", animalish: "쇠",
      desc: "경금은 결단의 사람입니다. 옳고 그름이 분명하고, 아니라고 생각하면 즉시 정리합니다.",
      strength: "결단과 실행. 미룰 수 없는 일을 미루지 않습니다.",
      shadow: "말이 곧게 뻗어 상처가 됩니다. 옳은 말을 틀린 방식으로 하는 것이 약점입니다.",
      love: "솔직하고 시원한 관계를 원합니다. 다만 감정보다 결론을 먼저 말해 서운함을 만듭니다.",
      money: "수익 구조를 빨리 읽습니다. 다만 손절이 빠른 만큼 오래 키우는 힘은 약합니다.",
      work: "법·기술·영업 등 기준이 분명한 일. 모호한 조직 문화에서 답답함을 크게 느낍니다.",
      advice: "한 박자 쉬고 말하세요. 칼은 뽑는 순간보다 넣는 순간이 더 어렵습니다." },
    7: { title: "빛나는 보석, 그리고 바늘", key: "정밀", animalish: "쇠",
      desc: "신금은 섬세함과 예리함을 함께 가진 사람입니다. 겉은 부드럽지만 판단은 정밀하고, 자기 기준이 높습니다.",
      strength: "미적 감각과 완성도. 남들이 지나치는 결점을 먼저 봅니다.",
      shadow: "스스로에게 엄격한 만큼 타인에게도 기준이 높아 관계에 피로가 쌓입니다.",
      love: "좋아할수록 까다로워집니다. 애정이 '고쳐 주고 싶은 마음'으로 나올 때가 있습니다.",
      money: "가치 있는 것에 아낌없이 씁니다. 취향 소비가 많아 통장 관리가 필요합니다.",
      work: "디자인·편집·분석·의료처럼 정밀함이 값을 갖는 일.",
      advice: "완벽하지 않아도 내놓는 연습. 보석은 세공이 끝나야 빛나지만, 세공만 하다 끝나면 아무도 못 봅니다." },
    8: { title: "큰 강, 그리고 바다", key: "포용", animalish: "물",
      desc: "임수는 넓게 흐르는 사람입니다. 생각이 많고 스케일이 크며, 사람과 정보를 모으는 데 능합니다.",
      strength: "포용력과 기획력. 큰 그림을 그리고 사람을 배치합니다.",
      shadow: "흐름을 따라가다 보면 정작 자기 자리를 잃습니다. 시작은 많은데 마무리가 적습니다.",
      love: "자유를 존중하는 관계를 원합니다. 다만 감정을 깊게 말하지 않아 상대가 불안해합니다.",
      money: "돈의 흐름을 보는 눈이 있습니다. 다만 여러 판을 동시에 벌여 관리가 흐트러집니다.",
      work: "전략·기획·유통·콘텐츠. 판을 키우는 일에서 강합니다.",
      advice: "하나를 골라 끝까지. 강도 때로는 둑이 있어야 바다가 됩니다." },
    9: { title: "조용히 스며드는 이슬비", key: "직관", animalish: "물",
      desc: "계수는 드러나지 않게 스며드는 사람입니다. 감수성이 높고, 말보다 분위기로 사람을 읽습니다.",
      strength: "직관과 섬세함. 남들이 놓친 감정의 결을 잡아냅니다.",
      shadow: "생각이 많아 결정이 늦고, 상처를 오래 담아 둡니다.",
      love: "조용히 깊어지는 사랑입니다. 다만 상대가 표현을 못 읽으면 '관심이 없다'고 오해합니다.",
      money: "새는 돈을 잘 막지 못합니다. 감정 소비가 지출로 이어집니다.",
      work: "글·상담·기획·연구. 조용히 깊이 파고드는 일에서 힘을 냅니다.",
      advice: "오늘 느낀 것을 오늘 말하세요. 이슬은 모이면 강이 되지만, 흩어지면 아무것도 남지 않습니다." }
  };

  var EL_TEXT = {
    0: { name: "목", theme: "성장과 시작",
      lack: "시작의 동력이 약해 결정을 미루기 쉽습니다. 새로운 것을 배우거나 몸을 움직이는 습관이 곧 보완입니다.",
      over: "밀어붙이는 힘이 세져 상대의 속도를 놓치기 쉽습니다. 기다리는 연습이 필요합니다.",
      good: "새로운 일을 벌이고 키우는 힘이 균형 있게 작동합니다." },
    1: { name: "화", theme: "열정과 표현",
      lack: "속으로만 삭히고 표현이 늦습니다. 좋아하는 것과 고마운 것을 말로 꺼내는 것이 보완입니다.",
      over: "감정의 진폭이 커지고 쉽게 지칩니다. 비어 있는 시간을 일정에 먼저 넣어 두세요.",
      good: "열정이 오래 타면서도 주변을 태우지 않는 상태입니다." },
    2: { name: "토", theme: "중심과 신뢰",
      lack: "중심이 흔들려 주변 반응에 휩쓸리기 쉽습니다. 루틴과 마감을 정해 두는 것이 보완입니다.",
      over: "변화를 미루고 제자리를 지키려 합니다. 작은 새로움을 일부러 만들어 보세요.",
      good: "중심이 잡혀 있어 사람들이 기대는 자리가 됩니다." },
    3: { name: "금", theme: "결단과 기준",
      lack: "끊어야 할 것을 못 끊습니다. 정리와 마감의 규칙을 정해 두세요.",
      over: "기준이 날카로워 자신과 남을 함께 벼립니다. 봐주는 여유가 보완입니다.",
      good: "기준과 유연함이 함께 있어 판단이 흔들리지 않습니다." },
    4: { name: "수", theme: "지혜와 흐름",
      lack: "쉬지 않고 달리다 지칩니다. 혼자 생각하는 시간을 확보하는 것이 보완입니다.",
      over: "생각이 많아 실행이 늦습니다. 작은 결정부터 바로 해 보세요.",
      good: "생각이 행동으로 이어지는 흐름이 살아 있습니다." }
  };

  var SIP_TEXT = {
    비견: "자기 힘으로 서는 힘", 겁재: "경쟁 속에서 몫을 지키는 힘",
    식신: "편안히 풀어내는 재능", 상관: "기존 질서를 흔드는 표현력",
    편재: "판을 키우는 재물운", 정재: "쌓아 가는 재물운",
    편관: "압박을 견디고 뚫는 힘", 정관: "질서와 신뢰로 얻는 자리",
    편인: "비정형의 직관과 학습", 정인: "기반을 다지는 배움과 보호"
  };

  var EL_JONG = [true, false, false, true, false];
  function elI(i) { return EL_JONG[i] ? "이" : "가"; }
  var STEM_JONG = [true, true, true, true, false, false, true, true, true, false];
  function stemWa(i) { return STEM_JONG[i] ? "과" : "와"; }
  function elEul(i) { return EL_JONG[i] ? "을" : "를"; }
  function elEun(i) { return EL_JONG[i] ? "은" : "는"; }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  /* ---------- 메인 ---------- */
  function compute(opt) {
    var y = opt.y, mo = opt.m, d = opt.d, h = opt.h, mi = opt.mi;
    var unknown = !!opt.unknownTime;
    if (unknown) { h = 12; mi = 0; }

    var p = pillars(y, mo, d, h, mi);
    if (unknown) p.hour = null;

    var el = elementStats(p);
    var dm = p.day.stem;
    var master = MASTER[dm];
    var gender = opt.gender === "f" ? "f" : "m";
    var du = daeun(p, y, mo, d, h, mi, gender, unknown);
    var sal = sals(p);
    var theme = opt.theme || "classic";

    var now = new Date();
    var thisYear = now.getFullYear();
    var yearGz = { stem: mod(thisYear - 4, 10), branch: mod(thisYear - 4, 12) };
    var curDu = null;
    for (var i = 0; i < du.list.length; i++) {
      if (thisYear - y >= du.list[i].fromAge && thisYear - y <= du.list[i].toAge) curDu = du.list[i];
    }

    // 십성 분포
    var sipCount = {};
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (!p[k]) return;
      var s = sipsungOf(dm, p[k].stem);
      sipCount[s] = (sipCount[s] || 0) + 1;
    });
    var sipTop = Object.keys(sipCount).sort(function (a, b) { return sipCount[b] - sipCount[a]; });

    var r = rng(hash([y, mo, d, h, mi, opt.name || "", theme].join("-")));
    var lunar = solarToLunar(y, mo, d);

    // ---------- 문장 ----------
    var nameCall = opt.name ? (opt.name + " 님") : "그대";
    var dmEl = STEM_EL[dm];
    var hourNote = unknown
      ? "태어난 시각을 적지 않으셨으니 시주를 비워 두고 세 기둥으로 읽었습니다. 시주가 들어오면 말년과 자녀의 결이 조금 달라집니다."
      : "시주까지 네 기둥이 모두 서 있습니다. 여덟 글자가 온전한 사주는 읽는 결도 또렷합니다.";

    var greetOpen = pick([
      "어서 오시게. 등불은 이미 켜 두었네.",
      "밤이 깊었는데, 그대의 별이 먼저 찾아왔군.",
      "이 자리에 앉게. 차는 내가 따르겠네."
    ], r);

    var balanceLine;
    if (el.missing.length > 0) {
      balanceLine = "여덟 글자에 " + el.missing.map(function (i) { return EL[i]; }).join("·") + " 기운이 아예 없습니다. 비어 있는 자리는 약점이 아니라, 평생 그 자리를 채우는 방식으로 삶이 짜여 있다는 뜻입니다.";
    } else if (el.counts[el.strongest] >= el.counts[el.weakest] + 3) {
      balanceLine = EL[el.strongest] + " 기운이 " + el.counts[el.strongest] + "개로 가장 강하고 " + EL[el.weakest] + " 기운이 " + el.counts[el.weakest] + "개로 가장 약합니다. 한쪽으로 기울어진 만큼 그 방향의 재능이 크고, 반대편이 인생의 숙제가 됩니다.";
    } else {
      balanceLine = "다섯 기운이 비교적 고르게 퍼져 있습니다. 크게 치우치지 않은 사주는 어느 자리에 놓여도 자기 몫을 만들어 내는 힘이 있습니다.";
    }

    var ch = {};

    ch.greeting = greetOpen + " 그대의 일간은 " + STEM[dm] + "(" + STEM_KO[dm] + "), " + EL[dmEl] + "의 기운을 가진 '" + master.title + "'이네.";

    ch.container = {
      title: "1장 · 타고난 그릇",
      lead: "일간 " + STEM[dm] + EL_HANJI[dmEl] + " — " + master.title,
      body: [master.desc, master.strength, "그림자: " + master.shadow],
      quote: master.advice
    };

    ch.balance = {
      title: "2장 · 오행의 균형",
      lead: "여덟 글자의 다섯 기운",
      body: [balanceLine,
        EL[el.strongest] + "(" + EL_TEXT[el.strongest].theme + ")" + elI(el.strongest) + " 강한 사람은 " + EL_TEXT[el.strongest].over,
        EL[el.weakest] + "(" + EL_TEXT[el.weakest].theme + ")" + elI(el.weakest) + " 약한 자리는 " + EL_TEXT[el.weakest].lack],
      slots: el.counts
    };

    // 테마별 유료 장
    if (theme === "love") {
      var spouse = p.day.branch;
      var spouseEl = BRANCH_EL[spouse];
      ch.l1 = {
        title: "3장 · 그대가 끌리는 사람",
        lead: "배우자 자리 — " + BRANCH[spouse] + "(" + BRANCH_KO[spouse] + ") " + EL[spouseEl],
        body: [
          "일지(배우자 자리)에 " + BRANCH[spouse] + "이 앉아 있습니다. 이 자리는 그대가 평생 옆에 두고 싶어 하는 사람의 결을 보여 줍니다. " + EL[spouseEl] + "의 기운을 가진 사람 — 그 기운을 삶의 방식으로 삼는 사람 — 에게서 안정을 느끼는 편입니다.",
          "그런데 실제로 그대를 흔드는 사람은 조금 다릅니다. " + EL[el.weakest] + elI(el.weakest) + " 약한 사주는 그 기운을 가진 사람에게 무의식적으로 끌립니다. 그래서 '편한 사람'과 '끌리는 사람'이 자주 갈라집니다.",
          master.love
        ],
        quote: "끌림은 약한 기운이 부르는 소리이고, 오래가는 인연은 일지가 데려오는 사람입니다."
      };
      ch.l2 = {
        title: "4장 · 관계의 습관",
        lead: "가까워질수록 드러나는 결",
        body: [
          "그대의 사주에서 가장 자주 쓰이는 힘은 '" + master.key + "'입니다. 그래서 가까운 사이에서도 그 힘이 먼저 나옵니다. 상대가 그 결을 알아보면 관계가 깊어지고, 모르면 '나를 생각하지 않는다'는 오해가 됩니다.",
          "가장 조심할 지점입니다. " + master.shadow,
          "올해(" + thisYear + "년, " + STEM[yearGz.stem] + BRANCH[yearGz.branch] + ")의 기운은 " + EL[BRANCH_EL[yearGz.branch]] + "입니다. " + (BRANCH_EL[yearGz.branch] === el.weakest ? "그대에게 부족했던 기운이 들어오는 해입니다. 새로운 인연이 자연스럽게 스며들 수 있으니, 문을 닫아 두지 마세요." : "이미 넘치는 기운이 다시 들어오는 해입니다. 관계에서 속도를 늦추고 상대의 말을 끝까지 듣는 것이 관건입니다.")
        ],
        quote: "관계는 고백이 아니라 반복입니다. 같은 말을 다른 온도로 다시 하는 사람이 오래 남습니다."
      };
      ch.l3 = {
        title: "5장 · 인연이 들어오는 때",
        lead: "대운과 세운으로 본 시기",
        body: [
          "현재 그대는 " + (curDu ? curDu.fromAge + "~" + curDu.toAge + "세 대운(" + STEM[curDu.stem] + BRANCH[curDu.branch] + ")" : du.startAge + "세부터 시작하는 첫 대운") + "에 있습니다." + (curDu ? " 이 10년은 " + EL[STEM_EL[curDu.stem]] + "의 기운이 삶의 바탕이 되는 시기입니다." : ""),
          "인연은 대개 배우자 자리가 움직이는 해에 찾아옵니다. " + thisYear + "년과 " + (thisYear + 1) + "년 사이, " + BRANCH[(p.day.branch + 6) % 12] + "·" + BRANCH[(p.day.branch + 1) % 12] + "의 기운이 도는 달 — 대개 봄과 가을의 문턱 — 에 사람을 만날 자리가 생깁니다.",
          "다만 시기는 문을 두드릴 뿐입니다. 그대에게 필요한 것은 조언이 아니라 습관입니다 — " + master.advice
        ],
        quote: "때를 기다리는 사람에게는 때가 오지 않습니다. 문을 열어 둔 사람에게만 사람이 들어옵니다."
      };
    } else if (theme === "wealth") {
      var jae = ["편재", "정재"].filter(function (k) { return sipCount[k]; });
      ch.l1 = {
        title: "3장 · 돈의 그릇",
        lead: "재성(財星)으로 본 재물 구조",
        body: [
          (jae.length ? "그대의 여덟 글자에는 " + jae.join("·") + "가 " + (sipCount[jae[0]] + (sipCount[jae[1]] || 0)) + "개 있습니다. " + (jae.indexOf("편재") >= 0 ? "편재는 판을 키워 크게 버는 재물운, " : "") + (jae.indexOf("정재") >= 0 ? "정재는 새지 않게 쌓는 재물운입니다. " : "") + (jae.length > 1 ? "두 결이 함께 있으면 벌이와 관리를 동시에 할 수 있는 드문 구조입니다." : "이 하나의 결이 그대의 재물 방식을 끝까지 정합니다.")
              : "여덟 글자에 재성(財星)이 뚜렷하게 드러나지 않습니다. 이는 돈이 없다는 뜻이 아니라, 돈이 '일과 사람'을 통해 들어오는 구조라는 뜻입니다. 직접 쫓을수록 멀어지고, 잘하는 일을 깊게 할수록 따라옵니다."),
          master.money,
          "돈이 새는 자리는 " + EL[el.strongest] + elI(el.strongest) + " 넘치는 데서 옵니다. " + EL_TEXT[el.strongest].over
        ],
        quote: "재물은 그릇의 크기만큼 담깁니다. 그릇을 키우는 일은 결국 사람을 대하는 방식입니다."
      };
      ch.l2 = {
        title: "4장 · 돈이 새는 세 곳",
        lead: "지출의 결을 읽다",
        body: [
          "첫째, " + EL[el.strongest] + "의 소비. " + EL_TEXT[el.strongest].theme + " 쪽으로 마음이 쏠려, 계획에 없던 지출이 생깁니다. 결제 전 하루만 두는 규칙이면 절반은 막힙니다.",
          "둘째, 사람을 위한 지출. " + (el.counts[0] >= 2 ? "목 기운이 강해 관계를 넓히는 데 쓰는 돈이 많습니다. 이 지출은 낭비가 아니라 투자이지만, 이름 붙여 두지 않으면 새는 돈이 됩니다." : "인연에 쓰는 돈은 그대에게 손해가 아닙니다. 다만 경계를 정해 두지 않으면 조용히 커집니다."),
          "셋째, " + EL[el.weakest] + "의 부재. " + EL_TEXT[el.weakest].lack
        ],
        quote: "버는 힘은 재능이고, 남기는 힘은 습관입니다. 재능은 타고나도 습관은 오늘 정할 수 있습니다."
      };
      ch.l3 = {
        title: "5장 · 재물운의 시기",
        lead: (curDu ? "지금 " + STEM[curDu.stem] + BRANCH[curDu.branch] + " 대운" : "첫 대운") + "과 향후 3년",
        body: [
          (curDu ? "지금의 대운은 " + EL[STEM_EL[curDu.stem]] + "의 기운이 바탕입니다. " + (STEM_EL[curDu.stem] === 3 || STEM_EL[curDu.stem] === 4 ? "금·수(쇠와 물)의 흐름은 계산과 흐름을 읽는 힘을 키웁니다. 숫자로 확인되는 수익, 계약, 거래에서 기회가 옵니다." : "이 기운은 사람과 판을 움직이는 방식으로 수익을 만듭니다. 혼자보다 함께할 때 돈이 커집니다.") : ""),
          thisYear + "년(" + STEM[yearGz.stem] + BRANCH[yearGz.branch] + ")은 " + EL[BRANCH_EL[yearGz.branch]] + "의 해입니다. " + (BRANCH_EL[yearGz.branch] === STEM_EL[STEM_EL[dm]] ? "그대의 일간과 같은 결이 도는 해라, 벌이는 커지지만 지출도 같이 커집니다. 3월과 9월에 큰 지출이 몰립니다." : "수익의 구조를 손볼 수 있는 해입니다. 새로운 수입원 하나를 실험해 볼 만합니다."),
          "다음 3년 중 " + (thisYear + 1) + "년이 재물의 문이 가장 크게 열리는 해입니다. 그 전에 부채와 고정비를 정리해 두면 문을 지나온 돈이 남습니다."
        ],
        quote: "돈은 시기를 타고 옵니다. 시기를 아는 사람은 조급해하지 않고, 준비한 사람만 그 문을 지나갑니다."
      };
    } else if (theme === "dawn") {
      ch.l1 = {
        title: "3장 · 10년의 큰 문",
        lead: (curDu ? "지금의 대운 — " + STEM[curDu.stem] + BRANCH[curDu.branch] + " (" + curDu.fromAge + "~" + curDu.toAge + "세)" : "첫 대운"),
        body: [
          "대운은 10년마다 바뀌는 삶의 배경입니다. " + (du.forward ? "그대는 순행 대운으로, 월주 " + STEM[p.month.stem] + BRANCH[p.month.branch] + "에서 다음 간지로 흘러갑니다." : "그대는 역행 대운으로, 월주 " + STEM[p.month.stem] + BRANCH[p.month.branch] + "에서 이전 간지로 거슬러 흘러갑니다."),
          (curDu ? "지금의 " + STEM[curDu.stem] + BRANCH[curDu.branch] + " 대운은 " + EL[STEM_EL[curDu.stem]] + "·" + EL[BRANCH_EL[curDu.branch]] + "의 결입니다. " + EL_TEXT[STEM_EL[curDu.stem]].theme + "이 삶의 중심이 되는 10년, 그 사이에 " + (curDu.toYear - thisYear) + "년이 남아 있습니다." : "첫 대운은 " + du.startAge + "세에 시작합니다."),
          "대운이 바뀌는 해는 대개 삶의 형태가 한 번 바뀝니다. 이사, 이직, 관계의 재편 같은 일이 겹치는 때입니다."
        ],
        quote: "운은 문이지 길이 아닙니다. 문을 지나 어디로 갈지는 그대가 정합니다."
      };
      ch.l2 = {
        title: "4장 · 다가오는 3년",
        lead: thisYear + " · " + (thisYear + 1) + " · " + (thisYear + 2) + "년의 기운",
        body: (function () {
          var out = [];
          for (var k = 0; k < 3; k++) {
            var yy = thisYear + k, s = mod(yy - 4, 10), b = mod(yy - 4, 12);
            var si = sipsungOf(dm, s);
            out.push(yy + "년 " + STEM[s] + BRANCH[b] + " — " + SIP_TEXT[si] + "이 들어오는 해. " + (STEM_EL[s] === STEM_EL[dm] ? "내 힘이 세지는 때라 밀어붙이면 결과가 나오지만, 주변과 부딪히기 쉽습니다." : "바깥의 힘이 들어오는 때라 기회는 오지만 내 리듬을 잃지 않는 것이 중요합니다."));
          }
          return out;
        })(),
        quote: "3년은 짧지만, 방향이 맞으면 인생의 결을 바꾸기에 충분합니다."
      };
      ch.l3 = {
        title: "5장 · 놓치면 안 될 것",
        lead: "이 대운에서 반드시 챙겨야 할 한 가지",
        body: [
          "그대의 사주에서 가장 약한 " + EL[el.weakest] + elEun(el.weakest) + " 평생의 숙제이자, 이 대운에서 열리는 문입니다. " + EL_TEXT[el.weakest].lack,
          master.advice,
          (curDu ? "특히 " + (curDu.fromYear + 2) + "년과 " + (curDu.fromYear + 7) + "년, 같은 결의 해가 두 번 옵니다. 그때 결정한 일이 이 10년의 방향을 정합니다." : "대운이 시작되는 해에 결정한 일이 그 10년의 방향을 정합니다.")
        ],
        quote: "좋은 운은 큰일이 아니라 작은 습관을 통해 들어옵니다."
      };
    } else {
      ch.l1 = {
        title: "3장 · 여덟 글자의 구조",
        lead: "십성으로 본 타고난 역할",
        body: [
          "그대의 여덟 글자에서 가장 많이 겹친 것은 " + sipTop.slice(0, 2).join("·") + "입니다. " + SIP_TEXT[sipTop[0]] + "이 삶의 기본 동력으로 작동합니다.",
          sipTop.length > 1 ? "그리고 " + SIP_TEXT[sipTop[1]] + "이 뒤에서 받쳐 줍니다. 이 둘이 함께 있을 때 그대는 가장 자연스럽게 움직입니다." : "",
          "태어난 계절은 " + BRANCH[p.month.branch] + "월, " + EL[BRANCH_EL[p.month.branch]] + "의 기운이 짙은 때입니다. 이 계절의 결이 그대가 세상을 대하는 방식의 바탕이 됩니다."
        ],
        quote: "사주는 명령이 아니라 지도입니다. 지도는 길을 보여 주지만 걷는 것은 사람입니다."
      };
      ch.l2 = {
        title: "4장 · 강점과 약점",
        lead: "가장 잘 쓰이는 자리, 가장 조심할 자리",
        body: [
          master.strength,
          master.work,
          "반대로 " + master.shadow,
          "이 사주에서 반복되는 패턴은 '잘하다가 한 번에 무너지는' 방식입니다. 무너지는 지점은 대개 " + EL[el.strongest] + elI(el.strongest) + " 과열될 때입니다. " + EL_TEXT[el.strongest].over
        ],
        quote: "강점을 더 강하게 만드는 것보다, 강점이 사람을 해치지 않게 다듬는 것이 오래 갑니다."
      };
      ch.l3 = {
        title: "5장 · 올해와 내년",
        lead: thisYear + "년 · " + STEM[yearGz.stem] + BRANCH[yearGz.branch] + "(" + KO_STEM[yearGz.stem] + KO_BRANCH[yearGz.branch] + ")의 문",
        body: [
          "올해는 " + EL[BRANCH_EL[yearGz.branch]] + "의 기운이 도는 해입니다. 그대의 일간 " + STEM[dm] + "과 " + (sipsungOf(dm, yearGz.stem) === "비견" || sipsungOf(dm, yearGz.stem) === "겁재" ? "같은 결이라 자기 힘이 강해지는 해입니다. 밀고 나가되 독단이 되지 않도록 조심하세요." : "다른 결이라 바깥에서 자극이 들어오는 해입니다. 낯선 제안을 한 번 받아들여 볼 만합니다."),
          "흐름은 상반기에 결정되고 하반기에 결실을 봅니다. " + (el.missing.length ? "부족한 " + EL[el.missing[0]] + elEul(el.missing[0]) + " 채우는 활동(새로운 배움, 이동, 사람 만남)이 운을 열어 줍니다." : "가장 약한 " + EL[el.weakest] + elEul(el.weakest) + " 채우는 활동이 운을 열어 줍니다."),
          "내년은 " + "지금 준비한 것이 형태를 갖추는 해입니다. 결실은 그다음 해에 옵니다."
        ],
        quote: "좋은 해는 기다리는 사람에게 오지 않습니다. 준비한 사람에게만 그 해가 좋은 해가 됩니다."
      };
    }

    return {
      input: {
        name: opt.name || "", gender: gender, calendar: opt.calendar || "solar",
        y: y, m: mo, d: d, h: opt.h, mi: opt.mi, unknownTime: unknown
      },
      solar: { y: y, m: mo, d: d },
      lunar: lunar,
      pillars: p,
      dayMaster: { stem: dm, element: dmEl, title: master.title, key: master.key },
      elements: el,
      sipseong: { count: sipCount, top: sipTop },
      daeun: du, currentDaeun: curDu,
      sals: sal,
      yearGz: yearGz, thisYear: thisYear,
      age: thisYear - y,
      hourNote: hourNote,
      chapters: ch,
      nameCall: nameCall
    };
  }

  window.WHD = {
    compute: compute, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    pillars: pillars, jdn: jdn, termMin: termMin, leapMonth: leapMonth,
    STEM: STEM, BRANCH: BRANCH, EL: EL, ANIMAL: ANIMAL, KO_STEM: KO_STEM, KO_BRANCH: KO_BRANCH, BRANCH_EL: BRANCH_EL, STEM_EL: STEM_EL,
    sipsungOf: sipsungOf,
    MASTER: MASTER, EL_TEXT: EL_TEXT, SIP_TEXT: SIP_TEXT,
    mod: mod, solarToLunar: solarToLunar
  };
})();
