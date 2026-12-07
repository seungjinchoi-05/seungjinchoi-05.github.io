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
  gsap.set(titleLines, { yPercent: 110 });
  gsap.set(subLines, { yPercent: 110 });

  var tl = gsap.timeline({ delay: 0.25 });
  tl.to(focus, { scale: 1, duration: 1.05, ease: 'expo.out' })
    .to(tag, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out' }, '-=0.25')
    .to(titleLines, { yPercent: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, '-=0.15')
    .to(subLines, { yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, '-=0.55');

  return { timeline: tl };
});
