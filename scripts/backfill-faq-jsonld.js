"use strict";
/* backfill-faq-jsonld.js — 기존 posts/*.html 중 FAQ 섹션이 있는데 FAQPage 구조화 데이터가 없는 글에 FAQPage JSON-LD를 주입.
   렌더된 HTML에서 <h2>자주 묻는 질문</h2> 이후의 <h3>질문</h3><p>답변</p> (또는 <p><strong>Q..</strong></p><p>답변</p>) 쌍을 추출한다.
   멱등: 이미 FAQPage가 있으면 건너뜀. */
const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "posts");

function decode(s) {
  return s.replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&middot;/g, "·").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
function stripQ(s) { return decode(s).replace(/^Q\s*\d*\s*[\.\:]?\s*/i, "").trim(); }

function extractFaq(html) {
  const h2 = html.search(/<h2[^>]*>[^<]*(?:자주 묻는 질문|자주하는 질문|FAQ)[^<]*<\/h2>/i);
  if (h2 === -1) return [];
  let rest = html.slice(h2);
  // FAQ 블록 끝: 다음 h2, disclaimer, 또는 article__nav/본문 종료
  const endIdx = Math.min(...[
    rest.slice(1).search(/<h2[^>]*>/),
    rest.search(/<p class="disclaimer"/),
    rest.search(/<div class="article__nav"/),
    rest.search(/<\/article>/)
  ].map(x => x === -1 ? Infinity : (x === rest.slice(1).search(/<h2[^>]*>/) ? x + 1 : x)));
  if (endIdx !== Infinity) rest = rest.slice(0, endIdx);
  const qa = [];
  // 패턴 A: <h3>질문</h3> ... <p>답변</p>
  const reA = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g;
  let m;
  while ((m = reA.exec(rest))) {
    const q = stripQ(m[1]); const a = decode(m[2]);
    if (q && a) qa.push({ q, a });
  }
  if (qa.length >= 2) return qa.slice(0, 10);
  // 패턴 B: <p><strong>Q? </strong></p><p>답변</p> 또는 <p><strong>Q.</strong> 질문</p> 다음 <p>답변</p>
  const reB = /<p[^>]*>\s*<strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/p>\s*<p[^>]*>([\s\S]*?)<\/p>/g;
  const qb = [];
  while ((m = reB.exec(rest))) {
    const head = stripQ(m[1] + " " + m[2]);
    if (!/[?？]$/.test(head)) continue;
    const a = decode(m[3]);
    if (head && a) qb.push({ q: head, a });
  }
  return qb.length >= 2 ? qb.slice(0, 10) : [];
}

let changed = 0, skipExisting = 0, noFaq = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith(".html")) continue;
  const fp = path.join(DIR, f);
  const html = fs.readFileSync(fp, "utf8");
  if (/"FAQPage"/.test(html)) { skipExisting++; continue; }
  const faq = extractFaq(html);
  if (faq.length < 2) { noFaq++; continue; }
  const ld = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faq.map(x => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) };
  const block = `  <script type="application/ld+json">\n  ${JSON.stringify(ld, null, 2).split("\n").join("\n  ")}\n  </script>\n`;
  // 첫 ld+json(Article) 스크립트 뒤에 주입
  const anchor = html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n/);
  if (!anchor) { continue; }
  const out = html.replace(anchor[0], anchor[0] + block);
  // JSON 유효성 자가검증
  try { JSON.parse(JSON.stringify(ld)); } catch (e) { continue; }
  fs.writeFileSync(fp, out);
  changed++;
}
console.log(`FAQPage 백필: 주입 ${changed} / 이미있음 ${skipExisting} / FAQ없음 ${noFaq}`);
