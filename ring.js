// The static photo is always the final frame. Only the moving lid is drawn over it.
(() => {
  const box = document.querySelector('.ring-photo');
  const photo = box.querySelector('img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  const canvas = document.createElement('canvas');
  canvas.width = 854;
  canvas.height = 1280;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if (!ctx) return;

  // Anchor points measured in the original 854 × 1280 frame.
  const hinge = [[130,810],[273,686]];
  const hand = new Path2D('M0 704 Q58 647 85 698 Q117 772 22 805 L0 817Z M0 818 C100 792 206 801 257 813 C354 826 371 853 425 861 C507 866 560 887 626 923 L646 1110 H0Z');
  const mask = new Path2D('M0 324L375 320L348 643Q308 656 284 645L270 685L151 808L0 811Z');
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  function paint(points,fill,edge,width=1) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
    if (edge) {
      ctx.lineWidth=width;
      ctx.strokeStyle=edge;
      ctx.stroke();
    }
  }
  function shade(a,b,...stops) {
    const g=ctx.createLinearGradient(...a,...b);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }

  // Continue the defocused shoreline behind the raised lid, using adjacent rows.
  function backdrop(){
    const plate=document.createElement('canvas');
    plate.width=854;
    plate.height=1280;
    const c=plate.getContext('2d');
    c.drawImage(photo,0,0);
    const pixels=c.getImageData(0,0,854,830);
    const source=pixels.data.slice();
    const sample=(x,y,k)=>source[4*(854*Math.round(y)+x)+k];
    for(let y=320;y<811;y++){
      for(let x=0;x<375;x++){
        const right= Math.min(550,y+(375-x)*.44);
        const t=Math.min(1,Math.max(0,(y-330)/55))*Math.min(1,(375-x)/48);
        const warmth=Math.max(0,1-x/375);
        const depth=smooth((y-450)/265);
        for(let k=0;k<3;k++){
          const idx=4*(854*y+x)+k;
          const sea=sample(375,right,k)-warmth*[43,53,60][k];
          const near=[154,115,91][k]+x*.133;
          pixels.data[idx]=source[idx]*(1-t)+(sea*(1-depth)+near*depth)*t;
        }
      }
    }
    c.putImageData(pixels,0,0);
    // Keep the fold of the hand behind the pivot, without a detached fingertip.
    c.save();
    c.filter='blur(5px)';
    c.beginPath();
    c.moveTo(-26,706);
    c.bezierCurveTo(57,606,202,675,306,701);
    c.lineTo(180,823);
    c.lineTo(-5,824);
    c.fillStyle=shade([60,643],[90,773],'#c18a68','#592720','#2a110f');
    c.fill();
    c.restore();
    return plate;
  }
  let plate;
  function draw(t,elapsed=0) {
    ctx.clearRect(0,0,854,1280);

    ctx.save();
    ctx.clip(mask);
    ctx.drawImage(plate,0,0);
    ctx.save();
    ctx.clip(new Path2D('M294 557Q358 595 310 638L281 646Z'));
    ctx.globalAlpha=smooth((t-.72)/.25);
    ctx.drawImage(photo,0,0);
    ctx.restore();
    ctx.restore();
    // Two projected radial vectors describe the lid rotating about the back edge.
    const a=(1-(1-t)**1.25)*Math.PI/2, c=Math.cos(a), s=Math.sin(a);
    const point=(i,r,z)=>{
      const [x,y]=hinge[i];
      const u=c*r-s*z, v=s*r+c*z;
      return [x+u*(i?328:347)+v*(i?46:34), y+u*(i?56:60)-v*(i?282:320)];
    };
    const A=point(0,0,0),B=point(1,0,0),C=point(1,1,0),D=point(0,1,0);
    const E=point(0,0,.32),F=point(1,0,.32),G=point(1,1,.32),H=point(0,1,.32);
    // The photographed lid tapers towards the hinge. Match its four rim corners.
    H[1]-=19*s;
    G[1]-=11*s;
    E[1]-=9*s;
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    // Moving cast shadow stays inside the case.
    paint([A,B,[307,726],[596,742],[474,868],A],shade(A,[545,813],'rgba(21,8,2,'+(.78*c)+')','rgba(18,9,3,'+(.58*c*c)+')','rgba(30,14,5,0)'));
    ctx.save();
    ctx.clip(new Path2D('M0 290H680V920H0Z'));
    const inside=(D[0]-A[0])*(B[1]-A[1])-(D[1]-A[1])*(B[0]-A[0])>0;
    if(inside){
      paint([A,B,C,D],shade(A,C,'#3b3029','#887968','#988e82'),'#968774',3);
      paint([mix(A,C,.028),mix(B,D,.027),mix(C,A,.038),mix(D,B,.036)],
        shade(A,C,'#11080b','#0d0609','#10090b'),'#241514',3);
    }else{
      ctx.beginPath();
      ctx.moveTo(...E);
      ctx.lineTo(...F);
      ctx.lineTo(...mix(G,F,.025));
      ctx.lineTo(...mix(H,E,.084));
      const center=mix(E,H,.52);
      ctx.quadraticCurveTo(center[0]-s*11,center[1]-c*16,...E);
      ctx.fillStyle=shade(E,G,'#776d61','#aca193','#cfc4b0');
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle=shade(E,F,'#3b2b2144','#ffefcd11','#fff1d033');
      ctx.fillRect(0,200,700,780);
      ctx.restore();
    }
    // Rounded crown and padded lip, projected in the same coordinate system as the hinge.
    const tip=mix(H,D,.21);
    const rear=mix(G,C,.07);
    const edge=mix(H,E,.084);
    const back=mix(G,F,.025);
    const mid=mix(edge,E,.48);
    const crown=[mid[0]-s*11,mid[1]-c*16];
    const bend=(p,q)=>ctx.quadraticCurveTo(...p,...q);
    ctx.beginPath();
    ctx.moveTo(...A);
    ctx.lineTo(...D);
    ctx.lineTo(...tip);
    bend(H,edge);
    bend(crown,E);
    ctx.closePath();
    ctx.fillStyle=shade(A,D,'#3a2a27','#564a41','#64594f','#6f665b');
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle=shade(D,H,'#a8998050','#9c897310','#2a1a1738');
    ctx.fillRect(0,240,680,700);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(...D);
    ctx.lineTo(...C);
    ctx.lineTo(...rear);
    bend(G,back);
    ctx.lineTo(...edge);
    bend(H,tip);
    ctx.closePath();
    ctx.fillStyle=shade(D,C,'#716a61','#8f867a','#a39888');
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle=shade(D,H,'#30282544','#85868538','#e4dfce50');
    ctx.fillRect(0,240,680,700);
    ctx.restore();
    // Specular roll around the curved end of the lid.
    ctx.beginPath();
    ctx.moveTo(...tip);
    bend(H,edge);
    ctx.lineTo(...back);
    bend(G,rear);
    ctx.closePath();
    ctx.fillStyle=shade(tip,edge,'#898175','#aba193','#c2b6a4');
    ctx.fill();
    ctx.strokeStyle='#e2d5be88';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(...edge);
    ctx.lineTo(...back);
    ctx.stroke();
    paint([D,C,mix(C,G,.085),mix(D,H,.085)],shade(D,C,'#564d47','#837a6e','#aa9b85'));

    ctx.fillStyle='#ffedce';
    ctx.beginPath();
    ctx.arc(...(inside?C:back),2.6,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    // Retain the original foreground fingers above the hinge.
    ctx.save();
    ctx.clip(hand);
    ctx.drawImage(photo,0,0);
    ctx.restore();
    canvas.style.opacity=String(1-smooth((elapsed-2250)/590));
  }
  let raf,observer;
  function finish(){
    cancelAnimationFrame(raf);
    canvas.hidden=true;
    box.classList.add('opened');
  }
  function play(){
    if (reduce.matches) return;
    cancelAnimationFrame(raf);
    box.classList.remove('opened');
    canvas.hidden=false;
    const start=performance.now();
    function frame(now){
      const elapsed=now-start-780;
      if(elapsed>=2840) return finish();
      if(elapsed>0 || now===start) draw(smooth(Math.min(.99999,elapsed/2680)),elapsed);
      raf=requestAnimationFrame(frame);
    }
    frame(start);
  }
  photo.decode().then(()=>{
    plate=backdrop();
    draw(0);
    box.append(canvas);
    observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      if(reduce.matches) finish();
      else play();
    },{threshold:.28});
    observer.observe(box);
    reduce.addEventListener('change',()=>{if(reduce.matches) finish()});
  }).catch(()=>canvas.remove());
})();





