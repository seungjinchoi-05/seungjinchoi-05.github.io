/* 03 USER RESEARCH
   ① 스크롤에 따라 점선 경로가 시작점(하단 원) → 끝점(GATE-N)까지 그려짐
   ② 경로가 각 지점에 닿는 순간 OBS-02 / OBS-05 / GATE-N 정보 등장 (같은 타임라인 위에서 동기화)
   ③ 사용자 카드 순차 등장, 마지막(김서준) 카드 시점에 Pain Point Summary가 아래→위로 */
window.RANGEYE.register('research', function (section, R) {
  var route = section.querySelector('[data-route]');
  var reveal = route.querySelector('[data-route-reveal]');
  var points = Array.prototype.slice.call(section.querySelectorAll('[data-route-point]'));
  var personas = section.querySelectorAll('[data-persona]');
  var last = section.querySelector('[data-persona-last]');
  var pain = section.querySelector('[data-painpoint]');
  if (R.reducedMotion) return {};

  // --- 경로 길이 & 각 지점의 경로상 위치(0~1) 계산 ---
  var total = reveal.getTotalLength();
  var ROUTE_X = 781, ROUTE_Y = 296; // 경로 프레임 원점(섹션 좌표)
  function progressAt(px, py) {
    var best = 0, bestD = Infinity;
    for (var l = 0; l <= total; l += 2) {
      var p = reveal.getPointAtLength(l);
      var d = (p.x - px) * (p.x - px) + (p.y - py) * (p.y - py);
      if (d < bestD) { bestD = d; best = l; }
    }
    return best / total;
  }
  var stops = points.map(function (el) {
    // 마커 아이콘(32×32) 중심 = 프레임 좌상단 + (16, 22.5)
    var x = parseFloat(el.style.left) + 16 - ROUTE_X;
    var y = parseFloat(el.style.top) + 22.5 - ROUTE_Y;
    return { el: el, at: progressAt(x, y) };
  });

  gsap.set(reveal, { strokeDasharray: total, strokeDashoffset: total });
  gsap.set(points, { autoAlpha: 0, y: 8 });

  var DRAW = 10; // 타임라인 길이(임의 단위) = 경로 전체
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: route,
      start: 'top 78%',
      end: function () { return '+=' + R.vh(0.7); },
      scrub: 0.6
    }
  });
  tl.to(reveal, { strokeDashoffset: 0, duration: DRAW }, 0);
  stops.forEach(function (s) {
    // 경로가 지점에 도달한 시각부터 짧게 등장 (투명도 0.8은 CSS 기준값 유지)
    tl.to(s.el, { autoAlpha: 0.8, y: 0, duration: 0.45, ease: 'power2.out' }, s.at * DRAW);
  });

  // --- 사용자 카드 ---
  personas.forEach(function (card) {
    gsap.fromTo(card, { y: 90, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, ease: 'power2.out',
      scrollTrigger: { trigger: card, start: 'top 95%', end: function () { return '+=' + R.vh(0.28); }, scrub: 0.6 }
    });
  });

  // --- Pain Point Summary: 마지막 카드와 동일 구간 ---
  gsap.fromTo(pain, { y: 160, autoAlpha: 0 }, {
    y: 0, autoAlpha: 1, ease: 'power2.out',
    scrollTrigger: { trigger: last, start: 'top 95%', end: function () { return '+=' + R.vh(0.28); }, scrub: 0.6 }
  });

  return { routeTimeline: tl, routeStops: stops };
});
