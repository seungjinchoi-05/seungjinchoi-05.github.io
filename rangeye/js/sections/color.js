/* 08 VISUAL LANGUAGE · COLOR
   원형 그래픽은 처음부터 표시. 스크롤에 따라 Primary → White → Gray → Dark 순서로
   연결선이 원에서 바깥쪽으로 그려진 뒤 HEX 코드가 등장 */
window.RANGEYE.register('color', function (section, R) {
  var chart = section.querySelector('[data-color-chart]');
  var pins = section.querySelectorAll('[data-color-pin]');
  var hexes = section.querySelectorAll('[data-color-hex]');
  if (R.reducedMotion) return {};

  var tl = gsap.timeline({
    scrollTrigger: {
      trigger: hexes[1], // 위쪽 HEX 행(#FEFEFE, y=560) 기준
      start: 'top 92%',
      end: function () { return '+=' + R.vh(0.8); },
      scrub: 1
    }
  });
  pins.forEach(function (pin, i) {
    var down = pin.classList.contains('pin--down');
    // 아래 연결선은 위(원)→아래로, 위 연결선은 아래(원)→위로 그려짐 → 다 그려진 뒤 HEX 등장
    var from = down ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)';
    var at = i * 1;
    tl.fromTo(pin, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power1.inOut' }, at)
      .fromTo(hexes[i], { y: down ? -10 : 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out' }, at + 0.65);
  });
  return { timeline: tl };
});
