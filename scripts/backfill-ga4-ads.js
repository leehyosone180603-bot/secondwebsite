"use strict";
/* 일회성 백필: 기존 글에 GA4(gtag) 전 사이트 삽입 + 광고슬롯 없는 KO 글에 인아티클 광고 1개 추가.
   멱등(이미 있으면 건너뜀). 사용: node scripts/backfill-ga4-ads.js [--dry] */
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const DRY = process.argv.includes("--dry");

const GTAG = `  <!-- Google tag (gtag.js) - GA4 -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-JMGXSV1PJ2"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-JMGXSV1PJ2');
  </script>
`;
const AD_MID = "1082258087";
const AD_UNIT = '      <div class="ad-container" aria-label="광고" style="text-align:center;margin:20px 0"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-7143828779500885" data-ad-slot="' + AD_MID + '" data-ad-format="auto" data-full-width-responsive="true"></ins></div>\n';
const PUSH = '  <script>try{(adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}</script>\n';

function listHtml(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".html") && f !== "_template.html").map(f => path.join(dir, f)) : [];
}
const koFiles = listHtml(path.join(ROOT, "posts"));
const jaFiles = listHtml(path.join(ROOT, "ja", "posts"));

let gaAdded = 0, adAdded = 0, pushAdded = 0, skippedGa = 0;
function processFile(fp, isKo) {
  let s = fs.readFileSync(fp, "utf8");
  let changed = false;
  // 1) GA4 gtag — 없으면 </head> 앞에 삽입
  if (!/googletagmanager\.com\/gtag\/js\?id=G-JMGXSV1PJ2/.test(s)) {
    if (s.includes("</head>")) { s = s.replace("</head>", GTAG + "</head>"); gaAdded++; changed = true; }
  } else skippedGa++;
  // 2) KO: data-ad-slot 없으면 nav 앞에 광고 1개 + </body> 앞 push 1개
  if (isKo && !/data-ad-slot=/.test(s)) {
    const navRe = /(      <div class="article__nav">)/;
    if (navRe.test(s)) { s = s.replace(navRe, AD_UNIT + "$1"); adAdded++; changed = true; }
    else if (s.includes("</article>")) { s = s.replace("</article>", AD_UNIT + "    </article>"); adAdded++; changed = true; }
    // push: adsbygoogle 로더는 있는데 push가 없을 때만
    if (!/adsbygoogle\s*=\s*window\.adsbygoogle/.test(s) && s.includes("</body>")) {
      s = s.replace("</body>", PUSH + "</body>"); pushAdded++; changed = true;
    }
  }
  if (changed && !DRY) fs.writeFileSync(fp, s);
  return changed;
}

koFiles.forEach(f => processFile(f, true));
jaFiles.forEach(f => processFile(f, false));

console.log((DRY ? "[DRY-RUN] " : "[APPLIED] ") +
  `KO ${koFiles.length} + JA ${jaFiles.length}편 | GA4 추가 ${gaAdded} (이미있음 ${skippedGa}) | KO광고 추가 ${adAdded} | push 추가 ${pushAdded}`);
