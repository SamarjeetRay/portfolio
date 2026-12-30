(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const host = document.querySelector('.sculpture');
  const canvas = host.querySelector('canvas');
  const hero = document.querySelector('.hero');
  const progress = document.querySelector('.progress');
  let dispose;

  // The existing still image covers the first paint. Only interactive visits need WebGL.
  let catScripts;
  function loadCat() {
    if (!catScripts) {
      catScripts = Promise.all(['assets/three.min.js', 'cat.js'].map(src => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = false; // cat.js depends on the preceding library.
        script.onload = resolve;
        script.onerror = reject;
        script.src = src;
        document.head.append(script);
      })));
    }
    return catScripts;
  }

  function start() {
    const controller = new AbortController();
    const options = {signal:controller.signal,passive:true};
    const animations = new Map();
    const observer = new IntersectionObserver(entries=>{
      let count=0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node=entry.target;
        observer.unobserve(node);
        if (!node.animate || node.matches(':focus-within') || entry.boundingClientRect.bottom<=0) continue;
        const animation=node.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],
          {duration:440,delay:count++*75,fill:'backwards',easing:'cubic-bezier(.2,.72,.2,1)'});
        animations.set(node,animation);
        animation.onfinish=animation.oncancel=()=>animations.delete(node);
      }
    });
    document.querySelectorAll('.index, .stage, .story > *, .skills > *, .contact > *')
      .forEach(node=>observer.observe(node));
    document.addEventListener('focusin',e=>{
      animations.forEach((animation,node)=>{if(node.contains(e.target))animation.cancel()});
    },options);

    let scene, frame=0, last=0, x=-.19, y=-.025, tilt=.055;
    let goalX=x, goalY=y, active=false, reaction=-Infinity, touchEnd=0;
    let strike=-Infinity, side=1, tx=1, ty=1, rewarded=true;
    let u=-1, v=-1, lastU=-1, lastV=-1;
    const touchFish=host.querySelector('.touch-fish');
    function heart(px,py){
      const node=document.createElement('span');
      node.className='catch-heart';
      node.style.left=(px*100)+'%';
      node.style.top=(py*100)+'%';
      host.append(node);
      const pop=node.animate([
        {opacity:0,transform:'translate(-50%,0) scale(.2)'},
        {opacity:1,transform:'translate(-50%,-22px) scale(1.16)',offset:.28},
        {opacity:0,transform:'translate(-50%,-68px) scale(.85)'}
      ],{duration:820,easing:'ease-out'});
      pop.onfinish=pop.oncancel=()=>node.remove();
    }
    function aim(){
      lastU=u;lastV=v;
      side=u<.46?-1:1;
      tx=side*Math.min(1.58,Math.max(.28,Math.abs((u-.458)*5.04)));
      ty=Math.max(.78,Math.min(2.18,(.94-v)*5.04));
    }
    function pounce(time){
      strike=reaction=time;
      rewarded=false;
      aim();
    }
    function inRange(){
      return Math.hypot((u-.46)/.375,(v-.54)/.395)<1;
    }
    const poses=document.createElement('div');
    poses.className='poses';
    const atlas=new Image();
    atlas.onload=()=>{
      if (!controller.signal.aborted && !scene) {
        poses.style.backgroundImage='url("assets/poses.webp")';
        host.append(poses);
        requestPaint();
      }
    };

    function requestPaint(){
      if(!frame && !document.hidden) frame=requestAnimationFrame(paint);
    }
    function paint(now){
      frame=0;
      const range=document.documentElement.scrollHeight-innerHeight;
      progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,range)))+')';
      const bounds=host.getBoundingClientRect();
      if (bounds.bottom<=0 || bounds.top>=innerHeight) return;
      const scrolled=Math.max(0,Math.min(1,-bounds.top/bounds.height));
      const blend=1-Math.exp(-Math.min(60,now-last)/105);
      last=now;
      const dx=goalX-x,dy=Math.min(1,goalY+scrolled*.52)-y;
      const dr=(active ? -.13*x-.035 : .055)-tilt;
      x+=dx*blend; y+=dy*blend; tilt+=dr*blend;
      // A quick blink, a pair of ear flicks, then a softer tail sweep.
      const t=(now-reaction)*.001;
      const blink=Math.max(0,1-Math.abs(t-.31)/.105);
      const twitch=t<.64?Math.sin(t*21)*Math.sin(t*Math.PI/.64):0;
      const swish=t<2.3?Math.sin(t*7.5)*Math.exp(-t*1.2):0;
      // Allow a second attempt after a miss if the fish moved during the first swipe.
      if(active && inRange() && now-strike>=960 && Math.hypot(u-lastU,v-lastV)>.1) pounce(now);
      const age=(now-strike)/1000;
      const smooth=z=>z*z*(3-2*z);
      const reach=age<0?0:age<.27?smooth(age/.27):age<.43?1:age<.91?1-smooth((age-.43)/.48):0;
      const pawX=.458+tx/5.04, pawY=.94-ty/5.04;
      if(!rewarded && age>.25 && age<.56){
        if(active && Math.hypot(u-pawX,v-pawY)<.118) {
          rewarded=true;
          heart(pawX,pawY);
          touchFish.classList.remove('visible');
        }
      }
      if(scene){
        scene.draw(x,y,tilt-.10*reach*side,blink*(1-reach*.8),swish+reach*.6,twitch,side,reach,tx,ty);
        host.classList.add('ready');
      }else if(poses.isConnected){
        const col=x<-.32 ? 0 : x>.32 ? 2 : 1;
        const row=y<-.3 ? 0 : y>.3 ? 2 : 1;
        const pose=reach>.26 ? (side<0?11:12)+(reach>.75?2:0) : blink>.45 ? 9 : active || scrolled ? row*3+col : 10;
        poses.style.backgroundPosition=(pose%4*100/3)+'% '+Math.floor(pose/4)*100/3+'%';
        host.classList.add('has-poses');
      }
      if(Math.abs(dx)+Math.abs(dy)+Math.abs(dr)>.001 || t<2.3 || age<.95)requestPaint();
    }
    function rest(){
      active=false;
      lastU=-1;lastV=-1;
      touchFish.classList.remove('visible');
      goalX=-.19;goalY=-.025;
      requestPaint();
    }
    function follow(event){
      enableCat();
      const r=host.getBoundingClientRect();
      const clamp=v=>Math.min(1,Math.max(-1,v));
      goalX=clamp((event.clientX-r.left-r.width*.46)/(r.width*.46));
      goalY=clamp((event.clientY-r.top-r.height*.4)/(r.height*.42));
      const near=event.clientX>=r.left && event.clientX<=r.right &&
                 event.clientY>=r.top && event.clientY<=r.bottom;
      if(near && (!active || event.type==='pointerdown'))reaction=performance.now();
      u=(event.clientX-r.left)/r.width;
      v=(event.clientY-r.top)/r.height;
      const close=inRange();
      const now=performance.now();
      if (close && now-strike>960 && (Math.hypot(u-lastU,v-lastV)>.1 || event.type==='pointerdown')) {
        pounce(now);
      } else if(close && now-strike<160 && side===(u<.46?-1:1)){
        aim();
      }
      if(event.pointerType==='touch' && close){
        touchFish.style.left=(100*u)+'%';
        touchFish.style.top=(100*v)+'%';
        touchFish.classList.add('visible');
      }
      if(!close && now-strike>960) lastU=lastV=-1;
      active=near;
      requestPaint();
    }
    hero.addEventListener('pointermove',event=>{
      if(event.pointerType!=='touch')follow(event);
    },options);
    hero.addEventListener('pointerdown',event=>{
      follow(event);
      if(event.pointerType==='touch'){
        clearTimeout(touchEnd);
        touchEnd=setTimeout(rest,1500);
      }
    },options);
    hero.addEventListener('pointerleave',event=>{
      if(event.pointerType!=='touch')rest();
    },options);
    hero.addEventListener('pointercancel',rest,options);
    window.addEventListener('blur',rest,options);
    window.addEventListener('scroll',()=>{
      if (scrollY > 0 && host.getBoundingClientRect().bottom > 0) enableCat();
      requestPaint();
    },options);
    window.addEventListener('resize',requestPaint,options);
    document.addEventListener('visibilitychange',requestPaint,options);
    const resize=new ResizeObserver(requestPaint);
    resize.observe(document.body);
    let requested = false;
    function enableCat(){
      if (requested) return;
      requested = true;
      loadCat().then(init, () => {
        if (!controller.signal.aborted) atlas.src='assets/poses.webp';
      });
    }
    function init(){
      if(controller.signal.aborted) return;
      try { scene=createCat(canvas); }
      catch(error) { console.warn('Using the rendered cat poses.',error); scene=null; }
      if (!scene) atlas.src='assets/poses.webp';
      else { poses.remove(); host.classList.remove('has-poses'); }
      requestPaint();
    }
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      host.classList.remove('ready');
      scene=null;
      atlas.src='assets/poses.webp';
    },{signal:controller.signal});
    canvas.addEventListener('webglcontextrestored',init,options);
    requestPaint();
    return ()=>{
      controller.abort();
      clearTimeout(touchEnd);
      touchFish.classList.remove('visible');
      poses.remove();
      host.querySelectorAll('.catch-heart').forEach(node=>node.remove());
      host.classList.remove('has-poses');
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      animations.forEach(animation=>animation.cancel());
      scene?.release();
      host.classList.remove('ready');
      progress.style.removeProperty('transform');
    };
  }
  function sync(){
    dispose?.();
    dispose=reduced.matches ? null : start();
  }
  reduced.addEventListener('change',sync);
  sync();
})();
