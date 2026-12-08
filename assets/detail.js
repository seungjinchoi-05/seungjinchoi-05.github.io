/* 프로젝트 상세 공통 동작
   - [data-back]  WORK 복귀: 홈에서 들어왔으면 브라우저 뒤로가기로 돌아가 스크롤·보기 방식을 그대로 복원,
                  직접 들어왔으면 홈의 #work 로 이동
   - .dp-top      표지를 지나면 노출, 누르면 맨 위로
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

  /* 터치 기기: 호버 변형을 탭으로 */
  if(matchMedia('(hover: none)').matches){
    [].forEach.call(document.querySelectorAll('.morph,[data-tap]'), function(el){
      el.addEventListener('click', function(){ el.classList.toggle('is-on'); });
    });
  }
})();
