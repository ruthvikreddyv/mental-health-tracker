/* Mental Health Detector · optional 3D presentation only; no network requests. */
(() => {
  'use strict';
  const root=document.documentElement;
  const scene=document.getElementById('aura-viewport');
  const toggle=document.getElementById('motion-toggle');
  if(!scene || !toggle) return;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine=window.matchMedia('(pointer: fine)');
  const key='mental_health_detector_depth_motion_v1';
  let choice=null;
  try {choice=localStorage.getItem(key);} catch(_) {}
  let enabled=choice === null ? !media.matches : choice==='on';
  let frame = 0;
  const resetScene = () => {
    cancelAnimationFrame(frame);
    scene.style.setProperty('--scene-rx', '0deg');
    scene.style.setProperty('--scene-ry', '0deg');
    scene.style.setProperty('--glow-x', '50%');
    scene.style.setProperty('--glow-y', '44%');
  };
  const sync=()=>{
    document.body.classList.toggle('motion-disabled',!enabled);
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.textContent=enabled?'3D motion: On':'3D motion: Off';
    if (!enabled || !fine.matches) resetScene();
    document.querySelectorAll('.depth-card, .mood-button').forEach(el=>{
      if(!enabled || !fine.matches){el.style.removeProperty('--tilt-x');el.style.removeProperty('--tilt-y');el.style.removeProperty('--mood-x');el.style.removeProperty('--mood-y');}
    });
  };
  sync();
  toggle.addEventListener('click',()=>{enabled=!enabled;choice=enabled?'on':'off';try{localStorage.setItem(key,choice);}catch(_){}sync();});
  media.addEventListener?.('change', e=>{if(choice===null){enabled=!e.matches;sync();}});
  fine.addEventListener?.('change', sync);
  scene.addEventListener('pointermove',event=>{
    if (!enabled || !fine.matches || event.pointerType === 'touch') return;
    const r=scene.getBoundingClientRect();
    const x=Math.max(-1,Math.min(1,2*(event.clientX-r.left)/r.width-1));
    const y=Math.max(-1,Math.min(1,2*(event.clientY-r.top)/r.height-1));
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      scene.style.setProperty('--scene-rx',(-y*6).toFixed(2)+'deg');
      scene.style.setProperty('--scene-ry',(x*8).toFixed(2)+'deg');
      scene.style.setProperty('--glow-x',(50+x*12).toFixed(1)+'%');
      scene.style.setProperty('--glow-y',(45+y*12).toFixed(1)+'%');
    });
  },{passive:true});
  scene.addEventListener('pointerleave', resetScene);
  for(const card of document.querySelectorAll('.mood-card,.journal-card,.chart-card,.insight-highlight,.grounding-card')){
    card.classList.add('depth-card');
    card.addEventListener('pointermove',event=>{
      if (!enabled || !fine.matches || event.pointerType === 'touch') return;
      const r=card.getBoundingClientRect();
      const x=2*(event.clientX-r.left)/r.width-1;
      const y=2*(event.clientY-r.top)/r.height-1;
      card.style.setProperty('--tilt-x',(-y*1.8).toFixed(2)+'deg');
      card.style.setProperty('--tilt-y',(x*2.1).toFixed(2)+'deg');
      card.style.setProperty('--spot-x',((x+1)*50).toFixed(1)+'%');
      card.style.setProperty('--spot-y',((y+1)*50).toFixed(1)+'%');
    },{passive:true});
    card.addEventListener('pointerleave',()=>{card.style.setProperty('--tilt-x','0deg');card.style.setProperty('--tilt-y','0deg');});
  }
  for(const button of document.querySelectorAll('.mood-button')){
    button.addEventListener('pointermove',event=>{
      if (!enabled || !fine.matches || event.pointerType === 'touch') return;
      const r=button.getBoundingClientRect();
      button.style.setProperty('--mood-x',(-((event.clientY-r.top)/r.height-.5)*5).toFixed(2)+'deg');
      button.style.setProperty('--mood-y',(((event.clientX-r.left)/r.width-.5)*6).toFixed(2)+'deg');
    },{passive:true});
    button.addEventListener('pointerleave',()=>{button.style.setProperty('--mood-x','0deg');button.style.setProperty('--mood-y','0deg');});
  }
})();
