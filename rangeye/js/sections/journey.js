/* 04 JOURNEY MAP — 기존 웹사이트 인터랙션을 그대로 유지
   섹션이 35% 보이면 곡선이 그려지고(1.6s) 점이 300ms + 120ms 간격으로 순서대로 나타남 (1회) */
window.RANGEYE.register('journey', function (section, R) {
  var dots = section.querySelectorAll('.dot');
  dots.forEach(function (d, i) { d.style.transitionDelay = (300 + i * 120) + 'ms'; });

  if (R.reducedMotion || !('IntersectionObserver' in window)) {
    section.classList.add('is-in');
    return {};
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.35 });
  io.observe(section);
  return {};
});
