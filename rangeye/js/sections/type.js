/* 09 VISUAL LANGUAGE · ICONOGRAPHY
   중앙 Home 아이콘 외곽선만 stroke-dasharray / stroke-dashoffset 으로 약 1.5초간 그려짐.
   영역에 처음 진입할 때 1회만 실행(반복 없음). 가이드라인과 하단 아이콘은 고정.
   좌측 sticky / 우측 타이포그래피 스크롤은 CSS(09-type.css) 그대로 */
window.RANGEYE.register('type', function (section, R) {
  var icon = section.querySelector('[data-home-icon]');
  var path = icon && icon.querySelector('path');
  if (!path || R.reducedMotion) return {};

  var len = path.getTotalLength();
  gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });

  var tween = gsap.to(path, {
    strokeDashoffset: 0,
    duration: 1.5,
    ease: 'power1.inOut',
    paused: true,
    onComplete: function () { path.style.strokeDasharray = 'none'; } // 완료 후 이음매 없는 원래 외곽선
  });
  ScrollTrigger.create({
    trigger: icon,
    start: 'top 75%',
    once: true,
    onEnter: function () { tween.play(); }
  });
  return { tween: tween };
});
