/* ============================================================
   metal-prices.js — 금·은 기준시세 (수동 갱신 데이터)
   ------------------------------------------------------------
   금 시세·은 시세 계산기가 함께 사용하는 1돈 기준가.
   ※ 날조 금지 — 실제 고시가만 기록한다.
   ※ 매일 1회 트리거가 WebSearch로 당일 고시가를 확인해 갱신한다.

   - 브라우저: window.METAL_PRICES
   - Node: require("../data/metal-prices.js")

   기준: 금=순금 24K 1돈(3.75g), 은=순은 999 1돈(3.75g).
   살 때(buy)는 소매 고시가(부가세 포함), 팔 때(sell)는 매입 고시가.
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.METAL_PRICES = api;
})(this, function () {
  "use strict";
  return {
    asOf: "2026-12-11",          // 기준일 (YYYY-MM-DD)
    DON_G: 3.75,                 // 1돈 = 3.75g
    gold: {
      perDonBuy: 710000,         // 순금 24K 1돈 살 때(부가세 포함)
      perDonSell: 612000,        // 순금 24K 1돈 팔 때
      baseFineness: 0.999,       // 기준 순도(24K)
      source: "한국금거래소 고시(12/11 0시 기준, 살 때 부가세 포함)"
    },
    silver: {
      perDonBuy: 8160,           // 순은 999 1돈 살 때
      perDonSell: 6980,          // 순은 999 1돈 팔 때
      baseFineness: 0.999,       // 기준 순도(999)
      source: "한국금거래소 고시(12/11 0시 기준)"
    },
    // 순도별 함량 비율(기준 순도 대비가 아니라 '순물질 함량')
    fineness: {
      gold:   { "24K": 0.999, "18K": 0.75, "14K": 0.585 },
      silver: { "999": 0.999, "925": 0.925 }
    }
  };
});
