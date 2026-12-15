/* A small projected lotus. All interaction stays inside this page. */
(() => {
  'use strict';
  const canvas = document.getElementById('lotus');
  const pen = canvas.getContext('2d');
  const motion = document.getElementById('motion-toggle');
  const bloom = document.getElementById('bloom');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'mental_health_detector_depth_motion_v1';
  let preference;
  try { preference = localStorage.getItem(key); } catch {}
  const {sin, cos, PI} = Math;
  let x = 0, y = 0, tx = 0, ty = 0, time = 0, last = 0, frame = 0;
  let visible = true, moving = true, pulse = 0, hue = 345, target = 345;
  function ellipse(a,b,w,h,fill,angle=0) {
    pen.beginPath();
    pen.ellipse(a,b,w,h,angle,0,2*PI);
    pen.fillStyle = fill;
    pen.fill();
  }
  function stops(gradient, colors) {
    colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1),c));
    return gradient;
  }
  function ripple(radius, opacity) {
    pen.beginPath();
    pen.ellipse(300,357,radius,radius*.215,0,0,2*PI);
    pen.strokeStyle = 'rgba(255,255,255,' + opacity + ')';
    pen.lineWidth = 2;
    pen.stroke();
  }
  function draw() {
    if (!pen) return;
    pen.setTransform(canvas.width/600,0,0,canvas.height/520,0,0);
    pen.clearRect(0,0,600,520);
    const breath = sin(time*1.05);
    const wave = sin(pulse*PI);
    const spin = x*.56 + .14*sin(time*.64) + wave*.32;
    const pitch = .39 + .12*y + .025*breath;
    const lift = 6*breath + 17*wave;
    // Water, reflected light and concentric rings.
    const wash = pen.createRadialGradient(300,355,0,300,355,295);
    pen.save();
    pen.translate(300,355);
    pen.scale(1,.36);
    pen.translate(-300,-355);
    ellipse(300,355,296,296,stops(wash,['#467e7966','#77bba744','#87cdb500']));
    pen.restore();
    for(let i=0;i<4;i++){
      const p=(time*.13+i/4)%1;
      ripple(65+p*228, .82*(1-p));
    }
    if(pulse) ripple(40+260*(1-pulse),pulse);
    ellipse(300,354,110-lift,14,'#32696426');
    for (let i=0;i<34;i++){
      const px=300+sin(i*72+time*.13)*(168+95*cos(i*73)) + x*12;
      const py=405-((i*87+time*(5+i%6))%365);
      const alpha= Math.min(1,(405-py)/35,(py-40)/40);
      pen.globalAlpha=alpha*(.64+.3*sin(time+i));
      ellipse(px,py,1+i%4,1+i%4,i%3?'#ffffff':'#e9a84c');
    }
    pen.globalAlpha=1;
    // Project concentric whorls from world coordinates into camera space.
    const project = (a,r,h,w=0) => {
      const u=r*cos(a)-w*sin(a), v=r*sin(a)+w*cos(a);
      const scale=820/(820-v*cos(pitch)-h*sin(pitch));
      return [300+u*scale+x*9,314-lift+(v*sin(pitch)-h*cos(pitch))*scale];
    };
    const petals=[];
    for(let layer=0;layer<4;layer++){
      const count=[12,10,8,7][layer];
      for(let i=0;i<count;i++){
        const a=spin+2*PI*i/count+layer*.53;
        const open=wave*.34+breath*.048;
        const tilt=.33+layer*.33-open+.075*sin(3*a+layer);
        const length=218-layer*14+7*cos(i*7);
        const r=length*cos(tilt), h=length*sin(tilt);
        const wide=[76,69,59,46][layer];
        petals.push({a,r,h,wide,layer,z:r*sin(a)*cos(pitch)+h*sin(pitch)});
      }
    }
    petals.sort((p,q)=>p.z-q.z);
    for(const {a,r,h,wide,layer} of petals){
      const base=project(a,2,-12), tip=project(a,r,h);
      const lower=s=>project(a,r*.48,-15+layer*5,wide*s);
      const upper=s=>project(a,r*.75,h*.76,wide*s*.68);
      const tint=(l,s=82)=>'hsl('+ (hue+layer*3+8*cos(a)) +' '+s+'% '+l+'%)';
      pen.beginPath();
      pen.moveTo(...base);
      pen.bezierCurveTo(...lower(-1),...upper(-1),...tip);
      pen.bezierCurveTo(...upper(1),...lower(1),...base);
      pen.fillStyle=stops(pen.createLinearGradient(...base,...tip),
        [tint(43,50),tint(61+layer*3),tint(77+layer*3),tint(95)]);
      pen.fill();
      pen.lineWidth=1;
      pen.strokeStyle='#fff9e6a6';
      pen.stroke();
      pen.beginPath();
      pen.moveTo(...base);
      pen.bezierCurveTo(...lower(-1),...upper(-1),...tip);
      pen.bezierCurveTo(...project(a,r*.7,h*.52),...project(a,r*.4,h*.15),...base);
      pen.fillStyle=stops(pen.createLinearGradient(...base,...tip),['#78325830','#ffffff15','#fffffd88']);
      pen.fill();
    }
  }
  function tick(now){
    frame=0;
    if(!moving || !visible || document.hidden) return;
    const dt=Math.min(.06,(now-last)/1000);
    if(dt>=.032){
      time+=dt; last=now;
      pulse=Math.max(0,pulse-dt/2.35);
      x+=(tx-x)*.12; y+=(ty-y)*.12;
      hue+=((target-hue+540)%360-180)*.09;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function play(){
    cancelAnimationFrame(frame);
    if(moving && visible && !document.hidden) frame=requestAnimationFrame(tick);
    else if(visible) draw();
  }
  function sync(){
    moving=!reduce.matches && preference!=='off';
    document.body.classList.toggle('motion-disabled',!moving);
    motion.setAttribute('aria-pressed',String(moving));
    motion.textContent=reduce.matches?'Reduced motion':moving?'3D motion: On':'3D motion: Off';
    motion.disabled=reduce.matches;
    bloom.hidden=!moving;
    if(!moving){pulse=x=y=tx=ty=0;hue=target;}
    draw(); play();
  }
  motion.addEventListener('click',()=>{
    preference=moving?'off':'on';
    try{localStorage.setItem(key,preference);}catch{}
    sync();
  });
  reduce.addEventListener('change',sync);
  document.addEventListener('visibilitychange',play);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play();}).observe(canvas);
  }
  function open(){if(moving) pulse=1;}
  bloom.addEventListener('click',open);
  canvas.addEventListener('click',open);
  canvas.addEventListener('pointermove',e=>{
    if(!moving || e.pointerType==='touch')return;
    const box=canvas.getBoundingClientRect();
    tx=2*(e.clientX-box.left)/box.width-1;
    ty=2*(e.clientY-box.top)/box.height-1;
  });
  canvas.addEventListener('pointerleave',()=>{tx=ty=0;});
  function shade(value){
    target=[345,225,263,167,24,347][value];
    document.documentElement.style.setProperty('--bloom',target);
    if(!moving || !visible) {hue=target;draw();}
    else open();
  }
  document.querySelectorAll('.mood-button').forEach(button=>{
    button.addEventListener('click',()=>shade(Number(button.dataset.mood)));
  });
  window.addEventListener('mhd:data-cleared',()=>shade(0));
  const scale=Math.min(devicePixelRatio||1,2);
  canvas.width=600*scale;canvas.height=520*scale;
  sync();
})();