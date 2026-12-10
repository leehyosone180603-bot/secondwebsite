"use strict";
/* pick.js — 쇼츠로 만들 '다음 소재 글'을 자동 선별.
   최근 발행글 중 영상화 좋은 카테고리에서, 아직 안 만든(made.json) 글을 N개 고른다.
   사용: node scripts/shorts/pick.js [N]   → slug 목록(줄바꿈)만 stdout 출력. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");

const N = parseInt(process.argv[2] || "3", 10);
const OK = ["fortune"]; // ★운세만 고정 (건강 등 포함하려면 ["info","food","disease","diet","exercise","fortune"])

// made 레지스트리
const madePath = path.join(__dirname, "output", "made.json");
let made = { slugs: [] };
try { made = JSON.parse(fs.readFileSync(madePath, "utf8")); } catch (e) {}
const done = new Set(made.slugs || []);

// posts.js 로드(window 샌드박스)
const code = fs.readFileSync(path.join(ROOT, "js", "posts.js"), "utf8");
const sandbox = { window: {} }; vm.createContext(sandbox); vm.runInContext(code, sandbox);
const POSTS = sandbox.window.POSTS || [];

function slugOf(p) {
  if (p.url) { const m = String(p.url).match(/\/posts\/([^\/?#]+?)(?:\.html)?$/); if (m) return m[1]; }
  return p.id || "";
}

// 최신순(배열 앞이 최신이라고 가정하되 date로 안정 정렬) → 적합 카테고리 → 미제작 → 실제 html 존재
const cand = POSTS
  .filter(p => OK.includes(p.category) && p.public !== false)
  .map(p => ({ slug: slugOf(p), date: p.date || "", title: p.title, cat: p.category }))
  .filter(p => p.slug && !done.has(p.slug))
  .filter(p => fs.existsSync(path.join(ROOT, "posts", p.slug + ".html")))
  .sort((a, b) => (b.date < a.date ? -1 : b.date > a.date ? 1 : 0));

// 같은 시리즈(띠 운세 등) 연속 방지: 카테고리 라운드로빈으로 다양화
const picked = [];
const seenCat = {};
for (const c of cand) {
  if (picked.length >= N) break;
  // 한 번에 같은 카테고리 과다 선택 방지(최대 2)
  seenCat[c.cat] = (seenCat[c.cat] || 0);
  if (seenCat[c.cat] >= 2 && cand.length > N) continue;
  seenCat[c.cat]++;
  picked.push(c.slug);
}
// 부족하면 카테고리 제한 없이 채움
if (picked.length < N) {
  for (const c of cand) { if (picked.length >= N) break; if (!picked.includes(c.slug)) picked.push(c.slug); }
}

picked.forEach(s => console.log(s));
