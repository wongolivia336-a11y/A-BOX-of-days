/* 一盒日子 | the little things, saved safely */
(() => {
  'use strict';
  const initialDate=new Date();
  const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  let YEAR=initialDate.getFullYear(), TODAY=localDate();
  const MONTHS=[
    ['星屑可可天文台','星星与可可在夜里发亮','#b9c9ef'],
    ['深海糖纸王国','让一颗泡泡慢慢漂浮','#b5d9e6'],
    ['蝴蝶糖霜温室','每一朵小花都有秘密','#c9d7ae'],
    ['漂浮奶油云岛','云的背面藏着一口甜','#c9d7f6'],
    ['缎带迷宫邮局','有封小信正在路上','#f6c4ce'],
    ['水果糖马戏团','今天的快乐有点古怪','#f8dea8'],
    ['镜面甜品迷宫','镜子里的甜点会眨眼','#dcc9ef'],
    ['饼干齿轮工坊','咔哒咔哒，今天启动了','#d6d1b9'],
    ['可可蘑菇森林','走进软软的小树林','#bcd4b7'],
    ['流心焦糖火山','有一点热烈，也有一点甜','#f7c1ab'],
    ['漂流茶杯群岛','把时间泡进一杯温暖的茶','#baccf5'],
    ['礼物盒歌剧院','藏在幕布后的小惊喜','#e9c1d6']
  ];
  const FLAVORS={
    cocoa:{label:'可可',body:'#7c4b40',light:'#b98272',edge:'#79524b',swatch:'#805244'},
    milk:{label:'牛奶',body:'#bd8266',light:'#e3af8c',edge:'#9b705a',swatch:'#c08b70'},
    white:{label:'白巧',body:'#f0d8b8',light:'#fff0d8',edge:'#ba9e86',swatch:'#f3dfc4'}
  };
  const MOODS=['轻快','暖融融','慢慢来','有点苦','亮晶晶','说不清'];
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const pad=n=>String(n).padStart(2,'0'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dt=(m,d)=>`${YEAR}-${pad(m+1)}-${pad(d)}`;
  const days=m=>new Date(YEAR,m+1,0).getDate();
  const status=key=>key>TODAY?'future':key===TODAY?'today':'past';
  const until=date=>date?Math.max(0,Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(TODAY+'T00:00:00Z'))/864e5)):0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data=new window.BoxData.DataStore();
  let state=window.BoxData.blank(),month=initialDate.getMonth(),page='calendar',overlay=null,draft=null,toastTimer=0;
  const main=$('#pageContent'),root=$('#overlayRoot');
  const islandBtn=$('#dayIsland'),islandTitle=$('#islandTitle'),islandSubtitle=$('#islandSubtitle'),islandMeter=$('#islandMeter'),islandProgressFill=$('#islandProgressFill'),islandMark=$('#islandMark'),islandMoodDot=$('#islandMoodDot'),islandAnnouncement=$('#islandAnnouncement'),phoneAppScroll=$('#phoneAppScroll');
  let islandResetTimer=0;
  const ISLAND_MOOD_COLORS={'轻快':'#cce8a3','暖融融':'#f2c988','慢慢来':'#b9d5e5','有点苦':'#b99e92','亮晶晶':'#f3b9c6','说不清':'#d2c0e5'};
  function islandDate(key){return `${Number(key.slice(5,7))}月${Number(key.slice(8,10))}日`}
  function setIsland(mode='idle',detail={}){if(!islandBtn)return;clearTimeout(islandResetTimer);islandResetTimer=0;const key=detail.key||overlay?.key,date=detail.date||(key?islandDate(key):''),progress=clamp(Number(detail.progress)||0),title=mode==='idle'?'一盒日子':mode==='day'?(date||'今天的小日子'):mode==='unwrap'?'正在拆开糖纸':mode==='revealed'?(overlay?.gift?'收到一封信':'巧克力揭开啦'):'今天收好啦',subtitle=mode==='idle'?'慢慢打开今天':mode==='day'?(detail.subtitle||'里面藏着一颗巧克力'):mode==='unwrap'?`${Math.round(progress*100)}% · 轻轻拉开`:mode==='revealed'?(overlay?.gift?'来自过去的自己':'一份今天的小惊喜'):(detail.subtitle||'已经放进回味');const previousMode=islandBtn.dataset.mode,previousTitle=islandTitle.textContent;islandBtn.dataset.mode=mode;islandTitle.textContent=title;islandSubtitle.textContent=subtitle;islandMark.textContent=mode==='saved'?'♡':mode==='unwrap'?'✧':'✿';islandMoodDot.style.setProperty('--island-mood',detail.color||ISLAND_MOOD_COLORS[draft?.mood]||'#f2d7a2');islandBtn.style.setProperty('--island-progress',String(progress));islandProgressFill.style.transform=`scaleX(${progress})`;islandMeter.setAttribute('aria-valuenow',String(Math.round(progress*100)));islandMeter.setAttribute('aria-hidden',String(mode!=='unwrap'));islandBtn.setAttribute('aria-label',`${title}，${mode==='unwrap'?'拆纸进行中':subtitle}`);if(islandAnnouncement&&((mode==='unwrap'&&previousMode!=='unwrap')||(mode!=='unwrap'&&(previousMode!==mode||previousTitle!==title))))islandAnnouncement.textContent=mode==='unwrap'?'正在拆开糖纸':`${title}，${subtitle}`;if(mode==='revealed')islandResetTimer=setTimeout(()=>setIsland('day',{key,date,subtitle:'今天的小惊喜已打开'}),1450);if(mode==='saved')islandResetTimer=setTimeout(()=>setIsland('idle'),1900)}
  function setSavedIsland(){const mood=draft?.mood||'';setIsland('saved',{key:overlay?.key,subtitle:mood?`心情：${mood}`:'这颗已经放进回味',color:ISLAND_MOOD_COLORS[mood]||'#d9c895'})}
  function save(){
    if(data.save(state))return true;
    if(data.cache)state=structuredClone(data.cache.current);
    notify('本机保存失败，内容仍在窗口中。请检查浏览器存储后重试。');
    return false;
  }
  function notify(s){const node=$('#toast');clearTimeout(toastTimer);node.textContent=s;node.classList.add('show');toastTimer=setTimeout(()=>node.classList.remove('show'),2050)}

  const {animate, enter, lid, foilScene, foil}=window.BoxRitual;
  const nav=$('.bottom-nav'), sections=['calendar','anticipation','memories'];
  let boxOpen=true,boxMotion=null,foilMotion=null,returnFocus=null;
  function choco(d,cls=''){
    const i=(d+11)%12;
    return `<span class="bonbon ${cls}" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*50}%"></span>`;
  }
  function render(){
    boxMotion?.dispose();
    boxMotion=null;
    TODAY=localDate();
    $('#monthIndex').textContent=`${YEAR} · ${pad(month+1)}`;
    nav.style.setProperty('--tab',sections.indexOf(page));
    $$('[data-nav]').forEach(el=>{
      const active=el.dataset.nav===page;
      el.classList.toggle('active',active);
      if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    });
    main.innerHTML=page==='calendar'?calendar():page==='anticipation'?anticipation():memories();
    if(page==='calendar'){
      const box=main.querySelector('.chocolate-box');
      let pendingDate=null;
      boxMotion=lid(box,boxOpen,value=>{
        boxOpen=value;
        const key=pendingDate;
        pendingDate=null;
        if(key && value && !overlay && accountScreen.hidden)openDay(key);
      });
      box.querySelector('.daily-action').onclick=e=>{
        if(boxOpen || overlay)return;
        e.stopPropagation();
        pendingDate=e.currentTarget.dataset.date;
        boxMotion.settle(1);
      };
    }
  }

  const paperNames={rose:'草莓粉',clover:'四叶草',sky:'晴空蓝'};
  const paperTones={rose:0,clover:1,sky:2};
  const dayLabel=key=>key.slice(0,4)===TODAY.slice(0,4)?islandDate(key):key.slice(0,4)+'年'+islandDate(key);
  const nextDay=()=>new Date(Date.parse(localDate()+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  function wishes(){
    // Ready letters stay available until opened, including missed dates.
    const rank=g=>g.paper&&!g.revealed&&g.date<=TODAY?0:g.active&&g.date>=TODAY&&!g.revealed?1:!g.active?2:3;
    return Object.entries(state.goals).sort(([,a],[,b])=>rank(a)-rank(b)||
      (rank(a)<2?a.date.localeCompare(b.date):0)||b.createdAt.localeCompare(a.createdAt));
  }
  function bow(tone='rose'){
    return `<svg viewBox="0 0 54 46" aria-hidden="true" class="silk-bow ${esc(tone)}">
      <path d="M25 20Q24 30 11 39L18 38L20 43Q29 28 28 20M28 19Q34 35 48 33L44 29L48 26Q37 28 30 17" />
      <path d="M26 16C14 1 5 3 3 12C0 21 7 28 26 20Q42 28 49 16C57 2 41 0 28 15Z"/>
      <path d="M26 18Q9 7 8 15Q8 21 26 18M29 18Q47 4 46 13Q44 19 29 18" fill="#fff9f4"/>
      <path d="M24 14Q27 11 31 15L31 20Q28 24 24 21Z"/>
      <path d="M9 8Q13 6 18 11M34 11Q39 6 43 6M24 25L19 34" fill="none" stroke="white" opacity=".8"/>
    </svg>`;
  }
  function letterBar(items){
    const first=items.find(([,g])=>g.paper&&!g.revealed)||items.find(([,g])=>g.active&&g.date>=TODAY&&!g.revealed);
    if(!first)return `<button type="button" class="goal-note" data-seal="">${bow()}
      <span class="goal-copy"><strong>给未来的自己，封一颗惊喜</strong><small>选个日子，写张小纸条</small></span><b>＋</b></button>`;
    const [id,g]=first,ready=g.date<=TODAY;
    return `<button type="button" class="goal-note ${ready?'ready':''}" ${g.paper?`data-letter="${esc(id)}"`:'data-nav="anticipation"'}>
      ${bow(g.paper)}<span class="goal-copy"><small>${dayLabel(g.date)} · ${ready?(g.paper?'等你拆开':'就在今天'):'小小期待'}</small>
      <strong>${esc(g.title)}</strong></span>
      <span class="goal-days">${ready?(g.paper?'拆开 ↗':'查看 ↗'):`还有 <b>${until(g.date)}</b> 天`}</span></button>`;
  }
  const home=window.BoxWidget.create({
    today:localDate,goals:()=>state.goals,account:()=>data.user?.id,esc,choco,bow
  });
  function showWidget(){
    setIsland('idle');
    show('widget');
    if(document.documentElement.dataset.widgetDemo){
      const title=root.querySelector('#sheetTitle');
      title.tabIndex=-1;title.focus({preventScroll:true});
    }
  }
  function visitWidget(id){
    if(overlay && (overlay.type==='goal'||overlay.step==='editing')){
      notify('先收好正在写的内容，再打开这份期待。');return;
    }
    if(overlay)close(false,true);
    const item=Object.hasOwn(state.goals,id)?state.goals[id]:null;
    if(!item){
      selectPage('anticipation');
      if(!id)sealFor('');
      else notify('这份期待有变化，请在这里重新选择。');
      return;
    }
    if(item.paper){
      YEAR=Number(item.date.slice(0,4));month=Number(item.date.slice(5,7))-1;
      page='calendar';boxOpen=true;render();phoneAppScroll.scrollTop=0;
      openDay(item.date,id);
    }else{
      selectPage('anticipation');
      const card=[...main.querySelectorAll('[data-goal-edit]')].find(b=>b.dataset.goalEdit===id)?.closest('article');
      card?.scrollIntoView({block:'center',behavior:reduced()?'instant':'smooth'});
      animate(card,[{backgroundColor:'#ffefbb'},{backgroundColor:'#fffdfc'}],940);
    }
  }
  function calendar(){
    const off=new Date(YEAR,month,1).getDay(),count=days(month);
    const items=wishes(),map=new Map();
    for(const [,g] of items)if(g.paper&&!g.revealed&&!map.has(g.date))map.set(g.date,g);
    const cells=Array(off).fill('<span aria-hidden="true"></span>');
    let unwrapped=0;
    for(let d=1;d<=count;d++){
      const key=dt(month,d),s=status(key),opened=!!state.opened[key],saved=!!state.records[key],gift=map.get(key);
      if(opened) unwrapped++;
      const aria=`${month+1}月${d}日，${s==='future'?'尚未到来':opened?'已拆开':'可以拆开'}${gift?'，有惊喜':''}${saved?'，有记录':''}`;
      const art=gift?`<span class="tiny-foil present ${esc(gift.paper)}">${bow(gift.paper)}</span>`:
        s==='future'?`<span class="tiny-foil ${['sky','rose','clover'][(month+d)%3]}">✧</span>`:choco(d);
      cells.push(`<button type="button" class="date-button ${s} ${gift?'gift-day':opened?'opened':''}" data-date="${key}" aria-label="${aria}">
        <span class="date-number">${d}</span>${art}
        ${saved?'<span class="date-heart" aria-hidden="true">♥</span>':''}</button>`);
    }
    const actual=new Date(),current=actual.getFullYear()*12+actual.getMonth(),viewed=YEAR*12+month;
    const key=viewed===current?TODAY:viewed<current?dt(month,Math.min(actual.getDate(),count)):dt(month,1);
    const action=viewed===current?(map.has(key)?'拆开今天的惊喜':state.opened[key]?'回看今天':'拆开今天这一颗'):viewed<current?'挑一颗尝尝':'给这天留惊喜';
    const monthName=new Date(YEAR,month,1).toLocaleDateString('en-US',{month:'long'});
    const caption=actual.toLocaleDateString('zh-CN',{weekday:'long'});
    return `<section class="calendar-page">
      <div class="day-greeting">
        <div>
          <div class="today-number"><span>${actual.getMonth()+1} 月</span> <strong>${actual.getDate()}</strong> 日 &nbsp; · &nbsp; ${caption}</div>
          <h1>把日子过成<br><em>一盒巧克力。</em></h1>
        </div>
        <img class="day-cat" src="./assets/pencil-box.webp" alt="彩铅画的小猫捧着一整盒巧克力">
      </div>
      ${letterBar(items)}
      <section class="chocolate-box ${boxOpen?'is-open':''}" aria-label="${YEAR}年${month+1}月的巧克力盒历">
        <div class="month-row">
          <button type="button" data-months aria-label="选择月份">${month+1} 月 <i>${monthName}</i></button>
          <div class="month-arrows"><button type="button" data-shift="-1" aria-label="上个月">‹</button>
          ${current===viewed?'':'<button type="button" data-current>今天</button>'}
          <button type="button" data-shift="1" aria-label="下个月">›</button></div>
        </div>
        <div class="case" style="--rows:${Math.ceil((off+count)/7)}">
          <div id="monthTray" class="tray" ${boxOpen?'':'inert'}>
            <div class="weekdays">${['日','一','二','三','四','五','六'].map(x=>`<span>${x}</span>`).join('')}</div>
            <div class="dates-grid">${cells.join('')}</div>
            <div class="tray-shade"></div>
          </div>
          <button class="box-lid" type="button" aria-label="打开${month+1}月的巧克力盒，可以向上拉或轻点" aria-controls="monthTray" ${boxOpen?'inert':''}>
            <span class="lid-title">✧ &ensp; A Box of Days &ensp; ✧</span>
            <img class="lid-art" src="./assets/tea-time.webp" draggable="false" alt="茶杯和小猫的巧克力盒"/>
            <span class="lid-pull">轻点或向上拉开盒盖 ↑</span>
            <span class="lid-shine"></span>
          </button>
        </div>
        <div class="case-actions">
          <button type="button" class="lid-switch" aria-controls="monthTray" aria-expanded="${boxOpen}">${boxOpen?'合上盒盖':'打开盒盖'}</button>
          <span class="opened-count">已拆 ${unwrapped} 颗</span>
          <button type="button" class="daily-action" data-date="${key}">${action} <span aria-hidden="true">✧</span></button>
        </div>
      </section>
    </section>`;
  }
  function anticipation(){
    const cards=wishes().map(([id,g])=>{
      const wrapped=g.paper&&!g.revealed,ready=g.active&&g.date<=TODAY;
      const label=g.revealed?'已拆开':ready?(wrapped?'可以拆啦':'已到日子'):g.active?'天后':'随时';
      return `<article class="wish-paper">
        <div class="wish-title">${g.active?esc(g.date):'anytime'} ${g.paper?bow(g.paper):'✧'}</div>
        <strong>${esc(g.active?g.title:'没有期限的小奖励')}</strong>
        <div class="wish-remaining">${!g.active||!ready?`<b>${g.active?until(g.date):'∞'}</b>`:''}<span>${label}</span></div>
        ${wrapped?'':`<div class="wish-reward">${esc(g.reward)}</div>`}
        ${g.paper?`<button type="button" class="yellow-pencil-btn" data-letter="${esc(id)}">${g.revealed?'再读一次':ready?'拆开我的惊喜':'看看这一天'} ↗</button>`:''}
        <button class="${g.paper?'gentle-link':'yellow-pencil-btn'}" type="button" data-goal-edit="${esc(id)}">${wrapped?'修改题签或日期':'编辑这份期待'}</button>
      </article>`;
    }).join('');
    return `<section class="inner-page wishes-page"><div class="wish-kicker"><div class="inner-kicker">02 &nbsp; / &nbsp; LITTLE WISHES</div><button data-widget type="button" class="widget-entry"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="4"/><path d="M2 8H18M8 8V17"/></svg>主屏幕小组件</button></div>
      <div class="wishes-head"><h1>在未来的某一天，<br/><i>留一点惊喜。</i></h1><span class="vignette bouquet"></span></div>
      <button type="button" class="yellow-pencil-btn new-letter" data-seal="">＋ 给未来封一颗巧克力</button>
      <div class="wishes-list">${cards||'<p class="under-note">到那一天，拆开糖纸，读到此刻写下的话。</p>'}</div>
      <button class="outline-pencil-btn" type="button" data-goal-new>＋ 留一份随时可领的奖励</button></section>`;
  }
  function memories(){const entries=Object.entries(state.records).sort((a,b)=>b[0].localeCompare(a[0]));return `<section class="inner-page"><div class="inner-kicker">03 &nbsp; / &nbsp; LITTLE MEMORIES</div><h1>有些日子，<br/><i>值得回味。</i></h1><p class="section-copy">每一颗，都藏着那天的心情。</p><div class="memory-hero"><span class="vignette kitten"></span><div class="memory-count"><b>${entries.length}</b><span>颗小小的珍藏</span></div></div><div class="memory-list">${entries.map(([key,item])=>{const d=Number(key.slice(-2));return `<button type="button" class="memory-entry" data-date="${key}"><span class="memory-piece">${choco(d)}</span><span class="memory-words"><small>${Number(key.slice(5,7))}月 ${d}日 · ${key.slice(0,4)}</small><b>${esc(item.mood||'今天的一颗巧克力')}</b><span>${esc(item.note||`${FLAVORS[item.flavor]?.label||'牛奶'} · 夹心 ${Math.round(item.softness??55)}/100`)}</span></span><span class="entry-arrow">↗</span></button>`}).join('')||'<p class="under-note">盒子里还是空的，去挑一颗吧。</p>'}</div><button class="outline-pencil-btn" type="button" data-nav="calendar">再去打开一颗 ↗</button></section>`}

  function show(type,details={}){
    $('.closing-paper')?.remove();
    const active=document.activeElement;
    returnFocus=active?.matches('button')?active:null;
    overlay={type,...details};
    phoneAppScroll.inert=nav.inert=true;
    draw();
  }
  function close(keepIsland=false,immediate=false){
    if(!overlay)return;
    foilMotion?.dispose();
    foilMotion=null;
    const sheet=root.querySelector('.sheet');
    if(sheet && !immediate && !reduced() && accountScreen.hidden){
      const fading=document.createElement('div');
      fading.className='closing-paper';
      fading.inert=true;
      fading.append(...root.childNodes);
      root.after(fading);
      animate(sheet,[{transform:'none'},{transform:'translateY(42px)'}],180);
      const exit=animate(fading,[{opacity:1},{opacity:0}],170);
      if(exit)exit.finished.then(()=>fading.remove(),()=>fading.remove());
      else fading.remove();
    }
    root.replaceChildren();
    overlay=null;draft=null;
    phoneAppScroll.inert=nav.inert=!accountScreen.hidden;
    if(!keepIsland)setIsland('idle');
    const focus=returnFocus;
    returnFocus=null;
    render();
    if(focus && !immediate && accountScreen.hidden){
      const match=[...document.querySelectorAll('#app button, .nav-item')].find(b=>
        !b.closest('[inert]') && b.className===focus.className && JSON.stringify(b.dataset)===JSON.stringify(focus.dataset));
      (match||main).focus({preventScroll:true});
    }
  }
  function picker(){return `<div class="sheet-copy">一年有十二个不太一样的小世界。先挑喜欢的那盒，慢慢看。</div><div class="world-list">${MONTHS.map((w,i)=>`<button class="world-item" data-choose-month="${i}" type="button" aria-current="${i===month}"><span class="world-icon" style="--tint:${w[2]}">${choco(i+1)}</span><span><b>${pad(i+1)} · ${esc(w[0])}</b><small>${esc(w[1])}</small></span><em>↗</em></button>`).join('')}</div>`}

  function future(){
    const key=overlay.key,waiting=wishes().filter(([,g])=>g.paper&&g.date===key&&!g.revealed);
    return `<div class="future-message">
      ${waiting.length?bow(waiting[0][1].paper):'<span class="vignette kitten"></span>'}
      <div class="future-date">${dayLabel(key)}</div><h3>还要等 ${until(key)} 天</h3>
      ${waiting.map(([id,g])=>`<button type="button" class="waiting-title" data-goal-edit="${esc(id)}">${esc(g.title)} &nbsp; ↗</button>`).join('')}
      <p>${waiting.length?'糖纸封好啦，到那天再来拆。':'这颗巧克力里，可以藏一张给自己的小纸条。'}</p>
      <button class="yellow-pencil-btn" type="button" data-seal="${key}">${waiting.length?'再封一颗':'给这一天留惊喜'} ✧</button>
      <button class="gentle-link" type="button" data-close>回盒历</button></div>`;
  }
  function sealFor(key){
    const initial={active:true,title:'',date:key||nextDay(),reward:'',paper:'rose',revealed:false};
    if(overlay){overlay={type:'goal',initial};draw()}
    else show('goal',{initial});
  }
  function openDay(key,chosenId=null){
    TODAY=localDate();
    if(page==='calendar'&&!boxOpen){boxOpen=true;render()}
    if(key>TODAY){
      setIsland('day',{key,subtitle:`再过 ${until(key)} 天`});
      show('future',{key});
      return;
    }
    const sameDay=wishes().filter(([,g])=>g.paper && g.date===key);
    const [letterId,gift]=(chosenId?sameDay.find(([id])=>id===chosenId):sameDay.find(([,g])=>!g.revealed)||sameDay[0])||[];
    const original=structuredClone(state.records[key]??null),opened=gift?gift.revealed:state.opened[key];
    draft=structuredClone(original||{flavor:'milk',softness:55,mood:'',note:'',favorite:false});
    setIsland('day',{key,subtitle:gift?gift.title:opened?'已经收好的甜':'里面藏着一颗巧克力'});
    show('day',{key,original,letterId,gift:structuredClone(gift),step:opened?'revealed':'sealed'});
  }
  function goalBody(){
    const g=overlay.initial,letter=!!g.paper,sealed=letter&&!g.revealed&&!!overlay.goalId;
    return `<p class="sheet-copy">${letter?'题签写在糖纸外面，纸条留到拆开时读。':'给自己一份随时可以领取的小奖励。'}</p>
      <form id="goalForm">
        ${letter?'':`<label class="goal-check"><input id="goalActive" type="checkbox" ${g.active?'checked':''}/> 给这份期待设一个日期</label>`}
        <div id="goalFields" ${g.active?'':'hidden'}>
          <label class="field">${letter?'糖纸上的题签':'期待的事情'}<input id="goalTitle" type="text" maxlength="45" value="${esc(g.title)}" placeholder="比如，考完试的那天"/></label>
          <label class="field">${letter?'哪天可以拆':'哪一天'}<input id="goalDate" type="date" ${letter?g.revealed?'readonly':`min="${g.date<TODAY?g.date:TODAY}" required`:''} value="${esc(g.date)}"/></label>
        </div>
        ${letter?`<fieldset class="paper-picker"><legend>挑一张糖纸</legend>${Object.entries(paperNames).map(([key,label])=>`
          <label><input type="radio" name="paper" value="${key}" ${g.paper===key?'checked':''} /><span>${bow(key)}${label}</span></label>`).join('')}</fieldset>`:''}
        ${sealed?'<p class="sealed-reward">纸条已封好，修改题签和日期不会拆开它。</p>':
          `<label class="field">${letter?'写给那天的自己':'送给自己的奖励'}<textarea id="goalReward" maxlength="55" rows="3" placeholder="比如，今天早点回家，买一束最喜欢的花。">${esc(g.reward)}</textarea></label>`}
        <button type="submit" class="yellow-pencil-btn">${overlay.goalId?'保存修改':letter?'封进巧克力盒 ✧':'收进口袋 ↗'}</button>
        ${overlay.goalId?'<button type="button" class="gentle-link" data-goal-delete>删除这份期待</button>':''}</form>`;
  }
  function dayActions(revealed){
    const {gift,key}=overlay;
    const letter=gift?`<div class="letter-space">
      ${revealed?`<div class="gift-slip ${esc(gift.paper)}" role="note"><span>♡ &nbsp; 给那天的我</span>
        <p>${esc(gift.reward)}</p></div>`:`<div class="sealed-hint">${bow(gift.paper)}<span>糖纸里，藏着一封给你的信。</span></div>`}</div>`:'';
    if(!revealed)return `${letter}<p class="tender-copy">捏住四叶草，轻轻向上拉</p>
      <button type="button" class="yellow-pencil-btn" data-unwrap>${gift?'拆开我的惊喜':'拆开糖纸'} ✧</button>
      <button type="button" class="gentle-link" data-close>等会儿再拆</button>`;
    const next=wishes().find(([id,g])=>id!==overlay.letterId&&g.paper&&!g.revealed&&g.date===key);
    return `${letter}<p class="tender-copy">${gift?'这一颗，是过去的你送来的。':`这一颗，留给${key===TODAY?'今天':islandDate(key)}的你。`}</p>
      <button type="button" class="yellow-pencil-btn" data-edit>${overlay.original?'看看这天的记录':'调配这天的味道'} ↗</button>
      <div class="secondary-actions">
        <button type="button" class="gentle-link" data-replay>再拆一次</button>
        ${next?`<button type="button" class="gentle-link" data-letter="${esc(next[0])}">拆下一颗惊喜</button>`:
          overlay.original||gift?'<button type="button" class="gentle-link" data-close>放回盒子</button>':'<button type="button" class="gentle-link" data-favorite>♡ 只收藏</button>'}
      </div>`;
  }
  // Keep the wrapper in place as a handwritten note replaces its hint.
  function swapDayActions(revealed){
    const sheet=root.querySelector('.sheet'),actions=sheet.querySelector('.day-actions');
    const previous=sheet.offsetHeight;
    actions.innerHTML=dayActions(revealed);
    const offset=sheet.offsetHeight-previous;
    if(offset)animate(sheet,[{transform:'translateY('+offset+'px)'},{transform:'none'}],360);
    return actions;
  }
  function bindPaper(rewind=false){
    const handle=root.querySelector('.foil-touch');
    foilMotion?.dispose();
    foilMotion=null;
    if(!handle)return;
    const current=overlay;
    let returning=rewind,previous=1;
    foilMotion=foil(handle,{opened:current.step==='revealed',progress:p=>{
      if(returning && (p===0 || p>previous))returning=false;
      previous=p;
      if(!returning && current.step==='sealed')setIslandProgress(p);
    },finish(){
      if(overlay!==current || current.step!=='sealed')return;
      const {key,gift,letterId}=current;
      if(key>localDate() || gift && !sameValue(gift,state.goals[letterId])){
        close(false,true);
        notify('日期或纸条有变化，请重新选这颗巧克力。');
        return;
      }
      // A day may be open already when a new letter arrives. Commit both
      // changes together before revealing the message. A replay is read-only.
      if(!state.opened[key] || (gift&&!gift.revealed)){
        state.opened[key]=true;
        if(gift)state.goals[letterId]={...gift,revealed:true};
        if(!save()){
          setIsland('day',{key});
          draw();
          return;
        }
        if(gift)gift.revealed=true;
      }
      current.step='revealed';
      const advanceFocus=root.contains(document.activeElement);
      foilMotion?.dispose();
      foilMotion=null;
      handle.disabled=true;
      handle.removeAttribute('data-unwrap');
      handle.setAttribute('aria-label','已拆开的巧克力');
      handle.parentElement.classList.add('unsealed');
      const actions=swapDayActions(true);
      if(gift){
        animate(actions.querySelector('.gift-slip'),[
          {opacity:0,transform:'perspective(440px) translateY(-42px) rotateX(-74deg) scale(.84)'},
          {opacity:1,transform:'perspective(440px) translateY(3px) rotateX(4deg)',offset:.76},
          {opacity:1,transform:'none'}
        ],650);
      }else enter(actions);
      animate(handle.querySelector('.bonbon-core .bonbon'),[
        {transform:'scale(.98)'},{transform:'translateY(-3px) scale(1.05)',offset:.42},{transform:'none'}
      ],360);
      setIsland('revealed',{key});
      if(advanceFocus)actions.querySelector('[data-edit]').focus({preventScroll:true});
    }});
    if(rewind)foilMotion.rewind();
  }
  function replay(){
    overlay.step='sealed';
    setIsland('day',{key:overlay.key,subtitle:overlay.gift?.title});
    const handle=root.querySelector('.foil-touch');
    handle.disabled=false;handle.setAttribute('data-unwrap','');
    handle.setAttribute('aria-label','点击或向上轻拖揭开糖纸');
    handle.parentElement.classList.remove('unsealed');
    const actions=swapDayActions(false);
    bindPaper(true);
    enter(actions);
    handle.focus({preventScroll:true});
  }
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const mix=(a,b,t)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),c=[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0'));return `#${c.join('')}`};
  const softness=n=>clamp(Number(n)/100);
  function fillingPath(n){const t=softness(n),wide=10+12*t,low=109+17*t,bulge=14+15*t;return `M146 62 C ${159-5*t} ${49-10*t},${211+wide} ${50-5*t},${226+bulge} ${76+2*t} C ${238+bulge} ${98+10*t},${226+bulge} ${low+7*t},207 ${low} C ${178-7*t} ${low+4*t},${153-10*t} ${101+13*t},146 62Z`}
  function dripPath(n){const t=softness(n),length=2+27*t;return `M220 105 Q ${231+7*t} ${117+length*.42} ${220+3*t} ${121+length} Q ${216+2*t} ${128+length} ${212+4*t} ${121+length*.78} Q ${208+6*t} ${115+length*.42} 215 112`}
  function chocolateSvg(){const f=FLAVORS[draft.flavor],t=softness(draft.softness),cream=mix('#d8c69f','#f29aaa',t),creamLight=mix('#eee2c7','#ffd0c3',t),creamDeep=mix('#b99e79','#d96e91',t);return `<svg class="cross-section" viewBox="0 0 300 170" role="img" aria-label="可调节外壳和夹心的巧克力切面"><defs><linearGradient id="shellGrad" x1="0" y1="0" x2=".9" y2="1"><stop id="shellTop" stop-color="${f.light}"/><stop id="shellBottom" offset="1" stop-color="${f.body}"/></linearGradient><linearGradient id="creamGrad" x1="0" x2=".8" y1="0" y2="1"><stop id="creamTop" stop-color="${creamLight}"/><stop id="creamMid" offset=".6" stop-color="${cream}"/><stop id="creamBottom" offset="1" stop-color="${creamDeep}"/></linearGradient></defs><path id="shellBody" d="M34 85C30 61 52 37 82 27C107 13 171 22 202 31Q253 39 266 80Q284 117 248 131Q214 153 151 148L71 136Q33 120 34 85Z" fill="url(#shellGrad)" stroke="${f.edge}" stroke-width="2.5" stroke-linejoin="round"/><path id="shellGlint" d="M44 78Q78 35 134 36Q161 34 175 45" fill="none" stroke="${f.light}" stroke-width="7" opacity=".55" stroke-linecap="round"/><path id="shellRim" d="M139 53C154 25 232 27 256 68C281 117 233 140 197 137C163 134 127 99 139 53Z" fill="${f.light}" stroke="${f.edge}" stroke-width="2"/><g id="fillingGroup"><path id="filling" d="${fillingPath(draft.softness)}" fill="url(#creamGrad)" stroke="${f.edge}" stroke-width="1.6"/><path id="fillingSheen" d="M160 74 Q178 60 204 61" fill="none" stroke="#fffaf0" stroke-width="${1.5+3.5*t}" stroke-linecap="round" opacity="${.02+.76*t}"/><path id="drip" d="${dripPath(draft.softness)}" fill="${mix('#d8c69f','#efa0b2',t)}" stroke="${f.edge}" stroke-width="1.5" opacity="${.9*Math.pow(t,2.1)}"/></g><path d="M157 72Q173 59 209 57" fill="none" stroke="#fff8e9" stroke-width="4" opacity=".75" stroke-linecap="round"/><g fill="#fff4de" opacity="${.55-.32*t}"><circle cx="170" cy="83" r="3"/><circle cx="196" cy="101" r="2.7"/><circle cx="217" cy="95" r="2"/></g></svg>`}

  function dayBody(){
    if(overlay.step!=='editing'){
      const d=Number(overlay.key.slice(-2)),revealed=overlay.step==='revealed';
      return `<div class="unwrap-canvas ${revealed?'unsealed':''}">
        <button type="button" class="foil-touch" ${revealed?'disabled':'data-unwrap'} aria-label="${revealed?'已拆开的巧克力':'点击或向上轻拖揭开糖纸'}">
          ${foilScene(paperTones[overlay.gift?.paper]??d,choco(d))}
        </button>
      </div><div class="day-actions">${dayActions(revealed)}</div>`;
    }
      return `<div class="flavor-lab"><div class="mini-step">01 &nbsp; 选外壳口味 <span>喜欢哪一种都好</span></div><div class="flavor-buttons">${Object.entries(FLAVORS).map(([k,v])=>`<button type="button" class="flavor" data-flavor="${k}" aria-pressed="${draft.flavor===k}"><span class="flavor-visual" style="--choco-color:${v.swatch}"></span><span>${v.label}</span></button>`).join('')}</div><div class="material-stage"><span class="material-star">✧</span>${chocolateSvg()}<span class="material-caption">a little chocolate, just for you</span></div><div class="mini-step slider-label">02 &nbsp; 推一推夹心 </div><div class="slider-material"><input id="softness" type="range" min="0" max="100" step="any" value="${draft.softness}" aria-label="夹心质地：从硬脆哑光连续调整到柔软流心" aria-valuetext="硬脆至流心之间，当前 ${Math.round(draft.softness)}%" style="--value:${draft.softness}%;--material-color:${mix('#d8c69f','#efa0b2',softness(draft.softness))}"/></div><div class="slider-anchors"><span><i aria-hidden="true">✧</i> 硬脆 · 哑光</span><span>柔软 · 流心 <i aria-hidden="true">✧</i></span></div></div><div class="mini-step emotion-step">03 &nbsp; 今天更像哪种感觉？ <span>可选</span></div><div class="moods">${MOODS.map(x=>`<button type="button" data-mood="${x}" aria-pressed="${draft.mood===x}">${x}</button>`).join('')}</div><div class="mini-step emotion-step">04 &nbsp; 写给自己一句话 <span>可选</span></div><textarea id="moodNote" maxlength="80" placeholder="今天有什么想记住的小事吗？">${esc(draft.note)}</textarea><button type="button" class="yellow-pencil-btn save-entry" data-save>收进「回味」♡</button><button type="button" class="gentle-link" data-close>不写也没关系，回盒历</button>`
  }
  function draw(){
    if(!overlay)return;
    const editing=overlay.step==='editing';
    const title=overlay.type==='widget'?'主屏幕小组件':overlay.type==='months'?'十二个小世界':overlay.type==='goal'?(overlay.initial.paper?'封一颗给未来的自己':'留一份小小期待'):
      overlay.type==='future'?'还没到拆开的日子':editing?'调配这天的味道':overlay.gift?.title||`${islandDate(overlay.key)}的巧克力`;
    const body=overlay.type==='widget'?'<div class="widget-body">'+home.markup()+'</div>':overlay.type==='months'?picker():overlay.type==='goal'?goalBody():overlay.type==='future'?future():dayBody();
    const prev=root.querySelector('.sheet');
    if(!prev)root.innerHTML=`<div class="overlay-scrim" data-close></div>
      <section role="dialog" aria-modal="true" aria-labelledby="sheetTitle" class="sheet">
        <header class="sheet-header"><div class="sheet-small">A BOX OF DAYS &nbsp; ✴</div>
        <button class="close-sheet" data-close type="button" aria-label="关闭">×</button></header>
        <div class="sheet-content"></div></section>`;
    const sheet=root.querySelector('.sheet'),content=sheet.querySelector('.sheet-content');
    const oldHeight=prev?.offsetHeight;
    const oldTop=sheet.scrollTop;
    sheet.classList.toggle('has-letter',!!overlay.gift&&!editing);
    sheet.dataset.view=editing?'editor':overlay.type;
    content.innerHTML=`<h2 id="sheetTitle" class="sheet-title">${esc(title)}</h2>${body}`;
    bindPaper();
    sheet.scrollTop=editing?0:oldTop;
    if(prev){
      const dy=sheet.offsetHeight-oldHeight;
      if(dy)animate(sheet,[{transform:`translateY(${dy}px)`},{transform:'none'}],330);
      enter(content);
    }
    root.querySelector('.close-sheet')?.focus({preventScroll:true});
  }
  function setIslandProgress(p){
    if(p<.005){
      if(islandBtn.dataset.mode==='unwrap')setIsland('day',{key:overlay.key,subtitle:overlay.gift?.title});
      return;
    }
    if(islandBtn.dataset.mode!=='unwrap')setIsland('unwrap',{key:overlay.key,progress:p});
    const percent=String(Math.round(p*100));
    islandProgressFill.style.transform=`scaleX(${p})`;
    if(islandMeter.getAttribute('aria-valuenow')!==percent){
      islandMeter.setAttribute('aria-valuenow',percent);
      islandSubtitle.textContent=`${percent}% · 轻轻拉开`;
    }
  }
  function redrawCutaway(){if(!draft||!overlay||overlay.step!=='editing')return;const s=root.querySelector('.cross-section'),f=FLAVORS[draft.flavor],t=softness(draft.softness);if(!s)return;s.querySelector('#shellTop').setAttribute('stop-color',f.light);s.querySelector('#shellBottom').setAttribute('stop-color',f.body);s.querySelector('#shellBody').setAttribute('stroke',f.edge);s.querySelector('#shellRim').setAttribute('fill',f.light);s.querySelector('#shellRim').setAttribute('stroke',f.edge);s.querySelector('#filling').setAttribute('d',fillingPath(draft.softness));s.querySelector('#filling').setAttribute('stroke',f.edge);s.querySelector('#creamTop').setAttribute('stop-color',mix('#eee2c7','#ffd0c3',t));s.querySelector('#creamMid').setAttribute('stop-color',mix('#d8c69f','#f29aaa',t));s.querySelector('#creamBottom').setAttribute('stop-color',mix('#b99e79','#d96e91',t));s.querySelector('#fillingSheen').setAttribute('stroke-width',1.5+3.5*t);s.querySelector('#fillingSheen').setAttribute('opacity',.02+.76*t);s.querySelector('#drip').setAttribute('d',dripPath(draft.softness));s.querySelector('#drip').setAttribute('fill',mix('#d8c69f','#efa0b2',t));s.querySelector('#drip').setAttribute('opacity',.9*Math.pow(t,2.1));s.querySelector('#shellGlint').setAttribute('stroke',f.light);s.querySelector('#drip').setAttribute('stroke',f.edge);s.querySelectorAll('g[fill="#fff4de"]')[0].setAttribute('opacity',.55-.32*t);root.querySelectorAll('[data-flavor]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.flavor===draft.flavor)));const slider=root.querySelector('#softness');if(slider){slider.style.setProperty('--value',draft.softness+'%');slider.style.setProperty('--material-color',mix('#d8c69f','#efa0b2',t));slider.setAttribute('aria-valuetext',`硬脆至流心之间，当前 ${Math.round(draft.softness)}%`)}}
  const sameValue=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  let pendingEditConflict=null;
  function tryEdit(group,key,original,proposed,commit){
    const latest=structuredClone(state[group][key]??null);
    if(!sameValue(original,latest)){
      pendingEditConflict={group,key,latest,proposed:structuredClone(proposed),commit};
      editConflictView(pendingEditConflict);
      return;
    }
    commit();
  }
  function saveDay(){
    const key=overlay.key,proposed={...draft,favorite:true};
    const commit=()=>{
      state.records[key]=structuredClone(proposed);state.opened[key]=true;
      if(!save())return;
      setSavedIsland();close(true);notify('这颗巧克力，已经收进回味了 ♡');
    };
    tryEdit('records',key,overlay.original,proposed,commit);
  }
  function actionButton(btn){
    if(btn.hasAttribute('data-close')){close();return}
    if(btn.hasAttribute('data-nav')){selectPage(btn.dataset.nav);return}
    if(btn.hasAttribute('data-widget')){showWidget();return}
    if(btn.hasAttribute('data-widget-open')){visitWidget(btn.dataset.widgetOpen);return}
    if(btn.hasAttribute('data-widget-size')){home.setSize(btn.dataset.widgetSize);return}
    if(btn.hasAttribute('data-months')){show('months');return}

    if(btn.hasAttribute('data-current')){
      const date=new Date();YEAR=date.getFullYear();month=date.getMonth();boxOpen=true;
      render();enter(main.querySelector('.case'));return;
    }
    if(btn.hasAttribute('data-seal')){sealFor(btn.dataset.seal);return}
    if(btn.hasAttribute('data-letter')){
      const id=btn.dataset.letter,g=state.goals[id];
      if(!g?.paper)return;
      if(overlay)close(false,true);
      openDay(g.date,id);return;
    }
    if(btn.hasAttribute('data-shift')){
      month+=Number(btn.dataset.shift);
      if(month<0){month=11;YEAR--}else if(month>11){month=0;YEAR++}
      render();enter(main.querySelector('.case'),Number(btn.dataset.shift));return
    }
    if(btn.hasAttribute('data-date')){openDay(btn.dataset.date);return}
    if(btn.hasAttribute('data-choose-month')){month=Number(btn.dataset.chooseMonth);close();selectPage('calendar');return}
    if(btn.hasAttribute('data-goal-edit')){
      const id=btn.dataset.goalEdit;
      if(state.goals[id]){
        const details={goalId:id,initial:structuredClone(state.goals[id])};
        if(overlay){overlay={type:'goal',...details};draw()}
        else show('goal',details);
      }
      return
    }
    if(btn.hasAttribute('data-goal-new')){show('goal',{initial:{active:false,title:'',date:'',reward:''}});return}
    if(btn.hasAttribute('data-goal-delete')){
      if(overlay?.goalId && confirm('删除这份期待？')){
        const id=overlay.goalId,original=structuredClone(overlay.initial);
        tryEdit('goals',id,original,null,()=>{delete state.goals[id];if(!save())return;close();notify('已删除这份期待')});
      }
      return
    }
    if(btn.hasAttribute('data-unwrap')){foilMotion?.settle(1);return}
    if(btn.hasAttribute('data-replay')){replay();return}
    if(btn.hasAttribute('data-edit')){overlay.step='editing';draw();return}
    if(btn.hasAttribute('data-favorite')){saveDay();return}
    if(btn.hasAttribute('data-flavor')){draft.flavor=btn.dataset.flavor;redrawCutaway();return}
    if(btn.hasAttribute('data-mood')){draft.mood=draft.mood===btn.dataset.mood?'':btn.dataset.mood;root.querySelectorAll('[data-mood]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mood===draft.mood)));return}
    if(btn.hasAttribute('data-save')){draft.note=(root.querySelector('#moodNote')?.value||'').trim();saveDay()}
  }

  function selectPage(name){
    const direction=Math.sign(sections.indexOf(name)-sections.indexOf(page));
    if(!direction){
      phoneAppScroll.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
      return;
    }
    $('#toast').classList.remove('show');
    page=name;
    render();
    phoneAppScroll.scrollTop=0;
    enter(main.firstElementChild,direction);
    animate(nav.querySelector('[aria-current] svg'),[
      {transform:'scale(.85)'},{transform:'translateY(-3px) rotate(-7deg)',offset:.43},{transform:'none'}
    ],320);
  }
  document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(!accountScreen.hidden||btn.closest('.closing-paper')||overlay&&!root.contains(btn))return;actionButton(btn)});
  root.addEventListener('click',e=>{if(e.target.matches('.overlay-scrim'))close()});
  root.addEventListener('input',e=>{if(e.target.id==='softness'){draft.softness=Number(e.target.value);redrawCutaway()}if(e.target.id==='moodNote')draft.note=e.target.value});
  const setFillingPress=pressed=>root.querySelector('.material-stage')?.classList.toggle('is-pressing',pressed);
  const rangeKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageDown','PageUp'];
  root.addEventListener('pointerdown',e=>{if(e.target.id==='softness')setFillingPress(true)});
  root.addEventListener('pointerup',e=>{if(e.target.id==='softness')setFillingPress(false)});
  root.addEventListener('pointercancel',e=>{if(e.target.id==='softness')setFillingPress(false)});
  root.addEventListener('keydown',e=>{if(e.target.id==='softness'&&rangeKeys.includes(e.key))setFillingPress(true)});
  root.addEventListener('keyup',e=>{if(e.target.id==='softness')setFillingPress(false)});
  root.addEventListener('focusout',e=>{if(e.target.id==='softness')setFillingPress(false)});
  root.addEventListener('change',e=>{if(e.target.id==='goalActive')root.querySelector('#goalFields').hidden=!e.target.checked});
  root.addEventListener('change',event=>{
    if(event.target.id!=='widgetPick')return;
    if(!home.pin(event.target.value))notify('本机空间不足，选择没有保存。');
    home.update();
    root.querySelector('#widgetPick')?.focus({preventScroll:true});
  });
  root.addEventListener('submit',e=>{
    if(e.target.id!=='goalForm')return;
    e.preventDefault();

    const g=overlay.initial,letter=!!g.paper;
    const active=letter || root.querySelector('#goalActive').checked;
    const title=root.querySelector('#goalTitle').value.trim(),date=root.querySelector('#goalDate').value;
    const reward=root.querySelector('#goalReward')?.value.trim()??g.reward;
    if(active&&(!title||!date)){notify('写下题签和日期吧');return}
    if(letter && date<localDate() && (!overlay.goalId||date!==g.date)){
      notify('请选择今天或之后的日期。');return;
    }
    if(!reward){notify(letter?'在纸条上写一句话吧':'写一份给自己的小奖励吧');return}
    const id=overlay.goalId||crypto.randomUUID();
    const original=overlay.goalId?structuredClone(g):null;
    const proposed={active,title:active?title:'',date:active?date:'',reward,createdAt:g.createdAt||new Date().toISOString()};
    if(letter){
      proposed.paper=new FormData(e.target).get('paper');
      proposed.revealed=g.revealed;
    }
    tryEdit('goals',id,original,proposed,()=>{
      state.goals[id]=structuredClone(proposed);
      if(!save())return;
      close();
      if(!letter || page!=='calendar')selectPage('anticipation');
      if(letter && page==='calendar'){
        const destination=main.querySelector(`[data-date="${date}"] .present`)||main.querySelector('.goal-note .silk-bow');
        animate(destination,[{transform:'translateY(-24px) scale(1.5)'},{transform:'translateY(3px) scale(.92)',offset:.72},{transform:'none'}],510);
      }
      notify(letter?(original?'已保存修改':`已封好，${dayLabel(date)}可以拆开`):'小小期待已收好 ✧');
    });
  });
  islandBtn?.addEventListener('click',()=>{const expanded=islandBtn.classList.toggle('is-expanded');islandBtn.setAttribute('aria-expanded',String(expanded))});
  document.addEventListener('keydown',e=>{if(!accountScreen.hidden)return;if(e.key==='Escape'&&overlay){close();return}if(e.key==='Escape'&&islandBtn?.classList.contains('is-expanded')){islandBtn.classList.remove('is-expanded');islandBtn.setAttribute('aria-expanded','false')}});

  function refreshDay(){
    const today=localDate();
    if(TODAY===today)return;
    const following=YEAR===Number(TODAY.slice(0,4))&&month+1===Number(TODAY.slice(5,7));
    TODAY=today;
    if(following){
      YEAR=Number(today.slice(0,4));month=Number(today.slice(5,7))-1;
    }
    if(!overlay)render();
    else if(overlay.type==='widget')home.update();
    else if(overlay.type==='future'){
      const key=overlay.key;
      if(key<=TODAY){
        close(false,true);
        if(accountScreen.hidden)openDay(key);
      }else draw();
    }
  }
  function midnight(){
    const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    setTimeout(()=>{refreshDay();midnight()},next-now+120);
  }
  midnight();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()});
  // Account and network entry point
  const accountScreen=$('#accountScreen'),accountButton=$('#accountButton');
  let authMode='login',resetToken='',verifyToken='',mailOnly=false,installPrompt=null,displayedUserId=null;
  // A widget tap can arrive before the web view or an authenticated cache is ready.
  let requestedWidget=null,widgetReady=false;
  function receiveWidget(){
    if(requestedWidget===null || !widgetReady || !accountScreen.hidden)return;
    const id=requestedWidget;requestedWidget=null;
    visitWidget(id);
  }
  function publishWidget(){
    home.publish();
    if(overlay?.type==='widget')home.update();
    receiveWidget();
  }
  if(home.handler){
    document.documentElement.classList.add('on-iphone');
    window.openBoxWidget=id=>{
      if(typeof id!=='string'||(id!==''&&!/^[A-Za-z0-9_-]{8,80}$/.test(id)))return;
      requestedWidget=id;receiveWidget();
    };
    // The built-in offline edition has its own private WKWebView storage.
    // Only the small, explicitly filtered widget snapshot is shared.
    if(location.protocol==='file:'){
      const storage='box-phone-local-v1';
      try{
        const saved=JSON.parse(localStorage.getItem(storage));
        if(saved?.opened && saved.goals && saved.records)state=saved;
      }catch{}
      data.cache={current:structuredClone(state)};
      data.save=value=>{
        try{
          localStorage.setItem(storage,JSON.stringify(value));
          data.cache.current=structuredClone(value);
          home.publish();return true;
        }catch{return false}
      };
      accountButton.textContent='▦';
      accountButton.setAttribute('aria-label','主屏幕小组件');
      accountButton.addEventListener('click',showWidget);
      setIsland('idle');render();widgetReady=true;publishWidget();
      return;
    }
  }
  const statusText={starting:'正在准备',syncing:'正在同步',synced:'已同步',pending:'等待同步',offline:'离线 · 已保存在本机',expired:'请重新登录',conflict:'需要选择记录',error:'同步遇到问题','signed-out':'未登录','offline-signed-out':'未连接'};
  function screen(content){
    $('.closing-paper')?.remove();
    accountScreen.hidden=false;phoneAppScroll.inert=nav.inert=true;root.inert=true;islandBtn.inert=true;
    accountScreen.innerHTML=`<section class="account-panel" role="dialog" aria-modal="true">${content}</section>`;
    accountScreen.scrollTop=0;
    if(accountScreen.dataset.view!=='auth' || authMode!=='login') enter(accountScreen.firstElementChild);
  }
  function hideAccountScreen(){accountScreen.hidden=true;phoneAppScroll.inert=nav.inert=!!overlay;root.inert=false;islandBtn.inert=false;receiveWidget()}
  function authView(mode='login',message=''){
    authMode=mode;
    accountScreen.dataset.view='auth';
    const title=mode==='register'?'创建你的小盒子':mode==='forgot'?'找回密码':mode==='verify'?'验证邮箱并设置密码':mode==='reset'?'设置新密码':'一盒日子';
    const description=mode==='register'?'每个小日子，都可以被好好收藏。':mode==='forgot'?'我们会把重设链接发到你的邮箱。':mode==='verify'?'请为这个邮箱设置最终登录密码。':mode==='reset'?'请为你的盒子设置新的密码。':'登录后，你的日子会在不同设备间同步。';
    const needsEmail=!['reset','verify'].includes(mode), needsPassword=mode!=='forgot', needsConfirm=['register','verify','reset'].includes(mode);
    const art=mode==='login'||mode==='register'?'<div class="welcome-print"><img src="./assets/pencil-box.webp" alt="猫咪和一盒巧克力"/></div>':'';
    screen(`${art}<div class="account-kicker">✴ &ensp; A BOX OF DAYS &ensp; ✴</div><h2>${title}</h2><p>${description}</p><form id="authForm" class="account-form">${needsEmail?'<label>邮箱<input name="email" type="email" autocomplete="email" required maxlength="254" /></label>':''}${needsPassword?`<label>密码<input name="password" type="password" autocomplete="${mode==='login'?'current-password':'new-password'}" minlength="8" maxlength="128" required /></label>`:''}${needsConfirm?'<label>再输入一次密码<input name="confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required /></label>':''}<div class="account-message" role="status">${esc(message)}</div><button class="yellow-pencil-btn" type="submit">${mode==='register'?'创建账号':mode==='forgot'?'发送重设链接':mode==='verify'?'验证并保存密码':mode==='reset'?'保存新密码':'登录我的盒子'} ↗</button></form><div class="account-links">${mailOnly?'<button type="button" data-reopen-app>返回盒子</button>':mode==='login'?'<button type="button" data-auth-mode="register">创建账号</button><button type="button" data-auth-mode="forgot">忘记密码？</button>':'<button type="button" data-auth-mode="login">回到登录</button>'}</div>`);
    const emailInput=accountScreen.querySelector('input[name=email]');
    if(emailInput && data.user?.email && mode==='login') emailInput.value=data.user.email;
  }
  function accountView(){
    if(!data.user){authView();return}
    accountScreen.dataset.view='account';
    screen(`<button type="button" class="account-close" data-dismiss-account aria-label="关闭">×</button><div class="account-kicker">YOUR LITTLE BOX ✳</div><h2>我的小盒子</h2><p class="account-email">${esc(data.user.email)}</p><div class="sync-card"><span>✿</span><div><strong>${esc(statusText[data.status]||'准备中')}</strong><small>你的日子会在联网后同步。</small></div></div><button type="button" class="outline-pencil-btn account-full" data-sync-now>现在同步</button>${installPrompt?'<button type="button" class="outline-pencil-btn account-full" data-install>安装到设备</button>':''}<button type="button" class="gentle-link" data-logout>退出登录</button><div class="account-message" role="status"></div>`);
  }
  function conflictView(items){
    accountScreen.dataset.view='conflict';
    const details=items.map(item=>`<div class="conflict-card"><strong>${esc(item.group==='goals'?'一份期待':item.key)}</strong><small>本机</small><div>${esc(describeValue(item.group,item.local))}</div><small>云端</small><div>${esc(describeValue(item.group,item.remote))}</div></div>`).join('');
    screen(`<div class="account-kicker">LET'S KEEP IT SAFE ✳</div><h2>这几处有不同版本</h2><p>本机和云端都修改了以下内容。请选择这些冲突保留哪个版本；其他没有冲突的记录会合并。</p>${details}<div class="conflict-actions"><button type="button" class="yellow-pencil-btn" data-conflict="local">保留这些本机版本</button><button type="button" class="outline-pencil-btn account-full" data-conflict="cloud">使用这些云端版本</button></div>`);
  }
  function describeValue(group,value){
    if(value==null)return '没有记录或已删除';
    if(group==='opened')return value?'已拆开':'未拆开';
    if(group==='goals')return [value.active?value.title:'随时可领取',value.date,
      value.paper&&!value.revealed?'纸条已封好':value.reward].filter(Boolean).join(' · ');
    return [value.mood||'未选择心情',FLAVORS[value.flavor]?.label||value.flavor,'夹心 '+Math.round(value.softness??55),value.note||'没有文字'].join(' · ');
  }
  function editConflictView(item){
    accountScreen.dataset.view='edit-conflict';
    const name=item.group==='goals'?'这份期待':item.key+' 的记录';
    screen(`<div class="account-kicker">LET'S KEEP IT SAFE ✳</div><h2>内容刚刚有了新版本</h2><p>你打开 ${esc(name)} 后，另一台设备更新了它。请选择要保留的内容。</p><div class="conflict-card"><small>当前正在编辑</small><div>${esc(describeValue(item.group,item.proposed))}</div><small>刚同步的版本</small><div>${esc(describeValue(item.group,item.latest))}</div></div><div class="conflict-actions"><button type="button" class="yellow-pencil-btn" data-edit-conflict="local">${item.proposed===null?'仍然删除':'保留当前编辑'}</button><button type="button" class="outline-pencil-btn account-full" data-edit-conflict="cloud">使用刚同步的版本</button></div>`);
  }
  function updateAccountButton(){
    accountButton.title=statusText[data.status]||'账户与同步';
    accountButton.setAttribute('aria-label','账户与同步：'+(statusText[data.status]||'准备中'));
    accountButton.dataset.status=data.status;
  }
  data.addEventListener('change',event=>{
    const nextUserId=event.detail.user?.id||null;
    if(displayedUserId && displayedUserId!==nextUserId){pendingEditConflict=null;if(overlay)close(false,true);boxOpen=true;draft=null;page='calendar'}
    const changed=displayedUserId!==nextUserId || !sameValue(state,event.detail.state);
    displayedUserId=nextUserId;
    state=event.detail.state;
    if(widgetReady)publishWidget();
    else if(overlay?.type==='widget')home.update();
    if(!overlay && (changed||TODAY!==localDate()))render();
  });
  data.addEventListener('activated',()=>{if(!data.conflict && accountScreen.dataset.view==='auth')hideAccountScreen()});
  data.addEventListener('status',()=>{
    updateAccountButton();
    if(data.user && ['pending','offline','synced'].includes(data.status)){
      widgetReady=true;publishWidget();
    }
  });
  data.addEventListener('warning',event=>notify(event.detail.message));
  data.addEventListener('auth-required',event=>{
    widgetReady=false;home.publish(true);
    if(!data.user)requestedWidget=null;
    if(!data.user){pendingEditConflict=null;if(overlay)close(false,true);boxOpen=true;draft=null;displayedUserId=null;page='calendar';state=window.BoxData.blank();render()}
    authView('login',event.detail.expired?'登录已过期；未同步的记录仍保存在本机。':event.detail.offline?'请联网后登录。':'');
  });
  data.addEventListener('conflict',event=>conflictView(event.detail.items));
  accountButton.addEventListener('click',()=>accountView());
  accountScreen.addEventListener('click',async event=>{
    const button=event.target.closest('button'); if(!button)return;
    if(button.dataset.authMode){authView(button.dataset.authMode);return}
    if(button.hasAttribute('data-reopen-app')){location.href=location.pathname;return}
    if(button.hasAttribute('data-retry-instance')){location.reload();return}
    if(button.hasAttribute('data-dismiss-account')){hideAccountScreen();return}
    if(button.dataset.conflict){data.resolveConflict(button.dataset.conflict);hideAccountScreen();return}
    if(button.dataset.editConflict && pendingEditConflict){
      const choice=button.dataset.editConflict,item=pendingEditConflict;
      if(choice==='cloud'){pendingEditConflict=null;hideAccountScreen();if(overlay)close();notify('已保留刚同步的版本');return}
      const latest=state[item.group][item.key]??null;
      if(!sameValue(latest,item.latest)){tryEdit(item.group,item.key,item.latest,item.proposed,item.commit);return}
      pendingEditConflict=null;hideAccountScreen();item.commit();return;
    }
    if(button.hasAttribute('data-sync-now')){data.schedule(0);hideAccountScreen();return}
    if(button.hasAttribute('data-install')){installPrompt?.prompt();await installPrompt?.userChoice;installPrompt=null;accountView();return}
    if(button.hasAttribute('data-logout')){
      try {await data.logout()} catch(error){accountScreen.querySelector('.account-message').textContent=error.message}
    }
  });
  accountScreen.addEventListener('submit',async event=>{
    if(event.target.id!=='authForm')return;
    event.preventDefault();
    const form=event.target,values=new FormData(form),message=form.querySelector('.account-message'),button=form.querySelector('[type=submit]');
    const email=String(values.get('email')||'').trim(),password=String(values.get('password')||'');
    if(['register','verify','reset'].includes(authMode) && password!==values.get('confirmPassword')){message.textContent='两次输入的密码不一样。';return}
    button.disabled=true;message.textContent='请稍等…';
    try {
      if(authMode==='forgot'){await data.action('forgot',{email});authView('login','如果邮箱已注册，重设链接会发送到你的邮箱。');return}
      if(authMode==='reset'||authMode==='verify'){
        const mode=authMode,token=mode==='verify'?verifyToken:resetToken;
        await data.action(mode,{token,password});resetToken='';verifyToken='';
        accountScreen.dataset.view='mail-done';
        screen(`<div class="account-kicker">A BOX OF DAYS ✳</div><h2>${mode==='verify'?'邮箱验证完成':'密码已更新'}</h2><p>请回到原来的窗口，用新密码登录；也可以关闭原窗口后在这里打开。</p><button type="button" class="yellow-pencil-btn" data-reopen-app>在此窗口打开 ↗</button>`);
        return
      }
      const result=await data.authenticate(authMode==='register'?'register':'login',email,password);
      if(result.verificationRequired){authView('login','请到邮箱查收验证链接，并设置最终登录密码。');return}
      hideAccountScreen();
    } catch(error){message.textContent=error.message||'暂时无法连接，请检查网络。'}
    finally {button.disabled=false}
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event});
  window.addEventListener('appinstalled',()=>{installPrompt=null});
  if('serviceWorker' in navigator && location.protocol!=='file:'){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>registration.update()).catch(()=>{});
  }
  async function acquireWindow(){
    if(!navigator.locks?.request){
      accountScreen.dataset.view='blocked';
      screen('<div class="account-kicker">A BOX OF DAYS ✳</div><h2>需要更新浏览器</h2><p>为了安全保存记录，请使用较新的浏览器打开这份小盒子。</p>');
      return false;
    }
    return new Promise(resolve=>{
      navigator.locks.request('a-box-of-days-active-window',{ifAvailable:true},async lock=>{
        if(!lock){resolve(false);return}
        resolve(true);
        // Keep the lock while this document is alive. The browser releases it on close.
        await new Promise(()=>{});
      }).catch(()=>resolve(false));
    });
  }
  setIsland('idle');render();accountScreen.dataset.view='auth';screen('<div class="account-kicker">A BOX OF DAYS ✳</div><p>正在打开你的小盒子…</p>');
  (async()=>{
    const params=new URLSearchParams(location.search),verify=params.get('verify'),reset=params.get('reset');
    if(verify || reset){
      history.replaceState(null,'',location.pathname);mailOnly=true;
      if(verify){verifyToken=verify;authView('verify')}else{resetToken=reset;authView('reset')}
      return;
    }
    if(!await acquireWindow()){
      if(accountScreen.dataset.view!=='blocked'){
        accountScreen.dataset.view='blocked';
        screen('<div class="account-kicker">A BOX OF DAYS ✳</div><h2>盒子已经打开啦</h2><p>另一个窗口正在使用一盒日子。回到原来的窗口，或关闭它之后再重试。</p><button type="button" class="yellow-pencil-btn" data-retry-instance>重试 ↗</button>');
      }
      return;
    }
    await data.start();
  })();
})();
