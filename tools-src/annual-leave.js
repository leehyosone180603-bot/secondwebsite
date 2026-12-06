/* 연차·연차수당 계산기 — 페이지 스펙 */
module.exports = {
  id: "annual-leave",
  title: "연차 계산기 2026 - 입사일·회계연도 기준 연차 일수·연차수당 | 건강흐름",
  description: "입사일만 넣으면 지금까지 발생한 연차 일수와 남은 연차, 연차수당을 입사일 기준과 회계연도 기준으로 함께 계산합니다. 1년 미만 월 개근, 3년 이상 가산, 단시간 근로자 비례까지.",
  keywords: "연차 계산기, 연차수당 계산기, 연차 일수 계산, 회계연도 연차, 입사일 기준 연차, 연차 발생기준, 1년 미만 연차",
  subtitle: "입사일·회계연도 기준을 한 화면에",
  intro: '<p>입사일만 넣으면 지금까지 발생한 <strong>연차 일수</strong>와 남은 연차, <strong>연차수당</strong>까지 계산합니다. 근로기준법 제60조에 따라 <strong>입사일 기준</strong>과 <strong>회계연도 기준</strong>을 함께 보여주고, 1년 미만 월 개근(최대 11일), 3년 이상 가산(최대 25일), 단시간 근로자 비례, 5인 미만 사업장 여부까지 반영합니다.</p>',
  inputsHtml:
    '<div class="field"><label for="joinDate">입사일</label>' +
    '<input type="date" id="joinDate" data-share style="width:100%"></div>' +
    '<div class="field"><label for="refDate">기준일 <span class="hint">(계산 시점 또는 퇴사일, 비우면 오늘)</span></label>' +
    '<input type="date" id="refDate" data-share style="width:100%"></div>' +
    '<div class="field"><label for="basis">산정 기준</label>' +
    '<select id="basis" data-share><option value="join">입사일 기준</option><option value="fiscal">회계연도 기준</option></select></div>' +
    '<div class="field" id="f-fiscalMonth"><label for="fiscalStartMonth">회계연도 시작 월</label>' +
    '<div class="input-unit"><input type="text" id="fiscalStartMonth" data-num data-share inputmode="numeric" placeholder="1"><span class="unit">월</span></div></div>' +
    '<div class="field"><label><input type="checkbox" id="rate80" data-share checked> 전년도 출근율 80% 이상이다</label></div>' +
    '<div class="field"><label><input type="checkbox" id="small" data-share> 상시 근로자 5인 미만 사업장이다 <span class="hint">(법정 연차 미적용)</span></label></div>' +
    '<div class="field"><label for="weekHours">주 소정근로시간 <span class="hint">(단시간 근로자 비례, 기본 40)</span></label>' +
    '<div class="input-unit"><input type="text" id="weekHours" data-num data-share inputmode="numeric" placeholder="40"><span class="unit">시간</span></div></div>' +
    '<div class="field"><label for="used">사용한 연차</label>' +
    '<div class="input-unit"><input type="text" id="used" data-num data-share inputmode="numeric" placeholder="0"><span class="unit">일</span></div></div>' +
    '<details class="calc-details"><summary>연차수당 계산 (선택)</summary>' +
    '<div class="field"><label for="wageType">통상임금 입력 방식</label>' +
    '<select id="wageType" data-share><option value="daily">1일 통상임금</option><option value="monthly">월 통상임금</option></select></div>' +
    '<div class="field"><label for="wage">통상임금 <span class="hint">(월 입력 시 ÷209시간으로 시급 환산)</span></label>' +
    '<div class="input-unit"><input type="text" id="wage" data-num data-share inputmode="numeric" placeholder="예: 3,000,000"><span class="unit">원</span></div></div>' +
    '</details>',
  resultHtml: '<div id="alResult"></div>',
  method:
    '<p>연차유급휴가는 근로기준법 제60조에 따라 다음과 같이 발생합니다.</p>' +
    '<ul>' +
    '<li><strong>1년 미만</strong>: 1개월 개근할 때마다 1일, 최대 11일</li>' +
    '<li><strong>1년 이상 80% 이상 출근</strong>: 15일</li>' +
    '<li><strong>3년 이상</strong>: 최초 1년을 초과하는 매 2년마다 1일 가산, 최대 25일 → 15 + ⌊(근속연수 − 1) ÷ 2⌋</li>' +
    '<li><strong>회계연도 기준</strong>: 입사 당해는 월 개근으로, 다음 회계연도에 「15일 × 입사연도 재직일수 ÷ 365」로 비례 부여(취업규칙에 따라 다름)</li>' +
    '<li><strong>단시간 근로자</strong>: 통상근로자 연차 × (주 소정근로시간 ÷ 40) × 8시간 = 연차 시간</li>' +
    '<li><strong>연차수당</strong> = 미사용 연차 × 1일 통상임금 (월 통상임금은 ÷209시간으로 시급 환산 후 × 8시간)</li>' +
    '</ul>',
  learnMore: [
    { h: "입사일 vs 회계연도, 뭐가 유리?", p: "회사는 관리 편의상 회계연도(보통 1월 1일) 기준으로 연차를 운영하는 경우가 많습니다. 하지만 퇴직할 때는 입사일 기준으로 다시 계산해, 근로자에게 유리한(더 많은) 쪽으로 정산받을 수 있습니다." },
    { h: "1년 꽉 채우면 26일?", p: "1년 미만 동안 매월 최대 11일이 생기고, 만 1년이 되는 시점에 15일이 추가로 발생합니다. 그래서 입사 후 1년 남짓이면 최대 26일까지 쓸 수 있습니다. 다만 1년 미만 연차는 입사 후 1년 안에 쓰지 않으면 소멸됩니다." },
    { h: "5인 미만은 연차가 없나요?", p: "상시 근로자 5인 미만 사업장은 근로기준법 제60조(연차유급휴가)가 적용되지 않습니다. 회사 규정으로 별도 부여할 수는 있습니다." },
    { h: "단시간 근로자도 연차가 있다", p: "주 15시간 이상 일하는 단시간 근로자도 연차가 발생합니다. 통상근로자 연차에 근로시간 비율을 곱해 시간 단위로 부여됩니다." }
  ],
  faqs: [
    { q: "입사한 지 1년이 안 됐는데 연차가 있나요?", a: "네. 입사 후 1개월을 개근할 때마다 1일씩, 1년이 되기 전까지 최대 11일이 발생합니다. 다만 입사 후 1년 안에 사용하지 않으면 소멸됩니다." },
    { q: "3년째인데 연차가 며칠인가요?", a: "1년 이상 80% 이상 출근 시 기본 15일에, 3년 이상부터 2년마다 1일이 가산됩니다. 3년차는 16일, 5년차 17일, 이렇게 올라가 최대 25일입니다." },
    { q: "연차수당은 어떻게 계산하나요?", a: "미사용 연차 일수 × 1일 통상임금입니다. 월 통상임금만 알면 월급을 월 소정근로시간(보통 209시간)으로 나눠 시급을 구하고, 여기에 하루 8시간을 곱해 1일 통상임금을 계산합니다." },
    { q: "회계연도 기준으로 받았는데 손해 아닌가요?", a: "재직 중에는 회계연도 기준으로 운영되더라도, 퇴직 시 입사일 기준으로 다시 계산해 근로자에게 유리한 쪽으로 정산받을 수 있습니다. 두 기준의 차이가 있으면 차액을 청구할 수 있습니다." }
  ],
  sources: [
    { name: "국가법령정보센터 — 근로기준법 제60조(연차유급휴가)", url: "https://www.law.go.kr/법령/근로기준법" },
    { name: "고용노동부 — 연차유급휴가 안내", url: "https://www.moel.go.kr" }
  ],
  appCategory: "BusinessApplication"
};
