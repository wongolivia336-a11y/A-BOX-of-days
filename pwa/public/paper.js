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
  function project(v,p,wave){
    const turn=smooth(0,1,p*1.52-(1-v)*.52);
    return turn*(1.91+.09*Math.sin(v*8))+.23*wave*Math.sin(v*5);
  }
  const projection=new Float32Array(129);
  for(let i=0;i<projection.length;i++){
    const t=i/128;
    let travel=0;
    for(let j=1;j<=24;j++){
      const a=project(j/24,t,Math.sin(pi*t));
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
      const h=68+7*p;
      const folds=[[-34,-h+6],[0,-h],[35,-h+2-9*p]];
      for(let i=1;i<=18;i++)folds.push([35-(i%2?6:0)+3*Math.sin(i*.8+ripple)*p,-h+(2*h*i/18)+p*6*(i/9-1)]);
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
    // Integrate a strip of paper along its arc length. The free edge curls
    // first. z controls projection, underside shading and the seal's angle.
    function fold(dir,p,bend,flutter){
      const rows=[],slices=24,len=dir===1?105:89;
      let y=139-dir*68,z=0;
      for(let j=0;j<=slices;j++){
        const v=j/slices;
        const angle=project(v,p,Math.sin(pi*p))+flutter*v*.03;
        if(j){
          y+=dir*len/slices*Math.cos(angle);
          z+=len/slices*Math.sin(angle);
        }
        const wave=Math.sin(pi*p), skew=bend*v*(1-p);
        rows.push({y,z,v,angle,w:96+25*p+z*.09,dx:skew+dir*wave*v*3,
          bow:dir*(v*v*(18-27*p)+wave*v*8),tilt:skew*.49+dir*flutter*v*1.1});
      }
      const point=(j,u)=>{
        const row=rows[j],{v,w,dx,y,bow,tilt,z}=row;
        const ripple=p*(1.4+v)*Math.sin(u*11+v*3+dir);
        return [180+dx+u*w,y-bow*u*u+tilt*u+ripple-dir*.075*z];
      };
      const cross=j=>Array.from({length:21},(_,k)=>point(j,k*.1-1));
      const bands=rows.map((_,j)=>cross(j));
      const last=bands[slices],start=bands[0],shapePath=start.concat(last.slice().reverse());
      const turn=smooth(.36,.85,p);
      c.save();
      if(dir===1){
        c.save();c.translate(0,2+8*Math.sin(pi*p));
        shape(c,shapePath,'rgba(117,74,75,'+(.16*(1-p))+')');c.restore();
      }
      // Draw only the visible surface of each strip, including its turning edge.
      for(let j=1;j<=slices;j++){
        const theta=rows[j].angle;
        const underside=Math.cos(theta)<0;
        const face=underside?'#fff2ca':cream;
        const strip=bands[j-1].concat(bands[j].slice().reverse());
        shape(c,strip,face,face,.95);
        if(underside){
          shape(c,strip, j%5<2?'#ebb9624d':'#fffefa8a');
        }else{
          if(j%6<3) shape(c,strip,tint+'b5',tint+'80',.5);
          const gloss=Math.max(0,Math.sin(theta*2.6));
          if(gloss>0)shape(c,strip,'rgba(255,255,255,'+(gloss*.65)+')');
          const depth=Math.pow(Math.sin(theta),5);
          if(depth>0)shape(c,strip,'rgba(139,90,86,'+(depth*.19)+')');
        }
      }
      function trail(u){return rows.map((_,j)=>point(j,u))}
      if(turn<1){
        c.globalAlpha=1-turn;
        for(let k=0;k<12;k++){
          const u=k/6-1;
          shape(c,trail(u).concat(trail(u+.079).reverse()),tint+'99');
          shape(c,trail(u+.102),null,line+'60',.52);
          if(k%2)for(const j of [5,15]){
            const [x,y]=point(j,u+.07);
            spark(c,x,y,3.6*(1-turn),'#fffdf1');
          }
        }
        c.globalAlpha=1;
      }
      const ridge=rows.findIndex(t=>t.angle>pi/2);
      const maxRow=ridge<0?slices:Math.max(1,ridge);
      const boundary=start.concat(bands[maxRow].slice().reverse());
      shape(c,boundary,gr,line+'ba',.78);
      for(const side of [-1,1]){
        shape(c,[point(0,side),point(6,side*.76),point(4,side*.98)],ink+'20');
        shape(c,[point(0,side),point(9,side*.8),point(3,side*.94)],'#ffffff7a');
      }
      shape(c,last,null,'#be906c',1.4);
      shape(c,bands[slices-1],null,'#fff5cb',2);
      if(ridge>0 && ridge<slices){
        shape(c,bands[ridge],null,'#c89769',1.25);
        shape(c,bands[ridge-1],null,'#fffcdf',1.6);
      }
      if(dir===1 && p<.76){
        const t=rows[19],pos=point(19,0);
        c.globalAlpha=1-smooth(.42,.74,p);
        sticker(c,pos[0],pos[1],Math.max(.08,Math.cos(t.angle)),bend*.011-.14+p*.36,palettes[tone],gr);
      }
      c.restore();
    }
    return function paint(p,bend,flutter=0){
      c.clearRect(0,0,360,278);
      const l=smooth(.26,.88,p+bend*.002),r=smooth(.32,.95,p-bend*.002);
      const top=unfolded(clamp(p/.74)),bottom=unfolded(smooth(.25,1,p)),rise=smooth(.48,.985,p);
      lining(smooth(.17,.94,p),l,r);
      wing(-1,l,flutter);wing(1,r,-flutter);
      fold(-1,bottom,-bend*.32,-flutter*.6);
      fold(1,top,bend,flutter);
      sweet.style.transform=`translate(-50%,${-50-5*Math.sin(pi*rise)}%) rotate(${(1-rise)*-7}deg) scale(${.74+.26*rise+.05*Math.sin(pi*rise)})`;
      stars.style.transform=`scale(${.7+.3*rise})`;
      stars.style.opacity=smooth(.61,.98,p);
    };
  }
  window.PaperWrap={create};
})();
