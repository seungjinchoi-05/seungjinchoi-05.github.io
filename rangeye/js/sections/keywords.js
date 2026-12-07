/* 06 DESIGN KEYWORDS
   ① '명확한 정보 전달과 직관적인 상황 인지를 통해' : Regular(400) → Bold(700) 스크롤 연동
      - 글자마다 Bold 기준 폭을 고정해 굵기가 변해도 글자 위치·줄바꿈이 바뀌지 않음
   ② 이어서 USER → 화살표 → 원형 3개(외곽선이 그려짐) → 화살표 → RANGEYE 순차 등장 */
window.RANGEYE.register('keywords', function (section, R) {
  var statement = section.querySelector('[data-kw-statement]');
  var focus = section.querySelector('[data-kw-focus]');
  var steps = section.querySelectorAll('[data-kw-step]');
  if (R.reducedMotion) return {};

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

  var weight = { v: 400 };
  function applyWeight() { focus.style.fontWeight = weight.v.toFixed(1); }
  applyWeight();

  var weightTl = gsap.timeline({
    scrollTrigger: {
      trigger: statement,
      start: 'top 72%',
      end: function () { return '+=' + R.vh(0.3); },
      scrub: 0.6
    }
  });
  weightTl.to(weight, { v: 700, ease: 'none', onUpdate: applyWeight });

  // --- 하단 다이어그램 ---
  var stepTl = gsap.timeline({
    scrollTrigger: {
      trigger: statement,
      start: 'top 42%',
      end: function () { return '+=' + R.vh(0.5); },
      scrub: 0.6
    }
  });
  var t = 0;
  steps.forEach(function (el) {
    if (el.classList.contains('kw-circle')) {
      var c = el.querySelector('circle');
      var len = c.getTotalLength();
      gsap.set(c, { strokeDasharray: len, strokeDashoffset: len, rotation: -90, transformOrigin: '50% 50%' });
      var label = el.querySelector('p');
      stepTl.to(c, { strokeDashoffset: 0, duration: 1, ease: 'power1.inOut' }, t)
            .fromTo(label, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, t + 0.35);
      t += 0.55;
    } else if (el.hasAttribute('data-kw-arrow')) {
      // 흐름 방향(USER → RANGEYE)대로 왼쪽에서 오른쪽으로 그려짐
      stepTl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'none' }, t);
      t += 0.3;
    } else {
      stepTl.fromTo(el, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, t);
      t += 0.3;
    }
  });

  return { weightTimeline: weightTl, diagramTimeline: stepTl };
});
