/* E7 extraction (verbatim move from inline script; behavior unchanged) */
const TABS=[
  {id:'dash',n:'داشبورد',ic:'dashboard'},{id:'today',n:'امروز',ic:'calCheck'},{id:'wellness',n:'حالم',ic:'smile'},{id:'food',n:'غذا و کالری',ic:'utensils'},{id:'body',n:'وزن و بدن',ic:'activity'},{id:'week',n:'هفته',ic:'calRange'},{id:'month',n:'ماه',ic:'calDays'},{id:'university',n:'دانشگاه',ic:'gradCap'},{id:'fresh',n:'کارهای تازه‌ی ماه',ic:'sparkle'},
  {id:'language',n:'زبان',ic:'bookOpen'},
  {id:'goals',n:'اهداف',ic:'target'},{id:'review',n:'مرور و آزمون',ic:'repeat'},{id:'leitner',n:'جعبه لایتنر',ic:'repeat'},{id:'habits',n:'عادت‌ها',ic:'repeat'},{id:'library',n:'کتابخانه',ic:'bookOpen'},{id:'road',n:'مسیر',ic:'route'},{id:'table',n:'برنامه هفتگی',ic:'table'},
  {id:'history',n:'تاریخچه',ic:'history'},{id:'mind',n:'تخلیه‌ی ذهن',ic:'bulb'},{id:'finance',n:'مالی',ic:'wallet'},{id:'journal',n:'دفترچه',ic:'notebook'},{id:'stats',n:'آمار',ic:'chart'},{id:'settings',n:'تنظیمات',ic:'sliders'},
];
let CUR='dash';
let UI={libType:'همه',libSearch:'',histFilter:'همه روزها',histPage:0,histPageSize:3,histOpen:[],finOff:0,finTxFilter:'همه',finTxSearch:'',finTxPage:0,finTxPageSize:10,finTrendOff:0,debtFilter:'باز',journalType:'همه',journalCat:'همه‌ی دسته‌ها',journalTag:'همه',journalSearch:'',journalTab:'journals',statsRange:'هفته',statsOff:0,statsCatOpen:[],roadOpen:null,weekOff:0,weekView:'table',weekListOpen:null,monthOff:0,monthTypes:null,monthDone:'all',habitMonthOff:0,habitFilter:'همه',goalType:'همه',goalStatus:'فعال',goalSort:'deadline',goalSortDir:1,openGoals:[],openSubs:[],openInit:false,habitModalIcon:'star',habitModalPerDay:'یک بار در روز',heatMode:'hours',calOpen:new Set(),weekDayDetail:null,expanded:new Set(),collapsed:new Set(),showTags:false,showCats:false,diaryFilter:'همه',diaryCat:'همه‌ی دسته‌ها',diarySearch:'',catOff:0,catModal:null};

