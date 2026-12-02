/* 一盒日子 | the little things, saved safely */
(() => {
  'use strict';
  const initialDate=new Date();
  const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  let YEAR=initialDate.getFullYear(), TODAY=localDate();
  const MONTHS=[
    ['星屑可可天文台','星星与可可在夜里发亮','#b9c9ef',4,3],
    ['深海糖纸王国','让一颗泡泡慢慢漂浮','#b5d9e6',2,7],
    ['蝴蝶糖霜温室','每一朵小花都有秘密','#c9d7ae',3,5],
    ['漂浮奶油云岛','云的背面藏着一口甜','#c9d7f6',6,1],
    ['缎带迷宫邮局','有封小信正在路上','#f6c4ce',4,6],
    ['水果糖马戏团','今天的快乐有点古怪','#f8dea8',5,3],
    ['镜面甜品迷宫','镜子里的甜点会眨眼','#dcc9ef',6,2],
    ['饼干齿轮工坊','咔哒咔哒，今天启动了','#d6d1b9',1,4],
    ['可可蘑菇森林','走进软软的小树林','#bcd4b7',1,7],
    ['流心焦糖火山','有一点热烈，也有一点甜','#f7c1ab',5,4],
    ['漂流茶杯群岛','把时间泡进一杯温暖的茶','#baccf5',6,3],
    ['礼物盒歌剧院','藏在幕布后的小惊喜','#e9c1d6',4,5]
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
  const asset=(name,cls='',alt='')=>`<img class="${cls}" src="${window.__assetSources?.[name]||`./assets/${name}`}" alt="${esc(alt)}" loading="lazy"/>`;
  const unwrapFrames=['wrapper-closed.png','wrapper-peel-01.png','wrapper-peel-02.png','wrapper-peel-03.png','wrapper-peel-04.png'];
  const foilFrames=()=>unwrapFrames.map((name,index)=>`<img class="foil-frame" data-foil-frame="${index}" src="${window.__assetSources?.[name]||`./assets/${name}`}" alt="" aria-hidden="true" loading="eager" decoding="async" draggable="false"/>`).join('');
  const choco=(d,cls='')=>asset(`choco-${pad(((d-1)%12+12)%12+1)}.png`,`chocolate-image ${cls}`,'');
  const doodle=(n,cls='')=>asset(`doodle-${pad(n)}.png`,`doodle ${cls}`,'');
  const data=new window.BoxData.DataStore();
  let state=window.BoxData.blank(),month=initialDate.getMonth(),page='calendar',overlay=null,draft=null,unwrapFrame=0,unwrapProgress=0,toastTimer=0;
  const main=$('#pageContent'),root=$('#overlayRoot');
  const islandBtn=$('#dayIsland'),islandTitle=$('#islandTitle'),islandSubtitle=$('#islandSubtitle'),islandMeter=$('#islandMeter'),islandProgressFill=$('#islandProgressFill'),islandMark=$('#islandMark'),islandMoodDot=$('#islandMoodDot'),islandAnnouncement=$('#islandAnnouncement'),phoneAppScroll=$('#phoneAppScroll');
  let islandResetTimer=0;
  const ISLAND_MOOD_COLORS={'轻快':'#cce8a3','暖融融':'#f2c988','慢慢来':'#b9d5e5','有点苦':'#b99e92','亮晶晶':'#f3b9c6','说不清':'#d2c0e5'};
  function islandDate(key){return `${Number(key.slice(5,7))}月${Number(key.slice(8,10))}日`}
  function setIsland(mode='idle',detail={}){if(!islandBtn)return;clearTimeout(islandResetTimer);islandResetTimer=0;const key=detail.key||overlay?.key,date=detail.date||(key?islandDate(key):''),progress=clamp(Number(detail.progress)||0),title=mode==='idle'?'一盒日子':mode==='day'?(date||'今天的小日子'):mode==='unwrap'?'正在拆开糖纸':mode==='revealed'?'巧克力揭开啦':'今天收好啦',subtitle=mode==='idle'?'慢慢打开今天':mode==='day'?(detail.subtitle||'里面藏着一颗巧克力'):mode==='unwrap'?`${Math.round(progress*100)}% · 轻轻拉开`:mode==='revealed'?'一份今天的小惊喜':(detail.subtitle||'已经放进回味');const previousMode=islandBtn.dataset.mode,previousTitle=islandTitle.textContent;islandBtn.dataset.mode=mode;islandTitle.textContent=title;islandSubtitle.textContent=subtitle;islandMark.textContent=mode==='saved'?'♡':mode==='unwrap'?'✧':'✿';islandMoodDot.style.setProperty('--island-mood',detail.color||ISLAND_MOOD_COLORS[draft?.mood]||'#f2d7a2');islandBtn.style.setProperty('--island-progress',String(progress));islandProgressFill.style.width=`${progress*100}%`;islandMeter.setAttribute('aria-valuenow',String(Math.round(progress*100)));islandMeter.setAttribute('aria-hidden',String(mode!=='unwrap'));islandBtn.setAttribute('aria-label',`${title}，${mode==='unwrap'?'拆纸进行中':subtitle}`);if(islandAnnouncement&&((mode==='unwrap'&&previousMode!=='unwrap')||(mode!=='unwrap'&&(previousMode!==mode||previousTitle!==title))))islandAnnouncement.textContent=mode==='unwrap'?'正在拆开糖纸':`${title}，${subtitle}`;if(mode==='revealed')islandResetTimer=setTimeout(()=>setIsland('day',{key,date,subtitle:'今天的小惊喜已打开'}),1450);if(mode==='saved')islandResetTimer=setTimeout(()=>setIsland('idle'),1900)}
  function setIslandProgress(progress){if(!islandBtn||overlay?.type!=='day'||overlay.step!=='sealed')return;const value=clamp(progress);if(value<.006){if(islandBtn.dataset.mode==='unwrap')setIsland('day',{key:overlay.key,date:islandDate(overlay.key)});return}setIsland('unwrap',{key:overlay.key,date:islandDate(overlay.key),progress:value})}
  function setSavedIsland(){const mood=draft?.mood||'';setIsland('saved',{key:overlay?.key,subtitle:mood?`心情：${mood}`:'这颗已经放进回味',color:ISLAND_MOOD_COLORS[mood]||'#d9c895'})}
  function save(){
    if(data.save(state))return true;
    if(data.cache)state=structuredClone(data.cache.current);
    notify('本机保存失败，内容仍在窗口中。请检查浏览器存储后重试。');
    return false;
  }
  function notify(s){const node=$('#toast');clearTimeout(toastTimer);node.textContent=s;node.classList.add('show');toastTimer=setTimeout(()=>node.classList.remove('show'),3000)}
  function spriteDay(d){return choco(d)}
  function render(){
    TODAY=localDate();
    $('#monthIndex').textContent=`${YEAR} · ${pad(month+1)}`;
    $$('[data-nav]').forEach(el=>{let active=el.dataset.nav===page;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
    main.innerHTML=page==='calendar'?calendar():page==='anticipation'?anticipation():memories();
  }
  function monthHero(){
    const w=MONTHS[month];
    if(month===10)return `<div class="hero-picture">${asset('hero-soft.png','hero-main','彩铅手绘的小猫、鲜花、热茶和巧克力盒')}${doodle(5,'float-star')}${asset('motif-cloud.png','hero-cloud','')}</div>`;
    return `<div class="mini-world" style="--month-tint:${w[2]}"><span class="mini-world-halo"></span>${doodle(w[3],'world-doodle-one')}${doodle(w[4],'world-doodle-two')}${choco(month+1,'world-choco')}<span class="world-circle"></span><div class="world-subtitle">${esc(w[1])}</div></div>`;
  }
  function calendar(){
    const w=MONTHS[month],off=new Date(YEAR,month,1).getDay(),goal=Object.values(state.goals).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0];
    let cells=Array(off).fill('<span class="date-empty" aria-hidden="true"></span>');
    for(let d=1;d<=days(month);d++){
      let key=dt(month,d),s=status(key),opened=!!state.opened[key],saved=!!state.records[key];
      let aria=`${month+1}月${d}日，${s==='future'?'尚未到来':opened?'已拆开':'可以拆开'}${saved?'，有记录':''}`;
      cells.push(`<button type="button" class="date-button ${s==='today'?'today':''} ${s==='future'?'future':''} ${opened?'opened':''}" data-date="${key}" aria-label="${aria}"><span class="date-number">${d}</span>${s==='future'?'<span class="tiny-foil"></span>':spriteDay(d)}${saved?'<span class="date-heart" aria-hidden="true">♡</span>':''}</button>`);
    }
    const actual=new Date(), currentMonth=actual.getFullYear()*12+actual.getMonth(), viewedMonth=YEAR*12+month;
    const todayKey=viewedMonth===currentMonth?TODAY:viewedMonth<currentMonth?dt(month,Math.min(actual.getDate(),days(month))):dt(month,1);
    const title=viewedMonth===currentMonth?'把今天轻轻拆开':viewedMonth<currentMonth?'拆开一个过去的日子':'看看还没到来的日子';
    const weekday=actual.toLocaleDateString('en-US',{weekday:'long'}).toUpperCase(), monthName=actual.toLocaleDateString('en-US',{month:'short'}).toUpperCase();
    return `<div class="calendar-page">
      <div class="hero-topline"><span class="hand-tiny">life, one chocolate at a time</span><span class="small-star" aria-hidden="true">✧</span></div>
      <section class="day-greeting" aria-label="今天的日期"><div><div class="today-caption">${weekday} · ${monthName} ${actual.getDate()}</div><h1>今天，也有<br/><span>一颗小小的甜。</span></h1></div><div class="today-number"><strong>${actual.getDate()}</strong><small>${monthName}.</small></div></section>
      ${monthHero()}
      <button class="goal-note" type="button" data-nav="anticipation"><span class="goal-doodle">${doodle(4)}</span><span class="goal-copy"><small>小小期待 · A LITTLE WISH</small><strong>${esc(goal?(goal.active?goal.title:goal.reward):'给未来留一份小小期待')}</strong></span><span class="goal-days"><b>${goal?(goal.active?until(goal.date):'∞'):'✧'}</b><small>${goal?(goal.active?'天':'随时'):''}</small></span></button>
      <section class="calendar-section" aria-label="${YEAR}年${month+1}月的巧克力盒历"><div class="month-row"><div><span class="script-caption">${YEAR} · a box for every month</span><h2>${pad(month+1)}<small>月</small> <span class="month-name">${esc(w[0])}</span></h2></div><div class="month-arrows"><button type="button" data-shift="-1" aria-label="上个月">‹</button><button type="button" data-shift="1" aria-label="下个月">›</button></div></div>
      <div class="weekdays">${['日','一','二','三','四','五','六'].map(x=>`<span>${x}</span>`).join('')}</div><div class="dates-grid">${cells.join('')}</div>
      <div class="calendar-bottom"><span>${doodle(1)} 今天的甜，自己决定。</span><button type="button" data-date="${todayKey}">${title} <span>↗</span></button></div></section>
      <button type="button" class="explore-months" data-months><span>✧</span> 去看看另外十一个小世界 <span>↗</span></button><p class="under-note">所有日期都可以慢慢来。错过的日子，也一直在盒子里。</p>
    </div>`;
  }
  function anticipation(){
    const goals=Object.entries(state.goals).sort((a,b)=>b[1].createdAt.localeCompare(a[1].createdAt));
    const cards=goals.map(([id,g])=>`<article class="wish-paper"><div class="wish-title">my little wish <span>✧</span></div><strong>${esc(g.active?g.title:'没有期限的小奖励')}</strong><div class="wish-remaining"><b>${g.active?until(g.date):'∞'}</b><span>${g.active?(g.date<TODAY?'已到日子':'天后'):'随时'}<small>${g.active?esc(g.date):'ANYTIME'}</small></span></div><div class="wish-reward">给自己的礼物：${esc(g.reward)}</div><button class="yellow-pencil-btn" type="button" data-goal-edit="${esc(id)}">写写我的期待 ↗</button></article>`).join('');
    return `<section class="inner-page"><div class="inner-kicker">02 / SOMETHING TO LOOK FORWARD TO</div><h1>在未来的某一天，<br/><i>留一点惊喜。</i></h1><p class="section-copy">愿望不一定要很大，也不必等到完成什么才能奖励自己。</p><div class="gift-illustration">${asset('motif-flower.png','gift-flower','')}${doodle(4,'gift-ribbon')}${doodle(5,'gift-star')}</div><div class="wishes-list">${cards||'<p class="under-note">这里还没有期待，给未来留一点小惊喜吧。</p>'}</div><button class="outline-pencil-btn" type="button" data-goal-new>＋ 留一份小小期待</button></section>`;
  }
  function memories(){const entries=Object.entries(state.records).sort((a,b)=>b[0].localeCompare(a[0]));return `<section class="inner-page"><div class="inner-kicker">03 / MY LITTLE CHOCOLATES</div><h1>有些日子，<br/><i>值得回味。</i></h1><p class="section-copy">不是一份打卡清单。只是你愿意留下的那些味道。</p><div class="memory-hero">${asset('motif-cloud.png','memory-cloud','')}${asset('hero-soft.png','memory-art','')}<div class="memory-count"><b>${entries.length}</b><span>颗小小的珍藏</span></div></div><div class="memory-list">${entries.map(([key,item])=>{const d=Number(key.slice(-2));return `<button type="button" class="memory-entry" data-date="${key}"><span class="memory-piece">${choco(d)}</span><span class="memory-words"><small>${Number(key.slice(5,7))}月 ${d}日 · ${key.slice(0,4)}</small><b>${esc(item.mood||'今天的一颗巧克力')}</b><span>${esc(item.note||`${FLAVORS[item.flavor]?.label||'牛奶'} · 夹心 ${Math.round(item.softness??55)}/100`)}</span></span><span class="entry-arrow">↗</span></button>`}).join('')||'<p class="under-note">盒子里还是空的，去挑一颗吧。</p>'}</div><button class="outline-pencil-btn" type="button" data-nav="calendar">再去打开一颗 ↗</button></section>`}
  function show(type,details={}){overlay={type,...details};draw();document.body.classList.add('dialog-open');phoneAppScroll?.classList.add('dialog-open')}
  let unwrapResolve=null;
  function close(keepIsland=false){clearDrag();cancelAnimationFrame(unwrapFrame);unwrapFrame=0;unwrapResolve?.();unwrapResolve=null;gestureX=gestureY=visualX=visualY=0;unwrapProgress=0;overlay=null;draft=null;root.innerHTML='';document.body.classList.remove('dialog-open');phoneAppScroll?.classList.remove('dialog-open');if(!keepIsland)setIsland('idle');render()}
  function picker(){return `<div class="sheet-copy">一年有十二个不太一样的小世界。先挑喜欢的那盒，慢慢看。</div><div class="world-list">${MONTHS.map((w,i)=>`<button class="world-item" data-choose-month="${i}" type="button" aria-current="${i===month}"><span class="world-icon" style="--tint:${w[2]}">${doodle(w[3])}${choco(i+1)}</span><span><b>${pad(i+1)} · ${esc(w[0])}</b><small>${esc(w[1])}</small></span><em>↗</em></button>`).join('')}</div>`}
  function future(){let [y,m,d]=overlay.key.split('-');return `<div class="future-message">${asset('wrapper-closed.png','future-wrapper','尚未拆封的糖纸')}<div class="future-date">${Number(m)}月${Number(d)}日</div><h3>嘘，这颗还没到时间。</h3><p>未来已经被小心包好了。<br/>等那一天来了，再亲手打开它。</p><button class="yellow-pencil-btn" type="button" data-close>好，先留着它 ♡</button></div>`}
  function openDay(key){if(status(key)==='future'){setIsland('day',{key,date:islandDate(key),subtitle:'再等等这颗小惊喜'});show('future',{key});return}const original=structuredClone(state.records[key]??null);draft=structuredClone(original||{flavor:'milk',softness:55,mood:'',note:'',favorite:false});setIsland('day',{key,date:islandDate(key),subtitle:state.opened[key]?'已经收好的甜':'里面藏着一颗巧克力'});show('day',{key,original,step:state.opened[key]?'revealed':'sealed'})}
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const mix=(a,b,t)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),c=[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0'));return `#${c.join('')}`};
  const softness=n=>clamp(Number(n)/100);
  function fillingPath(n){const t=softness(n),wide=10+12*t,low=109+17*t,bulge=14+15*t;return `M146 62 C ${159-5*t} ${49-10*t},${211+wide} ${50-5*t},${226+bulge} ${76+2*t} C ${238+bulge} ${98+10*t},${226+bulge} ${low+7*t},207 ${low} C ${178-7*t} ${low+4*t},${153-10*t} ${101+13*t},146 62Z`}
  function dripPath(n){const t=softness(n),length=2+27*t;return `M220 105 Q ${231+7*t} ${117+length*.42} ${220+3*t} ${121+length} Q ${216+2*t} ${128+length} ${212+4*t} ${121+length*.78} Q ${208+6*t} ${115+length*.42} 215 112`}
  function chocolateSvg(){const f=FLAVORS[draft.flavor],t=softness(draft.softness),cream=mix('#d8c69f','#f29aaa',t),creamLight=mix('#eee2c7','#ffd0c3',t),creamDeep=mix('#b99e79','#d96e91',t);return `<svg class="cross-section" viewBox="0 0 300 170" role="img" aria-label="可调节外壳和夹心的巧克力切面"><defs><linearGradient id="shellGrad" x1="0" y1="0" x2=".9" y2="1"><stop id="shellTop" stop-color="${f.light}"/><stop id="shellBottom" offset="1" stop-color="${f.body}"/></linearGradient><linearGradient id="creamGrad" x1="0" x2=".8" y1="0" y2="1"><stop id="creamTop" stop-color="${creamLight}"/><stop id="creamMid" offset=".6" stop-color="${cream}"/><stop id="creamBottom" offset="1" stop-color="${creamDeep}"/></linearGradient></defs><path id="shellBody" d="M34 85C30 61 52 37 82 27C107 13 171 22 202 31Q253 39 266 80Q284 117 248 131Q214 153 151 148L71 136Q33 120 34 85Z" fill="url(#shellGrad)" stroke="${f.edge}" stroke-width="2.5" stroke-linejoin="round"/><path id="shellGlint" d="M44 78Q78 35 134 36Q161 34 175 45" fill="none" stroke="${f.light}" stroke-width="7" opacity=".55" stroke-linecap="round"/><path id="shellRim" d="M139 53C154 25 232 27 256 68C281 117 233 140 197 137C163 134 127 99 139 53Z" fill="${f.light}" stroke="${f.edge}" stroke-width="2"/><g id="fillingGroup"><path id="filling" d="${fillingPath(draft.softness)}" fill="url(#creamGrad)" stroke="${f.edge}" stroke-width="1.6"/><path id="fillingSheen" d="M160 74 Q178 60 204 61" fill="none" stroke="#fffaf0" stroke-width="${1.5+3.5*t}" stroke-linecap="round" opacity="${.02+.76*t}"/><path id="drip" d="${dripPath(draft.softness)}" fill="${mix('#d8c69f','#efa0b2',t)}" stroke="${f.edge}" stroke-width="1.5" opacity="${.9*Math.pow(t,2.1)}"/></g><path d="M157 72Q173 59 209 57" fill="none" stroke="#fff8e9" stroke-width="4" opacity=".75" stroke-linecap="round"/><g fill="#fff4de" opacity="${.55-.32*t}"><circle cx="170" cy="83" r="3"/><circle cx="196" cy="101" r="2.7"/><circle cx="217" cy="95" r="2"/></g></svg>`}
  function dayBody(){let d=Number(overlay.key.slice(-2)),m=Number(overlay.key.slice(5,7));
    if(overlay.step==='sealed')return `<div class="date-cloud">${m} 月 ${d} 日</div><div class="unwrap-canvas">${doodle(5,'unwrap-spark first')}${doodle(3,'unwrap-spark second')}<div class="under-candy">${choco(d)}</div><button type="button" class="foil-touch" data-unwrap aria-label="点击或向上轻拖揭开糖纸"><span class="foil-frame-stack" aria-hidden="true">${foilFrames()}</span></button><span class="stage-hint">向上轻轻拉，或点击拆开</span></div><p class="tender-copy">今天的这一颗，已经在等你啦。</p><button type="button" class="yellow-pencil-btn" data-unwrap>拆开糖纸 <span>✧</span></button><button type="button" class="gentle-link" data-close>等一会儿再打开</button>`;
    if(overlay.step==='revealed')return `<div class="date-cloud">${m} 月 ${d} 日</div><div class="reveal-canvas ${overlay.justUnwrapped?'settled':''}">${asset('wrapper-peel-04.png','open-wrapper','已经舒展的糖纸')}<span class="reveal-choco">${choco(d)}</span>${asset('wrapper-crumpled.png','crumbled-wrapper','皱起来的糖纸')}${doodle(5,'reveal-spark')}</div><p class="tender-copy">呀！是今天的小小惊喜。<br/><small>不记录也可以，好好尝一口就够了。</small></p><button type="button" class="yellow-pencil-btn" data-edit>调配今天的味道 ↗</button><div class="secondary-actions"><button type="button" class="outline-pencil-btn" data-favorite>♡ 只收藏</button><button type="button" class="outline-pencil-btn" data-close>跳过记录</button></div>`;
    return `<div class="editor-heading">为今天调一颗巧克力 ${doodle(4)}</div><div class="flavor-lab"><div class="mini-step">01 &nbsp; 选外壳口味 <span>喜欢哪一种都好</span></div><div class="flavor-buttons">${Object.entries(FLAVORS).map(([k,v])=>`<button type="button" class="flavor" data-flavor="${k}" aria-pressed="${draft.flavor===k}"><span class="flavor-visual" style="--choco-color:${v.swatch}"></span><span>${v.label}</span></button>`).join('')}</div><div class="material-stage"><span class="material-star">✧</span>${chocolateSvg()}<span class="material-caption">a little chocolate, just for you</span></div><div class="mini-step slider-label">02 &nbsp; 推一推夹心 <em>一整条连续的口感</em></div><div class="slider-material"><input id="softness" type="range" min="0" max="100" step="any" value="${draft.softness}" aria-label="夹心质地：从硬脆哑光连续调整到柔软流心" aria-valuetext="硬脆至流心之间，当前 ${Math.round(draft.softness)}%" style="--value:${draft.softness}%;--material-color:${mix('#d8c69f','#efa0b2',softness(draft.softness))}"/></div><div class="slider-anchors"><span><i aria-hidden="true">✧</i> 硬脆 · 哑光</span><span>柔软 · 流心 <i aria-hidden="true">✧</i></span></div></div><div class="mini-step emotion-step">03 &nbsp; 今天更像哪种感觉？ <span>可选</span></div><div class="moods">${MOODS.map(x=>`<button type="button" data-mood="${x}" aria-pressed="${draft.mood===x}">${x}</button>`).join('')}</div><div class="mini-step emotion-step">04 &nbsp; 写给自己一句话 <span>可选</span></div><textarea id="moodNote" maxlength="80" placeholder="今天有什么想记住的小事吗？">${esc(draft.note)}</textarea><button type="button" class="yellow-pencil-btn save-entry" data-save>收进「回味」♡</button><button type="button" class="gentle-link" data-close>不写也没关系，回盒历</button>`
  }
  function goalBody(){const g=overlay.initial;return `<p class="sheet-copy">留给未来的心意，也可以是一份随时想起的小奖励。</p><form id="goalForm"><label class="goal-check"><input id="goalActive" type="checkbox" ${g.active?'checked':''}/> 给这份期待设一个日期</label><div id="goalFields" ${g.active?'':'hidden'}><label class="field">期待的事情<input id="goalTitle" type="text" maxlength="45" value="${esc(g.title)}" placeholder="比如：去听一场演出"/></label><label class="field">哪一天<input id="goalDate" type="date" value="${esc(g.date)}"/></label></div><label class="field">送给自己的奖励<input id="goalReward" maxlength="55" value="${esc(g.reward)}" placeholder="比如：喜欢的晚餐"/></label><button type="submit" class="yellow-pencil-btn">写好啦，收进口袋 ↗</button>${overlay.goalId?'<button type="button" class="gentle-link" data-goal-delete>删除这份期待</button>':''}</form>`}
  function draw(){if(!overlay)return;let title=overlay.type==='months'?'十二个小世界':overlay.type==='goal'?'留一份小小期待':overlay.type==='future'?'要再等等喔':'拆开一颗巧克力';let body=overlay.type==='months'?picker():overlay.type==='goal'?goalBody():overlay.type==='future'?future():dayBody();root.innerHTML=`<div class="overlay-scrim ${overlay.justUnwrapped?'settled':''}" data-close></div><section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="sheet ${overlay.justUnwrapped?'settled':''}"><header class="sheet-header"><div class="sheet-small">A BOX OF DAYS <span>✧</span></div><button class="close-sheet" data-close type="button" aria-label="关闭">×</button></header><div class="sheet-content"><h2 class="sheet-title">${esc(title)}</h2>${body}</div></section>`;root.querySelector('.close-sheet')?.focus({preventScroll:true})}
  function redrawCutaway(){if(!draft||!overlay||overlay.step!=='editing')return;const s=root.querySelector('.cross-section'),f=FLAVORS[draft.flavor],t=softness(draft.softness);if(!s)return;s.querySelector('#shellTop').setAttribute('stop-color',f.light);s.querySelector('#shellBottom').setAttribute('stop-color',f.body);s.querySelector('#shellBody').setAttribute('stroke',f.edge);s.querySelector('#shellRim').setAttribute('fill',f.light);s.querySelector('#shellRim').setAttribute('stroke',f.edge);s.querySelector('#filling').setAttribute('d',fillingPath(draft.softness));s.querySelector('#filling').setAttribute('stroke',f.edge);s.querySelector('#creamTop').setAttribute('stop-color',mix('#eee2c7','#ffd0c3',t));s.querySelector('#creamMid').setAttribute('stop-color',mix('#d8c69f','#f29aaa',t));s.querySelector('#creamBottom').setAttribute('stop-color',mix('#b99e79','#d96e91',t));s.querySelector('#fillingSheen').setAttribute('stroke-width',1.5+3.5*t);s.querySelector('#fillingSheen').setAttribute('opacity',.02+.76*t);s.querySelector('#drip').setAttribute('d',dripPath(draft.softness));s.querySelector('#drip').setAttribute('fill',mix('#d8c69f','#efa0b2',t));s.querySelector('#drip').setAttribute('opacity',.9*Math.pow(t,2.1));s.querySelector('#shellGlint').setAttribute('stroke',f.light);s.querySelector('#drip').setAttribute('stroke',f.edge);s.querySelectorAll('g[fill="#fff4de"]')[0].setAttribute('opacity',.55-.32*t);root.querySelectorAll('[data-flavor]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.flavor===draft.flavor)));const slider=root.querySelector('#softness');if(slider){slider.style.setProperty('--value',draft.softness+'%');slider.style.setProperty('--material-color',mix('#d8c69f','#efa0b2',t));slider.setAttribute('aria-valuetext',`硬脆至流心之间，当前 ${Math.round(draft.softness)}%`)}}
  function setUnwrapProgress(progress){unwrapProgress=clamp(progress);const points=unwrapFrames.map((_,i)=>i/(unwrapFrames.length-1)),frames=root.querySelectorAll('[data-foil-frame]');frames.forEach((frame,i)=>{const p=points[i],left=points[i-1]??p,right=points[i+1]??p;let opacity=1;if(unwrapProgress<p&&i>0)opacity=clamp((unwrapProgress-left)/(p-left));else if(unwrapProgress>p&&i<points.length-1)opacity=clamp((right-unwrapProgress)/(right-p));frame.style.opacity=opacity});const stage=root.querySelector('.unwrap-canvas');if(!stage)return;const reveal=clamp((unwrapProgress-.22)/.62),foil=root.querySelector('.foil-touch');stage.style.setProperty('--unwrap-progress',unwrapProgress);stage.style.setProperty('--candy-reveal',reveal*reveal*(3-2*reveal));foil?.style.setProperty('--foil-alpha','1');const hint=root.querySelector('.stage-hint');if(hint)hint.style.opacity=String(1-clamp(unwrapProgress*2.8));setIslandProgress(unwrapProgress)}
  function springBack(totalX=gestureX,totalY=gestureY){const carryX=totalX,carryY=totalY,carryVisualX=visualX,carryVisualY=visualY;cancelAnimationFrame(unwrapFrame);const foil=root.querySelector('.foil-touch');foil?.classList.add('springing');const start=performance.now(),duration=reduced()?1:230;const tick=now=>{const t=clamp((now-start)/duration),ease=1-Math.pow(1-t,3);gestureX=carryX*(1-ease);gestureY=carryY*(1-ease);visualX=carryVisualX*(1-ease);visualY=carryVisualY*(1-ease);const distance=Math.hypot(gestureX,gestureY),progress=clamp(Math.max(Math.max(0,-gestureY)/130,distance/180)),x=visualX,y=visualY;setUnwrapProgress(progress);if(foil){foil.style.setProperty('--drag-x',x+'px');foil.style.setProperty('--drag-y',y+'px');foil.style.setProperty('--fold',String(progress))}if(t<1)unwrapFrame=requestAnimationFrame(tick);else{unwrapFrame=0;setUnwrapProgress(0);gestureX=gestureY=visualX=visualY=0;if(foil){foil.style.setProperty('--drag-x','0px');foil.style.setProperty('--drag-y','0px');foil.style.setProperty('--fold','0');foil.classList.remove('springing')}}};unwrapFrame=requestAnimationFrame(tick)}
  function animateUnwrapToOpen(fromProgress=0,origin={x:0,y:0}){
    cancelAnimationFrame(unwrapFrame);
    return new Promise(resolve=>{
      unwrapResolve=resolve;
      const start=performance.now(),duration=reduced()?1:Math.max(230,760*(1-fromProgress));
      const stage=root.querySelector('.unwrap-canvas'),foil=root.querySelector('.foil-touch');
      stage?.classList.add('releasing');foil?.classList.add('finishing');
      const tick=now=>{
        if(!overlay||overlay.type!=='day'){unwrapFrame=0;unwrapResolve?.();unwrapResolve=null;return}
        const t=clamp((now-start)/duration),ease=1-Math.pow(1-t,3),p=fromProgress+(1-fromProgress)*ease;
        setUnwrapProgress(p);
        if(foil){foil.style.setProperty('--drag-x',`${origin.x+(-origin.x)*ease}px`);foil.style.setProperty('--drag-y',`${origin.y+(-origin.y)*ease}px`);foil.style.setProperty('--fold',String((origin.fold??0)*(1-ease)+2*ease*(1-ease)*(1-fromProgress)))}
        if(t<1){unwrapFrame=requestAnimationFrame(tick);return}
        unwrapFrame=0;state.opened[overlay.key]=true;
        const saved=save();overlay.busy=false;gestureX=gestureY=visualX=visualY=unwrapProgress=0;
        if(saved){overlay.step='revealed';overlay.justUnwrapped=true;setIsland('revealed',{key:overlay.key,date:islandDate(overlay.key)})}
        else setIsland('day',{key:overlay.key,date:islandDate(overlay.key)});
        draw();const done=unwrapResolve;unwrapResolve=null;done?.();
      };
      unwrapFrame=requestAnimationFrame(tick);
    });
  }
  function beginUnwrap(fromProgress,origin){if(!overlay||overlay.type!=='day'||overlay.step!=='sealed'||overlay.busy)return;const foil=root.querySelector('.foil-touch');if(fromProgress==null)fromProgress=unwrapProgress;if(!origin)origin={x:parseFloat(foil?.style.getPropertyValue('--drag-x'))||0,y:parseFloat(foil?.style.getPropertyValue('--drag-y'))||0,fold:parseFloat(foil?.style.getPropertyValue('--fold'))||0};overlay.busy=true;clearDrag();cancelAnimationFrame(unwrapFrame);unwrapFrame=0;return animateUnwrapToOpen(fromProgress,origin)}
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
      setSavedIsland();close(true);notify('今天的味道，已经好好收起来了 ♡');
    };
    tryEdit('records',key,overlay.original,proposed,commit);
  }
  function actionButton(btn){
    if(btn.hasAttribute('data-close')){close();return}
    if(btn.hasAttribute('data-nav')){selectPage(btn.dataset.nav);return}
    if(btn.hasAttribute('data-months')){show('months');return}
    if(btn.hasAttribute('data-shift')){
      month+=Number(btn.dataset.shift);
      if(month<0){month=11;YEAR--}else if(month>11){month=0;YEAR++}
      render();return
    }
    if(btn.hasAttribute('data-date')){openDay(btn.dataset.date);return}
    if(btn.hasAttribute('data-choose-month')){month=Number(btn.dataset.chooseMonth);close();selectPage('calendar');return}
    if(btn.hasAttribute('data-goal-edit')){
      const id=btn.dataset.goalEdit;
      if(state.goals[id])show('goal',{goalId:id,initial:structuredClone(state.goals[id])});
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
    if(btn.hasAttribute('data-unwrap')){beginUnwrap();return}
    if(btn.hasAttribute('data-edit')){overlay.step='editing';draw();return}
    if(btn.hasAttribute('data-favorite')){saveDay();return}
    if(btn.hasAttribute('data-flavor')){draft.flavor=btn.dataset.flavor;redrawCutaway();return}
    if(btn.hasAttribute('data-mood')){draft.mood=draft.mood===btn.dataset.mood?'':btn.dataset.mood;root.querySelectorAll('[data-mood]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mood===draft.mood)));return}
    if(btn.hasAttribute('data-save')){draft.note=(root.querySelector('#moodNote')?.value||'').trim();saveDay()}
  }
  function selectPage(name){page=name;render();if(phoneAppScroll)phoneAppScroll.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});else window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'})}
  document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(overlay&&!root.contains(btn))return;actionButton(btn)});
  root.addEventListener('click',e=>{if(e.target.closest('.overlay-scrim'))close()});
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
  root.addEventListener('submit',e=>{
    if(e.target.id!=='goalForm')return;
    e.preventDefault();
    const active=root.querySelector('#goalActive').checked,title=root.querySelector('#goalTitle').value.trim(),date=root.querySelector('#goalDate').value,reward=root.querySelector('#goalReward').value.trim();
    if(active&&(!title||!date)){notify('写下期待的事情和日期吧');return}
    if(!reward){notify('写一份给自己的小奖励吧');return}
    const id=overlay.goalId||crypto.randomUUID();
    const original=overlay.goalId?structuredClone(overlay.initial):null;
    const proposed={active,title:active?title:'',date:active?date:'',reward,createdAt:overlay.initial.createdAt||new Date().toISOString()};
    tryEdit('goals',id,original,proposed,()=>{state.goals[id]=structuredClone(proposed);if(!save())return;close();selectPage('anticipation');notify('小小期待已收好 ✧')});
  });
  let drag=null,suppressClick=false,gestureX=0,gestureY=0,visualX=0,visualY=0;
  function clearDrag(){const active=drag;drag=null;if(!active)return;active.el.classList.remove('dragging');try{if(active.el.hasPointerCapture(active.id))active.el.releasePointerCapture(active.id)}catch(e){}}
  root.addEventListener('pointerdown',e=>{const foil=e.target.closest('.foil-touch');if(!foil||!e.isPrimary||overlay?.busy||drag)return;cancelAnimationFrame(unwrapFrame);unwrapFrame=0;drag={id:e.pointerId,x:e.clientX,y:e.clientY,baseX:visualX,baseY:visualY,baseTotalX:gestureX,baseTotalY:gestureY,el:foil,moved:false};foil.setPointerCapture(e.pointerId);foil.classList.remove('springing');foil.classList.add('dragging')});
  root.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,totalX=drag.baseTotalX+dx,totalY=drag.baseTotalY+dy,distance=Math.hypot(totalX,totalY),x=Math.max(-48,Math.min(48,drag.baseX+dx)),y=Math.max(-135,Math.min(65,drag.baseY+dy)),progress=clamp(Math.max(Math.max(0,-totalY)/130,distance/180));if(Math.hypot(dx,dy)>6)drag.moved=true;gestureX=totalX;gestureY=totalY;visualX=x;visualY=y;drag.el.style.setProperty('--drag-x',x+'px');drag.el.style.setProperty('--drag-y',y+'px');drag.el.style.setProperty('--fold',String(progress));setUnwrapProgress(progress)});
  root.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId||overlay?.busy)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y,totalX=drag.baseTotalX+dx,totalY=drag.baseTotalY+dy,distance=Math.hypot(totalX,totalY),foil=drag.el,x=Math.max(-48,Math.min(48,drag.baseX+dx)),y=Math.max(-135,Math.min(65,drag.baseY+dy)),progress=clamp(Math.max(Math.max(0,-totalY)/130,distance/180)),moved=drag.moved||Math.hypot(dx,dy)>6;gestureX=totalX;gestureY=totalY;visualX=x;visualY=y;foil.style.setProperty('--drag-x',x+'px');foil.style.setProperty('--drag-y',y+'px');foil.style.setProperty('--fold',String(progress));setUnwrapProgress(progress);const origin={x,y,fold:progress};drag=null;foil.classList.remove('dragging');if(moved){suppressClick=true;setTimeout(()=>suppressClick=false,120)}if(totalY< -55||distance>115){beginUnwrap(progress,origin)}else springBack(totalX,totalY)});
  root.addEventListener('dragstart',e=>{if(e.target.closest('.foil-touch'))e.preventDefault()});
  function cancelFoilDrag(e){if(!drag||drag.id!==e.pointerId||overlay?.busy)return;const active=drag;drag=null;active.el.classList.remove('dragging');springBack(gestureX,gestureY)}
  root.addEventListener('pointercancel',cancelFoilDrag);
  root.addEventListener('lostpointercapture',cancelFoilDrag);
  root.addEventListener('click',e=>{if(suppressClick&&e.target.closest('.foil-touch')){e.stopPropagation();e.preventDefault()}},true);
  islandBtn?.addEventListener('click',()=>{const expanded=islandBtn.classList.toggle('is-expanded');islandBtn.setAttribute('aria-expanded',String(expanded))});
  document.addEventListener('keydown',e=>{if(!accountScreen.hidden)return;if(e.key==='Escape'&&overlay){close();return}if(e.key==='Escape'&&islandBtn?.classList.contains('is-expanded')){islandBtn.classList.remove('is-expanded');islandBtn.setAttribute('aria-expanded','false')}});
  const accountScreen=$('#accountScreen'),accountButton=$('#accountButton');
  let authMode='login',resetToken='',verifyToken='',mailOnly=false,installPrompt=null,displayedUserId=null;
  const statusText={starting:'正在准备',syncing:'正在同步',synced:'已同步',pending:'等待同步',offline:'离线 · 已保存在本机',expired:'请重新登录',conflict:'需要选择记录',error:'同步遇到问题','signed-out':'未登录','offline-signed-out':'未连接'};
  function screen(content){
    accountScreen.hidden=false;phoneAppScroll.inert=true;root.inert=true;islandBtn.inert=true;
    accountScreen.innerHTML=`<section class="account-panel" role="dialog" aria-modal="true">${content}</section>`;
  }
  function hideAccountScreen(){accountScreen.hidden=true;phoneAppScroll.inert=false;root.inert=false;islandBtn.inert=false}
  function authView(mode='login',message=''){
    authMode=mode;
    accountScreen.dataset.view='auth';
    const title=mode==='register'?'创建你的小盒子':mode==='forgot'?'找回密码':mode==='verify'?'验证邮箱并设置密码':mode==='reset'?'设置新密码':'欢迎回到一盒日子';
    const description=mode==='register'?'每个小日子，都可以被好好收藏。':mode==='forgot'?'我们会把重设链接发到你的邮箱。':mode==='verify'?'请为这个邮箱设置最终登录密码。':mode==='reset'?'请为你的盒子设置新的密码。':'登录后，让你的记录在不同设备间相遇。';
    const needsEmail=!['reset','verify'].includes(mode), needsPassword=mode!=='forgot', needsConfirm=['register','verify','reset'].includes(mode);
    screen(`<div class="account-kicker">A BOX OF DAYS ✳</div><h2>${title}</h2><p>${description}</p><form id="authForm" class="account-form">${needsEmail?'<label>邮箱<input name="email" type="email" autocomplete="email" required maxlength="254" /></label>':''}${needsPassword?`<label>密码<input name="password" type="password" autocomplete="${mode==='login'?'current-password':'new-password'}" minlength="8" maxlength="128" required /></label>`:''}${needsConfirm?'<label>再输入一次密码<input name="confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required /></label>':''}<div class="account-message" role="status">${esc(message)}</div><button class="yellow-pencil-btn" type="submit">${mode==='register'?'创建账号':mode==='forgot'?'发送重设链接':mode==='verify'?'验证并保存密码':mode==='reset'?'保存新密码':'登录我的盒子'} ↗</button></form><div class="account-links">${mailOnly?'<button type="button" data-reopen-app>返回盒子</button>':mode==='login'?'<button type="button" data-auth-mode="register">创建账号</button><button type="button" data-auth-mode="forgot">忘记密码？</button>':'<button type="button" data-auth-mode="login">回到登录</button>'}</div>`);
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
    if(group==='goals')return [value.active?value.title:'随时可领取',value.active?value.date:'',value.reward].filter(Boolean).join(' · ');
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
    if(displayedUserId && displayedUserId!==nextUserId){pendingEditConflict=null;if(overlay)close();draft=null;page='calendar'}
    displayedUserId=nextUserId;
    state=event.detail.state;
    if(!overlay)render();
  });
  data.addEventListener('activated',()=>{if(!data.conflict && accountScreen.dataset.view==='auth')hideAccountScreen()});
  data.addEventListener('status',()=>updateAccountButton());
  data.addEventListener('warning',event=>notify(event.detail.message));
  data.addEventListener('auth-required',event=>{
    if(!data.user){pendingEditConflict=null;if(overlay)close();draft=null;displayedUserId=null;page='calendar'}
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
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && TODAY!==localDate()){TODAY=localDate();if(!overlay)render()}});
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
