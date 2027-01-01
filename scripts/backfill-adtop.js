#!/usr/bin/env node
/* 오래된 글 중 본문광고가 AD_MID 1개뿐인 글에 AD_TOP(2번째 H2 앞) 인아티클 광고를 1개 추가.
   현재 공장(factory-publish)과 동일한 배치. data-ad-slot="3265568294"(AD_TOP)가 이미
   정적 HTML에 있으면 건너뛴다. 2번째 <h2> 앞에 삽입. 2번째 h2가 없으면 건너뜀.
   사용: node scripts/backfill-adtop.js [--apply]  (기본: 드라이런)  */
const fs = require("fs");
const path = require("path");

const AD_TOP = "3265568294", AD_MID = "1082258087";
const AD_UNIT =
  '        <div class="ad-container" aria-label="광고" style="text-align:center;margin:20px 0"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-7143828779500885" data-ad-slot="' +
  AD_TOP +
  '" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';

const apply = process.argv.includes("--apply");
const dir = path.join(__dirname, "..", "posts");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "_template.html");

let changed = 0, skipNoMid = 0, skipHasTop = 0, skipFewH2 = 0;
const sample = [];
for (const f of files) {
  const p = path.join(dir, f);
  let s = fs.readFileSync(p, "utf8");
  if (!s.includes('data-ad-slot="' + AD_MID + '"')) { skipNoMid++; continue; }
  if (s.includes('data-ad-slot="' + AD_TOP + '"')) { skipHasTop++; continue; }
  // 본문 <h2> 위치(정적 HTML). nav/header엔 h2 없음.
  const h2re = /^[ \t]*<h2[ >]/gm;
  const idxs = [];
  let m;
  while ((m = h2re.exec(s)) !== null) idxs.push(m.index);
  if (idxs.length < 2) { skipFewH2++; continue; }
  const insertAt = idxs[1]; // 2번째 h2 시작
  const out = s.slice(0, insertAt) + AD_UNIT + "\n" + s.slice(insertAt);
  if (sample.length < 3) sample.push({ f, before: s.slice(Math.max(0, insertAt - 80), insertAt + 120) });
  if (apply) fs.writeFileSync(p, out);
  changed++;
}
console.log(JSON.stringify({ apply, changed, skipHasTop, skipNoMid, skipFewH2, total: files.length }, null, 0));
if (!apply) sample.forEach((x) => console.log("\n--- " + x.f + " (삽입지점 주변) ---\n" + x.before));