/* ═══ رندر ═══ */
function toggleViews(){
  window.__vr=1;
  const secs=toggleViews._s||(toggleViews._s=window.__secs&&window.__secs.length?window.__secs:(()=>{let a=[...document.querySelectorAll('section[id^="v-"]')];if(a.length<14){const seen=new Set(a.map(x=>x.id));(typeof TABS!=='undefined'?TABS:[]).forEach(t=>{const el=document.getElementById('v-'+t.id);if(el&&!seen.has(el.id)){a.push(el);seen.add(el.id);}});}window.__secs=a;return a;})());
  if(!secs.some(s=>s.id==='v-'+CUR))CUR='dash';
  const wrap=document.querySelector('.wrap');
  secs.forEach(v=>{try{const on=v.id==='v-'+CUR;try{v.classList.toggle('on',on);}catch(e){}try{v.style.setProperty('display',on?'block':'none','important');}catch(e){v.style.display=on?'block':'none';}v.hidden=!on;if(wrap){if(on){if(v.parentNode!==wrap)wrap.appendChild(v);}else if(v.parentNode){v.parentNode.removeChild(v);}}}catch(e){}});
}
function syncShellCollapsed(){
  if(typeof S==='undefined'||!S||!document.body)return;
  const collapsed=!!S.shellCollapsed;
  document.body.classList.toggle('sb-collapsed',collapsed);
  const state=collapsed?'true':'false';
  if(document.body.dataset.shellCollapsed!==state)document.body.dataset.shellCollapsed=state;
}
function revealActiveTab(){
  const bar=document.getElementById('tabsBar');
  const active=bar&&bar.querySelector('.tab.on');
  if(!bar||!active||!bar.clientWidth||bar.scrollWidth<=bar.clientWidth)return;
  const barRect=bar.getBoundingClientRect(),tabRect=active.getBoundingClientRect();
  if(tabRect.left>=barRect.left&&tabRect.right<=barRect.right)return;
  const delta=tabRect.left-barRect.left-(barRect.width-tabRect.width)/2;
  /* Scroll only the strip, never the page behind a fixed mobile tab bar. */
  if(typeof bar.scrollBy==='function')bar.scrollBy({left:delta,behavior:'auto'});
  else bar.scrollLeft+=delta;
}
function renderTabs(){
  const bar=$('#tabsBar'),oldScroll=bar?bar.scrollLeft:0,oldActive=bar?bar.dataset.activeTab:'';
  if(bar)bar.innerHTML=`<button type="button" class="tab" data-act="allTabsOpen" title="همه‌ی تب‌ها" aria-label="همه‌ی تب‌ها">${ic('dashboard','nav-icon nav-icon-all')}</button>`+TABS.map(t=>`<button type="button" class="tab ${t.id===CUR?'on':''}" data-act="tab" data-id="${esc(t.id)}">${IC[t.ic]?ic(t.ic,'nav-icon nav-icon-'+t.id):''}${t.n}</button>`).join('');
  if(bar){
    if(bar.scrollLeft!==oldScroll)bar.scrollLeft=oldScroll;
    if(bar.dataset.activeTab!==CUR)bar.dataset.activeTab=CUR;
  }
  renderSideNav();
  syncShellCollapsed();
  if(bar&&oldActive!==CUR){
    const reveal=()=>revealActiveTab();
    if(window.requestAnimationFrame)window.requestAnimationFrame(reveal);else setTimeout(reveal,0);
  }
}
function renderSideNav(){
  const sn=$('#sideNav'); if(!sn)return;
  sn.innerHTML=TABS.map(t=>`<button type="button" class="tab ${t.id===CUR?'on':''}" data-act="tab" data-id="${esc(t.id)}" title="${esc(t.n)}">${IC[t.ic]?ic(t.ic,'nav-icon nav-icon-'+t.id):''}<span class="lbl">${t.n}</span></button>`).join('');
}
/* E10: sidebar collapse (desktop, persisted) + drawer (mobile) */
document.addEventListener('click',function(e){
  const el=e.target.closest&&e.target.closest('[data-act]'); if(!el)return;
  const a=el.dataset.act;
  if(a==='sbCollapse'){S.shellCollapsed=!S.shellCollapsed;syncShellCollapsed();save();}
  else if(a==='sbOpen'){document.body.classList.add('sb-open');}
  else if(a==='sbClose'||a==='tab'){document.body.classList.remove('sb-open');}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')document.body.classList.remove('sb-open');});
function renderAllTabsGrid(){
  const q=(UI.allTabsQ||'').trim();
  const list=TABS.filter(t=>!q||t.n.includes(q));
  $('#allTabsGrid').innerHTML=list.length?list.map(t=>`<button type="button" class="tabtile ${t.id===CUR?'sel':''}" data-act="allTabsGo" data-id="${esc(t.id)}">${IC[t.ic]?ic(t.ic,'nav-icon nav-icon-'+t.id):'•'}${t.n}</button>`).join(''):'<div class="empty">تبی پیدا نشد</div>';
}
function openAllTabsModal(){
  UI.allTabsQ='';
  const s=$('#allTabsSearch');if(s)s.value='';
  renderAllTabsGrid();
  $('#allTabsModal').classList.add('open');
}

/* تور راهنما */

/* E14: drag-to-scroll on tabs bar (grab and slide to reveal hidden tabs).
   Pointer capture keeps the gesture alive when it leaves the strip, while the
   click guard prevents a drag from accidentally opening a tab. */
(function(){
  const bar=document.getElementById('tabsBar');if(!bar)return;
  let down=null;
  const horizontal=()=>document.body.dataset.layoutOrientation!=='vertical';
  bar.addEventListener('pointerdown',e=>{
    if((e.button!==undefined&&e.button!==0)||!horizontal())return;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,sl:bar.scrollLeft};
    bar._dragged=false;bar._suppressClickUntil=0;
    /* Do not capture on a simple tap. Pointer capture retargets the following
       click to the nav, so delegated [data-act] handlers never see the tab. */
  });
  bar.addEventListener('pointermove',e=>{
    if(!down||e.pointerId!==down.id)return;
    const dx=e.clientX-down.x,dy=e.clientY-down.y;
    if(!bar._dragged&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)){
      bar._dragged=true;bar.classList.add('is-dragging');
      /* Capture only after a real drag; a tap must keep its button as the
         click target for the delegated navigation handlers. */
      try{bar.setPointerCapture(e.pointerId);}catch(_){}
    }
    if(!bar._dragged)return;
    e.preventDefault();
    bar.scrollLeft=down.sl-dx;
  });
  function endDrag(e){
    if(!down||(e.pointerId!==undefined&&e.pointerId!==down.id))return;
    const dragged=bar._dragged;
    down=null;bar.classList.remove('is-dragging');
    try{if(bar.hasPointerCapture&&bar.hasPointerCapture(e.pointerId))bar.releasePointerCapture(e.pointerId);}catch(_){}
    if(dragged){bar._suppressClickUntil=Date.now()+250;setTimeout(()=>{bar._dragged=false;},0);}
    else bar._dragged=false;
  }
  bar.addEventListener('pointerup',endDrag);
  bar.addEventListener('pointercancel',endDrag);
  bar.addEventListener('lostpointercapture',e=>{if(down&&e.pointerId===down.id){down=null;bar._dragged=false;bar.classList.remove('is-dragging');}});
  bar.addEventListener('click',e=>{
    if(bar._dragged||Date.now()<(bar._suppressClickUntil||0)){
      e.preventDefault();e.stopPropagation();bar._dragged=false;bar._suppressClickUntil=0;
    }
  },true);
})();
