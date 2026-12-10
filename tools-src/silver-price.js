/* 은 시세 계산기 — 페이지 스펙 */
module.exports = {
  id: "silver-price",
  title: "은 시세 계산기 - 순은 999·925 돈·그램 살 때 팔 때 가격 | 건강흐름",
  description: "오늘 은 시세로 순은 999·스털링 925 은의 무게(g·돈·kg)별 살 때·팔 때 금액을 계산합니다. 은 한 돈(3.75g) 가격, 1g 환산, 1kg 실버바 가격까지.",
  keywords: "은 시세 계산기, 은 시세, 오늘 은시세, 은 한돈 가격, 순은 999, 925 은 시세, 은 그램 가격, 실버바 1kg",
  subtitle: "오늘 은 시세로 돈·그램·kg별 살 때·팔 때 금액 계산",
  extraScripts: ["/data/metal-prices.js", "/js/lib/metal-calc.js"],
  inputsHtml:
    '<div class="field"><label for="purity">순도</label>' +
    '<select id="purity" data-share>' +
    '<option value="999">999 · 순은 (99.9%)</option>' +
    '<option value="925">925 · 스털링 실버 (92.5%)</option>' +
    '</select></div>' +
    '<div class="field"><label for="weight">무게</label>' +
    '<div class="input-unit"><input type="text" id="weight" data-num data-share inputmode="decimal" placeholder="예: 3.75"><span class="unit" id="weightUnit">g</span></div></div>' +
    '<div class="field"><label for="unit">무게 단위</label>' +
    '<select id="unit" data-share><option value="g">그램(g)</option><option value="don">돈(3.75g)</option><option value="kg">킬로그램(kg)</option></select></div>',
  resultHtml: '<div id="metalResult"></div>',
  method:
    '<p>은 가격은 <strong>순은(999) 1돈(3.75g) 고시가</strong>를 기준으로, 무게와 순도에 비례해 계산합니다.</p>' +
    '<table class="calc-table"><thead><tr><th>순도</th><th>함량</th><th>환산 비율</th></tr></thead><tbody>' +
    '<tr><td>999 (순은)</td><td>99.9%</td><td>1.000</td></tr>' +
    '<tr><td>925 (스털링)</td><td>92.5%</td><td>0.925</td></tr></tbody></table>' +
    '<ul>' +
    '<li><strong>계산식</strong>: 금액 = (순은 1돈가 ÷ 3.75 ÷ 0.999) × 순도 함량 × 무게(g)</li>' +
    '<li><strong>단위</strong>: 1돈 = 3.75g, 1kg = 1,000g(실버바 기준)으로 환산합니다.</li>' +
    '<li><strong>살 때 / 팔 때</strong>: 살 때는 소매 고시가, 팔 때는 매입 고시가 기준입니다.</li>' +
    '</ul>' +
    '<p>925 스털링은 순은가에 순도를 곱한 <b>환산 참고가</b>로, 매장별 공임·수수료는 포함되지 않습니다.</p>',
  learnMore: [
    { h: "925 스털링 실버란?", p: "은 92.5%에 구리 등 7.5%를 섞은 합금입니다. 순은(999)은 너무 물러 장신구로 쓰기 어렵기 때문에, 반지·목걸이 등 액세서리는 대부분 925를 씁니다." },
    { h: "실버바 1kg 계산", p: "투자용 실버바는 보통 순은 999, 1kg(1,000g) 단위입니다. 순도 999, 무게 1kg으로 계산하면 실버바 한 개의 대략적인 시세를 볼 수 있습니다." },
    { h: "금은비(金銀比)", p: "금 1g 가격을 은 1g 가격으로 나눈 값입니다. 이 비율이 높으면 은이 상대적으로 저평가됐다고 보며, 금·은 투자 판단에 참고합니다." }
  ],
  faqs: [
    { q: "이 계산기의 은 시세는 실시간인가요?", a: "아니요. 매일 국내 고시가를 확인해 기준시세로 반영한 참고용 값입니다. 화면의 '기준일'을 확인하고, 실제 거래 전에는 거래소·금은방의 당일 고시가를 다시 확인하세요." },
    { q: "925 은반지를 팔면 얼마 받나요?", a: "계산값보다 적을 수 있습니다. 매입 시 순은 함량만 인정하고 감정료·수수료가 빠지며, 액세서리는 무게가 작아 매입 자체를 안 하는 곳도 많습니다." },
    { q: "은 한 돈은 몇 그램인가요?", a: "금과 같이 1돈은 3.75g입니다. 무게 단위를 '돈'으로 선택하면 자동으로 환산됩니다." },
    { q: "실버바 1kg 가격이 궁금해요", a: "순도 999, 무게를 1kg으로 입력하면 순은 1,000g 기준 살 때·팔 때 금액이 나옵니다. 실제 실버바는 제조 프리미엄이 추가될 수 있습니다." },
    { q: "은은 왜 금보다 가격 변동이 큰가요?", a: "은은 산업 수요(태양광·전자) 비중이 커서 경기에 민감하고, 시장 규모가 금보다 작아 같은 자금이 들어와도 가격이 크게 움직입니다." }
  ],
  sources: [
    { name: "한국금거래소 — 은시세", url: "https://www.koreagoldx.co.kr" },
    { name: "한국거래소(KRX) 금시장", url: "https://open.krx.co.kr" }
  ],
  appCategory: "FinanceApplication"
};
