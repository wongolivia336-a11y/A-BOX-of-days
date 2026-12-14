/* The interactive model of the iOS Home Screen widget. */
(function(){
  'use strict';
  const tones=['rose','clover','sky'];
  const daysBetween=(date,today)=>Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
  // Only these four fields may cross the boundary into the widget extension.
  function snapshot(goals,today,preferred=''){
    const items=Object.entries(goals)
      .filter(([,g])=>g.active && !g.revealed && (g.paper || g.date>=today))
      .map(([id,g])=>({id,date:g.date,title:g.title,paper:tones.includes(g.paper)?g.paper:''}))
      .sort((a,b)=>a.date.localeCompare(b.date)||Number(!!b.paper)-Number(!!a.paper)||a.id.localeCompare(b.id));
    return {items,preferred:items.some(item=>item.id===preferred)?preferred:''};
  }
  const choice=({items,preferred},today)=>{
    const valid=items.filter(item=>item.paper || item.date>=today);
    return valid.find(item=>item.id===preferred) || valid.find(item=>item.paper && item.date<=today) || valid[0];
  };
  function monthGrid(date,today){
    const [year,month,day]=date.split('-').map(Number);
    const first=new Date(year,month-1,1).getDay(),count=new Date(year,month,0).getDate();
    const current=today.slice(0,7)===date.slice(0,7)?Number(today.slice(-2)):0;
    const cells=Array.from({length:count},(_,n)=>{
      const d=n+1;
      return `<span class="${d===day?'target':d===current?'now':''}">${d}</span>`;
    });
    return `<span class="widget-month" aria-hidden="true"><strong>${month} 月</strong>
      <span class="widget-grid">${[...'日一二三四五六'].map(v=>`<i>${v}</i>`).join('')}${'<i></i>'.repeat(first)}${cells.join('')}</span></span>`;
  }
  function create({esc,today,goals,account,choco,bow}){
    const handler=window.webkit?.messageHandlers?.boxDays;
    const key=()=>`box-widget-v1:${account()||(document.documentElement.dataset.widgetDemo?'demo':'local')}`;
    let size='medium',last='',liveId='';
    const live=window.webkit?.messageHandlers?.boxLive;
    function liveLabel(id){
      if(!liveId)return '显示在灵动岛';
      return id===liveId?'结束实时活动':'换到灵动岛';
    }
    function updateLive(id){
      liveId=id;
      const button=document.querySelector('#overlayRoot [data-live]');
      if(button){
        button.textContent=liveLabel(button.dataset.live);
        button.disabled=false;
      }
    }
    function toggleLive(button){
      const id=button.dataset.live;
      if(!live || id!==choice(read(),today())?.id)return;
      button.disabled=true;
      live.postMessage(liveId===id?'stop':id);
    }
    function read(){
      let pref='';
      try{pref=localStorage.getItem(key())||''}catch{}
      return snapshot(goals(),today(),pref);
    }
    function publish(clear=false){
      if(!handler)return;
      const body=JSON.stringify(clear?{items:[],preferred:''}:read());
      if(body!==last){handler.postMessage(body);last=body}
    }
    function pin(id){
      try{localStorage.setItem(key(),id)}catch{return false}
      publish();return true;
    }
    function card(item){
      const now=today(),date=item?.date||now,days=daysBetween(date,now);
      const [y,m,d]=date.split('-').map(Number),weekday='日一二三四五六'[new Date(y,m-1,d).getDay()];
      const tone=item?.paper||'rose',title=esc(item?.title||'给未来留颗糖');
      const when=(y!==Number(now.slice(0,4))?y+'年':'')+m+'月'+d+'日 · 周'+weekday;
      const label=!item?'选一天':days>0?'还有':item.paper?(days<0?'等你拆':'今天拆'):'就在今天';
      const stamp=!item?'新期待':days>0?`${days} 天`:label;
      return `<button class="home-card ${size} ${tone}" type="button" data-widget-open="${esc(item?.id||'')}" aria-label="${title}，${stamp}，${when}">
        <span class="widget-info">
          <strong class="widget-event">${title}</strong>
          <span class="widget-center">${days>0?`<span class="widget-count ${days>99?'many':''}"><small>还有</small><b>${days}</b><small>天</small></span>`:`<b class="widget-now">${label}</b>`}
          <span class="widget-candy" aria-hidden="true">${choco(d)}${bow(tone)}</span></span>
          <span class="widget-time">${when}</span>
        </span>${size==='medium'?monthGrid(date,now):''}</button>`;
    }
    function markup(){
      const snap=read(),item=choice(snap,today());
      const example=!!document.documentElement.dataset.widgetDemo;
      return `<div class="widget-place"><div class="widget-wall">${card(item)}
        <span class="widget-caption">一盒日子</span>
        <div class="widget-sizes" role="group" aria-label="预览尺寸">${['small','medium'].map(s=>
          `<button type="button" aria-pressed="${s===size}" data-widget-size="${s}">${s==='small'?'小号':'中号'}</button>`).join('')}</div>
        </div></div>
        <div class="widget-pref">
          ${snap.items.length?`<label for="widgetPick">显示哪份期待</label><select id="widgetPick">
            <option value="">自动选择</option>${snap.items.map(i=>`<option value="${esc(i.id)}" ${snap.preferred===i.id?'selected':''}>${esc(i.title)} · ${i.date}</option>`).join('')}</select>`:''}
          <p>${!item?'选个日期，写下想等到的事。':item.paper && item.date<=today()?'这一颗可以拆了，轻点上面的巧克力。':'轻点上面的卡片，看看那一天。'}${snap.items.length&&!snap.preferred?' 自动模式先显示等你拆的惊喜，再显示最近的倒计时。':''}</p>
          ${live&&item?`<button type="button" class="live-toggle" data-live="${esc(item.id)}">${liveLabel(item.id)}</button>
            <p>实时活动也会在锁屏显示题签，最长持续 8 小时。</p>`:''}
          <button type="button" class="yellow-pencil-btn" data-seal="">＋ 新建倒计时</button>
          <p class="widget-tip">${handler?'长按 iPhone 主屏幕，添加「一盒日子」小组件。主屏幕会显示题签和日期，纸条留在盒子里。':example?'这是主屏幕效果预览，示例只保存在当前浏览器。':'这里预览 iPhone 主屏幕效果。添加小组件需要安装 iOS 版一盒日子。'}</p>
        </div>`;
    }
    function update(){
      const view=document.querySelector('#overlayRoot [data-view=widget] .widget-body');
      if(!view)return;
      const before=view.querySelector('.home-card')?.getBoundingClientRect();
      view.innerHTML=markup();
      const next=view.querySelector('.home-card'),rect=next.getBoundingClientRect();
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches && before?.width && rect.width){
        next.animate([{opacity:.56,transform:`translateY(4px) scale(${before.width<rect.width ? .9 : 1.035})`},{opacity:1,transform:'none'}],{duration:330,easing:'cubic-bezier(.22,.76,.24,1)'});
      }
    }
    function setSize(value){
      size=value==='small'?'small':'medium';
      update();
      document.querySelector('#overlayRoot [data-widget-size="'+size+'"]')?.focus({preventScroll:true});
    }
    return {markup,update,publish,pin,setSize,handler,toggleLive,updateLive,current:()=>choice(read(),today())};
  }
  window.BoxWidget={snapshot,choice,daysBetween,create};
})();
