/* 10 DRIVER INFORMATION — Day / Night 비교 슬라이더
   중앙 라인을 누른 채 좌우로 드래그(마우스·터치·펜 공통 Pointer Events)
   이미지 자체는 움직이거나 확대되지 않고 Day 레이어의 노출 영역(clip-path)만 변경 */
window.RANGEYE.register('driver', function (section, R) {
  var cmp = section.querySelector('[data-compare]');
  var handle = cmp.querySelector('[data-compare-handle]');
  var pos = 50; // %
  var listeners = [];

  function set(p) {
    pos = Math.max(0, Math.min(100, p));
    cmp.style.setProperty('--pos', pos + '%');
    handle.setAttribute('aria-valuenow', Math.round(pos));
    listeners.forEach(function (fn) { fn(pos); });
  }
  function fromEvent(e) {
    var r = cmp.getBoundingClientRect(); // 배율 적용된 화면 좌표
    return (e.clientX - r.left) / r.width * 100;
  }

  var dragging = false;
  handle.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    cmp.classList.add('is-dragging');
    e.preventDefault();
  });
  handle.addEventListener('pointermove', function (e) { if (dragging) set(fromEvent(e)); });
  function end(e) {
    if (!dragging) return;
    dragging = false;
    cmp.classList.remove('is-dragging');
    if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
  }
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('lostpointercapture', function () { dragging = false; cmp.classList.remove('is-dragging'); });

  // 키보드 접근성
  handle.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { set(pos - step); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { set(pos + step); e.preventDefault(); }
    else if (e.key === 'Home') { set(0); e.preventDefault(); }
    else if (e.key === 'End') { set(100); e.preventDefault(); }
  });

  set(50); // 초기 위치: 정중앙

  // 추후 GUI 기능 인터랙션(버튼·게이지·숫자·영상)에서 사용
  return {
    setPosition: set,
    getPosition: function () { return pos; },
    onChange: function (fn) { listeners.push(fn); },
    guiLayer: section.querySelector('[data-gui-layer]')
  };
});
