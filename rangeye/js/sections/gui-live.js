window.RANGEYE.register('gui-live', function(section,R){
 const g=R.sections.gui.api, ov=n=>g.overlay(n), root=document.querySelector('[data-section="gui"]');
 const S=3, lime='#BFF634';
 function el(n,tag,x,y,w,h,cls,txt){const a=document.createElement(tag);a.className=cls||'';Object.assign(a.style,{left:x*S+'px',top:y*S+'px',width:w*S+'px',height:h*S+'px'});if(txt)a.textContent=txt;ov(n).append(a);return a;}
 function num(n,x,y,w,h,size,txt,color){let a=el(n,'span',x,y,w,h,'live-num',txt);a.style.fontSize=size*S+'px';a.style.color=color||'#f5f7fa';return a;}
 function svg(n,html){let a=el(n,'div',0,0,1920,360,'live-svg');a.innerHTML='<svg viewBox="0 0 1920 360" width="100%" height="100%">'+html+'</svg>';return a;}
 function button(n,x,y,w,h,label,fn){let a=el(n,'button',x,y,w,h,'live-hit');a.setAttribute('aria-label',label);a.title=label;a.onclick=fn;return a;}
 function note(n,txt){let a=ov(n).querySelector('.live-note');if(!a)a=el(n,'div',1040,15,580,25,'live-note');a.textContent=txt;clearTimeout(a.timer);a.timer=setTimeout(()=>a.textContent='',2400);}
 for(const [n,f] of Object.entries({cluster:'home',home:'home',ecology:'ecology',patrol:'patrol',wildlife:'wildlife'}))g.screens[n].querySelector('img').src='assets/img/gui/'+f+'-live.webp';
 const speed=num('cluster',355,155,90,57,56,'58'), rpm=num('cluster',716,197,30,16,12,'4.5'), dist=num('cluster',577,188,40,18,17,'80', '#ff3434');
 const arc=svg('cluster','<circle cx="400" cy="181" r="93" fill="none" stroke="#BFF634" stroke-width="4" stroke-linecap="round" stroke-dasharray="220 585" transform="rotate(136 400 181)"/>').querySelector('circle');
 const counts=[num('home',1200,280,25,20,17,'24'),num('home',1248,280,20,20,17,'6'),num('home',1297,280,20,20,17,'2')];
 el('home','div',1463,70,5,5,'live-dot');
 button('home',840,216,164,98,'순찰 구역',()=>g.scrollToStep('ecology'));button('home',1015,216,164,98,'담당 개체',()=>g.scrollToStep('wildlife'));button('home',1190,216,164,98,'관리 현황',()=>g.scrollToStep('wildlife'));button('home',1365,45,250,269,'열화상 센서',()=>g.scrollToStep('wildlife'));
 const progress=num('ecology',1637,105,65,24,21,'60%',lime);
 const route=svg('ecology','<path id="live-route" d="M1280 265 Q1285 229 1322 186 Q1341 156 1333 145 L1322 132 Q1347 118 1348 94" fill="none" stroke="#BFF634" stroke-width="3" stroke-linecap="round"/><circle id="live-car" r="6" fill="#BFF634" stroke="white" stroke-width="1.5"/>');
 const path=route.querySelector('path'), car=route.querySelector('circle'), len=path.getTotalLength();path.style.strokeDasharray=len;
 let running=true,elapsed=8142;const clock=num('patrol',857,284,60,19,14,'02:15:42');
 button('patrol',1465,282,74,26,'순찰 시작',()=>{running=true;note('patrol','순찰 진행 중');});button('patrol',1543,282,74,26,'일시정지',()=>{running=false;note('patrol','순찰 일시정지');});button('patrol',1621,282,74,26,'순찰 완료',()=>{running=false;note('patrol','순찰 완료 · 시뮬레이션');});button('patrol',1705,282,74,26,'일지 저장',()=>{localStorage.setItem('rangeye-demo-log',String(elapsed));note('patrol','일지 저장 완료 · 데모');});button('patrol',1784,282,87,26,'보고하기',()=>note('patrol','보고 완료 · 데모 (실제 전송 없음)'));
 const video=el('wildlife-detect','video',0,0,800,360,'live-video');video.src='assets/video/drive.mp4';video.muted=true;video.playsInline=true;video.preload='metadata';video.playbackRate=.7;
 const detect=svg('wildlife-detect','<g id="deer-box"><rect fill="none" stroke="#BFF634" stroke-width="1.5"/><text fill="#BFF634" font-size="10">DEER</text></g><g id="boar-box"><rect fill="none" stroke="#ff4343" stroke-width="1.5"/><text fill="#ff4343" font-size="10">WILD BOAR</text></g>');
 const fg=el('wildlife-detect','img',0,0,800,360,'live-fg');fg.src='assets/img/gui/detect-ui.webp';
 const ws=num('wildlife-detect',355,155,90,57,56,'58');ws.style.background='#081738';const wd=num('wildlife-detect',577,188,40,18,17,'80','#ff3434');wd.style.background='#11171b';const wr=num('wildlife-detect',716,197,30,16,12,'4.5');wr.style.background='#17191a';
 const temp=num('wildlife',1286,71,45,22,20,'38.4'), activity=num('wildlife',1285,175,56,37,38,'58');el('wildlife','div',1081,70,5,5,'live-dot');
 const graph=svg('wildlife','<path d="M1409 250 Q1480 204 1525 185 T1630 217 Q1655 221 1717 188 T1810 245 Q1840 251 1870 235" fill="none" stroke="#e6f5ff" stroke-width="2"/><circle r="4" fill="#BFF634"/>');const gp=graph.querySelector('path'),gc=graph.querySelector('circle'),gl=gp.getTotalLength();
 for(const n of ['home','ecology','patrol','wildlife'])for(const [x,w,target] of [[1138,60,'home'],[1230,78,'ecology'],[1320,82,'wildlife'],[1418,80,'patrol']])button(n,x,329,w,31,target,()=>g.scrollToStep(target));
 let step=g.getActive(), start=performance.now(), visible=false, last=0;
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)video.pause();else if(step==='wildlife')video.play().catch(()=>{});},{threshold:.15});io.observe(root);
 g.onChange(n=>{step=n;start=performance.now();if(n==='wildlife'){video.currentTime=0;if(visible)video.play().catch(()=>{});}else video.pause();});
 function box(id,x,y,w,h,label){const a=detect.querySelector(id),r=a.querySelector('rect'),t=a.querySelector('text');for(const [k,v] of Object.entries({x,y,width:w,height:h}))r.setAttribute(k,v);t.setAttribute('x',x);t.setAttribute('y',y-5);t.textContent=label;}
 function tick(now){requestAnimationFrame(tick);if(!visible||now-last<45)return;let dt=last?Math.min((now-last)/1000,.1):0;last=now;let t=(now-start)/1000, p=Math.min(t/6,1), v=Math.round(58-9*p+2*Math.sin(t));speed.textContent=v;rpm.textContent=(4.5-.7*p+.15*Math.sin(t)).toFixed(1);dist.textContent=Math.round(80-28*p);arc.style.strokeDasharray=(v/60*220)+' 585';
 if(step==='home'){counts[0].textContent=24;counts[1].textContent=6;counts[2].textContent=2;}
 if(step==='ecology'){let q=Math.min(.6+t*.035,.94),pt=path.getPointAtLength(len*q);progress.textContent=Math.round(q*100)+'%';path.style.strokeDashoffset=len*(1-q);car.setAttribute('cx',pt.x);car.setAttribute('cy',pt.y);}
 if(step==='patrol'){if(running)elapsed+=dt;clock.textContent=[Math.floor(elapsed/3600),Math.floor(elapsed/60)%60,Math.floor(elapsed)%60].map(x=>String(x).padStart(2,'0')).join(':');}
 if(step==='wildlife'){let q=Math.min(video.currentTime/5,1);box('#deer-box',320-65*q,185-12*q,25+35*q,43+45*q,'DEER');box('#boar-box',448+42*q,192-5*q,45+38*q,28+20*q,'WILD BOAR');ws.textContent=Math.round(58-38*q);wd.textContent=Math.round(80-55*q);wr.textContent=(4.5-2.7*q).toFixed(1);temp.textContent=(38.4+.1*Math.sin(t*.5)).toFixed(1);activity.textContent=Math.round(58+2*Math.sin(t*.7));let pt=gp.getPointAtLength(gl*((t%8)/8));gc.setAttribute('cx',pt.x);gc.setAttribute('cy',pt.y);}
 }requestAnimationFrame(tick);
});
