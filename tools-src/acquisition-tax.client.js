/* 주택 취득세 계산기 — 순수 함수 + DOM.
   지방세법 기준. 유상 §11①8, 중과 §13의2, 무상(증여) §11①2, 지방교육세 §151, 농특세, 생애최초 §36의3.
   - 주택 수·감면 요건은 세대 기준 → 위택스/관할 세무과 확인.

   입력 p: {
     cause: "purchase"|"gift"|"inherit"|"original",
     price,                 // 취득가액(무상은 시가표준액)
     area: "small"|"large", // 전용 85㎡ 이하/초과
     houseCount: "one"|"two"|"three"|"four"|"corp",   // 취득 후 세대 주택 수
     adjusted,              // 조정대상지역 여부(bool)
     temp2,                 // 일시적 2주택(bool)
     firstHome,             // 생애최초(bool)
     giftRelation: "family"|"other",  // 증여자 관계(배우자·직계 / 그외)
     giftGiverOneHouse,     // 증여자가 1주택자(bool) — 조정3억↑ 12% 제외 판정
     noHouse                // 상속 시 무주택 세대(bool)
   } */
(function () {
  "use strict";

  function round5(x) { return Math.round(x * 100000) / 100000; }

  // 유상 1주택 표준세율(%)
  function purchaseBaseRate(price, R) {
    var P = R.acquisitionTax.purchase;
    if (price <= P.tier1Max) return P.tier1Rate;
    if (price > P.tier3Over) return P.tier3Rate;
    var r = round5(price * 2 / 300000000 - 3);
    return Math.min(3, Math.max(1, r));
  }

  // 취득세 본세율(%) 및 유형 판정
  function acqRate(p, R) {
    var A = R.acquisitionTax;
    if (p.cause === "gift") {
      // 조정지역 공시 3억↑ 주택 증여 → 12% (단, 증여자 1주택자가 배우자·직계에게 증여 시 제외)
      var heavyGift = p.adjusted && p.price >= A.gift.heavyAdjOver &&
        !(p.giftGiverOneHouse && p.giftRelation === "family");
      return { rate: heavyGift ? A.gift.heavyRate : A.gift.rate, type: heavyGift ? "증여중과" : "증여", heavy: heavyGift };
    }
    if (p.cause === "inherit") {
      return { rate: p.noHouse ? A.inherit.noHouseSpecial : A.inherit.rate, type: "상속", heavy: false };
    }
    if (p.cause === "original") {
      return { rate: A.original.rate, type: "원시취득", heavy: false };
    }
    // 유상 매매
    var base = purchaseBaseRate(p.price, R);
    // 중과 판정(공시 1억 이하 제외)
    var H = A.heavy;
    var isTemp = p.temp2;
    var heavyRate = 0;
    if (p.price > H.excludeUnder && !isTemp) {
      if (p.houseCount === "corp") heavyRate = H.corp;
      else if (p.adjusted) {
        if (p.houseCount === "two") heavyRate = H.adj2;
        else if (p.houseCount === "three" || p.houseCount === "four") heavyRate = H.adj3;
      } else {
        if (p.houseCount === "three") heavyRate = H.non3;
        else if (p.houseCount === "four") heavyRate = H.non4;
      }
    }
    if (heavyRate) return { rate: heavyRate, type: "중과", heavy: true, base: base };
    return { rate: base, type: "일반", heavy: false, base: base };
  }

  function compute(p, R) {
    var A = R.acquisitionTax;
    var ar = acqRate(p, R);
    var rate = ar.rate;
    var acq = Math.floor(p.price * rate / 100);

    // 지방교육세
    var edu;
    if (p.cause === "purchase") {
      edu = ar.heavy ? A.eduTax.heavyRate : round5((ar.base || rate) * 0.1);
    } else {
      // 무상·원시: (표준세율 − 2%) × 20%
      edu = Math.max(0, round5((rate - 2) * 0.2));
    }
    var eduTax = Math.floor(p.price * edu / 100);

    // 농어촌특별세(85㎡ 초과만)
    var rural = 0;
    if (p.area === "large") {
      if (p.cause === "purchase" && ar.heavy) rural = (rate >= 12) ? A.ruralTax.heavy12 : A.ruralTax.heavy8;
      else rural = A.ruralTax.general;
    }
    var ruralTax = Math.floor(p.price * rural / 100);

    // 생애최초 감면(유상·일반, 12억 이하, 최대 200만)
    var firstHomeCut = 0;
    if (p.firstHome && p.cause === "purchase" && p.price <= A.firstHome.maxPrice) {
      firstHomeCut = Math.min(A.firstHome.cap, acq);
    }
    var acqAfter = acq - firstHomeCut;

    var total = acqAfter + eduTax + ruralTax;
    return {
      cause: p.cause, type: ar.type, heavy: ar.heavy,
      rate: rate, baseRate: ar.base,
      acq: acq, firstHomeCut: firstHomeCut, acqAfter: acqAfter,
      eduRate: edu, eduTax: eduTax,
      ruralRate: rural, ruralTax: ruralTax,
      total: total,
      effectiveRate: Math.round(total / p.price * 10000) / 100
    };
  }

  var LOGIC = { compute: compute, acqRate: acqRate, purchaseBaseRate: purchaseBaseRate };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function won(n) { return f(n) + " 원"; }

  function updateMode() {
    var cause = TK.val("cause");
    function show(id, on) { var el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; }
    var isPurchase = cause === "purchase";
    show("f-houseCount", isPurchase);
    show("f-adjusted", isPurchase || cause === "gift");
    show("f-temp2", isPurchase);
    show("f-firstHome", isPurchase);
    show("f-gift", cause === "gift");
    show("f-noHouse", cause === "inherit");
    var pl = document.getElementById("priceLabel");
    if (pl) pl.textContent = (cause === "purchase") ? "취득가액 (실거래가)" : "취득가액 (시가표준액)";
  }

  function chk(id) { var el = document.getElementById(id); return el ? el.checked : false; }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES;
    if (!R || !R.acquisitionTax) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }
    var price = TK.num("price");
    if (isNaN(price) || price <= 0) { err.textContent = "취득가액을 입력하세요."; return; }

    var p = {
      cause: TK.val("cause"),
      price: price,
      area: TK.val("area"),
      houseCount: TK.val("houseCount"),
      adjusted: chk("adjusted"),
      temp2: chk("temp2"),
      firstHome: chk("firstHome"),
      giftRelation: TK.val("giftRelation"),
      giftGiverOneHouse: chk("giftGiverOneHouse"),
      noHouse: chk("noHouse")
    };

    var r = LOGIC.compute(p, R);
    var A = R.acquisitionTax;
    var tagColor = r.heavy ? "#d12e2e" : "#1a7f37";

    var html = '<div class="result-hero"><div class="big"><span>' + f(r.total) + '</span><small>원</small></div>' +
      '<p class="result-sub">총 납부세액 (취득세 + 지방교육세 + 농어촌특별세)</p></div>';
    html += '<table class="calc-table"><tbody>';
    html += '<tr><th>취득 원인</th><td>' + ({purchase:"유상 매매",gift:"증여",inherit:"상속",original:"원시취득"})[r.cause] +
      ' <span style="display:inline-block;padding:1px 7px;border-radius:10px;font-size:12px;color:#fff;background:' + tagColor + '">' + r.type + '</span></td></tr>';
    html += '<tr><th>취득세율</th><td>' + r.rate + '%' + (r.baseRate && r.heavy ? ' <span class="hint">(표준 ' + r.baseRate + '%)</span>' : '') + '</td></tr>';
    html += '<tr><th>취득세</th><td>' + won(r.acq) + '</td></tr>';
    if (r.firstHomeCut > 0) {
      html += '<tr><th>생애최초 감면</th><td>−' + won(r.firstHomeCut) + ' <span class="hint">(최대 200만)</span></td></tr>';
      html += '<tr><th>감면 후 취득세</th><td>' + won(r.acqAfter) + '</td></tr>';
    }
    html += '<tr><th>지방교육세 (' + r.eduRate + '%)</th><td>' + won(r.eduTax) + '</td></tr>';
    html += '<tr><th>농어촌특별세 (' + (r.ruralRate ? r.ruralRate + '%' : '비과세') + ')</th><td>' + won(r.ruralTax) + (p.area === "small" ? ' <span class="hint">(85㎡ 이하)</span>' : '') + '</td></tr>';
    html += '<tr><th>총 납부세액</th><td><strong>' + won(r.total) + '</strong></td></tr>';
    html += '<tr><th>실효세율</th><td>' + r.effectiveRate + '% <span class="hint">(총세액 ÷ 취득가액)</span></td></tr>';
    html += '</tbody></table>';

    // 6~9억 경계 안내(유상)
    if (p.cause === "purchase" && price > 600000000 && price <= 900000000) {
      html += '<div style="margin-top:10px;padding:12px 14px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:14px">' +
        '<strong>6~9억 구간 안내</strong><br>이 구간은 금액이 오를수록 세율이 1%→3%로 올라갑니다. 현재 적용 세율은 ' + r.baseRate + '%입니다. ' +
        '9억을 넘기면 3% 단일세율이 적용되니, 9억 부근에서는 계약금액 조정이 세액에 큰 영향을 줍니다.</div>';
    }

    html += '<p class="footer-notice" style="margin:8px 0 0">※ 신고기한: ' + A.filingDeadline + '. ' +
      (r.firstHomeCut > 0 ? '생애최초 감면은 3년 내 매각·증여·임대 시 추징됩니다. ' : '') +
      '주택 수 산정(분양권·입주권 포함)·감면 요건은 세대 기준이며, 공시가 1억 이하 주택은 중과에서 제외됩니다. 실제 세액은 위택스·관할 세무과에서 확인하세요.</p>';

    document.getElementById("atResult").innerHTML = html;
    TK.showResult();
  }

  var causeSel = document.getElementById("cause");
  if (causeSel) causeSel.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
