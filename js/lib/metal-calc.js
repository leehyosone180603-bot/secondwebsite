/* metal-calc.js — 금·은 시세 계산 공통 로직 + 렌더.
   window.MetalCalc.init("gold"|"silver") 로 페이지에서 호출.
   계산: 1돈가 → 1g 순물질가 → 선택 순도·무게 환산. */
(function () {
  "use strict";

  // 순수 계산 함수 (테스트용 export)
  function compute(P, metal, purityKey, grams) {
    var m = P[metal];
    var don = P.DON_G;
    var fin = P.fineness[metal][purityKey];
    // 기준 순도 1g가 → 100% 순물질 1g가 → 해당 순도 1g가
    var pureBuy1g = (m.perDonBuy / don) / m.baseFineness;
    var pureSell1g = (m.perDonSell / don) / m.baseFineness;
    var buy1g = pureBuy1g * fin;
    var sell1g = pureSell1g * fin;
    return {
      fineness: fin,
      buy1g: buy1g, sell1g: sell1g,
      buy1don: buy1g * don, sell1don: sell1g * don,
      buyTotal: Math.round(buy1g * grams),
      sellTotal: Math.round(sell1g * grams),
      grams: grams
    };
  }

  var LOGIC = { compute: compute };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function gramsOf(weight, unit, DON_G) {
    return unit === "don" ? weight * DON_G : unit === "kg" ? weight * 1000 : weight;
  }

  function init(metal) {
    var P = window.METAL_PRICES;
    var LABEL = metal === "gold" ? "금" : "은";
    function calc() {
      var err = document.getElementById("errorMsg"); if (err) err.textContent = "";
      if (!P) { if (err) err.textContent = "시세 데이터를 불러오지 못했습니다."; return; }
      var weight = TK.num("weight");
      if (isNaN(weight) || weight <= 0) { if (err) err.textContent = "무게를 0보다 크게 입력하세요."; return; }
      var unit = TK.val("unit") || "g";
      var purityKey = TK.val("purity");
      var grams = gramsOf(weight, unit, P.DON_G);
      var r = compute(P, metal, purityKey, grams);

      var unitLabel = unit === "don" ? "돈" : unit === "kg" ? "kg" : "g";
      document.getElementById("metalResult").innerHTML =
        '<div class="result-hero"><div class="big"><span>' + f(r.buyTotal) + '</span><small>원</small></div>' +
        '<p class="result-sub">' + purityKey + ' ' + TK.fmt(weight) + unitLabel +
        ' <b>살 때</b> 기준 (팔 때 ' + f(r.sellTotal) + '원)</p></div>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>순도</th><td>' + purityKey + ' (' + (r.fineness * 100).toFixed(1) + '%)</td></tr>' +
        '<tr><th>무게</th><td>' + TK.fmt(weight) + ' ' + unitLabel + (unit === 'g' ? '' : ' = ' + TK.fmt(Math.round(grams * 100) / 100) + ' g') + ' (' + (Math.round(grams / P.DON_G * 100) / 100) + ' 돈)</td></tr>' +
        '<tr><th>살 때 금액</th><td><strong>' + f(r.buyTotal) + ' 원</strong></td></tr>' +
        '<tr><th>팔 때 금액</th><td>' + f(r.sellTotal) + ' 원</td></tr>' +
        '<tr><th>1g 환산</th><td>살 때 ' + f(r.buy1g) + ' · 팔 때 ' + f(r.sell1g) + ' 원</td></tr>' +
        '<tr><th>1돈(3.75g) 환산</th><td>살 때 ' + f(r.buy1don) + ' · 팔 때 ' + f(r.sell1don) + ' 원</td></tr>' +
        '</tbody></table>' +
        '<p class="footer-notice" style="margin:8px 0 0">※ ' + P.asOf + ' 기준 ' + LABEL + ' 고시가(' + P[metal].source + ')로 계산한 <strong>참고값</strong>입니다. ' +
        (metal === 'gold' ? '18K·14K는 순금(24K)' : '925는 순은(999)') + ' 1돈가에 순도를 곱한 환산가로, 매장별 <b>공임·감정료·수수료는 빠져 있어</b> 실제 매입·판매가와 다를 수 있습니다. 실제 거래 전 당일 고시가를 꼭 확인하세요.</p>';
      TK.showResult();
    }

    var unitSel = document.getElementById("unit");
    function syncUnitLabel() {
      var u = document.getElementById("weightUnit");
      if (u && unitSel) u.textContent = unitSel.value === "don" ? "돈" : unitSel.value === "kg" ? "kg" : "g";
    }
    if (unitSel) unitSel.addEventListener("change", syncUnitLabel);
    if (TK.ready) TK.ready(syncUnitLabel); else syncUnitLabel(); // URL 공유값 복원 후 라벨 동기화
    var btn = document.getElementById("calcBtn");
    if (btn) btn.addEventListener("click", calc);
    if (location.search) TK.ready(calc);
  }

  window.MetalCalc = { init: init, compute: compute };
})();
