(function(){
  var menuButton=document.querySelector('.menu-toggle');
  var menu=document.querySelector('.menu-panel');
  var topButton=document.querySelector('.top-link');
  var processCards=document.querySelectorAll('.process-card');
  if(menuButton&&menu){
    function setMenu(open){
      menu.classList.toggle('is-open',open);
      menuButton.setAttribute('aria-expanded',String(open));
      menuButton.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
      document.body.classList.toggle('menu-open',open);
    }
    menuButton.addEventListener('click',function(){setMenu(menuButton.getAttribute('aria-expanded')!=='true');});
    menu.addEventListener('click',function(event){
      if(event.target===menu){setMenu(false);return;}
      if(event.target.closest('a'))setMenu(false);
    });
    document.addEventListener('keydown',function(event){if(event.key==='Escape'&&menu.classList.contains('is-open')){setMenu(false);menuButton.focus();}});
  }
  if(topButton){
    topButton.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});
    var updateTop=function(){topButton.classList.toggle('is-visible',window.scrollY>window.innerHeight*.55);};
    window.addEventListener('scroll',updateTop,{passive:true});updateTop();
  }
  processCards.forEach(function(card){
    card.addEventListener('click',function(){
      var active=!card.classList.contains('is-active');
      card.classList.toggle('is-active',active);
      card.setAttribute('aria-pressed',String(active));
    });
  });
  if('IntersectionObserver' in window){
    var observer=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}});
    },{threshold:.12});
    document.querySelectorAll('.section-heading,.intro__art,.discovery__art,.process-card,.approach__visual,.poster').forEach(function(el){el.classList.add('reveal');observer.observe(el);});
  }
})();