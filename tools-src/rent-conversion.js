/* 전월세 전환율 계산기 — 페이지 스펙 */
module.exports = {
  id: "rent-conversion",
  title: "전월세 전환율 계산기 2026 - 법정 상한 월세·전세↔월세 | 건강흐름",
  description: "전세 보증금을 월세로 돌릴 때 법정 상한 월세를, 집주인이 제시한 월세가 상한을 넘는지 검증합니다. 2026년 11월 기준금리 3.25% 기준 주택 법정 전환율 5.25% 자동 반영.",
  keywords: "전월세 전환율 계산기, 전월세 전환율 2026, 법정 전환율, 전세 월세 전환, 월세 전세 전환, 전환율 공식, 임대차 전환율",
  subtitle: "기준금리로 법정 전환율을 자동 적용",
  intro: '<p>전세 보증금 일부를 <strong>월세로 돌릴 때</strong> 법으로 정해진 상한 월세를 계산합니다. 2026년 11월 26일 한국은행 기준금리가 <strong>3.25%</strong>로 오르면서 주택 법정 전환율 상한은 <strong>5.25%</strong>(= 기준금리 + 2%)가 됐습니다. 집주인이 제시한 월세가 이 상한을 넘는지도 바로 검증할 수 있어요.</p>',
  inputsHtml:
    '<div class="field"><label for="direction">계산 방향</label>' +
    '<select id="direction" data-share>' +
    '<option value="j2w">전세 → 월세 (상한 월세 계산)</option>' +
    '<option value="verify">집주인 제시 월세 검증</option>' +
    '<option value="w2j">월세 → 전세 (보증금 환산)</option>' +
    '</select></div>' +
    '<div class="field"><label for="propType">임대 유형</label>' +
    '<select id="propType" data-share><option value="housing">주택 (전월세)</option><option value="commercial">상가</option></select></div>' +
    '<div class="field" id="f-deposit"><label for="deposit"><span id="depositLabel">기존 전세 보증금</span></label>' +
    '<div class="input-unit"><input type="text" id="deposit" data-num data-share inputmode="numeric" placeholder="예: 300,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field" id="f-newDeposit"><label for="newDeposit">바꾼 뒤 보증금 <span class="hint">(월세 전환 후 남길 보증금)</span></label>' +
    '<div class="input-unit"><input type="text" id="newDeposit" data-num data-share inputmode="numeric" placeholder="예: 100,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field" id="f-monthly"><label for="monthly">전세로 돌릴 월세</label>' +
    '<div class="input-unit"><input type="text" id="monthly" data-num data-share inputmode="numeric" placeholder="예: 800,000"><span class="unit">원/월</span></div></div>' +
    '<div class="field" id="f-offered"><label for="offered">집주인이 제시한 월세</label>' +
    '<div class="input-unit"><input type="text" id="offered" data-num data-share inputmode="numeric" placeholder="예: 900,000"><span class="unit">원/월</span></div></div>' +
    '<details class="calc-details"><summary>고급 옵션 — 기준금리 직접 입력</summary>' +
    '<div class="field"><label for="baseRate">기준금리 <span class="hint">(비우면 2026-11-26 기준 3.25% 적용)</span></label>' +
    '<div class="input-unit"><input type="text" id="baseRate" data-num data-share inputmode="decimal" placeholder="3.25"><span class="unit">%</span></div></div></details>',
  resultHtml: '<div id="rcResult"></div>',
  method:
    '<p>법정 전환율은 기준금리에 연동됩니다. <strong>기존 계약의 보증금을 월세로 전환</strong>할 때의 상한입니다.</p>' +
    '<ul>' +
    '<li><strong>주택 법정 전환율</strong> = min(연 10%, 기준금리 + 연 2%) — 주택임대차보호법 §7의2, 시행령 §9</li>' +
    '<li><strong>상가 법정 전환율</strong> = min(연 12%, 기준금리 × 4.5) — 상가건물 임대차보호법 §12, 시행령 §5</li>' +
    '<li><strong>상한 월세</strong> = (기존 보증금 − 바꾼 뒤 보증금) × 전환율 ÷ 12</li>' +
    '<li><strong>월세 → 전세</strong> 늘어날 보증금 = 월세 × 12 ÷ 전환율 (법정 상한 없음, 참고값)</li>' +
    '</ul>' +
    '<p>2026년 11월 26일 기준금리 3.25% 기준으로 <strong>주택 전환율 상한은 5.25%</strong>, 상가는 3.25%×4.5=14.625%가 12% 상한에 걸려 <strong>12%</strong>입니다.</p>',
  learnMore: [
    { h: "법정 전환율은 '전환'에만 적용", p: "이 상한은 기존 계약에서 보증금을 월세로(또는 반대로) 돌릴 때 적용됩니다. 처음부터 월세로 맺는 신규 계약의 시장 전환율은 법정 상한과 다를 수 있습니다." },
    { h: "기준금리가 바뀌면 상한도 바뀜", p: "주택 전환율 상한은 '기준금리 + 2%'와 10% 중 낮은 값입니다. 한국은행이 기준금리를 올리면 상한도 함께 오릅니다. 아래 결과의 ‘기준금리 변동 이력’ 표에서 날짜별 전환율을 확인하세요." },
    { h: "초과 월세를 냈다면", p: "법정 상한을 넘는 월세를 냈다면 초과분 반환을 청구하거나, 분쟁 시 주택임대차분쟁조정위원회에 상담할 수 있습니다." }
  ],
  faqs: [
    { q: "2026년 전월세 전환율 상한은 몇 %인가요?", a: "2026년 11월 26일 기준금리 인상(연 3.25%)으로, 주택은 기준금리+2%인 5.25%와 10% 중 낮은 5.25%가 상한입니다. 상가는 기준금리×4.5와 12% 중 낮은 12%입니다." },
    { q: "집주인이 전환율 5.25%보다 높게 월세를 요구할 수 있나요?", a: "기존 계약에서 보증금을 월세로 전환하는 경우에는 법정 상한(주택 5.25%)을 넘을 수 없습니다. ‘집주인 제시 월세 검증’ 방향으로 초과 여부를 확인해 보세요." },
    { q: "보증금 2억을 1억으로 줄이고 월세로 돌리면 월세는?", a: "전환 보증금 1억 × 5.25% ÷ 12 ≈ 월 43만 7,500원이 상한입니다. 정확한 금액은 위 계산기에 입력해 확인하세요." },
    { q: "월세를 전세로 바꾸면 보증금은 얼마나 오르나요?", a: "월세 × 12 ÷ 전환율로 환산합니다. 다만 월세→전세 전환에는 법정 상한이 없어 시장 시세에 따라 달라지는 참고값입니다." }
  ],
  sources: [
    { name: "국가법령정보센터 — 주택임대차보호법 제7조의2·시행령 제9조", url: "https://www.law.go.kr/법령/주택임대차보호법" },
    { name: "국가법령정보센터 — 상가건물 임대차보호법 시행령 제5조", url: "https://www.law.go.kr/법령/상가건물임대차보호법시행령" },
    { name: "한국은행 — 기준금리 추이", url: "https://www.bok.or.kr/portal/singl/baseRate/list.do" }
  ],
  appCategory: "FinanceApplication"
};
