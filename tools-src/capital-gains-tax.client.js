/* 양도소득세 계산기 — 순수 함수 + DOM.
   소득세법 기준. 기본세율 §55, 장특 §95②, 중과 §104⑦, 기본공제 §103.
   - 비과세·중과·감면은 세대 사실관계에 따라 달라지므로 모의 세액임(신고 전 홈택스/세무사 확인).

   입력 p: {
     assetType: "house"|"presale"|"land",
     salePrice, buyPrice, expense,        // 양도가액 / 취득가액 / 필요경비
     holdYears, holdMonths,               // 보유기간(소수연수로 전달)  -> holdYears 는 '만 보유연수(정수)', holdFrac 는 1년/2년 판정용 총개월
     holdTotalMonths,                     // 단기(1·2년) 판정용 총 개월수
     liveYears,                           // 거주 만연수(정수)
     houseCount: "one"|"temp2"|"two"|"three",  // 1주택/일시적2주택/2주택/3주택↑
     adjusted,                            // 조정대상지역 여부(bool)
     share,                               // 공동명의 내 지분율(%)
     usedBasicDeduction                   // 올해 기본공제 이미 사용(bool)
   } */
(function () {
  "use strict";

  function progressiveTax(base, brackets) {
    if (base <= 0) return 0;
    for (var i = 0; i < brackets.length; i++) {
      var b = brackets[i];
      if (b.upTo == null || base <= b.upTo) return Math.floor(base * b.rate / 100 - b.deduction);
    }
    return 0;
  }
  function topRate(base, brackets) {
    for (var i = 0; i < brackets.length; i++) {
      var b = brackets[i];
      if (b.upTo == null || base <= b.upTo) return b.rate;
    }
    return brackets[brackets.length - 1].rate;
  }

  // 장기보유특별공제율(%) 계산
  function ltsdRate(p, R) {
    var L = R.capitalGainsTax.ltsd;
    // 주택만 1세대1주택 표2 대상. 분양권/토지도 일반 표1은 가능(단, 분양권은 장특 대상 아님 → 0)
    if (p.assetType === "presale") return 0; // 분양권은 장특 미적용
    var isOne = (p.houseCount === "one" || p.houseCount === "temp2");
    // 중과 대상(조정지역 다주택)은 장특 배제
    if (isHeavy(p, R)) return 0;
    if (p.assetType === "house" && isOne && p.liveYears >= L.own1house.requireLiveYears && p.holdYears >= L.own1house.hold.startYear) {
      var hold = Math.min(L.own1house.hold.max, p.holdYears * L.own1house.hold.perYear);
      var live = (p.liveYears >= L.own1house.live.startYear) ? Math.min(L.own1house.live.max, p.liveYears * L.own1house.live.perYear) : 0;
      return Math.min(L.own1house.max, hold + live);
    }
    // 일반(표1): 보유 3년 이상
    if (p.holdYears >= L.general.startYear) return Math.min(L.general.max, p.holdYears * L.general.perYear);
    return 0;
  }

  // 조정지역 다주택 중과 적용 여부
  function isHeavy(p, R) {
    var H = R.capitalGainsTax;
    if (!H.heavyActive) return false;
    if (p.assetType !== "house") return false;
    if (!p.adjusted) return false;
    if (p.houseCount === "two" || p.houseCount === "three") return true;
    return false;
  }

  // 단기세율(%) — 해당 없으면 null
  function shortTermRate(p, R) {
    var S = R.capitalGainsTax.shortTermRate;
    var m = p.holdTotalMonths;
    if (p.assetType === "presale") {
      return (m < 12) ? S.presale.under1y : S.presale.over1y; // 분양권은 상시 중과(1년↑ 60%)
    }
    if (p.assetType === "house") {
      if (m < 12) return S.house.under1y;
      if (m < 24) return S.house.under2y;
      return null;
    }
    // land/기타
    if (m < 12) return S.land.under1y;
    if (m < 24) return S.land.under2y;
    return null;
  }

  // 한 사람 몫(지분 반영)에 대한 세액 계산
  function taxForShare(taxableGainShare, p, R, applyBasicDeduction) {
    var H = R.capitalGainsTax;
    var brackets = R.incomeTax.brackets;
    var basicDed = (applyBasicDeduction && !p.usedBasicDeduction) ? H.basicDeduction : 0;
    var taxBase = Math.max(0, taxableGainShare - basicDed);
    var out = { taxBase: taxBase, basicDed: basicDed };

    var st = shortTermRate(p, R);
    var heavy = isHeavy(p, R);
    if (st != null) {
      out.rateType = "단기";
      out.rateLabel = st + "% 단일세율";
      out.gross = Math.floor(taxBase * st / 100);
      out.appliedRate = st;
    } else {
      var baseTax = progressiveTax(taxBase, brackets);
      var tr = topRate(taxBase, brackets);
      if (heavy) {
        var sur = (p.houseCount === "three") ? H.heavySurcharge.three : H.heavySurcharge.two;
        out.rateType = "중과";
        out.rateLabel = "기본세율 + " + sur + "%p";
        out.gross = baseTax + Math.floor(taxBase * sur / 100);
        out.appliedRate = tr + sur;
      } else {
        out.rateType = "기본";
        out.rateLabel = "기본세율(6~45% 누진)";
        out.gross = baseTax;
        out.appliedRate = tr;
      }
    }
    out.local = Math.floor(out.gross * H.localTaxRate / 100);
    out.total = out.gross + out.local;
    return out;
  }

  function compute(p, R) {
    var H = R.capitalGainsTax;
    var out = { assetType: p.assetType };
    var rawGain = p.salePrice - p.buyPrice - p.expense; // 양도차익(전체)
    out.rawGain = rawGain;

    // 1세대1주택 비과세 판정(주택 & 1주택/일시적2주택 & 보유 2년↑)
    var isOne = (p.assetType === "house" && (p.houseCount === "one" || p.houseCount === "temp2"));
    out.exempt = false; out.exemptReason = "";
    var taxableGain = rawGain;
    if (isOne && p.holdYears >= 2) {
      if (p.salePrice <= H.highValueThreshold) {
        out.exempt = true;
        out.exemptReason = "1세대 1주택 비과세(양도가 12억 이하, 2년 이상 보유)";
        taxableGain = 0;
      } else if (rawGain > 0) {
        // 고가주택: 12억 초과분만 과세
        taxableGain = Math.round(rawGain * (p.salePrice - H.highValueThreshold) / p.salePrice);
        out.highValue = true;
        out.exemptReason = "1세대 1주택 고가주택: 12억 초과분만 과세";
      }
    }
    out.taxableGain = taxableGain; // 장특 전 과세 양도차익(전체)

    // 장특공제
    out.ltsdRate = (taxableGain > 0) ? ltsdRate(p, R) : 0;
    out.ltsdAmount = Math.floor(taxableGain * out.ltsdRate / 100);
    out.gainIncome = taxableGain - out.ltsdAmount; // 양도소득금액(전체)
    out.heavy = isHeavy(p, R);

    // 지분 반영
    var share = (p.share && p.share > 0 && p.share <= 100) ? p.share : 100;
    out.share = share;
    var myGain = Math.round(out.gainIncome * share / 100);
    out.myGainIncome = myGain;

    var my = taxForShare(myGain, p, R, true);
    out.rateType = my.rateType; out.rateLabel = my.rateLabel; out.appliedRate = my.appliedRate;
    out.taxBase = my.taxBase; out.basicDed = my.basicDed;
    out.gross = my.gross; out.local = my.local; out.total = my.total;

    // 세후 수령액(내 지분 기준): 내 양도차익 - 내 세금
    out.myRawGain = Math.round(rawGain * share / 100);
    out.afterTax = out.myRawGain - out.total;
    out.effectiveRate = (myGain > 0) ? Math.round(out.total / myGain * 1000) / 10 : 0;

    // 공동명의 분산 비교(지분<100일 때): 단독명의였다면?
    if (share < 100 && out.gainIncome > 0 && shortTermRate(p, R) == null && !out.heavy) {
      var soloTax = taxForShare(out.gainIncome, p, R, true);
      var owners = Math.max(2, Math.round(100 / share));
      var jointTotal = out.total * owners; // (근사: 동일 지분 가정)
      out.compare = {
        solo: soloTax.total,
        joint: jointTotal,
        owners: owners,
        saved: soloTax.total - jointTotal
      };
    }
    return out;
  }

  var LOGIC = { compute: compute, ltsdRate: ltsdRate, isHeavy: isHeavy, shortTermRate: shortTermRate, progressiveTax: progressiveTax };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function won(n) { return f(n) + " 원"; }
  function eok(n) { // 억/만원 보조표기
    var sign = n < 0 ? "-" : ""; n = Math.abs(n);
    var e = Math.floor(n / 100000000), man = Math.floor((n % 100000000) / 10000);
    var s = [];
    if (e) s.push(e + "억");
    if (man) s.push(f(man) + "만");
    return s.length ? sign + s.join(" ") + "원" : "";
  }

  // 날짜 → 만 연수/총 개월수
  function dateDiff(d1, d2) {
    if (!d1 || !d2) return null;
    var a = new Date(d1), b = new Date(d2);
    if (isNaN(a) || isNaN(b) || b < a) return null;
    var months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) months -= 1;
    var years = Math.floor(months / 12);
    return { years: years, months: months };
  }

  function updateMode() {
    var atv = TK.val("assetType");
    var at = (atv === "redevelop") ? "house" : atv;
    var one = (TK.val("houseCount") === "one" || TK.val("houseCount") === "temp2");
    function show(id, on) { var el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; }
    // 거주기간은 주택 & 1주택 계열에서만 의미
    show("f-live", at === "house" && one);
    show("f-adjusted", at === "house");
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES;
    if (!R || !R.capitalGainsTax || !R.incomeTax) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }

    var salePrice = TK.num("salePrice"), buyPrice = TK.num("buyPrice"), expense = TK.num("expense");
    if (isNaN(salePrice) || salePrice <= 0) { err.textContent = "양도가액을 입력하세요."; return; }
    if (isNaN(buyPrice) || buyPrice < 0) { err.textContent = "취득가액을 입력하세요."; return; }
    if (isNaN(expense) || expense < 0) expense = 0;

    var buyDate = TK.val("buyDate"), saleDate = TK.val("saleDate");
    var hd = dateDiff(buyDate, saleDate);
    if (!hd) { err.textContent = "취득일과 양도일(잔금일)을 바르게 입력하세요. (양도일이 취득일보다 뒤)"; return; }

    var ld = dateDiff(TK.val("liveStart"), TK.val("liveEnd"));
    var liveYears = ld ? ld.years : 0;

    var share = TK.num("share"); if (isNaN(share) || share <= 0 || share > 100) share = 100;

    var atRaw = TK.val("assetType");
    var at = (atRaw === "redevelop") ? "house" : atRaw; // 조합원입주권은 단기세율·중과에서 주택 취급(개략)
    var p = {
      assetType: at,
      salePrice: salePrice, buyPrice: buyPrice, expense: expense,
      holdYears: hd.years, holdTotalMonths: hd.months,
      liveYears: liveYears,
      houseCount: TK.val("houseCount"),
      adjusted: document.getElementById("adjusted") ? document.getElementById("adjusted").checked : false,
      share: share,
      usedBasicDeduction: document.getElementById("usedBasicDeduction") ? document.getElementById("usedBasicDeduction").checked : false
    };

    var r = LOGIC.compute(p, R);
    var H = R.capitalGainsTax;
    var holdLabel = hd.years + "년 " + (hd.months % 12) + "개월";

    var html = "";
    if (r.exempt) {
      html += '<div class="result-hero"><div class="big" style="color:#1a7f37"><span>비과세</span></div>' +
        '<p class="result-sub">' + r.exemptReason + '</p></div>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>양도차익</th><td>' + won(r.rawGain) + (eok(r.rawGain) ? ' <span class="hint">(' + eok(r.rawGain) + ')</span>' : '') + '</td></tr>' +
        '<tr><th>보유기간</th><td>' + holdLabel + '</td></tr>' +
        '<tr><th>납부세액</th><td><strong>0 원</strong></td></tr>' +
        '</tbody></table>' +
        '<p class="footer-notice" style="margin:8px 0 0">※ 비과세라도 양도가 12억 초과 고가주택·부수토지 과다 등은 과세될 수 있습니다. 신고 전 확인하세요.</p>';
    } else {
      var heroColor = "";
      html += '<div class="result-hero"><div class="big"><span>' + f(r.total) + '</span><small>원</small></div>' +
        '<p class="result-sub">총 납부세액 (양도소득세 + 지방소득세' + (r.share < 100 ? ', 내 지분 ' + r.share + '%' : '') + ')</p></div>';
      html += '<table class="calc-table"><tbody>';
      html += '<tr><th>① 양도차익</th><td>' + won(r.rawGain) + (eok(r.rawGain) ? ' <span class="hint">(' + eok(r.rawGain) + ')</span>' : '') + '</td></tr>';
      if (r.highValue) html += '<tr><th>과세 양도차익</th><td>' + won(r.taxableGain) + ' <span class="hint">(12억 초과분)</span></td></tr>';
      html += '<tr><th>② 장기보유특별공제</th><td>' + (r.ltsdRate > 0 ? r.ltsdRate + '% → −' + won(r.ltsdAmount) : '해당 없음' + (r.heavy ? ' (중과 대상 배제)' : '')) + '</td></tr>';
      html += '<tr><th>③ 양도소득금액</th><td>' + won(r.gainIncome) + (r.share < 100 ? ' <span class="hint">(내 지분 ' + won(r.myGainIncome) + ')</span>' : '') + '</td></tr>';
      html += '<tr><th>④ 기본공제</th><td>' + (r.basicDed > 0 ? '−' + won(r.basicDed) : '미적용(올해 사용)') + '</td></tr>';
      html += '<tr><th>⑤ 과세표준</th><td>' + won(r.taxBase) + '</td></tr>';
      var tagColor = r.rateType === "중과" ? "#d12e2e" : (r.rateType === "단기" ? "#c2410c" : "#1a7f37");
      html += '<tr><th>⑥ 적용 세율</th><td>' + r.rateLabel + ' <span style="display:inline-block;padding:1px 7px;border-radius:10px;font-size:12px;color:#fff;background:' + tagColor + '">' + r.rateType + '</span></td></tr>';
      html += '<tr><th>⑦ 산출세액</th><td><strong>' + won(r.gross) + '</strong></td></tr>';
      html += '<tr><th>⑧ 지방소득세(10%)</th><td>' + won(r.local) + '</td></tr>';
      html += '<tr><th>총 납부세액</th><td><strong>' + won(r.total) + '</strong></td></tr>';
      html += '<tr><th>실효세율</th><td>' + r.effectiveRate + '% <span class="hint">(세액 ÷ 양도소득금액)</span></td></tr>';
      html += '<tr><th>세후 수령액</th><td>' + won(r.afterTax) + ' <span class="hint">(내 양도차익 − 세금)</span></td></tr>';
      html += '</tbody></table>';

      if (r.compare && r.compare.saved > 0) {
        html += '<div style="margin-top:10px;padding:12px 14px;border-radius:10px;background:#eef6ff;border:1px solid #cfe3fb;font-size:14px"><strong>공동명의 절세 효과</strong><br>' +
          '단독명의였다면 ' + won(r.compare.solo) + ', 공동명의(' + r.compare.owners + '인 균등) 합계 약 ' + won(r.compare.joint) +
          ' → 누진 분산으로 약 <strong>' + won(r.compare.saved) + '</strong> 절감(근사).</div>';
      }

      html += '<p class="footer-notice" style="margin:8px 0 0">※ 신고기한: ' + H.filingDeadline + '. ' +
        (r.heavy ? '조정대상지역 다주택 중과를 적용했습니다. 2027~2028 완화는 세제개편안 단계이니 국세청 공지를 확인하세요. ' : '') +
        '비과세·중과·감면 판정은 세대 사실관계에 따라 달라지므로 신고 전 홈택스·세무사 확인을 권장합니다.</p>';
    }

    document.getElementById("cgtResult").innerHTML = html;
    TK.showResult();
  }

  var atSel = document.getElementById("assetType"), hcSel = document.getElementById("houseCount");
  if (atSel) atSel.addEventListener("change", updateMode);
  if (hcSel) hcSel.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
