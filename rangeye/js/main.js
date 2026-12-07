/* =========================================================
   RANGEYE main — 섹션 초기화 순서 제어
   ========================================================= */
(function () {
  'use strict';
  var R = window.RANGEYE;
  if (!window.gsap || !window.ScrollTrigger) {
    // GSAP 로드 실패 시 모든 콘텐츠를 최종 상태로 노출
    document.documentElement.classList.remove('js');
    document.documentElement.classList.add('no-js');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  // 리사이즈 시 캔버스 배율을 먼저 맞춘 뒤 ScrollTrigger 위치를 다시 계산
  ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });

  R.order.forEach(function (name) {
    var el = document.querySelector('[data-section="' + name + '"]');
    if (!el) return;
    try {
      R.sections[name].api = R.sections[name].init(el, R) || {};
    } catch (err) {
      console.error('[RANGEYE] section init failed:', name, err);
    }
  });

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { R.fit(); ScrollTrigger.refresh(); }, 120);
  });

  // 웹폰트 로드 후 텍스트 폭이 바뀌므로 위치 재계산
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
