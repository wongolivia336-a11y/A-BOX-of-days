/* Live countdown for the in-browser phone. */
(function(){
  'use strict';
  function create({element,now,selected,opened,go,canGo}){
    const get=s=>element.querySelector(s);
    const toggle=get('#islandToggle'),link=get('#islandDetail'),badge=get('.island-readout');
    const core=get('.island-core'),meter=get('#islandMeter'),ring=get('#islandProgressFill');
    const wingL=get('.island-left'),wingR=get('.island-right'),seal=get('.island-seal');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let timer=0,action=null,day=null,signature='',animation=null;
    function expand(on,focus=false){
      element.classList.toggle('is-expanded',on);
      toggle.setAttribute('aria-expanded',String(on));
      link.inert=!on;
      if(focus)toggle.focus({preventScroll:true});
    }
    function motion(p){
      const percent=Math.round(p*100);
      ring.setAttribute('stroke-dashoffset',100-percent);
      if(meter.getAttribute('aria-valuenow')!==String(percent))meter.setAttribute('aria-valuenow',percent);
      // The mini folds and the progress ring share the large wrapper's clock.
      if(reduced.matches)p=0;
      const t=Math.max(0,Math.min(1,(p-.05)/.89));
      const x=t*11,y=-Math.sin(t*Math.PI)*2,tilt=t*28;
      wingL.style.transform=`translate(${-x}px,${y}px) rotate(${-tilt}deg)`;
      wingR.style.transform=`translate(${x}px,${y}px) rotate(${tilt}deg)`;
      wingL.style.opacity=wingR.style.opacity=String(Math.min(1,2.7*(1-t)));
      seal.style.opacity=String(1-Math.min(1,p*4));
      core.style.scale=String(.54+t*.46);
      core.style.opacity=String(Math.min(1,t*3));
    }
    function set(mode='idle',detail={}){
      const idle=mode==='idle',today=now(),item=idle?selected():detail.item;
      const key=item?.date||detail.key||today;
      const [year,month,d]=key.split('-').map(Number);
      const days=window.BoxWidget.daysBetween(key,today);
      const date=(year===Number(today.slice(0,4))?'':year+'年')+month+'月'+d+'日';
      const weekday='周'+'日一二三四五六'[new Date(year,month-1,d).getDay()];
      const marked=mode==='saved'||mode==='revealed'||!!detail.open||(!item&&idle&&opened(key));
      const ready=days<=0&&!marked&&(!item||!!item.paper);
      const look=idle&&!item?'quiet':marked?'open':ready&&mode!=='unwrap'?'ready':'waiting';
      const tone=item?.paper||detail.paper||'rose';
      const title=item?.title || detail.title || (marked?'这颗巧克力已拆开':(key===today?'今天的巧克力':date+'的巧克力'));
      const summary=days>0?`还有 ${days} 天`:marked?'已拆开':ready?'等你拆开':'就在今天';
      const label=mode==='revealed'?(item?'收信啦':'拆开啦'):marked?'已拆':days>0?'天':ready?'可拆':'今天';
      const next=[mode,key,item?.id,title,tone,look,label,days,detail.color].join('|');
      if(signature===next && idle && !detail.force)return;
      const previous=element.dataset.mode;
      signature=next;
      clearTimeout(timer);
      if(mode==='day')day={...detail,key};
      if(!idle||previous!=='idle')expand(false);
      element.dataset.mode=mode;element.dataset.tone=tone;element.dataset.look=look;
      element.dataset.long=String(days>99);
      element.style.setProperty('--sugar',detail.color||'');
      const index=(d-1)%12;
      core.style.backgroundPosition=`${index%4*100/3}% ${Math.floor(index/4)*50}%`;
      if(mode!=='unwrap'){
        core.style.scale='';core.style.opacity='';
        wingL.style.cssText=wingR.style.cssText=seal.style.cssText='';
      }
      meter.setAttribute('aria-hidden',String(mode!=='unwrap'));
      meter.setAttribute('aria-valuenow',mode==='revealed'?'100':'0');
      badge.querySelector('b').textContent=days>0?String(days):'';
      badge.querySelector('small').textContent=label;
      const heading=mode==='saved'?'这一天已收好':mode==='unwrap'?'正在拆糖纸':title;
      const sub=mode==='saved'?detail.subtitle:`${date} · ${weekday}`;
      get('#islandTitle').textContent=heading;
      get('#islandSubtitle').textContent=sub;
      const available=idle&&canGo();
      get('.island-action').textContent=!available?'收起':ready?'去拆开':days>0?'看日期':'查看';
      action=available?()=>go(item,key):null;
      const words=heading+'，'+sub+(mode==='saved'?'':'，'+summary);
      toggle.setAttribute('aria-label',mode==='unwrap'?'正在拆糖纸':words);
      if(mode!=='idle'&&mode!==previous)document.getElementById('islandAnnouncement').textContent=words;
      animation?.cancel();
      if(!reduced.matches && mode!=='unwrap'){
        const pop=mode==='revealed'||mode==='saved';
        const icon=get('.island-treat');
        if(pop)animation=icon.animate([{transform:'scale(.86) rotate(-10deg)'},{transform:'scale(1.17) rotate(13deg)',offset:.46},{transform:'none'}],{duration:460,easing:'ease-out'});
        else if(previous!=='unwrap'&&look!=='quiet')animation=badge.animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
      }
      if(mode==='revealed')timer=setTimeout(()=>set('day',{...detail,open:true}),1670);
      if(mode==='saved')timer=setTimeout(()=>set(),1750);
    }
    function progress(p){
      if(p<.005){
        if(element.dataset.mode==='unwrap')set('day',day);
        return;
      }
      if(element.dataset.mode!=='unwrap')set('unwrap',day||{});
      motion(p);
    }
    function sync(){
      if(element.dataset.mode==='idle')set();
    }
    toggle.addEventListener('click',()=>{
      if(element.dataset.mode==='unwrap')return;
      // Recheck the destination when a form has been opened since the last sync.
      if(element.dataset.mode==='idle')set('idle',{force:true});
      expand(!element.classList.contains('is-expanded'));
    });
    link.addEventListener('click',()=>{
      expand(false,true);
      if(canGo())action?.();
    });
    document.addEventListener('pointerdown',e=>{
      if(element.classList.contains('is-expanded')&&!element.contains(e.target)){
        expand(false);
        if(e.target.matches('.overlay-scrim')){
          e.target.addEventListener('click',event=>event.stopPropagation(),{once:true});
        }
      }
    },true);
    document.addEventListener('focusin',e=>{
      if(element.classList.contains('is-expanded')&&!element.contains(e.target))expand(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&element.classList.contains('is-expanded')){
        e.stopImmediatePropagation();expand(false,true);
      }
    },true);
    return {set,sync,progress,collapse:()=>expand(false)};
  }
  window.BoxIsland={create};
})();
