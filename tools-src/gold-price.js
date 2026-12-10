/* 금 시세 계산기 — 페이지 스펙 */
module.exports = {
  id: "gold-price",
  title: "금 시세 계산기 - 24K·18K·14K 돈·그램 살 때 팔 때 가격 | 건강흐름",
  description: "오늘 금 시세로 24K·18K·14K 금의 무게(g·돈·kg)별 살 때·팔 때 금액을 계산합니다. 순금 한 돈(3.75g) 가격, 1g 환산, 순도별 환산가를 한 번에.",
  keywords: "금 시세 계산기, 금 시세, 오늘 금시세, 금 한돈 가격, 24K 18K 14K 금값, 순금 1돈, 금 그램 가격",
  subtitle: "오늘 금 시세로 돈·그램별 살 때·팔 때 금액 계산",
  extraScripts: ["/data/metal-prices.js", "/js/lib/metal-calc.js"],
  inputsHtml:
    '<div class="field"><label for="purity">순도 (K)</label>' +
    '<select id="purity" data-share>' +
    '<option value="24K">24K · 순금 (99.9%)</option>' +
    '<option value="18K">18K (75.0%)</option>' +
    '<option value="14K">14K (58.5%)</option>' +
    '</select></div>' +
    '<div class="field"><label for="weight">무게</label>' +
    '<div class="input-unit"><input type="text" id="weight" data-num data-share inputmode="decimal" placeholder="예: 3.75"><span class="unit" id="weightUnit">g</span></div></div>' +
    '<div class="field"><label for="unit">무게 단위</label>' +
    '<select id="unit" data-share><option value="g">그램(g)</option><option value="don">돈(3.75g)</option><option value="kg">킬로그램(kg)</option></select></div>',
  resultHtml: '<div id="metalResult"></div>',
  method:
    '<p>금 가격은 <strong>순금(24K) 1돈(3.75g) 고시가</strong>를 기준으로, 무게와 순도에 비례해 계산합니다.</p>' +
    '<table class="calc-table"><thead><tr><th>순도</th><th>함량</th><th>환산 비율</th></tr></thead><tbody>' +
    '<tr><td>24K (순금)</td><td>99.9%</td><td>1.000</td></tr>' +
    '<tr><td>18K</td><td>75.0%</td><td>0.750</td></tr>' +
    '<tr><td>14K</td><td>58.5%</td><td>0.585</td></tr></tbody></table>' +
    '<ul>' +
    '<li><strong>계산식</strong>: 금액 = (순금 1돈가 ÷ 3.75 ÷ 0.999) × 순도 함량 × 무게(g)</li>' +
    '<li><strong>단위</strong>: 1돈 = 3.75g, 1kg = 1,000g 으로 환산합니다.</li>' +
    '<li><strong>살 때 / 팔 때</strong>: 살 때는 소매 고시가(부가세 포함), 팔 때는 매입 고시가 기준입니다.</li>' +
    '</ul>' +
    '<p>18K·14K는 순금가에 순도를 곱한 <b>환산 참고가</b>로, 매장별 공임·감정료는 포함되지 않습니다.</p>',
  learnMore: [
    { h: "살 때와 팔 때가 다른 이유", p: "살 때 가격에는 부가가치세(10%)와 세공비·유통 마진이 붙고, 팔 때(매입)는 순금 함량만 쳐주기 때문에 둘 사이에 차이가 큽니다. 보통 살 때가 팔 때보다 15~20% 높습니다." },
    { h: "K(캐럿)와 순도", p: "24K를 순금(100%)으로 보고 18K는 24분의 18(75%), 14K는 24분의 14(약 58.5%)의 금이 들어 있다는 뜻입니다. 나머지는 은·구리 등 합금입니다." },
    { h: "한 돈과 그램", p: "국내 금은방은 '돈' 단위를 많이 씁니다. 1돈은 3.75g이며, 돌반지 한 돈, 두 돈처럼 쓰입니다. 국제 시세는 트로이온스(31.1035g)로 표시됩니다." }
  ],
  faqs: [
    { q: "이 계산기의 금 시세는 실시간인가요?", a: "아니요. 매일 국내 고시가를 확인해 기준시세로 반영한 참고용 값입니다. 화면에 표시된 '기준일'을 확인하시고, 실제 거래 전에는 거래소·금은방의 당일 고시가를 다시 확인하세요." },
    { q: "18K 반지를 팔면 계산 금액 그대로 받나요?", a: "보통 그보다 적습니다. 매입 시 순금 함량만 인정하고 감정료·수수료가 빠지며, 제품에 따라 인정 함량이 달라질 수 있습니다. 계산값은 상한 참고치로 보세요." },
    { q: "1돈은 몇 그램인가요?", a: "1돈은 3.75g입니다. 무게 단위를 '돈'으로 선택하면 자동으로 그램으로 환산해 계산합니다." },
    { q: "살 때 가격에 부가세가 포함되나요?", a: "네. 소매 살 때 고시가는 부가가치세가 포함된 가격을 기준으로 합니다. 팔 때(매입) 가격에는 부가세가 붙지 않습니다." },
    { q: "돌반지 한 돈 가격이 궁금해요", a: "순도 24K, 무게 1돈으로 계산하면 순금 한 돈 살 때 가격이 나옵니다. 다만 돌반지는 세공비가 더 붙어 실제 구매가는 이보다 높을 수 있습니다." }
  ],
  sources: [
    { name: "한국금거래소 — 오늘의 금시세", url: "https://www.koreagoldx.co.kr" },
    { name: "한국거래소(KRX) 금시장", url: "https://open.krx.co.kr" }
  ],
  appCategory: "FinanceApplication"
};
