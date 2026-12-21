(() => {
  const door=document.querySelector('#welcome');
  const button=door.querySelector('button');
  if(!door.showModal || !button.animate || location.hash) return;
  for(const [x,y,delay] of [[92.2,2,.4],[88,19.5,2.1],[50.8,81.4,.9],[24,86,3.2],[36,49,1.55],[58,61,3.7]]){
    const glow=document.createElement('i');
    glow.style.cssText='left:'+x+'%;top:'+y+'%;--delay:'+delay+'s';
    door.querySelector('.glints').append(glow);
  }
  history.scrollRestoration='manual';
  window.scrollTo({top:0,behavior:'instant'});
  let active=false;
  async function open(){
    if(active) return;
    active=true;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate=(selector,frames,delay,duration)=>{
      const element=door.querySelector(selector);
      return element.animate(frames,{duration,delay,fill:'forwards',easing:'cubic-bezier(.36,.03,.24,1)'}).finished;
    };
    try{
      if(reduce){
        await animate('.scene',[{opacity:1},{opacity:0}],0,160);
      }else{

        // Locate the cover photo in scene coordinates, including mobile aspect ratios.
        const scene=door.querySelector('.scene');
        const photo=document.querySelector('.cover .photo img');
        const rising=door.querySelector('.rising');
        const w=scene.offsetWidth,h=scene.offsetHeight;
        const x=(innerWidth-w)/2,y=(innerHeight-h)/2;
        const end=photo.getBoundingClientRect();
        const scale=Math.min(.59*w/end.width,.52*h/end.height,.94);
        const dx=w*.497+x-end.left-end.width/2;
        const dy=h*.56+y-end.top;
        const lifted=h*.125+y-end.top;
        Object.assign(rising.style,{left:end.left-x+'px',top:end.top-y+'px',width:end.width+'px',height:end.height+'px'});
        const pose=(x,y,k)=>'translate3d('+x+'px,'+y+'px,0) scale('+k+')';
        const all=[
          animate('.hint',[{opacity:getComputedStyle(door.querySelector('.hint')).opacity},{opacity:0}],0,540),
          animate('.glints',[{opacity:1},{opacity:0}],0,780),
          animate('.wax',[
            {transform:'scale(1)',opacity:1},
            {transform:'scale(.966)',opacity:1,offset:.16},
            {transform:'scale(1.08) rotate(-4deg)',opacity:.94,offset:.5},
            {transform:'scale(1.15) rotate(-8deg)',opacity:0}],0,1200),
          animate('.mat',[{opacity:1},{opacity:0}],430,1420),
          animate('.interior',[{opacity:0},{opacity:1}],690,250),
          animate('.north',[{transform:'rotateX(0deg)'},{transform:'rotateX(-174deg)'}],720,1980),
          // Keep the photograph centred inside the pocket until the whole envelope dissolves.
          animate('.rising',[
            {transform:pose(dx,dy,scale),opacity:0,clipPath:'inset(0 0 62%)'},
            {transform:pose(dx,lifted,scale),opacity:1,clipPath:'inset(0)'}],2070,1940)
        ];
        await Promise.all(all);
        const dissolve=[{opacity:1},{opacity:0}];
        const fades=['.north','.pocket','.interior'].map(part=>animate(part,dissolve,0,1240));
        door.classList.add('unveiling');
        await Promise.all([
          ...fades,
          animate('.surround',dissolve,310,1660),
          animate('.rising',[
            {transform:pose(dx,lifted,scale)},
            {transform:pose(0,0,1)}],560,1540)
        ]);
        door.classList.add('landed');
        await animate('.rising',[{opacity:1},{opacity:0}],0,450);
      }
    }finally{
      door.close();
      door.remove();
    }
  }
  door.addEventListener('keydown',e=>{if(e.key==='Tab')door.classList.add('keyboard')});
  button.addEventListener('click',open);
  door.addEventListener('cancel',e=>{e.preventDefault();open()});
  const art=new Image();
  art.onerror=()=>door.close();
  art.src='assets/envelope.webp';
  door.showModal();
})();




