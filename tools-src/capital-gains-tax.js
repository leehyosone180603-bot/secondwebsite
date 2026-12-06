/* 양도소득세 계산기 — 페이지 스펙 */
module.exports = {
  id: "capital-gains-tax",
  title: "양도소득세 계산기 2026 - 1세대1주택 비과세·장기보유특별공제·다주택 중과 | 건강흐름",
  description: "집·토지를 팔 때 내는 양도소득세와 지방소득세를 1세대1주택 12억 비과세, 장기보유특별공제, 조정대상지역 다주택 중과까지 반영해 계산합니다. 보유·거주기간은 날짜로 자동 계산.",
  keywords: "양도소득세 계산기, 양도세 계산기 2026, 1세대1주택 비과세, 장기보유특별공제, 다주택 중과, 양도세 세율, 공동명의 양도세",
  subtitle: "비과세·장특공제·중과까지 한 번에",
  intro: '<p>집·토지·분양권을 팔 때 내는 <strong>양도소득세</strong>를 계산합니다. 1세대 1주택 <strong>12억 비과세</strong>, <strong>장기보유특별공제</strong>(최대 80%), 조정대상지역 <strong>다주택 중과</strong>(2주택 +20%p·3주택 +30%p), 공동명의 절세 비교까지 반영합니다. 보유·거주기간은 날짜만 넣으면 자동으로 계산됩니다.</p>',
  inputsHtml:
    '<div class="field"><label for="assetType">자산 종류</label>' +
    '<select id="assetType" data-share>' +
    '<option value="house">주택</option>' +
    '<option value="redevelop">조합원입주권</option>' +
    '<option value="presale">분양권</option>' +
    '<option value="land">토지·건물·기타 부동산</option>' +
    '</select></div>' +
    '<div class="field"><label for="salePrice">양도가액 <span class="hint">(판 금액)</span></label>' +
    '<div class="input-unit"><input type="text" id="salePrice" data-num data-share inputmode="numeric" placeholder="예: 1,500,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field"><label for="buyPrice">취득가액 <span class="hint">(산 금액)</span></label>' +
    '<div class="input-unit"><input type="text" id="buyPrice" data-num data-share inputmode="numeric" placeholder="예: 1,000,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field"><label for="expense">필요경비 <span class="hint">(취득세·중개보수·법무비·자본적지출 합계)</span></label>' +
    '<div class="input-unit"><input type="text" id="expense" data-num data-share inputmode="numeric" placeholder="예: 30,000,000"><span class="unit">원</span></div></div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:140px"><label for="buyDate">취득일</label>' +
    '<input type="date" id="buyDate" data-share style="width:100%"></div>' +
    '<div class="field" style="flex:1;min-width:140px"><label for="saleDate">양도일 <span class="hint">(잔금일)</span></label>' +
    '<input type="date" id="saleDate" data-share style="width:100%"></div></div>' +
    '<div class="field"><label for="houseCount">양도 시점 세대 보유 주택 수</label>' +
    '<select id="houseCount" data-share>' +
    '<option value="one">1주택</option>' +
    '<option value="temp2">일시적 2주택</option>' +
    '<option value="two">2주택</option>' +
    '<option value="three">3주택 이상</option>' +
    '</select></div>' +
    '<div class="field" id="f-adjusted"><label class="checkbox"><input type="checkbox" id="adjusted" data-share> 양도 주택이 조정대상지역이다 <span class="hint">(다주택 중과 판정)</span></label></div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap" id="f-live"><div class="field" style="flex:1;min-width:140px"><label for="liveStart">거주 시작일 <span class="hint">(1주택 거주공제)</span></label>' +
    '<input type="date" id="liveStart" data-share style="width:100%"></div>' +
    '<div class="field" style="flex:1;min-width:140px"><label for="liveEnd">거주 종료일</label>' +
    '<input type="date" id="liveEnd" data-share style="width:100%"></div></div>' +
    '<details class="calc-details"><summary>고급 옵션 — 공동명의·기본공제</summary>' +
    '<div class="field"><label for="share">내 지분율 <span class="hint">(공동명의면 내 몫 %)</span></label>' +
    '<div class="input-unit"><input type="text" id="share" data-num data-share inputmode="decimal" placeholder="100"><span class="unit">%</span></div></div>' +
    '<div class="field"><label class="checkbox"><input type="checkbox" id="usedBasicDeduction" data-share> 올해 양도소득 기본공제(250만원)를 이미 사용했다</label></div>' +
    '</details>',
  resultHtml: '<div id="cgtResult"></div>',
  method:
    '<p>양도소득세는 다음 순서로 계산합니다.</p>' +
    '<ol>' +
    '<li><strong>양도차익</strong> = 양도가액 − 취득가액 − 필요경비</li>' +
    '<li><strong>1세대1주택 비과세</strong>: 2년 이상 보유(조정지역 취득분은 2년 거주 추가) + 양도가 12억 이하면 전액 비과세. 12억 초과 고가주택은 「양도차익 × (양도가 − 12억) ÷ 양도가」만 과세</li>' +
    '<li><strong>장기보유특별공제</strong>: 일반 3년 이상 보유 시 연 2%(최대 30%), 1세대1주택은 보유 연 4% + 거주 연 4%(최대 80%). 조정지역 다주택 중과 대상은 배제</li>' +
    '<li><strong>과세표준</strong> = 양도소득금액 − 기본공제 250만원(연 1회)</li>' +
    '<li><strong>세율</strong>: 기본세율 6~45% 누진. 단기 보유 주택은 1년 미만 70%·2년 미만 60%. 조정지역 다주택 중과는 기본세율 + 20%p(2주택)·+30%p(3주택)</li>' +
    '<li><strong>지방소득세</strong> = 양도소득세 × 10%. 총 납부세액 = 양도소득세 + 지방소득세</li>' +
    '</ol>' +
    '<p>기본세율 구간은 소득세법 §55(6%·15%·24%·35%·38%·40%·42%·45%, 누진공제 방식)를 그대로 적용합니다.</p>',
  learnMore: [
    { h: "보유·거주기간은 '만(滿)'으로 센다", p: "취득일부터 양도일까지 만으로 계산한 연수로 장기보유특별공제율이 정해집니다. 단기세율(70%·60%)은 총 보유 개월 수로 1년·2년 미만을 판정합니다." },
    { h: "1세대1주택 80% 공제 조건", p: "보유만 길다고 80%가 되는 것이 아니라 거주기간 공제가 더해져야 합니다. 2년 이상 거주해야 표2(보유 연 4% + 거주 연 4%)가 적용되고, 거주 2년을 못 채우면 일반 공제(연 2%, 최대 30%)로 내려갑니다." },
    { h: "다주택 중과는 상황이 바뀔 수 있다", p: "2022년 5월부터 이어진 중과 한시배제가 2026년 5월 9일 종료되어, 그 이후 조정대상지역 다주택 양도분은 중과·장특 배제가 적용됩니다. 다만 2027~2028년 완화안이 세제개편안에 담겨 있어 국회 통과 여부에 따라 세액이 달라질 수 있습니다. 신고 전 국세청 공지를 확인하세요." },
    { h: "공동명의가 유리한 이유", p: "양도소득세는 사람별로 누진세율과 기본공제가 각각 적용됩니다. 부부 공동명의면 양도소득금액이 나뉘어 낮은 세율 구간이 적용되고 기본공제도 2번 받을 수 있어 세금이 줄어드는 경우가 많습니다." }
  ],
  faqs: [
    { q: "1세대 1주택인데 왜 세금이 나오나요?", a: "양도가액이 12억원을 넘는 고가주택은 12억 초과분에 대해서만 과세됩니다. 또 2년 보유(조정지역 취득분은 2년 거주)를 못 채웠거나 세대 요건을 못 맞추면 비과세가 안 될 수 있습니다." },
    { q: "장기보유특별공제는 몇 년부터 받나요?", a: "일반 부동산은 보유 3년 이상부터 연 2%씩, 최대 30%(15년)입니다. 1세대1주택은 보유 3년·거주 2년 이상부터 보유 연 4% + 거주 연 4%로 최대 80%까지 받습니다." },
    { q: "분양권도 장기보유특별공제를 받나요?", a: "분양권은 장기보유특별공제 대상이 아닙니다. 또 분양권은 1년 미만 70%, 1년 이상 60%의 단일세율이 적용됩니다." },
    { q: "조정대상지역 2주택이면 세금이 얼마나 늘어나나요?", a: "중과가 적용되면 기본세율에 2주택은 20%p, 3주택 이상은 30%p가 더해지고 장기보유특별공제도 받지 못합니다. 다만 중과 적용 여부는 연도·지역·개편안에 따라 달라지니 확인이 필요합니다." },
    { q: "양도세 신고는 언제까지 하나요?", a: "양도일(잔금일)이 속한 달의 말일부터 2개월 이내에 예정신고·납부해야 합니다." }
  ],
  sources: [
    { name: "국세청 홈택스 — 양도소득세 모의계산", url: "https://hometax.go.kr" },
    { name: "국가법령정보센터 — 소득세법 제55조·제89조·제95조·제104조", url: "https://www.law.go.kr/법령/소득세법" },
    { name: "기획재정부 — 2026년 세제개편안(양도세 중과 완화 등)", url: "https://www.moef.go.kr" }
  ],
  appCategory: "FinanceApplication"
};
