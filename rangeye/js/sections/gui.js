/* 11 GUI 소개 — 01 Cluster → 02 Home → 03 Ecology Map → 04 Patrol Log → 05 Wildlife Management
   하나의 sticky 구간(.gui-pin › .gui)에서 스크롤 진행도(scrub)로 재생, 역스크롤 시 그대로 되감김.

   · 디스플레이([data-gui-display] = 베젤 + 스크린) 한 덩어리만 x / y / scale 로 움직임
     → 스크린 안의 화면 컨테이너·오버레이도 같은 좌표와 비율로 함께 이동/축소
   · 01 → 02 : 와이드 디스플레이가 크기 그대로 오른쪽 → 왼쪽으로 수평 이동(피그마 687:618 › 591:3385 → 687:606)
   · 02 → 03 → 04 : 위치·크기 고정, 센터페시아 화면만 전환
   · 04 → 05 : 전체 디스플레이 줌 아웃(전체 GUI 가 텍스트 그리드 270–1650 폭에 맞게), 클러스터 = 야생동물 감지,
                센터페시아 = 개체관리 로 전환
   · 상단 타이틀/설명/번호는 위치 고정, 현재 단계에 맞춰 내용만 전환

   GUI 내부 인터랙션 추가:
     RANGEYE.sections.gui.api.getActive()        → 'cluster' | 'home' | 'ecology' | 'patrol' | 'wildlife'
     RANGEYE.sections.gui.api.onChange(fn)       → fn(step, prevStep) 단계 변경 시 호출
     document 'rangeye:gui-step' 이벤트           → e.detail.step / e.detail.prev / e.detail.screens
     section[data-active-screen], .gui-screen.is-active, .gui-screen[data-active="true"] 로도 확인 가능
     RANGEYE.sections.gui.api.overlay('ecology') → 해당 화면 오버레이 요소(원본 5760×1080 px 좌표계)

   EXTEND(추후 차량 내부 목업 줌 아웃):
     api.timeline 끝(라벨 'wildlife-hold' 이후)에 트윈을 추가하고 api.refresh() 를 호출하면
     고정 구간 길이가 타임라인 길이에 맞춰 자동으로 늘어납니다. 목업 레이어는 [data-gui-after] 에 넣습니다. */
