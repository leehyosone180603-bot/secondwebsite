/* 자동차세 계산기(연납 할인 포함) — 페이지 스펙 */
module.exports = {
  id: "car-tax",
  title: "자동차세 계산기 2026 - 배기량·차령 경감·연납 할인 | 건강흐름",
  description: "배기량과 최초 등록일만 넣으면 올해 자동차세·지방교육세·차령 경감·연납 할인액을 계산합니다. 1·3·6·9월 연납 신청별 절감액까지 한눈에 비교.",
  keywords: "자동차세 계산기, 자동차세 연납, 자동차세 할인, 자동차세 2026, 차령 경감, 자동차세 연납 할인율, 배기량 자동차세",
  subtitle: "배기량·차령·연납 할인까지",
  intro: '<p>배기량과 최초 등록일만 넣으면 올해 <strong>자동차세</strong>와 지방교육세, <strong>차령 경감</strong>(3년차부터 매년 5%), 그리고 <strong>연납 할인액</strong>을 계산합니다. 1·3·6·9월 연납 신청 월별 절감액까지 비교해 언제 신청하면 가장 이득인지 바로 알 수 있어요.</p>',
  inputsHtml:
    '<div class="field"><label for="vehicle">차종</label>' +
    '<select id="vehicle" data-share>' +
    '<option value="car">승용차</option>' +
    '<option value="electric">전기·수소차</option>' +
    '<option value="etc">승합·화물차</option>' +
    '</select></div>' +
    '<div class="field" id="f-commercial"><label for="commercial">용도</label>' +
    '<select id="commercial" data-share><option value="0">비영업용</option><option value="1">영업용</option></select></div>' +
    '<div class="field" id="f-cc"><label for="cc">배기량</label>' +
    '<div class="input-unit"><input type="text" id="cc" data-num data-share inputmode="numeric" placeholder="예: 1,998"><span class="unit">cc</span></div></div>' +
    '<div class="field" id="f-reg"><label for="regDate">최초 등록일 <span class="hint">(차령 경감 계산)</span></label>' +
    '<input type="date" id="regDate" data-share style="width:100%"></div>' +
    '<div class="field"><label for="prepayMonth">연납 신청 월</label>' +
    '<select id="prepayMonth" data-share>' +
    '<option value="">연납 안 함 (6·12월 분할)</option>' +
    '<option value="1">1월 연납</option>' +
    '<option value="3">3월 연납</option>' +
    '<option value="6">6월 연납</option>' +
    '<option value="9">9월 연납</option>' +
    '</select></div>' +
    '<div class="field" id="f-etc" style="display:none"><p class="hint">승합·화물차는 종류·적재량별 정액이라 위택스에서 확인하세요.</p></div>',
  resultHtml: '<div id="ctResult"></div>',
  method:
    '<p>자동차세는 배기량 기준으로 계산하고, 차령에 따라 깎인 뒤 지방교육세가 더해집니다.</p>' +
    '<ul>' +
    '<li><strong>본세(비영업 승용)</strong> = 배기량 × cc당 세액 (1,000cc 이하 80원, 1,600cc 이하 140원, 초과 200원)</li>' +
    '<li><strong>영업용 승용</strong> = 1,000cc 이하 18원, 1,600cc 이하 18원, 2,000cc 이하 19원, 2,500cc 이하 19원, 초과 24원</li>' +
    '<li><strong>전기·수소차</strong> = 정액(비영업 10만원, 영업 2만원)</li>' +
    '<li><strong>차령 경감</strong> = 3년차부터 매년 5%, 최대 50%(12년차 이상) — 비영업 승용</li>' +
    '<li><strong>지방교육세</strong> = 자동차세(경감 후)의 30%</li>' +
    '<li><strong>연납 공제</strong> = 신청 월 다음 달부터 12월까지 남은 기간분 × 5% (1월 신청 시 약 4.6% 할인)</li>' +
    '</ul>',
  learnMore: [
    { h: "1월 연납이 가장 이득", p: "연납 할인은 신청 월 다음 달부터 연말까지 남은 기간분에만 적용됩니다. 그래서 1월에 신청하면 11개월분에 5% 할인이 붙어 전체의 약 4.6%를 깎아줍니다. 3·6·9월로 갈수록 할인 기간이 줄어 혜택이 작아집니다." },
    { h: "1,600cc를 넘기면 세금이 뛴다", p: "비영업 승용은 1,600cc 이하 cc당 140원, 초과 200원입니다. 1,598cc와 1,999cc는 배기량 차이보다 세금 차이가 큽니다(약 22만원 vs 40만원). 같은 급 차량이라면 배기량을 확인하세요." },
    { h: "오래된 차일수록 싸진다", p: "차령 3년차부터 매년 5%씩 자동차세가 깎여 12년차 이상이면 최대 50%까지 줄어듭니다. 신차일 때가 가장 비싸고 해마다 조금씩 내려갑니다." },
    { h: "전기차는 정액", p: "전기·수소차는 배기량이 없어 정액으로 과세됩니다(비영업 10만원). 내연기관차보다 자동차세 부담이 훨씬 적습니다." }
  ],
  faqs: [
    { q: "2,000cc 승용차 자동차세는 얼마인가요?", a: "비영업 신차 기준 본세 40만원(2,000×200)에 지방교육세 30%(12만원)를 더해 연 52만원입니다. 1월 연납 시 약 4.6% 할인되어 약 49만6천원입니다." },
    { q: "연납하면 얼마나 할인되나요?", a: "1월 신청 시 전체 세액의 약 4.6%(남은 11개월분 × 5%)가 할인됩니다. 3월은 약 3.8%, 6월 2.5%, 9월 1.3%로 늦을수록 할인폭이 줄어듭니다." },
    { q: "차령 경감은 언제부터 되나요?", a: "최초 등록 후 3년차부터 매년 5%씩 자동차세가 경감되어, 12년차 이상이면 최대 50%까지 줄어듭니다. 비영업용 승용차에 적용됩니다." },
    { q: "전기차 자동차세는 얼마인가요?", a: "전기·수소차는 배기량과 무관하게 정액입니다. 비영업용은 연 10만원(지방교육세 포함 13만원), 영업용은 2만원입니다." }
  ],
  sources: [
    { name: "위택스 — 자동차세 조회·연납 신청", url: "https://www.wetax.go.kr" },
    { name: "서울시 이택스 — 자동차세 연납 안내", url: "https://etax.seoul.go.kr" },
    { name: "국가법령정보센터 — 지방세법 제127조·제128조", url: "https://www.law.go.kr/법령/지방세법" }
  ],
  appCategory: "FinanceApplication"
};
