"use strict";
/* ============================================================
   build-short.js — 네이버 클립용 세로 쇼츠 자동 생성 엔진
   ------------------------------------------------------------
   하나의 deck.json(제목·장면·본문·댓글·배경검색어)을 받아
   ① 배경사진(픽사베이) 자동 수집  ② 장면 프레임 렌더(1080×1920)
   ③ ffmpeg 크로스페이드 합성 → <slug>.mp4
   ④ 제목+본문+댓글 → <slug>.caption.txt
   를 자동으로 만든다.

   사용:
     PIXABAY_API_KEY=... node scripts/shorts/build-short.js <deck.json> [outDir]

   필요: playwright(크로미움), ffmpeg, Noto Sans KR 폰트, scripts/pixabay-fetch.js

   deck.json 스키마는 scripts/shorts/README.md 참고.
   ============================================================ */
const fs = require("fs");
const path = require("path");
const { execFileSync, execSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..");
const W = 1080, H = 1920, FPS = 30, XF = 0.4;

const THEMES = {
  health:  { srcNote: "건강 정보 · 의학적 진단 아님",      accents: ["#f43f5e","#fb923c","#22d3ee","#38bdf8","#34d399","#a78bfa"] },
  fortune: { srcNote: "전통 풍속 기반 재미용 · 미신",       accents: ["#fbbf24","#f59e0b","#a78bfa","#34d399","#fb7185","#fbbf24"] },
  info:    { srcNote: "참고용 정보",                        accents: ["#38bdf8","#34d399","#fbbf24","#a78bfa","#fb7185","#22d3ee"] },
};

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function sh(cmd){ execSync(cmd,{stdio:"pipe"}); }

function bgDataUri(file){
  try { return "data:image/jpeg;base64," + fs.readFileSync(file).toString("base64"); }
  catch(e){ return null; }
}
function pngDataUri(file){
  try { return "data:image/png;base64," + fs.readFileSync(file).toString("base64"); }
  catch(e){ return null; }
}

function sceneHTML(s, idx, total, srcNote){
  const dots = Array.from({length: total},(_,i)=>`<span class="dot ${i===idx?'on':''}"></span>`).join("");
  const bg = s._bg ? bgDataUri(s._bg) : null;
  const accent = s.accent;
  let center = "";
  if (s.big) center += `<div class="emoji">${s.big}</div>`;
  if (s.bok) { const bi = pngDataUri(path.join(ROOT,"assets","img","bokjumeoni.png")); if (bi) center += `<img class="bok" src="${bi}" alt="복주머니">`; }
  if (s.title) center += `<h1${s.titleSize?` style="font-size:${s.titleSize}px"`:""}>${(Array.isArray(s.title)?s.title:[s.title]).map(esc).join("<br>")}</h1>`;
  if (s.stat) center += `<div class="stat"><span class="num">${esc(s.stat)}</span><span class="statsub">${esc(s.statsub||"")}</span></div>`;
  if (s.sub) center += `<p class="sub">${esc(s.sub)}</p>`;
  if (s.url) center += `<div class="url">${esc(s.url)}</div>`;
  if (s.pairs){
    center += `<div class="pairs">`+s.pairs.map(p=>`<div class="pair"><span class="pk">${esc(p[0])}</span><span class="pv">${esc(p[1])}</span></div>`).join("")+`</div>`;
    if (s.foot) center += `<div class="foot">${esc(s.foot)}</div>`;
  } else if (s.list){
    center += `<ul class="list">`+s.list.map(x=>`<li>${esc(x)}</li>`).join("")+`</ul>`;
  }
  const bgLayer = bg
    ? `background:linear-gradient(180deg,rgba(8,11,18,.78) 0%,rgba(8,11,18,.46) 32%,rgba(8,11,18,.52) 62%,rgba(8,11,18,.88) 100%),radial-gradient(130% 80% at 50% 36%,transparent 30%,rgba(8,11,18,.55) 100%),url("${bg}");background-size:cover,cover,cover;background-position:center,center,center;`
    : `background:radial-gradient(1200px 1200px at 50% -10%,${accent}22,transparent 60%),linear-gradient(160deg,#0b1220 0%,#111c33 55%,#0b1220 100%);`;
  return `<!doctype html><html><head><meta charset="utf8"><style>
  *{margin:0;padding:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
  body{font-family:'Noto Sans KR',sans-serif;color:#fff;position:relative;${bgLayer}}
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:150px 90px 180px}
  .kicker{display:inline-block;align-self:flex-start;background:${accent};color:#0b1220;font-weight:800;font-size:40px;line-height:1;padding:20px 34px;border-radius:999px;letter-spacing:-1px;box-shadow:0 10px 34px rgba(0,0,0,.5)}
  .center{flex:1;display:flex;flex-direction:column;justify-content:center;gap:40px}
  .emoji{font-size:180px;line-height:1;text-align:left;filter:drop-shadow(0 8px 24px rgba(0,0,0,.6))}
  .bok{width:560px;height:auto;align-self:center;margin:4px auto 10px;filter:drop-shadow(0 16px 46px rgba(0,0,0,.7))}
  body.bokscene .center{text-align:center;align-items:center}
  body.bokscene .kicker{align-self:center}
  body.bokscene h1{letter-spacing:-2px}
  h1{font-weight:900;font-size:118px;line-height:1.12;letter-spacing:-3px;text-shadow:0 6px 30px rgba(0,0,0,.85),0 2px 8px rgba(0,0,0,.9)}
  .sub{font-size:58px;font-weight:700;color:#f1f5f9;letter-spacing:-1.5px;line-height:1.35;text-shadow:0 3px 18px rgba(0,0,0,.9)}
  .url{font-size:60px;font-weight:900;color:#fff;letter-spacing:-1px;background:${accent};border-radius:26px;padding:28px 40px;align-self:flex-start;box-shadow:0 10px 34px rgba(0,0,0,.5)}
  .stat{display:flex;flex-direction:column;gap:8px}.stat .num{font-size:170px;font-weight:900;color:${accent};letter-spacing:-5px;line-height:1;text-shadow:0 6px 30px rgba(0,0,0,.8)}
  .stat .statsub{font-size:48px;font-weight:700;color:#f1f5f9;letter-spacing:-1px;text-shadow:0 2px 12px rgba(0,0,0,.9)}
  .list{list-style:none;display:flex;flex-direction:column;gap:28px}
  .list li{font-size:58px;font-weight:700;line-height:1.3;letter-spacing:-1.5px;background:rgba(10,14,22,.62);border-left:12px solid ${accent};border-radius:20px;padding:30px 36px;backdrop-filter:blur(6px);box-shadow:0 8px 28px rgba(0,0,0,.4)}
  .pairs{display:flex;flex-direction:column;gap:24px}
  .pair{display:flex;align-items:center;gap:30px;background:rgba(10,14,22,.62);border-radius:24px;padding:26px 34px;backdrop-filter:blur(6px);box-shadow:0 8px 28px rgba(0,0,0,.4)}
  .pair .pk{flex:0 0 150px;font-size:66px;font-weight:900;color:${accent};letter-spacing:-2px;text-shadow:0 2px 10px rgba(0,0,0,.6)}
  .pair .pv{font-size:46px;font-weight:600;color:#f1f5f9;line-height:1.28;letter-spacing:-1.5px}
  .foot{margin-top:12px;font-size:56px;font-weight:900;color:#fff;background:${accent};border-radius:22px;padding:30px 36px;text-align:center;letter-spacing:-1.5px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
  .brand{position:absolute;left:90px;bottom:80px;font-size:40px;font-weight:800;color:#e2e8f0;letter-spacing:-1px;text-shadow:0 2px 12px rgba(0,0,0,.9)}.brand b{color:#fff}
  .dots{position:absolute;right:90px;bottom:84px;display:flex;gap:16px}.dot{width:20px;height:20px;border-radius:50%;background:#ffffff55}.dot.on{background:${accent};width:52px;border-radius:12px}
  .src{position:absolute;left:90px;top:84px;font-size:34px;color:#e2e8f0;font-weight:600;text-shadow:0 2px 10px rgba(0,0,0,.9)}
  </style></head><body class="${s.bok?'bokscene':''}">
  <div class="src">${esc(s.srcNote||srcNote)}</div>
  <div class="wrap"><span class="kicker">${esc(s.kicker||"")}</span><div class="center">${center}</div></div>
  <div class="brand"><b>건강흐름</b> healthfortune.co.kr</div>
  <div class="dots">${dots}</div></body></html>`;
}

async function renderFrames(scenes, srcNote, framesDir){
  const { chromium } = require("playwright");
  fs.mkdirSync(framesDir,{recursive:true});
  const browser = await chromium.launch({args:["--no-sandbox","--force-color-profile=srgb"]});
  const page = await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
  for (let i=0;i<scenes.length;i++){
    await page.setContent(sceneHTML(scenes[i],i,scenes.length,srcNote),{waitUntil:"networkidle"});
    await page.waitForTimeout(120);
    await page.screenshot({path:path.join(framesDir,`scene${String(i).padStart(2,"0")}.png`)});
    console.log("  frame",i,scenes[i]._bg?("bg:"+path.basename(scenes[i]._bg)):"no-bg");
  }
  await browser.close();
}

function fetchBg(query, outDir){
  const key = process.env.PIXABAY_API_KEY;
  if (!key || !query) return null;
  try {
    execFileSync("node",[path.join(ROOT,"scripts","pixabay-fetch.js"),query,"3",outDir],{stdio:"pipe",env:process.env});
    const first = path.join(outDir,"pixabay-1.jpg");
    return fs.existsSync(first) ? first : null;
  } catch(e){ return null; }
}

function assemble(scenes, framesDir, workDir, outMp4){
  // per-scene clips
  scenes.forEach((s,i)=>{
    const n=String(i).padStart(2,"0");
    const dur = s.dur || 3.2;
    sh(`ffmpeg -y -loop 1 -i ${framesDir}/scene${n}.png -t ${dur} -r ${FPS} -vf "scale=${W}:${H},format=yuv420p" -c:v libx264 -preset medium -crf 18 ${workDir}/clip${n}.mp4`);
  });
  const inputs = scenes.map((_,i)=>`-i ${workDir}/clip${String(i).padStart(2,"0")}.mp4`).join(" ");
  if (scenes.length===1){ fs.copyFileSync(`${workDir}/clip00.mp4`, outMp4); return; }
  let acc=0,cur="0:v",f=[];
  for (let i=1;i<scenes.length;i++){
    acc += (scenes[i-1].dur||3.2) - XF;
    const out = (i===scenes.length-1)?"vout":`v${i}`;
    f.push(`[${cur}][${i}:v]xfade=transition=fade:duration=${XF}:offset=${acc.toFixed(3)}[${out}]`);
    cur=out;
  }
  sh(`ffmpeg -y ${inputs} -filter_complex "${f.join(";")}" -map "[vout]" -r ${FPS} -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -movflags +faststart ${outMp4}`);
}

async function main(){
  const deckPath = process.argv[2];
  if (!deckPath){ console.error("사용: PIXABAY_API_KEY=... node scripts/shorts/build-short.js <deck.json> [outDir]"); process.exit(1); }
  const deck = JSON.parse(fs.readFileSync(deckPath,"utf8"));
  const slug = deck.slug || "short";
  const theme = THEMES[deck.theme] || THEMES.info;
  const workDir = process.argv[3] || path.join("/tmp", "short-"+slug);
  const framesDir = path.join(workDir,"frames");
  const bgRoot = path.join(workDir,"bg");
  fs.mkdirSync(bgRoot,{recursive:true});

  // 1) 장면 기본값 채우기 + 배경사진 수집
  const scenes = deck.scenes.map((s,i)=>{
    const sc = Object.assign({}, s);
    if (!sc.accent) sc.accent = theme.accents[i % theme.accents.length];
    if (!sc.dur) sc.dur = sc.list ? 3.8 : (sc.pairs ? 4.2 : 3.2);
    if (sc.bgQuery){
      console.log(`[bg] scene${i}: "${sc.bgQuery}"`);
      sc._bg = fetchBg(sc.bgQuery, path.join(bgRoot, "s"+i));
      if (!sc._bg) console.log(`     (배경 없음 — 그라데이션 사용)`);
    }
    return sc;
  });

  // 2) 렌더
  console.log("[render] frames...");
  await renderFrames(scenes, theme.srcNote, framesDir);

  // 3) 합성
  console.log("[ffmpeg] assemble...");
  const outMp4 = path.join(workDir, slug+".mp4");
  assemble(scenes, framesDir, workDir, outMp4);

  // 4) 제목·본문·댓글 txt
  const capPath = path.join(workDir, slug+".caption.txt");
  const txt =
`━━━━━━━━━━━━━━━━━━━━━━━━
🎬 영상 제목(후킹)
━━━━━━━━━━━━━━━━━━━━━━━━
${deck.title||""}

━━━━━━━━━━━━━━━━━━━━━━━━
📺 영상 본문(설명란)
━━━━━━━━━━━━━━━━━━━━━━━━
${deck.caption||""}

━━━━━━━━━━━━━━━━━━━━━━━━
💬 고정 댓글
━━━━━━━━━━━━━━━━━━━━━━━━
${deck.comment||""}
`;
  fs.writeFileSync(capPath, txt);

  const dur = scenes.reduce((a,s)=>a+s.dur,0) - XF*(scenes.length-1);
  console.log("\n✅ 완료");
  console.log("  제목:", deck.title||"(없음)");
  console.log("  영상:", outMp4, `(${dur.toFixed(1)}초, ${scenes.length}장면)`);
  console.log("  본문·댓글:", capPath);
  console.log("  출처:", deck.sourceUrl||"(없음)");
}

main().catch(e=>{ console.error("실패:", e.message); process.exit(1); });
