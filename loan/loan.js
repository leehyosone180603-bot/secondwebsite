/* 대출 이자 계산기 — 공용 모듈 lib/loan 사용.
   원리금균등/원금균등/만기일시 + 거치기간. 스케줄표 + 3방식 비교 + CSV. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var TK = window.ToolKit, L = window.Loan;
  var TYPE_NAME = { equalPayment: "원리금균등", equalPrincipal: "원금균등", bullet: "만기일시" };
  var lastRows = null, lastType = "equalPayment";

  function f(n) { return TK.fmt(n); }

  // 금리 인상 시나리오(+0.25 / +0.5%p) — 첫 달 납입·총이자 변화
  function scenarioHtml(amount, rate, months, type, grace) {
    var rows = [0, 0.25, 0.5].map(function (d) {
      var s = L.schedule(amount, rate + d, months, type, grace);
      var tag = d === 0 ? "현재" : "+" + d + "%p";
      return '<tr' + (d === 0 ? ' style="background:#eef6ff"' : '') + '><td>' + tag + ' (' + (rate + d).toFixed(2) + '%)</td><td>' + f(s.firstPayment) + ' 원</td><td>' + f(s.totalInterest) + ' 원</td></tr>';
    }).join("");
    return '<h3 style="margin:16px 0 6px;font-size:.95rem">금리 인상 시나리오</h3>' +
      '<p class="hint" style="margin:0 0 6px">기준금리(2026.11 연 3.25%) 변동 등으로 대출금리가 오르면 부담이 이렇게 늘어납니다</p>' +
      '<table class="calc-table"><thead><tr><th>금리</th><th>' + (grace ? '거치 월이자' : '첫 달 납입') + '</th><th>총 이자</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function calc() {
    var err = document.getElementById("errorMsg"); err.textContent = "";
    if (!L) { err.textContent = "대출 모듈을 불러오지 못했습니다."; return; }
    var amount = TK.num("amount"), rate = TK.num("rate"), months = TK.num("months");
    var grace = TK.num("grace"); if (isNaN(grace)) grace = 0;
    if (isNaN(amount) || isNaN(rate) || isNaN(months)) { err.textContent = "대출금액·금리·기간을 입력하세요."; return; }
    if (months < 1) { err.textContent = "기간은 1개월 이상이어야 합니다."; return; }
    var type = document.getElementById("type").value;
    var s = L.schedule(amount, rate, months, type, grace);
    var cmp = L.compare(amount, rate, months, grace);
    lastRows = s.rows; lastType = type;

    // 스케줄 표(앞 13개 + 마지막, 초과 시 생략)
    var rowsHtml = "", r = s.rows, show = r.length <= 14 ? r : r.slice(0, 13).concat([null], [r[r.length - 1]]);
    show.forEach(function (x) {
      if (!x) { rowsHtml += '<tr><td colspan="4" style="text-align:center;color:var(--muted)">⋯ (전체는 CSV)</td></tr>'; return; }
      rowsHtml += "<tr><td>" + x.month + "</td><td>" + f(x.payment) + "</td><td>" + f(x.principal) + " / " + f(x.interest) + "</td><td>" + f(x.balance) + "</td></tr>";
    });

    document.getElementById("loanResult").innerHTML =
      '<div class="result-hero"><div class="big"><span>' + f(s.firstPayment) + '</span><small>원</small></div><p class="result-sub">' + (grace ? "거치 중 월 이자" : "첫 달 납입액") + ' (' + TYPE_NAME[type] + ')</p></div>' +
      '<table class="calc-table"><tbody>' +
      '<tr><th>총 이자</th><td>' + f(s.totalInterest) + ' 원</td></tr>' +
      '<tr><th>총 상환액</th><td>' + f(s.totalPayment) + ' 원</td></tr>' +
      (grace ? "" : '<tr><th>월 최대 납입</th><td>' + f(s.maxPayment) + ' 원</td></tr>') +
      '</tbody></table>' +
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
    var a = document.createElement("a"); a.href = url; a.download = "loan-schedule-" + lastType + ".csv";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    TK.toast("CSV를 저장했습니다");
  }

  document.getElementById("calcBtn").addEventListener("click", calc);
  if (location.search) window.ToolKit.ready(calc);
})();
