"use strict";
/* 다음(Daum) 검색 노출 점검 — 광고 제외, 그 도메인이 '실제(오가닉) 결과'로
   첫 화면에 보이는지 판별한다.
   판별 방식(코드 블랙리스트에 의존하지 않음):
   - 광고 리다이렉트(ka.ds.kakao.com, business.kakao.com 등)를 뺀 상태에서,
     결과 링크(href)에 그 도메인으로 '직접' 연결되는 앵커가 있으면 노출로 본다.
     예) https://humanatlas.tistory.com/... 로 바로 가는 링크.
   - 보조 신호로 '블로그 검색 더보기' 섹션 존재도 노출로 인정.
   ※ 과거엔 displayInfo.SER 코드가 0NL(파워링크)만 아니면 오가닉으로 쳤는데,
     0LL(프리미엄링크)·SPN 등 다른 광고/비(非)오가닉 컬렉션까지 노출로
     오탐했다. (예: 'humanatlas'를 광고키워드로 산 CPC 광고가 떠서 오탐)
     그래서 'SER 코드'가 아니라 '도메인 직접 링크 등장'으로 판별한다.
   SER 코드/광고수는 참고용으로만 함께 출력한다.
   사용: node scripts/daum-expose-check.js <도메인1> <도메인2> ...  (없으면 기본 5개)
   출력: JSON 배열 [{domain, exposed, organicAnchors, blogMore, organicCodes, adCount, noResult, checkedAt}]
   네트워크: curl 사용(프록시 경유). node https 는 프록시 미경유라 금지. */
const { execFileSync } = require("child_process");

const DEFAULTS = [
  "view03192.tistory.com",
  "bodysentence.tistory.com",
  "humanatlas.tistory.com",
  "bodydictionary.tistory.com",
  "medicalpage.tistory.com",
];
const domains = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULTS;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
// 알려진 광고 컬렉션 코드(참고용 adCount 집계) — 0NL 파워링크, 0LL 프리미엄링크
const AD_CODES = new Set(["0NL", "0LL"]);
// 광고/추적 리다이렉트 호스트: 이 호스트를 거치는 링크는 오가닉으로 치지 않는다.
const AD_HOST = /ka\.ds\.kakao\.com|business\.kakao\.com|dable|adfit|realclick|adsystem|doubleclick/i;

function fetchSearch(q) {
  const url = "https://search.daum.net/search?q=" + encodeURIComponent(q);
  return execFileSync("curl", ["-sSL", "-A", UA, "--max-time", "35", url], {
    encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
}

function judge(domain) {
  let html;
  try { html = fetchSearch(domain); }
  catch (e) { return { domain, exposed: null, organicAnchors: 0, blogMore: false, organicCodes: [], adCount: 0, noResult: false, error: String(e && e.message || e), checkedAt: Date.now() }; }
  const noResult = /에 대한 검색결과가 없|와 일치하는 검색 결과가 없/.test(html);
  // 참고용 SER 코드/광고수
  let ser = [];
  const m = html.match(/var displayInfo = (\{[\s\S]*?\});/);
  if (m) { try { const di = JSON.parse(m[1]); if (Array.isArray(di.SER)) ser = di.SER; } catch (e) {} }
  const adCount = ser.filter(x => AD_CODES.has(x.code)).reduce((s, x) => s + (x.doc_count || 0), 0);
  const nonAdCodes = ser.filter(x => (x.doc_count || 0) > 0 && !AD_CODES.has(x.code)).map(x => x.code + ":" + x.doc_count);
  // 핵심 판별: 그 도메인으로 직접 연결되는 '광고 아닌' 앵커가 있는가
  const esc = domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const reDirect = new RegExp("^https?://([^/]*\\.)?" + esc + "([/?#]|$)", "i");
  const anchors = [...html.matchAll(/href="([^"]+)"/g)].map(x => x[1]);
  const organicAnchors = anchors.filter(u => reDirect.test(u) && !AD_HOST.test(u)).length;
  // 보조 신호: '블로그 검색 더보기' 섹션
  const txt = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");
  const blogMore = /블로그 검색 더보기/.test(txt);
  const exposed = organicAnchors > 0 || blogMore;
  return {
    domain, exposed, organicAnchors, blogMore,
    organicCodes: nonAdCodes, adCount, noResult, checkedAt: Date.now(),
  };
}

const out = domains.map(judge);
console.log(JSON.stringify(out));
