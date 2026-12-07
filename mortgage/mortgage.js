/* 주택담보대출(주담대) 계산기 — 공용 모듈 lib/loan 사용.
   집값·지역·생애최초로 LTV 한도(6·27 대책 6억 cap 참고)를 산출하고,
   대출희망액·금리·기간·상환방식·거치로 월 상환액·총이자를 계산한다. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var TK = window.ToolKit, L = window.Loan;
  var TYPE_NAME = { equalPayment: "원리금균등", equalPrincipal: "원금균등", bullet: "만기일시" };
  var CAP_REGULATED = 600000000; // 6·27 대책: 수도권·규제지역 주택구입 주담대 최대 6억
  var lastRows = null, lastType = "equalPayment";

  function f(n) { return TK.fmt(n); }

  // 지역·생애최초 → 참고 LTV(%)와 한도 cap. 사용자가 직접 수정 가능.
  function ltvInfo() {
    var area = document.getElementById("area").value;   // "regulated" | "non"
    var first = document.getElementById("firstHome").value === "first"; // 생애최초
    var ltv, cap = Infinity, note;
    if (area === "regulated") {
      ltv = first ? 70 : 50;
      cap = CAP_REGULATED;
      note = "수도권·규제지역: " + (first ? "생애최초 LTV 70%" : "일반 LTV 50%") + " · 주택구입 주담대 최대 6억원(6·27 대책)";
    } else {
      ltv = 70;
      note = "비규제지역: 통상 LTV 70%(은행·상품별 상이)";
    }
    return { ltv: ltv, cap: cap, note: note };
  }

  // 지역/생애최초 바뀌면 LTV 입력칸 기본값 자동 채움
  function syncLtv() {
    var info = ltvInfo();
    var ltvEl = document.getElementById("ltv");
    if (ltvEl && (!ltvEl.value || ltvEl.dataset.auto === "1")) {
      ltvEl.value = info.ltv; ltvEl.dataset.auto = "1";
    }
    var g = document.getElementById("ltvNote"); if (g) g.textContent = info.note;
  }

  function scenarioHtml(amount, rate, months, type, grace) {
    var rows = [0, 0.25, 0.5].map(function (d) {
      var s = L.schedule(amount, rate + d, months, type, grace);
      var tag = d === 0 ? "현재" : "+" + d + "%p";
      return '<tr' + (d === 0 ? ' style="background:#eef6ff"' : '') + '><td>' + tag + ' (' + (rate + d).toFixed(2) + '%)</td><td>' + f(s.firstPayment) + ' 원</td><td>' + f(s.totalInterest) + ' 원</td></tr>';
    }).join("");
    return '<h3 style="margin:16px 0 6px;font-size:.95rem">금리 인상 시나리오</h3>' +
      '<p class="hint" style="margin:0 0 6px">변동금리라면 금리가 오를 때 부담이 이렇게 늘어납니다</p>' +
      '<table class="calc-table"><thead><tr><th>금리</th><th>' + (grace ? '거치 월이자' : '첫 달 납입') + '</th><th>총 이자</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    if (!L) { err.textContent = "대출 모듈을 불러오지 못했습니다."; return; }
    var price = TK.num("price");
    var info = ltvInfo();
    var ltv = TK.num("ltv"); if (isNaN(ltv)) ltv = info.ltv;
    var rate = TK.num("rate"), months = TK.num("months");
    var grace = TK.num("grace"); if (isNaN(grace)) grace = 0;
    if (isNaN(rate) || isNaN(months)) { err.textContent = "금리·기간을 입력하세요."; return; }
    if (months < 1) { err.textContent = "기간은 1개월 이상이어야 합니다."; return; }

    // 최대 한도(LTV × 집값, 규제지역이면 6억 cap)
    var maxByLtv = NaN, cap = info.cap, maxLoan = NaN;
    if (!isNaN(price) && price > 0) {
      maxByLtv = Math.round(price * ltv / 100);
      maxLoan = Math.min(maxByLtv, cap);
    }
    // 대출희망액: 입력값 우선, 없으면 최대한도
    var amount = TK.num("amount");
    if (isNaN(amount)) amount = maxLoan;
    if (isNaN(amount) || amount <= 0) { err.textContent = "집값 또는 대출희망액을 입력하세요."; return; }

    var type = document.getElementById("type").value;
    var s = L.schedule(amount, rate, months, type, grace);
    var cmp = L.compare(amount, rate, months, grace);
    lastRows = s.rows; lastType = type;

    var limitBlock = "";
    if (!isNaN(maxLoan)) {
      var capped = (maxByLtv > cap);
      limitBlock =
        '<h3 style="margin:16px 0 6px;font-size:.95rem">LTV 한도(참고)</h3>' +
        '<table class="calc-table"><tbody>' +
        '<tr><th>집값</th><td>' + f(price) + ' 원</td></tr>' +
        '<tr><th>적용 LTV</th><td>' + ltv + ' %</td></tr>' +
        '<tr><th>LTV 기준 한도</th><td>' + f(maxByLtv) + ' 원' + (capped ? ' → <strong>6억원 한도 적용</strong>' : '') + '</td></tr>' +
        '<tr><th>최대 대출 가능액</th><td><strong>' + f(maxLoan) + ' 원</strong></td></tr>' +
        '</tbody></table>' +
        '<p class="hint" style="margin:6px 0 0">' + info.note + '. DSR·소득 요건에 따라 실제 한도는 더 줄 수 있어요 → <a href="/dsr/">DSR 계산기</a></p>';
    }

    var rowsHtml = "", r = s.rows, show = r.length <= 14 ? r : r.slice(0, 13).concat([null], [r[r.length - 1]]);
    show.forEach(function (x) {
      if (!x) { rowsHtml += '<tr><td colspan="4" style="text-align:center;color:var(--muted)">⋯ (전체는 CSV)</td></tr>'; return; }
      rowsHtml += "<tr><td>" + x.month + "</td><td>" + f(x.payment) + "</td><td>" + f(x.principal) + " / " + f(x.interest) + "</td><td>" + f(x.balance) + "</td></tr>";
    });

    document.getElementById("mortgageResult").innerHTML =
      '<div class="result-hero"><div class="big"><span>' + f(s.firstPayment) + '</span><small>원</small></div><p class="result-sub">' + (grace ? "거치 중 월 이자" : "첫 달 납입액") + ' · 대출 ' + f(amount) + '원 (' + TYPE_NAME[type] + ')</p></div>' +
      '<table class="calc-table"><tbody>' +
      '<tr><th>총 이자</th><td>' + f(s.totalInterest) + ' 원</td></tr>' +
      '<tr><th>총 상환액</th><td>' + f(s.totalPayment) + ' 원</td></tr>' +
      (grace ? "" : '<tr><th>월 최대 납입</th><td>' + f(s.maxPayment) + ' 원</td></tr>') +
      '</tbody></table>' +
      limitBlock +
      '<h3 style="margin:16px 0 6px;font-size:.95rem">상환방식별 총 이자 비교</h3>' +
      '<table class="calc-table"><tbody>' +
      '<tr><th>원리금균등</th><td>' + f(cmp.equalPayment) + ' 원</td></tr>' +
      '<tr><th>원금균등</th><td>' + f(cmp.equalPrincipal) + ' 원</td></tr>' +
      '<tr><th>만기일시</th><td>' + f(cmp.bullet) + ' 원</td></tr>' +
      '</tbody></table>' +
      scenarioHtml(amount, rate, months, type, grace) +
      '<div class="result-actions"><button class="btn-sm" id="csvBtn">📄 상환 스케줄 CSV 저장</button></div>' +
      '<h3 style="margin:14px 0 6px;font-size:.95rem">월별 상환 스케줄</h3>' +
      '<table class="calc-table"><thead><tr><th>회차</th><th>납입액</th><th>원금/이자</th><th>잔액</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';
    var cb = document.getElementById("csvBtn"); if (cb) cb.addEventListener("click", downloadCsv);
    TK.showResult();
  }

  function downloadCsv() {
    if (!lastRows) return;
    var lines = ["회차,납입액,원금,이자,잔액"];
    lastRows.forEach(function (x) { lines.push([x.month, x.payment, x.principal, x.interest, x.balance].join(",")); });
    var blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a"); a.href = url; a.download = "mortgage-schedule-" + lastType + ".csv";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    TK.toast("CSV를 저장했습니다");
  }

  ["area", "firstHome"].forEach(function (id) {
    var el = document.getElementById(id); if (el) el.addEventListener("change", syncLtv);
  });
  var ltvEl = document.getElementById("ltv");
  if (ltvEl) ltvEl.addEventListener("input", function () { ltvEl.dataset.auto = "0"; });
  syncLtv();
  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(calc);
})();
