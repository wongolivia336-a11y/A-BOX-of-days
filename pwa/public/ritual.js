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


  function foilScene(index,chocolate) {
    return `<span class="paper-scene" aria-hidden="true" data-paper="${index%3}">
      <canvas class="paper-back"></canvas>
      <span class="bonbon-core">${chocolate}</span>
      <canvas class="paper-front"></canvas>
      <span class="shimmers"><i>✧</i><i>✦</i><i>✧</i><i>✦</i><i>✦</i></span>
    </span>`;
  }
  // A tap uses the same reversible path as a drag. Match the velocities
  // at the seal, release and reveal so there is no stop between them.
  const pullKeys=[[0,0,0],[.16,.106,.69],[.235,.145,.49],[.54,.53,1.68],[.805,.9,.98],[1,1,0]];
  function tapPosition(t){
    for(let k=1;k<pullKeys.length;k++){
      const [end,b,vb]=pullKeys[k];
      if(t>end)continue;
      const [start,a,va]=pullKeys[k-1];
      const span=end-start,u=(t-start)/span,v=1-u;
      return a+(b-a)*u*u*(1+2*v)+span*u*v*(va*v-vb*u);
    }
    return 1;
  }
  function foil(handle,{opened,progress,finish}){
    const draw=window.PaperWrap.create(handle,Number(handle.firstElementChild.dataset.paper));
    if(opened){draw(1,0);return null}
    let position=0,velocity=0,target=0,bend=0,wrist=0,frame=0,last=0,grip=null;
    let auto=null,ignoreClick=false,dead=false,press=0;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const events=new AbortController();
    const on=(type,fn)=>handle.addEventListener(type,fn,{signal:events.signal});
    function schedule(){
      if(!frame && !dead){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    function tick(now){
      if(dead || !handle.isConnected)return;
      const dt=Math.min(.045,Math.max(.001,(now-last)*.001));last=now;
      const previous=position;
      if(motion.matches){
        position=target;velocity=bend=0;auto=null;
      }else if(auto){
        const t=clamp((now-auto.start)/auto.duration);
        const eased=auto.from===0&&auto.to===1?tapPosition(t):.5-.5*Math.cos(t*Math.PI);
        position=auto.from+(auto.to-auto.from)*eased;
        velocity=(position-previous)/dt;
        if(t>=1){position=auto.to;velocity=0;auto=null}
      }else{
        // Track the current grip tightly, then use a slower critically damped
        // response to carry the hand's velocity through release.
        const rate=grip?105:target?16.5:22;
        const dx=position-target,b=velocity+rate*dx,e=Math.exp(-rate*dt);
        position=clamp(target+(dx+b*dt)*e);
        velocity=(velocity-rate*b*dt)*e;
      }
      const pressure=motion.matches?0:grip?1:0;
      press+=(pressure-press)*(1-Math.exp(-dt*34));
      bend+=(wrist-bend)*(1-Math.exp(-dt*34));
      const still=motion.matches || (!auto && Math.abs(pressure-press)<.01 && Math.abs(position-target)<.003 &&
        Math.abs(velocity)<.06 && Math.abs(wrist-bend)<.11);
      if(still){position=target;bend=motion.matches?0:wrist;velocity=0;press=pressure}
      const flutter=motion.matches?0:Math.min(1.8,Math.max(-1.8,velocity))*Math.sin(Math.PI*position);
      draw(position,bend,flutter,press);
      progress(position);
      if(!still){frame=requestAnimationFrame(tick);return}
      frame=0;
      if(!grip && position===1)finish();
    }
    function drop(){
      const previous=grip;grip=null;wrist=0;
      if(previous && handle.hasPointerCapture(previous.id))handle.releasePointerCapture(previous.id);
      handle.classList.remove('held');
    }
    function settle(to,programmatic=true){
      if(dead || (auto && auto.to===to))return;
      drop();target=to;
      auto=programmatic && !motion.matches?{start:performance.now(),duration:Math.max(180,(to?1120:560)*Math.abs(to-position)),from:position,to}:null;
      if(!auto)velocity=Math.max(-3,Math.min(3,velocity));
      schedule();
    }
    on('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || grip)return;
      ignoreClick=false;auto=null;
      const travel=Math.max(110,Math.min(173,handle.clientHeight*.61));
      grip={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,time:e.timeStamp,speed:0,start:position,tilt:bend,moved:false,travel};
      target=position;velocity=0;
      handle.setPointerCapture(e.pointerId);handle.classList.add('held');
      schedule();
    });
    function sample(e){
      const dx=e.clientX-grip.x,dy=grip.y-e.clientY;
      const dt=e.timeStamp-grip.time;
      if(dt>0 && (e.clientY!==grip.lastY || dt>60)){
        grip.speed=dt>90?0:grip.speed*.4+.6*((grip.lastY-e.clientY)/dt);
        grip.lastY=e.clientY;grip.time=e.timeStamp;
      }
      if(Math.hypot(dx,dy)>4)grip.moved=true;
      if(!grip.moved)return;
      const raw=grip.start+dy/grip.travel;
      target=clamp(raw);
      wrist=22*Math.tanh((dx*.46+grip.tilt)/22);
      schedule();
    }
    on('pointermove',e=>{if(e.pointerId===grip?.id)sample(e)});
    on('pointerup',e=>{
      if(e.pointerId!==grip?.id)return;
      sample(e);
      const {moved,speed,travel}=grip;
      drop();
      if(!moved)return;
      ignoreClick=true;
      const open=target>=.48 && speed>-.5 || target>.17 && speed>.55;
      velocity=velocity*.42+speed*580/travel;
      settle(open?1:0,false);
    });
    const cancel=e=>{
      if(e.pointerId!==grip?.id)return;
      ignoreClick=true;settle(0,false);
    };
    on('pointercancel',cancel);
    on('lostpointercapture',cancel);
    on('click',e=>{
      e.stopPropagation();
      if(!ignoreClick || !e.detail)settle(1);
      ignoreClick=false;
    });
    draw(0,0);
    return {
      settle,
      rewind(){
        position=1;draw(1,0);settle(0);
      },
      dispose(){dead=true;events.abort();cancelAnimationFrame(frame);drop()}
    };
  }
  window.BoxRitual={animate,enter,lid,foilScene,foil};
})();
