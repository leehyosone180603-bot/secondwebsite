/* 연차·연차수당 계산기 — 순수 함수 + DOM.
   근로기준법 §60. 1년 미만: 1개월 개근 1일(최대 11일). 1년↑ 80% 출근: 15일.
   3년↑: 최초 1년 초과 매 2년 1일 가산, 최대 25일 → min(25, 15 + floor((근속연수−1)/2)).
   - 5인 미만 사업장은 법정 연차(§60) 미적용.
   - 회계연도 기준은 취업규칙에 따라 다르며 근사치. 퇴직 시 입사일 기준과 비교해 유리한(많은) 쪽으로 정산. */
(function () {
  "use strict";

  var DAY = 86400000;
  function parseD(s) { if (!s) return null; var d = new Date(s); return isNaN(d) ? null : d; }
  function monthsBetween(a, b) { // 완성 개월수
    var m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) m -= 1;
    return Math.max(0, m);
  }
  function daysBetween(a, b) { return Math.max(0, Math.floor((b - a) / DAY)); }

  // 입사일 기준 — 올해(현재 회차) 발생 연차
  function joinCurrent(months, rate80) {
    var years = Math.floor(months / 12);
    if (years < 1) return Math.min(11, months);
    if (!rate80) return Math.min(11, months - years * 12); // 80% 미만: 월 개근 방식(근사)
    return Math.min(25, 15 + Math.floor((years - 1) / 2));
  }
  // 입사일 기준 — 입사 후 누적 발생 연차(참고)
  function joinCumulative(months) {
    var years = Math.floor(months / 12);
    if (years < 1) return Math.min(11, months);
    var total = 11; // 1년차 월 개근(최대 11)
    for (var k = 1; k <= years; k++) total += Math.min(25, 15 + Math.floor((k - 1) / 2));
    return total;
  }

  // 회계연도 기준 — 현재 회계연도 발생 연차(근사)
  function fiscalCurrent(join, ref, startMonth, rate80) {
    startMonth = startMonth || 1;
    // 입사 직후 첫 회계연도 시작일
    var firstStart = new Date(join.getFullYear(), startMonth - 1, 1);
    if (firstStart <= join) firstStart = new Date(join.getFullYear() + 1, startMonth - 1, 1);
    var months = monthsBetween(join, ref);
    if (ref < firstStart) return { days: Math.min(11, months), stage: "partial" };
    // 입사연도 재직일수 비례
    var endJoinFY = new Date(firstStart - DAY);
    var daysInJoinYear = daysBetween(join, endJoinFY) + 1;
    var prorated = Math.round(15 * Math.min(365, daysInJoinYear) / 365);
    // 지나온 회계연도 시작 횟수
    var startsPassed = 0, cur = firstStart;
    while (cur <= ref) { startsPassed++; cur = new Date(cur.getFullYear() + 1, startMonth - 1, 1); }
    if (startsPassed <= 1) return { days: prorated, stage: "prorated", prorated: prorated };
    var fiscalYears = startsPassed - 1; // 첫 비례부여 이후 완성 회계연도
    if (!rate80) return { days: Math.min(11, 0), stage: "under80" };
    return { days: Math.min(25, 15 + Math.floor((fiscalYears - 1) / 2)), stage: "full" };
  }

  // p: { join, ref, basis:"join"|"fiscal", fiscalStartMonth, small(5인미만 bool), rate80, weekHours, used, wageType:"daily"|"monthly", wage }
  function compute(p, R) {
    var join = parseD(p.join), ref = parseD(p.ref);
    if (!join || !ref || ref < join) return { error: "날짜 오류" };
    var months = monthsBetween(join, ref);
    var years = Math.floor(months / 12);

    var jc = joinCurrent(months, p.rate80);
    var jcum = joinCumulative(months);
    var fc = fiscalCurrent(join, ref, p.fiscalStartMonth, p.rate80);

    var primary = (p.basis === "fiscal") ? fc.days : jc;
    var used = (p.used && p.used > 0) ? p.used : 0;
    var remain = Math.max(0, primary - used);

    // 단시간 비례(주 소정근로 < 40)
    var wk = (p.weekHours && p.weekHours > 0) ? p.weekHours : 40;
    var isPart = wk < 40;
    var ratio = Math.min(1, wk / 40);
    var remainHours = isPart ? Math.round(primary * ratio * 8 * 10) / 10 : null;
    var remainHoursUnused = isPart ? Math.round(remain * ratio * 8 * 10) / 10 : null;

    // 연차수당
    var dailyWage = null, hourly = null, allowance = null;
    if (p.wage && p.wage > 0) {
      if (p.wageType === "monthly") { hourly = p.wage / 209; dailyWage = Math.round(hourly * 8); }
      else { dailyWage = p.wage; hourly = p.wage / 8; }
      allowance = isPart ? Math.round(remainHoursUnused * hourly) : Math.round(remain * dailyWage);
    }

    return {
      months: months, years: years,
      join: jc, joinCumulative: jcum, fiscal: fc,
      basis: p.basis, primary: primary, used: used, remain: remain,
      isPart: isPart, weekHours: wk, remainHours: remainHours, remainHoursUnused: remainHoursUnused,
      dailyWage: dailyWage, allowance: allowance,
      small: p.small
    };
  }

  var LOGIC = { compute: compute, joinCurrent: joinCurrent, joinCumulative: joinCumulative, fiscalCurrent: fiscalCurrent };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function won(n) { return f(n) + " 원"; }
  function chk(id) { var el = document.getElementById(id); return el ? el.checked : false; }

  function updateMode() {
    var basis = TK.val("basis");
    var el = document.getElementById("f-fiscalMonth");
    if (el) el.style.display = (basis === "fiscal") ? "" : "none";
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var join = TK.val("joinDate"), ref = TK.val("refDate");
    if (!join) { err.textContent = "입사일을 입력하세요."; return; }
    if (!ref) { var t = new Date(); ref = t.toISOString().slice(0, 10); }

    var p = {
      join: join, ref: ref,
      basis: TK.val("basis"),
      fiscalStartMonth: parseInt(TK.val("fiscalStartMonth"), 10) || 1,
      small: chk("small"),
      rate80: chk("rate80"),
      weekHours: TK.num("weekHours"),
      used: TK.num("used"),
      wageType: TK.val("wageType"),
      wage: TK.num("wage")
    };
    if (isNaN(p.used)) p.used = 0;

    var r = LOGIC.compute(p, R_check());
    if (r.error) { err.textContent = "입사일과 기준일(퇴사일)을 바르게 입력하세요."; return; }

    var yLabel = r.years + "년 " + (r.months % 12) + "개월";
    var basisLabel = r.basis === "fiscal" ? "회계연도 기준" : "입사일 기준";

    var html = "";
    if (r.small) {
      html += '<div style="margin-bottom:10px;padding:12px 14px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:14px">' +
        '<strong>상시 5인 미만 사업장</strong><br>근로기준법 제60조 연차유급휴가가 <strong>법적으로 적용되지 않습니다</strong>. 아래 값은 5인 이상이라면 발생할 연차의 참고치입니다.</div>';
    }
    html += '<div class="result-hero"><div class="big"><span>' + f(r.primary) + '</span><small>일</small></div>' +
      '<p class="result-sub">' + basisLabel + ' 올해 발생 연차 (근속 ' + yLabel + ')</p></div>';

    html += '<table class="calc-table"><tbody>';
    html += '<tr><th>근속기간</th><td>' + yLabel + ' <span class="hint">(' + r.months + '개월)</span></td></tr>';
    html += '<tr><th>입사일 기준 올해 발생</th><td>' + r.join + '일' + (r.basis === "join" ? ' <span class="hint">(적용)</span>' : '') + '</td></tr>';
    html += '<tr><th>회계연도 기준 올해 발생</th><td>' + r.fiscal.days + '일' + (r.fiscal.stage === "prorated" ? ' <span class="hint">(입사연도 비례)</span>' : '') + (r.basis === "fiscal" ? ' <span class="hint">(적용)</span>' : '') + '</td></tr>';
    html += '<tr><th>입사 후 누적 발생(참고)</th><td>' + r.joinCumulative + '일</td></tr>';
    html += '<tr><th>사용한 연차</th><td>' + r.used + '일</td></tr>';
    html += '<tr><th>남은 연차</th><td><strong>' + r.remain + '일</strong>' + (r.isPart ? ' <span class="hint">(단시간 ' + r.remainHoursUnused + '시간)</span>' : '') + '</td></tr>';
    if (r.isPart) html += '<tr><th>단시간 비례</th><td>주 ' + r.weekHours + '시간 → 올해 연차 ' + r.remainHours + '시간</td></tr>';
    if (r.allowance != null) {
      html += '<tr><th>1일 통상임금</th><td>' + won(r.dailyWage) + '</td></tr>';
      html += '<tr><th>연차수당(미사용분)</th><td><strong>' + won(r.allowance) + '</strong></td></tr>';
    }
    html += '</tbody></table>';

    // 유불리 비교
    var diff = r.join - r.fiscal.days;
    if (diff !== 0) {
      var better = diff > 0 ? "입사일 기준" : "회계연도 기준";
      html += '<div style="margin-top:10px;padding:12px 14px;border-radius:10px;background:#eef6ff;border:1px solid #cfe3fb;font-size:14px">' +
        '<strong>입사일 vs 회계연도</strong><br>올해 발생 연차가 ' + better + '이 ' + Math.abs(diff) + '일 더 많습니다. 퇴직 정산 시 근로자에게 <strong>유리한(많은) 쪽</strong>으로 받을 수 있습니다. 회계연도 값은 취업규칙·비례 기준에 따라 달라지는 근사치입니다.</div>';
    }

    html += '<p class="footer-notice" style="margin:8px 0 0">※ 1년 미만은 1개월 개근 시 1일(최대 11일), 1년 이상 80% 출근 시 15일, 3년 이상부터 2년마다 1일 가산(최대 25일)입니다. 연차수당·정산은 사업장 취업규칙과 노무사 확인을 권장합니다.</p>';

    document.getElementById("alResult").innerHTML = html;
    TK.showResult();
  }
  function R_check() { return window.RATES || {}; }

  var basisSel = document.getElementById("basis");
  if (basisSel) basisSel.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
