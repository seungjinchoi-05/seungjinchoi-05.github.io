/* 05 SERVICE DIRECTION → 06 DESIGN KEYWORDS 연결
   ① MONITORING → INTEGRATION → RESPONSE 카드가 아래→위로 천천히, 간격을 두고 등장(최종 위치 = 피그마)
   ② 세 카드 등장 완료 후, 중앙 라인 ①이 스크롤에 따라 아래로 그려짐
      → Design Keywords 섹션이 화면 상단에 고정되는 순간 라인 ②로 이어짐(js/sections/keywords.js) */
window.RANGEYE.register('direction', function (section, R) {
  var cards = section.querySelectorAll('[data-dcard]');
  var line1 = section.querySelector('[data-flow-line="1"]');
  var pin = document.querySelector('[data-kw-pin]');
  if (R.reducedMotion) return {};

  var CARD_START = 0.88;   // 첫 카드 상단이 뷰포트 88% 지점에서 시작
  var CARD_RANGE = 0.75;   // 카드 3장 등장 구간 = 뷰포트 높이의 75%

  var cardsTl = gsap.timeline({
    scrollTrigger: {
      trigger: cards[0],
      start: 'top ' + (CARD_START * 100) + '%',
      end: function () { return '+=' + R.vh(CARD_RANGE); },
      scrub: 1
    }
  });
  cards.forEach(function (card, i) {
    cardsTl.fromTo(card, { y: 140, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'power2.inOut' }, i * 0.95);
  });

  // 라인 ①: 카드 타임라인이 끝나는 지점부터 Design Keywords 섹션 상단이 화면 상단에 닿을 때까지
  gsap.set(line1, { clipPath: 'inset(0% 0% 100% 0%)' });
  var lineTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: cards[0],
      start: 'top ' + Math.round((CARD_START - CARD_RANGE) * 100) + '%',
      endTrigger: pin,
      end: 'top top',
      scrub: 1
    }
  });
  lineTl.to(line1, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 });

  return { cardsTimeline: cardsTl, lineTimeline: lineTl };
});
