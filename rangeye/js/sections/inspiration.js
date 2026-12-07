/* 07 VISUAL INSPIRATION — 자동 전환 + 스크롤 연동 전환
   - 전환 모션: 다음 이미지가 오른쪽→왼쪽으로 0.8초 동안 미끄러져 들어옴 (역스크롤 시 반대 방향)
   - 스크롤하지 않을 때: 한 장을 약 2초 유지한 뒤 자동 전환 (마지막 → 첫 장으로 반복)
   - 스크롤할 때: 섹션이 sticky 로 고정되고, 고정 구간 진행도에 따라 1 → 2 → 3 → 4번 이미지로 전환
     · 스크롤을 멈추면 2초 뒤 자동 전환 재개
     · 전환 중 새 요청은 대기열(마지막 요청 1개)로 넘겨, 이미지가 갑자기 건너뛰지 않음
   - 마지막 이미지 구간을 지나면 고정 해제 → 다음 섹션
   - 타이틀·설명은 고정, 배경 이미지만 이동 */
window.RANGEYE.register('inspiration', function (section, R) {
  var track = section.querySelector('[data-insp-track]');
  var pin = section.closest('[data-insp-pin]');
  var slides = Array.prototype.slice.call(track.children);
  var N = slides.length;
  var HOLD = 2;          // 자동 전환 전 유지 시간(초)
  var DURATION = 0.8;    // 전환 시간(초)
  var W = 1920;          // 캔버스 px (zoom 배율과 무관)
  var PIN_PER_SLIDE = 0.55; // 이미지 1장당 고정 스크롤 거리 = 뷰포트 높이 × 0.55
  var IDLE = 0.25;       // 이 시간(초) 동안 스크롤이 없으면 '멈춤'으로 판단

  slides.forEach(function (img) { img.loading = 'eager'; });
  if (R.reducedMotion) return {};

  // 고정 구간 높이(캔버스 px)
  function setPin() { pin.style.height = (1068 + R.toCanvas(R.vh(PIN_PER_SLIDE * N))) + 'px'; }
  setPin();
  document.addEventListener('rangeye:fit', setPin);

  gsap.set(slides, { x: 0, visibility: 'hidden' });
  gsap.set(slides[0], { visibility: 'visible' });

  var cur = 0;            // 현재 보이는 이미지
  var busy = false;       // 전환 중
  var aim = 0;            // 진행 중인 전환의 목표 이미지
  var pending = null;     // 전환 중 들어온 마지막 요청
  var inView = false;     // 섹션이 화면에 있음 → 자동 전환 허용
  var scrolling = false;  // 사용자가 스크롤 중
  var autoTimer = null, idleTimer = null;

  function go(target, dir) {
    if (busy) { pending = { t: target, d: dir }; return; }
    if (target === cur) { scheduleAuto(); return; }
    busy = true; aim = target;
    var from = slides[cur], to = slides[target];
    gsap.set(to, { x: dir * W, visibility: 'visible', zIndex: 2 });
    gsap.set(from, { zIndex: 1 });
    gsap.to(from, { x: -dir * W, duration: DURATION, ease: 'power2.inOut' });
    gsap.to(to, {
      x: 0, duration: DURATION, ease: 'power2.inOut',
      onComplete: function () {
        gsap.set(from, { visibility: 'hidden', x: 0 });
        cur = target; busy = false;
        if (pending) { var p = pending; pending = null; go(p.t, p.d); }
        else scheduleAuto();
      }
    });
  }

  function scheduleAuto() {
    if (autoTimer) { autoTimer.kill(); autoTimer = null; }
    if (!inView || scrolling || busy) return;
    autoTimer = gsap.delayedCall(HOLD, function () { go((cur + 1) % N, 1); });
  }
  function stopAuto() { if (autoTimer) { autoTimer.kill(); autoTimer = null; } }

  // 섹션 가시성 → 자동 전환 on/off
  ScrollTrigger.create({
    trigger: pin,
    start: 'top 75%',
    end: 'bottom 25%',
    onToggle: function (self) { inView = self.isActive; inView ? scheduleAuto() : stopAuto(); }
  });

  // 고정 구간 진행도 → 이미지 순서
  var lastIdx = -1;
  ScrollTrigger.create({
    trigger: pin,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: function (self) {
      // 스크롤 중: 자동 전환 정지, 멈추면(IDLE 후) 재개 예약
      scrolling = true; stopAuto();
      if (idleTimer) idleTimer.kill();
      idleTimer = gsap.delayedCall(IDLE, function () { scrolling = false; lastIdx = -1; scheduleAuto(); });

      var idx = Math.min(N - 1, Math.floor(self.progress * N));
      if (idx !== lastIdx) {
        lastIdx = idx;
        var target = busy ? (pending ? pending.t : aim) : cur; // 이미 향하고 있는 이미지 기준
        if (idx !== target) go(idx, self.direction >= 0 ? 1 : -1);
      }
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAuto(); else scheduleAuto();
  });

  return {
    goTo: function (i) { go(((i % N) + N) % N, 1); },
    current: function () { return cur; },
    setPin: setPin
  };
});
