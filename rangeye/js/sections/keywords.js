/* 06 DESIGN KEYWORDS — 섹션을 화면에 고정(스크롤 홀드)한 상태에서 순서대로 재생
   ⓪ Service Direction에서 내려온 중앙 라인 ②가 'Design Keywords'까지 이어짐
   ① '명확한 정보 전달과 직관적인 상황 인지를 통해' : 초기 #323439 · Regular
      → 특정 스크롤 지점에 닿는 순간 #FFFFFF · Bold 로 즉시 전환(컬러·굵기 동시), 역스크롤 시 즉시 복원
      → 짧은 간격 후 ②가 시작
      - 글자마다 Bold 기준 폭을 고정해 굵기가 변해도 글자 위치·줄바꿈이 바뀌지 않음
   ② 이어서 USER → 화살표 → 원형 3개(외곽선이 그려짐) → 화살표 → RANGEYE 순차 등장 */
window.RANGEYE.register('keywords', function (section, R) {
  var statement = section.querySelector('[data-kw-statement]');
  var focus = section.querySelector('[data-kw-focus]');
  var steps = section.querySelectorAll('[data-kw-step]');
  var line2 = section.querySelector('[data-flow-line="2"]');
  var pin = section.closest('[data-kw-pin]');
  var HOLD = 1.6; // 고정 구간 길이 = 뷰포트 높이 × 1.6 (다이어그램 진행 속도는 이전과 동일)
  if (R.reducedMotion) return {};

  // 고정 구간 높이(캔버스 px) = 섹션 높이 + 홀드 거리
  function setHold() { pin.style.height = (1068 + R.toCanvas(R.vh(HOLD))) + 'px'; }
  setHold();
  document.addEventListener('rangeye:fit', setHold);

  // --- 글자 분리 + Bold 폭 고정 ---
  var text = focus.textContent;
  focus.textContent = '';
  var chars = [];
  for (var i = 0; i < text.length; i++) {
    var s = document.createElement('span');
    s.className = 'ch';
    s.textContent = text[i];
    focus.appendChild(s);
    chars.push(s);
  }
  function lockWidths() {
    focus.style.fontWeight = 700;
    chars.forEach(function (c) { c.style.width = ''; });
    // getBoundingClientRect 는 배율이 적용된 값 → 캔버스 px 로 환산
    var k = document.getElementById('rangeye').getBoundingClientRect().width / 1920 || 1;
    chars.forEach(function (c) { c.style.width = (c.getBoundingClientRect().width / k) + 'px'; });
  }
  lockWidths();
  focus.style.fontWeight = '';   // 굵기는 CSS 상태 클래스(.is-on)로만 제어
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    lockWidths(); focus.style.fontWeight = '';
  });

  focus.classList.add('is-armed'); // 초기 상태(#323439 · Regular) 적용

  // --- 고정 구간 타임라인: 라인 ② → 굵기 → 다이어그램 ---
  var tl = gsap.timeline({
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1
    }
  });
  gsap.set(line2, { clipPath: 'inset(0% 0% 100% 0%)' });
  tl.to(line2, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'none' }, 0);
  var SWITCH = 1.6; // 강조 전환 시점(타임라인 위치) — 스크롤 위치로 환산해 즉시 토글

  // 하단 다이어그램: 요소 사이 간격을 넓혀 하나씩 인지되도록
  var t = SWITCH + 1.2; // 강조 전환 후 간격을 두고 시작
  steps.forEach(function (el) {
    if (el.classList.contains('kw-circle')) {
      var c = el.querySelector('circle');
      var len = c.getTotalLength();
      gsap.set(c, { strokeDasharray: len, strokeDashoffset: len, rotation: -90, transformOrigin: '50% 50%' });
      var label = el.querySelector('p');
      tl.to(c, { strokeDashoffset: 0, duration: 1.3, ease: 'power1.inOut' }, t)
        .fromTo(label, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power2.out' }, t + 0.5);
      t += 0.8;
    } else if (el.hasAttribute('data-kw-arrow')) {
      // 흐름 방향(USER → RANGEYE)대로 왼쪽에서 오른쪽으로 그려짐
      tl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'none' }, t);
      t += 0.45;
    } else {
      tl.fromTo(el, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'power2.out' }, t);
      t += 0.45;
    }
  });
  tl.to({}, { duration: 0.8 }); // 마지막 상태를 잠시 유지한 뒤 고정 해제

  // 강조 전환: 스크롤 진행률 보간 없이, 해당 지점 통과 시 클래스 토글(scrub 지연 없음)
  ScrollTrigger.create({
    trigger: pin,
    start: function () { return 'top top-=' + Math.round(R.vh(HOLD) * SWITCH / tl.duration()); },
    end: 'max',
    toggleClass: { targets: focus, className: 'is-on' }
  });

  return { timeline: tl, setHold: setHold };
});
