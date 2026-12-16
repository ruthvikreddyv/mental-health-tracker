(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const button of document.querySelectorAll('.mood-button')) {
    function reset(){
      for(const key of ['--px','--py','--rx','--ry']) button.style.removeProperty(key);
    }
    button.addEventListener('pointermove',event=>{
      if(reduced.matches || event.pointerType==='touch') return;
      const r=button.getBoundingClientRect();
      const x=(event.clientX-r.left)/r.width-.5;
      const y=(event.clientY-r.top)/r.height-.5;
      button.style.setProperty('--px', x*16+'px');
      button.style.setProperty('--py', y*10+'px');
      button.style.setProperty('--rx', -y*32+'deg');
      button.style.setProperty('--ry', x*37+'deg');
    });
    button.addEventListener('pointerleave',reset);
    reduced.addEventListener('change',reset);
  }
})();