window.RANGEYE.register('gui', function (section, R) {
  var pin = section.closest('[data-gui-pin]');
  var frame = section.querySelector('[data-gui-frame]');
  var display = section.querySelector('[data-gui-display]');
  var stepEls = {};
  Array.prototype.forEach.call(section.querySelectorAll('[data-gui-step]'), function (el) {
    stepEls[el.getAttribute('data-gui-step')] = el;
  });
  var screens = {};
  Array.prototype.forEach.call(section.querySelectorAll('.gui-screen'), function (el) {
    screens[el.getAttribute('data-screen')] = el;
  });

  /* ---------- 설정 ---------- */
  var FRAME_H = 1208;          // 피그마 프레임 높이
  var BAND_TOP = 183;          // 항상 보여야 하는 영역(타이틀 243 – 60) …
  var BAND_BOT = 1118;         // … ~ 01 GUI 하단 1058 + 60
  var UNIT_VH = 0.7;           // 타임라인 1 단위당 스크롤 거리 = 뷰포트 높이 × 0.7

  // 디스플레이 상태(01 기준 left 270, top 415, 3233×643 에서의 변위·배율)
  var STATE = {
    cluster:  { x: 0, y: 0, scale: 1 },                         // 591:3385  bezel 270,415  3233×643
    home:     { x: -1616, y: 0, scale: 1 },                     // 687:606  bezel -1346,415 3233×643 (크기 유지, 수평 이동만)
    wildlife: { x: -240, y: 124, scale: 1860 / 3233 }            // 전체 GUI: 폭 1860(30–1890) — 와이드 디스플레이가 화면 가로를 거의 채움, 5760×1080 비율 유지
  };

  // 단계별 활성 화면 컨테이너
  var STEP_SCREENS = {
    cluster: ['cluster'],
    home: ['home'],
    ecology: ['ecology'],
    patrol: ['patrol'],
    wildlife: ['wildlife-detect', 'wildlife']
  };
  // 타임라인 시간 → 단계 (전환 구간의 중간 지점에서 텍스트/활성 상태 전환)
  var STEPS = [
    { name: 'cluster',  from: 0 },
    { name: 'home',     from: 1.9 },
    { name: 'ecology',  from: 4.05 },
    { name: 'patrol',   from: 5.75 },
    { name: 'wildlife', from: 7.5 }
  ];

  /* ---------- 화면 높이에 맞춘 프레임 배치 ---------- */
  var stageH = FRAME_H;
  function layout() {
    stageH = R.toCanvas(window.innerHeight);
    var band = BAND_BOT - BAND_TOP;
    var s = Math.min(1, stageH / band);
    var y = stageH / 2 - ((BAND_TOP + BAND_BOT) / 2) * s;
    section.style.height = stageH + 'px';
    frame.style.transform = 'translateY(' + y + 'px) scale(' + s + ')';
    setPin();
  }
  function setPin() {
    var dur = tl ? tl.duration() : 10;
    pin.style.height = (stageH + R.toCanvas(R.vh(UNIT_VH * dur))) + 'px';
  }

  /* ---------- 이미지 미리 로딩 + 디코드 (전환 시 깜빡임 방지) ---------- */
  var imgs = section.querySelectorAll('.gui-screen img');
  function warm() {
    Array.prototype.forEach.call(imgs, function (img) {
      img.loading = 'eager';
      if (img.decode) img.decode().catch(function () {});
    });
  }
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm);

  /* ---------- 초기 상태 ---------- */
  gsap.set(display, STATE.cluster);
  Object.keys(screens).forEach(function (k) {
    gsap.set(screens[k], { autoAlpha: (k === 'cluster' || k === 'home') ? 1 : 0 });
  });

  /* ---------- 활성 단계 ---------- */
  var active = null;
  var listeners = [];
  function setActive(name) {
    if (name === active) return;
    var prev = active;
    active = name;
    section.setAttribute('data-active-screen', name);
    Object.keys(stepEls).forEach(function (k) {
      var on = k === name;
      stepEls[k].classList.toggle('is-active', on);
      stepEls[k].setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    var on = STEP_SCREENS[name];
    Object.keys(screens).forEach(function (k) {
      var isOn = on.indexOf(k) !== -1;
      screens[k].classList.toggle('is-active', isOn);
      screens[k].setAttribute('data-active', isOn ? 'true' : 'false');
    });
    listeners.forEach(function (fn) { fn(name, prev); });
    document.dispatchEvent(new CustomEvent('rangeye:gui-step', { detail: { step: name, prev: prev, screens: on.slice() } }));
  }
  function stepAt(t) {
    var n = STEPS[0].name;
    for (var i = 0; i < STEPS.length; i++) if (t >= STEPS[i].from) n = STEPS[i].name;
    return n;
  }

  /* ---------- 타임라인 ---------- */
  var tl = gsap.timeline({ paused: true, onUpdate: function () { setActive(stepAt(tl.time())); } });
  /* 차량 내부 목업(cabin.webp 2048×1156 → 폭 1920, top 62)
     목업 디스플레이의 검은 화면 영역(1920 기준 x 62.81–1856.25, 세로 중심 587.34)에
     GUI 스크린(3185×597, 베젤 안 24,23)이 항상 겹치도록, 디스플레이 상태에서 목업 transform 을 계산
     → 줌 아웃 내내 목업 디스플레이와 GUI 의 크기·위치가 일치 */
  var cabin = section.querySelector('[data-gui-after]');
  var bezel = display.querySelector('.gui-display__bezel');
  var CABIN = { top: 62, screenL: 62.81, screenW: 1793.44, screenCY: 587.34 };
  function cabinFor(d) {
    var s = 3185 * d.scale / CABIN.screenW;
    return {
      x: 270 + d.x + 24 * d.scale - CABIN.screenL * s,
      y: 415 + d.y + (23 + 597 / 2) * d.scale - CABIN.top - CABIN.screenCY * s,
      scale: s
    };
  }
  // 최종 목업 배치: 차량 내부 레퍼런스처럼 목업 디스플레이가 화면 가로를 거의 채우도록(목업 1배 = 화면 폭),
  // 목업 화면 중심을 (960, MOCKUP_CY) 에 두고 GUI 위치를 역산
  var MOCKUP_S = 1, MOCKUP_CY = 655;
  var mockS = CABIN.screenW * MOCKUP_S / 3185;
  STATE.mockup = {
    scale: mockS,
    x: (960 - CABIN.screenW * MOCKUP_S / 2) - 24 * mockS - 270,
    y: MOCKUP_CY - 415 - (23 + 597 / 2) * mockS
  };
  // 05 Wildlife 섹션 배경 그라데이션 (sticky 화면 전체, GUI 카드·클러스터에는 적용 안 함)
  var bg05 = section.querySelector('[data-gui-bg05]');
  cabin.hidden = false;
  gsap.set(cabin, Object.assign({ autoAlpha: 0, transformOrigin: '0 0' }, cabinFor(STATE.wildlife)));
  var MOVE = 'power1.inOut';
  tl.addLabel('cluster', 0)
    // 01 유지 1.2 → 02 로 수평 이동 1.4
    .to(display, { x: STATE.home.x, y: STATE.home.y, scale: STATE.home.scale, duration: 1.4, ease: MOVE }, 1.2)
    .addLabel('home', 2.6)
    // 02 유지 1.2 → 03 센터페시아 화면 전환
    .to(screens.ecology, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 3.8)
    .addLabel('ecology', 4.3)
    // 03 유지 1.2 → 04 센터페시아 화면 전환
    .to(screens.patrol, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 5.5)
    .addLabel('patrol', 6.0)
    // 04 유지 1.2 → 05 줌 아웃 + 클러스터/센터페시아 화면 전환
    .to(display, { x: STATE.wildlife.x, y: STATE.wildlife.y, scale: STATE.wildlife.scale, duration: 1.4, ease: MOVE }, 7.2)
    .to([screens['wildlife-detect'], screens.wildlife], { autoAlpha: 1, duration: 0.6, ease: 'none' }, 7.2)
    .fromTo(bg05, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: 'none', immediateRender: false }, 7.2)
    .addLabel('wildlife', 8.6)
    // 05 유지 후 고정 해제
    .addLabel('wildlife-hold', 10)
    // 05 → 차량 내부 목업: GUI 와 목업이 같은 비율로 함께 줌 아웃, GUI 베젤은 목업 디스플레이 테두리로 교체
    .to(display, { x: STATE.mockup.x, y: STATE.mockup.y, scale: STATE.mockup.scale, duration: 1.8, ease: MOVE }, 10)
    .to(cabin, Object.assign({ duration: 1.8, ease: MOVE }, cabinFor(STATE.mockup)), 10)
    .to(cabin, { autoAlpha: 1, duration: 0.9, ease: 'none' }, 10)
    .to(bezel, { autoAlpha: 0, duration: 0.9, ease: 'none' }, 10.3)
    .to(section.querySelector('.gui__copy'), { autoAlpha: 0, duration: .5 }, 10)
    .addLabel('mockup',11.8)
    .set({}, {}, 13);

  layout();
  setActive('cluster');
  document.addEventListener('rangeye:fit', layout);

  var st = ScrollTrigger.create({
    trigger: pin,
    start: 'top top',
    end: 'bottom bottom',
    animation: tl,
    scrub: 1
  });

  /* ---------- 화면별 인터랙션 대기(gate) ----------
     gui-live.js 가 setGate(t) 로 '아직 인터랙션이 끝나지 않은 화면'의 다음 전환 시작 시간을 알려 주면,
     그 지점보다 아래로는 스크롤이 내려가지 않음(위로는 언제든 가능). setGate(null) = 해제 */
  var gateT = null;
  function gateY() { return st.start + (st.end - st.start) * (gateT / tl.duration()); }
  function gated() { return gateT != null && window.scrollY >= gateY() - 2; }
  function blockDown(e) { if (gated()) { e.preventDefault(); clampGate(); } }
  function clampGate() {
    if (gateT == null) return;
    var y = gateY(), over = window.scrollY - y;
    // 화면 1.5배 이상 한 번에 넘어간 경우(새로고침 위치 복원 등)는 막지 않음
    if (over > 0.5 && over < window.innerHeight * 1.5) window.scrollTo({ top: y, behavior: 'instant' });
  }
  window.addEventListener('wheel', function (e) { if (e.deltaY > 0) blockDown(e); }, { passive: false });
  var touchY = null;
  window.addEventListener('touchstart', function (e) { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    var y = e.touches[0].clientY;
    if (touchY != null && y < touchY) blockDown(e);
    touchY = y;
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (/^(ArrowDown|PageDown|End| |Spacebar)$/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) blockDown(e);
  });
  window.addEventListener('scroll', clampGate, { passive: true });

  return {
    timeline: tl,
    scrollTrigger: st,
    display: display,
    screens: screens,
    getActive: function () { return active; },
    isActive: function (name) { return active === name; },
    onChange: function (fn) { listeners.push(fn); },
    overlay: function (screen) { return screens[screen] && screens[screen].querySelector('.gui-overlay'); },
    /** 단계 시작 위치로 스크롤 (예: 추후 GUI 내비게이션 버튼) */
    scrollToStep: function (name) {
      var t = tl.labels[name];
      if (t == null) return;
      window.scrollTo({ top: st.start + (st.end - st.start) * (t / tl.duration()), behavior: 'smooth' });
    },
    /** 인터랙션 대기: t(타임라인 시간)보다 아래로 스크롤 금지, null = 해제 */
    setGate: function (t) { if (t !== gateT) { gateT = t; clampGate(); } },
    /** 타임라인을 확장한 뒤 호출: 고정 구간 길이 재계산 */
    refresh: function () { setPin(); ScrollTrigger.refresh(); }
  };
});
