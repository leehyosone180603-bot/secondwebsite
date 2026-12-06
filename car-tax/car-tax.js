/* 자동차세 계산기(연납 할인 포함) — 순수 함수 + DOM.
   지방세법 §127. 승용차 cc당 세액, 차령 경감(3년차부터 5%, 최대 50%), 지방교육세 30%, 연납 공제 5%.
   - 비영업 승용: cc당 1000이하 80·1600이하 140·초과 200원. 영업 승용: 18·18·19·19·24원.
   - 전기·수소차: 정액(비영업 10만, 영업 2만).
   - 연납: 신청 월 다음 달부터 12월까지 남은 기간분 × 5% 공제(1월 11/12, 3월 9/12, 6월 6/12, 9월 3/12).
   - 승합·화물은 종류·적재량별 정액 → 위택스 확인. */
(function () {
  "use strict";

  // 본세(차령경감 전)
  function baseTax(p, R) {
    var C = R.carTax;
    if (p.vehicle === "electric") return (p.commercial ? C.electric.commercial : C.electric.nonCommercial);
    var cc = p.cc;
    if (p.commercial) {
      var r;
      if (cc <= 1000) r = C.commercial.t1000;
      else if (cc <= 1600) r = C.commercial.t1600;
      else if (cc <= 2000) r = C.commercial.t2000;
      else if (cc <= 2500) r = C.commercial.t2500;
      else r = C.commercial.over;
      return cc * r;
    }
    var nr = (cc <= 1000) ? C.nonCommercial.t1000 : (cc <= 1600 ? C.nonCommercial.t1600 : C.nonCommercial.over);
    return cc * nr;
  }

  // 차령 경감률(%) — 비영업 승용만
  function ageDiscountRate(carAge, p, R) {
    if (p.vehicle === "electric" || p.commercial) return 0;
    var A = R.carTax.ageDiscount;
    if (carAge < A.startYear) return 0;
    return Math.min(A.max, (carAge - 2) * A.perYear);
  }

  // p: { vehicle:"car"|"electric"|"etc", commercial(bool), cc, carAge, prepayMonth:""|"1"|"3"|"6"|"9" }
  function compute(p, R) {
    var C = R.carTax;
    if (p.vehicle === "etc") return { etc: true };
    var base = baseTax(p, R);
    var discRate = ageDiscountRate(p.carAge || 0, p, R);
    var discAmt = Math.floor(base * discRate / 100);
    var baseAfter = base - discAmt;
    // 지방교육세: 비영업 승용·전기(비영업)만 30%
    var edu = (!p.commercial) ? Math.floor(baseAfter * C.eduTaxRate / 100) : 0;
    var annual = baseAfter + edu;
    var half = Math.round(annual / 2);

    var out = {
      base: base, discRate: discRate, discAmt: discAmt, baseAfter: baseAfter,
      edu: edu, annual: annual, half: half, commercial: p.commercial, vehicle: p.vehicle
    };

    // 연납 공제
    function prepay(month) {
      var remain = C.prepay.remainMonths[String(month)];
      if (!remain) return null;
      var cut = Math.round(annual * remain / 12 * C.prepay.rate / 100);
      return { month: month, remain: remain, cut: cut, pay: annual - cut, savePct: Math.round(cut / annual * 1000) / 10 };
    }
    out.prepayTable = [1, 3, 6, 9].map(prepay);
    if (p.prepayMonth) out.prepaySel = prepay(parseInt(p.prepayMonth, 10));
    return out;
  }

  var LOGIC = { compute: compute, baseTax: baseTax, ageDiscountRate: ageDiscountRate };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(Math.round(n)); }
  function won(n) { return f(n) + " 원"; }

  function updateMode() {
    var v = TK.val("vehicle");
    function show(id, on) { var el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; }
    show("f-cc", v === "car");
    show("f-commercial", v === "car" || v === "electric");
    show("f-reg", v === "car");
    show("f-etc", v === "etc");
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES;
    if (!R || !R.carTax) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }
    var vehicle = TK.val("vehicle");
    if (vehicle === "etc") {
      document.getElementById("ctResult").innerHTML =
        '<div style="padding:14px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:14px">' +
        '<strong>승합·화물차 안내</strong><br>승합·화물자동차의 자동차세는 배기량이 아니라 <strong>차종·적재량별 정액</strong>으로 정해집니다. 정확한 금액은 위택스(서울은 이택스)에서 차량번호로 조회하세요.</div>';
      TK.showResult(); return;
    }
    var cc = TK.num("cc");
    if (vehicle === "car" && (isNaN(cc) || cc <= 0)) { err.textContent = "배기량(cc)을 입력하세요."; return; }

    var reg = TK.val("regDate");
    var carAge = 0;
    if (reg) { var ry = new Date(reg).getFullYear(); if (!isNaN(ry)) carAge = (new Date().getFullYear()) - ry; }

    var p = {
      vehicle: vehicle,
      commercial: TK.val("commercial") === "1",
      cc: cc,
      carAge: carAge,
      prepayMonth: TK.val("prepayMonth")
    };
    var r = LOGIC.compute(p, R);

    var heroVal = r.prepaySel ? r.prepaySel.pay : r.annual;
    var heroSub = r.prepaySel ? ('연납 납부액 (' + r.prepaySel.month + '월 신청, ' + r.prepaySel.savePct + '% 절감)') : '올해 자동차세 연세액 (6월+12월 합계)';

    var html = '<div class="result-hero"><div class="big"><span>' + f(heroVal) + '</span><small>원</small></div>' +
      '<p class="result-sub">' + heroSub + '</p></div>';

    html += '<table class="calc-table"><tbody>';
    html += '<tr><th>본세(자동차세)</th><td>' + won(r.base) + (p.vehicle === "car" ? ' <span class="hint">(' + f(cc) + 'cc)</span>' : '') + '</td></tr>';
    if (r.discRate > 0) {
      html += '<tr><th>차령 경감 (' + r.discRate + '%)</th><td>−' + won(r.discAmt) + ' <span class="hint">(차령 ' + p.carAge + '년)</span></td></tr>';
      html += '<tr><th>경감 후 본세</th><td>' + won(r.baseAfter) + '</td></tr>';
    }
    if (r.edu > 0) html += '<tr><th>지방교육세 (30%)</th><td>' + won(r.edu) + '</td></tr>';
    html += '<tr><th>연세액</th><td><strong>' + won(r.annual) + '</strong></td></tr>';
    html += '<tr><th>분할 납부</th><td>6월 ' + won(r.half) + ' · 12월 ' + won(r.annual - r.half) + '</td></tr>';
    if (r.prepaySel) {
      html += '<tr><th>연납 공제</th><td style="color:#1a7f37">−' + won(r.prepaySel.cut) + ' <span class="hint">(' + r.prepaySel.remain + '개월분 × 5%)</span></td></tr>';
      html += '<tr><th>연납 납부액</th><td><strong>' + won(r.prepaySel.pay) + '</strong></td></tr>';
    }
    html += '</tbody></table>';

    // 신청월별 절감 비교표
    html += '<h3 style="margin:14px 0 6px;font-size:15px">연납 신청 월별 절감 비교</h3>';
    html += '<table class="calc-table"><thead><tr><th>신청 월</th><th>공제액</th><th>납부액</th><th>절감률</th></tr></thead><tbody>';
    r.prepayTable.forEach(function (t) {
      if (!t) return;
      var sel = r.prepaySel && r.prepaySel.month === t.month;
      html += '<tr' + (sel ? ' style="background:#eef6ff"' : '') + '><td>' + t.month + '월</td><td>' + won(t.cut) + '</td><td><strong>' + won(t.pay) + '</strong></td><td>' + t.savePct + '%</td></tr>';
    });
    html += '</tbody></table>';

    html += '<p class="footer-notice" style="margin:8px 0 0">※ 본세는 배기량 × cc당 세액(비영업 승용 1000cc↓ 80·1600cc↓ 140·초과 200원), 차령 경감은 3년차부터 매년 5%(최대 50%)입니다. 연도 중 등록·이전 시 일할 계산되며, 감면·실제 고지액은 위택스(서울 이택스)에서 확인하세요.</p>';

    document.getElementById("ctResult").innerHTML = html;
    TK.showResult();
  }

  var vSel = document.getElementById("vehicle");
  if (vSel) vSel.addEventListener("change", updateMode);
  updateMode();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(function () { updateMode(); calc(); });
})();
