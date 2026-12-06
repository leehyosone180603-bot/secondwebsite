/* 육아휴직급여 계산기 — 순수 함수 + DOM.
   고용보험법 시행령 §95(일반)·§95의3(6+6 부모육아휴직제).
   - 일반: 1~3개월 100%(상한 250만), 4~6개월 100%(상한 200만), 7개월~ 80%(상한 160만), 하한 70만. 한부모 1~3개월 상한 300만.
   - 6+6: 생후 18개월 내 부모 모두 사용 시 각자 첫 6개월 100%, 상한 1·2개월 250·3개월 300·4개월 350·5개월 400·6개월 450만.
   - 실제 지급은 고용24·고용센터 확인. */
(function () {
  "use strict";

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

  function monthlyNormal(i, wage, singleParent, P) {
    var N = P.normal, rate, cap;
    if (i <= 3) { rate = N.m1to3.rate; cap = singleParent ? N.singleParentM1to3Cap : N.m1to3.cap; }
    else if (i <= 6) { rate = N.m4to6.rate; cap = N.m4to6.cap; }
    else { rate = N.m7plus.rate; cap = N.m7plus.cap; }
    return { rate: rate, cap: cap, pay: Math.round(clamp(wage * rate / 100, P.floor, cap)) };
  }
  function monthly66(i, wage, P) {
    var cap = P.special66.caps[i - 1];
    return { rate: P.special66.rate, cap: cap, pay: Math.round(clamp(wage * P.special66.rate / 100, P.floor, cap)) };
  }

  // 한 사람 계산. use66: 6+6 적용 여부
  function person(wage, months, singleParent, use66, P) {
    months = Math.max(1, Math.min(P.maxMonths, months));
    var rowsN = [], rows66 = [], totalN = 0, total66 = 0;
    for (var i = 1; i <= months; i++) {
      var n = monthlyNormal(i, wage, singleParent, P);
      rowsN.push({ m: i, rate: n.rate, cap: n.cap, pay: n.pay });
      totalN += n.pay;
      var s;
      if (use66 && i <= 6) s = monthly66(i, wage, P);
      else s = monthlyNormal(i, wage, singleParent, P);
      rows66.push({ m: i, rate: s.rate, cap: s.cap, pay: s.pay });
      total66 += s.pay;
    }
    return { months: months, rowsNormal: rowsN, rows66: rows66, totalNormal: totalN, total66: total66, applied: use66 ? total66 : totalN, appliedRows: use66 ? rows66 : rowsN };
  }

  // p: { wage, months, useSpouse, spouseWage, spouseMonths, within18, singleParent }
  function compute(p, R) {
    var P = R.parentalLeave;
    var use66 = !!(p.useSpouse && p.within18);
    var me = person(p.wage, p.months, p.singleParent, use66, P);
    var out = { use66: use66, me: me };
    if (p.useSpouse) {
      var sp = person(p.spouseWage || 0, p.spouseMonths || p.months, false, use66, P);
      out.spouse = sp;
      out.coupleApplied = me.applied + sp.applied;
      out.coupleNormal = me.totalNormal + sp.totalNormal;
      out.extra66 = use66 ? (out.coupleApplied - out.coupleNormal) : 0;
    } else {
      out.coupleApplied = me.applied;
    }
    // 통상임금 대비 대체율(본인, 적용 기준 평균)
    var totalWageBase = p.wage * me.months;
    out.replaceRate = totalWageBase > 0 ? Math.round(me.applied / totalWageBase * 1000) / 10 : 0;
    return out;
  }

  var LOGIC = { compute: compute, person: person, monthlyNormal: monthlyNormal, monthly66: monthly66 };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function won(n) { return f(n) + " 원"; }
  function chk(id) { var el = document.getElementById(id); return el ? el.checked : false; }

  function updateMode() {
    var on = chk("useSpouse");
    var el = document.getElementById("f-spouse"); if (el) el.style.display = on ? "" : "none";
  }

  function rowsTable(rows, title) {
    var h = '<table class="calc-table"><thead><tr><th>개월</th><th>지급률</th><th>상한</th><th>지급액</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr><td>' + r.m + '개월째</td><td>' + r.rate + '%</td><td>' + f(r.cap) + '</td><td><strong>' + f(r.pay) + '</strong></td></tr>';
    });
    h += '</tbody></table>';
    return h;
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES;
    if (!R || !R.parentalLeave) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }
    var wage = TK.num("wage");
    if (isNaN(wage) || wage <= 0) { err.textContent = "본인 월 통상임금을 입력하세요."; return; }
    var months = TK.num("months"); if (isNaN(months) || months < 1) months = 12;

    var p = {
      wage: wage, months: months,
      useSpouse: chk("useSpouse"),
      spouseWage: TK.num("spouseWage"),
      spouseMonths: TK.num("spouseMonths"),
      within18: chk("within18"),
      singleParent: chk("singleParent")
    };
    if (p.useSpouse && (isNaN(p.spouseWage) || p.spouseWage <= 0)) { err.textContent = "배우자 월 통상임금을 입력하세요."; return; }
    if (isNaN(p.spouseMonths) || p.spouseMonths < 1) p.spouseMonths = months;

    var r = LOGIC.compute(p, R);
    var P = R.parentalLeave;

    var html = '<div class="result-hero"><div class="big"><span>' + f(r.coupleApplied) + '</span><small>원</small></div>' +
      '<p class="result-sub">' + (p.useSpouse ? '부부 합산 ' : '본인 ') + '육아휴직급여 총액' + (r.use66 ? ' (6+6 특례 적용)' : '') + '</p></div>';

    html += '<table class="calc-table"><tbody>';
    html += '<tr><th>본인 총액</th><td><strong>' + won(r.me.applied) + '</strong> <span class="hint">(' + r.me.months + '개월)</span></td></tr>';
    if (p.useSpouse) {
      html += '<tr><th>배우자 총액</th><td>' + won(r.spouse.applied) + ' <span class="hint">(' + r.spouse.months + '개월)</span></td></tr>';
      html += '<tr><th>부부 합산</th><td><strong>' + won(r.coupleApplied) + '</strong></td></tr>';
      if (r.use66 && r.extra66 > 0) html += '<tr><th>6+6 추가 수령(일반 대비)</th><td style="color:#1a7f37"><strong>+' + won(r.extra66) + '</strong></td></tr>';
    }
    html += '<tr><th>본인 통상임금 대비 대체율</th><td>' + r.replaceRate + '%</td></tr>';
    html += '</tbody></table>';

    html += '<h3 style="margin:14px 0 6px;font-size:15px">본인 월별 지급표' + (r.use66 ? ' (6+6 특례)' : '') + '</h3>';
    html += rowsTable(r.me.appliedRows);
    if (p.useSpouse) {
      html += '<h3 style="margin:14px 0 6px;font-size:15px">배우자 월별 지급표' + (r.use66 ? ' (6+6 특례)' : '') + '</h3>';
      html += rowsTable(r.spouse.appliedRows);
    }

    if (r.use66) {
      html += '<div style="margin-top:10px;padding:12px 14px;border-radius:10px;background:#eef6ff;border:1px solid #cfe3fb;font-size:14px">' +
        '<strong>6+6 부모육아휴직제</strong><br>자녀 생후 18개월 안에 부모가 모두 육아휴직을 쓰면 각자 첫 6개월 상한이 250→450만원으로 올라갑니다. 일반 기준보다 부부 합산 약 <strong>' + won(r.extra66) + '</strong> 더 받습니다.</div>';
    }

    html += '<p class="footer-notice" style="margin:8px 0 0">※ 1~3개월 통상임금 100%(상한 250만, 한부모 300만), 4~6개월 100%(상한 200만), 7개월부터 80%(상한 160만), 하한 70만원입니다. 2025년부터 사후지급금이 폐지되어 전액 매월 지급됩니다. 실제 지급액·신청 요건은 고용24에서 확인하세요.</p>';

    document.getElementById("plResult").innerHTML = html;
    TK.showResult();
  }

  var sp = document.getElementById("useSpouse");
  if (sp) sp.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
