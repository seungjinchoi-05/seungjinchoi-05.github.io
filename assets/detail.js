/* 프로젝트 상세 공통 동작
   - .dp-top      표지를 지나면 노출, 누르면 맨 위로
   - .morph       호버 변형. 터치 기기에서는 탭으로 전환 */
(function(){
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
