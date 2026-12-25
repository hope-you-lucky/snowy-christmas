(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const card = el('card'), screen = el('scene'), ctx = screen.getContext('2d');
  if (!ctx) return;
  const {sin, cos, PI, sqrt, abs, pow, min, max, floor} = Math, tau = 2*PI;
  const unit = x => min(1,max(0,x));
  const ease = x => unit(x)**2*(3-2*unit(x));
  const roll = (a,b) => a+Math.random()*(b-a);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = (w,h) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    return c.getContext('2d');
  };
  const dot = (g,x,y,r,color) => {
    g.fillStyle = color; g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  };
  function lightSprite(rgb) {
    const g = layer(120,120), grad = g.createRadialGradient(60,60,0,60,60,60);
    for (const [t,a] of [[0,1],[.08,.94],[.22,.53],[.45,.21],[.7,.07],[1,0]]) {
      grad.addColorStop(t,'rgba('+rgb+','+a+')');
    }
    g.fillStyle=grad; g.fillRect(0,0,120,120);
    return g.canvas;
  }
  const honey=lightSprite('255,158,41'), cream=lightSprite('255,225,150');
  const ice=lightSprite('209,230,255'), pink=lightSprite('255,105,68');
  function glow(g,s,x,y,r,a) {
    if(a<=0 || r<=0)return;
    g.globalAlpha=unit(a); g.drawImage(s,x-r,y-r,r*2,r*2); g.globalAlpha=1;
  }
  function glint(g,x,y,r,a=1,color='#fff9d6'){
    if (a<=0 || r<=0) return;
    g.globalAlpha=unit(a); g.fillStyle=color; g.beginPath();
    g.moveTo(x,y-r); g.quadraticCurveTo(x+.05*r,y-.055*r,x+.74*r,y);
    g.quadraticCurveTo(x+.05*r,y+.055*r,x,y+r);
    g.quadraticCurveTo(x-.05*r,y+.055*r,x-.74*r,y);
    g.quadraticCurveTo(x-.05*r,y-.055*r,x,y-r);
    g.fill();g.globalAlpha=1;
  }
  let W,H,dpr,sx,sy,art,letter,word,marks,lamps,snow,stars;
  let stamp = 0, last = 0, time = 0, replay = 0, request = 0;
  let seed = 81347;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const range = (a,b) => a+random()*(b-a);
  const sparks=[], ripples=[];
  const treeSpace = g => {g.translate(W*.5,0);g.scale(sx,sy)};
  const flight = 2.65, duration = 2.75;
  function star(g,x,y,r,b){
    const points = Array.from({length:10},(_,i)=>{
      let rad=r*(i%2?.445:1), a=i*PI/5;
      return [x+sin(a)*rad,y-cos(a)*rad];
    });
    g.save(); g.globalCompositeOperation='lighter';
    glow(g,honey,x,y,3.8*r,b*.45);
    glow(g,cream,x,y,1.95*r,b*.82);
    for(let i=0;i<6;i++){
      const angle=i*PI/6;
      g.save();g.translate(x,y);g.rotate(angle);
      glint(g,0,0,r*(1.55+.32*cos(i*3))*(.9+b*.1),.13*b);
      g.restore();
    }
    g.restore();
    g.lineJoin='round';
    for (let i=0;i<10;i++) {
      g.beginPath();g.moveTo(x,y);g.lineTo(...points[i]);g.lineTo(...points[(i+1)%10]);
      g.fillStyle=['#ffdf72','#fff5a4','#ef9927','#ffd566','#ffc444','#ffe68c','#f69a25','#ffd448','#ffe38f','#fffce0'][i];
      g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=1;g.stroke();
    }
    g.beginPath();points.forEach(p=>g.lineTo(...p));g.closePath();
    g.strokeStyle='#fff5bc';g.lineWidth=2.5;g.stroke();
    g.globalCompositeOperation='lighter';glow(g,cream,x,y,.85*r,.68*b);
    glint(g,x,y,r*.47,.9);g.globalCompositeOperation='source-over';
  }
  // The strands sag under their own weight. Their slopes alternate from tier to tier.
  function decorate(g) {
    lamps=[];seed=1225;
    function bulb(x,y,r,halo,isGarland) {
      g.globalCompositeOperation='lighter';
      glow(g,halo,x,y,r*7,isGarland?.48:.42);
      glow(g,cream,x,y,r*2.65,.56);
      dot(g,x,y,r,'#fff1a1');
      g.globalCompositeOperation='source-over';
      lamps.push({x,y,r,phase:range(0,tau),k:range(1.35,3.8),hot:random()>.76});
    }
    for(let i=0;i<450;i++){
      const y=188+sqrt(random())*655;
      const x=range(-1,1)*((y-140)*.385);
      bulb(x,y,range(.72,2.95),random()<.11?pink:honey,false);
    }
    for(let j=0;j<6;j++){
      const y0=241+j*104, half=39+j*41, side=j%2?1:-1;
      const point=u=>[u*half,y0+(1-u*u)*(16+j*5)+u*side*(18+j*3)+sin(u*5+j)*4];
      for(const [width,color] of [[5,'#b7742a6b'],[2.3,'#efb452'],[.95,'#fff3b8']]){
        g.beginPath();
        for(let i=0;i<=75;i++)g.lineTo(...point(i/37.5-1));
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
      }
      const count=2*floor(half/17)+2;
      for(let i=0;i<=count;i++){
        const [x,y]=point(i/count*2-1);
        bulb(x,y,range(2.8,4.4),honey,true);
      }
      for(let i=0;i<half*.65;i++){
        const [x,y]=point(range(-1,1));
        dot(g,x,y+range(-8,8),range(.5,1.8),'#ffed9c');
      }
    }
  }
  function compose() {
    W=card.clientWidth;H=card.clientHeight;
    if(!W||!H)return;
    dpr=min(window.devicePixelRatio||1,2.5,Math.sqrt(3600000/(W*H)));
    screen.width=Math.round(W*dpr);screen.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    sy=H*.000833; sx=min(sy,W/632);
    const k=min(2,Math.max(1,dpr*sy));
    art=layer(800*k,1000*k);art.scale(k,k);art.translate(400,0);
    art.drawImage(el('fir'),-400,0,800,1000);
    decorate(art);
    art.drawImage(el('presents'),-326,796,652,152.14);
    const width=min(W*.91,H*.742),height=width*el('wish').naturalHeight/el('wish').naturalWidth;
    word={x:(W-width)*.5,y:H*.877-height*.5,w:width,h:height};
    letter=layer(1200,Math.ceil(1200*height/width));
    letter.drawImage(el('wish'),0,0,1200,letter.canvas.height);
    let data;
    try {data=letter.getImageData(0,0,1200,letter.canvas.height).data} catch (_) {
      // File previews may disallow reading pixels from a local SVG.
    }
    marks=Array.from({length:1200},(_,x)=>{
      if(!data)return [.37,.52,.68];
      const ys=[];
      for(let y=0;y<letter.canvas.height;y+=2)if(data[(y*1200+x)*4+3]>105)ys.push(y/letter.canvas.height);
      return ys;
    });
    stars=Array.from({length:Math.round(min(165,W*H/6700+28))},()=>({
      x:range(.01,.99)*W,y:range(.015,.59)*H,r:range(1.3,6.6),p:range(0,2*PI),v:range(.45,1.15)
    }));
    snow=Array.from({length:Math.round(min(275,W*H/5100+48))},()=>{
      const d=pow(random(),2);
      return {x:range(0,W+66),y:range(0,H+40),speed:16+d*54,r:.5+d*1.75,p:range(0,tau),amp:range(10,29),opacity:range(.21,.85)};
    });
    sparks.length=0;
  }
  function night(t) {
    for (const s of stars){
      const a=pow((sin(s.p+t*s.v)+1)*.5,3);
      glow(ctx,cream,s.x,s.y,s.r*2,.31*a);
      glint(ctx,s.x,s.y,s.r*(.44+.65*a),.17+.83*a);
    }
    if(reduce)return;
    for(const side of [0,1]){
      const v=(t+side*6.85+11.2)%13.7;
      if(v>=1.65)continue;
      const dx=-min(W*.43,H*.42),dy=H*.18;
      const x=(side?.42:.95)*W+dx*v*.68, y=H*(side?.19:.06)+dy*v*.68;
      const a=sin(PI*v/1.65);
      for(let i=0;i<45;i++){
        const f=i/45,tx=x-dx*f*.34,ty=y-dy*f*.34;
        glow(ctx,cream,tx,ty,2.4-f,a*(1-f)**2*.6);
      }
      glint(ctx,x,y,6,a);glow(ctx,cream,x,y,12,a*.73);
    }
  }
  function flurry(t) {
    for(const s of snow) {
      const x=(s.x+cos(t*.57+s.p)*s.amp+t*5+W+66)%(W+66)-33;
      const y=(s.y+t*s.speed)%(H+40)-20;
      const a=s.opacity*(.8+sin(t*1.4+s.p)*.2)*(y>.8*H?.48:1);
      if(s.r>2)glow(ctx,ice,x,y,5.7,a*.53);
      ctx.globalAlpha=a;dot(ctx,x,y,s.r,'#eff8ff');
    }
    ctx.globalAlpha=1;
  }

  function spark(x,y,vx,vy,life,r,style,gravity=32) {
    if(sparks.length>620)return;
    sparks.push({x,y,vx,vy,born:time,life,r,style,gravity});
  }
  function burst(x,y,scale,count=34) {
    if(reduce)return;
    for(let i=0;i<count;i++){
      const angle=tau*i/count+roll(-.07,.07),speed=roll(.25,1)*scale;
      spark(x,y,cos(angle)*speed,sin(angle)*speed,roll(.65,1.65),roll(.72,2.1),i%8===0?pink:cream,scale*.46);
    }
  }
  function fireflies() {
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i], age=time-s.born, u=age/s.life;
      if(u>=1){sparks[i]=sparks[sparks.length-1];sparks.pop();continue}
      const d=(1-Math.exp(-age*1.65))*.606;
      const x=s.x+s.vx*d,y=s.y+s.vy*d+.5*s.gravity*age*age;
      const a=unit(1-u)*(.76+.24*sin(i*6+time*10)), r=s.r*(1-.63*u);
      glow(ctx,s.style,x,y,r*4.6,a*.62);
      if(i%5===0)glint(ctx,x,y,r*3.5,a);
      else {ctx.globalAlpha=a;dot(ctx,x,y,r,'#fff6c3');ctx.globalAlpha=1}
    }
    ctx.restore();
  }
  function tree(t,dt) {
    const growth=unit(t/2.32),front=904-798*(growth*.56+ease(growth)*.44);
    ctx.save(); treeSpace(ctx);
    ctx.globalAlpha=.35+.65*unit(t*3);
    ctx.drawImage(art.canvas,0,front*art.canvas.height/1000,art.canvas.width,(1000-front)*art.canvas.height/1000,-400,front,800,1000-front);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='lighter';
    for(const b of lamps) {
      if(b.y<front)continue;
      let v=pow((1+sin(t*b.k+b.phase))*.5,3);
      for(const ripple of ripples) v+=1.32*max(0,1-abs(ripple.y-b.y-(time-ripple.t)*568)/86);
      if(b.hot || v>.74) {
        glow(ctx,cream,b.x,b.y,b.r*(4+v*4),.13+.52*v);
        if(v>.62)glint(ctx,b.x,b.y,b.r*(2.2+v*2.1),v*.91);
      }
    }
    if(growth<1) {
      const radius=max(9,(front-130)*.398),edge=radius*1.09;
      const head=sin(t*11)*radius;
      for(let i=0;i<=60;i++){
        let u=i/30-1;
        glow(ctx,honey,u*edge,front+sin(5*u+t*9)*4,27+sin(u*11+t*4)*7,.29*(1-u*u));
        if(i%3===0)glint(ctx,u*edge,front+cos(t*5+i)*6,range(3,14),.95);
      }
      glow(ctx,cream,head,front,52,.98); glint(ctx,head,front,39);
      for(let j=0;j<Math.ceil(dt*180);j++) {
        let x=roll(-radius,radius);
        spark(W/2+sx*x,sy*front,roll(-37,37),roll(-114,12),roll(.42,1.15),roll(.5,1.9),honey);
      }
    }
    ctx.globalCompositeOperation='source-over';
    const st=ease((t-2.02)/.46);
    if(st>0){
      const flash=1-ease((t-2.34)/.86);
      star(ctx,0,125,55*st*(1+.1*flash),.94+.16*sin(t*2.4)+flash*.95);
      if(t-dt<2.36 && t>=2.36)burst(W/2,125*sy,sy*245,72);
    }
    ctx.restore();
  }
  function greeting(t,dt) {
    const u=unit((t-flight)/duration);
    if(!u)return;
    const {x,y,w,h}=word;
    const along=v=>v*.7+.3*ease(v);
    const progress=along(u), head=x+w*progress;
    ctx.save();
    if(u<1) {
      ctx.beginPath();ctx.rect(x-22,y-22,22+w*progress,h+44);ctx.clip();
    }
    ctx.shadowBlur=max(4,h*.083*dpr);ctx.shadowColor='rgba(255,167,76,0.83)';
    ctx.drawImage(letter.canvas,x,y,w,h);
    ctx.shadowBlur=0;
    ctx.restore();
    if(u<1) {
      const idx=min(1199,floor(progress*1200)),points=marks[idx];
      const cy=y+h*(points.length?points[floor(points.length/2)]:.55);
      const spread=min(1.7,h/55);
      const lo=floor(1200*along(unit(u-dt/duration)));
      for(let i=lo;i<=idx;i+=2) {
        let list=marks[i];
        if(!list.length && i%8!==0)continue;
        const py=list.length ? y+h*list[floor(roll(0,list.length))] : cy;
        const px=x+w*i/1200;
        const v=roll(.3,1.15)*spread;
        spark(px,py,roll(-58,74)*v,roll(-117,62)*v,roll(.45,1.34),roll(.7,1.9),i%4?honey:cream,53*v);
      }
      ctx.globalCompositeOperation='lighter';
      glow(ctx,honey,head,cy,h*.53,.75);glow(ctx,cream,head,cy,h*.27,.94);
      glint(ctx,head,cy,h*.25);ctx.globalCompositeOperation='source-over';
    }
    for(const place of [.04,.33,.69,.85,.963]){
      if(u>place && (t-dt-flight)/duration<=place) {
        burst(x+w*along(place),y+h*(.4+sin(place*11)*.16),h*.87,22);
      }
    }
    if(u===1 && !reduce){
      const phase=(t-flight-duration)%7;
      if(phase<2.6){
        const k=floor(phase/2.6*1200),pts=marks[k];
        if(pts.length) {
          const yy=y+h*pts[floor(pts.length*.4)];
          glow(ctx,honey,x+w*k/1200,yy,h*.24,.37);
          glint(ctx,x+w*k/1200,yy,h*.105,.7);
        }
      }
    }
  }
  function frame(now) {
    if(!stamp)stamp=now;
    const dt=last?min(.065,(now-last)/1000):0;
    time=reduce?9:time+dt;last=now;
    const t=time-replay;
    ctx.clearRect(0,0,W,H);
    night(time);tree(t,dt);flurry(time);greeting(t,dt);fireflies();
    while(ripples.length && time-ripples[0].t>1.9)ripples.shift();
    if(!reduce&&!document.hidden)request=requestAnimationFrame(frame);
  }
  function restart(){
    cancelAnimationFrame(request);last=0;
    if(!document.hidden)request=requestAnimationFrame(frame);
  }
  function tap(x,y) {
    if(reduce)return;
    if(y>H*.797 && time-replay>flight+duration) {
      replay=time;sparks.length=0;ripples.length=0;
    } else {
      burst(x,y,min(265,H*.3),64);
      ripples.push({t:time,y:910});
      if(ripples.length>4)ripples.shift();
    }
  }
  function start(){
    compose();
    card.classList.add('ready');
    frame(performance.now());
    window.addEventListener('resize',()=>{compose();restart()});
    document.addEventListener('visibilitychange',restart);
    card.addEventListener('click',e=>tap(e.clientX,e.clientY));
    card.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(W*.5,H*.87)}
    });
  }
  const loaded=img=>new Promise((resolve,reject)=>{
    if(img.complete)return img.naturalWidth?resolve():reject();
    img.addEventListener('load',resolve,{once:true});
    img.addEventListener('error',reject,{once:true});
  });
  Promise.all(['fir','presents','wish','winter'].map(id=>loaded(el(id))))
    .then(start).catch(()=>{card.className='static';screen.hidden=true});
})();
