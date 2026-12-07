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
