"use strict";
/* prep.js — 블로그 글 링크(또는 slug)에서 쇼츠 제작용 '사실 브리핑' + 덱 스켈레톤 생성.
   사용: node scripts/shorts/prep.js <healthfortune 글 URL 또는 slug>
   출력: 제목·카테고리·H2/H3·본문(md) 브리핑 + /tmp/deck-<slug>.json 스켈레톤.
   ※ 이 브리핑을 보고 사람(또는 Claude)이 덱의 scenes/title/caption/comment를 채운 뒤
     build-short.js 로 렌더한다. (사실 날조 금지 — 본문 근거로만 작성) */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", "..");

function slugFromArg(a){
  a = String(a).trim();
  let m = a.match(/\/posts\/([^\/?#]+?)(?:\.html)?(?:[?#].*)?$/);
  if (m) return m[1];
  return a.replace(/^.*\//,"").replace(/\.html$/,"").replace(/[?#].*$/,"");
}

const arg = process.argv[2];
if (!arg){ console.error("사용: node scripts/shorts/prep.js <글 URL 또는 slug>"); process.exit(1); }
const slug = slugFromArg(arg);
const htmlPath = path.join(ROOT, "posts", slug + ".html");
if (!fs.existsSync(htmlPath)){
  console.error("로컬 글을 찾을 수 없습니다: posts/"+slug+".html");
  console.error("→ 저장소를 최신화했는지, slug가 맞는지 확인하세요.");
  process.exit(2);
}

const facts = JSON.parse(execFileSync("node",[path.join(ROOT,"scripts","extract-post.js"),slug],{encoding:"utf8"}));
const html = fs.readFileSync(htmlPath,"utf8");
const heads = [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)]
  .map(m=>m[1].replace(/<[^>]+>/g,"").trim()).filter(h=>h && !/^Q\d*\./.test(h) && !/관련/.test(h));

const theme = facts.category === "fortune" ? "fortune" : (["food","disease","info","diet","exercise"].includes(facts.category) ? "health" : "info");

console.log("════════════ 사실 브리핑 ════════════");
console.log("slug      :", slug);
console.log("제목      :", facts.title);
console.log("카테고리  :", facts.category, "→ theme:", theme);
console.log("설명(meta):", facts.description);
console.log("\n── 소제목(H2/H3) ──");
heads.forEach(h=>console.log("  •", h));
console.log("\n── 본문(markdown) ──\n"+(facts.bodyMd||"").slice(0,1800));

// 덱 스켈레톤
const deck = {
  slug, sourceUrl: "https://healthfortune.co.kr/posts/"+slug+".html", theme,
  title: "(여기에 후킹 제목)",
  scenes: [
    { bgQuery:"(영어 배경 검색어)", kicker:"(상단 칩)", title:["(훅 1줄)","(2줄)"], sub:"(부제)", big:"🔎" },
    { bgQuery:"", kicker:"", list:["(요점1)","(요점2)","(요점3)"] },
    { bgQuery:"", kicker:"", pairs:[["항목","설명"]] , foot:"(강조 박스)" },
    { bgQuery:"", kicker:"더 자세한 내용", title:["건강흐름에서","확인하세요"], url:"healthfortune.co.kr", big:"💙" }
  ],
  caption: "(영상 본문/설명란 — 본문 근거, 해시태그 포함)",
  comment: "(고정 댓글 — 팁/요령)"
};
const out = "/tmp/deck-"+slug+".json";
fs.writeFileSync(out, JSON.stringify(deck,null,2));
console.log("\n덱 스켈레톤 저장:", out);
console.log("→ 채운 뒤:  PIXABAY_API_KEY=... node scripts/shorts/build-short.js "+out);
