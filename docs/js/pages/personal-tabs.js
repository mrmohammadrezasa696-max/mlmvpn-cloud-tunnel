/* Personal spaces: mood/wellness, mind dump, and fresh monthly tasks.
   These records live in the planner backup so JSON export/import keeps them. */
(function(){
  'use strict';

  const MOODS=[
    {value:'great',label:'عالی',icon:'sparkle'},
    {value:'good',label:'خوب',icon:'smile'},
    {value:'normal',label:'معمولی',icon:'meh'},
    {value:'tired',label:'خسته',icon:'moon'},
    {value:'sad',label:'ناراحت',icon:'cloud'},
    {value:'angry',label:'عصبی',icon:'zap'},
  ];
  const MIND_CATEGORIES=[
    {value:'ideas',label:'ایده‌ها'},
    {value:'thoughts',label:'افکار'},
    {value:'later',label:'کارهای بعداً'},
    {value:'notes',label:'یادداشت آزاد'},
  ];

  if(typeof UI!=='undefined')Object.assign(UI,{
    wellnessDate:TODAY,
    mindStatus:'unsorted',
    mindCategory:'all',
    mindDraftCategory:'ideas',
    mindEditing:null,
    freshMonthOffset:0,
    freshEditing:null,
  });

  /* A small additional icon keeps the water row close to the reference. */
  if(typeof IC!=='undefined'&&!IC.glass){
    IC.glass='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l-1.2 16.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 3Z"/><path d="M7 9h10"/><path d="M8 13h8"/></svg>';
  }
  if(typeof IC!=='undefined'&&!IC.copy){
    IC.copy='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  }

  function ptState(){
    if(typeof S==='undefined'||!S)return null;
    if(!S.wellness||typeof S.wellness!=='object'||Array.isArray(S.wellness))S.wellness={days:{}};
    if(!S.wellness.days||typeof S.wellness.days!=='object'||Array.isArray(S.wellness.days))S.wellness.days={};
    if(!S.mindDump||typeof S.mindDump!=='object'||Array.isArray(S.mindDump))S.mindDump={items:[]};
    if(!Array.isArray(S.mindDump.items))S.mindDump.items=[];
    if(!Array.isArray(S.freshTasks))S.freshTasks=[];
    return S;
  }
  /* Typing in a wellness field must not serialise the whole state on every
     keystroke. The write is scheduled instead, and a burst of keystrokes
     collapses into a single write. PlannerStore flushes the pending write
     when the page is hidden or closed, so nothing is lost. */
  function quietSave(){
    if(typeof S==='undefined'||!S)return;
    if(typeof PlannerStore!=='undefined'&&PlannerStore&&typeof PlannerStore.writeSoon==='function'){
      PlannerStore.writeSoon();
      return;
    }
    try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  }
  function id(prefix){return prefix+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
  function numberValue(value,fallback){
    if(value===null||value===undefined||String(value).trim()==='')return fallback;
    const normalized=String(value).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
    const n=Number(normalized);
    return Number.isFinite(n)?n:fallback;
  }
  function day(date,create){
    const s=ptState();if(!s)return {gratitude:['','','']};
    const days=s.wellness.days;
    if(!days[date]&&create)days[date]={};
    const d=days[date]||{};
    if(create){
      d.mood=typeof d.mood==='string'?d.mood:'';
      d.note=typeof d.note==='string'?d.note:'';
      d.water=Math.max(0,numberValue(d.water,0));
      d.waterGoal=Math.max(1,Math.min(30,numberValue(d.waterGoal,8)));
      d.sleepStart=typeof d.sleepStart==='string'?d.sleepStart:'';
      d.wakeUp=typeof d.wakeUp==='string'?d.wakeUp:'';
      if(!Array.isArray(d.gratitude))d.gratitude=[];
      d.gratitude=[0,1,2].map(i=>typeof d.gratitude[i]==='string'?d.gratitude[i]:'');
    }
    return d;
  }
  function hasWellness(d){
    if(!d)return false;
    return !!(d.mood||d.note||Number(d.water)>0||d.sleepStart||d.wakeUp||(Array.isArray(d.gratitude)&&d.gratitude.some(x=>String(x||'').trim())));
  }
  function moodLabel(value){const m=MOODS.find(x=>x.value===value);return m?m.label:'—';}
  function categoryLabel(value){const c=MIND_CATEGORIES.find(x=>x.value===value);return c?c.label:'مرتب‌نشده';}
  function minutes(value){
    const parts=String(value||'').split(':').map(Number);
    return parts.length===2&&parts.every(Number.isFinite)?parts[0]*60+parts[1]:null;
  }
  function sleepDuration(start,end){
    const a=minutes(start),b=minutes(end);if(a===null||b===null)return '—';
    let duration=b-a;if(duration<0)duration+=24*60;
    return faDur(duration);
  }
  function ptOpenModal(mid){const m=document.getElementById(mid);if(m)m.classList.add('open');}
  function ptCloseModal(mid){if(typeof closeModalById==='function')closeModalById(mid);else{const m=document.getElementById(mid);if(m)m.classList.remove('open');}}
  function goWellness(){if(typeof CUR!=='undefined')CUR='wellness';renderWellness();}
  function renderWellness(){
    const s=ptState();const root=document.getElementById('wellnessRoot');if(!s||!root)return;
    const date=(typeof UI!=='undefined'&&UI.wellnessDate)||TODAY;
    const d=day(date,false),water=Math.max(0,numberValue(d.water,0)),goal=Math.max(1,Math.min(30,numberValue(d.waterGoal,8)));
    const glasses=Math.max(goal,water,1);
    const gratitude=Array.isArray(d.gratitude)?d.gratitude:[];
    root.innerHTML=`
      <div class="pt-card pt-wellness-hero">
        <div class="pt-head">
          <div class="pt-title-group"><span class="pt-title-icon">${ic('smile')}</span><div><h2>حالم</h2><div class="pt-subtitle">${esc(jd(date))}</div></div></div>
          <div class="pt-head-actions">
            <button type="button" class="iconbtn" data-pt-act="wellnessToday" aria-label="بازگشت به امروز" title="بازگشت به امروز">${ic('chevR','sm')}</button>
            <button type="button" class="btn ghost sm" data-pt-act="wellnessHistory">${ic('history','sm')} تاریخچه</button>
          </div>
        </div>
        <div class="pt-section-heading"><h3>حال امروز</h3></div>
        <div class="pt-mood-grid" role="group" aria-label="انتخاب حال امروز">
          ${MOODS.map(m=>`<button type="button" class="pt-mood ${d.mood===m.value?'on':''}" data-pt-act="wellnessMood" data-value="${m.value}" aria-pressed="${d.mood===m.value?'true':'false'}"><span class="pt-mood-emoji pt-mood-icon tone-${m.value}" aria-hidden="true">${ic(m.icon)}</span><span>${m.label}</span></button>`).join('')}
        </div>
        <input class="pt-input pt-mood-note" type="text" data-pt-field="wellness.note" value="${esc(d.note||'')}" placeholder="یک جمله درباره‌ی حالت..." aria-label="یادداشت حال امروز">
      </div>
      <div class="pt-card">
        <div class="pt-section-heading"><h3>آب</h3><button type="button" class="btn ghost sm" data-pt-act="wellnessWaterGoal">هدف ${fa(goal)} لیوان</button></div>
        <div class="pt-water-row" role="group" aria-label="ثبت تعداد لیوان‌های آب">
          ${Array.from({length:glasses},(_,i)=>{const n=i+1,on=n<=water;return `<button type="button" class="pt-glass ${on?'on':''}" data-pt-act="wellnessWater" data-index="${n}" aria-label="ثبت ${fa(n)} لیوان" aria-pressed="${on?'true':'false'}" title="${on&&n===water?'برای کم‌کردن دوباره بزن':'ثبت '+fa(n)+' لیوان'}">${ic('glass')}</button>`;}).join('')}
        </div>
        <div class="pt-water-meta"><strong class="num">${fa(water)} از ${fa(goal)}</strong><span class="pt-hint">برای کم‌کردن، روی آخرین لیوان بزن.</span></div>
      </div>
      <div class="pt-card">
        <div class="pt-section-heading"><h3>خواب</h3><span class="pt-hint">ساعت‌ها را ثبت کن</span></div>
        <div class="pt-sleep-grid">
          <label class="pt-field"><span>خوابیدم</span><input type="time" data-pt-field="wellness.sleepStart" value="${esc(d.sleepStart||'')}" aria-label="ساعت خوابیدن"></label>
          <label class="pt-field"><span>بیدار شدم</span><input type="time" data-pt-field="wellness.wakeUp" value="${esc(d.wakeUp||'')}" aria-label="ساعت بیدار شدن"></label>
          <div class="pt-duration"><span>مدت</span><strong id="wellnessDuration">${sleepDuration(d.sleepStart,d.wakeUp)}</strong></div>
        </div>
      </div>
      <div class="pt-card">
        <div class="pt-section-heading"><h3>امروز شکرگزارم برای...</h3><span class="pt-hint">سه چیز کوچک هم کافیه</span></div>
        <div class="pt-gratitude-list">
          ${[0,1,2].map(i=>`<label class="pt-gratitude-row"><span class="pt-number">${fa(i+1)}</span><input class="pt-input" type="text" data-pt-field="wellness.gratitude" data-index="${i}" value="${esc(gratitude[i]||'')}" placeholder="چیزی که امروز بابت شکرگزاری" aria-label="شکرگزاری شماره ${fa(i+1)}"></label>`).join('')}
        </div>
      </div>`;
  }

  function renderWellnessHistory(){
    const s=ptState(),list=document.getElementById('wellnessHistoryList');if(!s||!list)return;
    const rows=Object.keys(s.wellness.days).filter(date=>hasWellness(s.wellness.days[date])).sort((a,b)=>String(b).localeCompare(String(a)));
    list.innerHTML=rows.length?rows.map(date=>{
      const d=s.wellness.days[date]||{};
      return `<article class="pt-history-row"><div><strong>${esc(jd(date))}</strong><div class="pt-hint">${esc(moodLabel(d.mood))} · آب ${fa(Number(d.water)||0)} لیوان${d.sleepStart||d.wakeUp?' · خواب '+esc(sleepDuration(d.sleepStart,d.wakeUp)):''}</div></div><button type="button" class="btn ghost sm" data-pt-act="wellnessOpenDate" data-date="${esc(date)}">بازکردن</button></article>`;
    }).join(''):'<div class="empty pt-empty">هنوز حال روزی ثبت نشده است.</div>';
  }

  function mindItems(){const s=ptState();return s&&Array.isArray(s.mindDump.items)?s.mindDump.items:[];}
  function mindFiltered(){
    const status=UI.mindStatus||'unsorted',category=UI.mindCategory||'all';
    return mindItems().slice().sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))).filter(item=>{
      if(status==='unsorted'&&(item.sorted||item.done))return false;
      if(status==='sorted'&&(!item.sorted||item.done))return false;
      if(status==='done'&&!item.done)return false;
      if(category!=='all'&&(item.category||'')!==category)return false;
      return true;
    });
  }
  function renderMindDump(){
    const s=ptState(),root=document.getElementById('mindRoot');if(!s||!root)return;
    const items=mindItems(),status=UI.mindStatus||'unsorted',category=UI.mindCategory||'all',rows=mindFiltered();
    const sorted=items.filter(i=>i.sorted&&!i.done).length,done=items.filter(i=>i.done).length;
    root.innerHTML=`
      <div class="pt-card pt-mind-hero">
        <div class="pt-title-group"><span class="pt-title-icon">${ic('bulb')}</span><div><h2>تخلیه‌ی ذهن</h2><p class="pt-subtitle">چیزی به ذهنت رسید؟ همین‌جا بنویس، بعداً مرتبش کن.</p></div></div>
        <form class="pt-mind-compose" data-pt-form="mind-add">
          <input id="mindAddInput" type="text" placeholder="چی به ذهنت رسید؟" autocomplete="off" aria-label="متن جدید تخلیه‌ی ذهن">
          <button class="btn" type="submit">${ic('plus','sm')} افزودن</button>
        </form>
        <div class="pt-category-filters" aria-label="دسته‌بندی کار جدید">
          ${MIND_CATEGORIES.map(c=>`<button type="button" class="pt-filter-chip ${UI.mindDraftCategory===c.value?'on':''}" data-pt-act="mindDraftCategory" data-value="${c.value}">${c.label}</button>`).join('')}
        </div>
        <div class="pt-mind-stats">
          <button type="button" class="pt-stat-card ${status==='sorted'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="sorted"><span class="pt-stat-mark">${ic('check','sm')}</span><strong class="num">${fa(sorted)}</strong><span>مرتب‌شده</span></button>
          <button type="button" class="pt-stat-card ${status==='done'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="done"><span class="pt-stat-mark">${ic('circle','sm')}</span><strong class="num">${fa(done)}</strong><span>انجام‌شده</span></button>
          <button type="button" class="pt-stat-card ${status==='all'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="all"><span class="pt-stat-mark">${ic('check','sm')}</span><strong class="num">${fa(items.length)}</strong><span>همه</span></button>
        </div>
        <div class="pt-status-filters" aria-label="فیلتر وضعیت">
          <button type="button" class="pt-filter-chip ${status==='unsorted'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="unsorted">مرتب‌نشده</button>
          <button type="button" class="pt-filter-chip ${status==='done'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="done">انجام‌شده <span class="num">${fa(done)}</span></button>
          <button type="button" class="pt-filter-chip ${status==='all'&&category==='all'?'on':''}" data-pt-act="mindStatus" data-value="all">همه <span class="num">${fa(items.length)}</span></button>
          ${MIND_CATEGORIES.map(c=>`<button type="button" class="pt-filter-chip ${category===c.value?'on':''}" data-pt-act="mindCategory" data-value="${c.value}">${c.label} <span class="num">${fa(items.filter(i=>i.category===c.value).length)}</span></button>`).join('')}
        </div>
        <div class="pt-mind-list">
          ${rows.length?rows.map(item=>`<article class="pt-mind-item ${item.done?'is-done':''}">
            <div class="pt-mind-item-main">
              <button type="button" class="pt-check ${item.done?'on':''}" data-pt-act="mindToggle" data-id="${esc(item.id)}" aria-label="${item.done?'بازگشت به انجام‌نشده':'علامت به‌عنوان انجام‌شده'}" aria-pressed="${item.done?'true':'false'}">${item.done?ic('check','sm'):''}</button>
              <div class="pt-mind-item-body"><div class="pt-mind-text">${esc(item.text)}</div><div class="pt-mind-meta"><span class="pt-category ${item.category?'':'is-unsorted'}">${esc(categoryLabel(item.category))}</span><span>${esc(jd(item.date||TODAY))}</span>${item.sorted&&!item.done?'<span>مرتب‌شده</span>':''}</div></div>
            </div>
            <div class="pt-item-actions">
              <button type="button" class="iconbtn" data-pt-act="mindEdit" data-id="${esc(item.id)}" aria-label="ویرایش" title="ویرایش">${ic('edit','sm')}</button>
              <button type="button" class="iconbtn" data-pt-act="mindDuplicate" data-id="${esc(item.id)}" aria-label="تکثیر" title="تکثیر">${ic('copy','sm')}</button>
              <button type="button" class="iconbtn pt-delete" data-pt-act="mindDelete" data-id="${esc(item.id)}" aria-label="حذف" title="حذف">${ic('trash','sm')}</button>
            </div>
          </article>`).join(''):'<div class="empty pt-empty">در این فیلتر چیزی نیست. یک فکر تازه بنویس یا فیلتر را تغییر بده.</div>'}
        </div>
        <div class="pt-hint pt-mind-help">دسته‌ی کار جدید را از ردیف بالا انتخاب کن؛ برای مرتب‌کردن، روی ویرایش بزن.</div>
      </div>`;
  }

  function currentMonthParts(){const j=jparts(parseISO(TODAY));return {y:j.y,m:j.m};}
  function monthKey(y,m){return String(y)+'-'+String(m).padStart(2,'0');}
  function shiftMonth(key,delta){
    const parts=String(key||'').split('-').map(Number),y=parts[0],m=parts[1];
    if(!Number.isFinite(y)||!Number.isFinite(m)||m<1||m>12)return monthKey(currentMonthParts().y,currentMonthParts().m);
    const total=y*12+(m-1)+delta;
    return monthKey(Math.floor(total/12),((total%12)+12)%12+1);
  }
  function viewedMonth(){return shiftMonth(monthKey(currentMonthParts().y,currentMonthParts().m),Number(UI.freshMonthOffset)||0);}
  function ptMonthLabel(key){const p=String(key||'').split('-').map(Number);return p[1]>=1&&p[1]<=12?JMONTHS[p[1]-1]+' '+fa(p[0]):'ماه نامعلوم';}
  function taskMonth(task){
    if(task&&typeof task.month==='string'&&/^\d{4}-\d{2}$/.test(task.month))return task.month;
    if(task&&task.date){try{const j=jparts(parseISO(task.date));return monthKey(j.y,j.m);}catch(e){}}
    return monthKey(currentMonthParts().y,currentMonthParts().m);
  }
  function monthOptions(selected){
    const current=currentMonthParts(),base=monthKey(current.y,current.m),values=[];
    for(let d=-12;d<=12;d++)values.push(shiftMonth(base,d));
    if(selected&&!values.includes(selected))values.push(selected);
    return values.map(key=>`<option value="${key}" ${key===selected?'selected':''}>${ptMonthLabel(key)}</option>`).join('');
  }
  function renderFreshTasks(){
    const s=ptState(),root=document.getElementById('freshRoot');if(!s||!root)return;
    const key=viewedMonth(),all=s.freshTasks,rows=all.filter(t=>taskMonth(t)===key).sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    const done=rows.filter(t=>t.done).length,total=rows.length,percent=total?Math.round(done/total*100):0;
    root.innerHTML=`
      <div class="pt-card pt-fresh-hero">
        <div class="pt-title-group"><span class="pt-title-icon">${ic('sparkle')}</span><div><h2>کارهای تازه‌ی ماه</h2><p class="pt-subtitle">کارهایی که تا حالا نکرده‌ای و می‌خواهی امتحان کنی.</p></div></div>
        <div class="pt-month-nav">
          <button type="button" class="iconbtn" data-pt-act="freshPrev" aria-label="ماه قبل" title="ماه قبل">${ic('chevR','sm')}</button>
          <button type="button" class="pt-month-label" data-pt-act="freshCurrent" title="بازگشت به ماه جاری"><strong>${ptMonthLabel(key)}</strong><span>${Number(UI.freshMonthOffset)===0?'این ماه':'بازگشت به این ماه'}</span></button>
          <button type="button" class="iconbtn" data-pt-act="freshNext" aria-label="ماه بعد" title="ماه بعد">${ic('chevL','sm')}</button>
        </div>
        <div class="pt-fresh-stats">
          <div class="pt-fresh-stat pt-fresh-main"><span>این ماه</span><strong class="num">${fa(done)} / ${fa(total)}</strong><small>انجام‌شده از کل</small></div>
          <div class="pt-fresh-stat"><span>انجام‌شده</span><strong class="num">${fa(percent)}٪</strong><small>پیشرفت ماه</small></div>
          <div class="pt-fresh-stat"><span>جمع کل</span><strong class="num">${fa(all.length)}</strong><small>کار تازه ثبت‌شده</small></div>
        </div>
        <div class="pt-progress" role="progressbar" aria-label="پیشرفت کارهای این ماه" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
        <form class="pt-fresh-compose" data-pt-form="fresh-add">
          <input id="freshAddInput" type="text" placeholder="مثلاً یک غذای تازه امتحان کنم" autocomplete="off" aria-label="عنوان کار تازه‌ی ماه">
          <button class="btn" type="submit" aria-label="افزودن کار تازه">${ic('plus')}</button>
        </form>
        <div class="pt-fresh-list">
          ${rows.length?rows.map(task=>`<article class="pt-fresh-task ${task.done?'is-done':''}">
            <div class="pt-fresh-task-main"><button type="button" class="pt-check ${task.done?'on':''}" data-pt-act="freshToggle" data-id="${esc(task.id)}" aria-label="${task.done?'بازگشت به انجام‌نشده':'علامت به‌عنوان انجام‌شده'}" aria-pressed="${task.done?'true':'false'}">${task.done?ic('check','sm'):''}</button><div><div class="pt-fresh-title">${esc(task.title)}</div><div class="pt-hint">${ptMonthLabel(taskMonth(task))}${task.done?' · انجام‌شده':''}</div></div></div>
            <div class="pt-item-actions">
              <button type="button" class="iconbtn" data-pt-act="freshEdit" data-id="${esc(task.id)}" aria-label="ویرایش" title="ویرایش">${ic('edit','sm')}</button>
              <button type="button" class="iconbtn" data-pt-act="freshMove" data-id="${esc(task.id)}" aria-label="انتقال به ماه بعد" title="انتقال به ماه بعد">${ic('arrowLeft','sm')}</button>
              <button type="button" class="iconbtn pt-delete" data-pt-act="freshDelete" data-id="${esc(task.id)}" aria-label="حذف" title="حذف">${ic('x','sm')}</button>
            </div>
          </article>`).join(''):'<div class="empty pt-empty">هنوز کار تازه‌ای برای این ماه اضافه نشده است.</div>'}
        </div>
      </div>`;
  }

  function findMind(idValue){return mindItems().find(i=>String(i.id)===String(idValue));}
  function findFresh(idValue){const s=ptState();return s?s.freshTasks.find(t=>String(t.id)===String(idValue)):null;}
  function editMind(idValue){
    const item=findMind(idValue);if(!item)return;
    UI.mindEditing=String(item.id);
    const text=document.getElementById('mindEditText'),cat=document.getElementById('mindEditCategory'),done=document.getElementById('mindEditDone');
    if(text)text.value=item.text||'';if(cat)cat.value=item.category||'';if(done)done.checked=!!item.done;
    ptOpenModal('mindEditModal');setTimeout(()=>{if(text)text.focus();},60);
  }
  function editFresh(idValue){
    const item=findFresh(idValue);if(!item)return;
    UI.freshEditing=String(item.id);
    const title=document.getElementById('freshEditTitle'),month=document.getElementById('freshEditMonth');
    if(title)title.value=item.title||'';if(month)month.innerHTML=monthOptions(taskMonth(item));
    ptOpenModal('freshEditModal');setTimeout(()=>{if(title)title.focus();},60);
  }
  function updateField(target){
    const field=target.dataset.ptField;if(!field||typeof S==='undefined'||!S)return false;
    if(field==='wellness.note'){day(UI.wellnessDate||TODAY,true).note=target.value;quietSave();return true;}
    if(field==='wellness.gratitude'){const d=day(UI.wellnessDate||TODAY,true),i=Number(target.dataset.index);if(i>=0&&i<3){d.gratitude[i]=target.value;quietSave();return true;}}
    if(field==='wellness.sleepStart'||field==='wellness.wakeUp'){
      const d=day(UI.wellnessDate||TODAY,true);if(field==='wellness.sleepStart')d.sleepStart=target.value;else d.wakeUp=target.value;quietSave();
      const out=document.getElementById('wellnessDuration');if(out)out.textContent=sleepDuration(d.sleepStart,d.wakeUp);return true;
    }
    return false;
  }

  document.addEventListener('input',e=>{if(e.target&&e.target.dataset)updateField(e.target);});
  document.addEventListener('change',e=>{
    if(!e.target||!e.target.dataset)return;
    updateField(e.target);
    const field=e.target.dataset.ptField;
    if(field==='wellness.sleepStart'||field==='wellness.wakeUp')renderWellness();
  });
  document.addEventListener('submit',e=>{
    const form=e.target&&e.target.closest?e.target.closest('[data-pt-form]'):null;if(!form)return;
    e.preventDefault();const kind=form.dataset.ptForm,s=ptState();if(!s)return;
    if(kind==='mind-add'){
      const input=form.querySelector('input'),text=input?input.value.trim():'';if(!text){toast('اول یک فکر بنویس');return;}
      s.mindDump.items.push({id:id('mind-'),text,category:UI.mindDraftCategory||'',sorted:false,done:false,date:TODAY,createdAt:new Date().toISOString()});
      UI.mindStatus='unsorted';UI.mindCategory='all';if(input)input.value='';save();toast('به تخلیه‌ی ذهن اضافه شد');
    }else if(kind==='fresh-add'){
      const input=form.querySelector('input'),title=input?input.value.trim():'';if(!title){toast('اول عنوان کار را بنویس');return;}
      s.freshTasks.push({id:id('fresh-'),title,month:viewedMonth(),done:false,createdAt:new Date().toISOString()});
      if(input)input.value='';save();toast('کار تازه به این ماه اضافه شد');
    }else if(kind==='mind-edit'){
      const item=findMind(UI.mindEditing);if(!item)return;
      const text=document.getElementById('mindEditText'),cat=document.getElementById('mindEditCategory'),done=document.getElementById('mindEditDone');
      const value=text?text.value.trim():'';if(!value){toast('متن نمی‌تواند خالی باشد');return;}
      item.text=value;item.category=cat?cat.value:'';item.sorted=!!item.category||!!item.done;item.done=done?done.checked:false;item.doneAt=item.done?(item.doneAt||new Date().toISOString()):null;
      UI.mindEditing=null;UI.mindStatus='all';UI.mindCategory='all';ptCloseModal('mindEditModal');save();toast('تغییرات ذخیره شد');
    }else if(kind==='fresh-edit'){
      const item=findFresh(UI.freshEditing);if(!item)return;
      const title=document.getElementById('freshEditTitle'),month=document.getElementById('freshEditMonth');
      const value=title?title.value.trim():'';if(!value){toast('عنوان نمی‌تواند خالی باشد');return;}
      const nextMonth=month?month.value:taskMonth(item);if(nextMonth!==taskMonth(item)){item.done=false;item.doneAt=null;}
      item.title=value;item.month=nextMonth;UI.freshEditing=null;ptCloseModal('freshEditModal');save();toast('تغییرات ذخیره شد');
    }
  });

  document.addEventListener('click',async e=>{
    const el=e.target&&e.target.closest?e.target.closest('[data-pt-act]'):null;if(!el)return;
    const act=el.dataset.ptAct,s=ptState();if(!s)return;
    try{
      if(act==='wellnessMood'){day(UI.wellnessDate||TODAY,true).mood=el.dataset.value;save();}
      else if(act==='wellnessToday'){UI.wellnessDate=TODAY;goWellness();}
      else if(act==='wellnessHistory'){renderWellnessHistory();ptOpenModal('wellnessHistoryModal');}
      else if(act==='wellnessOpenDate'){UI.wellnessDate=el.dataset.date||TODAY;ptCloseModal('wellnessHistoryModal');goWellness();}
      else if(act==='wellnessWater'){
        const d=day(UI.wellnessDate||TODAY,true),n=Math.max(1,numberValue(el.dataset.index,1)),current=Math.max(0,numberValue(d.water,0));
        d.water=current===n?n-1:n;save();
      }else if(act==='wellnessWaterGoal'){
        const d=day(UI.wellnessDate||TODAY,true),value=await askPrompt('هدف روزانه‌ی آب را بر حسب لیوان وارد کن:',d.waterGoal||8);if(value===null)return;
        const goal=Math.round(numberValue(value,0));if(goal<1||goal>30){toast('هدف باید بین ۱ تا ۳۰ لیوان باشد');return;}d.waterGoal=goal;save();
      }else if(act==='mindStatus'){UI.mindStatus=el.dataset.value||'all';UI.mindCategory='all';renderMindDump();}
      else if(act==='mindDraftCategory'){UI.mindDraftCategory=el.dataset.value;document.querySelectorAll('[data-pt-act="mindDraftCategory"]').forEach(b=>b.classList.toggle('on',b.dataset.value===UI.mindDraftCategory));}
      else if(act==='mindCategory'){const value=el.dataset.value;UI.mindCategory=UI.mindCategory===value?'all':value;UI.mindStatus='all';renderMindDump();}
      else if(act==='mindToggle'){const item=findMind(el.dataset.id);if(item){item.done=!item.done;item.sorted=item.sorted||item.done;item.doneAt=item.done?new Date().toISOString():null;save();}}
      else if(act==='mindEdit')editMind(el.dataset.id);
      else if(act==='mindDuplicate'){const item=findMind(el.dataset.id);if(item){s.mindDump.items.push({...item,id:id('mind-'),done:false,doneAt:null,date:TODAY,createdAt:new Date().toISOString()});save();toast('تکثیر شد');}}
      else if(act==='mindDelete'){const item=findMind(el.dataset.id);if(item&&await askConfirm('این فکر یا یادداشت حذف بشه؟')){s.mindDump.items=s.mindDump.items.filter(i=>String(i.id)!==String(item.id));save();}}
      else if(act==='freshPrev'){UI.freshMonthOffset=(Number(UI.freshMonthOffset)||0)-1;renderFreshTasks();}
      else if(act==='freshNext'){UI.freshMonthOffset=(Number(UI.freshMonthOffset)||0)+1;renderFreshTasks();}
      else if(act==='freshCurrent'){UI.freshMonthOffset=0;renderFreshTasks();}
      else if(act==='freshToggle'){const item=findFresh(el.dataset.id);if(item){item.done=!item.done;item.doneAt=item.done?new Date().toISOString():null;save();}}
      else if(act==='freshEdit')editFresh(el.dataset.id);
      else if(act==='freshMove'){const item=findFresh(el.dataset.id);if(item){item.month=shiftMonth(taskMonth(item),1);item.done=false;item.doneAt=null;save();toast('به ماه بعد منتقل شد');}}
      else if(act==='freshDelete'){const item=findFresh(el.dataset.id);if(item&&await askConfirm('این کار تازه حذف بشه؟')){s.freshTasks=s.freshTasks.filter(t=>String(t.id)!==String(item.id));save();}}
    }catch(err){console.error(err);toast('انجام نشد؛ دوباره تلاش کن');}
  });

  window.renderWellness=renderWellness;
  window.renderMindDump=renderMindDump;
  window.renderFreshTasks=renderFreshTasks;
  window.PersonalTabs={renderWellness,renderMindDump,renderFreshTasks,renderWellnessHistory};
})();
