# seungjinchoi-05.github.io

최승진 포트폴리오 — GitHub Pages(`main` 브랜치 루트)로 배포되는 정적 사이트입니다. 빌드 단계가 없습니다.

| 경로 | 내용 | 피그마 |
|---|---|---|
| `/` | 포트폴리오 홈 (조리개 스플래시·표지·About·Work(GRID/LIST)·Contact) | 최종 `310:6590` · WORK LIST `328:1187` |
| `/starbucks/` | Starbucks 프로젝트 상세 소개 + `View Project ↗` | 「Starbucks Project_최종」 `247:1785` |
| `/starbucks/project/` | Starbucks UI/UX Renewal 웹 퍼블리싱 (HTML/CSS, 개별 요소) | `395:3871` |
| `/annyeong-weg/` | Annyeong Weg 웹 쇼잉 | 콘텐츠 `74:929` |
| `/shape-color/` | 형태와 컬러풀 배색 상세 (호버 변형·0.8초 포스터 전환) | 「Frame 91」 `250:2357` |
| `/realism/` | 실사의 위력 상세 (컨셉 원 호버·Inter 호버·포스터 클릭 전환) | 「Frame 92」 `250:2772` |

외부 웹 쇼잉: 말모이 → https://leeyoujoungg.github.io/Malmoi/ · nexTree → https://nextree.framer.website/

## 프로젝트 웹 쇼잉 추가하기
1. `프로젝트명/` 폴더를 만들고 `starbucks/index.html`을 복사해 제목·설명·이미지 목록을 바꿉니다.
   좌측 상단 `SEUNGJIN` 링크(`https://seungjinchoi-05.github.io/`)는 그대로 둡니다.
2. 홈 `index.html`의 WORK에서 해당 프로젝트를 링크로 바꿉니다. GRID 카드와 LIST 행 두 곳 모두:
   `<div class="card is-soon" …>` → `<a class="card" href="프로젝트명/" target="_blank" rel="noopener">`,
   `<div class="row is-soon" …>` → `<a class="row" href="…" target="_blank" rel="noopener">` (닫는 태그도 `</a>`, `준비 중` 표시는 삭제).

## 구조
- `assets/site.css` — 공통 토큰과 GNB (홈·웹 쇼잉 공용)
- `assets/showcase.css` — 웹 쇼잉 페이지 레이아웃
- `assets/detail.css`·`assets/detail.js` — 프로젝트 상세(`shape-color/`, `realism/`) 공통: 1920 좌표 배치(`.at` + `--x/--y/--w`), 1200px 미만 세로 흐름, WORK 복귀(뒤로가기로 스크롤·LIST/GRID 복원), 호버 변형(`.morph`), 이미지 교체(`.swap` — 교체 이미지 파일이 있을 때만 동작)
- `assets/home/` — 표지 조리개 SVG(피그마에서 내보낸 원본), 섹션 조리개 링 `ring-*.svg`·`grid-node.svg`·`orbit-plus.svg`·`link-arrow.svg`(피그마 노드 수치 기준), 프로필 사진, 카드 커버 원
