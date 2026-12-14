/* Paper and foil, illustrated in layers so each fold follows the hand. */
(function ritual(){
  'use strict';
  const clamp = n => Math.min(1, Math.max(0, n));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const curve = (a,b,p) => {
    const t = clamp((p-a)/(b-a));
    return t*t*(3-2*t);
  };
  const ease = 'cubic-bezier(.2,.76,.2,1)';
  function animate(el, frames, duration=300, options={}) {
    if (!el?.animate || reduced()) return null;
    return el.animate(frames,{duration,easing:ease,...options});
  }
  function enter(el, direction=0) {
    animate(el,[
      {opacity:0,transform:`translate3d(${direction*24}px,${direction?0:11}px,0)`},
      {opacity:1,transform:'none'}
    ],280);
  }
  // A single clock handles both direct manipulation and settling. A second
  // grab interrupts the animation at its current position, even on the return.
  function pull(handle, {travel,paint,complete,initial=0,milliseconds=640}) {
    let p=initial, bend=0, frame=0, grip=null, target=null, ignoreClick=false;
    const events=new AbortController();
    const on=(type,fn)=>handle.addEventListener(type,fn,{signal:events.signal});
    function stop() {
      cancelAnimationFrame(frame);
      frame=0;
      target=null;
    }
    function release() {
      const active=grip;
      grip=null;
      if (active && handle.hasPointerCapture(active.id)) handle.releasePointerCapture(active.id);
      handle.classList.remove('held');
    }
    function settle(to, speed=0) {
      if(target===to) return;
      stop();
      release();
      const start=performance.now(), from=p, tilt=bend;
      const duration=reduced()?0:Math.max(130,(to?milliseconds:360)*Math.sqrt(Math.abs(to-p)))/(1+Math.min(.48,speed*.28));
      target=to;
      function tick(now){
        if(!handle.isConnected) return;
        const t=duration?clamp((now-start)/duration):1;
        // Eased lift for a tap, continuous momentum for a pull. A released
        // incomplete fold relaxes quickly and the paper rocks back to rest.
        const s=to ? 1-Math.pow(1-t,3)*(1+(from>.01?0:2.6)*t) : 1-Math.pow(1-t,3);
        p=from+(to-from)*s;
        bend=tilt*(1-s)+(to?0:Math.sin(t*Math.PI*2)*from*10*(1-t));
        paint(p,bend);
        if(t<1){frame=requestAnimationFrame(tick);return}
        stop();
        complete(to);
      }
      frame=requestAnimationFrame(tick);
    }
    on('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || grip) return;
      ignoreClick=false;
      const resume=target;
      stop();
      grip={id:e.pointerId,x:e.clientX,y:e.clientY,prev:e.clientY,time:e.timeStamp,
        base:p,bend,velocity:0,moved:false,resume,travel:travel()};
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('held');
    });
    function sample(e){
      const dx=e.clientX-grip.x,dy=grip.y-e.clientY,dt=e.timeStamp-grip.time;
      if(dt>0 && (e.clientY!==grip.prev || dt>65)){
        grip.velocity=dt>90?0:(grip.prev-e.clientY)/dt;
        grip.prev=e.clientY;
        grip.time=e.timeStamp;
      }
      grip.moved ||= Math.hypot(dx,dy)>5;
      if(!grip.moved) return;
      p=clamp(grip.base+dy/grip.travel);
      bend=Math.max(-22,Math.min(22,grip.bend+dx*.36));
    }
    on('pointermove',e=>{
      if(e.pointerId!==grip?.id) return;
      sample(e);
      if(grip.moved && !frame) frame=requestAnimationFrame(()=>{frame=0;paint(p,bend)});
    });
    on('pointerup',e=>{
      if(e.pointerId!==grip?.id) return;
      sample(e);
      const {moved,velocity}=grip;
      release();
      if(!moved) return; // The native click also covers Enter, Space and taps.
      ignoreClick=true;
      const finish = p>=.44 && velocity>-.48 || p>.13 && velocity>.55;
      settle(finish?1:0,Math.abs(velocity));
    });
    function cancel(e) {
      if(e.pointerId!==grip?.id) return;
      ignoreClick=true;
      settle(grip.resume??0);
    }
    on('lostpointercapture',cancel);
    on('pointercancel',cancel);
    on('click',e=>{
      // Do not let the compatibility click after a drag reopen a returned fold.
      e.stopPropagation();
      if(!ignoreClick || e.detail===0) settle(1);
      ignoreClick=false;
    });
    paint(p,bend);
    return {settle,dispose(){events.abort();release();stop()}};
  }

  function lid(box, opened, update) {
    const cover=box.querySelector('.box-lid'),tray=box.querySelector('.tray');
    const shade=box.querySelector('.tray-shade'),toggle=box.querySelector('.lid-switch');
    const edge=box.querySelector('.lid-shine');
    function paint(p,bend) {
      // Compensate the near edge's perspective so it moves with the pointer.
      const angle=Math.acos(1-p);
      const scale=1-.14*Math.sin(angle);
      cover.style.transform=`perspective(2400px) translateY(${-p*4}px) scaleY(${scale}) rotateX(${angle}rad) rotateZ(${bend*.085*(1-p)}deg)`;
      cover.style.opacity=1-curve(.88,1,p);
      shade.style.opacity=.46*(1-p)*(1-p);
      edge.style.transform=`translate3d(0,${p*165-70}%,0)`;
      edge.style.opacity=Math.sin(p*Math.PI)*.52;
    }
    function done(value) {
      const wasOpen=opened;
      const keyboard=cover.matches(':focus-visible');
      opened=!!value;
      tray.inert=!opened;
      cover.inert=opened;
      box.classList.toggle('is-open',opened);
      toggle.setAttribute('aria-expanded',String(opened));
      toggle.textContent=opened?'合上盒盖':'打开盒盖';
      if(opened && !wasOpen) {
        animate(tray,[{transform:'translateY(2px)'},{transform:'translateY(-1.5px)'},{transform:'none'}],260);
        if(keyboard) (tray.querySelector('.today')||tray.querySelector('.date-button')).focus({preventScroll:true});
      } else if(!opened && wasOpen) {
        animate(box,[{transform:'none'},{transform:'translateY(2px)',offset:.3},{transform:'none'}],245);
      }
      update(opened);
    }
    const controller=pull(cover,{travel:()=>Math.max(112,box.clientHeight*.51),
      initial:+opened,paint,complete:done,milliseconds:510});
    toggle.onclick=()=>{
      if(opened)tray.inert=true;
      controller.settle(opened?0:1);
    };
    return controller;
  }

  // Each fold has a front and a lining. Keep the bonbon stationary under
  // the seam until the paper clears it. Coordinates are in a 320 × 242 scene.
  const tones=[
    ['#f7c6c1','#e397a2','#aa4857'],
    ['#e9daef','#c4aed8','#755286'],
    ['#ece9bc','#c4cd8b','#667136']
  ];
  function foilScene(index, chocolate) {
    const [light,mid,ink]=tones[index%3];
    return `<span class="paper-scene" aria-hidden="true" style="--tissue:${light};--print:${ink}">
      <svg viewBox="0 0 320 242" class="paper-back">
        <defs>
          <linearGradient id="lining" x2=".36" y2="1">
            <stop stop-color="#ad774a"/><stop offset=".14" stop-color="#fff3bc"/>
            <stop offset=".38" stop-color="#e4b665"/><stop offset=".65" stop-color="#ffe8a1"/>
            <stop offset=".86" stop-color="#fff3cc"/><stop offset="1" stop-color="#c98d4c"/>
          </linearGradient>
          <linearGradient id="rosePaper" x2=".22" y2="1">
            <stop stop-color="${ink}"/><stop offset=".09" stop-color="${mid}"/>
            <stop offset=".29" stop-color="${light}"/><stop offset=".65" stop-color="${light}"/>
            <stop offset=".9" stop-color="${mid}"/><stop offset="1" stop-color="${ink}"/>
          </linearGradient>
          <linearGradient id="turn" x2="0" y2="1">
            <stop stop-color="#9a5a27"/><stop offset=".15" stop-color="#ffeaab"/>
            <stop offset=".42" stop-color="#fff9ed"/><stop offset=".7" stop-color="#eed09a"/>
            <stop offset="1" stop-color="#be834c"/>
          </linearGradient>
          <pattern id="lattice" patternUnits="userSpaceOnUse" width="35" height="32">
            <path d="M0 16 17.5 0 35 16 17.5 32Z" fill="none" stroke="${ink}" stroke-width=".7" opacity=".35"/>
            <path d="M17.5 9Q18 16 23 16Q18 16 17.5 23Q17 16 12 16Q17 16 17.5 9" fill="#fff7cb"/>
            <circle r="2.2" fill="${ink}"/>
          </pattern>
        </defs>
        <g class="liner">
          <path d="M20 28 73 30 99 25 151 31 204 26 253 32 299 28 293 68 300 103 292 154 297 211 245 208 213 216 160 210 104 215 70 207 22 211 29 168 21 137 28 91Z" fill="url(#lining)" stroke="#bd8959"/>
          <path d="M20 28 107 88 99 25 160 93 253 32 214 85 299 28 244 120 297 211 202 155 213 216 158 151 104 215 102 156 22 211 76 109Z" fill="#fff5d2" opacity=".58"/>
          <path d="M35 48 98 95 28 91 78 119 29 168 110 146 70 207 158 156 245 208 215 156 292 154 227 123 293 68 206 95 204 26 154 91 73 30Z" fill="none" stroke="#ba803d" opacity=".56"/>
        </g>
      </svg>
      <span class="bonbon-core">${chocolate}</span>
      <svg viewBox="0 0 320 242" class="paper-front">
        <defs>
          <g id="pleat">
            <path d="M53 55 91 61 123 97 119 143 87 182 53 187 59 177 51 169 59 161 51 153 59 145 51 137 59 129 51 121 59 113 51 105 59 97 51 89 59 81 51 73 59 65Z" fill="url(#rosePaper)" stroke="${ink}" stroke-width=".9"/>
            <path d="M67 61 69 178M72 63 73 176M76 62 77 176" fill="none" stroke="${ink}" opacity=".44"/>
            <path d="M81 61 118 99 85 79 115 121 82 154 116 142 85 180 93 136Z" fill="${ink}" opacity=".43"/>
            <path d="M58 82 103 99 56 92M58 152 103 135 54 160M59 113 110 122 59 127" fill="#fff8e1" opacity=".6"/>
          </g>
        </defs>
        <use class="wing-left" href="#pleat"/><use class="wing-right" href="#pleat"/>
        <g class="lower-fold">
          <path d="M77 180 77 77Q112 116 162 108T243 77L243 181Q195 193 154 187T77 180Z" fill="url(#rosePaper)" stroke="${ink}"/>
          <path d="M78 180 78 78Q112 116 162 108T242 78L242 180Q165 193 78 180Z" fill="url(#lattice)"/>
          <path d="M78 178 105 143 81 164M242 179 220 136 241 159M82 180 101 183 130 170" fill="${ink}" opacity=".5"/>
          <path d="M79 83Q155 157 242 82L242 96Q168 173 79 96Z" fill="url(#turn)"/>
        </g>
        <path class="lower-lining" fill="url(#turn)" stroke="#ae7542" stroke-width=".8"/>
        <path class="seam-shadow" fill="#54212e" opacity=".27"/>
        <path class="upper-fold" fill="url(#rosePaper)" stroke="${ink}"/>
        <path class="upper-pattern" fill="url(#lattice)"/>
        <path class="crease" fill="${ink}" opacity=".36"/>
        <path class="rolled-edge" fill="url(#turn)" stroke="#ad763a" stroke-width=".75"/>
        <g class="wax-seal">
          <circle cy="3" r="30" fill="#763232" opacity=".21"/>
          <circle r="30" fill="${ink}" stroke="#ffe29c" stroke-width="2"/>
          <circle r="25" fill="none" stroke="#ffe7ab" stroke-dasharray="1 3" stroke-width="2"/>
          <path fill="url(#lining)" d="M0 -10C-8 -28 -27 -9 -10 0C-28 9 -7 26 0 10C9 27 27 7 10 0C27 -9 8 -27 0 -10Z"/>
          <path d="M-2 1Q3 15 11 18" stroke="#fae3a0" stroke-width="1.6" fill="none"/>
          <circle r="3" fill="${ink}"/>
        </g>
      </svg>
      <span class="shimmers">${['✧','✦','✧','✦','✦'].map(s=>`<i>${s}</i>`).join('')}</span>
    </span>`;
  }
  function foil(handle, {opened, progress, finish}) {
    const find=name=>handle.querySelector('.'+name);
    const liner=find('liner'),core=find('bonbon-core'),left=find('wing-left'),right=find('wing-right');
    const lower=find('lower-fold'),under=find('lower-lining'),upper=find('upper-fold'),pattern=find('upper-pattern');
    const seal=find('wax-seal'),roll=find('rolled-edge'),crease=find('crease'),shade=find('seam-shadow');
    const stars=find('shimmers');
    function paint(p,bend) {
      const tension=curve(0,.19,p), peel=curve(.075,.69,p), loose=curve(.25,.88,p);
      const a=curve(.12,.78,p), b=curve(.22,.87,p), lag=curve(.32,.91,p);
      const x=160+bend*(1-peel)+10*Math.sin(peel*Math.PI);
      const y=148-13*tension-100*peel;
      const corner=76-25*a;
      const lift=54-25*a;
      const curl=10+12*Math.sin(peel*Math.PI);
      const border=`M${corner} ${lift} Q153 ${lift+6} ${320-corner} ${lift} L${320-corner} ${lift+23-10*peel}`;
      const seam=`Q${x+53} ${y-10} ${x} ${y} Q${x-39} ${y-1} ${corner} ${lift+24-10*peel}`;
      const face=`${border} ${seam}Z`;
      upper.setAttribute('d',face);
      pattern.setAttribute('d',face);
      shade.setAttribute('d',face);
      shade.setAttribute('transform',`translate(0 ${4+curl*.22})`);
      shade.style.opacity=.24*(1-peel);
      const crimp=`M${corner+1} ${lift}l26 10 -20 12 14 -12Z M${320-corner-1} ${lift}l-31 9 23 8 -12 -9Z`;
      crease.setAttribute('d',crimp);
      roll.setAttribute('d',`M${320-corner} ${lift+23-10*peel} ${seam} Q${x-39} ${y-1-curl} ${x} ${y-curl} Q${x+53} ${y-10-curl} ${320-corner} ${lift+23-10*peel}Z`);
      seal.setAttribute('transform',`translate(${x} ${y-14+peel*9}) rotate(${bend*.9+peel*19}) scale(${1-.52*peel} ${1-.75*peel})`);
      seal.style.opacity=1-curve(.3,.73,p);
      left.setAttribute('transform',`translate(${-42*b} ${3*b}) rotate(${-6*b} 80 121)`);
      right.setAttribute('transform',`translate(${320+41*lag} ${-3*lag}) scale(-1 1) rotate(${-9*lag} 80 121)`);
      lower.setAttribute('transform',`translate(160 ${184+24*loose}) scale(${1+.31*loose} ${1-.82*loose}) translate(-160 -184)`);
      const edge=184+24*loose-19*loose;
      under.setAttribute('d',`M${77-26*loose} ${edge}Q120 ${edge-19} 161 ${edge-8}T${243+26*loose} ${edge} Q197 ${edge+15} 148 ${edge+5}T${77-26*loose} ${edge}Z`);
      under.style.opacity=curve(.53,.88,p);
      liner.setAttribute('transform',`translate(160 121) scale(${.64+.36*a} ${.61+.39*loose}) translate(-160 -121)`);
      const rise=curve(.4,.94,p);
      core.style.transform=`translate3d(-50%,${-50-6*Math.sin(rise*Math.PI)}%,0) rotate(${(1-rise)*-9}deg) scale(${.74+.26*rise+.05*Math.sin(rise*Math.PI)})`;
      core.style.opacity=curve(.09,.31,p);
      stars.style.opacity=curve(.62,.96,p);
      stars.style.transform=`scale(${.53+.47*rise})`;
      progress(p);
    }
    if(opened) {paint(1,0);return null}
    return pull(handle,{paint,travel:()=>Math.max(108,Math.min(154,handle.clientHeight*.62)),
      milliseconds:680,complete:value=>{if(value)finish()}});
  }
  window.BoxRitual={animate,enter,lid,foilScene,foil};
})();
