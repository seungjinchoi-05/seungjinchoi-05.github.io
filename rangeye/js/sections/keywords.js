/* 06 DESIGN KEYWORDS — 섹션을 화면에 고정(스크롤 홀드)한 상태에서 순서대로 재생
   ⓪ Service Direction에서 내려온 중앙 라인 ②가 'Design Keywords'까지 이어짐
   ① '명확한 정보 전달과 직관적인 상황 인지를 통해' : 주변 문장과 같은 컬러(rgba(235,235,235,.2))·Regular 에서
      화이트·Bold(700)로 스크롤에 따라 점진 전환 → 강조 완료 후 짧은 간격을 두고 ②가 시작
      - 글자마다 Bold 기준 폭을 고정해 굵기가 변해도 글자 위치·줄바꿈이 바뀌지 않음
   ② 이어서 USER → 화살표 → 원형 3개(외곽선이 그려짐) → 화살표 → RANGEYE 순차 등장 */
window.RANGEYE.register('keywords', function (section, R) {
  var statement = section.querySelector('[data-kw-statement]');
  var focus = section.querySelector('[data-kw-focus]');
  var steps = section.querySelectorAll('[data-kw-step]');
  var line2 = section.querySelector('[data-flow-line="2"]');
  var pin = section.closest('[data-kw-pin]');
  var HOLD = 2.1; // 고정 구간 길이 = 뷰포트 높이 × 2.1 (페이지 스크롤 속도는 그대로)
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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    var w = focus.style.fontWeight; lockWidths(); focus.style.fontWeight = w;
  });

  // 강조 진행도 0 → 1 : 굵기 400 → 700, 컬러 주변 문장(235,235,235 / 20%) → 화이트
  var weight = { v: 0 };
  function applyWeight() {
    var k = weight.v;
    focus.style.fontWeight = (400 + 300 * k).toFixed(1);
    var c = Math.round(235 + 20 * k);
    focus.style.color = 'rgba(' + c + ',' + c + ',' + c + ',' + (0.2 + 0.8 * k).toFixed(3) + ')';
  }
  applyWeight();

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
  tl.to(weight, { v: 1, duration: 3.2, ease: 'sine.inOut', onUpdate: applyWeight }, 1.6);

  // 하단 다이어그램: 요소 사이 간격을 넓혀 하나씩 인지되도록
  var t = 5.6; // 강조 완료(4.8) 후 0.8 간격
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

  return { timeline: tl, setHold: setHold };
});
