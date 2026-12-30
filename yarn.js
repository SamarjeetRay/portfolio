// Two strands down the margins leave the copy and project images clear.
(() => {
  const canvas = document.getElementById('yarn');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  let width, height, margin, frame, last = 0, time = 0;
  const pad = new Path2D('M-5 2 Q0 -6 5 2 C10 8 5 10 1 8 Q0 7 -1 8 C-5 10 -10 8 -5 2');
  for (const [x,y,a] of [[-7,-2,-.42],[-2.6,-6,-.16],[2.6,-6,.16],[7,-2,.42]]) {
    pad.moveTo(x,y);
    pad.ellipse(x,y,2,3,a,0,tau);
  }

  function ball(x,y,r,roll){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r,r);
    ctx.rotate(roll);
    ctx.lineWidth=(r<9 ? .8 : 1.45)/r;
    ctx.beginPath();
    ctx.arc(0,0,1,0,tau);
    ctx.stroke();
    ctx.clip();
    ctx.beginPath();
    for(let i=-1;i<=1;i++){
      ctx.moveTo(-1.15,.3+i*.28);
      ctx.quadraticCurveTo(.15,.24+i*.28,.75,-1+i*.28);
      ctx.moveTo(-.95+i*.28,-1);
      ctx.quadraticCurveTo(-.76+i*.28,-.48,-.55+i*.23,-.18-i*.045);
      ctx.moveTo(.4+i*.26,-.1-i*.24);
      ctx.quadraticCurveTo(.06+i*.26,.75,.75+i*.26,1.05);
    }
    ctx.stroke();
    ctx.restore();
  }

  function strand(t,colour){
    ctx.save();
    ctx.strokeStyle=ctx.fillStyle=colour;
    const drift=Math.sin(t)*.09;
    const m=margin, h=height;
    const endX=m*(.51+drift),endY=h*(.37+.028*Math.cos(t));
    const radius=Math.min(19,m*.31);
    const loop=Math.min(m,h*.10), mid=h*.22;
    ctx.globalAlpha=.31;
    ctx.lineCap='round';
    ctx.lineWidth=m<40?1:1.55;
    ctx.beginPath();
    ctx.moveTo(-5,-4);
    ctx.bezierCurveTo(m*1.4,mid*.65,-m*.24,mid-loop*.45,m*.42,mid+loop*.15);
    ctx.bezierCurveTo(m*(1.15+drift),mid+loop*.78,m*(.92+drift),mid-loop*.65,m*.51,mid-loop*.06);
    ctx.bezierCurveTo(-m*.33,mid+loop*.8,m*.13,endY+radius,endX-radius*.8,endY+radius*.57);
    ctx.stroke();
    ctx.globalAlpha=.54;
    ball(endX,endY,radius,t*.8+.6*Math.sin(t));
    // Fading alternating prints follow a curved path up the page.
    for(let i=0;i<10;i++){
      const f=i/9, phase=(t/tau*2+1.1-f*.75)%1;
      const x=m*(.47+.18*Math.cos(f*8+t*.32)+(i%2?.125:-.125));
      const y=h*(1.03-f*.53);
      const size=Math.min(1.05,Math.max(.51,m*.0115),h*.0014);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.42*Math.sin(f*8+t*.32)+(i%2?.12:-.12));
      ctx.scale(size,size);
      ctx.globalAlpha=.045+.22*Math.pow(Math.sin(phase*Math.PI),4);
      ctx.fill(pad);
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(){
    const strip=Math.ceil(margin*1.7+6);
    ctx.clearRect(0,0,strip,height);
    ctx.clearRect(width-strip,0,strip,height);
    strand(time,'#F45113');
    ctx.save();
    ctx.translate(width,height);
    ctx.rotate(Math.PI);
    strand(time+1.4,'#1D7874');
    ctx.restore();
  }

  function tick(now){
    if (now-last>=50){
      time+=Math.min(100,now-last)*tau/17500;
      last=now;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  const toggle = document.querySelector('#yarn-toggle');
  let paused = false;
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Resume yarn' : 'Pause yarn';
    refresh();
  });
  function refresh(){
    toggle.hidden = reduced.matches;
    cancelAnimationFrame(frame);
    if(document.hidden) return;
    const ratio=Math.min(devicePixelRatio,2);
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    margin=Math.min(126,Math.max((width-1320)/2,width*(width<=810 ? .05 : .065)));
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
    last=performance.now();
    if(!reduced.matches && !paused) frame=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  refresh();
})();
