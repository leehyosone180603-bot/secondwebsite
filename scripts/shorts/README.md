# 쇼츠 자동 생성 (네이버 클립용 세로 영상)

블로그 글 링크 하나로 **① 후킹 제목 ② 영상(1080×1920) ③ 본문(설명란) ④ 고정 댓글**을 만드는 파이프라인.

## 흐름

```
블로그 글 링크(또는 slug)
   │  prep.js : 글에서 사실(제목·소제목·본문) 브리핑 + 덱 스켈레톤 생성
   ▼
deck-<slug>.json  ← 제목/장면/본문/댓글/배경검색어를 채움 (본문 근거, 날조 금지)
   │  build-short.js : 배경사진(픽사베이) 자동수집 → 렌더 → ffmpeg 합성
   ▼
<slug>.mp4  +  <slug>.caption.txt (제목·본문·댓글)
```

## 사용법

```bash
# 0) 최신화
cd /home/user/secondwebsite && git fetch origin <브랜치> && git checkout ...

# 1) 글 브리핑 + 덱 스켈레톤
node scripts/shorts/prep.js "https://healthfortune.co.kr/posts/<slug>.html"
#   → 콘솔에 제목·소제목·본문, /tmp/deck-<slug>.json 생성

# 2) 덱 채우기
#   deck의 title / scenes[] / caption / comment / 각 scene.bgQuery 를 글 내용대로 작성
#   (※ 사실·수치는 반드시 본문 근거. 운세는 '재미용' 면책 유지)

# 3) 렌더
PIXABAY_API_KEY=<키> node scripts/shorts/build-short.js /tmp/deck-<slug>.json
#   → /tmp/short-<slug>/<slug>.mp4 와 <slug>.caption.txt
```

## deck.json 스키마

```jsonc
{
  "slug": "stroke-warning",                       // 출력 파일명
  "sourceUrl": "https://healthfortune.co.kr/...",  // 근거 글(기록용)
  "theme": "health" | "fortune" | "info",          // 색감 팔레트 + 상단 면책 문구
  "title": "후킹 제목 (네이버 클립 제목란)",
  "scenes": [                                      // 4~6장면 권장
    {
      "bgQuery": "senior woman winter window",     // 픽사베이 영어 검색어(사람·사물·일상 장면)
      "dur": 3.2,                                  // 초(생략 시 자동)
      "accent": "#f43f5e",                         // 생략 시 theme 팔레트 자동
      "kicker": "상단 칩",
      "title": ["큰 제목 1줄", "2줄"],             // 배열=줄바꿈
      "titleSize": 92,                             // 제목이 길면 축소
      "sub": "부제",
      "big": "🧠",                                 // 큰 이모지(선택)
      "list": ["요점1", "요점2", "요점3"],         // 또는
      "pairs": [["항목", "설명"]],                 // 또는
      "foot": "강조 박스",
      "stat": "4.5시간", "statsub": "설명",         // 숫자 강조형
      "url": "healthfortune.co.kr"                 // URL 박스
    }
  ],
  "caption": "영상 본문(설명란) 전체 — 해시태그 포함",
  "comment": "고정 댓글 전체 — 팁/요령"
}
```

장면은 `title`(+`sub`/`big`/`url`), `list`, `pairs`(+`foot`), `stat`(+`statsub`) 중 조합해 구성.
배경 없는 장면은 `bgQuery` 생략 → theme 색 그라데이션.

## 필요 환경
- `playwright`(크로미움), `ffmpeg`, `Noto Sans KR` 폰트, `scripts/pixabay-fetch.js`
- 배경사진: `PIXABAY_API_KEY` 환경변수

## 원칙
- **사실·수치 날조 금지** — 모든 내용은 원글 근거. 운세는 '재미로 보는 전통 풍속' 면책 유지.
- 음악은 넣지 않음(무음). 네이버 클립 편집기에서 저작권 안전한 배경음 추가.
- `build-short.js`는 각 검색어의 첫 사진을 자동 사용. 사진을 고르고 싶으면
  `scripts/pixabay-fetch.js`로 여러 장 받아 눈으로 고른 뒤 `bg/s<i>/pixabay-1.jpg`를 교체.
