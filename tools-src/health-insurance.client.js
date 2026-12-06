/* 건강보험료 계산기 — 순수 함수.
   직장가입자: 보수월액(과세) 기준 건강보험료 + 장기요양보험료(근로자/사업주).
   지역가입자: 소득월액 정률(7.19%) + 재산 부과점수×점수당금액 + 장기요양, 최저보험료 하한.
   요율·상하한은 window.RATES(연도 자동). */
(function () {
  "use strict";
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function won10(n) { return Math.floor(n / 10) * 10; } // 10원 미만 절사(통상)

  // pay: 보수월액(과세), R: rates  — 직장가입자
  function healthInsurance(pay, R) {
    var h = R.insurance.health, ltc = R.insurance.longTermCare;
    var hBase = clamp(pay, h.base.min.value, h.base.max.value);
    var h_w = won10(hBase * h.worker.value / 100), h_e = won10(hBase * h.employer.value / 100);
    var ltcRaw = hBase * ltc.ofSalary.value / 100;
    var ltc_w = won10(ltcRaw * 0.5), ltc_e = won10(ltcRaw * 0.5);
    var worker = h_w + ltc_w, employer = h_e + ltc_e;
    return {
      hBase: hBase,
      health: { worker: h_w, employer: h_e, total: h_w + h_e },
      ltc: { worker: ltc_w, employer: ltc_e, total: ltc_w + ltc_e },
      worker: worker, employer: employer, total: worker + employer, yearWorker: worker * 12
    };
  }

  // 재산세 과세표준 합계(원) → 재산등급·부과점수 (별표4, 기본공제 차감 후 등급표 적용)
  function propertyScore(taxBase, R) {
    var reg = R.insurance.health.regional;
    var tbl = reg.propertyScoreTable;
    var amtManwon = (Math.max(0, taxBase || 0) - reg.propertyDeduction.value) / 10000; // 재산금액(만원) = 과표 − 공제
    if (amtManwon <= 0) return { grade: 0, score: 0, amtManwon: Math.max(0, amtManwon) };
    for (var i = 0; i < tbl.length; i++) {
      if (tbl[i].upTo === null || amtManwon <= tbl[i].upTo) return { grade: i + 1, score: tbl[i].score, amtManwon: amtManwon };
    }
    return { grade: tbl.length, score: tbl[tbl.length - 1].score, amtManwon: amtManwon };
  }

  // incomeMonthly: 소득월액(연소득÷12), propertyTaxBase: 재산세 과세표준 합계(원), R: rates — 지역가입자
  function regionalHealth(incomeMonthly, propertyTaxBase, R) {
    var reg = R.insurance.health.regional, ltc = R.insurance.longTermCare;
    var income = Math.max(0, incomeMonthly || 0);
    var ps = propertyScore(propertyTaxBase, R);
    var incomePremium = won10(income * reg.incomeRate.value / 100);
    var propertyPremium = won10(ps.score * reg.propertyPointValue.value);
    var healthRaw = incomePremium + propertyPremium;
    var health = Math.max(healthRaw, reg.minPremium.value); // 월 최저보험료 하한
    if (reg.maxPremium) health = Math.min(health, reg.maxPremium.value); // 월 상한
    var appliedMin = healthRaw < reg.minPremium.value;
    var ltcPremium = won10(health * ltc.ofHealthPremium.value / 100); // 건보료 대비 환산
    return {
      incomePremium: incomePremium, propertyPremium: propertyPremium,
      propGrade: ps.grade, propScore: ps.score,
      health: health, appliedMin: appliedMin, ltc: ltcPremium,
      total: health + ltcPremium, yearTotal: (health + ltcPremium) * 12
    };
  }

  // 피부양자 자격 판정. p: { annualIncome, propTaxBase, hasBizReg, bizIncome, relation:"lineal"|"sibling", spouseLost }
  function dependentCheck(p, R) {
    var d = R.insurance.health.dependent;
    var income = Math.max(0, p.annualIncome || 0);
    var prop = Math.max(0, p.propTaxBase || 0);
    var reasons = [];
    // 소득 요건
    if (income > d.incomeLimit) reasons.push("연 합산소득 " + Math.round(income / 10000).toLocaleString() + "만원 > 기준 2,000만원");
    // 사업소득 요건
    if (p.hasBizReg && (p.bizIncome || 0) > 0) reasons.push("사업자등록이 있고 사업소득 발생(소득 1원↑ 탈락)");
    else if (!p.hasBizReg && (p.bizIncome || 0) > d.bizNoRegLimit) reasons.push("사업자 미등록 사업소득 " + Math.round((p.bizIncome || 0) / 10000).toLocaleString() + "만원 > 500만원");
    // 재산 요건
    if (prop > d.propHigh) reasons.push("재산세 과세표준 " + Math.round(prop / 100000000 * 10) / 10 + "억 > 9억(소득 무관 탈락)");
    else if (prop > d.propLow && income > d.midIncomeLimit) reasons.push("재산 과세표준 5.4~9억 + 소득 1,000만원 초과");
    // 형제자매
    if (p.relation === "sibling" && prop > d.siblingPropLimit) reasons.push("형제·자매 재산 과세표준 1.8억 초과");
    // 부부 동반 탈락
    if (p.spouseLost) reasons.push("배우자가 소득기준으로 자격 상실 → 부부 동반 탈락");
    return { eligible: reasons.length === 0, reasons: reasons };
  }

  var LOGIC = { clamp: clamp, won10: won10, healthInsurance: healthInsurance, regionalHealth: regionalHealth, propertyScore: propertyScore, dependentCheck: dependentCheck };
  if (typeof module !== "undefined" && module.exports) module.exports = LOGIC;
  if (typeof document === "undefined") return;

  var TK = window.ToolKit;
  function f(n) { return TK.fmt(n); }

  function setMode(mode) {
    function show(id, on) { var el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; }
    show("empFields", mode === "employee");
    show("regFields", mode === "regional");
    show("depFields", mode === "dependent");
    document.querySelectorAll(".mode-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-mode") === mode);
    });
    document.getElementById("hiResult").innerHTML = "";
    TK.hideResult && TK.hideResult();
  }

  function calcEmp(R) {
    var err = document.getElementById("errorMsg");
    var pay = TK.num("pay");
    if (isNaN(pay) || pay <= 0) { err.textContent = "월 보수월액을 입력하세요."; return; }
    var r = LOGIC.healthInsurance(pay, R);
    var clamped = r.hBase !== Math.round(pay);
    document.getElementById("hiResult").innerHTML =
      '<div class="result-hero"><div class="big"><span>' + f(r.worker) + '</span><small>원</small></div><p class="result-sub">근로자 월 부담 (건강 + 장기요양, ' + R.year + '년 기준)</p></div>' +
      '<table class="calc-table"><thead><tr><th>항목</th><th>근로자</th><th>사업주</th><th>합계</th></tr></thead><tbody>' +
      '<tr><th>건강보험료</th><td>' + f(r.health.worker) + '</td><td>' + f(r.health.employer) + '</td><td>' + f(r.health.total) + '</td></tr>' +
      '<tr><th>장기요양보험료</th><td>' + f(r.ltc.worker) + '</td><td>' + f(r.ltc.employer) + '</td><td>' + f(r.ltc.total) + '</td></tr>' +
      '<tr><th>합계</th><td><strong>' + f(r.worker) + '</strong></td><td><strong>' + f(r.employer) + '</strong></td><td><strong>' + f(r.total) + '</strong></td></tr>' +
      '</tbody></table>' +
      '<p style="margin:8px 0 0">연간 근로자 부담 약 <strong>' + f(r.yearWorker) + '</strong> 원' + (clamped ? ' · 보수월액 상·하한(' + f(r.hBase) + '원)을 적용했습니다.' : '') + '</p>' +
      '<p class="footer-notice" style="margin:8px 0 0">※ 직장가입자 기준(건강보험료율 ' + R.insurance.health.total.value + '%, 근로자 절반). 정확한 금액은 국민건강보험공단으로 확인하세요.</p>';
    TK.showResult();
  }

  function calcReg(R) {
    var err = document.getElementById("errorMsg");
    var reg = R.insurance.health.regional;
    var annual = TK.num("annualIncome");
    var taxBase = TK.num("propTaxBase");
    if ((isNaN(annual) || annual <= 0) && (isNaN(taxBase) || taxBase <= 0)) {
      err.textContent = "연 소득 또는 재산세 과세표준을 입력하세요."; return;
    }
    var incomeMonthly = (isNaN(annual) ? 0 : annual) / 12;
    var r = LOGIC.regionalHealth(incomeMonthly, isNaN(taxBase) ? 0 : taxBase, R);
    var propHint = r.propScore > 0
      ? '재산 ' + r.propGrade + '등급 · ' + f(r.propScore) + '점 × ' + reg.propertyPointValue.value + '원'
      : (isNaN(taxBase) || taxBase <= 0 ? '재산 미입력' : '과세표준이 공제(1억원) 이하 → 재산점수 0');
    document.getElementById("hiResult").innerHTML =
      '<div class="result-hero"><div class="big"><span>' + f(r.total) + '</span><small>원</small></div><p class="result-sub">지역가입자 월 보험료 (건강 + 장기요양, ' + R.year + '년 기준)</p></div>' +
      '<table class="calc-table"><tbody>' +
      '<tr><th>소득보험료 <span class="hint">(소득월액 ' + f(Math.round(incomeMonthly)) + '원 × ' + reg.incomeRate.value + '%)</span></th><td>' + f(r.incomePremium) + ' 원</td></tr>' +
      '<tr><th>재산보험료 <span class="hint">(' + propHint + ')</span></th><td>' + f(r.propertyPremium) + ' 원</td></tr>' +
      '<tr><th>건강보험료' + (r.appliedMin ? ' <span class="hint">(최저보험료 적용)</span>' : '') + '</th><td>' + f(r.health) + ' 원</td></tr>' +
      '<tr><th>장기요양보험료 <span class="hint">(건보료 × ' + R.insurance.longTermCare.ofHealthPremium.value + '%)</span></th><td>' + f(r.ltc) + ' 원</td></tr>' +
      '<tr><th>월 합계</th><td><strong>' + f(r.total) + ' 원</strong></td></tr>' +
      '<tr><th>연간 합계</th><td>' + f(r.yearTotal) + ' 원</td></tr>' +
      '</tbody></table>' +
      '<p class="footer-notice" style="margin:8px 0 0">⚠️ 지역가입자 추정치입니다. 재산보험료는 <strong>국민건강보험법 시행령 별표4 재산등급표(60등급)</strong>에 따라 재산세 과세표준 합계에서 <strong>기본공제 1억원</strong>을 뺀 금액으로 등급·점수를 매겨 점수당 ' + reg.propertyPointValue.value + '원을 곱한 값입니다. <strong>자동차 부과는 폐지(2024.2월분~)</strong>. 전월세 보증금 평가액·추가공제(시행령 제42조의2)는 미반영이라 실제 고지와 다를 수 있으니 정확한 금액은 국민건강보험공단으로 확인하세요.</p>';
    TK.showResult();
  }

  function chk(id) { var el = document.getElementById(id); return el ? el.checked : false; }

  function calcDep(R) {
    var err = document.getElementById("errorMsg");
    var annual = TK.num("depIncome"); if (isNaN(annual)) annual = 0;
    var taxBase = TK.num("depPropTaxBase"); if (isNaN(taxBase)) taxBase = 0;
    var bizIncome = TK.num("depBizIncome"); if (isNaN(bizIncome)) bizIncome = 0;
    if (annual <= 0 && taxBase <= 0 && bizIncome <= 0) { err.textContent = "소득 또는 재산 과세표준을 입력하세요."; return; }
    var p = {
      annualIncome: annual, propTaxBase: taxBase,
      hasBizReg: chk("depBizReg"), bizIncome: bizIncome,
      relation: (document.getElementById("depRelation") || {}).value || "lineal",
      spouseLost: chk("depSpouseLost")
    };
    var r = LOGIC.dependentCheck(p, R);
    var html;
    if (r.eligible) {
      html = '<div class="result-hero"><div class="big" style="color:#1a7f37"><span>자격 유지</span></div>' +
        '<p class="result-sub">입력 기준으로 피부양자 자격을 유지합니다</p></div>' +
        '<p class="footer-notice" style="margin:8px 0 0">※ 소득 2,000만원 이하, 재산 과세표준 5.4억 이하(5.4~9억은 소득 1,000만원 이하), 사업소득 요건을 모두 충족해야 합니다. 금융소득(이자·배당)이 연 1,000만원을 넘으면 전액 합산되니 포함해 입력하세요. 최종 판정은 국민건강보험공단 자가진단으로 확인하세요.</p>';
    } else {
      // 탈락 시 지역가입자 전환 예상 보험료
      var reg = LOGIC.regionalHealth(annual / 12, taxBase, R);
      html = '<div class="result-hero"><div class="big" style="color:#d12e2e"><span>자격 상실</span></div>' +
        '<p class="result-sub">아래 사유로 피부양자 자격을 잃고 지역가입자로 전환됩니다</p></div>' +
        '<table class="calc-table"><tbody>' +
        r.reasons.map(function (x) { return '<tr><th>탈락 사유</th><td>' + x + '</td></tr>'; }).join("") +
        '<tr><th>지역가입자 전환 시 예상 월 보험료</th><td><strong>' + f(reg.total) + ' 원</strong> <span class="hint">(건강 ' + f(reg.health) + ' + 장기요양 ' + f(reg.ltc) + ')</span></td></tr>' +
        '<tr><th>연간 예상</th><td>' + f(reg.yearTotal) + ' 원</td></tr>' +
        '</tbody></table>' +
        '<p class="footer-notice" style="margin:8px 0 0">※ 전환 보험료는 ‘지역가입자’ 모드와 같은 방식의 추정치입니다(재산 기본공제 1억·별표4 점수). 부부 중 한 명이 소득기준으로 탈락하면 배우자도 함께 피부양자에서 제외됩니다. 정확한 판정·보험료는 국민건강보험공단으로 확인하세요.</p>';
    }
    document.getElementById("hiResult").innerHTML = html;
    TK.showResult();
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    var R = window.RATES;
    if (!R || !R.insurance || !R.insurance.health || !R.insurance.health.regional) { err.textContent = "요율 데이터를 불러오지 못했습니다."; return; }
    var mode = document.querySelector(".mode-btn.active");
    mode = mode ? mode.getAttribute("data-mode") : "employee";
    if (mode === "regional") calcReg(R);
    else if (mode === "dependent") calcDep(R);
    else calcEmp(R);
  }

  document.querySelectorAll(".mode-btn").forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); });
  });
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(calc);
})();
