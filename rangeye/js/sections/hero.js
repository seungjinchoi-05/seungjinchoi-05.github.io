/* 01 HERO — 진입 인트로 (페이지 로드 시 1회)
   초점 그래픽 전체 화면 → 사슴 눈(1375,520)으로 빠르게 수축 → RD-014 카드 → 타이틀 → 한글 카피 */
window.RANGEYE.register('hero', function (section, R) {
  var q = function (s) { return section.querySelector(s); };
  var focus = q('[data-hero="focus"]');
  var tag = q('[data-hero="tag"]');
  var title = q('[data-hero="title"]');
  var sub = q('[data-hero="sub"]');
  var all = [focus, tag, title, sub];

  if (R.reducedMotion) {
    gsap.set(all, { visibility: 'visible' });
    return {};
  }

  // 화면을 가득 채우는 초기 배율: 초점 중심에서 가장 먼 모서리까지 덮도록 계산 (캔버스 좌표)
  var cx = 1375, cy = 520, r = 220;
  var far = Math.max(Math.hypot(cx, cy), Math.hypot(1920 - cx, cy), Math.hypot(cx, 1080 - cy), Math.hypot(1920 - cx, 1080 - cy));
  var startScale = far / r * 1.15;

  var titleLines = title.querySelectorAll('.line > span');
  var subLines = sub.querySelectorAll('.line > span');

  gsap.set(all, { visibility: 'visible' });
  gsap.set(focus, { scale: startScale, transformOrigin: '220px 220px' });
  gsap.set(tag, { clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set(titleLines, { yPercent: 150 });
  gsap.set(subLines, { yPercent: 150 });

  // 각 단계가 끝난 뒤 짧게 쉬고 다음 요소가 등장하도록 간격을 둠 (순서 인지)
  var tl = gsap.timeline({ delay: 0.35 });
  tl.to(focus, { scale: 1, duration: 1.4, ease: 'expo.out' })
    .to(tag, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.inOut' }, '-=0.2')
    .to(titleLines, { yPercent: 0, duration: 1.3, ease: 'power3.out', stagger: 0.18 }, '+=0.3')
    .to(subLines, { yPercent: 0, duration: 1.15, ease: 'power3.out', stagger: 0.15 }, '-=0.35');

  return { timeline: tl };
});
