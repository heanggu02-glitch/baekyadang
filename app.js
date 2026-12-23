/* 白夜堂 출시판 — 매장 · 상품 상세 · 명부 · 심층 리딩 · 모의 결제
   계산: data.js + engine.js, 심층 해석: reading.js, 상품 정보: catalog.js */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ESC = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  };
  var won = function (n) { return "₩" + Number(n).toLocaleString("ko-KR"); };
  var pct = function (p, o) { return Math.round((1 - p / o) * 100); };

  var C = window.BYD_CATALOG;
  var K_INPUT = "whd.input.v1", K_UNLOCK = "whd.unlock.v1", K_HISTORY = "whd.history.v1";
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  /* ?guest=1 — 이 기기의 명부·열람·기록을 지우고 주소창에서도 지운다
     (주소에 남겨 두면 같은 화면에서 코드로 연 뒤에도 잠금으로 보인다) */
  var GUEST = location.search.indexOf("guest=1") >= 0;
  if (GUEST) {
    try {
      [K_INPUT, K_UNLOCK, K_HISTORY, "whd.pay.pending.v1", "whd.pay.wait.v1", "whd.pay.done.v1"].forEach(function (k) {
        localStorage.removeItem(k);
      });
    } catch (e) {}
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }

  var state = {
    product: "classic", cat: "all", reading: null, partner: null,
    cal: "solar", gender: "m", concern: "",
    detailTab: "intro", payOpt: "single", method: "card",
    chapters: [], unlockedNow: false
  };

  function prod(id) {
    for (var i = 0; i < C.products.length; i++) if (C.products[i].id === id) return C.products[i];
    return C.products[0];
  }
  function personaOf(p) { return C.personas[p.persona] || C.personas.yeonseo; }
  function productImage(id) {
    var map = {
      classic: "assets/portrait.webp", love: "assets/panel-fate.webp",
      wealth: "assets/panel-scroll.webp", dawn: "assets/panel-elements.webp",
      match: "assets/panel-fate.webp", marriage: "assets/panel-scroll.webp",
      timing: "assets/panel-elements.webp", lifetime: "assets/portrait.webp",
      "dawn-mini": "assets/panel-elements.webp", "love-mini": "assets/panel-fate.webp"
    };
    return map[id] || "assets/portrait.webp";
  }
  function panelMedia(name, alt) {
    var v = (window.BYD_CONFIG && window.BYD_CONFIG.video && window.BYD_CONFIG.video.panels) || {};
    if (v[name]) {
      return '<video src="' + v[name] + '" poster="assets/' + name + '.webp" autoplay muted loop playsinline preload="metadata" aria-label="' + ESC(alt) + '"></video>';
    }
    return '<img src="assets/' + name + '.webp" alt="' + ESC(alt) + '">';
  }

  function panelName(id) { return (panelFor(id) || "assets/panel-elements.webp").replace(/^assets\//, "").replace(/\.webp$/, ""); }
  function panelFor(id) {
    var map = {
      classic: "assets/panel-elements.webp", love: "assets/panel-fate.webp",
      wealth: "assets/panel-scroll.webp", dawn: "assets/panel-elements.webp",
      match: "assets/panel-fate.webp", marriage: "assets/panel-scroll.webp",
      timing: "assets/panel-elements.webp", lifetime: "assets/panel-elements.webp"
    };
    return map[id] || "assets/panel-elements.webp";
  }

  /* ================= 움직이는 그림 ================= */
  var REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  (function stars() {
    var sky = $("#sky"), n = 34, html = "";
    for (var i = 0; i < n; i++) {
      var x = Math.random() * 100, y = Math.random() * 100, s = Math.random() < .85 ? 2 : 3;
      var d = (Math.random() * 5).toFixed(1), o = (.12 + Math.random() * .3).toFixed(2);
      html += '<i class="star" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;width:' + s + 'px;height:' + s + 'px;opacity:' + o + ';animation-delay:' + d + 's"></i>';
    }
    sky.innerHTML = html;
  })();

  function fillMotes(el, n) {
    if (!el || el.getAttribute("data-filled")) return;
    el.setAttribute("data-filled", "1");
    var html = "";
    for (var i = 0; i < n; i++) {
      var x = (Math.random() * 94 + 2).toFixed(1), y = (Math.random() * 62).toFixed(1);
      var d = (7 + Math.random() * 7).toFixed(1), delay = (Math.random() * 9).toFixed(1);
      var dx = (Math.random() * 28 - 14).toFixed(0);
      html += '<i style="--x:' + x + '%;--y:' + y + '%;--d:' + d + 's;--delay:-' + delay + 's;--dx:' + dx + 'px"></i>';
    }
    el.innerHTML = html;
  }

  var liveIO = null;
  function setupPanels() {
    var panels = $$(".panelimg");
    if (liveIO) { liveIO.disconnect(); liveIO = null; }
    if (REDUCE || !("IntersectionObserver" in window)) return;
    liveIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var img = en.target.querySelector(".p-kb img");
        if (!img) return;
        img.style.animationPlayState = en.isIntersecting ? "running" : "paused";
      });
    }, { rootMargin: "80px 0px", threshold: 0 });
    panels.forEach(function (el) { liveIO.observe(el); });
  }

  var parEls = [], parTick = false;
  function collectParallax() {
    parEls = $$(".p-shift").map(function (el) { return { el: el, box: el.parentElement }; });
  }
  function parallax() {
    parTick = false;
    if (REDUCE) return;
    var vh = window.innerHeight || 1;
    for (var i = 0; i < parEls.length; i++) {
      var r = parEls[i].box.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var t = (r.top + r.height / 2 - vh / 2) / vh;
      var y = Math.max(-16, Math.min(16, -t * 18));
      parEls[i].el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
    }
  }
  function onParallaxScroll() {
    if (parTick) return;
    parTick = true;
    requestAnimationFrame(parallax);
  }
  window.addEventListener("scroll", onParallaxScroll, { passive: true });
  window.addEventListener("resize", onParallaxScroll, { passive: true });

  function heroMotes() {
    var cv = $("#hero-canvas");
    if (!cv || !cv.getContext || REDUCE) return;
    var ctx = cv.getContext("2d"), w = 1, h = 1, pts = [];
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() {
      var r = cv.parentElement.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make() {
      pts = [];
      var n = Math.round(Math.min(44, Math.max(16, w / 9)));
      for (var i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * w, y: Math.random() * h, r: .6 + Math.random() * 1.6,
          vx: (Math.random() - .5) * .1, vy: -(.07 + Math.random() * .2),
          a: .16 + Math.random() * .48, ph: Math.random() * Math.PI * 2, sp: .5 + Math.random() * 1.1
        });
      }
    }
    size(); make();
    window.addEventListener("resize", function () { size(); make(); });
    var t = 0, live = false;
    function frame() {
      if (!live) return;
      if (document.hidden) { requestAnimationFrame(frame); return; }
      t += .016;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx + Math.sin(t * p.sp + p.ph) * .16;
        p.y += p.vy;
        if (p.y < -14) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.x < -14) p.x = w + 10; else if (p.x > w + 14) p.x = -10;
        var tw = .55 + .45 * Math.sin(t * p.sp * 1.7 + p.ph);
        var al = p.a * tw;
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, "rgba(255,238,192," + (al * .95).toFixed(3) + ")");
        g.addColorStop(.45, "rgba(255,206,124," + (al * .32).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,190,100,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,248,222," + al.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .5, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    live = true;
    requestAnimationFrame(frame);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { if (!live) { live = true; requestAnimationFrame(frame); } }
          else { live = false; }
        });
      }, { threshold: 0 }).observe(cv);
    }
  }

  function setupMotion() {
    $$(".pm-fx").forEach(function (el) { fillMotes(el, 11); });
    setupPanels(); collectParallax(); parallax();
  }

  var io = null;
  function observeReveal() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .06 });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add("in"); }); }, 3000);
  }

  /* ================= 시트 · 토스트 ================= */
  var toastT = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg; el.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove("on"); }, 2200);
  }
  function openSheet(html) {
    $("#sheet-content").innerHTML = html;
    $("#sheet").scrollTop = 0;
    $("#backdrop").classList.add("on");
    $("#sheet").classList.add("on");
    document.body.style.overflow = "hidden";
  }
  function closeSheet() {
    $("#backdrop").classList.remove("on");
    $("#sheet").classList.remove("on");
    document.body.style.overflow = "";
  }
  $("#backdrop").addEventListener("click", closeSheet);

  /* ================= 이동 ================= */
  function go(view) {
    document.body.dataset.view = view;
    window.scrollTo(0, 0);
    if (view === "result") requestAnimationFrame(function () { observeReveal(); setupMotion(); });
  }

  /* ================= 홈 ================= */
  function renderTicker() {
    var i = 0, el = $("#ticker-text");
    function step() {
      var n = C.notices[i % C.notices.length];
      el.textContent = n.t + " — " + n.d;
      i++;
    }
    step();
    setInterval(step, 5200);
  }

  function renderNotices() {
    $("#notice-list").innerHTML = C.notices.map(function (n) {
      return '<div class="notice reveal"><span class="nt">' + ESC(n.tag) + '</span>' +
        '<div class="nb"><b>' + ESC(n.t) + '</b>' + ESC(n.d) + '</div></div>';
    }).join("");
  }

  function priceLine(p, cls) {
    return '<div class="' + (cls || "price") + '"><b>' + won(p.price) + '</b></div>';
  }

  function renderBest() {
    var ids = ["dawn-mini", "love-mini", "classic"];
    $("#best-rail").innerHTML = ids.map(function (id, i) {
      var p = prod(id), ps = personaOf(p);
      return '<button class="card best reveal" data-open="' + p.id + '" style="--dl:' + (i * 70) + 'ms">' +
        '<span class="rank">' + ESC(p.badge || "비책") + '</span>' +
        '<div class="thumb"><img src="' + productImage(p.id) + '" alt="' + ESC(p.name) + '"></div>' +
        '<h3>' + ESC(p.name) + '</h3>' +
        '<p class="sub">' + ESC(p.sub) + '</p>' +
        priceLine(p) +
        '<div class="pick" style="color:var(--muted-2)">' + ESC(ps.name) + ' · ' + ESC(p.volume.split(" · ")[0]) + '</div>' +
        '</button>';
    }).join("");
  }

  function renderChips() {
    $("#chips").innerHTML = C.categories.map(function (c) {
      var on = state.cat === c.id;
      return '<button class="chip" data-cat="' + c.id + '" aria-pressed="' + on + '"><b>' + c.n + '</b>' + ESC(c.name) + '</button>';
    }).join("");
    $$("#chips .chip").forEach(function (b) {
      b.addEventListener("click", function () {
        state.cat = b.getAttribute("data-cat");
        renderChips(); renderGrid();
      });
    });
  }

  function renderGrid() {
    var list = C.products.filter(function (p) {
      return state.cat === "all" || p.cat.indexOf(state.cat) >= 0;
    });
    $("#grid-count").textContent = list.length + "권";
    $("#product-grid").innerHTML = list.map(function (p, i) {
      return '<button class="pcard reveal" data-open="' + p.id + '" style="--dl:' + (i * 45) + 'ms">' +
        '<div class="ph"><img src="' + productImage(p.id) + '" alt=""><span class="han">' + p.han + '</span>' +
        (p.badge ? '<span class="badge">' + ESC(p.badge) + '</span>' : '') + '</div>' +
        '<div class="pb"><h3>' + ESC(p.name) + '</h3>' +
        '<p class="ps">' + ESC(p.sub) + '</p>' +
        '<div class="pp"><b>' + won(p.price) + '</b></div>' +
        '<div class="pm">' + ESC(personaOf(p).name) + ' · ' + p.chapters.length + '장</div>' +
        '</div></button>';
    }).join("");
    $$("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () { openDetail(b.getAttribute("data-open")); });
    });
    observeReveal();
  }

  function renderBundles() {
    $("#bundles").innerHTML = C.bundles.map(function (b) {
      return '<button class="bundle" data-bundle="' + b.id + '">' +
        '<span class="bi">' + (b.items.length >= 8 ? "八" : b.items.length) + '</span>' +
        '<div class="bt"><b>' + ESC(b.name) + '</b><span>' + ESC(b.note) + ' · ' + ESC(b.badge) + '</span></div>' +
        '<div class="bp"><b>' + won(b.price) + '</b></div>' +
        '</button>';
    }).join("");
    $$("[data-bundle]").forEach(function (b) {
      b.addEventListener("click", function () { openDetail(prod(C.bundles.filter(function (x) { return x.id === b.getAttribute("data-bundle"); })[0].items[0]).id); });
    });
  }

  $$("[data-policy]").forEach(function (b) {
    b.addEventListener("click", function () { openPolicy(b.getAttribute("data-policy")); });
  });

  function openPolicy(kind) {
    var poly = C.policy, titles = { refund: "환불 · 청약철회", privacy: "개인정보 처리", notice: "AI · 재미 목적 고지" };
    var list = poly[kind] || [];
    openSheet('<h3 id="sheet-title">' + ESC(titles[kind] || "이용 안내") + '</h3>' +
      '<p class="sub2">白夜堂 · 약관 요약</p>' +
      '<div class="policy-box" style="margin-top:14px"><b>' + ESC(titles[kind]) + '</b>' +
      list.map(function (t) { return '<p>· ' + ESC(t) + '</p>'; }).join("") + '</div>' +
      '<div class="policy-box"><b>판매자 정보</b><p>백야당 (개인 판매자) · 문의는 그로블 상품 페이지 또는 인스타그램 @baekyadang_kr</p></div>' +
      '<button class="cta ghost-cta" data-close>닫기</button>');
    $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  }

  /* ================= 상품 상세 ================= */
  function openDetail(id) {
    state.product = id;
    state.detailTab = "intro";
    renderDetail();
    go("detail");
  }

  function renderDetail() {
    var p = prod(state.product), ps = personaOf(p);
    $("#detail-title").textContent = p.name;
    $("#detail-body").innerHTML =
      '<div class="d-hero"><img src="' + productImage(p.id) + '" alt="' + ESC(p.name) + '">' +
        '<div class="cap"><div class="han">第' + p.num + '篇 · ' + ps.name + '</div>' +
        '<h1>' + ESC(p.name) + '</h1><div class="who">' + ESC(ps.role) + ' · ' + ESC(p.volume) + '</div></div></div>' +
      '<div class="d-body">' +
        '<div class="d-price"><b>' + won(p.price) + '</b></div>' +
        '<div class="d-promise">' + ESC(p.promise) + '</div>' +
        '<div class="d-meta"><span><b>구성</b> ' + ESC(p.volume) + '</span>' +
          '<span><b>무료</b> 첫 1장</span><span><b>화자</b> ' + ESC(ps.name) + '</span></div>' +
        '<div class="tabs" role="tablist">' +
          tabBtn("intro", "소개") + tabBtn("toc", "목차 " + p.chapters.length) + tabBtn("rv", "후기") + tabBtn("faq", "FAQ · 이용") +
        '</div>' +
        '<div class="tabpane" data-pane="intro">' + paneIntro(p, ps) + '</div>' +
        '<div class="tabpane" data-pane="toc">' + paneToc(p) + '</div>' +
        '<div class="tabpane" data-pane="rv">' + paneReviews(p) + '</div>' +
        '<div class="tabpane" data-pane="faq">' + paneFaq(p) + '</div>' +
      '</div>';
    $("#buy-price").textContent = won(p.price);
    $("#buy-cta").textContent = "명부 적고 첫 1장 열기";
    switchTab(state.detailTab);
    $$("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { state.detailTab = b.getAttribute("data-tab"); switchTab(state.detailTab); });
    });
    observeReveal();
  }
  function tabBtn(id, label) {
    return '<button data-tab="' + id + '" role="tab" aria-selected="' + (state.detailTab === id) + '">' + ESC(label) + '</button>';
  }
  function switchTab(id) {
    $$("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === id)); });
    $$("[data-pane]").forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-pane") === id); });
  }
  function paneIntro(p, ps) {
    return '<div class="prose2">' + p.intro.map(function (t) { return "<p>" + ESC(t) + "</p>"; }).join("") + '</div>' +
      '<div class="h4">이 비책이 답하는 물음</div>' +
      '<div class="qlist">' + p.questions.map(function (q) { return '<div>' + ESC(q) + '</div>'; }).join("") + '</div>' +
      '<div class="h4">무료로 먼저 보는 것 / 열면 보는 것</div>' +
      '<div class="split"><div class="half"><b>무료 · 첫 1장</b><ul>' +
        p.free.slice(0, 1).map(function (t) { return "<li>" + ESC(t) + "</li>"; }).join("") + '</ul></div>' +
        '<div class="half"><b>열면 · ' + p.chapters.length + '장 전체</b><ul>' +
        p.paid.slice(0, 8).map(function (t) { return "<li>" + ESC(t) + "</li>"; }).join("") + '</ul></div></div>' +
      '<div class="h4">추천하는 사람</div>' +
      '<div class="qlist">' + p.target.map(function (q) { return '<div>' + ESC(q) + '</div>'; }).join("") + '</div>' +
      '<div class="d-promise" style="margin-top:16px">“' + ESC(p.persona === "hongyeon" ? "네가 왜 그 사람에게 끌리는지, 사주가 다 말해 줄 거야." :
        p.persona === "sangu" ? "돈은 쫓는 사람을 피하고, 아는 사람에게 붙네." :
        p.persona === "woro" ? "때는 기다리는 사람에게 오지 않아. 문을 열어 두는 사람에게만 와." :
        p.persona === "baekwol" ? "혼인은 자리와 때가 함께 움직일 때 이루어집니다." :
        "계산을 숨기지 않겠네. 숫자부터 보게.") + '”</div>' +
      '<div class="policy-box" style="margin-bottom:6px"><b>결제 안내</b><p>' + (payCfg().mode === "kmong"
        ? "그로블에서 결제하신 뒤, 판매자가 보낸 열람 코드를 넣으면 이 화면에서 바로 전체가 열립니다."
        : payCfg().mode === "manual"
        ? "오픈채팅 + 계좌이체 주문입니다. 주문서를 복사해 오픈채팅에 붙여 넣고 입금하시면, 입금 확인 후 " + (((window.BYD_CONFIG || {}).replyHours) || "24") + "시간 내에 리포트를 보내 드립니다."
        : "카드·간편결제로 결제하시면 이 자리에서 바로 전체가 열립니다. 오픈채팅 + 계좌이체 주문도 함께 받습니다.") + '</p></div>';
  }
  function paneToc(p) {
    return '<div class="toc-list">' + p.chapters.map(function (c, i) {
      var free = i < 3;
      return '<div class="toc-item"><span class="tn">第 ' + (i + 1) + ' 章</span>' +
        '<div class="tt"><b>' + ESC(c.t) + '</b><span>' + ESC(tocDesc(p, c, i)) + '</span></div>' +
        (free ? '<span class="free">무료</span>' : '<span class="lk">🔒</span>') + '</div>';
    }).join("") + '</div>' +
      '<div class="policy-box"><b>표 3종</b><p>원국표(천간·지지·지장간·십성·12운성·신살) · 대운 8구간 표 · 2026.12~2027.12 월별 표가 본문에 함께 들어갑니다.</p></div>';
  }
  function tocDesc(p, c, i) {
    var map = {
      wonguk: "여덟 글자와 숨은 글자(지장간), 12운성, 신살을 표로",
      johu: "궁통보감 조후 — 월령이 정한 필요한 글자와 삶의 리듬",
      hapchung: "원국·대운·세운의 합충형파해와 궁위(어느 자리가 움직이는가)",
      ilgan: "일간이 말하는 타고난 그릇과 그림자",
      ohaeng: "오행의 세력 비율, 신강·신약, 용신·희신·기신",
      sipseong: "천간에 드러난 십성의 분포와 역할",
      daewun: "10년마다 바뀌는 배경, 지금 구간과 다음 구간",
      seun: "2027 정미년의 십성·12운성·합충",
      monthly: "13개월을 한 달씩, 분기점과 결정의 달",
      work: "재능이 값을 갖는 자리와 피할 환경",
      money: "재성의 구조, 새는 세 곳, 돈이 도는 달",
      love: "배우자 자리와 인연이 움직이는 때",
      health: "오행 과부족으로 본 몸의 리듬",
      chejung: "용신을 일상에 두는 90일 실행표",
      inner: "상대가 보는 나와 내가 느끼는 나의 간격",
      pattern: "같은 자리에서 넘어지는 세 가지 습관",
      reunion: "헤어진 구조와 다시 이어지는 조건",
      partner: "상대의 원국과 두 사람의 일간 관계",
      timing: "옮기는 창과 머무는 달"
    };
    return map[c.r] || "이 사주의 결을 한 장으로";
  }
  function paneReviews(p) {
    if (!p.reviews || !p.reviews.length) {
      return '<div class="rv-note">아직 실제 구매 후기가 없습니다. 후기가 쌓이면 구매 인증을 거친 후기만 이곳에 게시합니다.</div>' +
        '<div class="policy-box"><b>후기 운영</b><p>예시·시범 후기는 게시하지 않습니다. 구매 인증을 남긴 사람의 후기만 올리고, 광고성 문구는 심사 후 내립니다.</p></div>';
    }
    return p.reviews.map(function (r) {
        return '<div class="rv"><div class="aw">' + ESC(r.n.slice(0, 1)) + '</div><div class="rc">' +
          '<div class="rh"><b>' + ESC(r.n) + '</b><span class="st">' + "★★★★★".slice(0, r.s) + '</span>' +
          '<span>' + ESC(r.at) + '</span></div>' +
          '<div class="rb">' + ESC(r.b) + '</div></div></div>';
      }).join("");
  }
  function paneFaq(p) {
    return '<div class="faq">' + p.faq.map(function (f) {
      return '<details><summary><q>Q</q><span>' + ESC(f.q) + '</span><i>+</i></summary><div class="an">' + ESC(f.a) + '</div></details>';
    }).join("") + '</div>' +
      '<div class="policy-box"><b>환불 · 청약철회</b>' + C.policy.refund.map(function (t) { return '<p>· ' + ESC(t) + '</p>'; }).join("") + '</div>' +
      '<div class="policy-box"><b>개인정보</b>' + C.policy.privacy.map(function (t) { return '<p>· ' + ESC(t) + '</p>'; }).join("") + '</div>' +
      '<div class="policy-box"><b>고지</b>' + C.policy.notice.map(function (t) { return '<p>· ' + ESC(t) + '</p>'; }).join("") + '</div>';
  }

  $("#detail-back").addEventListener("click", function () { go("home"); });
  $("#detail-other").addEventListener("click", function () { go("home"); setTimeout(function () { document.querySelector("#product-grid").scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); });
  $("#buy-cta").addEventListener("click", function () { openForm(state.product); });

  /* ================= 명부(폼) ================= */
  var NOW = new Date();

  function openForm(id) {
    if (id) state.product = id;
    renderForm();
    go("form");
  }

  function needsPartner(id) { return id === "match"; }
  function optionalPartner(id) { return id === "love" || id === "marriage"; }

  function renderForm() {
    var p = prod(state.product), ps = personaOf(p);
    var saved = store.get(K_INPUT, null) || {};
    if (saved.calendar) state.cal = saved.calendar;
    if (saved.gender) state.gender = saved.gender;
    var partnerOpt = optionalPartner(p.id) || needsPartner(p.id);

    $("#form-body").innerHTML =
      '<div class="form-sec">' +
        '<div class="form-prod"><div class="fp"><b>' + ESC(p.name) + '</b>' +
          '<span>' + ESC(ps.name) + ' · ' + p.chapters.length + '장 · 첫 1장 무료</span></div>' +
          '<button class="fsw" id="f-switch">바꾸기</button></div>' +
        '<form class="panel" id="birth-form" novalidate>' +
          '<div class="field"><div class="label">이름 <span style="color:#f3dca5">필수</span></div>' +
            '<input class="input" id="f-name" type="text" maxlength="12" placeholder="성함을 입력해 주세요" autocomplete="off" value="' + ESC(saved.name || "") + '"></div>' +
          '<div class="field"><div class="label">달력 <span>양력 / 음력</span></div>' +
            '<div class="seg" id="seg-cal">' +
              '<button type="button" data-cal="solar" aria-pressed="' + (state.cal !== "lunar") + '">양력</button>' +
              '<button type="button" data-cal="lunar" aria-pressed="' + (state.cal === "lunar") + '">음력</button></div>' +
            '<label class="check" id="leap-wrap"' + (state.cal === "lunar" ? "" : " hidden") + '><input type="checkbox" id="f-leap"' + (saved.leap ? " checked" : "") + '> 윤달에 태어났네</label></div>' +
          '<div class="field"><div class="label">태어난 날 <span id="cal-hint">' + (state.cal === "lunar" ? "음력 기준 · 윤달 확인" : "양력 기준") + '</span></div>' +
            '<div class="row cal"><select class="input" id="f-year" aria-label="태어난 해"></select>' +
              '<select class="input" id="f-month" aria-label="태어난 달"></select>' +
              '<select class="input" id="f-day" aria-label="태어난 날"></select></div></div>' +
          '<div class="field"><div class="label">태어난 시각 <span>모르면 비워 두게</span></div>' +
            '<div class="row time" id="time-row" style="grid-template-columns:1fr"><select class="input" id="f-hour" aria-label="태어난 시각"></select></div></div>' +
          '<div class="field"><div class="label">성별 <span>대운의 방향을 가르네</span></div>' +
            '<div class="seg" id="seg-gender">' +
              '<button type="button" data-g="m" aria-pressed="' + (state.gender !== "f") + '">남</button>' +
              '<button type="button" data-g="f" aria-pressed="' + (state.gender === "f") + '">여</button></div></div>' +
          (partnerOpt ? partnerBlock(p, saved) : '') +
          '<div class="field"><div class="label">요즘 마음에 걸리는 것 <span>한 줄이면 족하네 · 선택</span></div>' +
            '<textarea class="input" id="f-concern" maxlength="200" placeholder="예) 이직을 해야 할지, 그 사람에게 먼저 연락해도 될지">' + ESC(saved.concern || "") + '</textarea>' +
            '<div class="cnt" id="concern-cnt">' + ((saved.concern || "").length) + '/200</div></div>' +
          '<div class="err" id="form-err"></div>' +
          '<button class="cta" id="btn-read" type="submit">무료로 첫 1장 열기 <small>無料</small></button>' +
          '<p class="inline-note">한국표준시(KST) · 12절기 표로 월주를 정하고, 음력은 1900~2099년력을 지원하네. 입력은 이 기기에만 남네.</p>' +
        '</form>' +
      '</div>' +
      '<div class="foot" style="margin-bottom:10px">계산: 절기표 1899–2101 · 음력 1900–2099 · 야자시 기준. 유파에 따라 1~2자 차이가 있을 수 있네.</div>';

    buildDateSelects(saved);
    bindForm(p);
    observeReveal();
  }

  function partnerBlock(p, saved) {
    var req = needsPartner(p.id);
    var sv = (saved.partner && typeof saved.partner === "object") ? saved.partner : {};
    return '<div class="partner-box"><div class="pt"><b>상대의 명부</b>' +
      '<span>' + (req ? "궁합은 두 사람이 모두 필요하네" : "적으면 더 깊이 읽네 · 선택") + '</span></div>' +
      '<div class="partner-body" id="partner-body"' + (req || sv.y ? "" : " hidden") + '>' +
        '<div class="field"><div class="label">상대 이름 <span>없어도 좋네</span></div>' +
          '<input class="input" id="p-name" type="text" maxlength="12" placeholder="상대를 부르는 이름" value="' + ESC(sv.name || "") + '"></div>' +
        '<div class="field"><div class="label">상대 달력</div><div class="seg" id="seg-pcal">' +
          '<button type="button" data-pcal="solar" aria-pressed="' + (sv.calendar !== "lunar") + '">양력</button>' +
          '<button type="button" data-pcal="lunar" aria-pressed="' + (sv.calendar === "lunar") + '">음력</button></div></div>' +
        '<div class="field"><div class="label">상대가 태어난 날</div>' +
          '<div class="row cal"><select class="input" id="p-year" aria-label="상대 태어난 해"></select>' +
            '<select class="input" id="p-month" aria-label="상대 태어난 달"></select>' +
            '<select class="input" id="p-day" aria-label="상대 태어난 날"></select></div></div>' +
        '<div class="field"><div class="label">상대 시각 <span>모르면 비워 두게</span></div>' +
          '<div class="row time" id="p-time-row" style="grid-template-columns:1fr"><select class="input" id="p-hour" aria-label="상대 태어난 시각"></select></div></div>' +
        '<div class="field"><div class="label">상대 성별</div><div class="seg" id="seg-pgender">' +
          '<button type="button" data-pg="m" aria-pressed="' + (sv.gender !== "f") + '">남</button>' +
          '<button type="button" data-pg="f" aria-pressed="' + (sv.gender === "f") + '">여</button></div></div>' +
      '</div></div>';
  }

  function buildDateSelects(saved) {
    var sv = saved || {};
    var y = $("#f-year"), m = $("#f-month"), d = $("#f-day");
    var html = '<option value="">----</option>';
    for (var yy = NOW.getFullYear(); yy >= 1930; yy--) html += '<option value="' + yy + '">' + yy + '</option>';
    y.innerHTML = html;
    html = '<option value="">--</option>';
    for (var mm = 1; mm <= 12; mm++) html += '<option value="' + mm + '">' + (mm < 10 ? '0' + mm : mm) + '</option>';
    m.innerHTML = html;
    function fillDays(keep) {
      var yyVal = +y.value || 2000, mmVal = +m.value || 1;
      var n = new Date(yyVal, mmVal, 0).getDate();
      var prev = keep || d.value || "", h = '<option value="">--</option>';
      for (var dd = 1; dd <= n; dd++) h += '<option value="' + dd + '">' + (dd < 10 ? '0' + dd : dd) + '</option>';
      d.innerHTML = h;
      d.value = prev ? String(Math.min(+prev, n)) : "";
    }
    y.addEventListener("change", function () { fillDays(); });
    m.addEventListener("change", function () { fillDays(); });
    y.value = sv.y ? String(sv.y) : "";
    m.value = sv.m ? String(sv.m) : "";
    fillDays(sv.d ? String(sv.d) : "");

    var hSel = $("#f-hour");
    hSel.innerHTML = htmlTimeRanges();
    hSel.value = timeRangeValue(sv);

    // 상대
    var py = $("#p-year");
    if (!py) return;
    var psv = (sv.partner && typeof sv.partner === "object") ? sv.partner : {};
    py.innerHTML = htmlYears();
    $("#p-month").innerHTML = htmlMonths();
    py.value = psv.y || 1993; fillPartnerDays(psv.d || 1); $("#p-month").value = psv.m || 1;
    fillPartnerDays(psv.d || 1); $("#p-month").value = psv.m || 1; $("#p-day").value = psv.d || 1;
    $("#p-hour").innerHTML = hSel.innerHTML;
    $("#p-hour").value = timeRangeValue(psv);
    py.addEventListener("change", function () { fillPartnerDays(); });
    $("#p-month").addEventListener("change", function () { fillPartnerDays(); });
  }
  function htmlYears() { var h = ""; for (var y = NOW.getFullYear(); y >= 1930; y--) h += '<option value="' + y + '">' + y + '</option>'; return h; }
  function htmlMonths() { var h = ""; for (var m = 1; m <= 12; m++) h += '<option value="' + m + '">' + (m < 10 ? '0' + m : m) + '</option>'; return h; }
  function fillPartnerDays(keep) {
    var y = +$("#p-year").value, m = +$("#p-month").value;
    var n = new Date(y, m, 0).getDate(), prev = keep || +$("#p-day").value || 1, h = "";
    for (var d = 1; d <= n; d++) h += '<option value="' + d + '">' + (d < 10 ? '0' + d : d) + '</option>';
    $("#p-day").innerHTML = h; $("#p-day").value = Math.min(prev, n);
  }

  function htmlTimeRanges() {
    var ranges = ["23:30 ~ 01:29", "01:30 ~ 03:29", "03:30 ~ 05:29", "05:30 ~ 07:29", "07:30 ~ 09:29", "09:30 ~ 11:29", "11:30 ~ 13:29", "13:30 ~ 15:29", "15:30 ~ 17:29", "17:30 ~ 19:29", "19:30 ~ 21:29", "21:30 ~ 23:29"];
    var h = '<option value="unknown">모름</option>';
    for (var i = 0; i < ranges.length; i++) h += '<option value="' + ((i * 2) % 24) + ':30">' + ranges[i] + '</option>';
    return h;
  }
  function timeRangeValue(sv) {
    if (!sv || sv.unknownTime || sv.h == null) return "unknown";
    var mins = ((+sv.h || 0) * 60 + (+sv.mi || 0) + 30) % 1440;
    return (Math.floor(mins / 120) * 2) + ":30";
  }
  function readTimeRange(sel) {
    if (!sel || sel.value === "unknown") return { h: 12, mi: 0, unknownTime: true };
    var a = sel.value.split(":");
    return { h: +a[0], mi: +a[1], unknownTime: false };
  }

  function bindForm(p) {
    $$("#seg-cal button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.cal = b.getAttribute("data-cal");
        $$("#seg-cal button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        $("#cal-hint").textContent = state.cal === "lunar" ? "음력 기준 · 윤달 확인" : "양력 기준";
        $("#leap-wrap").hidden = state.cal !== "lunar";
      });
    });
    $$("#seg-gender button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.gender = b.getAttribute("data-g");
        $$("#seg-gender button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    var pt = $(".partner-box .pt");
    if (pt && !needsPartner(p.id)) {
      pt.style.cursor = "pointer";
      pt.addEventListener("click", function () {
        var body = $("#partner-body");
        body.hidden = !body.hidden;
      });
    }
    $$("#seg-pcal button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("#seg-pcal button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    $$("#seg-pgender button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("#seg-pgender button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    var concern = $("#f-concern");
    concern.addEventListener("input", function () { $("#concern-cnt").textContent = concern.value.length + "/200"; });
    $("#birth-form").addEventListener("submit", onSubmit);
    var sw = $("#f-switch");
    if (sw) sw.addEventListener("click", openPicker);
  }

  function openPicker() {
    openSheet('<h3 id="sheet-title">비책 고르기</h3><p class="sub2">여덟 권 · 첫 1장은 값 없이</p>' +
      '<div class="sheet-list">' + C.products.map(function (p) {
        return '<button data-pick="' + p.id + '"><span class="n">' + p.num + '</span><span class="l"><b>' + ESC(p.name) + '</b>' +
          '<span>' + won(p.price) + ' · ' + ESC(p.volume.split(" · ")[0]) + '</span></span></button>';
      }).join("") + '</div><button class="cta ghost-cta" data-close>닫기</button>');
    $$("[data-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-pick");
        state.product = id; closeSheet(); renderForm(); window.scrollTo(0, 0);
      });
    });
    $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  }

  $("#form-back").addEventListener("click", function () { go("home"); });
  $("#form-change").addEventListener("click", openPicker);

  /* ---------- 계산 ---------- */
  function readForm() {
    var t = readTimeRange($("#f-hour"));
    return {
      name: $("#f-name").value.trim(),
      calendar: state.cal,
      leap: $("#f-leap").checked,
      y: +$("#f-year").value, m: +$("#f-month").value, d: +$("#f-day").value,
      h: t.h,
      mi: t.mi,
      unknownTime: t.unknownTime,
      gender: state.gender,
      concern: $("#f-concern") ? $("#f-concern").value.trim().slice(0, 200) : ""
    };
  }
  function readPartner() {
    var body = $("#partner-body");
    if (!body) return null;
    var named = body.hidden ? false : true;
    if (!named && !needsPartner(state.product)) return null;
    var g = "m";
    $$("#seg-pgender button").forEach(function (x) { if (x.getAttribute("aria-pressed") === "true") g = x.getAttribute("data-pg"); });
    var cal = "solar";
    $$("#seg-pcal button").forEach(function (x) { if (x.getAttribute("aria-pressed") === "true") cal = x.getAttribute("data-pcal"); });
    var t = readTimeRange($("#p-hour"));
    return {
      name: $("#p-name").value.trim(), calendar: cal,
      y: +$("#p-year").value, m: +$("#p-month").value, d: +$("#p-day").value,
      h: t.h,
      mi: t.mi,
      unknownTime: t.unknownTime, gender: g
    };
  }

  function formError(msg) {
    var e = $("#form-err");
    e.textContent = msg; e.classList.add("on");
    e.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  function computeFor(f, theme) {
    var y = f.y, m = f.m, d = f.d;
    if (f.calendar === "lunar") {
      if (f.leap && WHD.leapMonth(y) !== m) return { error: "그 해 " + m + "월은 윤달이 아니네. 윤달 표시를 풀어 주게." };
      var s = WHD.lunarToSolar(y, m, d, f.leap);
      if (!s) return { error: "음력 1900~2099년 사이만 읽을 수 있네." };
      y = s.y; m = s.m; d = s.d;
    }
    var chk = new Date(y, m - 1, d);
    if (chk.getFullYear() !== y || chk.getMonth() !== m - 1 || chk.getDate() !== d) return { error: "그런 날은 없네. 다시 확인해 주게." };
    if (chk > NOW) return { error: "아직 오지 않은 날이네." };
    var opt = {
      y: y, m: m, d: d, h: f.h, mi: f.mi, unknownTime: f.unknownTime,
      gender: f.gender, name: f.name, theme: theme || "classic", calendar: f.calendar
    };
    try { return WHD.compute(opt); } catch (e) { return { error: "계산이 막혔네. 날짜를 다시 확인해 주게." }; }
  }

  function onSubmit(ev) {
    ev.preventDefault();
    $("#form-err").classList.remove("on");
    var f = readForm();
    if (!f.name) return formError("이름을 입력해 주세요.");
    if (!f.y || !f.m || !f.d) return formError("태어난 해·월·일을 모두 선택해 주세요.");
    var data = computeFor(f, themeOf(state.product));
    if (data.error) return formError(data.error);

    var pf = null, pdata = null;
    if (needsPartner(state.product)) {
      pf = readPartner();
      pdata = computeFor(pf, themeOf(state.product));
      if (pdata.error) return formError("상대의 명부 — " + pdata.error);
    } else if (optionalPartner(state.product)) {
      pf = readPartner();
      if (pf) {
        var chk = new Date(pf.y, pf.m - 1, pf.d);
        if (chk.getFullYear() === pf.y && chk.getMonth() === pf.m - 1 && chk.getDate() === pf.d && chk <= NOW) {
          pdata = computeFor(pf, themeOf(state.product));
          if (pdata.error) pdata = null;
        }
      }
    }

    state.partner = pdata;
    state.form = f;
    state.partnerForm = pf;
    setReading(data, pdata, f);
    save(f, pf, data);
    go("result");
    renderResult();
  }

  function themeOf(id) {
    if (id === "love" || id === "marriage" || id === "match") return "love";
    if (id === "wealth") return "wealth";
    if (id === "dawn" || id === "timing") return "dawn";
    return "classic";
  }

  function setReading(data, pdata, f) {
    BYDR.enhance(data, { partner: pdata });
    if (pdata) BYDR.enhance(pdata);
    state.reading = data;
    state.partner = pdata;
    state.concern = (f && f.concern) || "";
    var p = prod(state.product);
    state.chapters = BYDR.buildChapters(data, p, {
      partner: pdata, compat: data.compat, concern: state.concern
    });
    state.unlockedNow = !!unlockedMap()[p.id];
  }

  function save(f, pf, data) {
    var rec = {
      name: f.name, calendar: f.calendar, leap: f.leap, y: f.y, m: f.m, d: f.d,
      h: f.h, mi: f.mi, unknownTime: f.unknownTime, gender: f.gender,
      product: state.product, concern: f.concern
    };
    if (pf) rec.partner = pf;
    store.set(K_INPUT, rec);
    var hist = store.get(K_HISTORY, []);
    if (!Array.isArray(hist)) hist = [];
    hist.unshift({
      at: Date.now(), name: f.name || "", product: state.product,
      solar: [data.solar.y, data.solar.m, data.solar.d],
      pillars: [p2(data.pillars.year), p2(data.pillars.month), p2(data.pillars.day), p2(data.pillars.hour)],
      dm: WHD.STEM[data.dayMaster.stem], input: rec
    });
    store.set(K_HISTORY, hist.slice(0, 8));
    $("#btn-history").hidden = false;
  }
  function p2(pl) { return pl ? WHD.STEM[pl.stem] + WHD.BRANCH[pl.branch] : null; }

  function unlockedMap() { var u = store.get(K_UNLOCK, {}); return (u && typeof u === "object") ? u : {}; }
  function isUnlocked(id) {
    var entry = unlockedMap()[id];
    if (!entry) return false;
    if (CFG.preview === false && entry.via === "preview") return false;
    return true;
  }

  /* ================= 토스페이먼츠 결제 =================
     · config.js 의 paymentMode / tossClientKey / verifyEndpoint 만 본다.
     · 결제 전에 고른 상품·금액·명부를 localStorage 에 남겨 두고, successUrl 로 돌아오면
       그 명부로 리딩을 다시 계산해 잠금을 푼다(새로고침·앱 전환에도 결과가 그대로).
     · toss_live 는 verifyEndpoint(서버) 응답이 ok 일 때만 열린다. toss_test 는 서버 없이도
       테스트 승인으로 열리며, 화면에 테스트 배너를 띄운다. */
  var K_PENDING = "whd.pay.pending.v1", K_WAIT = "whd.pay.wait.v1",
      K_CUSTOMER = "whd.customer.v1", K_RECEIPT = "whd.pay.done.v1";

  function payCfg() {
    var c = window.BYD_CONFIG || {};
    var m = c.paymentMode;
    var mode = (m === "toss_live" || m === "toss_test" || m === "kmong") ? m : "manual";
    var codes = [], hashes = [];
    (Array.isArray(c.unlockCodes) ? c.unlockCodes : []).forEach(function (e) {
      if (!e) return;
      if (typeof e === "string") { codes.push({ code: e, product: "", until: "", items: null }); return; }
      if (typeof e === "object" && e.code) {
        codes.push({
          code: String(e.code), product: e.product || "", until: e.until || "",
          items: Array.isArray(e.items) ? e.items : null
        });
      }
    });
    (Array.isArray(c.unlockCodeHashes) ? c.unlockCodeHashes : []).forEach(function (h) {
      if (!h) return;
      if (typeof h === "string") { hashes.push({ hash: String(h).toLowerCase(), product: "", until: "", items: null }); return; }
      if (typeof h === "object" && h.hash) {
        hashes.push({
          hash: String(h.hash).toLowerCase(), product: h.product || "", until: h.until || "",
          items: Array.isArray(h.items) ? h.items : null
        });
      }
    });
    return {
      mode: mode,
      clientKey: String(c.tossClientKey || "").trim(),
      endpoint: String(c.verifyEndpoint || "").trim().replace(/\/+$/, ""),
      kmongUrl: String(c.kmongUrl || "").trim(),
      codes: codes,
      hashes: hashes
    };
  }
  function payEnabled() { return payCfg().mode !== "manual"; }
  function isTossMode() { var m = payCfg().mode; return m === "toss_test" || m === "toss_live"; }

  function unlockCta() {
    var m = payCfg().mode;
    if (m === "kmong") return "결제하고 전체 열기 <small>그로블 · 열람 코드</small>";
    if (m === "manual") return "주문서 만들고 복사하기 <small>계좌이체</small>";
    return "결제하고 전체 열기 <small>토스페이먼츠</small>";
  }
  function unlockTiny(n) {
    var m = payCfg().mode;
    if (m === "kmong") return "그로블에서 결제하고 받은 열람 코드를 넣으면 남은 " + n + "장이 바로 열립니다. 열람 시작 시 청약철회 제한.";
    if (m !== "manual") return "카드 · 간편결제 — 결제가 끝나면 남은 " + n + "장이 바로 열립니다. 열람 시작 시 청약철회 제한.";
    return "오픈채팅 · 계좌이체 주문 — 입금 확인 후 " + ESC((window.BYD_CONFIG || {}).replyHours || "24") + "시간 내 발송. 열람 시작 시 청약철회 제한.";
  }
  function paySdkReady() { return typeof window.TossPayments === "function"; }

  function randStr(n) {
    var s = "", chars = "abcdefghijklmnopqrstuvwxyz0123456789", i;
    var buf = new Uint8Array(n);
    try {
      (window.crypto || window.msCrypto).getRandomValues(buf);
      for (i = 0; i < n; i++) s += chars[buf[i] % chars.length];
    } catch (e) {
      for (i = 0; i < n; i++) s += chars[Math.floor(Math.random() * chars.length)];
    }
    return s;
  }
  /* 토스 customerKey: 22~255자, 영문·숫자·- _ = . @ — 이 기기에서 만든 익명 키를 재사용한다 */
  function customerKey() {
    var k = store.get(K_CUSTOMER, null);
    if (typeof k === "string" && k.length >= 22) return k;
    k = "byd_anon_" + randStr(16) + "-" + randStr(12);
    store.set(K_CUSTOMER, k);
    return k;
  }
  /* 토스 orderId: 6~64자, 영문·숫자·- _ = */
  function newOrderId() { return "BYD-" + Date.now().toString(36) + "-" + randStr(6); }
  /* successUrl / failUrl — 지금 열려 있는 페이지의 오리진 + 경로(index.html 제거) */
  function payBaseUrl() {
    return (location.origin + location.pathname).replace(/index\.html$/, "");
  }
  function cleanUrl() {
    try { history.replaceState(null, "", payBaseUrl()); } catch (e) {}
  }
  function wonTxt(n) { return "₩" + Number(n).toLocaleString("ko-KR"); }

  function payBanner(html, kind) {
    var el = $("#pay-banner");
    if (!el) return;
    var label = kind === "test" ? "테스트 결제" : kind === "warn" ? "알림" : kind === "ok" ? "결제" : "확인 중";
    el.className = "pay-banner on " + (kind || "info");
    el.innerHTML = '<div class="pb-in"><b>' + label + '</b><span>' + html + '</span></div>' +
      '<button class="pb-x" type="button" aria-label="닫기">×</button>';
    el.hidden = false;
    setBannerSpace();
    if (window.requestAnimationFrame) requestAnimationFrame(setBannerSpace);
    setTimeout(setBannerSpace, 260);
    if (window.ResizeObserver && !el.__ro) {
      el.__ro = new ResizeObserver(function () { setBannerSpace(); });
      el.__ro.observe(el);
    }
    var x = el.querySelector(".pb-x");
    if (x) x.addEventListener("click", function () {
      el.hidden = true; el.classList.remove("on");
      document.documentElement.style.setProperty("--pb-h", "0px");
    });
  }
  /* 배너가 상단 바를 가리지 않도록 본문과 sticky 바를 배너 높이만큼 내린다 */
  function setBannerSpace() {
    var el = $("#pay-banner");
    var h = el && !el.hidden ? el.offsetHeight : 0;
    document.documentElement.style.setProperty("--pb-h", h + "px");
  }

  function unlockItems(ids, meta) {
    var u = unlockedMap();
    (ids || []).forEach(function (id) {
      if (!id) return;
      u[id] = {
        at: Date.now(), price: prod(id).price, via: (meta && meta.via) || "toss",
        orderId: (meta && meta.orderId) || "", paymentKey: (meta && meta.paymentKey) || "",
        amount: (meta && meta.amount) || prod(id).price
      };
    });
    store.set(K_UNLOCK, u);
  }
  function receiptsAdd(rec) {
    var list = store.get(K_RECEIPT, []);
    if (!Array.isArray(list)) list = [];
    list.unshift(rec);
    store.set(K_RECEIPT, list.slice(0, 30));
  }

  /* 저장된 명부로 리딩을 다시 계산해 결과 화면을 그린다(결제 후 복귀·입금 확인 공통) */
  function restoreReading() {
    var rec = store.get(K_INPUT, null);
    if (!rec || !rec.y || !rec.m || !rec.d) return false;
    if (rec.product) state.product = rec.product;
    if (rec.calendar) state.cal = rec.calendar;
    if (rec.gender) state.gender = rec.gender;
    var data = computeFor(rec, themeOf(state.product));
    if (data.error) return false;
    var pdata = null;
    if (rec.partner) {
      var pd = computeFor(rec.partner, themeOf(state.product));
      if (pd && !pd.error) pdata = pd;
    }
    state.form = rec;
    state.partnerForm = rec.partner || null;
    setReading(data, pdata, rec);
    state.unlockedNow = isUnlocked(state.product);
    go("result");
    renderResult();
    return true;
  }

  /* 결제 성공 처리 — 잠금 해제 · 결과 렌더 · 영수증 기록 · 배너 */
  function finishPay(pending, meta, payment) {
    unlockItems(pending.items, { via: "toss", orderId: meta.orderId, paymentKey: meta.paymentKey, amount: meta.amount });
    receiptsAdd({
      at: Date.now(), orderId: meta.orderId, paymentKey: meta.paymentKey,
      amount: meta.amount, items: pending.items.slice(), product: pending.product,
      method: pending.method, easyPay: pending.easyPay || null, test: !!meta.test,
      receiptUrl: (payment && payment.receipt && payment.receipt.url) || ""
    });
    store.set(K_PENDING, null);
    var left = store.get(K_WAIT, []);
    if (Array.isArray(left)) {
      store.set(K_WAIT, left.filter(function (x) { return x.orderId !== meta.orderId; }));
    }
    restoreReading();
    var msg;
    if (meta.test) {
      msg = "테스트 결제 승인 완료 (실결제 전환 시 서버 검증 필요) · " + wonTxt(meta.amount) +
        " · 주문 " + ESC(meta.orderId);
    } else {
      msg = "결제가 완료되어 전체가 열렸습니다 · " + wonTxt(meta.amount) + " · 주문 " + ESC(meta.orderId);
    }
    payBanner(msg, meta.test ? "test" : "ok");
    cleanUrl();
    toast(meta.test ? "테스트 결제로 전체를 열었습니다." : "결제가 완료되어 전체를 열었습니다.");
  }

  function verifyOnServer(endpoint, body) {
    return fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) { return j; }, function () {
        return { ok: false, message: "서버 응답을 읽지 못했습니다 (HTTP " + r.status + ")" };
      });
    });
  }

  /* 가상계좌 — 입금 전에는 열지 않고, 서버에 상태를 물어 DONE 이 되면 연다 */
  function waitingForDeposit(pending, payment) {
    var va = (payment && payment.virtualAccount) || {};
    var list = store.get(K_WAIT, []);
    if (!Array.isArray(list)) list = [];
    list.unshift({
      orderId: pending.orderId, amount: pending.amount, items: pending.items.slice(),
      product: pending.product, at: Date.now(), bank: va.bank || "", account: va.accountNumber || "",
      holder: va.customerName || "", dueDate: va.dueDate || ""
    });
    store.set(K_WAIT, list.slice(0, 10));
    store.set(K_PENDING, null);
    receiptsAdd({
      at: Date.now(), orderId: pending.orderId, amount: pending.amount, items: pending.items.slice(),
      product: pending.product, method: "vaccount", status: "waiting",
      bank: va.bank || "", account: va.accountNumber || "", dueDate: va.dueDate || ""
    });
    restoreReading();
    var due = va.dueDate ? String(va.dueDate).slice(0, 16).replace("T", " ") : "";
    payBanner("입금 계좌가 발급되었습니다 — " + ESC(va.bank || "") + " " + ESC(va.accountNumber || "") +
      " · " + wonTxt(pending.amount) + (due ? " · " + ESC(due) + "까지" : "") +
      " · 입금이 확인되면 이 화면이 자동으로 열립니다.", "info");
    startDepositWatch();
  }

  var depositTimer = null;
  function startDepositWatch() {
    var list = store.get(K_WAIT, []);
    if (!Array.isArray(list) || !list.length) return;
    if (!payCfg().endpoint) return;
    if (depositTimer) return;
    depositTimer = setInterval(checkDeposits, 15000);
    setTimeout(checkDeposits, 1200);
  }
  function checkDeposits() {
    var cfg = payCfg();
    var list = store.get(K_WAIT, []);
    if (!Array.isArray(list) || !list.length || !cfg.endpoint) {
      if (depositTimer) { clearInterval(depositTimer); depositTimer = null; }
      return;
    }
    list.slice().forEach(function (w) {
      fetch(cfg.endpoint + "?orderId=" + encodeURIComponent(w.orderId))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || res.ok !== true || res.status !== "DONE") return;
          var left = store.get(K_WAIT, []);
          if (!Array.isArray(left)) left = [];
          store.set(K_WAIT, left.filter(function (x) { return x.orderId !== w.orderId; }));
          unlockItems(w.items, { via: "toss", orderId: w.orderId, amount: w.amount });
          receiptsAdd({
            at: Date.now(), orderId: w.orderId, amount: w.amount, items: w.items.slice(),
            product: w.product, method: "vaccount", status: "done"
          });
          restoreReading();
          payBanner("입금이 확인되어 전체가 열렸습니다 · " + wonTxt(w.amount) + " · 주문 " + ESC(w.orderId), "ok");
        })
        .catch(function () {});
    });
  }

  /* successUrl / failUrl 로 돌아왔을 때 — 한 번만 처리하고 주소창의 결제 파라미터를 지운다 */
  function handlePayReturn() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return false; }
    var paymentKey = q.get("paymentKey"), orderId = q.get("orderId"),
        amount = q.get("amount"), code = q.get("code"), message = q.get("message");
    if (!paymentKey && !code) return false;
    // 열람 코드 판매 모드(그로블)에서 ?code= 는 결제 실패 코드가 아니라 구매자가 받은 '열람 코드'다(부트에서 처리)
    if (code && !paymentKey && payCfg().mode === "kmong") return false;

    if (code && !paymentKey) {
      var why = code === "PAY_PROCESS_CANCELED" ? "결제를 취소하셨습니다."
        : code === "PAY_PROCESS_ABORTED" ? "결제가 중단되었습니다."
        : (message || "결제가 완료되지 않았습니다.");
      payBanner(ESC(why) + " <span class=\"pb-code\">" + ESC(code) + "</span> 다른 수단으로 다시 시도하실 수 있습니다.", "warn");
      cleanUrl();
      return true;
    }

    var pending = store.get(K_PENDING, null);
    if (!pending || String(pending.orderId) !== String(orderId)) {
      payBanner("결제 정보를 찾지 못해 열람을 열지 않았습니다. 결제가 승인되었다면 주문번호 " +
        ESC(orderId || "") + " 로 문의해 주세요.", "warn");
      cleanUrl();
      return true;
    }
    if (!amount || Number(amount) !== Number(pending.amount)) {
      payBanner("결제 금액(" + wonTxt(amount || 0) + ")이 주문 금액(" + wonTxt(pending.amount) +
        ")과 달라 열람을 열지 않았습니다. 주문번호 " + ESC(orderId) + " 로 문의해 주세요.", "warn");
      cleanUrl();
      return true;
    }

    var cfg = payCfg();
    var body = { paymentKey: paymentKey, orderId: orderId, amount: Number(amount) };

    if (cfg.endpoint) {
      payBanner("결제를 확인하고 있습니다…", "info");
      verifyOnServer(cfg.endpoint, body).then(function (res) {
        if (!res || res.ok !== true) {
          var e = new Error((res && (res.message || res.code)) || "서버 승인 실패");
          e.code = res && res.code;
          throw e;
        }
        var pay = res.payment || {};
        if (pay.status === "WAITING_FOR_DEPOSIT") { waitingForDeposit(pending, pay); return; }
        finishPay(pending, { paymentKey: paymentKey, orderId: orderId, amount: Number(amount) }, pay);
      }).catch(function (err) {
        payBanner("결제 승인을 확정하지 못했습니다. " + ESC((err && err.message) || "") +
          " — 승인이 되었다면 주문번호 " + ESC(orderId) + " 로 문의해 주세요.", "warn");
        cleanUrl();
      });
      return true;
    }

    if (cfg.mode === "toss_test") {
      finishPay(pending, { paymentKey: paymentKey, orderId: orderId, amount: Number(amount), test: true }, null);
      return true;
    }

    payBanner("서버 검증 주소(verifyEndpoint)가 없어 결제를 확정하지 않았습니다. 설정을 확인해 주세요.", "warn");
    cleanUrl();
    return true;
  }

  /* ================= 결과 ================= */
  var EL_CLASS = ["mok", "hwa", "to", "geum", "su"];
  var EL_KO = ["목", "화", "토", "금", "수"];
  var KO_STEM = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var KO_BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];

  function greeting(data, p) {
    var nm = data.nameCall;
    var base = {
      yeonseo: "어서 오시게, " + nm + ". 여덟 글자를 두루마리에 옮겨 적었네.",
      hongyeon: "왔구나, " + nm + ". 네 사주에서 제일 먼저 눈에 들어온 건, 아직 말하지 않은 그 마음이야.",
      sangu: "앉게, " + nm + ". 돈은 쫓는 사람을 피하고, 아는 사람에게 붙네. 그대의 그릇부터 보겠네.",
      woro: "안녕, " + nm + "! " + data.thisYear + "년과 2027년의 문을 네 사주 위에 펼쳐 놨어.",
      baekwol: "반가워요, " + data.nameCall + ". 혼인 자리부터 천천히 볼게요. 서두르지 않아도 돼요."
    }[p.persona] || "";
    if (state.concern) base += " 그대가 적은 물음 — ‘" + state.concern + "’ — 도 함께 놓고 읽겠네.";
    return base + " 일간은 " + WHD.STEM[data.pillars.day.stem] + "(" + KO_STEM[data.pillars.day.stem] + "), " + data.dayMaster.title + "이군.";
  }

  function wongukTable(data, label) {
    var p = data.pillars, dm = p.day.stem;
    var order = ["hour", "day", "month", "year"];
    var head = { hour: "시주", day: "일주", month: "월주", year: "년주" };
    var cols = order.map(function (k) {
      var pl = p[k];
      if (!pl) {
        return '<td class="me"><span class="big" style="color:var(--muted-2)">?</span><span class="small">시각 미상</span></td>';
      }
      return '';
    });
    // 헤더
    var thead = '<thead><tr><th></th>' + order.map(function (k) { return '<th>' + head[k] + '</th>'; }).join("") + '</tr></thead>';
    function row(label2, fn) {
      return '<tr><th>' + label2 + '</th>' + order.map(function (k) {
        var pl = p[k];
        if (!pl) return '<td class="me" style="color:var(--muted-2)">—</td>';
        return fn(pl, k);
      }).join("") + '</tr>';
    }
    var sipRow = row("십성", function (pl, k) {
      var sip = k === "day" ? "일간" : WHD.sipsungOf(dm, pl.stem);
      return '<td class="sip' + (k === "day" ? " me" : "") + '">' + sip + '</td>';
    });
    var stemRow = row("천간", function (pl, k) {
      var e = WHD.STEM_EL[pl.stem];
      return '<td class="' + (k === "day" ? "me" : "") + '"><span class="big han-' + EL_CLASS[e] + '">' + WHD.STEM[pl.stem] + '</span>' +
        '<span class="small">' + KO_STEM[pl.stem] + ' · ' + EL_KO[e] + '</span></td>';
    });
    var branchRow = row("지지", function (pl, k) {
      var e = WHD.BRANCH_EL[pl.branch];
      return '<td class="' + (k === "day" ? "me" : "") + '"><span class="big han-' + EL_CLASS[e] + '">' + WHD.BRANCH[pl.branch] + '</span>' +
        '<span class="small">' + KO_BRANCH[pl.branch] + ' · ' + EL_KO[e] + '</span></td>';
    });
    var jjRow = row("지장간", function (pl, k) {
      var jj = (data.jijang && data.jijang[k]) || [];
      return '<td class="jj' + (k === "day" ? " me" : "") + '">' + jj.map(function (j) { return KO_STEM[stemIndex(j.stem)]; }).join(" ") + '</td>';
    });
    var unsRow = row("12운성", function (pl, k) {
      return '<td class="uns' + (k === "day" ? " me" : "") + '">' + ((data.unsung && data.unsung[k]) || "") + '</td>';
    });
    var salRow = row("신살", function (pl, k) {
      var names = (data.sinsal || []).filter(function (s) { return s.where.indexOf({ hour: "시지", day: "일지", month: "월지", year: "년지" }[k]) >= 0; })
        .map(function (s) { return s.name.replace("귀인", "貴"); });
      return '<td class="uns' + (k === "day" ? " me" : "") + '">' + (names.join("·") || "—") + '</td>';
    });
    return '<div class="wonguk-wrap reveal">' +
      '<div class="wonguk-head"><h3>四柱 原局' + (label ? " · " + ESC(label) : "") + '</h3>' +
      '<span>' + WHD.STEM[p.year.stem] + WHD.BRANCH[p.year.branch] + '년 · ' +
      (data.sals && data.sals.length ? data.sals.join(" ") : (WHD.ANIMAL[p.year.branch] + "띠")) + '</span></div>' +
      '<table class="wt">' + thead + '<tbody>' + sipRow + stemRow + branchRow + jjRow + unsRow + salRow + '</tbody></table>' +
      '<div class="wonguk-guide">가로 네 칸이 년·월·일·시예요. 세로는 십성 → 천간 → 지지 → 숨은 글자(지장간) → 12운성 → 신살 순서이고, 가운데 굵은 칸이 \'나(일간)\'예요.</div>' +
      '<div class="wonguk-foot">일간 ' + WHD.STEM[dm] + '(' + KO_STEM[dm] + ') · ' + ESC(data.dayMaster.title) + ' · ' +
      ESC(data.hourNote) + '</div>' +
      ((data.sinsal && data.sinsal.length) ? '<div class="sal-row">' + data.sinsal.map(function (s) {
        return '<span>' + ESC(s.name) + ' ' + ESC(s.where.join("·")) + '</span>';
      }).join("") + '</div>' : '') +
      '</div>';
  }
  function stemIndex(han) { for (var i = 0; i < 10; i++) if (WHD.STEM[i] === han) return i; return 0; }

  function ohaengBlock(data, partner) {
    var el = data.elements, ys = data.yongsin;
    var maxC = Math.max.apply(null, el.counts) || 1;
    var colors = ["var(--mok)", "var(--hwa)", "var(--to)", "var(--geum)", "var(--su)"];
    var bars = el.counts.map(function (c, i) {
      var h = Math.max(6, Math.round(c / maxC * 100));
      return '<div class="bar' + (c === 0 ? " dim" : "") + '"><span class="n">' + c + '</span>' +
        '<i class="col" data-h="' + h + '" style="color:' + colors[i] + ';background:linear-gradient(180deg,' + colors[i] + ',rgba(255,255,255,.06))"></i>' +
        '<span class="k">' + EL_KO[i] + '</span></div>';
    }).join("");
    var elColor = ["목", "화", "토", "금", "수"];
    var pBadges = "";
    if (partner) {
      pBadges = '<div class="el-note" style="margin-top:10px">' +
        '<span>상대 일간 · ' + WHD.STEM[partner.pillars.day.stem] + '(' + KO_STEM[partner.pillars.day.stem] + ') ' + elColor[WHD.STEM_EL[partner.pillars.day.stem]] + '</span>' +
        '<span>상대 오행 · ' + partner.elements.counts.join("/") + '</span>' +
        (data.compat && data.compat.fill.length ? '<span>채워 주는 기운 · ' + data.compat.fill.join("·") + '</span>' : '') +
        '</div>';
    }
    return '<div class="ohaeng reveal">' +
      '<div class="ohaeng-head"><h3>五行 均衡</h3><span>여덟 글자의 기운</span></div>' +
      '<div class="bars" id="bars">' + bars + '</div>' +
      '<div class="el-note"><span>강한 기운 · ' + EL_KO[el.strongest] + '</span><span>얇은 기운 · ' + EL_KO[el.weakest] + '</span>' +
      (el.missing.length ? '<span>없는 기운 · ' + el.missing.map(function (i) { return EL_KO[i]; }).join("·") + '</span>' : '') + '</div>' +
      pBadges +
      '<div class="ys"><div class="ys-top"><span>일간을 돕는 기운 <b>' + ys.ratio + '%</b> : 쓰는 기운 <b>' + (100 - ys.ratio) + '%</b></span>' +
      '<b>' + ys.grade + '</b></div>' +
      '<div class="ys-bar"><i class="s" style="width:' + ys.ratio + '%"></i><i class="u" style="width:' + (100 - ys.ratio) + '%"></i></div>' +
      '<div class="ys-legend"><span>비겁·인성</span><span>식상·재·관</span></div>' +
      '<div class="ys-grid"><div><b>용신</b><span class="han-' + EL_CLASS[ys.yongsin] + '">' + EL_KO[ys.yongsin] + '</span></div>' +
      '<div><b>희신</b><span class="han-' + EL_CLASS[ys.huisin] + '">' + EL_KO[ys.huisin] + '</span></div>' +
      '<div><b>기신</b><span class="han-' + EL_CLASS[ys.gisin] + '">' + EL_KO[ys.gisin] + '</span></div></div>' +
      '<div class="ys-note">억부법(세력 비율) 기준입니다. 유파에 따라 용신이 달라질 수 있어 계산 근거를 함께 적습니다.</div>' +
      '</div></div>';
  }

  function daewunTable(data) {
    var rows = data.daeunRows || [];
    return '<div class="tbl-wrap reveal"><div class="tbl-head"><h3>大運 · 10년의 배경</h3><span>3일=1년 · 세는나이 기준</span></div>' +
      '<div class="scrollx"><table class="data"><thead><tr><th>나이</th><th>기간</th><th>간지</th><th>십성</th><th>12운성</th><th>그 10년</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr class="' + (r.now ? "now" : "") + '"><td>' + r.fromAge + '–' + r.toAge + '세</td>' +
          '<td>' + r.fromYear + '–' + r.toYear + (r.now ? ' <span class="mk">지금</span>' : '') + '</td>' +
          '<td class="h">' + r.han + '</td><td>' + r.sip + '</td><td>' + r.uns + '</td><td class="tm">' + ESC(r.theme) + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<div class="tbl-foot">대운은 월주에서 순행·역행으로 흐릅니다. 시작 나이는 3일=1년으로 계산해 반올림했으며, 유파에 따라 1년 차이가 날 수 있습니다.</div></div>';
  }

  var MONTH_SHORT = { "비견": "밀어붙임", "겁재": "경쟁·지출", "식신": "풀림·창작", "상관": "표현·구설", "편재": "큰돈", "정재": "쌓임", "편관": "압박", "정관": "질서·계약", "편인": "생각", "정인": "배움·보호" };
  var MARK_SHORT = { "자리·관계의 변화": "변화", "계약·시험의 달": "계약", "사람이 들어오는 달": "사람", "인연·노출의 달": "인연", "압박을 뚫는 달": "압박" };
  function monthlyTable(data) {
    var rows = data.months || [];
    return '<div class="tbl-wrap reveal"><div class="tbl-head"><h3>月運 · 13개월</h3><span>2026.12 – 2027.12</span></div>' +
      '<div class="scrollx"><table class="data months"><thead><tr><th>달</th><th>간지</th><th>십성</th><th>12운성</th><th>일지와</th><th>결</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr class="' + (r.mark ? "now" : "") + '"><td>' + r.y + '.' + (r.m < 10 ? "0" + r.m : r.m) + '</td>' +
          '<td class="h">' + r.han + '</td><td>' + r.sip + '</td><td>' + r.uns + '</td>' +
          '<td>' + (r.rel === "same" ? "같은 글자" : r.rel) + (r.dohwa ? "·도화" : "") + '</td>' +
          '<td class="tm">' + ESC(MONTH_SHORT[r.sip] || "") + (r.mark ? ' <span class="mk">' + ESC(MARK_SHORT[r.mark] || r.mark) + '</span>' : '') + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<div class="tbl-foot">달의 간지는 그 달 15일 정오의 월주(절기 기준)입니다. 표시가 있는 달이 먼저 볼 지점입니다.</div></div>';
  }

  var LIGHT_KO = { green: "좋은 달", amber: "무난한 달", red: "조심할 달" };
  function monthListHTML(rows) {
    var n = { green: 0, amber: 0, red: 0 };
    rows.forEach(function (r) { n[r.light] = (n[r.light] || 0) + 1; });
    return '<div class="mcal">' +
      '<div class="mcal-legend"><span><i class="dot green"></i>좋은 달 ' + n.green + '</span>' +
      '<span><i class="dot amber"></i>무난한 달 ' + n.amber + '</span>' +
      '<span><i class="dot red"></i>조심할 달 ' + n.red + '</span></div>' +
      '<div class="mlist">' + rows.map(function (r) {
        return '<div class="mrow ' + r.light + '">' +
          '<span class="mdot ' + r.light + '" aria-label="' + (LIGHT_KO[r.light] || '') + '"></span>' +
          '<div class="mwhen"><b>' + r.y + '.' + (r.m < 10 ? "0" + r.m : r.m) + '</b><span>' + ESC(r.han) + '</span></div>' +
          '<div class="mwhat"><b>' + ESC(r.title) + '</b><p>' + ESC(r.advice) + '</p></div></div>';
      }).join("") + '</div>' +
      '<div class="tbl-foot">달의 간지는 그 달 15일 정오의 월주(절기 기준)예요. 색은 그 달의 결을 한눈에 보라고 붙인 표시일 뿐, 좋고 나쁨을 재는 점수는 아니에요.</div></div>';
  }

  function daeunListHTML(rows) {
    return '<div class="dlist">' + rows.map(function (r) {
      return '<div class="drow' + (r.now ? " now" : "") + '">' +
        '<div class="dage"><b>' + r.fromAge + '–' + r.toAge + '세</b><span>' + r.fromYear + '–' + r.toYear + '</span></div>' +
        '<div class="dbody"><div class="dtop"><b>' + ESC(r.han) + '</b><span>' + ESC(r.sip) + ' · ' + ESC(r.uns) + '</span>' +
        (r.now ? '<em>지금</em>' : '') + '</div><p>' + ESC(r.theme) + '</p></div></div>';
    }).join("") + '</div>';
  }

  function briefOne(s, max) {
    var t = String(s || "").replace(/\*\*/g, "");
    var cut = t.split(". ")[0];
    if (cut.length > (max || 62)) cut = cut.slice(0, (max || 62) - 1) + "…";
    return cut;
  }
  function atAGlance(parts) {
    var by = {};
    parts.forEach(function (c) { by[c.role] = c; });
    var rows = [
      { k: "나는 어떤 사람", c: by.ilgan, icon: "☀️" },
      { k: "가장 센 기운", c: by.ohaeng, icon: "⚖️" },
      { k: "지금 10년", c: by.daewun, icon: "🕰️" },
      { k: "2027년", c: by.seun, icon: "🚪" }
    ].filter(function (x) { return x.c && x.c.summary; });
    if (!rows.length) return '';
    return '<div class="glance reveal"><div class="glance-head"><b>한눈에 보기</b><span>먼저 이것만 읽어도 돼요</span></div>' +
      rows.map(function (x) {
        return '<div class="glance-row"><span class="gi" aria-hidden="true">' + x.icon + '</span>' +
          '<div><b>' + ESC(x.k) + '</b><p>' + md(briefOne(x.c.summary, 70)) + '</p></div></div>';
      }).join("") + '</div>';
  }

  function shortJump(t) {
    var s = String(t || "").split(" — ")[0];
    return s.length > 12 ? s.slice(0, 11) + "…" : s;
  }
  function fillJump(parts, free, unlocked) {
    var track = $("#jump-track"), nav = $("#jump-nav");
    if (!track || !nav) return;
    var list = parts.filter(function (ch, i) { return i < free || unlocked; });
    track.innerHTML = list.map(function (ch) {
      return '<button class="jpill" data-jp="ch-' + ch.n + '"><i>' + ch.n + '</i>' + ESC(shortJump(ch.title)) + '</button>';
    }).join("");
    nav.hidden = !list.length;
    $$("#jump-track .jpill").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = document.getElementById(b.getAttribute("data-jp"));
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }
  var jumpIO = null, jumpBound = false;
  function spyJump() {
    if (jumpIO) { jumpIO.disconnect(); jumpIO = null; }
    if (!("IntersectionObserver" in window)) return;
    var pills = $$("#jump-track .jpill"), track = $("#jump-track");
    if (!pills.length) return;
    if (!jumpBound) {
      jumpBound = true;
      window.addEventListener("scroll", function () {
        if (document.body.dataset.view !== "result") return;
        if (window.scrollY > 140) return;
        $$("#jump-track .jpill").forEach(function (p) { p.classList.remove("on"); });
        var tr = $("#jump-track");
        if (tr) { try { tr.scrollTo({ left: 0, behavior: "smooth" }); } catch (e) { tr.scrollLeft = 0; } }
      }, { passive: true });
    }
    jumpIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        pills.forEach(function (p) {
          var on = p.getAttribute("data-jp") === id;
          p.classList.toggle("on", on);
          if (on && track) {
            var left = p.offsetLeft - track.clientWidth / 2 + p.offsetWidth / 2;
            try { track.scrollTo({ left: Math.max(0, left), behavior: "smooth" }); } catch (e) { track.scrollLeft = left; }
          }
        });
      });
    }, { rootMargin: "-46% 0px -48% 0px", threshold: 0 });
    $$("#result-body .chapter[id]").forEach(function (s) { jumpIO.observe(s); });
  }

  function cardHTML(c) {
    var cls = c.icon === "💚" ? "good" : (c.icon === "⚠️" ? "warn" : "do");
    return '<div class="acard ' + cls + '"><span class="ai" aria-hidden="true">' + c.icon + '</span>' +
      '<div class="ab"><span class="ak">' + ESC(c.kind) + '</span>' +
      '<b class="at">' + ESC(c.title) + '</b>' +
      '<p class="ap">' + md(c.text) + '</p></div></div>';
  }
  function listHTML(list) {
    return '<div class="plist">' + list.map(function (x) {
      if (x.badge) {
        return '<div class="pl-row stack"><span class="pl-badge">' + ESC(x.badge) + '</span>' +
          (x.k ? '<b class="pl-t">' + ESC(x.k) + '</b>' : '') +
          '<p class="pl-p">' + md(x.text) + '</p></div>';
      }
      return '<div class="pl-row">' + (x.k ? '<b class="pl-t">' + ESC(x.k) + '</b>' : '') +
        '<p class="pl-p">' + md(x.text) + '</p></div>';
    }).join("") + '</div>';
  }
  function stepsHTML(steps) {
    return '<div class="steps">' + steps.map(function (s) {
      return '<div class="step"><i>' + ESC(s.n) + '</i><div><b>' + ESC(s.range) + '</b><p>' + md(s.text) + '</p></div></div>';
    }).join("") + '</div>';
  }
  function chapterHTML(ch, idx, locked, extra) {
    var tag = "第 " + ch.n + " 章";
    if (locked) {
      return '<div class="lock-row"><span class="ln">' + tag + '</span><div class="lt"><b>' + ESC(ch.title) + '</b>' +
        '<span>' + md(ch.summary || ch.lead || "") + '</span></div><i>🔒</i></div>';
    }
    return '<section class="chapter reveal" id="ch-' + ch.n + '"><div class="chapter-body">' +
      '<span class="ch-tag">' + tag + (ch.tag ? ' · ' + ESC(ch.tag) : '') + '</span>' +
      '<h2 class="ch-title">' + ESC(ch.title) + '</h2>' +
      (ch.summary ? '<div class="takeaway"><span class="tk-label">한 줄 요약</span><p>' + md(ch.summary) + '</p></div>' : '') +
      '<div class="prose">' + (ch.paras || []).map(function (t) { return "<p>" + md(t) + "</p>"; }).join("") + '</div>' +
      (ch.list ? listHTML(ch.list) : '') +
      (ch.steps ? stepsHTML(ch.steps) : '') +
      (extra || '') +
      (ch.cards && ch.cards.length ? '<div class="acards">' + ch.cards.map(cardHTML).join("") + '</div>' : '') +
      (ch.quote ? '<div class="quote">' + ESC(ch.quote) + '</div>' : '') +
      '</div></section>';
  }
  // **강조** 만 굵게. 나머지는 이스케이프.
  function md(t) {
    var s = ESC(t);
    return s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  }


  function shareCard(data, p) {
    var cv = document.createElement("canvas");
    cv.width = 1080; cv.height = 1350;
    var g = cv.getContext("2d");
    g.fillStyle = "#10131f"; g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = "#d9b678"; g.lineWidth = 4; g.strokeRect(48, 48, 984, 1254);
    g.fillStyle = "#d9b678"; g.textAlign = "center";
    g.font = "600 44px serif"; g.fillText("白 夜 堂", 540, 220);
    g.fillStyle = "#f2e9d8"; g.font = "700 72px serif";
    var title = (data.dayMaster && data.dayMaster.title) || "그대의 여덟 글자";
    title.split(",").forEach(function (line, i) { g.fillText(line.trim(), 540, 480 + i * 100); });
    g.font = "400 40px sans-serif"; g.fillStyle = "#cbbfa5";
    g.fillText(p.name, 540, 820);
    g.font = "400 34px sans-serif";
    g.fillText("첫 1장은 값 없이 · 백야당", 540, 1150);
    cv.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], "baekyadang-card.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "백야당 사주 한 줄 카드" }).catch(function () {});
      } else {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "baekyadang-card.png"; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }
    }, "image/png");
  }
  function openAddon(id) {
    var a = (C.addons || []).filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var km = payCfg().kmongUrl;
    openSheet('<h3 id="sheet-title">' + ESC(a.name) + '</h3>' +
      '<p class="sub2">' + ESC(a.note) + ' · ' + won(a.price) + '</p>' +
      '<div class="policy-box"><b>이용 방법</b><p>결제 후 그로블 메시지로 궁금한 점을 보내 주세요. 열람한 비책과 같은 명부 기준으로 답을 적어 드립니다. 확정적 예언이나 의료·법률·투자 판단은 하지 않습니다.</p></div>' +
      '<a class="cta groble-credit-buy" href="https://www.groble.im/payment/RtgNzG" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px">크레딧 10개 구매하기 · 5,000원</a>' +
      '<a class="cta groble-credit-buy" href="https://www.groble.im/payment/8NL47f" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px">크레딧 20개 구매하기 · 9,000원</a>' +
      '<a class="cta groble-credit-buy" href="https://www.groble.im/payment/h4RHft" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px">크레딧 30개 구매하기 · 12,000원</a>' +
      '<a class="cta groble-credit-buy" href="https://www.groble.im/payment/HRq2Mr" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px">크레딧 50개 구매하기 · 17,500원</a>' +
      '<a class="cta groble-credit-buy" href="https://www.groble.im/payment/Wsn2vT" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px">크레딧 100개 구매하기 · 25,000원</a>' +
      '<button class="cancel" data-close>닫기</button>');
    $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  }

  function renderResult() {
    var data = state.reading, p = prod(state.product), ps = personaOf(p);
    var parts = state.chapters || [];
    var unlocked = isUnlocked(p.id);
    var free = 1;
    var body = $("#result-body");
    $("#rb-sub").textContent = p.name + " · " + ps.name;

    var html = '';
    // 머리
    html += '<div class="rhero"><div class="rmeta">' +
      '<span><b>' + ESC(data.nameCall) + '</b></span>' +
      '<span>' + data.solar.y + '.' + data.solar.m + '.' + data.solar.d + '</span>' +
      '<span>' + (data.input.unknownTime ? "시각 미상" : (data.input.h + ":" + (data.input.mi < 10 ? "0" + data.input.mi : data.input.mi))) + '</span>' +
      '<span>' + (data.input.gender === "f" ? "여" : "남") + ' · ' + data.age + '세</span>' +
      (state.concern ? '<span>물음 1</span>' : '') +
      '</div><h2>' + ESC(data.dayMaster.title) + ',<br>그대의 여덟 글자</h2>' +
      '<p class="rsub">' + ESC(p.name) + ' · ' + parts.length + '장 · ' + (unlocked ? "전체 열람" : "첫 1장 무료") + '</p></div>';

    if (state.concern) {
      html += '<div class="rq"><b>그대가 적은 물음</b><p>' + ESC(state.concern) + '</p>' +
        '<span class="rq-link">이 물음에 대한 답은 마지막 장(處方)에 짧게 적었어요.</span></div>';
    }

    // 한눈에 보기 — 먼저 이것만 읽어도 되는 네 줄
    html += atAGlance(parts);

    // 1화 패널 + 인사
    html += '<section class="chapter reveal" style="padding-top:18px">' +
      '<div class="panelimg reveal"><div class="p-shift"><div class="p-kb">' +
      panelMedia(panelName(p.id), "백야당의 밤") + '</div></div>' +
      '<div class="pm-fx" aria-hidden="true"></div>' +
      '<div class="caption">그날 밤, 백야당의 등불이 켜지고<br>여덟 글자가 하늘에 걸렸다.</div></div>' +
      '<div class="chapter-body" style="padding-top:14px">' +
      '<div class="bubble"><span class="who">' + ESC(ps.name) + '</span>' + ESC(greeting(data, p)) + '</div>' +
      '</div></section>';

    // 장들
    parts.forEach(function (ch, i) {
      var locked = i >= free && !unlocked;
      if (unlocked && i === free) html += '<div class="unlocked-head">비책이 펼쳐졌다<span class="stamp">열람</span></div>';
      if (ch.role === "wonguk") {
        html += chapterHTML(ch, i, false);
        html += wongukTable(data, "");
        if (state.partner) html += wongukTable(state.partner, "상대의 원국");
        return;
      }
      if (ch.role === "ohaeng") {
        html += chapterHTML(ch, i, locked);
        if (!locked) html += ohaengBlock(data, state.partner);
        return;
      }
      if (locked) {
        if (i === free) {
          var mosaicExtra = '';
          if (ch.daeunList) mosaicExtra += daeunListHTML(ch.daeunList);
          if (ch.months) mosaicExtra += monthListHTML(ch.months);
          html += '<div class="mosaic-wrap" aria-hidden="true">' +
            '<div class="mosaic-blur">' + chapterHTML(ch, i, false, mosaicExtra) + '</div>' +
            '<div class="mosaic-veil"><span>🔒 2장부터는 결제 후 선명하게 열립니다</span></div>' +
            '</div>';
        }
        return; // 나머지 잠긴 장은 아래 목록에서 모자이크와 함께 보여 준다
      }
      var extra = '';
      if (ch.daeunList) extra += daeunListHTML(ch.daeunList);
      if (ch.months) extra += monthListHTML(ch.months);
      html += chapterHTML(ch, i, false, extra);
      if (unlocked && i === free + 4) {
        html += '<div class="panelimg reveal" style="margin-top:24px"><div class="p-shift"><div class="p-kb">' +
          panelMedia("panel-scroll", "두루마리에서 여덟 글자가 별이 되어 흩날리는 장면") + '</div></div>' +
          '<div class="pm-fx" aria-hidden="true"></div>' +
          '<div class="caption">두루마리를 펼치면<br>남은 장이 이어진다.</div></div>';
      }
    });

    // 잠금 안내
    if (!unlocked) {
      var lockedList = parts.slice(free);
      html += '<div class="panelimg reveal" style="margin-top:24px"><div class="p-shift"><div class="p-kb">' +
        panelMedia("panel-fate", "붉은 인연의 실과 금화가 흩날리는 장면") + '</div></div>' +
        '<div class="pm-fx" aria-hidden="true"></div>' +
        '<div class="caption">인연은 붉은 실로, 재물은 금빛으로.<br>남은 장은 여기서 이어진다.</div></div>' +
        '<div class="locked"><div class="lock-list"><div class="lock-head"><b>남은 ' + lockedList.length + '장</b>' +
        '<span>첫 장을 다 읽으셨네</span></div>' +
        lockedList.map(function (ch) {
          return '<div class="lock-row"><span class="ln">第 ' + ch.n + ' 章</span><div class="lt"><b>' + ESC(ch.title) + '</b>' +
            '<span class="blur-txt">' + md(ch.summary || ch.lead || "") + '</span></div><i>🔒</i></div>';
        }).join("") + '</div></div>';
      html += '<div class="unlock reveal"><div class="seal-mark">祕</div>' +
        '<h3>남은 ' + lockedList.length + '장,<br>이어서 펼쳐 볼까</h3>' +
        '<p class="p">' + ESC(p.name) + ' · ' + ESC(p.volume) + '</p>' +
        '<div class="amt"><b>' + won(p.price) + '</b></div>' +
        '<button class="cta" id="btn-unlock">' + unlockCta() + '</button>' +
        ((window.BYD_CONFIG || {}).preview !== false ? '<button class="cta ghost-cta" id="btn-preview2">체험판으로 전체 열어 보기</button>' : '') +
        '<p class="tiny">' + unlockTiny(lockedList.length) + '</p></div>';
    } else {
      // 열람 표시는 잠금 경계에서 이미 넣었다
    }

    // 후기 + 다른 비책 + 풋
    html += '<div class="more"><h3>다른 결의 비책</h3><div class="more-grid">' +
      C.products.filter(function (x) { return x.id !== p.id; }).slice(0, 6).map(function (x) {
        return '<button class="more-btn" data-goto="' + x.id + '">' + ESC(x.name) + '<small>' + won(x.price) + ' · ' + x.chapters.length + '장</small></button>';
      }).join("") + '</div></div>';

    html += '<div class="foot"><b>白夜堂</b> · ' + ESC(p.name) + ' · ' + ESC(data.nameCall) + '의 여덟 글자는 이 기기에만 저장되었네.<br>' +
      '만세력: 절기표(1899–2101, KST) · 음력(1900–2099) · 야자시 기준 · 대운 3일=1년·세는나이. 유파에 따라 1년 차이가 날 수 있네.<br>' +
      '재미와 참고를 위한 콘텐츠이며, 의료·법률·투자 판단의 근거가 아니네. <span class="proto">정식 오픈 · 그로블 결제</span></div>';


    // 공유 카드 + 후속 질문권
    html += '<div class="print-row"><button class="cta ghost-cta" id="btn-share-card">내 사주 한 줄 카드 저장·공유하기</button>' +
      '<p class="print-note">생년월일시는 카드에 넣지 않습니다. 인스타·쓰레드에 올려도 되는 한 줄 요약 카드입니다.</p></div>';
    if (unlocked && C.addons && C.addons.length) {
      html += '<div class="more"><h3>더 묻고 싶은 게 있나요</h3><div class="more-grid">' +
        C.addons.map(function (a) {
          return '<button class="more-btn" data-addon="' + a.id + '">' + ESC(a.name) +
            '<small>' + won(a.price) + ' · ' + ESC(a.note) + '</small></button>';
        }).join("") + '</div>' +
        '<p class="print-note">질문권은 결제 후 메시지로 질문을 보내면, 같은 명부 기준으로 답을 적어 드립니다.</p></div>';
    }
    if ((window.BYD_CONFIG || {}).print) {
      html += '<div class="print-row"><button class="cta ghost-cta" id="btn-print">이 리포트 PDF로 저장하기</button>' +
        '<p class="print-note">인쇄 대화상자에서 대상을 ‘PDF로 저장’으로 고르면 됩니다.</p></div>';
    }

    body.innerHTML = html;

    // 이벤트
    var un = $("#btn-unlock");
    if (un) un.addEventListener("click", openOrder);
    var pr = $("#btn-print");
    if (pr) pr.addEventListener("click", function () { window.print(); });
    var sc = $("#btn-share-card");
    if (sc) sc.addEventListener("click", function () { shareCard(data, p); });
    $$("[data-addon]").forEach(function (b) {
      b.addEventListener("click", function () { openAddon(b.getAttribute("data-addon")); });
    });
    var pv2 = $("#btn-preview2");
    if (pv2) pv2.addEventListener("click", function () { unlockPreview(); });
    $$("[data-goto]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-goto");
        state.product = id; state.detailTab = "intro";
        renderDetail(); go("detail");
      });
    });

    requestAnimationFrame(function () { animateBars(); observeReveal(); setupMotion(); fillJump(parts, free, unlocked); spyJump(); });
  }

  function animateBars() {
    $$("#bars .col").forEach(function (c, i) {
      c.style.transitionDelay = (i * 70) + "ms";
      setTimeout(function () { c.style.height = c.getAttribute("data-h") + "%"; }, 60);
    });
  }

  /* ================= 선오픈 주문 (오픈채팅 + 계좌이체) ================= */
  var CFG = window.BYD_CONFIG || {};
  var K_ORDER = "whd.order.v1";

  function cfgOpenchat() {
    var u = CFG.OPENCHAT_URL || "";
    return u.indexOf("REPLACE_ME") >= 0 ? "" : u;
  }
  function cfgBank() {
    var b = CFG.BANK || {};
    if (!b.account || /0{5,}/.test(b.account)) return null;
    return b;
  }

  function payOptions() {
    var p = prod(state.product);
    var opts = [{ id: "single", name: p.name, note: "이 비책 한 권", price: p.price, items: [p.id] }];
    C.bundles.forEach(function (b) {
      if (b.items.indexOf(p.id) >= 0) opts.push({ id: b.id, name: b.name, note: b.note, price: b.price, items: b.items });
    });
    return opts;
  }

  function fmtDate(f) {
    return f.y + "." + (f.m < 10 ? "0" + f.m : f.m) + "." + (f.d < 10 ? "0" + f.d : f.d);
  }
  function fmtTime(f) {
    if (f.unknownTime) return "시각 미상";
    return (f.h < 10 ? "0" + f.h : f.h) + ":" + (f.mi < 10 ? "0" + f.mi : f.mi);
  }
  function palja(r) {
    if (!r) return "";
    var p = r.pillars, out = [];
    ["year", "month", "day", "hour"].forEach(function (k) {
      if (!p[k]) return;
      out.push(WHD.STEM[p[k].stem] + WHD.BRANCH[p[k].branch]);
    });
    return out.join(" ");
  }

  function orderText(opt) {
    var p = prod(state.product);
    var f = state.form || {};
    var L = [];
    L.push("[白夜堂 주문서]");
    L.push("상품 — " + p.name + " (" + won(opt.price) + ")");
    L.push("이름 — " + (f.name || "(없음)"));
    L.push("생년월일 — " + fmtDate(f) + " (" + (f.calendar === "lunar" ? "음력" + (f.leap ? "·윤달" : "") : "양력") + ")");
    L.push("태어난 시각 — " + fmtTime(f));
    L.push("성별 — " + (f.gender === "f" ? "여" : "남"));
    if (state.reading) {
      L.push("사주 — " + palja(state.reading));
      L.push("일간 — " + WHD.STEM[state.reading.pillars.day.stem] + "(" + state.reading.dayMaster.title + ")");
    }
    if (f.concern) L.push("질문 — " + f.concern);
    var pf = state.partnerForm;
    if (pf && state.partner) {
      L.push("");
      L.push("[상대]");
      L.push("이름 — " + (pf.name || "(없음)"));
      L.push("생년월일 — " + fmtDate(pf) + " (" + (pf.calendar === "lunar" ? "음력" : "양력") + ")");
      L.push("태어난 시각 — " + fmtTime(pf));
      L.push("성별 — " + (pf.gender === "f" ? "여" : "남"));
      L.push("사주 — " + palja(state.partner));
    }
    L.push("");
    L.push("입금자명 — " + (f.name || "(이름과 같으면 생략)"));
    if (cfgBank()) L.push("입금 계좌 — " + cfgBank().bank + " " + cfgBank().account + " (" + cfgBank().holder + ")");
    L.push("문의 — " + (CFG.CONTACT || ""));
    return L.join("\n");
  }

  /* 복사: 웹은 clipboard API, 앱 화면은 execCommand, 둘 다 막히면 화면에서 직접 선택 */
  function copyText(text, okMsg, srcEl) {
    var said = false;
    var done = function (msg) { if (said) return; said = true; toast(msg || okMsg || "복사했네. 오픈채팅에 붙여 넣게."); };
    var legacy = function () {
      var ok = false;
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.top = "0";
        document.body.appendChild(ta); ta.focus(); ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) return done();
      if (srcEl) {
        try {
          var r = document.createRange(); r.selectNodeContents(srcEl);
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          srcEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {}
        done("복사가 막혔네. 주문서를 길게 눌러 전체 선택 후 복사하게.");
      } else done("복사가 막혔네. 화면의 글자를 길게 눌러 복사하게.");
    };
    var navClip = null;
    try { navClip = navigator["clip" + "board"]; } catch (e) { navClip = null; }
    if (CFG.useClipboard !== false && navClip && navClip.writeText) {
      navClip.writeText(text).then(function () { done(); }, legacy);
      setTimeout(function () { if (!said) legacy(); }, 900);
    } else { legacy(); }
  }

  /* ---------------- 결제 시트 (토스페이먼츠) ---------------- */
  function openOrder() {
    var cfg = payCfg();
    if (cfg.mode === "kmong") { openKmongOrder(); return; }
    if (!isTossMode()) { openManualOrder(); return; }
    if (!cfg.clientKey) {
      openManualOrder();
      toast("토스 클라이언트 키가 없어 계좌이체 주문서로 열었습니다.");
      return;
    }
    if (!paySdkReady()) {
      openManualOrder();
      toast("결제 모듈을 불러오지 못했습니다. 계좌이체로 주문해 주세요.");
      return;
    }
    state.payOpt = "single";
    state.payMethod = state.payMethod || "card";
    state.payEasy = state.payEasy || "TOSSPAY";
    var opts = payOptions();
    state._opts = opts;
    var opt0 = opts[0];

    openSheet('<h3 id="sheet-title">결제하고 전체 열기</h3>' +
      '<p class="sub2">' + ESC(prod(state.product).name) + ' · 토스페이먼츠</p>' +
      '<div class="paymode ' + (cfg.mode === "toss_test" ? "test" : "live") + '">' +
        (cfg.mode === "toss_test"
          ? '<b>테스트 결제 모드</b><span>실제 금액은 청구되지 않습니다. 테스트 카드로 결제하면 전체가 바로 열립니다.</span>'
          : '<b>실결제</b><span>결제 승인이 확인되면 전체가 바로 열립니다.</span>') + '</div>' +

      '<div class="pay-t">결제 수단</div>' +
      '<div class="methods" id="pay-methods">' + [
        { id: "card", t: "신용/체크카드", s: "국내 카드" },
        { id: "easypay", t: "간편결제", s: "토스페이·카카오페이" },
        { id: "vaccount", t: "가상계좌", s: "입금 확인 후 열림" }
      ].map(function (m) {
        return '<button type="button" class="method" data-method="' + m.id + '" aria-pressed="' + (state.payMethod === m.id) + '">' +
          m.t + '<span>' + m.s + '</span></button>';
      }).join("") + '</div>' +
      '<div class="easypick" id="easy-pick"' + (state.payMethod === "easypay" ? "" : " hidden") + '>' +
        '<button type="button" data-easy="TOSSPAY" aria-pressed="' + (state.payEasy === "TOSSPAY") + '">토스페이</button>' +
        '<button type="button" data-easy="KAKAOPAY" aria-pressed="' + (state.payEasy === "KAKAOPAY") + '">카카오페이</button>' +
      '</div>' +

      '<div class="pay-t">열어 볼 비책</div>' +
      '<div class="opts" id="pay-opts">' + opts.map(function (o, i) {
        return '<button type="button" class="opt" data-opt="' + o.id + '" aria-pressed="' + (i === 0) + '">' +
          '<span class="rd"></span><span class="ot"><b>' + ESC(o.name) + '</b><span>' + ESC(o.note) + ' · ' + o.items.length + '권</span></span>' +
          '<span class="op"><b>' + won(o.price) + '</b></span></button>';
      }).join("") + '</div>' +

      '<label class="consent"><input type="checkbox" id="pay-agree">' +
        '<span>결제 후 바로 열람을 시작하면 청약철회가 제한되는 디지털 콘텐츠입니다. 내용과 환불 규정을 확인했고 이에 동의합니다.</span></label>' +

      '<button class="cta" id="btn-pay">' + won(opt0.price) + ' 결제하고 전체 열기</button>' +
      '<button class="cta ghost-cta" id="btn-manual">계좌이체로 주문서 받기</button>' +
      '<div class="fine">결제 토스페이먼츠 · 문의 ' + ESC(CFG.CONTACT || "") + '<br>가상계좌는 입금이 확인된 뒤 열립니다. 열람을 시작한 뒤에는 청약철회가 제한됩니다.</div>' +
      '<button class="cancel" id="btn-cancel">닫기</button>');

    $$("[data-method]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.payMethod = b.getAttribute("data-method");
        $$("[data-method]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var pick = $("#easy-pick");
        if (pick) pick.hidden = state.payMethod !== "easypay";
      });
    });
    $$("[data-easy]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.payEasy = b.getAttribute("data-easy");
        $$("[data-easy]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    $$("[data-opt]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.payOpt = b.getAttribute("data-opt");
        $$("[data-opt]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var o = (state._opts || []).filter(function (x) { return x.id === state.payOpt; })[0];
        var pay = $("#btn-pay");
        if (o && pay) pay.textContent = won(o.price) + " 결제하고 전체 열기";
      });
    });
    $("#btn-pay").addEventListener("click", startTossPay);
    $("#btn-manual").addEventListener("click", openManualOrder);
    $("#btn-cancel").addEventListener("click", closeSheet);
  }

  function startTossPay() {
    var cfg = payCfg();
    if (!paySdkReady()) { toast("결제 모듈을 불러오지 못했습니다."); return; }
    var agree = $("#pay-agree");
    if (agree && !agree.checked) { toast("청약철회 제한 안내에 동의해 주셔야 결제할 수 있습니다."); return; }

    var opt = (state._opts || []).filter(function (x) { return x.id === state.payOpt; })[0];
    if (!opt) { opt = payOptions()[0]; }
    var orderId = newOrderId();
    var method = state.payMethod === "easypay" || state.payMethod === "vaccount" ? state.payMethod : "card";
    var easyPay = method === "easypay" ? (state.payEasy || "TOSSPAY") : null;

    /* 돌아왔을 때 같은 명부·같은 상품으로 다시 그리도록 주문 내역을 남겨 둔다 */
    store.set(K_PENDING, {
      v: 1, at: Date.now(), orderId: orderId, product: state.product, optId: opt.id,
      items: opt.items.slice(), amount: opt.price, name: opt.name,
      method: method, easyPay: easyPay
    });

    var req = {
      method: method === "vaccount" ? "VIRTUAL_ACCOUNT" : "CARD",
      amount: { currency: "KRW", value: opt.price },
      orderId: orderId,
      orderName: String(opt.name).slice(0, 100),
      successUrl: payBaseUrl(),
      failUrl: payBaseUrl(),
      windowTarget: "self"
    };
    var nm = (state.form && state.form.name) || "";
    if (nm) req.customerName = String(nm).slice(0, 100);
    if (method === "easypay") req.card = { flowMode: "DIRECT", easyPay: easyPay };
    if (method === "vaccount") req.virtualAccount = { validHours: 24 };

    var btn = $("#btn-pay");
    var reset = function () {
      if (btn) { btn.disabled = false; btn.textContent = won(opt.price) + " 결제하고 전체 열기"; }
    };
    if (btn) { btn.disabled = true; btn.textContent = "결제창을 여는 중…"; }
    try {
      var toss = window.TossPayments(cfg.clientKey);
      var payment = toss.payment({ customerKey: customerKey() });
      var r = payment.requestPayment(req);
      if (r && typeof r.catch === "function") {
        r.catch(function (err) {
          reset();
          toast("결제창을 열지 못했습니다: " + ((err && err.message) || "다시 시도해 주세요"));
        });
      }
    } catch (err) {
      reset();
      toast("결제창을 열지 못했습니다: " + ((err && err.message) || "다시 시도해 주세요"));
    }
  }

  /* ---------------- 그로블 결제 + 열람 코드 ----------------
     사업자등록 없이 카드·간편결제를 받는 길. 구매자는 그로블에서 결제하고,
     주문 메시지로 받은 열람 코드를 이 화면에 넣어 전체를 연다. */
  function normCode(s) { return String(s == null ? "" : s).replace(/[\s\-_]/g, "").toUpperCase(); }

  function sha256Hex(s) {
    if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) return Promise.resolve("");
    return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (buf) {
      var b = new Uint8Array(buf), out = "";
      for (var i = 0; i < b.length; i++) out += ("0" + b[i].toString(16)).slice(-2);
      return out;
    }).catch(function () { return ""; });
  }
  function codeGate(entry) {
    if (entry.until && Date.parse(entry.until) < Date.now()) return { ok: false, reason: "expired" };
    if (entry.product && entry.product !== state.product) {
      return { ok: false, reason: "wrong_product", product: entry.product };
    }
    return { ok: true, entry: entry };
  }
  function verifyCode(input) {
    var norm = normCode(input), cfg = payCfg();
    if (norm.length < 4) return Promise.resolve({ ok: false, reason: "short" });
    var plain = cfg.codes.filter(function (e) { return normCode(e.code) === norm; })[0];
    if (plain) return Promise.resolve(codeGate(plain));
    if (!cfg.hashes.length) return Promise.resolve({ ok: false, reason: "unknown" });
    return sha256Hex(norm).then(function (h) {
      var hit = cfg.hashes.filter(function (e) { return e.hash === h; })[0];
      return hit ? codeGate(hit) : { ok: false, reason: "unknown" };
    });
  }
  function codeItems(entry) {
    return (entry && entry.items && entry.items.length) ? entry.items.slice() : [state.product];
  }
  /* 코드 확인 → 잠금 해제 → 결과 재렌더 (결과 화면·URL 진입 공통) */
  function applyUnlockCode(raw, opts) {
    var code = normCode(raw);
    return verifyCode(raw).then(function (res) {
      if (!res.ok) return res;
      var items = codeItems(res.entry);
      unlockItems(items, { via: "kmong", code: code });
      var price = 0;
      items.forEach(function (id) { price += prod(id).price; });
      receiptsAdd({
        at: Date.now(), orderId: "KMONG-" + code, amount: price, items: items,
        product: state.product, method: "kmong", code: code
      });
      var had = !!state.reading;
      if (!had) {
        if (!restoreReading()) {
          go("home");
          payBanner("열람 코드 <b>" + ESC(code) + "</b> 확인됨 · 명부를 적으면 전체가 열립니다.", "ok");
          return { ok: true, restored: false };
        }
      } else {
        renderResult();
      }
      payBanner("결제 확인 · 열람 코드 <b>" + ESC(code) + "</b> 로 전체가 열렸습니다", "ok");
      if (!opts || !opts.silent) toast("열람 코드가 확인되어 전체를 열었습니다.");
      setTimeout(function () {
        var t = document.querySelector(".unlocked-head") || document.getElementById("ch-2");
        if (t) t.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 250);
      return { ok: true, restored: true };
    });
  }

  function kmongOrderText(opt) {
    var p = prod(state.product), f = state.form || {}, L = [];
    L.push("[白夜堂 주문]");
    L.push("상품 — " + p.name + " (" + won(opt.price) + ")");
    L.push("이름 — " + (f.name || "(없음)"));
    L.push("생년월일 — " + fmtDate(f) + " (" + (f.calendar === "lunar" ? "음력" + (f.leap ? "·윤달" : "") : "양력") + ")");
    L.push("태어난 시각 — " + fmtTime(f));
    L.push("성별 — " + (f.gender === "f" ? "여" : "남"));
    if (state.reading) {
      L.push("사주 — " + palja(state.reading));
      L.push("일간 — " + WHD.STEM[state.reading.pillars.day.stem] + "(" + state.reading.dayMaster.title + ")");
    }
    if (f.concern) L.push("질문 — " + f.concern);
    L.push("문의 — " + (CFG.CONTACT || ""));
    return L.join("\n");
  }

  function kOpt() {
    return (state._opts || []).filter(function (x) { return x.id === state.payOpt; })[0] || (state._opts || [])[0];
  }

  function openKmongOrder() {
    state.payOpt = "single";
    var opts = payOptions();
    state._opts = opts;
    var opt0 = opts[0];
    var km = payCfg().kmongUrl;
    var openchat = cfgOpenchat();
    var p = prod(state.product);

    openSheet('<h3 id="sheet-title">결제하고 전체 열기</h3>' +
      '<p class="sub2">그로블에서 결제 → 받은 열람 코드 → 바로 전체 열람</p>' +

      '<div class="order-steps">' +
        '<div class="ost"><i>1</i><div><b>주문 정보를 복사</b><span>이름·생년월일시·질문이 한 번에 담깁니다</span></div></div>' +
        '<div class="ost"><i>2</i><div><b>그로블에서 결제</b><span>' +
          '상품 페이지에서 결제하고 주문 정보를 메시지로 보내 주세요' + '</span></div></div>' +
        '<div class="ost"><i>3</i><div><b>받은 열람 코드 입력</b><span>코드를 넣으면 이 화면에서 바로 열립니다</span></div></div>' +
      '</div>' +

      '<div class="opts" id="pay-opts">' + opts.map(function (o, i) {
        return '<button type="button" class="opt" data-opt="' + o.id + '" aria-pressed="' + (i === 0) + '">' +
          '<span class="rd"></span><span class="ot"><b>' + ESC(o.name) + '</b><span>' + ESC(o.note) + ' · ' + o.items.length + '권</span></span>' +
          '<span class="op"><b>' + won(o.price) + '</b></span></button>';
      }).join("") + '</div>' +

      '<pre class="order-pre" id="kmong-pre">' + ESC(kmongOrderText(opt0)) + '</pre>' +
      '<button class="cta" id="btn-copy-order2">1) 주문 정보 복사하기</button>' +

      '<div id="groble-area"></div>' +
      (km ? '<a class="cta ghost-cta" id="btn-kmong" href="' + ESC(km) + '" target="_blank" rel="noopener">그로블에서 결제하기</a>' : '') +

      '<div class="code-box">' +
        '<div class="code-t">3) 결제 후 받은 열람 코드</div>' +
        '<div class="code-row">' +
          '<input class="input" id="unlock-code" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="열람 코드를 입력해 주세요" maxlength="40">' +
          '<button class="cta code-go" id="btn-code">전체 열람하기</button>' +
        '</div>' +
        '<div class="code-err" id="code-err"></div>' +
        '<p class="code-note">코드는 결제 후 그로블 메시지로 보내 드립니다. 코드를 넣으면 이 기기에서 ' +
          ESC(p.name) + ' ' + p.chapters.length + '장 전체가 열립니다.</p>' +
      '</div>' +

      (cfgBank() ? '<button class="cta ghost-cta" id="btn-manual">계좌이체로 주문서 받기</button>' : '') +
      '<div class="fine">열람을 시작하면 청약철회가 제한됩니다 · 문의 ' + ESC(CFG.CONTACT || "") + '</div>' +
      '<button class="cancel" id="btn-cancel">닫기</button>');

    function renderGrobleArea() {
      var area = $("#groble-area"); if (!area) return;
      var o = kOpt(), url = CFG.grobleUrls && CFG.grobleUrls[(o && o.id !== "single") ? o.id : state.product];
      if (url) {
        area.innerHTML = '<a class="cta" id="btn-groble" href="' + ESC(url) + '" target="_blank" rel="noopener">2) 그로블에서 결제하기 · ' + won(o.price) + '</a>';
      } else {
        area.innerHTML = '<div class="kmong-wait"><b>결제 링크를 불러오지 못했습니다</b><span>그로블 백야당 마켓에서 상품을 선택해 결제해 주세요.</span></div>' +
          '<a class="cta ghost-cta" href="' + ESC(CFG.grobleMarketUrl || "https://www.groble.im/baekyadang") + '" target="_blank" rel="noopener">그로블 백야당 마켓 보기</a>';
      }
    }
    renderGrobleArea();
    $$("[data-opt]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.payOpt = b.getAttribute("data-opt");
        $$("[data-opt]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var pre = $("#kmong-pre");
        if (pre && kOpt()) pre.textContent = kmongOrderText(kOpt());
        renderGrobleArea();
      });
    });
    $("#btn-copy-order2").addEventListener("click", function () {
      var o = kOpt();
      if (!o) return;
      copyText(kmongOrderText(o), "주문 정보를 복사했네. 그로블 메시지에 붙여 넣게.", $("#kmong-pre"));
    });
    $("#btn-code").addEventListener("click", function () { submitUnlockCode(false); });
    $("#unlock-code").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); submitUnlockCode(false); }
    });
    $("#unlock-code").addEventListener("input", function () {
      var err = $("#code-err"); if (err) { err.textContent = ""; err.classList.remove("on"); }
    });
    var mb = $("#btn-manual"); if (mb) mb.addEventListener("click", openManualOrder);
    $("#btn-cancel").addEventListener("click", closeSheet);
  }

  function submitUnlockCode(silent) {
    var inp = $("#unlock-code"), err = $("#code-err"), btn = $("#btn-code");
    var v = inp ? inp.value : "";
    if (err) { err.textContent = ""; err.classList.remove("on"); }
    if (!normCode(v)) {
      if (err) { err.textContent = "열람 코드를 입력해 주세요."; err.classList.add("on"); }
      if (inp) inp.focus();
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = "확인 중…"; }
    applyUnlockCode(v).then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = "전체 열람하기"; }
      if (res.ok) { closeSheet(); return; }
      var why = res.reason === "expired" ? "유효 기간이 지난 코드입니다. 구매하신 곳으로 문의해 주세요."
        : res.reason === "wrong_product" ? "이 코드는 " + prod(res.product).name + " 전용입니다. 해당 비책을 열고 코드를 넣어 주세요."
        : res.reason === "short" ? "코드가 너무 짧습니다. 다시 확인해 주세요."
        : "등록되지 않은 코드입니다. 주문한 상품과 코드를 다시 확인해 주세요.";
      if (err) { err.textContent = why; err.classList.add("on"); }
      if (inp) inp.focus();
    });
  }

  /* ---------------- 기존 계좌이체·오픈채팅 주문서 ---------------- */
  function openManualOrder() {
    state.payOpt = "single";
    var opts = payOptions();
    state._opts = opts;
    var f = state.form || {};
    var opt0 = opts[0];
    var bank = cfgBank();
    var openchat = cfgOpenchat();

    openSheet('<h3 id="sheet-title">주문서 만들기</h3>' +
      '<p class="sub2">오픈채팅 · 계좌이체 주문 — 입금 확인 후 ' + ESC(CFG.replyHours || "24") + '시간 내에 보내 드립니다</p>' +
      '<div class="opts" id="pay-opts">' + opts.map(function (o, i) {
        return '<button class="opt" data-opt="' + o.id + '" aria-pressed="' + (i === 0) + '">' +
          '<span class="rd"></span><span class="ot"><b>' + ESC(o.name) + '</b><span>' + ESC(o.note) + ' · ' + o.items.length + '권</span></span>' +
          '<span class="op"><b>' + won(o.price) + '</b></span></button>';
      }).join("") + '</div>' +

      '<div class="order-steps">' +
        '<div class="ost"><i>1</i><div><b>아래 주문서를 복사</b><span>이름·생년월일시·질문이 한 번에 담깁니다</span></div></div>' +
        '<div class="ost"><i>2</i><div><b>오픈채팅·DM에 붙여넣기</b><span>주문서를 보내면 접수됩니다</span></div></div>' +
        '<div class="ost"><i>3</i><div><b>금액 입금 후 캡처</b><span>입금자명이 다르면 이름을 함께 적어 주세요</span></div></div>' +
      '</div>' +

      (bank
        ? '<div class="bankbox"><div class="bb"><b>' + ESC(bank.bank) + ' ' + ESC(bank.account) + '</b>' +
          '<span>예금주 ' + ESC(bank.holder) + ' · ' + won(opt0.price) + '</span></div>' +
          '<button class="cp" id="copy-account">계좌 복사</button></div>'
        : '<div class="bankbox"><div class="bb"><b>입금 계좌는 오픈채팅에서 안내합니다</b>' +
          '<span>주문서를 보내면 계좌와 입금 안내를 드립니다 · ' + won(opt0.price) + '</span></div></div>') +

      '<pre class="order-pre" id="order-pre">' + ESC(orderText(opt0)) + '</pre>' +
      '<p class="copy-hint">복사 버튼이 막히면 위 주문서를 길게 눌러 전체 선택 → 복사하면 됩니다.</p>' +

      '<button class="cta" id="btn-copy-order">주문서 한 번에 복사하기</button>' +
      (openchat ? '<a class="cta ghost-cta" id="btn-openchat" href="' + ESC(openchat) + '" target="_blank" rel="noopener">오픈채팅 열기</a>' : '') +
      ((CFG.DM_URL || "").trim() ? '<a class="cta ghost-cta" id="btn-dm" href="' + ESC(CFG.DM_URL) + '" target="_blank" rel="noopener">인스타 DM으로 보내기</a>' : '') +
      (CFG.preview !== false ? '<button class="cta ghost-cta" id="btn-preview">체험판으로 지금 열어 보기</button>' : '') +
      '<div class="fine">열람 시작 시 청약철회가 제한됩니다 · 만 14세 이상 · 재미·참고용<br>' +
      '문의 ' + ESC(CFG.CONTACT || "") + '</div>' +
      '<button class="cancel" id="btn-cancel">닫기</button>');

    $$("[data-opt]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.payOpt = b.getAttribute("data-opt");
        $$("[data-opt]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var o = state._opts.filter(function (x) { return x.id === state.payOpt; })[0];
        $("#order-pre").textContent = orderText(o);
      });
    });
    var cpAcc = $("#copy-account");
    if (cpAcc) cpAcc.addEventListener("click", function () {
      copyText(bank.bank + " " + bank.account + " (예금주 " + bank.holder + ")", "계좌번호를 복사했네.", document.querySelector(".bankbox .bb"));
    });
    $("#btn-copy-order").addEventListener("click", function () {
      var o = state._opts.filter(function (x) { return x.id === state.payOpt; })[0];
      var text = orderText(o);
      copyText(text, "주문서를 복사했네. 오픈채팅에 붙여 넣게.", $("#order-pre"));
      var orders = store.get(K_ORDER, []);
      if (!Array.isArray(orders)) orders = [];
      orders.unshift({ at: Date.now(), product: state.product, opt: o.id, price: o.price, text: text });
      store.set(K_ORDER, orders.slice(0, 20));
    });
    var pv = $("#btn-preview");
    if (pv) pv.addEventListener("click", function () { unlockPreview(); });
    $("#btn-cancel").addEventListener("click", closeSheet);
  }

  function unlockPreview(items) {
    var u = unlockedMap();
    var ids = items || [state.product];
    ids.forEach(function (id) {
      u[id] = { at: Date.now(), price: prod(id).price, via: "preview" };
    });
    store.set(K_UNLOCK, u);
    closeSheet();
    setReading(state.reading, state.partner, { concern: state.concern });
    renderResult();
    toast("체험판으로 전체를 열었네. 실제 주문은 주문서로 받네.");
    setTimeout(function () {
      var t = $("#ch-4");
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 260);
  }

  /* ================= 목차 · 지난 사주 ================= */
  $("#btn-toc").addEventListener("click", function () {
    var unlocked = state.reading ? isUnlocked(state.product) : false;
    var p = prod(state.product);
    openSheet('<h3 id="sheet-title">목차</h3><p class="sub2">' + ESC(p.name) + ' · ' + (state.chapters || []).length + '장</p>' +
      '<div class="sheet-list">' + (state.chapters || []).map(function (ch, i) {
        var free = i < 3 || unlocked;
        return '<button data-jump="ch-' + ch.n + '"><span class="n">' + ch.n + '</span><span class="l"><b>' + ESC(ch.title) + '</b>' +
          '<span>' + md(ch.summary || ch.lead) + '</span></span>' + (free ? (i < 3 ? '<span class="free">무료</span>' : '') : '<span style="font-size:10px;color:var(--muted-2)">🔒</span>') + '</button>';
      }).join("") + '</div><button class="cta ghost-cta" data-close>닫기</button>');
    $$("[data-jump]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-jump");
        closeSheet();
        var t = document.getElementById(id);
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        else toast("이 장은 아직 잠겨 있네. 남은 장을 열어 주게.");
      });
    });
    $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  });

  $("#btn-history").addEventListener("click", function () {
    var hist = store.get(K_HISTORY, []);
    if (!Array.isArray(hist) || !hist.length) { toast("아직 적어 둔 명부가 없네."); return; }
    openSheet('<h3 id="sheet-title">지난 사주</h3><p class="sub2">이 기기에 남은 명부</p>' +
      '<div class="sheet-list">' + hist.map(function (h, i) {
        var pp = (h.pillars || []).filter(Boolean).join(" ");
        return '<button data-hist="' + i + '"><span class="n">' + (h.dm || "") + '</span><span class="l"><b>' +
          ESC(h.name || "이름 없음") + ' · ' + ESC(prod(h.product).name) + '</b><span>' +
          (h.solar ? h.solar.join(".") : "") + ' · ' + ESC(pp) + '</span></span></button>';
      }).join("") + '</div><button class="cta ghost-cta" data-close>닫기</button>');
    $$("[data-hist]").forEach(function (b) {
      b.addEventListener("click", function () {
        var h = hist[+b.getAttribute("data-hist")];
        closeSheet();
        if (!h || !h.input) { toast("이 기록은 다시 열 수 없네."); return; }
        store.set(K_INPUT, h.input);
        state.product = h.input.product || "classic";
        renderForm();
        go("form");
        toast("지난 명부를 불러왔네. 다시 읽어 보게.");
      });
    });
    $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  });

  $("#btn-guide").addEventListener("click", function () { openPolicy("notice"); });
  $("#btn-back").addEventListener("click", function () { go("home"); renderGrid(); });

  /* ================= 진행바 ================= */
  window.addEventListener("scroll", function () {
    if (document.body.dataset.view !== "result") return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var v = h > 0 ? Math.min(100, Math.max(0, window.scrollY / h * 100)) : 0;
    $("#progress-i").style.width = v + "%";
  }, { passive: true });

  /* ================= 시작 ================= */
  renderTicker(); renderNotices(); renderBest(); renderChips(); renderGrid(); renderBundles();
  heroMotes(); setupMotion(); observeReveal();

  var saved = store.get(K_INPUT, null);
  if (saved) {
    if (saved.product) state.product = saved.product;
    if (saved.calendar) state.cal = saved.calendar;
    if (saved.gender) state.gender = saved.gender;
  }
  var hist0 = store.get(K_HISTORY, []);
  if (Array.isArray(hist0) && hist0.length) $("#btn-history").hidden = false;

  /* 결제 successUrl/failUrl 로 돌아온 경우 — 저장된 명부로 리딩을 다시 그려 잠금을 푼다 */
  var qs0 = null;
  try { qs0 = new URLSearchParams(location.search); } catch (e) { qs0 = null; }
  var codeParam = qs0 ? (qs0.get("unlock") || qs0.get("code") || "") : "";
  var payReturned = handlePayReturn();
  if (!payReturned && codeParam) {
    payReturned = true;
    applyUnlockCode(codeParam).then(function (res) {
      if (!res.ok) {
        var why = res.reason === "expired" ? "유효 기간이 지난 코드입니다."
          : res.reason === "wrong_product" ? "다른 비책 전용 코드입니다."
          : "등록되지 않은 코드입니다.";
        payBanner("열람 코드를 확인하지 못했습니다 — " + why + " 코드를 다시 확인하거나 구매처에 문의해 주세요.", "warn");
      }
    });
    cleanUrl();
  }
  if (!payReturned) {
    var waits = store.get(K_WAIT, []);
    if (Array.isArray(waits) && waits.length) {
      var w0 = waits[0];
      payBanner("입금을 기다리는 주문이 있습니다 — " + ESC(w0.bank || "") + " " + ESC(w0.account || "") +
        " · " + wonTxt(w0.amount) + " · 입금이 확인되면 자동으로 열립니다.", "info");
    }
  }
  startDepositWatch();
  window.addEventListener("resize", setBannerSpace);

  // 큐에이/디버그용
  window.__BYD = {
    state: state, prod: prod, computeFor: computeFor, setReading: setReading,
    renderResult: renderResult, go: go, openDetail: openDetail, openForm: openForm,
    unlockedMap: unlockedMap,
    payCfg: payCfg, payEnabled: payEnabled, handlePayReturn: handlePayReturn, startTossPay: startTossPay,
    verifyCode: verifyCode, applyUnlockCode: applyUnlockCode
  };
})();
