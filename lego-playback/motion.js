const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function run(node, frames, duration) {
  node.animate(frames, {duration,iterations:Infinity});
}
function start(el) {
  el.classList.add('running');
  if (el.matches('video')) {
    el.muted = true;
    el.play().catch(()=>{el.controls=true});
  }
  if (el.matches('.devices')) {
    for (const [selector,wait,top,bottom] of [['.mobile',8000,16/3111,-2233/3111],['.laptop',7000,0,-1831/2474]]) {
      const duration=3100+wait;
      const frames=[[0,top],[1200,top],[1200+wait,bottom],[2200+wait,bottom],[duration,top]];
      run(el.querySelector(selector+' div img'), frames.map(([ms,y])=>({
        offset:ms/duration, transform:'translateY('+100*y+'%)', easing:'cubic-bezier(.45,0,.55,1)'
      })),duration);
    }
  }
  if (el.matches('.feed')) {
    const frames=[];
    for(let i=0;i<9;i++) for(const ms of [0,1400]) frames.push({
      offset:(i*2000+ms)/18010, transform:'translateX('+(-112.04*i)+'%)',easing:'ease-in-out'
    });
    frames.push({offset:1, transform:'translateX(-1008.36%)'});
    run(el.firstElementChild,frames,18010);
  }
  if (el.matches('.poster')) {
    const times=[0,400,880,930,1490,1540,2100,2150,2710,2760,3320,4920,5640];
    [...el.children].forEach((img,i)=>run(img,times.map((ms,k)=>({
      offset:ms/5640,opacity:(k===12?0:Math.floor(k/2))===i?1:0,easing:'ease-out'
    })),5640));
  }
}
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue;
    observer.unobserve(target);
    if(!reduced)start(target);
    else if(target.matches('video')){target.pause();target.controls=true}
    else if(target.matches('.poster'))target.lastElementChild.style.opacity=1;
  }
});
document.querySelectorAll('.poster,.devices,.flash,.stories,.feed,video').forEach(el=>{
  if(el.matches('video'))el.pause();
  observer.observe(el);
});
