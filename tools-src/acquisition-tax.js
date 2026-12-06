/* 주택 취득세 계산기 — 페이지 스펙 */
module.exports = {
  id: "acquisition-tax",
  title: "취득세 계산기 2026 - 주택 매매·증여·상속 취득세·지방교육세·농특세 | 건강흐름",
  description: "집을 살 때 내는 취득세·지방교육세·농어촌특별세를 주택 수, 조정대상지역 중과, 생애최초 감면까지 반영해 계산합니다. 6~9억 구간 세율도 자동 적용.",
  keywords: "취득세 계산기, 취득세 2026, 주택 취득세, 취득세율, 생애최초 취득세 감면, 증여 취득세, 다주택 취득세 중과, 취득세 85제곱미터",
  subtitle: "매매·증여·상속, 중과·감면까지",
  intro: '<p>집을 살 때 내는 <strong>취득세</strong>와 함께 붙는 <strong>지방교육세·농어촌특별세</strong>까지 한 번에 계산합니다. 1주택 6~9억 구간 세율, 조정대상지역 <strong>다주택 중과</strong>(8%·12%), <strong>생애최초 감면</strong>(최대 200만원), 증여·상속 취득세까지 반영합니다.</p>',
  inputsHtml:
    '<div class="field"><label for="cause">취득 원인</label>' +
    '<select id="cause" data-share>' +
    '<option value="purchase">유상 매매</option>' +
    '<option value="gift">증여</option>' +
    '<option value="inherit">상속</option>' +
    '<option value="original">원시취득(신축)</option>' +
    '</select></div>' +
    '<div class="field"><label for="price"><span id="priceLabel">취득가액 (실거래가)</span></label>' +
    '<div class="input-unit"><input type="text" id="price" data-num data-share inputmode="numeric" placeholder="예: 600,000,000"><span class="unit">원</span></div></div>' +
    '<div class="field"><label for="area">전용면적</label>' +
    '<select id="area" data-share><option value="small">85㎡ 이하</option><option value="large">85㎡ 초과</option></select></div>' +
    '<div class="field" id="f-houseCount"><label for="houseCount">취득 후 세대 주택 수</label>' +
    '<select id="houseCount" data-share>' +
    '<option value="one">1주택</option>' +
    '<option value="two">2주택</option>' +
    '<option value="three">3주택</option>' +
    '<option value="four">4주택 이상</option>' +
    '<option value="corp">법인</option>' +
    '</select></div>' +
    '<div class="field" id="f-adjusted"><label><input type="checkbox" id="adjusted" data-share> 취득 주택이 조정대상지역이다</label></div>' +
    '<div class="field" id="f-temp2"><label><input type="checkbox" id="temp2" data-share> 일시적 2주택이다 <span class="hint">(종전주택 처분 예정 → 1주택 세율)</span></label></div>' +
    '<div class="field" id="f-firstHome"><label><input type="checkbox" id="firstHome" data-share> 생애최초 주택 구입이다 <span class="hint">(12억 이하, 최대 200만 감면)</span></label></div>' +
    '<div id="f-gift">' +
    '<div class="field"><label for="giftRelation">증여자와의 관계</label>' +
    '<select id="giftRelation" data-share><option value="family">배우자·직계존비속</option><option value="other">그 외</option></select></div>' +
    '<div class="field"><label><input type="checkbox" id="giftGiverOneHouse" data-share> 증여자가 1주택자다 <span class="hint">(조정 3억↑ 12% 중과 제외 판정)</span></label></div></div>' +
    '<div class="field" id="f-noHouse"><label><input type="checkbox" id="noHouse" data-share> 무주택 세대가 주택을 상속받는다 <span class="hint">(0.8% 특례)</span></label></div>',
  resultHtml: '<div id="atResult"></div>',
  method:
    '<p>취득세는 취득 원인과 주택 수에 따라 세율이 달라지고, 지방교육세·농어촌특별세가 함께 붙습니다.</p>' +
    '<ul>' +
    '<li><strong>유상 매매(1주택)</strong>: 6억 이하 1%, 6억 초과 9억 이하 「(취득가액 × 2 ÷ 3억 − 3) ÷ 100」, 9억 초과 3%</li>' +
    '<li><strong>다주택 중과</strong>: 조정지역 2주택 8%·3주택 이상 12%, 비조정 3주택 8%·4주택 이상·법인 12% (공시가 1억 이하·일시적 2주택 제외)</li>' +
    '<li><strong>증여</strong> 3.5% (조정지역 공시 3억 이상 주택은 12%, 1주택자가 배우자·직계에 증여 시 제외) · <strong>상속</strong> 2.8%(무주택 세대 0.8%) · <strong>원시취득</strong> 2.8%</li>' +
    '<li><strong>지방교육세</strong>: 매매 일반은 취득세율의 10%, 중과는 0.4%. 증여·상속·원시취득은 (표준세율 − 2%) × 20%</li>' +
    '<li><strong>농어촌특별세</strong>: 전용 85㎡ 초과만 과세(일반 0.2%, 중과 8% → 0.6%, 12% → 1.0%)</li>' +
    '<li><strong>생애최초 감면</strong>: 12억 이하 주택, 취득세에서 최대 200만원 차감</li>' +
    '</ul>',
  learnMore: [
    { h: "85㎡가 세금을 가른다", p: "전용면적 85㎡(약 25.7평) 이하면 농어촌특별세가 비과세됩니다. 85㎡를 조금만 넘겨도 농특세가 붙으니, 비슷한 평형이라면 전용면적을 꼭 확인하세요." },
    { h: "6~9억 구간은 금액에 민감", p: "6억 초과 9억 이하 구간은 금액이 오를수록 세율이 1%에서 3%로 이어집니다. 특히 9억을 넘기면 3% 단일세율이라 세액이 크게 뜁니다. 9억 부근에서는 계약금액 조정이 절세로 이어질 수 있습니다." },
    { h: "일시적 2주택은 중과 아님", p: "이사 등으로 일시적으로 2주택이 되는 경우, 종전 주택을 기한 내 처분하는 조건으로 1주택 세율이 적용됩니다. 처분기한(조정지역)은 개편안에서 바뀔 수 있으니 확인하세요." },
    { h: "생애최초 감면은 추징 조건", p: "생애최초 감면을 받으면 취득 후 3년 안에 팔거나 증여·임대하면 감면액을 다시 내야 합니다(2025.12.31 개정). 2026 개편안에는 40세 미만 한도를 300만원으로 올리는 내용이 있어 국회 통과 여부를 확인하세요." }
  ],
  faqs: [
    { q: "6억원 집을 사면 취득세가 얼마인가요?", a: "1주택·85㎡ 이하 기준 취득세 1%(600만원) + 지방교육세 0.1%(60만원) = 660만원입니다. 85㎡ 초과면 농어촌특별세가 추가됩니다." },
    { q: "조정대상지역 2주택이면 취득세율은?", a: "중과가 적용되어 8%입니다. 지방교육세 0.4%, 85㎡ 초과 시 농어촌특별세 0.6%가 더해집니다. 단 공시가 1억 이하 주택이나 일시적 2주택은 중과에서 제외됩니다." },
    { q: "증여받은 집의 취득세는요?", a: "일반적으로 시가표준액의 3.5%입니다. 다만 조정대상지역의 공시가 3억원 이상 주택을 증여받으면 12%로 중과됩니다(1주택자가 배우자·직계존비속에게 증여하는 경우는 제외)." },
    { q: "생애최초로 집을 사면 얼마나 감면되나요?", a: "12억원 이하 주택이면 취득세에서 최대 200만원까지 감면됩니다. 취득세가 200만원보다 적으면 전액 면제됩니다. 단 3년 내 매각·증여·임대 시 추징됩니다." },
    { q: "취득세 신고·납부 기한은?", a: "취득일(잔금일 또는 등기일 중 빠른 날)부터 60일 이내입니다." }
  ],
  sources: [
    { name: "위택스 — 지방세 미리계산(취득세)", url: "https://www.wetax.go.kr" },
    { name: "국가법령정보센터 — 지방세법 제11조·제13조의2", url: "https://www.law.go.kr/법령/지방세법" },
    { name: "국가법령정보센터 — 지방세특례제한법 제36조의3(생애최초 감면)", url: "https://www.law.go.kr/법령/지방세특례제한법" }
  ],
  appCategory: "FinanceApplication"
};
