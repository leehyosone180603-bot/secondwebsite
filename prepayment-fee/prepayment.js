/* 중도상환수수료 계산기 — 슬라이딩(잔존기간 비례) 방식.
   수수료 = 중도상환금액 × 수수료율 × (잔존기간 / 면제기간).
   경과기간이 면제기간(보통 3년) 이상이면 수수료 0. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var TK = window.ToolKit;

  function f(n) { return TK.fmt(n); }

  function feeFor(amount, ratePct, elapsed, waiver) {
    if (elapsed >= waiver) return 0;
    var remain = waiver - elapsed;
    return Math.round(amount * (ratePct / 100) * (remain / waiver));
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var amount = TK.num("amount");
    var rate = TK.num("rate"); if (isNaN(rate)) rate = 1.2;
    var elapsed = TK.num("elapsed");
    var waiver = TK.num("waiver"); if (isNaN(waiver)) waiver = 36;
    if (isNaN(amount) || amount <= 0) { err.textContent = "중도상환금액을 입력하세요."; return; }
    if (isNaN(elapsed) || elapsed < 0) { err.textContent = "대출 경과기간(개월)을 입력하세요."; return; }
    if (waiver < 1) { err.textContent = "면제기간은 1개월 이상이어야 합니다."; return; }

    var fee = feeFor(amount, rate, elapsed, waiver);
    var exempt = elapsed >= waiver;
    var remain = Math.max(0, waiver - elapsed);
    var progress = Math.min(100, Math.round(elapsed / waiver * 100));

    var hero = exempt
      ? '<div class="result-hero"><div class="big"><span>0</span><small>원</small></div><p class="result-sub">면제기간(' + waiver + '개월) 경과 — 중도상환수수료 면제</p></div>'
      : '<div class="result-hero"><div class="big"><span>' + f(fee) + '</span><small>원</small></div><p class="result-sub">예상 중도상환수수료 (수수료율 ' + rate + '%)</p></div>';

    // 수수료율 비교(신규 개편 0.6 / 중간 0.9 / 기존 1.2)
    var cmpRows = [0.6, 0.9, 1.2].map(function (rp) {
      var ff = feeFor(amount, rp, elapsed, waiver);
      return '<tr' + (Math.abs(rp - rate) < 0.001 ? ' style="background:#eef6ff"' : '') + '><td>' + rp + '%</td><td>' + f(ff) + ' 원</td></tr>';
    }).join("");

    document.getElementById("prepayResult").innerHTML =
      hero +
      '<table class="calc-table"><tbody>' +
      '<tr><th>중도상환금액</th><td>' + f(amount) + ' 원</td></tr>' +
      '<tr><th>경과 / 면제기간</th><td>' + elapsed + ' / ' + waiver + ' 개월 (' + progress + '% 경과)</td></tr>' +
      '<tr><th>잔존기간</th><td>' + remain + ' 개월</td></tr>' +
      '<tr><th>예상 수수료</th><td><strong>' + f(fee) + ' 원</strong></td></tr>' +
      '<tr><th>중도상환 후 실수령/절감</th><td>원금 ' + f(amount) + '원에서 수수료 ' + f(fee) + '원 차감</td></tr>' +
      '</tbody></table>' +
      '<h3 style="margin:16px 0 6px;font-size:.95rem">수수료율별 비교</h3>' +
      '<table class="calc-table"><thead><tr><th>수수료율</th><th>예상 수수료</th></tr></thead><tbody>' + cmpRows + '</tbody></table>' +
      '<p class="hint" style="margin:8px 0 0">2025.1.13 개편으로 신규 주택담보대출 중도상환수수료는 5대 은행 평균 약 0.6%대로 낮아졌습니다(기존 계약엔 소급 적용 안 됨). 실제 수수료율·면제기간·계산식은 약정서와 은행 안내로 확인하세요.</p>';
    TK.showResult();
  }

  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(calc);
})();
