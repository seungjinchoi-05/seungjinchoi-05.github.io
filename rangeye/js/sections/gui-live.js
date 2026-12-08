window.RANGEYE.register('gui-live', function(section,R){
 const g=R.sections.gui.api, ov=n=>g.overlay(n), root=document.querySelector('[data-section="gui"]');
 const S=3, lime='#BFF634';
 function el(n,tag,x,y,w,h,cls,txt){const a=document.createElement(tag);a.className=cls||'';Object.assign(a.style,{left:x*S+'px',top:y*S+'px',width:w*S+'px',height:h*S+'px'});if(txt)a.textContent=txt;ov(n).append(a);return a;}
 function num(n,x,y,w,h,size,txt,color){let a=el(n,'span',x,y,w,h,'live-num',txt);a.style.fontSize=size*S+'px';a.style.color=color||'#f5f7fa';return a;}
 // 큰 숫자(속도·평균 활동량): 원본 GUI의 넓은 숫자 폭에 맞춤
 function big(a){a.classList.add('live-num--big');return a;}
 // 거리 단위 m (원본 GUI 위치)
 function unit(n){const a=num(n,601.8,194.6,12,10,9.7,'m','#ff3434');a.classList.add('live-unit');return a;}
 function svg(n,html){let a=el(n,'div',0,0,1920,360,'live-svg');a.innerHTML='<svg viewBox="0 0 1920 360" width="100%" height="100%">'+html+'</svg>';return a;}
 function button(n,x,y,w,h,label,fn){let a=el(n,'button',x,y,w,h,'live-hit');a.setAttribute('aria-label',label);a.title=label;a.onclick=fn;return a;}
 function note(n,txt){let a=ov(n).querySelector('.live-note');if(!a)a=el(n,'div',1040,15,580,25,'live-note');a.textContent=txt;clearTimeout(a.timer);a.timer=setTimeout(()=>a.textContent='',2400);}
 for(const [n,f] of Object.entries({cluster:'home',home:'home',ecology:'ecology',patrol:'patrol',wildlife:'wildlife'}))g.screens[n].querySelector('img').src='assets/img/gui/'+f+'-live.webp';
 const speed=big(num('cluster',353.85,155,90,57,56,'58')), rpm=num('cluster',717.83,198.43,30,16,13.79,'4.5'), dist=num('cluster',577.47,187.69,40,18,17.91,'80', '#ff3434');
 unit('cluster'); speed.classList.add('live-num--speed');
 // 속도 게이지 원호: 원본 GUI에서 측정한 중심·반지름·시작각 (58km/h = 218.8)
 const ARC_PER_KMH=218.8/58;
 const arc=svg('cluster','<circle cx="398.6" cy="179.2" r="90.7" fill="none" stroke="#BFF634" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="218.8 570" transform="rotate(134.4 398.6 179.2)"/>').querySelector('circle');
 const counts=[num('home',1200.85,281.23,25,20,17.4,'24'),num('home',1249.5,281.2,20,20,17.4,'6'),num('home',1298.1,281.23,20,20,17.4,'2')];
 el('home','div',1463,70,5,5,'live-dot');
 button('home',840,216,164,98,'순찰 구역',()=>g.scrollToStep('ecology'));button('home',1015,216,164,98,'담당 개체',()=>g.scrollToStep('wildlife'));button('home',1190,216,164,98,'관리 현황',()=>g.scrollToStep('wildlife'));button('home',1365,45,250,269,'열화상 센서',()=>g.scrollToStep('wildlife'));
 const progress=num('ecology',1638.02,105.69,65,24,21.04,'60%',lime);
 const route=svg('ecology','<path id="live-route" d="M1280 265 Q1285 229 1322 186 Q1341 156 1333 145 L1322 132 Q1347 118 1348 94" fill="none" stroke="#BFF634" stroke-width="3" stroke-linecap="round"/><circle id="live-car" r="6" fill="#BFF634" stroke="white" stroke-width="1.5"/>');
 const path=route.querySelector('path'), car=route.querySelector('circle'), len=path.getTotalLength();path.style.strokeDasharray=len;
 let running=true,elapsed=8142;const clock=num('patrol',858.47,285.8,60,19,14.62,'02:15:42');
 button('patrol',1465,282,74,26,'순찰 시작',()=>{running=true;note('patrol','순찰 진행 중');});button('patrol',1543,282,74,26,'일시정지',()=>{running=false;note('patrol','순찰 일시정지');});button('patrol',1621,282,74,26,'순찰 완료',()=>{running=false;note('patrol','순찰 완료 · 시뮬레이션');});button('patrol',1705,282,74,26,'일지 저장',()=>{localStorage.setItem('rangeye-demo-log',String(elapsed));note('patrol','일지 저장 완료 · 데모');});button('patrol',1784,282,87,26,'보고하기',()=>note('patrol','보고 완료 · 데모 (실제 전송 없음)'));
 // 영상: 원본 비율(16:9) 유지, 클러스터 영역(800×360)에 cover 배치 → 표시 좌표 = 영상px × 0.625, y −45
 const video=el('wildlife-detect','video',0,0,800,360,'live-video');video.src='assets/video/drive.mp4';video.muted=true;video.playsInline=true;video.preload='metadata';video.playbackRate=.7;
 const detect=svg('wildlife-detect','<g id="deer-box"><rect fill="none" stroke="#BFF634" stroke-width="1.5"/><text fill="#BFF634" font-size="10"><tspan>DEER</tspan><tspan dy="10">0.89</tspan></text></g><g id="boar-box"><rect fill="none" stroke="#ff4343" stroke-width="1.5"/><text fill="#ff4343" font-size="10"><tspan>WILD BOAR</tspan><tspan dy="10">0.86</tspan></text></g>');
 const fg=el('wildlife-detect','img',0,0,800,360,'live-fg');fg.src='assets/img/gui/detect-ui-live.webp'; // 숫자·속도 원호를 지운 클러스터 UI
 const warc=svg('wildlife-detect','<circle cx="398.6" cy="179.2" r="90.7" fill="none" stroke="#BFF634" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="218.8 570" transform="rotate(134.4 398.6 179.2)"/>').querySelector('circle');
 const ws=big(num('wildlife-detect',353.85,155,90,57,56,'58')), wd=num('wildlife-detect',577.47,187.69,40,18,17.91,'80','#ff3434'), wr=num('wildlife-detect',717.83,198.43,30,16,13.79,'4.5');
 unit('wildlife-detect'); ws.classList.add('live-num--speed');
 const temp=num('wildlife',1287.6,70.3,45,22,21.4,'38.4'), activity=big(num('wildlife',1286.49,171.44,56,37,41.63,'58'));el('wildlife','div',1081,70,5,5,'live-dot');
 // 활동량 그래프: 원본 GUI의 '전체 평균' 곡선 좌표를 따라 표시점 이동 (선은 원본 이미지 사용)
 const graph=svg('wildlife','<path d="M1410 249 L1416 245.3 L1422 241.7 L1428 238 L1434 234.7 L1440 230.7 L1446 227 L1452 223.3 L1458 219.7 L1464 215.7 L1470 212 L1476 208.3 L1482 204.7 L1488 201.7 L1494 198.3 L1500 194.7 L1506 191.7 L1512 188.7 L1518 186.3 L1524 184 L1530 184.3 L1536 184.3 L1542 185 L1548 186.3 L1554 188 L1560 189.7 L1566 191.7 L1572 194 L1578 197 L1584 200 L1590 203 L1596 206 L1602 208.3 L1608 210.7 L1614 213 L1620 215 L1626 216.3 L1632 217.3 L1638 217.3 L1644 216.3 L1650 213.7 L1656 210 L1662 206.3 L1668 202 L1674 198.7 L1680 196 L1686 193.7 L1692 191 L1698 189 L1704 187.7 L1710 187 L1716 186.3 L1722 189.3 L1728 192.3 L1734 196.3 L1740 201 L1746 205.7 L1752 210 L1758 214.3 L1764 218.7 L1770 222.7 L1776 227 L1782 231 L1788 234.7 L1794 237.7 L1800 240 L1806 242.3 L1812 244 L1818 245.3 L1824 246.3 L1830 246.3 L1836 246.3 L1842 245 L1848 243 L1854 241 L1860 238.7 L1866 236.3 L1870 235" fill="none" stroke="none"/><circle r="4" fill="#BFF634"/>');const gp=graph.querySelector('path'),gc=graph.querySelector('circle'),gl=gp.getTotalLength();
 for(const n of ['home','ecology','patrol','wildlife'])for(const [x,w,target] of [[1138,60,'home'],[1230,78,'ecology'],[1320,82,'wildlife'],[1418,80,'patrol']])button(n,x,329,w,31,target,()=>g.scrollToStep(target));
 let step=g.getActive(), start=performance.now(), visible=false, last=0;
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)video.pause();else if(step==='wildlife')video.play().catch(()=>{});},{threshold:.15});io.observe(root);
 g.onChange(n=>{step=n;start=performance.now();if(n==='wildlife'){video.currentTime=0;if(visible)video.play().catch(()=>{});}else video.pause();});
 // 감지 박스: drive.mp4 프레임에서 추적한 동물 위치(0.25초 간격, 표시 좌표) → 재생 시간으로 보간
 const TRACK_DEER=[[326.4,191.9,21.8,40.6],[326.2,191.9,21.8,40.6],[324.4,191.9,23.8,40.6],[321.2,186.2,23.8,44.4],[317.5,184.4,24.4,43.8],[313.8,185.0,24.4,45.6],[310.6,186.2,25.0,46.9],[307.5,186.9,26.2,49.4],[303.8,188.8,28.1,53.8],[299.4,190.0,28.8,53.8],[293.8,187.5,33.1,60.0],[292.5,183.1,31.9,68.8],[285.0,181.2,36.2,65.6],[280.0,181.2,37.5,76.2],[273.1,183.1,39.4,81.2],[266.9,180.6,41.9,87.5],[260.0,175.6,44.4,93.1],[252.5,172.5,46.9,99.4],[243.1,170.6,50.0,106.2],[231.2,168.8,53.8,114.4],[216.9,169.4,56.2,126.2]];
 const TRACK_BOAR=[[440.6,198.1,35.0,27.5],[442.5,200.6,34.4,28.1],[442.5,198.1,38.1,29.4],[445.0,193.1,38.8,30.0],[443.1,190.0,44.4,33.8],[443.8,191.2,44.4,31.9],[445.0,193.8,48.8,35.6],[448.1,195.6,51.2,34.4],[450.0,197.5,53.1,34.4],[451.2,198.1,56.2,33.8],[453.1,196.2,60.6,40.6],[456.9,193.8,65.6,41.2],[461.2,192.5,66.2,43.1],[466.2,192.5,68.8,44.4],[471.9,195.0,72.5,43.1],[476.9,193.8,77.5,44.4],[483.8,189.4,81.2,48.1],[490.0,186.9,86.2,51.2],[495.6,185.6,89.4,54.4],[501.9,183.8,98.1,57.5],[510.6,185.6,102.5,61.2]];
 function at(tr,t){const f=Math.max(0,Math.min(tr.length-1,t*4)),i=Math.min(tr.length-2,Math.floor(f)),k=f-i;return tr[i].map((v,j)=>v+(tr[i+1][j]-v)*k);}
 function box(id,b){const a=detect.querySelector(id),r=a.querySelector('rect'),t=a.querySelector('text'),[x,y,w,h]=b;for(const [k,v] of Object.entries({x,y,width:w,height:h}))r.setAttribute(k,v);t.setAttribute('x',x);t.setAttribute('y',y-15);t.querySelectorAll('tspan').forEach(s=>s.setAttribute('x',x));}
 function tick(now){requestAnimationFrame(tick);if(!visible||now-last<45)return;let dt=last?Math.min((now-last)/1000,.1):0;last=now;let t=(now-start)/1000, p=Math.min(t/6,1), v=Math.round(58-9*p+2*Math.sin(t));speed.textContent=v;rpm.textContent=(4.5-.7*p+.15*Math.sin(t)).toFixed(1);dist.textContent=Math.round(80-28*p);arc.style.strokeDasharray=(v*ARC_PER_KMH)+' 570';
 if(step==='home'){counts[0].textContent=24;counts[1].textContent=6;counts[2].textContent=2;}
 if(step==='ecology'){let q=Math.min(.6+t*.035,.94),pt=path.getPointAtLength(len*q);progress.textContent=Math.round(q*100)+'%';path.style.strokeDashoffset=len*(1-q);car.setAttribute('cx',pt.x);car.setAttribute('cy',pt.y);}
 if(step==='patrol'){if(running)elapsed+=dt;clock.textContent=[Math.floor(elapsed/3600),Math.floor(elapsed/60)%60,Math.floor(elapsed)%60].map(x=>String(x).padStart(2,'0')).join(':');}
 if(step==='wildlife'){let vt=video.currentTime,q=Math.min(vt/5,1);box('#deer-box',at(TRACK_DEER,vt));box('#boar-box',at(TRACK_BOAR,vt));let wv=Math.round(58-38*q);ws.textContent=wv;warc.style.strokeDasharray=(wv*ARC_PER_KMH)+' 570';wd.textContent=Math.round(80-55*q);wr.textContent=(4.5-2.7*q).toFixed(1);temp.textContent=(38.4+.1*Math.sin(t*.5)).toFixed(1);activity.textContent=Math.round(58+2*Math.sin(t*.7));let pt=gp.getPointAtLength(gl*((t%8)/8));gc.setAttribute('cx',pt.x);gc.setAttribute('cy',pt.y);}
 }requestAnimationFrame(tick);
});
