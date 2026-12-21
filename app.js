// Pearls live at the edges of the invitation.
const groups = {
  '.dress .keepsake': [[100,17,15],[102,23,8],[-1,72,10],[0,78,24],[4,83,12]],
  'footer .keepsake': [[0,22,18],[-2,30,9],[99,68,10],[100,77,24],[97,84,12]],
  '.cover': [[6,13,24],[9,9,12],[4,19,10],[89,91,21],[94,86,13],[85,94,9]],
};
for(const [selector,pearls] of Object.entries(groups)){
  const section=document.querySelector(selector);
  pearls.forEach(([x,y,d],i)=>{
    const bead=document.createElement('span');
    bead.className='pearl';
    bead.setAttribute('aria-hidden','true');
    bead.style.cssText='left:'+x+'%;top:'+y+'%;--size:'+d+'px;--delay:'+(i*.27+.38)+'s';
    section.append(bead);
  });
}
if ('IntersectionObserver' in window) {
  function stagger(selector,first,gap){
    document.querySelectorAll(selector).forEach((el,i)=>{
      el.style.setProperty('--delay', (first + gap*i)+'s');
    });
  }
  stagger('.calendar tbody tr',.32,.145);
  stagger('.counter span',.25,.2);
  stagger('.palette li',.35,.355);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -7% 0px'});
  document.querySelectorAll('[data-show]:not(.plan li)').forEach(el => observer.observe(el));
  const plan=document.querySelector('.plan');
  const rows=Array.from(plan.querySelectorAll('li'));
  const line=plan.querySelector('.curve');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let distance=0,target=0,frame=0,last=0;
  function trace(now){
    const elapsed=Math.min(50,now-last);
    last=now;
    distance=Math.min(target, distance+elapsed/3200);
    line.style.setProperty('--extent',distance*100+'%');
    rows.forEach((row,i)=>{
      if(distance>=(i+.48)/rows.length) row.classList.add('visible');
    });
    frame=distance<target?requestAnimationFrame(trace):0;
  }
  function advance(){
    const rect=plan.getBoundingClientRect();
    const seen=(innerHeight*.91-rect.top)/rect.height;
    if (seen<0) return;
    target=Math.max(target,Math.min(1,seen));
    if(reduced.matches) distance=target;
    if(!frame && distance<1){
      last=performance.now();
      frame=requestAnimationFrame(trace);
    }
    if(reduced.matches)trace(performance.now());
    if(target>=1){
      window.removeEventListener('scroll',advance);
      window.removeEventListener('resize',advance);
    }
  }
  window.addEventListener('scroll',advance,{passive:true});
  window.addEventListener('resize',advance);
  advance();
  document.documentElement.classList.add('js');
}

// До уточнения города используем местное время устройства.

const start = new Date(2027, 6, 3, 16, 30);
const counter = document.querySelector('.counter');
const digits = counter.querySelectorAll('b');
const labels = counter.querySelectorAll('small');
const units = [
  ['день','дня','дней'],
  ['час','часа','часов'],
  ['минута','минуты','минут'],
  ['секунда','секунды','секунд']
];
const plural = new Intl.PluralRules('ru');
let tick;
function update() {
  clearTimeout(tick);
  const remaining = start - Date.now();
  counter.hidden = remaining <= 0;
  if (counter.hidden || document.hidden) return;
  const seconds = Math.ceil(remaining / 1000);
  const values = [Math.floor(seconds / 86400),Math.floor(seconds / 3600) % 24,Math.floor(seconds / 60) % 60,seconds % 60];
  values.forEach((value,i) => {
    const next = String(value).padStart(2,'0');
    if (digits[i].textContent === next) return;
    digits[i].textContent = next;
    labels[i].textContent = units[i][{one:0,few:1,many:2}[plural.select(value)]];
  });
  tick = setTimeout(update, remaining % 1000 + 10);
}
update();
document.addEventListener('visibilitychange',update);
window.addEventListener('pageshow',update);


