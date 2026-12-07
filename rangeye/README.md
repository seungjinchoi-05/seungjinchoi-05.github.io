# RANGEYE 웹 쇼잉

피그마 `인터렉션-보드` · Frame 407 (`631:830`, 1920×13332)을 기준으로 새로 작성한 독립 프로젝트 페이지입니다. 빌드 단계는 없습니다.

## 구조
- `index.html` — 섹션 10개(Hero → Driver Information). 모든 좌표는 피그마 1920px 프레임 기준.
- `css/base.css` — 폰트, 토큰, 1920 캔버스 공통 규칙
- `css/sections/NN-*.css` — 섹션별 레이아웃
- `js/core.js` — 캔버스 배율(zoom) 조정, `RANGEYE.register()` 모듈 등록
- `js/sections/*.js` — 섹션별 인터랙션(GSAP + ScrollTrigger). 각 모듈은 API 객체를 반환합니다.
  예) `RANGEYE.sections.driver.api.setPosition(30)`, `RANGEYE.sections.inspiration.api.pause()`
- `js/main.js` — 초기화 순서, 리사이즈/폰트 로드 후 재계산
- `assets/img`, `assets/svg` — 피그마 레이어에서 추출한 이미지·벡터
- `assets/fonts` — SUIT Variable, Outfit, Urbanist, JetBrains Mono (Noto Sans KR은 Google Fonts)
- `assets/vendor` — GSAP 3.13 / ScrollTrigger

## GUI 기능 인터랙션 추가 위치
- Driver Information의 `[data-gui-layer]`(비교 뷰포트와 같은 좌표)에 버튼·게이지·숫자·영상 레이어를 올리고,
  `js/sections/`에 새 모듈을 추가해 `RANGEYE.register('이름', fn)`으로 등록한 뒤 `index.html`에 스크립트를 넣습니다.
- 슬라이더 위치 변화는 `RANGEYE.sections.driver.api.onChange(fn)`으로 받을 수 있습니다.

## 인터랙션 메모
- Design Keywords는 `.keywords-pin` 안에서 sticky로 잠시 고정(스크롤 홀드 = 뷰포트 높이 × 2.1)되어
  중앙 라인 → 굵기 전환 → 다이어그램 순서로 재생됩니다. 홀드 길이는 `js/sections/keywords.js`의 `HOLD`.
- Visual Inspiration: `.inspiration-pin` 안에서 sticky 고정. 스크롤 진행도에 따라 이미지가 순서대로 전환되고,
  고정 중 스크롤을 멈추면 `HOLD`(2s)마다 자동 전환. 전환은 항상 한 장씩, 진행 중인 전환은 끊지 않고 완료 후 다음 장.
  전환 시간 `DURATION`(0.8s), 이미지당 고정 거리 `PIN_PER_SLIDE`(뷰포트 × 0.8).
  이미지 추가는 `[data-insp-track]` 안에 `<img>`를 넣으면 됩니다 (`js/sections/inspiration.js`).
- Home 아이콘 드로잉은 `js/sections/type.js` (1.5s 드로잉 → 유지 → 지워지며 초기화, 무한 반복).
- Design Keywords 강조 문구: 초기 #323439·Regular → 고정 구간의 지정 지점에서 #FFFFFF·Bold 즉시 토글(`.is-on`), 역스크롤 시 복원.
- 배포 시 `index.html`의 CSS/JS 주소 `?v=` 값을 올리면 브라우저 캐시 없이 바로 반영됩니다.
