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
function renderTabs(){
  $('#tabsBar').innerHTML=`<button type="button" class="tab" data-act="allTabsOpen" title="همه‌ی تب‌ها" aria-label="همه‌ی تب‌ها">${ic('dashboard','nav-icon nav-icon-all')}</button>`+TABS.map(t=>`<button type="button" class="tab ${t.id===CUR?'on':''}" data-act="tab" data-id="${esc(t.id)}">${IC[t.ic]?ic(t.ic,'nav-icon nav-icon-'+t.id):''}${t.n}</button>`).join('');
  renderSideNav();
  try{document.body.classList.toggle('sb-collapsed',!!(S&&S.shellCollapsed));}catch(e){}
}
function renderSideNav(){
  const sn=$('#sideNav'); if(!sn)return;
  sn.innerHTML=TABS.map(t=>`<button type="button" class="tab ${t.id===CUR?'on':''}" data-act="tab" data-id="${esc(t.id)}" title="${esc(t.n)}">${IC[t.ic]?ic(t.ic,'nav-icon nav-icon-'+t.id):''}<span class="lbl">${t.n}</span></button>`).join('');
}
/* E10: sidebar collapse (desktop, persisted) + drawer (mobile) */
document.addEventListener('click',function(e){
  const el=e.target.closest&&e.target.closest('[data-act]'); if(!el)return;
  const a=el.dataset.act;
  if(a==='sbCollapse'){S.shellCollapsed=!S.shellCollapsed;save();}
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

/* E14: drag-to-scroll on tabs bar (grab and slide to reveal hidden tabs) */
(function(){
  const bar=document.getElementById('tabsBar');if(!bar)return;
  let down=null;
  bar.addEventListener('pointerdown',e=>{down={x:e.clientX,sl:bar.scrollLeft};bar._dragged=false;});
  bar.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x;if(Math.abs(dx)>6){bar._dragged=true;bar.scrollLeft=down.sl-dx;}});
  bar.addEventListener('pointerup',()=>{setTimeout(()=>{down=null;},60);});
  bar.addEventListener('pointercancel',()=>{down=null;bar._dragged=false;});
  bar.addEventListener('click',e=>{if(bar._dragged){e.preventDefault();e.stopPropagation();bar._dragged=false;}},true);
})();
