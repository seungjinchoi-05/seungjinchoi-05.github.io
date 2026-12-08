/* 프로젝트 상세 공통 동작
   - [data-back]  WORK 복귀: 홈에서 들어왔으면 브라우저 뒤로가기로 돌아가 스크롤·보기 방식을 그대로 복원,
                  직접 들어왔으면 홈의 #work 로 이동
   - .dp-top      표지를 지나면 노출, 누르면 맨 위로
   - .swap        피그마 AFTER_TIMEOUT(data-swap="timeout") / ON_CLICK(data-swap="click") 이미지 교체.
                  교체 이미지(img[data-alt][data-src])가 실제로 있을 때만 켜집니다.
   - .morph       호버 변형. 터치 기기에서는 탭으로 전환 */
(function(){
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* WORK 복귀 */
  var home = new URL(document.querySelector('[data-back]') ? document.querySelector('[data-back]').getAttribute('href') : '../', location.href);
  [].forEach.call(document.querySelectorAll('[data-back]'), function(a){
    a.addEventListener('click', function(e){
      if(e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      try{
        var ref = document.referrer ? new URL(document.referrer) : null;
        if(ref && ref.origin === location.origin && ref.pathname === home.pathname && history.length > 1){
          e.preventDefault(); history.back();
        }
      }catch(_){}
    });
  });

  /* 맨 위로 */
  var top = document.querySelector('.dp-top'), hero = document.querySelector('.dp-hero');
  if(top){
    var onScroll = function(){ top.classList.toggle('is-on', scrollY > (hero ? hero.offsetHeight * .6 : innerHeight * .6)); };
    top.addEventListener('click', function(){
      scrollTo({top:0, behavior: calm ? 'auto' : 'smooth'});
      if(hero) hero.focus({preventScroll:true});
    });
    addEventListener('scroll', onScroll, {passive:true}); onScroll();
  }

  /* 이미지 교체 */
  [].forEach.call(document.querySelectorAll('.swap'), function(box){
    var alt = box.querySelector('img[data-alt]');
    if(!alt || !alt.getAttribute('data-src')) return;
    var probe = new Image();
    probe.onload = function(){
      alt.src = probe.src; box.setAttribute('data-ready', '');
      if(box.getAttribute('data-swap') === 'click'){
        box.setAttribute('aria-pressed', 'false');
        box.addEventListener('click', function(){
          var on = !box.classList.contains('is-alt');
          box.classList.toggle('is-alt', on); box.setAttribute('aria-pressed', String(on));
        });
      } else {
        var go = function(){ setTimeout(function(){ box.classList.add('is-alt'); }, 800); };
        if('IntersectionObserver' in window){
          var io = new IntersectionObserver(function(es){
            if(es[0].isIntersecting){ io.disconnect(); go(); }
          }, {threshold:.35});
          io.observe(box);
        } else go();
      }
    };
    probe.onerror = function(){ alt.remove(); };
    probe.src = alt.getAttribute('data-src');
  });

  /* 터치 기기: 호버 변형을 탭으로 */
  if(matchMedia('(hover: none)').matches){
    [].forEach.call(document.querySelectorAll('.morph,[data-tap]'), function(el){
      el.addEventListener('click', function(){ el.classList.toggle('is-on'); });
    });
  }
})();
