/* 전월세 전환율 계산기 — 순수 함수 + DOM.
   법정 전환율(주택) = min(연 10%, 기준금리 + 연 2%)   [주택임대차보호법 §7의2, 시행령 §9]
   법정 전환율(상가) = min(연 12%, 기준금리 × 4.5)       [상가건물 임대차보호법 §12, 시행령 §5]
   - 전세→월세: 상한 월세 = (기존 보증금 − 바꾼 뒤 보증금) × 전환율 ÷ 12 (원 단위 미만 버림)
   - 집주인 제시 월세 검증: 제시 월세 − 상한 월세 = 월/연 초과액
   - 월세→전세: 늘어날 보증금 = 줄일 월세 × 12 ÷ 전환율 (법정 상한 없음, 참고값) */
(function () {
  "use strict";

  function legalRate(propType, baseRate, R) {
    var rc = R.rentConversion;
    if (propType === "commercial") return Math.min(rc.commercial.ceilingRate, baseRate * rc.commercial.multiple);
    return Math.min(rc.housing.ceilingRate, baseRate + rc.housing.spread);
  }
  function round2(x) { return Math.round(x * 100) / 100; }

  // p: { direction, propType, deposit, newDeposit, monthly, offered, baseRate }
  function compute(p, R) {
    var base = (p.baseRate != null && !isNaN(p.baseRate)) ? p.baseRate : R.baseRate.value;
    var rate = round2(legalRate(p.propType, base, R));
    var out = { base: base, rate: rate, propType: p.propType, direction: p.direction, capped: false };
    // 상한에 걸렸는지(주택 10/상가 12 중 어느 쪽이 적용됐는지)
    var rc = R.rentConversion;
    out.ceilApplied = (p.propType === "commercial")
      ? (base * rc.commercial.multiple > rc.commercial.ceilingRate)
      : (base + rc.housing.spread > rc.housing.ceilingRate);

    if (p.direction === "w2j") {
      out.monthly = p.monthly;
      out.depositIncrease = Math.round(p.monthly * 12 / (rate / 100));
      out.newDepositTotal = (p.deposit != null && !isNaN(p.deposit)) ? p.deposit + out.depositIncrease : null;
      return out;
    }
    // j2w / verify 공통: 월세로 돌릴 보증금 차액
    out.convertAmount = p.deposit - p.newDeposit;
    out.monthlyCeil = out.convertAmount > 0 ? Math.floor(out.convertAmount * (rate / 100) / 12) : 0;
    out.annualCeil = out.monthlyCeil * 12;
    if (p.direction === "verify") {
      out.offered = p.offered;
      out.over = p.offered - out.monthlyCeil;
      out.isOver = out.over > 0;
      out.overAnnual = out.over * 12;
    }
    return out;
  }

  var LOGIC = { legalRate: legalRate, compute: compute };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(n); }
  function won(n) { return f(Math.round(n)) + " 원"; }

  function updateMode() {
    var dir = TK.val("direction");
    function show(id, on) { var el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; }
    show("f-deposit", dir === "j2w" || dir === "verify" || dir === "w2j");
    show("f-newDeposit", dir === "j2w" || dir === "verify");
    show("f-monthly", dir === "w2j");
    show("f-offered", dir === "verify");
    // 라벨 미세 조정
    var depLabel = document.getElementById("depositLabel");
    if (depLabel) depLabel.textContent = (dir === "w2j") ? "현재 보증금 (선택)" : "기존 전세 보증금";
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES; if (!R || !R.rentConversion || !R.baseRate) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }
    var dir = TK.val("direction");
    var propType = TK.val("propType");
    var baseOverride = TK.num("baseRate");
    var p = { direction: dir, propType: propType, baseRate: isNaN(baseOverride) ? null : baseOverride };

    if (dir === "w2j") {
      p.monthly = TK.num("monthly");
      if (isNaN(p.monthly) || p.monthly <= 0) { err.textContent = "전세로 돌릴 월세를 입력하세요."; return; }
      p.deposit = TK.num("deposit");
    } else {
      p.deposit = TK.num("deposit");
      p.newDeposit = TK.num("newDeposit");
      if (isNaN(p.deposit) || p.deposit <= 0) { err.textContent = "기존 보증금을 입력하세요."; return; }
      if (isNaN(p.newDeposit)) p.newDeposit = 0;
      if (p.newDeposit >= p.deposit) { err.textContent = "바꾼 뒤 보증금은 기존 보증금보다 작아야 합니다."; return; }
      if (dir === "verify") { p.offered = TK.num("offered"); if (isNaN(p.offered) || p.offered < 0) { err.textContent = "집주인이 제시한 월세를 입력하세요."; return; } }
    }

    var r = LOGIC.compute(p, R);
    var typeLabel = propType === "commercial" ? "상가" : "주택";
    var formula = propType === "commercial"
      ? "min(연 12%, 기준금리 " + r.base + "% × 4.5)"
      : "min(연 10%, 기준금리 " + r.base + "% + 2%)";
    var html = "";

    if (dir === "w2j") {
      html =
        '<div class="result-hero"><div class="big"><span>' + f(r.depositIncrease) + '</span><small>원</small></div>' +
        '<p class="result-sub">월세 ' + won(r.monthly) + '를 전세로 돌릴 때 늘어나는 보증금(참고값)</p></div>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>적용 전환율</th><td>' + r.rate + '% <span class="hint">(' + formula + ')</span></td></tr>' +
        '<tr><th>전세로 돌릴 월세</th><td>' + won(r.monthly) + ' / 월</td></tr>' +
        '<tr><th>늘어날 보증금</th><td><strong>' + won(r.depositIncrease) + '</strong></td></tr>' +
        (r.newDepositTotal != null ? '<tr><th>전환 후 총 보증금</th><td>' + won(r.newDepositTotal) + '</td></tr>' : '') +
        '</tbody></table>' +
        '<p class="footer-notice" style="margin:8px 0 0">※ 월세를 전세로 돌릴 때는 법정 상한이 없습니다. 시장 전환율은 지역·시세에 따라 달라지므로 참고값입니다.</p>';
    } else if (dir === "verify") {
      html =
        '<div class="result-hero"><div class="big" style="color:' + (r.isOver ? '#d12e2e' : '#1a7f37') + '"><span>' +
        (r.isOver ? "초과 " + f(r.over) : "적정") + '</span>' + (r.isOver ? '<small>원/월</small>' : '') + '</div>' +
        '<p class="result-sub">' + (r.isOver ? '집주인 제시 월세가 법정 상한을 월 ' + won(r.over) + ' 초과합니다' : '집주인 제시 월세가 법정 상한 이내입니다') + '</p></div>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>적용 전환율</th><td>' + r.rate + '% <span class="hint">(' + formula + ')</span></td></tr>' +
        '<tr><th>월세로 돌리는 보증금</th><td>' + won(r.convertAmount) + '</td></tr>' +
        '<tr><th>법정 상한 월세</th><td>' + won(r.monthlyCeil) + ' / 월</td></tr>' +
        '<tr><th>집주인 제시 월세</th><td>' + won(r.offered) + ' / 월</td></tr>' +
        '<tr><th>' + (r.isOver ? '월 초과액' : '월 여유') + '</th><td><strong>' + won(Math.abs(r.over)) + '</strong></td></tr>' +
        '<tr><th>' + (r.isOver ? '연 초과액' : '연 여유') + '</th><td>' + won(Math.abs(r.overAnnual)) + '</td></tr>' +
        '</tbody></table>' +
        (r.isOver ? '<p class="footer-notice" style="margin:8px 0 0">※ 법정 전환율은 <strong>기존 계약의 보증금을 월세로 전환</strong>할 때의 상한입니다. 초과분은 조정을 요청하거나 분쟁 시 주택임대차분쟁조정위원회에 상담할 수 있습니다.</p>' : '');
    } else { // j2w
      html =
        '<div class="result-hero"><div class="big"><span>' + f(r.monthlyCeil) + '</span><small>원/월</small></div>' +
        '<p class="result-sub">보증금 ' + won(r.convertAmount) + '를 월세로 돌릴 때 받을 수 있는 최대 월세</p></div>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>적용 전환율</th><td>' + r.rate + '% <span class="hint">(' + formula + ')</span></td></tr>' +
        '<tr><th>월세로 돌리는 보증금</th><td>' + won(r.convertAmount) + '</td></tr>' +
        '<tr><th>상한 월세</th><td><strong>' + won(r.monthlyCeil) + ' / 월</strong></td></tr>' +
        '<tr><th>연간 환산</th><td>' + won(r.annualCeil) + ' / 년</td></tr>' +
        '</tbody></table>';
    }

    // 기준금리 이력표
    var hist = (R.baseRate.history || []);
    if (hist.length) {
      html += '<details class="calc-details" style="margin-top:10px"><summary>기준금리 변동 이력</summary>' +
        '<table class="calc-table"><thead><tr><th>적용일</th><th>기준금리</th><th>' + typeLabel + ' 법정 전환율</th></tr></thead><tbody>' +
        hist.map(function (h) {
          var lr = round2(legalRate(propType, h.rate, R));
          return '<tr><td>' + h.date + '</td><td>' + h.rate + '%</td><td>' + lr + '%</td></tr>';
        }).join("") + '</tbody></table></details>';
    }

    document.getElementById("rcResult").innerHTML = html;
    TK.showResult();
  }

  var dirSel = document.getElementById("direction");
  if (dirSel) dirSel.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
