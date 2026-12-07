/* =========================================================
   RANGEYE core
   - 1920px 캔버스 배율 조정
   - 섹션 모듈 등록/초기화 (window.RANGEYE.register)
   - 공통 유틸 (스크롤 거리, 모션 감소 설정)
   ========================================================= */
(function () {
  'use strict';

  var canvas = document.getElementById('rangeye');
  var DESIGN_W = 1920;
  var supportsZoom = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '0.5');

  var RANGEYE = {
    scale: 1,
    sections: {},
    order: [],
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,

    /** 섹션 모듈 등록: init(sectionEl, api) 는 정리 함수(optional)를 반환할 수 있음 */
    register: function (name, init) {
      this.sections[name] = { init: init, api: {} };
      this.order.push(name);
    },

    /** 뷰포트 높이 비율 → px (스크롤 구간 길이 계산용) */
    vh: function (ratio) { return Math.round(window.innerHeight * ratio); },

    /** 실제 화면 px → 캔버스 px */
    toCanvas: function (screenPx) { return screenPx / this.scale; },

    /** 캔버스 px → 실제 화면 px */
    px: function (designPx) { return designPx * this.scale; },

    fit: function () {
      var k = document.documentElement.clientWidth / DESIGN_W;
      RANGEYE.scale = k;
      if (supportsZoom) {
        canvas.style.zoom = k;
      } else {
        canvas.style.transform = 'scale(' + k + ')';
        canvas.style.marginBottom = (canvas.offsetHeight * (k - 1)) + 'px';
      }
      // 배율 변경 알림 (스크롤 홀드 높이 등 재계산용)
      document.dispatchEvent(new CustomEvent('rangeye:fit', { detail: { scale: k } }));
    }
  };

  RANGEYE.fit();
  window.RANGEYE = RANGEYE;
})();
