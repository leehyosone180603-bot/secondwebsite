/* 육아휴직급여 계산기 — 페이지 스펙 */
module.exports = {
  id: "parental-leave-pay",
  title: "육아휴직급여 계산기 2026 - 월별 지급액·6+6 부모육아휴직제 | 건강흐름",
  description: "월 통상임금과 휴직 개월 수만 넣으면 월별 육아휴직급여와 총액을, 부부가 함께 쓰는 6+6 특례(최대 450만원)까지 비교해 계산합니다. 2026년 상한 250만·하한 70만 반영.",
  keywords: "육아휴직급여 계산기, 육아휴직급여 2026, 6+6 부모육아휴직제, 육아휴직 상한액, 육아휴직 통상임금, 한부모 육아휴직",
  subtitle: "월별 지급액과 6+6 특례까지",
  intro: '<p>월 통상임금과 휴직 개월 수만 넣으면 <strong>월별 육아휴직급여</strong>와 총액을 계산합니다. 부부가 생후 18개월 안에 함께 쓰는 <strong>6+6 부모육아휴직제</strong>(각자 첫 6개월 상한 최대 450만원)까지 비교해 보여줍니다. 2026년 기준 상한 250만·200만·160만, 하한 70만원을 반영합니다.</p>',
  inputsHtml:
    '<div class="field"><label for="wage">본인 월 통상임금</label>' +
    '<div class="input-unit"><input type="text" id="wage" data-num data-share inputmode="numeric" placeholder="예: 3,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field"><label for="months">본인 휴직 개월 수 <span class="hint">(1~18)</span></label>' +
    '<div class="input-unit"><input type="text" id="months" data-num data-share inputmode="numeric" placeholder="12"><span class="unit">개월</span></div></div>' +
    '<div class="field"><label><input type="checkbox" id="singleParent" data-share> 한부모 근로자다 <span class="hint">(1~3개월 상한 300만)</span></label></div>' +
    '<div class="field"><label><input type="checkbox" id="useSpouse" data-share> 배우자도 육아휴직을 사용한다</label></div>' +
    '<div id="f-spouse">' +
    '<div class="field"><label><input type="checkbox" id="within18" data-share> 자녀 생후 18개월 이내에 부모 모두 사용 <span class="hint">(6+6 특례)</span></label></div>' +
    '<div class="field"><label for="spouseWage">배우자 월 통상임금</label>' +
    '<div class="input-unit"><input type="text" id="spouseWage" data-num data-share inputmode="numeric" placeholder="예: 3,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field"><label for="spouseMonths">배우자 휴직 개월 수</label>' +
    '<div class="input-unit"><input type="text" id="spouseMonths" data-num data-share inputmode="numeric" placeholder="12"><span class="unit">개월</span></div></div>' +
    '</div>',
  resultHtml: '<div id="plResult"></div>',
  method:
    '<p>육아휴직급여는 월별로 지급률과 상한이 다르게 적용됩니다.</p>' +
    '<ul>' +
    '<li><strong>1~3개월</strong>: 통상임금 100%, 상한 250만원 (한부모는 300만원)</li>' +
    '<li><strong>4~6개월</strong>: 통상임금 100%, 상한 200만원</li>' +
    '<li><strong>7개월부터</strong>: 통상임금 80%, 상한 160만원</li>' +
    '<li><strong>하한</strong>: 월 70만원</li>' +
    '<li><strong>6+6 부모육아휴직제</strong>: 자녀 생후 18개월 안에 부모가 모두 사용하면 각자 첫 6개월은 통상임금 100%, 상한이 1·2개월 250만 → 3개월 300만 → 4개월 350만 → 5개월 400만 → 6개월 450만원으로 올라갑니다.</li>' +
    '</ul>' +
    '<p>월별 지급액 = min(상한, max(하한, 통상임금 × 지급률))로 계산합니다. 2025년부터 사후지급금(25% 분할)이 폐지되어 전액 매월 지급됩니다.</p>',
  learnMore: [
    { h: "6+6은 부부가 함께 써야 유리", p: "부모가 각각 다른 시기에 써도 되지만, 두 사람 모두 자녀가 생후 18개월이 되기 전에 육아휴직을 사용해야 6+6 특례(상향된 상한)가 적용됩니다. 상한이 월 최대 450만원까지 올라 부부 합산 수령액이 크게 늘어납니다." },
    { h: "상한은 통상임금보다 높을 수 없다", p: "상한은 '최대 이만큼까지'라는 뜻입니다. 통상임금이 상한보다 낮으면 통상임금의 100%(또는 80%)만 지급됩니다. 예를 들어 통상임금 400만원이면 6개월째 상한이 450만원이어도 실제로는 400만원을 받습니다." },
    { h: "사후지급금 폐지", p: "예전에는 육아휴직급여의 25%를 복직 6개월 후에 주는 사후지급금 제도가 있었지만, 2025년 1월부터 폐지되어 매월 전액을 받습니다." }
  ],
  faqs: [
    { q: "통상임금 300만원이면 육아휴직급여는 얼마인가요?", a: "1~3개월은 상한 250만원(통상임금 100%는 300만이지만 상한 적용), 4~6개월은 200만원, 7개월부터는 80%인 240만이 상한 160만원에 걸려 160만원입니다. 정확한 월별 금액은 위 계산기로 확인하세요." },
    { q: "6+6 부모육아휴직제는 얼마나 더 받나요?", a: "부부가 생후 18개월 안에 모두 사용하면 각자 첫 6개월 상한이 250만→450만원으로 단계적으로 올라갑니다. 통상임금이 높을수록 일반 기준보다 수령액이 크게 늘어납니다." },
    { q: "육아휴직급여 하한은 얼마인가요?", a: "월 70만원입니다. 통상임금이 낮아 계산액이 70만원보다 적어도 최소 70만원을 받습니다." },
    { q: "한부모는 상한이 다른가요?", a: "네. 한부모 근로자는 1~3개월 상한이 300만원으로 일반(250만원)보다 높습니다." }
  ],
  sources: [
    { name: "고용24 — 육아휴직급여 안내·신청", url: "https://www.work24.go.kr" },
    { name: "국가법령정보센터 — 고용보험법 시행령 제95조·제95조의3", url: "https://www.law.go.kr/법령/고용보험법시행령" },
    { name: "고용노동부 — 2026 모성보호·일생활균형 안내", url: "https://www.moel.go.kr" }
  ],
  appCategory: "BusinessApplication"
};
