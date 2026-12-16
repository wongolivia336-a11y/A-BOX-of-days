/* A pencil wrapper with two independent rolling edges and two crimped ends. */
(function paper(){
  'use strict';
  const palettes=[
    ['#fff8f4','#fbcbd3','#dc829a','#be5f7b'],
    ['#f8fcf2','#cfe5b6','#91b980','#678962'],
    ['#fafaff','#d5e1fa','#8ca9dc','#667bb9']
  ];
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const pi=Math.PI;

  // Calibrate the visible edge's travel instead of interpolating angles.
  // A paper flap otherwise barely lifts during the first part of a slow pull.
  function project(v,p){
    const turn=smooth(0,1,(p-(1-v)*.58)/.42);
    return turn*(1.94+.085*Math.sin(v*8));
  }
  const projection=new Float32Array(129);
  for(let i=0;i<projection.length;i++){
    const t=i/128;
    let travel=0;
    for(let j=1;j<=24;j++){
      const a=project(j/24,t);
      travel+=1-Math.cos(a)+.075*Math.sin(a);
    }
    projection[i]=Math.max(travel,projection[i-1]||0);
  }
  function unfolded(f){
    if(f<=0 || f>=1)return clamp(f);
    const wanted=f*projection[128];
    let low=0,high=128;
    while(high-low>1){
      const mid=(low+high)>>1;
      if(projection[mid]<wanted)low=mid;else high=mid;
    }
    return (low+(wanted-projection[low])/(projection[high]-projection[low]))/128;
  }

  function sheet(canvas){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=360*dpr;canvas.height=278*dpr;
    const c=canvas.getContext('2d');
    c.scale(dpr,dpr);c.lineJoin=c.lineCap='round';
    return c;
  }
  // A tiny reproducible wax-pencil texture, made once and never resampled per tick.
  let grain;
  function pencil(ctx){
    if(!grain){
      grain=document.createElement('canvas');grain.width=grain.height=112;
      const g=grain.getContext('2d');
      let seed=415;
      const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      for(let i=0;i<2800;i++){
        const x=next()*112,y=next()*112,r=next()*3;
        g.strokeStyle=i%3?'#fffdf277':'#99565c23';g.lineWidth=next()*.84+.12;
        g.beginPath();g.moveTo(x,y);g.lineTo(x-r,y+r*.87);g.stroke();
      }
    }
    return ctx.createPattern(grain,'repeat');
  }
  function shape(c,points,fill,edge,width=.86){
    c.beginPath();
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i];if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  function gradient(c,x,y,a,b,colors){
    const g=c.createLinearGradient(x,y,a,b);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function spark(c,x,y,r,color){
    c.beginPath();c.moveTo(x,y-r);
    c.quadraticCurveTo(x+.7,y-1,x+r*.76,y);
    c.quadraticCurveTo(x+.7,y+1,x,y+r);
    c.quadraticCurveTo(x-.7,y+1,x-r*.76,y);
    c.quadraticCurveTo(x-.7,y-1,x,y-r);
    c.fillStyle=color;c.fill();
  }
  function sticker(c,x,y,s,angle,colors,grain){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(1,s);
    for(let i=0;i<4;i++){
      c.rotate(pi/2);
      c.beginPath();c.moveTo(0,2);
      c.bezierCurveTo(-23,-12,-11,-31,0,-23);
      c.bezierCurveTo(12,-32,22,-10,0,2);
      c.fillStyle=gradient(c,-11,-20,8,1,['#fff7ae','#ffe68b','#eeb56a']);c.fill();
      c.fillStyle=grain;c.fill();c.strokeStyle='#c38952';c.lineWidth=.8;c.stroke();
      shape(c,[[0,0],[1,-10],[-1,-16]],null,'#edbd61',.9);
    }
    c.fillStyle=colors[3];c.beginPath();c.arc(0,0,3.2,0,pi*2);c.fill();
    c.restore();
  }
  function create(handle,tone){
    const [cream,tint,line,ink]=palettes[tone]||palettes[0];
    const c=sheet(handle.querySelector('.paper-front')),base=sheet(handle.querySelector('.paper-back'));
    const gr=pencil(c),paper=pencil(base);
    const sweet=handle.querySelector('.bonbon-core'),stars=handle.querySelector('.shimmers');
    // Lining is a separate plane behind the chocolate. Its corners open out
    // at different rates so a diagonal tug changes which pleat unfolds first.
    function lining(p,l,r){
      base.clearRect(0,0,360,278);
      const a=75-l*42,b=285+r*42,t=72-31*p,h=206+30*p;
      const rim=[[a,t+2],[a+22,t-4],[128,t+2],[176,t-2],[229,t+6],[b,t],[b-5,110],[b,168],[b-7,h],[251,h-4],[205,h+2],[148,h-2],[94,h+3],[a,h],[a+6,149]];
      shape(base,rim,gradient(base,100,t,158,h,['#e5b682','#fff0bc','#fffaeb','#f2d3ae','#fff4cc']),'#c99c7466');
      for(const x of [a,b]){
        const d=x===a?1:-1;
        shape(base,[[x,t+3],[x+d*83,110],[x+d*37,t+4],[x+d*55,122]],'#fffbeebd','#d9ae785c');
        shape(base,[[x,h],[x+d*67,163],[x+d*25,h-3],[x+d*78,160]],'#fffef1bf','#ca965442');
      }
      shape(base,rim,paper);
    }
    function wing(side,p,ripple){
      c.save();c.translate(180,139);c.scale(side,1);c.translate(96+33*p,0);
      c.rotate(Math.sin(pi*p)*(.074+side*ripple*.042));
      const h=68+7*p+4*Math.sin(pi*p);
      const folds=[[-34,-h+6],[0,-h],[35,-h+2-9*p]];
      for(let i=1;i<=18;i++)folds.push([35-(i%2?6:0)+3*Math.sin(i*.8+ripple*.45)*p,-h+(2*h*i/18)+p*6*(i/9-1)]);
      folds.push([0,h],[-34,h-6],[-46+p*22,5]);
      shape(c,folds,gradient(c,-27,0,34,5,[line,cream,tint,cream,tint]),line);
      for(let i=0;i<9;i++){
        const y=(i-4)*h/4;
        shape(c,[[28,y],[4,y*.85],[-27,y*.49],[5,y*.98]],i%2?'#fffbedad':ink+'25');
      }
      for(const x of [9,13,17,22])shape(c,[[x,-h],[x+2*p,0],[x,h]],null,line+'88',.85);
      shape(c,folds,gr);
      c.restore();
    }
    function fold(dir,p,bend,flutter){
      const slices=24,cols=24,len=dir===1?105:89;
      const wave=Math.sin(pi*p), step=len/slices;
      const bands=Array.from({length:slices+1},()=>[]);
      const roll=[],angles=[];
      // Each vertical strip keeps its length. The centre is pulled before
      // the corners, and pulling off-axis shifts the crest across the sheet.
      for(let k=0;k<=cols;k++){
        const u=k*2/cols-1;
        const phase=clamp(p+wave*(.042-.083*u*u-dir*bend*u*.0037));
        let y=139-dir*68,z=0,crest=0;
        for(let j=0;j<=slices;j++){
          const v=j/slices;
          const angle=project(v,phase)+flutter*v*.043;
          if(j){
            y+=dir*step*Math.cos(angle);
            z+=step*Math.sin(angle);
          }
          const skew=bend*v*(1-p);
          const w=96+25*p+z*.09;
          const x=180+u*w+skew+dir*wave*v*3+u*wave*Math.sin(v*5+u*3)*2;
          const bow=dir*u*u*(v*v*(18-27*p)+wave*v*5);
          const crease=p*(1.4+v)*Math.sin(u*11+v*3+dir);
          const py=y-bow+crease-dir*.075*z+u*(skew*.24+dir*flutter*v*.95);
          bands[j].push([x,py]);
          const prev=bands[crest][k][1];
          if((py-prev)*dir>0)crest=j;
          if(k===cols/2)angles.push(angle);
        }
        roll.push(crest);
      }
      const start=bands[0],last=bands[slices];
      const ridge=roll.map((j,k)=>bands[j][k]);
      const turn=smooth(1.26,1.94,angles[slices]);
      c.save();
      // A narrow contact line grows softer as the flap rises. It stays on
      // the surface below the roll, including when the pull is reversed.
      if(p<.97){
        for(let n=3;n>=1;n--){
          const shade=ridge.map(([x,y])=>[x,y+dir*n*(1.4+wave*3.6)]);
          shape(c,ridge.concat(shade.reverse()),'rgba(115,61,61,'+((1-smooth(.5,.97,p))*.062)+')');
        }
      }
      // Paint face strips from hinge to rim. A moving highlight precedes
      // the bend. The reverse side occludes the checks as the lip rolls up.
      const trail=(k,other=0)=>bands.map(row=>{
        if(!other)return row[k];
        const [x,y]=row[k], [a,b]=row[k+1];
        return [x+(a-x)*other,y+(b-y)*other];
      });
      function check(){
        const to=1-smooth(.64,.97,p);
        if(!to)return;
        c.globalAlpha=to;
        for(let k=0;k<cols;k+=2){
          shape(c,trail(k).concat(trail(k+1).reverse()),tint+'9c');
          shape(c,trail(k+1,.25),null,line+'61',.56);
          if(k%4)for(const j of [5,15]){
            if(j>roll[k])continue;
            const [x,y]=bands[j][k+1];
            spark(c,x,y,3.4*(1-smooth(.6,1.58,angles[j])),'#fffdf5');
          }
        }
        c.globalAlpha=1;
      }
      let checked=false;
      for(let j=1;j<=slices;j++){
        const theta=angles[j];
        const reverse=smooth(1.38,1.77,theta);
        if(!checked&&theta>=pi/2){check();checked=true}
        const strip=bands[j-1].concat(bands[j].slice().reverse());
        if(reverse<1){
          shape(c,strip,cream,cream,.9);
          if(j%6<3)shape(c,strip,tint+'b5',tint+'88',.5);
          const gloss=Math.max(0,Math.sin(theta*2.75));
          if(gloss>0)shape(c,strip,'rgba(255,255,255,'+(gloss*.66)+')');
          const depth=Math.pow(Math.sin(theta),5);
          if(depth>0)shape(c,strip,'rgba(139,90,86,'+(depth*.23)+')');
        }
        if(reverse>0){
          c.globalAlpha=reverse;
          shape(c,strip,'#fff3d6','#fff3d6',.95);
          const band=.5+.5*Math.sin(j*1.26+.6);
          shape(c,strip,'rgba(235,185,98,'+(.06+band*.19)+')');
          c.globalAlpha=1;
        }
      }
      if(!checked)check();
      for(const side of [0,cols]){
        const s=side?1:-1;
        shape(c,[start[side],bands[6][side-s*3],bands[4][side]],ink+'1a');
        shape(c,[start[side],bands[9][side-s*2],bands[3][side]],'#ffffff82');
      }
      shape(c,start.concat(ridge.slice().reverse()),gr,line+'99',.75);
      if(turn>0){
        c.globalAlpha=turn;
        const edge=ridge.concat(last.slice().reverse());
        shape(c,edge,gradient(c,55,0,305,0,['#cc925630','#fffefa93','#d89e530c','#ffffedce','#c79b633a']));
        shape(c,edge,gr);
        shape(c,ridge,null,'#ca936a',1.25);
        shape(c,ridge.map(([x,y])=>[x,y-dir*1.6]),null,'#fffcdf',1.75);
        c.globalAlpha=1;
      }
      shape(c,last,null,'#bc8c65',1.28);
      shape(c,bands[slices-1],null,'#fff7d9',1.9);
      c.restore();
    }
    function peelSeal(p,bend,flutter,press){
      const lift=smooth(0,.17,p),away=smooth(.16,.73,p);
      const arc=Math.sin(pi*away),land=smooth(.56,.77,p);
      const x=180+bend*(.88+.4*lift)*(1-away)-away*122;
      const y=154.2-24*lift-64*away-55*arc-press*2.2;
      const tilt=bend*.013*(1-away)-.14+lift*.3-away*.79+flutter*.048;
      const sy=1-lift*.18-.32*arc-press*.07+.18*land;
      c.save();
      c.translate(x,y);
      c.rotate(tilt);
      const scale=1+.08*arc-.26*away;
      c.scale(scale,scale);
      // Only the loose edge casts a shadow at the start of a pull.
      c.globalAlpha=1-smooth(.16,.32,p)+land*.58;
      const shade=c.createRadialGradient(1,6,3,1,6,28);
      shade.addColorStop(0,'#91594c82');shade.addColorStop(1,'#91594c00');
      c.save();c.translate(0,2+lift*9*(1-land));c.scale(1,.82);
      c.fillStyle=shade;c.fillRect(-29,-23,60,60);c.restore();
      c.globalAlpha=1;
      c.scale(1+.05*lift-.04*press,1);
      sticker(c,0,0,sy,0,palettes[tone],gr);
      if(lift>0&&land<1){
        c.globalAlpha=lift*(1-land)*.9;
        c.beginPath();c.moveTo(-11,sy*19);
        c.quadraticCurveTo(0,sy*(21-9*lift),12,sy*16);
        c.bezierCurveTo(10,sy*23,5,sy*27,0,sy*23);
        c.quadraticCurveTo(-7,sy*28,-11,sy*19);
        c.fillStyle='#fff6ce';c.fill();c.strokeStyle='#c48b537d';c.lineWidth=.75;c.stroke();
      }
      c.restore();
    }
    return function paint(p,bend,flutter=0,press=0){
      c.clearRect(0,0,360,278);
      const l=smooth(.18,.81,p+bend*.004),r=smooth(.27,.93,p-bend*.004);
      const top=unfolded(clamp(p/.82*(.21+.79*smooth(0,.27,p))));
      const bottom=unfolded(smooth(.28,.97,p));
      const rise=smooth(.46,.97,p),lift=Math.sin(pi*rise);
      lining(smooth(.17,.94,p),l,r);
      wing(-1,l,flutter);wing(1,r,-flutter);
      fold(-1,bottom,-bend*.32,-flutter*.6);
      fold(1,top,bend,flutter);
      peelSeal(p,bend,flutter,press);
      sweet.style.transform=`translate(-50%,${-50-6*lift}%) rotate(${(1-rise)*-7+lift*3}deg) scale(${.75+.25*rise+.087*lift})`;
      stars.style.transform=`scale(${.72+.28*rise})`;
      stars.style.opacity=smooth(.72,1,p);
    };
  }
  window.PaperWrap={create};
})();
