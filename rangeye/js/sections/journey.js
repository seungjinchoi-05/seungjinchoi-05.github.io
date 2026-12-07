/* 04 JOURNEY MAP
   스크롤 진행에 맞춰 그래프 라인이 왼쪽 → 오른쪽으로 그려지고,
   라인이 각 데이터 지점의 x 위치에 도달하는 순간 해당 원형 그래픽이 나타남.
   scrub 연동이라 스크롤을 멈추면 진행도 멈추고, 역방향 스크롤 시 역재생됨.
   (그래프 형태·좌표는 그대로, 노출 영역만 clip-path 로 변경) */
window.RANGEYE.register('journey', function (section, R) {
  var line = section.querySelector('.journey__line .draw');
  var dots = Array.prototype.slice.call(section.querySelectorAll('.dot'));
  if (R.reducedMotion) { section.classList.add('is-in'); return {}; }

  // 라인 박스: x 474.5 ~ 1607 (폭 1132.5)
  var LINE_X = 474.5, LINE_W = 1132.5;
  var DRAW = 10;
  var stops = dots.map(function (d) {
    var cx = parseFloat(d.style.left) + 12; // 원 중심 x
    return { el: d, at: Math.max(0, Math.min(1, (cx - LINE_X) / LINE_W)) };
  }).sort(function (a, b) { return a.at - b.at; });

  gsap.set(line, { clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set(dots, { scale: 0, transformOrigin: '50% 50%' });

  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section.querySelector('.journey__line'),
      start: 'top 82%',
      end: function () { return '+=' + R.vh(0.75); },
      scrub: 0.3
    }
  });
  tl.to(line, { clipPath: 'inset(0% 0% 0% 0%)', duration: DRAW }, 0);
  stops.forEach(function (s) {
    tl.to(s.el, { scale: 1, duration: 0.35, ease: 'power2.out' }, Math.max(0, s.at * DRAW - 0.05));
  });
  return { timeline: tl };
});
