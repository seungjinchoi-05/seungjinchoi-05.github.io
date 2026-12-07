/* 09 VISUAL LANGUAGE · ICONOGRAPHY
   중앙 Home 아이콘 외곽선만 stroke-dasharray / stroke-dashoffset 으로 약 1.5초간 그려짐.
   완성 → 잠시 유지 → 그려진 방향 그대로 지워지며 초기화 → 다시 그리기 (무한 반복).
   영역에 처음 진입할 때 시작, 화면 밖에서는 일시정지. 가이드라인과 하단 아이콘은 고정.
   좌측 sticky / 우측 타이포그래피 스크롤은 CSS(09-type.css) 그대로 */
window.RANGEYE.register('type', function (section, R) {
  var icon = section.querySelector('[data-home-icon]');
  var path = icon && icon.querySelector('path');
  if (!path || R.reducedMotion) return {};

  var len = path.getTotalLength();
  gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });

  var loop = gsap.timeline({ repeat: -1, paused: true });
  loop.fromTo(path, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.5, ease: 'power1.inOut' })
      .to(path, { strokeDashoffset: -len, duration: 0.9, ease: 'power1.in' }, '+=0.8') // 시작점부터 지워지며 초기화
      .to({}, { duration: 0.3 });                                                     // 빈 상태 잠깐 유지 후 반복

  ScrollTrigger.create({
    trigger: section,
    start: 'top 75%',
    end: 'bottom top',
    onToggle: function (self) { self.isActive ? loop.play() : loop.pause(); }
  });
  ScrollTrigger.create({
    trigger: icon,
    start: 'top 75%',
    once: true,
    onEnter: function () { loop.play(0); }
  });
  return { timeline: loop };
});
