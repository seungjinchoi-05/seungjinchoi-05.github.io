/* 05 SERVICE DIRECTION → 06 DESIGN KEYWORDS 연결
   ① MONITORING → INTEGRATION → RESPONSE 카드가 아래→위로 순서대로 등장(최종 위치 = 피그마)
   ② 세 카드 등장 완료 후, 중앙 라인이 스크롤에 따라 아래로 길어지며
      Design Keywords 섹션의 라인(끝점 원 포함)까지 끊김 없이 이어짐 */
window.RANGEYE.register('direction', function (section, R) {
  var cards = section.querySelectorAll('[data-dcard]');
  var line1 = section.querySelector('[data-flow-line="1"]');
  var line2 = document.querySelector('[data-flow-line="2"]');
  if (R.reducedMotion) return {};

  var CARD_START = 0.88;   // 첫 카드 상단이 뷰포트 88% 지점에서 시작
  var CARD_RANGE = 0.45;   // 카드 3장 등장 구간 = 뷰포트 높이의 45%

  var cardsTl = gsap.timeline({
    scrollTrigger: {
      trigger: cards[0],
      start: 'top ' + (CARD_START * 100) + '%',
      end: function () { return '+=' + R.vh(CARD_RANGE); },
      scrub: 0.6
    }
  });
  cards.forEach(function (card, i) {
    cardsTl.fromTo(card, { y: 140, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out' }, i * 0.7);
  });

  // 라인 2개(섹션 경계에서 이어짐)를 하나의 타임라인으로 — 길이 비례(251px + 136px)로 일정한 속도
  gsap.set([line1, line2], { clipPath: 'inset(0% 0% 100% 0%)' });
  var lineTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: cards[0],
      // 카드 타임라인이 끝나는 지점에서 바로 시작
      start: function () { return 'top ' + ((CARD_START - CARD_RANGE) * 100) + '%'; },
      end: function () { return '+=' + Math.round(R.px(387) + R.vh(0.2)); },
      scrub: 0.6
    }
  });
  lineTl.to(line1, { clipPath: 'inset(0% 0% 0% 0%)', duration: 251 })
        .to(line2, { clipPath: 'inset(0% 0% 0% 0%)', duration: 136 });

  return { cardsTimeline: cardsTl, lineTimeline: lineTl };
});
