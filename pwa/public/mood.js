/* A single continuous mood in the original chocolate mould. */
(function mood(){
  'use strict';
  const clamp=n=>Math.max(0,Math.min(1,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t)};
  // Only the numerical position drives the material. Labels never snap the slider.
  const labels=['很低落','有点低落','平静','有点开心','很开心'];
  const describe=n=>labels[n<14?0:n<40?1:n<=60?2:n<=86?3:4];
  function taste(record){
    const name={cocoa:'黑巧克力',milk:'牛奶巧克力',white:'白巧克力'}[record.flavor]||'巧克力';
    return (record.softness<36?'脆心':record.softness>67?'流心':'柔心')+name;
  }
  function mix(a,b,t){
    const channels=[16,8,0].map(s=>Math.round(lerp((a>>s)&255,(b>>s)&255,t)));
    return `rgb(${channels.join(',')})`;
  }
  function pigment(t,dark,milk,white){
    return t<=.5?mix(dark,milk,t*2):mix(milk,white,2*t-1);
  }
  const accent=n=>pigment(clamp(n/100),0xad9290,0xdeb58f,0xe7a7ae);

  // Fixed pencil marks in local coordinates keep the grain still between frames.
  let paper;
  function texture(ctx){
    if(paper)return ctx.createPattern(paper,'repeat');
    let seed=2314;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    paper=document.createElement('canvas');
    paper.width=paper.height=180;
    const g=paper.getContext('2d');
    for(let i=0;i<10500;i++){
      const x=random()*180,y=random()*180,r=.16+random()**3*1.7;
      g.strokeStyle=i%4?'#fff6dd63':'#763a363d';
      g.lineWidth=.3+random()*.84;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+r,y-1.45*r);g.stroke();
    }
    return ctx.createPattern(paper,'repeat');
  }

  function renderer(canvas){
    const c=canvas.getContext('2d'),grain=texture(c);
    c.scale(2,2);
    c.lineCap=c.lineJoin='round';
    const grad=(x,y,u,v,...colors)=>{
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    };
    function paint(path,fill,edge,width=1,roughness=0){
      if(fill){c.fillStyle=fill;c.fill(path)}
      if(roughness){c.globalAlpha=roughness;c.fillStyle=grain;c.fill(path);c.globalAlpha=1}
      if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path)}
    }
    function dot(x,y,rx,ry,fill,angle=0){
      const p=new Path2D();p.ellipse(x,y,rx,ry,angle,0,Math.PI*2);paint(p,fill);
    }
    function glint(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      paint(new Path2D('M0 -1 Q.05 -.04 .76 0 Q.08 .07 0 1 Q-.06 .09 -.76 0 Q-.12 -.12 0 -1Z'),'#fff3c7','#d8a05c',.1);
      c.restore();
    }
    return (t,core,pressure)=>{
      c.clearRect(0,0,320,180);
      const ink=pigment(t,0x503738,0x956050,0xb5826c);
      const body=pigment(t,0x694344,0xb3755e,0xe6b991);
      const light=pigment(t,0x936b61,0xdd9e79,0xffe6c4);
      const cream=pigment(t,0xb98d7a,0xf5c2a0,0xfff3da);
      const low=pigment(core,0x67464c,0xad6950,0xcc7e83);
      const jam=pigment(core,0x876161,0xda9065,0xf3a9ab);
      const high=pigment(core,0xb08679,0xf7c68f,0xffdad2);
      const wobble=core-t, round=smooth(0,1,t);
      c.save();
      c.translate(160,139);c.scale(1,.19);
      const shadow=c.createRadialGradient(0,0,6,0,0,108);
      shadow.addColorStop(0,'#a96b504d');shadow.addColorStop(.64,'#c7836333');shadow.addColorStop(1,'#bf7e5100');
      dot(0,0,108,108,shadow);
      c.restore();
      glint(51,62+5*t,6+4*t);
      glint(264,82-21*t,5+t*7);
      glint(251,40-4*t,2.5+t*3);
      // The mould softens from a sharply bevelled square to a rounded praline.
      c.save();
      c.translate(160,137);
      c.scale(1+.026*pressure,1-.048*pressure);
      c.rotate((.5-t)*.056+wobble*.048);
      c.translate(-160,-137);
      const h=76+round*8, w=67+t*4;
      const x=178,y=138-h;
      const r=6+round*56, foot=6+round*13;
      // A bevel and a dome share one convex contour. Extrude it between the
      // two points tangent to the depth vector so the seam has no notches.
      const rim=[];
      function corner(ax,ay,bx,by,cx,cy,ex,ey){
        for(let i=0;i<=16;i++){
          const u=i/16,v=1-u;
          const cubic=(a,b,c,d)=>v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d;
          rim.push([cubic(ax,bx,cx,ex),cubic(ay,by,cy,ey)]);
        }
      }
      const taper=7-6*round;
      corner(x-w,138-foot,x-w+1,138-foot*.5,x-w+foot*.36,138,x-w+foot,138);
      corner(x-w+foot,138,x-18,140,x+18,140,x+w-foot,138);
      corner(x+w-foot,138,x+w-foot*.36,138,x+w-1,138-foot*.5,x+w,138-foot);
      corner(x+w-taper,y+r,x+w-taper-1,y+.38*r,x+w-taper-r*.42,y,x+w-taper-r,y);
      corner(x-w+taper+r,y,x-w+taper+r*.42,y,x-w+taper+1,y+.38*r,x-w+taper,y+r);
      const dx=-37,dy=-27;
      let a=0,b=0;
      const travel=rim.map(([u,v])=>u*dy-v*dx);
      travel.forEach((d,i)=>{
        if(d>travel[a])a=i;
        if(d<travel[b])b=i;
      });
      function outline(extrude){
        const path=new Path2D();
        for(let i=0;i<rim.length;i++){
          const [u,v]=rim[i];
          const far=i>=b||i<=a;
          if(extrude&&i===b)path.lineTo(u,v);
          path.lineTo(u+(far&&extrude?dx:0),v+(far&&extrude?dy:0));
          if(extrude&&i===a)path.lineTo(u,v);
        }
        path.closePath();return path;
      }
      const face=outline(false),shell=outline(true);
      c.save();
      c.clip(shell);
      c.fillStyle=grad(0,y-28,0,141,cream,light,body,ink);
      c.fillRect(20,10,270,150);
      const side=grad(95,74-round*18,111,47-round*18,body,'#91655835','#fff1d900');
      c.fillStyle=side;c.fillRect(42,18,220,140);
      paint(new Path2D(`M69 89 Q76 ${y-12} ${95+r*.57} ${y-20} Q131 ${y-25} 205 ${y-21}`),null,'#ffebce69',2.8);
      // Thin piped lines follow the curved upper surface, ending at the cut.
      for(let i=0;i<3;i++){
        const u=96+i*37;
        const stripe=new Path2D();
        stripe.moveTo(u+31,18);
        stripe.bezierCurveTo(u+26,41,u-16,43,u-12,79);
        stripe.quadraticCurveTo(u-9,119,u-18,146);
        paint(stripe,null,'#60282933',7);
        c.save();c.translate(-1,-1.4);
        paint(stripe,null,'#ffedcb',5.1);
        c.translate(-1.4,.3);paint(stripe,null,'#fff8e6',1.4);c.restore();
      }
      c.globalAlpha=.85;c.fillStyle=grain;c.fillRect(45,21,230,130);c.globalAlpha=1;
      c.restore();
      paint(shell,null,ink,1.05);
      // Cut edge, inner bevel and filling are nested in that same mould.
      paint(face,grad(0,y,0,139,cream,light,body),ink,1.25,.66);
      c.save();c.translate(x,99);c.scale(.947,.91);c.translate(-x,-99);
      paint(face,null,'#fff2d782',1.7);
      c.restore();
      const sy=.55+.18*core;
      const sx=.69+.12*core;
      const middle=(y+138)*.5+1+wobble*2;
      c.save();
      c.translate(x,middle);c.scale(sx,sy);c.translate(-x,-(y+138)/2);
      paint(face,grad(0,y-5,0,144,low,jam,high,jam),low,1.65,.9-core*.47);
      c.clip(face);
      for(let i=0;i<28;i++){
        const u=x+Math.sin(31*i+1)*58,v=98+Math.cos(i*2.1)*31;
        const d=(1-core)**1.5*(1+i%4);
        dot(u,v,d,d*.6,i%2?'#ffdfb87d':'#62363266',i);
      }
      c.restore();
      const melt=smooth(.48,1,core);
      const lip=middle+h*.5*sy+.8;
      const drop=x+13+7*wobble;
      if(melt>0){
        c.save();c.translate(drop,lip-1);
        c.scale(Math.sqrt(melt),melt);
        const end=31+Math.max(-3,Math.min(3,wobble*30));
        const syrup=new Path2D(`M-26 -5 Q-10 -1 -10 10 C-11 ${end*.69} -10 ${end} 1 ${end}
          C14 ${end} 9 15 12 9 Q13 -1 23 -5`);
        paint(syrup,grad(0,-5,0,end,'#ffffff00',jam,jam,high,jam),null,0,.35);
        paint(new Path2D(`M-8 9 Q-12 ${end+4} 4 ${end} Q10 ${end-.5} 10 ${end-9}`),null,low,1);
        paint(new Path2D(`M-5 10 Q-7 21 -3 24`),null,'#fff5d8bf',2.2);
        c.restore();
      }
      c.save();
      c.globalAlpha=.22+core*.68;
      const reflection=new Path2D();
      reflection.moveTo(x-34,middle-9);
      reflection.quadraticCurveTo(x-30,middle-14-core*5,x-15,middle-14-core*5);
      paint(reflection,null,'#fff5dc',1.8+core*2.4);
      dot(x-7,middle-14-core*5,2.5,1.4,'#fff9e8');
      dot(x+33,middle+8,2,2.8,'#fff6e4',.5);
      c.restore();c.restore();
      for(const [u,v,s] of [[71,127,4],[60,135,2.2],[85,139,2.5],[246,148,2.5],[258,141,4.4]]){
        c.save();c.translate(u,v);c.scale(s*(1-.48*t),s*(1-.48*t));c.rotate(u);
        paint(new Path2D('M-1 0 L-.3 -1 L1 -.1 L.7 .7 L-.6 .6Z'),body,ink,.18);
        c.restore();
      }
    };
  }

  function mount(content,draft){
    const canvas=content.querySelector('.mood-piece'),range=content.querySelector('#softness');
    const label=content.querySelector('.mood-word'),token=content.querySelector('.mood-token');
    const knob=parseFloat(getComputedStyle(range).getPropertyValue('--knob'));
    let arrival,wordEntry;
    function interrupt(){
      arrival?.cancel();wordEntry?.cancel();
      arrival=wordEntry=null;
    }
    // The very bonbon just unwrapped lands in the slider. Its native thumb
    // stays interactive, even if the user catches it before the drop ends.
    function arrive(from,offset){
      const to=token.getBoundingClientRect();
      if(!to.width||!from.width||reduced.matches)return;
      const dx=from.x+from.width/2-to.x-to.width/2;
      const dy=from.y+from.height/2-to.y-to.height/2-offset;
      wordEntry=window.BoxRitual.animate(label,[
        {opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}
      ],180,{delay:235,fill:'backwards'});
      const center='translate(-50%,-50%) ';
      arrival=window.BoxRitual.animate(token,[
        {transform:center+`translate(${dx}px,${dy}px) scale(${from.width/to.width})`},
        {transform:center+`translate(${dx*.65-12}px,${dy*.6}px) scale(2.18) rotate(-9deg)`,offset:.33},
        {transform:center+'translateY(3px) scale(.92) rotate(4deg)',offset:.83},
        {transform:center}
      ],455,{easing:'cubic-bezier(.32,.52,.32,1)'});
    }
    const draw=renderer(canvas);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const events=new AbortController(),on=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal});
    let target=clamp(draft.softness/100),shell=target,core=target,velocity=0;
    let pressure=0,hand=null,frame=0,last=0;
    function tick(now){
      const dt=Math.max(.001,Math.min(.05,(now-last)/1000));
      last=now;
      shell+=(target-shell)*(1-Math.exp(-dt*54));
      // Closed-form damped spring. The ganache has a little more inertia.
      const dx=core-shell,b=(velocity+17*dx)/16,a=16*dt,decay=Math.exp(-17*dt);
      const next=decay*(dx*Math.cos(a)+b*Math.sin(a));
      velocity=16*decay*(b*Math.cos(a)-dx*Math.sin(a))-17*next;
      core=shell+next;
      const press=hand?1:0;
      pressure+=(press-pressure)*(1-Math.exp(-dt*24));
      const still=reduced.matches || (Math.abs(target-shell)<.0005&&Math.abs(target-core)<.0006&&Math.abs(velocity)<.01&&Math.abs(pressure-press)<.005);
      if(still){shell=core=target;velocity=0;pressure=reduced.matches?0:press}
      draw(shell,clamp(core),pressure);
      frame=still?0:requestAnimationFrame(tick);
    }
    function schedule(){
      if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    function caption(){
      const text=draft.mood||'还没记录心情';
      if(label.textContent!==text){
        label.textContent=text;
        if(!reduced.matches)label.animate?.([{opacity:.7,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:135});
      }
      token.style.setProperty('--fraction',range.valueAsNumber/100);
      range.setAttribute('aria-valuetext',text+'，'+taste(draft)+'，'+Math.round(draft.softness)+'/100');
      range.style.setProperty('--tone',accent(draft.softness));
    }
    function update(){
      interrupt();
      const n=range.valueAsNumber;
      target=n/100;
      // Older records retain their original selections until the first input.
      // Keep the legacy flavour enum for the sync format, never for geometry.
      draft.softness=n;
      draft.flavor=n<36?'cocoa':n>67?'white':'milk';
      draft.mood=describe(n);
      caption();schedule();
    }
    range.value=String(draft.softness);
    if(!draft.mood&&!draft.favorite)draft.mood=describe(draft.softness);
    caption();draw(shell,core,0);
    on(range,'input',update);
    // Keep full-pixel tracking on touch without requiring 1000 keystrokes.
    on(range,'keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageUp:10,PageDown:-10}[e.key];
      if(!step)return;
      e.preventDefault();
      range.value=String(range.valueAsNumber+step);
      update();
    });
    for(const el of [canvas,range]){
      on(el,'pointerdown',e=>{
        if(!e.isPrimary||e.button!==0||hand)return;
        interrupt();
        hand={id:e.pointerId,startX:e.clientX,initial:target,width:range.getBoundingClientRect().width-knob};
        if(el===canvas)el.setPointerCapture(e.pointerId);
        schedule();
      });
    }
    on(canvas,'pointermove',e=>{
      if(e.pointerId!==hand?.id||!canvas.hasPointerCapture(e.pointerId))return;
      const next=Math.round(1000*clamp(hand.initial+(e.clientX-hand.startX)/hand.width))/10;
      if(next!==range.valueAsNumber){range.value=String(next);update()}
    });
    function release(e){
      if(e.pointerId!==hand?.id)return;
      hand=null;schedule();
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(window,type,release);
    return {arrive,dispose(){interrupt();events.abort();cancelAnimationFrame(frame)}};
  }
  window.BoxMood={mount,taste,accent};
})();
