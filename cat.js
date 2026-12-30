const T = Cat3D;

// The cat is modelled in local units with +Z facing the viewer.
function createCat(canvas) {
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if (!context) return null;
  const engine = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.52,2.52,2.52,-2.52,.1,40);
  camera.position.set(0,3.14,12);
  camera.lookAt(0,2.14,0);
  const ginger = '#f27a36', stripe = '#c54a1d', cream = '#fff1d9';
  const soot = '#321f20', teal = '#1d7874';
  const sphere = new T.SphereGeometry(1,40,28);
  const color = (tone,opts={})=>new T.MeshStandardMaterial({color:tone,roughness:.72,...opts});
  const flat = tone=>new T.MeshBasicMaterial({color:tone});
  function place(parent,object,x=0,y=0,z=0) {
    parent.add(object);
    object.position.set(x,y,z);
    return object;
  }
  function obj(parent,geo,material,...position) {
    return place(parent,new T.Mesh(geo,typeof material==='string'?color(material):material),...position);
  }
  function oval(parent,material,x,y,z,rx,ry,rz) {
    const piece = obj(parent,sphere,material,x,y,z);
    piece.scale.set(rx,ry,rz);
    return piece;
  }
  function tube(parent,material,coords,radius) {
    const path = new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    const m=typeof material==='string'?color(material):material;
    obj(parent,new T.TubeGeometry(path,18,radius,10,false),m);
    for(const end of [coords[0],coords.at(-1)])oval(parent,m,...end,radius,radius,radius);
  }
  function texture(paint,size=1024) {
    const el=document.createElement('canvas');
    el.width=el.height=size;
    const ctx=el.getContext('2d');
    ctx.scale(size/1024,size/1024);
    paint(ctx);
    const map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  const cat=place(scene,new T.Group(),-.21,.06,0);
  const head=place(cat,new T.Group(),0,2.59,.08);
  const ears=[], eyes=[];
  const face = texture(c=>{
    c.fillStyle=ginger;
    c.fillRect(0,0,1024,1024);
    c.fillStyle=stripe;
    c.lineCap='round';
    function ellipse(x,y,rx,ry,a=0){
      c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();
    }
    // Crown stripes, side markings, white muzzle and peach cheek spots.
    ellipse(512,32,32,172);
    for(const i of [-1,1]){
      ellipse(512+i*126,22,29,146,i*.18);
      ellipse(512+i*513,489,93,19,i*.12);
      ellipse(512+i*514,558,80,17,i*.16);
    }
    c.fillStyle=cream;
    c.beginPath();
    c.moveTo(0,730);
    c.bezierCurveTo(285,792,397,656,460,488);
    c.bezierCurveTo(487,417,537,417,564,488);
    c.bezierCurveTo(627,656,739,792,1024,730);
    c.lineTo(1024,1024);c.lineTo(0,1024);c.fill();
    for(const i of [-1,1]){
      c.fillStyle='#ffaf85';ellipse(512+i*300,655,63,28,-i*.08);
      c.fillStyle=cream;ellipse(512+i*213,346,31,13,i*.24);
    }
  });
  const skull=new T.SphereGeometry(1,96,64);
  const pos=skull.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    skull.attributes.uv.setXY(i,.5+x*.5,.5+y*.5);
    pos.setXYZ(i,1.53*x*(1-.105*y),1.19*y,1.2*z*(1-.055*y));
  }
  skull.computeVertexNormals();
  obj(head,skull,color('white',{map:face}));
  // Rounded ears made from tapering elliptical cross sections.
  function earShape(){
    const points=[],idx=[];
    const rings=[[0,.47,.31],[.16,.48,.31],[.4,.41,.26],[.72,.294,.195],
      [.94,.19,.125],[1.045,.115,.082],[1.09,.07,.05],[1.103,.001,.001]];
    rings.forEach(([y,w,d],r)=>{
      for(let n=0;n<32;n++){
        const a=n*Math.PI/16;
        points.push(Math.cos(a)*w,y,Math.sin(a)*d);
        if(r){
          const p=32*r+n,q=32*r+(n+1)%32;
          idx.push(p-32,p,q,q,q-32,p-32);
        }
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();
    return g;
  }
  const shell=earShape();
  for(const side of [-1,1]){
    const ear=place(head,new T.Group(),side*.875,.52,-.12);
    ear.rotation.z=-side*.38;
    ear.rotation.y=side*.12;
    ears.push(ear);
    obj(ear,shell,ginger);
    const inner=obj(ear,shell,'#f99a88',0,.19,.14);
    inner.scale.set(.67,.675,.68);
    // Glossy eyes. The lids are animated independently from the gaze.
    const eye=place(head,new T.Group(),side*.595,-.063,1.092);
    eye.rotation.y=side*.27;
    eyes.push(eye);
    oval(eye,color('#402424',{roughness:.31}),0,0,0,.278,.315,.128);
    oval(eye,color('#160f12',{roughness:.26}),0,.022,.024,.251,.272,.115);
    oval(eye,flat('#ffffff'),-.08,.126,.133,.067,.073,.021);
    oval(eye,flat('#fff6e5'),.082,-.076,.139,.03,.032,.012);
    oval(head,cream,side*.169,-.302,1.136,.232,.166,.087);
    for (let j=0;j<3;j++){
      const x=side*(.23+.07*(j%2)),y=-.27-.048*j;
      oval(head,'#bf8160',x,y,1.218-(j%2)*.014,.015,.015,.009);
    }
    tube(head,soot,[[0,-.303,1.234],[side*.084,-.37,1.23],[side*.165,-.366,1.222],[side*.205,-.33,1.218]],.016);
    for(let j=0;j<2;j++){
      tube(head,'#844329',[[side*1.1,-.315-j*.11,.72],[side*1.46,-.27-j*.19,.61],[side*(1.8-j*.05),-.24-j*.29,.52]],.014);
    }
  }
  tube(head,soot,[[0,-.24,1.23],[0,-.31,1.236]],.018);
  oval(head,'#69302b',0,-.207,1.227,.108,.072,.063);
  oval(head,flat('#ffc5ac'),-.027,-.181,1.282,.024,.011,.008);

  // Soft occlusion below the head and at the base of the body.
  function shaded(parent,tone,x,y,z,w,h,d){
    const geo=sphere.clone(), p=geo.attributes.position, colors=[];
    for(let i=0;i<p.count;i++){
      const v=p.getY(i), a=1-.54*Math.max(0,v)-.28*Math.pow(Math.max(0,-v),3);
      colors.push(a,a,a);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=obj(parent,geo,color(tone,{vertexColors:true}),x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  const paws=[];
  shaded(cat,ginger,0,1.03,-.1,.934,1.11,.77);
  shaded(cat,cream,0,.94,.386,.674,.849,.35);
  for (const side of [-1,1]) {
    shaded(cat,ginger,side*.765,.523,-.09,.48,.54,.57);
    shaded(cat,cream,side*.836,.245,.27,.409,.25,.495);
    const leg=shaded(cat,ginger,0,0,0,.298,.714,.32);
    const paw=place(cat,new T.Group());
    shaded(paw,cream,0,0,0,.347,.246,.377);
    for (const i of [-1,1]) oval(paw,'#dcae8c',i*.091,-.035,.356,.011,.071,.014);
    const pad=color('#ee8a87'), pads=place(paw,new T.Group());
    oval(pads,pad,0,-.237,-.05,.145,.033,.118);
    for(const i of [-1,0,1]) {
      oval(pads,pad,i*.139,-.194,.168-.038*Math.abs(i),.054,.029,.065);
    }
    const shoulder=new T.Vector3(side*.518,1.32,.39);
    const axis=new T.Vector3(0,1,0), direction=new T.Vector3();
    paws.push((reach,tx,ty)=>{
      // A bent reach first lifts the foot, then turns its pads towards the viewer.
      const bend=4*reach*(1-reach);
      pads.position.y=.064*Math.max(0,1-reach*5);
      paw.position.set(side*.37+(tx-side*.37)*reach+side*.19*bend,
        .232+(ty-.232)*reach+.14*bend,.735+.91*reach+.19*bend);
      paw.rotation.set(-1.55*reach,0,-side*.18*reach);
      paw.scale.setScalar(1+.13*reach);
      direction.subVectors(shoulder,paw.position);
      leg.position.lerpVectors(shoulder,paw.position,.5);
      leg.scale.y=direction.length()*.5+.14;
      leg.quaternion.setFromUnitVectors(axis,direction.normalize());
    });
  }
  const collar=obj(cat,new T.TorusGeometry(.666,.106,16,64),teal,0,1.427,.017);
  collar.rotation.x=Math.PI/2;
  const gold=color('#efab44',{metalness:.33,roughness:.35});
  oval(cat,gold,0,1.203,.808,.198,.198,.055);
  const tag=texture(c=>{
    c.fillStyle='#ffc667';c.fillRect(0,0,1024,1024);
    c.textAlign='center';c.fillStyle='#522c1a';c.font='900 420px Arial';c.fillText('SR.',526,664);
  },256);
  obj(cat,new T.CircleGeometry(.169,48),color('white',{map:tag}),0,1.204,.867);

  const tail=place(cat,new T.Group(),.76,.39,-.39);
  const path=new T.CatmullRomCurve3([[0,0,0],[.72,.01,-.12],[1.17,.255,-.14],
    [1.375,.69,-.12],[1.32,1.11,-.08],[1.107,1.368,-.02]].map(p=>new T.Vector3(...p)));
  const bands=texture(c=>{
    c.fillStyle=ginger;c.fillRect(0,0,1024,1024);
    c.fillStyle=stripe;for(const i of [232,426,620])c.fillRect(i,0,86,1024);
    c.fillStyle=cream;c.fillRect(850,0,200,1024);
  },256);
  obj(tail,new T.TubeGeometry(path,72,.186,22,false),color('white',{map:bands}));
  oval(tail,cream,1.107,1.368,-.02,.186,.186,.186);

  scene.add(new T.HemisphereLight('#fff8f2','#ebc4af',1.52));
  function light(tone,intensity,x,y,z){
    const source=place(scene,new T.DirectionalLight(tone,intensity),x,y,z);
    source.target=cat;
  }
  light('#fff1da',2.12,-4,7,5);
  light('#f3f9ff',.84,4,3,4);
  light('#ffddbb',2.45,2,4,-3);
  return {
    draw(x,y,tilt,lids,swish,twitch,side=1,reach=0,tx=1,ty=1.85) {
      paws[0](side<0?reach:0,tx,ty);
      paws[1](side>0?reach:0,tx,ty);
      head.position.set(.11*reach*side,2.59+.085*reach,.08+.08*reach);
      const res=Math.min(1120,Math.round(canvas.clientWidth*Math.min(devicePixelRatio+0.35,2)));
      if(canvas.width!==res)engine.setSize(res,res,false);
      head.rotation.set(-.018+.23*y,.40*x,tilt,'YXZ');
      eyes.forEach(eye=>{
        eye.scale.y=1-.968*lids;
        eye.position.x=Math.sign(eye.position.x)*.595+x*.042;
        eye.position.y=-.063-.048*y;
      });
      ears[0].rotation.z=.38+.19*twitch;
      ears[1].rotation.z=-.38-.09*twitch;
      tail.rotation.z=.04+.155*swish;
      tail.rotation.y=.1*swish;
      engine.render(scene,camera);
    },
    release(){
      scene.traverse(item=>{
        if(item.isMesh){item.geometry.dispose();item.material.map?.dispose();item.material.dispose()}
      });
      engine.dispose();
    }
  };
}

