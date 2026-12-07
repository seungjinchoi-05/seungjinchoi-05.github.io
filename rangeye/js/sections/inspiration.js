/* 07 VISUAL INSPIRATION — 자동 전환 + 스크롤 연동 전환
   - 전환 모션: 다음 이미지가 오른쪽→왼쪽으로 0.8초 동안 미끄러져 들어옴 (역스크롤 시 반대 방향)
   - 고정 중 스크롤하지 않을 때: 한 장을 약 2초 유지한 뒤 자동 전환 (마지막 → 첫 장으로 반복)
   - 스크롤할 때: 섹션이 sticky 로 고정되고, 고정 구간 진행도에 따라 1 → 2 → 3 → 4번 이미지로 전환
     · 스크롤을 멈추면 2초 뒤 자동 전환 재개
     · 전환 중에 들어온 입력은 진행 중인 전환을 끊지 않고, 전환이 끝난 직후 한 장씩 이어서 전환
       (목표 이미지까지 1장 단위로만 이동 → 중첩·건너뛰기 없음)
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
  var PIN_PER_SLIDE = 0.8; // 이미지 1장당 고정 스크롤 거리 = 뷰포트 높이 × 0.8 (충분한 구간)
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
  var inView = false;     // 섹션이 화면에 있음 → 자동 전환 허용
  var scrolling = false;  // 사용자가 스크롤 중
  var autoTimer = null, idleTimer = null;

  var desired = 0;        // 스크롤/자동 입력이 원하는 이미지
  var desiredDir = 1;

  // 한 번에 한 장만 전환. 진행 중이면 아무것도 끊지 않고 완료 후 step() 이 다음 장을 처리
  function step() {
    if (busy) return;
    if (desired === cur) { scheduleAuto(); return; }
    var dir = desiredDir;
    var next = (cur + dir + N) % N;
    busy = true; aim = next;
    var from = slides[cur], to = slides[next];
    gsap.set(to, { x: dir * W, visibility: 'visible', zIndex: 2 });
    gsap.set(from, { zIndex: 1 });
    gsap.to(from, { x: -dir * W, duration: DURATION, ease: 'power2.inOut' });
    gsap.to(to, {
      x: 0, duration: DURATION, ease: 'power2.inOut',
      onComplete: function () {
        gsap.set(from, { visibility: 'hidden', x: 0 });
        cur = next; busy = false;
        step();
      }
    });
  }
  function go(target, dir) {
    desired = target;
    // 현재 위치(전환 중이면 도착 예정 이미지) 기준 가까운 방향. 같은 거리면 스크롤 방향을 따름
    var from = busy ? aim : cur;
    var fwd = ((target - from) % N + N) % N;
    desiredDir = fwd === 0 ? dir : (fwd < N - fwd ? 1 : (fwd > N - fwd ? -1 : dir));
    step();
  }

  function scheduleAuto() {
    if (autoTimer) { autoTimer.kill(); autoTimer = null; }
    if (!inView || scrolling || busy) return;
    autoTimer = gsap.delayedCall(HOLD, function () { go((cur + 1) % N, 1); });
  }
  function stopAuto() { if (autoTimer) { autoTimer.kill(); autoTimer = null; } }

  // 고정 구간 안에서만 자동 전환 (진입 전엔 첫 장, 고정 해제 후엔 마지막 장 유지)
  ScrollTrigger.create({
    trigger: pin,
    start: 'top top',
    end: 'bottom bottom',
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
        if (idx !== desired || idx !== cur) go(idx, self.direction >= 0 ? 1 : -1);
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
