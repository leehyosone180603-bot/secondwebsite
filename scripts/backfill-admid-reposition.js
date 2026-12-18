"use strict";
/* 일회성 백필: AD_MID(1082258087)를 본문 끝(죽은 자리) → 중간 H2 앞으로 이동.
   멱등: 이미 마지막 H2보다 앞(중간)에 있으면 건너뜀. */
const fs = require("fs");
const path = require("path");
const AD_MID = '1082258087';
const dir = path.join(__dirname, "..", "posts");
let moved = 0, skipped = 0, noMid = 0, short = 0;
const movedList = [];

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".html")) continue;
  const fp = path.join(dir, f);
  let html = fs.readFileSync(fp, "utf8");
  const lines = html.split("\n");

  const midIdx = lines.findIndex(l => l.includes('data-ad-slot="' + AD_MID + '"'));
  if (midIdx < 0) { noMid++; continue; }

  const navIdx = lines.findIndex(l => l.includes("article__nav"));
  const h2Idx = [];
  lines.forEach((l, i) => { if (/^\s*<h2[ >]/.test(l) && (navIdx < 0 || i < navIdx)) h2Idx.push(i); });
  if (h2Idx.length < 3) { short++; continue; }

  const lastH2 = h2Idx[h2Idx.length - 1];
  if (midIdx < lastH2) { skipped++; continue; } // 이미 중간에 있음

  // 목표 순번(1-based): 약 60% 지점, AD_TOP(2번째) 중복 방지, 마지막 H2 제외
  let T = Math.min(h2Idx.length - 1, Math.ceil(h2Idx.length * 0.6));
  if (T === 2) T = 3;
  if (T < 1) T = 1;
  const targetLineIdx = h2Idx[T - 1];

  const adLine = lines[midIdx];
  lines.splice(midIdx, 1);           // 끝에서 제거 (midIdx > targetLineIdx 이므로 target 영향 없음)
  lines.splice(targetLineIdx, 0, adLine); // 목표 H2 앞에 삽입

  fs.writeFileSync(fp, lines.join("\n"));
  moved++; movedList.push(f + " (H2 " + T + "/" + h2Idx.length + ")");
}

console.log("이동:", moved, "| 이미중간(skip):", skipped, "| H2<3(skip):", short, "| AD_MID없음:", noMid);
if (movedList.length) console.log(movedList.slice(0, 8).join("\n") + (movedList.length > 8 ? "\n..." : ""));
