/* 07 VISUAL INSPIRATION
   섹션 진입 시 자동 전환 시작 → 2.5초마다 다음 이미지가 오른쪽→왼쪽 가로 슬라이드
   마지막 이미지 뒤에는 첫 이미지 복제본으로 이어 붙여 끊김 없이 반복, 섹션을 벗어나면 정지 */
window.RANGEYE.register('inspiration', function (section, R) {
  var track = section.querySelector('[data-insp-track]');
  var slides = Array.prototype.slice.call(track.children);
  var count = slides.length;
  var INTERVAL = 2.5;    // 초
  var DURATION = 0.8;    // 전환 시간(초)
  var W = 1920;          // 캔버스 px (zoom 배율과 무관)

  // 무한 반복용 첫 장 복제
  var clone = slides[0].cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.appendChild(clone);
  // 다음 장 미리 로드
  slides.forEach(function (img) { img.loading = 'eager'; });

  var index = 0;
  var timer = null;
  var playing = false;
  var tween = null;

  function next() {
    index += 1;
    tween = gsap.to(track, {
      x: -W * index,
      duration: DURATION,
      ease: 'power2.inOut',
      onComplete: function () {
        if (index >= count) { index = 0; gsap.set(track, { x: 0 }); }
        schedule();
      }
    });
  }
  function schedule() {
    if (timer) timer.kill();
    timer = playing ? gsap.delayedCall(INTERVAL, next) : null;
  }
  function play() { if (playing) return; playing = true; if (!tween || !tween.isActive()) schedule(); }
  function pause() { playing = false; if (timer) { timer.kill(); timer = null; } }

  if (R.reducedMotion) return { play: function () {}, pause: function () {} };

  ScrollTrigger.create({
    trigger: section,
    start: 'top 75%',
    end: 'bottom 25%',
    onToggle: function (self) { self.isActive ? play() : pause(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if (ScrollTrigger.isInViewport(section, 0.25)) play();
  });

  return { play: play, pause: pause, goTo: function (i) { index = i - 1; next(); } };
});
