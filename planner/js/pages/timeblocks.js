/* Synchronized time blocks.
   A block is deliberately not a second data model: it is an ordinary task in
   S.tasks with a valid start/end pair.  Today, Week, Month, History, the
   legacy timetable preview, reminders, XP and JSON backups therefore all see
   the same record. */
const TB_DEFAULT_TIMELINE={workDays:[0,1,2,3,4],nightStart:'22:00',nightEnd:'06:00'};
let TBEDIT={id:null,date:null};

if(typeof UI!=='undefined')Object.assign(UI,{
  todayView:UI.todayView||'timeline',
  todayScheduleView:UI.todayScheduleView||'day',
  tbShowNight:!!UI.tbShowNight,
});

function tbTimelineState(){
  if(!S.timeline||typeof S.timeline!=='object'||Array.isArray(S.timeline))S.timeline=JSON.parse(JSON.stringify(TB_DEFAULT_TIMELINE));
  const src=S.timeline;
  if(!Array.isArray(src.workDays))src.workDays=[...TB_DEFAULT_TIMELINE.workDays];
  src.workDays=[...new Set(src.workDays.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))];
  if(!/^\d{2}:\d{2}$/.test(src.nightStart||''))src.nightStart=TB_DEFAULT_TIMELINE.nightStart;
  if(!/^\d{2}:\d{2}$/.test(src.nightEnd||''))src.nightEnd=TB_DEFAULT_TIMELINE.nightEnd;
  return src;
}
function tbTimeMinutes(value){
  const normalized=String(value||'').trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const m=normalized.match(/^(\d{1,2}):(\d{2})$/);
  if(!m)return null;
  const h=+m[1],min=+m[2];
  return h>=0&&h<=23&&min>=0&&min<=59?h*60+min:null;
}
function tbTimeText(minutes){
  minutes=((Math.round(minutes)%1440)+1440)%1440;
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function tbIsTimed(t){
  if(!t)return false;
  const a=tbTimeMinutes(t.start),b=tbTimeMinutes(t.end);
  return a!==null&&b!==null&&b>a;
}
function tbDuration(t){
  if(!t)return 60;
  if(tbIsTimed(t))return tbTimeMinutes(t.end)-tbTimeMinutes(t.start);
  return Math.max(5,Number(t.min)||60);
}
function tbSyncTaskDuration(t){
  if(t&&tbIsTimed(t))t.min=tbTimeMinutes(t.end)-tbTimeMinutes(t.start);
  return t;
}
function tbTaskTime(t){return tbIsTimed(t)?fa(t.start)+'–'+fa(t.end):'';}
function tbTaskLabel(t){const time=tbTaskTime(t);return time?t.t+' · '+time:t.t;}
function tbTaskColor(t){try{return catOf(t.cat).c||'#7a6ff0';}catch(e){return '#7a6ff0';}}
function tbWeekOffset(date){
  const a=parseISO(weekStart(date)),b=parseISO(weekStart(TODAY));
  return Math.round((a-b)/604800000);
}
function tbSelectDate(date,dayOnly){
  if(!date)return SEL;
  SEL=date;
  UI.weekOff=tbWeekOffset(date);
  if(dayOnly)UI.todayScheduleView='day';
  return SEL;
}
function tbShiftDate(direction){
  if(UI.todayView==='timeline'&&UI.todayScheduleView==='week'){
    UI.weekOff=(UI.weekOff||0)+direction;
    SEL=addDays(SEL,direction*7);
  }else{
    SEL=addDays(SEL,direction);
    UI.weekOff=tbWeekOffset(SEL);
  }
  return SEL;
}
function tbOccursOn(t,date){
  if(!t||t.universityKind)return false;
  if(t.rep==='روزانه')return true;
  if(t.rep==='هفتگی'){
    const days=Array.isArray(t.days)&&t.days.length?t.days:(t.day!=null&&t.day>=0?[t.day]:[]);
    return (!t.week||t.week===weekStart(date))&&days.includes(wIdxOf(date));
  }
  /* One-off tasks belong to their actual date, not to every later day on
     which the legacy Today list shows them as overdue. */
  if(t.rep==='موقت'||t.date)return t.date===date||(t.done&&t.doneDate===date);
  return false;
}
function tbParseClassTime(value){
  const text=String(value||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const m=text.match(/(\d{1,2}):(\d{2})\s*(?:-|–|—|تا)\s*(\d{1,2}):(\d{2})/);
  if(!m)return null;
  const start=(+m[1])*60 + +m[2],end=(+m[3])*60 + +m[4];
  if(start<0||start>1439||end<0||end>1439||end<=start)return null;
  return{start,end};
}
function tbBlocksOnDate(date){
  const blocks=[];
  S.tasks.filter(t=>!t.universityKind&&tbIsTimed(t)&&tbOccursOn(t,date)).forEach(t=>{
    const a=tbTimeMinutes(t.start),b=tbTimeMinutes(t.end);
    blocks.push({key:'task:'+t.id,id:t.id,task:t,title:t.t,date,start:a,end:b,color:tbTaskColor(t),done:taskDoneOn(t,date),kind:'task'});
  });
  if(typeof universityClassesOnDate==='function'){
    universityClassesOnDate(date).forEach(c=>{
      const time=tbParseClassTime(c.time);if(!time)return;
      blocks.push({key:'class:'+date+':'+c.index,id:'class:'+date+':'+c.index,classItem:c,day:wIdxOf(date),index:c.index,title:c.label,date,start:time.start,end:time.end,color:c.color||'#a5b4fc',done:false,kind:'class'});
    });
  }
  return blocks.sort((a,b)=>a.start-b.start||a.end-b.end||String(a.title).localeCompare(String(b.title),'fa'));
}
function tbRange(){
  const st=tbTimelineState();
  const nightStart=tbTimeMinutes(st.nightStart),nightEnd=tbTimeMinutes(st.nightEnd);
  if(UI.tbShowNight||nightStart===null||nightEnd===null||nightStart<=nightEnd)return{start:0,end:1440,collapsed:false};
  return{start:nightEnd,end:nightStart,collapsed:true};
}
function tbLayout(blocks){
  const result={};let cluster=[],clusterEnd=-1;
  const flush=()=>{
    if(!cluster.length)return;
    const ends=[];
    cluster.forEach(b=>{
      let lane=ends.findIndex(end=>end<=b.start);
      if(lane<0){lane=ends.length;ends.push(b.end);}else ends[lane]=b.end;
      result[b.key]={lane,count:0};
    });
    const count=Math.max(1,ends.length);
    cluster.forEach(b=>{result[b.key].count=count;});
    cluster=[];clusterEnd=-1;
  };
  blocks.forEach(b=>{
    if(cluster.length&&b.start<clusterEnd){cluster.push(b);clusterEnd=Math.max(clusterEnd,b.end);}
    else{flush();cluster=[b];clusterEnd=b.end;}
  });
  flush();
  return result;
}
function tbBlockHtml(b,layout,range,hourHeight){
  const start=Math.max(b.start,range.start),end=Math.min(b.end,range.end);
  if(end<=start)return'';
  const top=(start-range.start)/60*hourHeight;
  const height=Math.max(24,(end-start)/60*hourHeight-2);
  const lane=layout[b.key]||{lane:0,count:1};
  const color=String(b.color||'#7a6ff0');
  const isClass=b.kind==='class';
  const sizeClass=height<40?'tb-block-tiny':height<56?'tb-block-short':'';
  const action=isClass?'editClass':'editBlock';
  const check=isClass?'<span class="tb-block-check uni" aria-hidden="true">'+ic('gradCap','sm')+'</span>':`<button type="button" class="tb-block-check ${b.done?'on':''}" data-tb-act="toggleBlock" data-id="${esc(b.id)}" data-date="${esc(b.date)}" aria-label="${b.done?'بازگرداندن':'انجام شد'} ${esc(b.title)}" aria-pressed="${b.done?'true':'false'}">${b.done?ic('check','sm'):''}</button>`;
  return `<div class="tb-block ${b.done?'done':''} ${sizeClass}" tabindex="0" role="button" data-tb-act="${action}" data-id="${esc(b.id)}" data-date="${esc(b.date)}" ${isClass?`data-day="${b.day}" data-index="${b.index}"`:''} style="top:${top}px;height:${height}px;inset-inline-start:${lane.lane*100/lane.count}%;width:${100/lane.count}%;--tb-color:${esc(color)}" title="${esc(b.title+' · '+tbTimeText(b.start)+'–'+tbTimeText(b.end))}">
    <div class="tb-block-card">${check}<div class="tb-block-copy"><span class="tb-block-title">${esc(b.title)}</span><span class="tb-block-time num">${fa(tbTimeText(b.start))}–${fa(tbTimeText(b.end))}</span>${height>48?`<span class="tb-block-cat">${esc(isClass?'کلاس دانشگاه':(b.task.sub||catOf(b.task.cat).n))}</span>`:''}</div></div>
  </div>`;
}
function tbOutsideHtml(blocks,range){
  const outside=blocks.filter(b=>b.start<range.start||b.end>range.end);
  if(!outside.length)return'';
  return `<div class="tb-outside"><span class="hint">${ic('moon','sm')} بلاک‌های ساعت شب (${fa(outside.length)})</span><div class="tb-outside-list">${outside.map(b=>`<button type="button" class="tb-outside-item" data-tb-act="${b.kind==='class'?'editClass':'editBlock'}" data-id="${esc(b.id)}" data-date="${esc(b.date)}" ${b.kind==='class'?`data-day="${b.day}" data-index="${b.index}"`:''} style="--tb-color:${esc(b.color)}"><span class="dotc"></span><span>${esc(b.title)}</span><span class="num">${fa(tbTimeText(b.start))}–${fa(tbTimeText(b.end))}</span></button>`).join('')}</div></div>`;
}
function tbBoardHtml(dates,options){
  options=options||{};
  dates=(dates||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d));
  if(!dates.length)return'<div class="empty">تاریخ معتبری برای تایم‌لاین نیست</div>';
  const compact=!!options.compact,hourHeight=compact?44:60,range=tbRange();
  const hours=[];
  for(let m=range.start;m<range.end;m+=60)hours.push({start:m,end:Math.min(m+60,range.end)});
  const allBlocks=dates.map(d=>({date:d,blocks:tbBlocksOnDate(d)}));
  const isEmpty=!allBlocks.some(x=>x.blocks.length);
  const layouts=allBlocks.map(x=>tbLayout(x.blocks));
  const grid=`58px repeat(${dates.length},minmax(0,1fr))`;
  const head=`<div class="tb-board-head" style="grid-template-columns:${grid}"><div class="tb-time-head">برنامه</div>${dates.map(d=>`<button type="button" class="tb-day-head ${d===TODAY?'today':''} ${d===SEL?'selected':''} ${!tbTimelineState().workDays.includes(wIdxOf(d))?'off-day':''}" data-tb-act="selectDate" data-date="${esc(d)}" title="${esc(jd(d))}"><span>${esc(jwd(d).slice(0,2))}</span><strong class="num">${fa(jparts(parseISO(d)).d)}</strong><small class="num">${esc(JMONTHS[jparts(parseISO(d)).m-1])}</small></button>`).join('')}</div>`;
  const axis=`<div class="tb-time-axis">${hours.map(h=>`<div class="tb-hour-label num" style="height:${(h.end-h.start)/60*hourHeight}px">${fa(tbTimeText(h.start))}</div>`).join('')}</div>`;
  const columns=allBlocks.map((x,di)=>{
    const d=x.date,blocks=x.blocks,layout=layouts[di];
    const total=(range.end-range.start)/60*hourHeight;
    const now=new Date(),nowMin=now.getHours()*60+now.getMinutes();
    const nowLine=d===TODAY&&nowMin>=range.start&&nowMin<range.end?`<div class="tb-current-line" style="top:${(nowMin-range.start)/60*hourHeight}px"><span class="num">${fa(nowTimeStr())}</span></div>`:'';
    return `<div class="tb-day-column ${d===TODAY?'today':''}" data-date="${esc(d)}" style="height:${total}px">${hours.map(h=>`<div class="tb-hour-slot" tabindex="0" role="button" data-tb-act="newAt" data-date="${esc(d)}" data-minute="${h.start}" style="height:${(h.end-h.start)/60*hourHeight}px" title="افزودن بلاک در ${esc(tbTimeText(h.start))}"></div>`).join('')}${blocks.map(b=>tbBlockHtml(b,layout,range,hourHeight)).join('')}${nowLine}</div>`;
  }).join('');
  const body=`<div class="tb-board-body" style="grid-template-columns:${grid};--tb-hour-h:${hourHeight}px">${axis}${columns}</div>`;
  const outside=allBlocks.flatMap(x=>x.blocks).filter(b=>b.start<range.start||b.end>range.end);
  const nightButton=`<button type="button" class="tb-night-toggle" data-tb-act="toggleNight" aria-expanded="${UI.tbShowNight?'true':'false'}">${ic('moon','sm')} ساعت‌های شب (${fa(stTime(tbTimelineState().nightStart))} تا ${fa(stTime(tbTimelineState().nightEnd))}) <span>${UI.tbShowNight?'جمع‌کردن':'نمایش'}</span></button>`;
  function stTime(v){return tbTimeText(tbTimeMinutes(v)||0);}
  return `<div class="tb-board-wrap ${compact?'tb-compact':''} ${isEmpty?'tb-is-empty':''}">${nightButton}<div class="tb-board-scroll"><div class="tb-board ${dates.length===1?'tb-day':'tb-week'}">${head}${body}</div></div>${tbOutsideHtml(outside,range)}${isEmpty?'<div class="tb-board-empty"><span class="tb-empty-title">برای این بازه برنامه‌ای ثبت نشده است</span><span class="tb-empty-hint">می‌توانی یک بلاک تازه اضافه کنی یا ساعت‌های شب را نمایش بدهی.</span><button type="button" class="btn sm tb-empty-action" data-tb-act="newBlock">＋ بلاک تازه</button></div>':''}</div>`;
}
function tbSummaryHtml(dates){
  const map=new Map();let total=0,doneTotal=0;
  dates.forEach(d=>tbBlocksOnDate(d).forEach(b=>{
    const key=b.kind==='class'?'university':b.task.cat;
    const label=b.kind==='class'?'دانشگاه':catOf(b.task.cat).n;
    const color=b.kind==='class'?b.color:tbTaskColor(b.task);
    if(!map.has(key))map.set(key,{key,label,color,planned:0,done:0});
    const row=map.get(key),duration=b.end-b.start;
    row.planned+=duration;if(b.done)row.done+=duration;
    total+=duration;if(b.done)doneTotal+=duration;
  }));
  const rows=[...map.values()].sort((a,b)=>b.planned-a.planned);
  if(!rows.length)return '<div class="tb-summary-empty">هنوز برنامه‌ای برای این بازه ثبت نشده است.</div>';
  return `<div class="tb-plan-head"><span>برنامه‌ی ${dates.length===1?'روز':'هفته'}: <b class="num">${fmtHM(total)}</b></span><span>انجام‌شده: <b class="num">${fmtHM(doneTotal)}</b></span></div><div class="tb-cat-bar" aria-hidden="true">${rows.map(r=>`<i style="width:${r.planned/total*100}%;background:${esc(r.color)}" title="${esc(r.label)}"></i>`).join('')}</div><div class="tb-cat-rows">${rows.map(r=>`<div class="tb-cat-row"><span class="dotc" style="background:${esc(r.color)}"></span><span>${esc(r.label)}</span><span class="num">${fmtHM(r.done)} از ${fmtHM(r.planned)}</span></div>`).join('')}</div>`;
}
function tbUnscheduledHtml(dates){
  const rows=[];
  dates.forEach(d=>S.tasks.filter(t=>!t.universityKind&&!tbIsTimed(t)&&tbOccursOn(t,d)).forEach(t=>rows.push({d,t})));
  if(!rows.length)return '<div class="tb-unscheduled-empty">کاری بدون ساعت در این بازه ثبت نشده است.</div>';
  return `<div class="tb-unscheduled-head"><span>کارهای بدون ساعت</span><span class="hint">برای زمان‌بندی روی کار بزن</span></div><div class="tb-unscheduled-list">${rows.slice(0,18).map(x=>`<button type="button" class="tb-unscheduled-item" data-tb-act="editBlock" data-id="${esc(x.t.id)}" data-date="${esc(x.d)}"><span class="dotc" style="background:${esc(tbTaskColor(x.t))}"></span><span>${esc(x.t.t)}</span><small class="num">${esc(jd(x.d))}</small><span class="chip">زمان‌گذاری</span></button>`).join('')}</div>`;
}
function renderTodayTimeline(){
  const panel=$('#todayTimelinePanel');if(!panel)return;
  const mode=UI.todayView==='list'?'list':'timeline',isTimeline=mode==='timeline';
  panel.hidden=!isTimeline;panel.style.display=isTimeline?'block':'none';
  const listSection=$('#todayListSection');if(listSection){listSection.hidden=isTimeline;listSection.style.display=isTimeline?'none':'block';}
  document.querySelectorAll('[data-tb-act="mode"]').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  if(!isTimeline)return;
  const week=UI.todayScheduleView==='week';
  document.querySelectorAll('[data-tb-act="scheduleView"]').forEach(b=>{const on=b.dataset.view===(week?'week':'day');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  const ws=addDays(weekStart(TODAY),(UI.weekOff||0)*7);
  const dates=week?Array.from({length:7},(_,i)=>addDays(ws,i)):[SEL];
  const target=$('#todayTimeline');if(target)target.innerHTML=tbBoardHtml(dates,{compact:false});
  const summary=$('#todayCategorySummary');
  if(summary){
    const hasBlocks=dates.some(d=>tbBlocksOnDate(d).length>0);
    summary.innerHTML=tbSummaryHtml(dates);
    summary.hidden=!hasBlocks;
  }
  const unscheduled=$('#todayUnscheduled');if(unscheduled)unscheduled.innerHTML=tbUnscheduledHtml(dates);
  const title=$('#todayTimelineTitle');if(title)title.textContent=week?'تایم‌لاین هفته':'تایم‌لاین روز';
  const pill=$('#dayPill');if(pill)pill.innerHTML=week?`<span class="ic sm">${IC.calRange||IC.cal}</span> <span class="num">${jd(ws)} تا ${jd(addDays(ws,6))}</span>`:`<span class="ic sm">${IC.calCheck}</span> <span class="num">${jd(SEL)}</span>${SEL===TODAY?' <span class="chip urgent">امروز</span>':''}`;
}
function renderTableTimeline(){
  const target=$('#tableTimelineWrap');if(!target)return;
  const ws=addDays(weekStart(TODAY),(UI.weekOff||0)*7),dates=Array.from({length:7},(_,i)=>addDays(ws,i));
  target.innerHTML=`<div class="tb-sync-head"><div><b>تایم‌لاین هماهنگ</b><span class="hint num">${jd(ws)} تا ${jd(addDays(ws,6))}</span></div><button type="button" class="btn ghost sm" data-tb-act="tableToday">بازکردن در امروز</button></div>${tbBoardHtml(dates,{compact:true})}`;
}

function tbOpenModal(id){const m=document.getElementById(id);if(m)m.classList.add('open');if(window.syncPolishUI)window.syncPolishUI();}
function tbSetValue(selector,value){const el=$(selector);if(!el)return;if(el.matches('input,textarea,select'))el.value=value==null?'':value;else el.textContent=value==null?'':value;}
function tbDefaultCategory(){const cats=effCats();return cats.some(c=>c.id==='study')?'study':((cats[0]||{}).id||'study');}
function tbRenderDays(selected){
  const wrap=$('#tbDays');if(!wrap)return;
  const values=Array.isArray(selected)?selected:[wIdxOf(TBEDIT.date||SEL||TODAY)];
  wrap.innerHTML=JDAYS.map((name,i)=>`<label class="tb-day-check ${values.includes(i)?'on':''}"><input type="checkbox" value="${i}" ${values.includes(i)?'checked':''}><span>${esc(name)}</span></label>`).join('');
}
function tbRenderCategories(catId,sub){
  const cats=effCats(),selected=cats.some(c=>c.id===catId)?catId:tbDefaultCategory();
  tbSetValue('#tbCat',selected);
  const chips=$('#tbCatChips');if(chips)chips.innerHTML=cats.map(c=>`<button type="button" class="tb-cat-chip ${c.id===selected?'on':''}" data-tb-act="category" data-cat="${esc(c.id)}" style="--tb-cat-color:${esc(c.c)}" aria-pressed="${c.id===selected?'true':'false'}"><span class="dotc" style="background:${esc(c.c)}"></span>${esc(c.n)}</button>`).join('');
  const cat=cats.find(c=>c.id===selected)||catOf(selected),subWrap=$('#tbSubWrap'),subSelect=$('#tbSub');
  if(subWrap)subWrap.hidden=!cat.subs.length;
  if(subSelect){subSelect.innerHTML='<option value="">—</option>'+cat.subs.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');ensureSelectValue(subSelect,sub||'','—');}
}
function tbUpdateDurationHint(){
  const a=tbTimeMinutes($('#tbStart')&&$('#tbStart').value),b=tbTimeMinutes($('#tbEnd')&&$('#tbEnd').value),hint=$('#tbDurationHint');
  if(!hint)return;
  if(a===null||b===null)hint.textContent='ساعت شروع و پایان را انتخاب کن.';
  else if(b<=a)hint.textContent='ساعت پایان باید بعد از ساعت شروع باشد.';
  else hint.textContent=faDur(b-a)+' · همین مدت در آمار و فهرست کار ثبت می‌شود.';
}
function tbOpenEditor(id,options){
  options=options||{};
  const task=id?S.tasks.find(t=>String(t.id)===String(id)):null;
  TBEDIT={id:task?String(task.id):null,date:options.date||(task&&task.date)||SEL||TODAY};
  const date=TBEDIT.date;
  tbSetValue('#tbModalTitle',task?'ویرایش بلاک':'بلاک تازه');
  tbSetValue('#tbTitle',task?task.t:'');
  tbSetValue('#tbDate',date);
  tbSetValue('#tbDateLabel',jd(date));
  const start=options.start!=null?tbTimeText(options.start):(task&&task.start)||'09:00';
  const startMinutes=tbTimeMinutes(start),safeStart=startMinutes===null?'09:00':start;
  const end=options.end!=null?tbTimeText(options.end):(task&&task.end)||tbTimeText((startMinutes===null?9*60:startMinutes)+Math.max(15,Number(task&&task.min)||60));
  tbSetValue('#tbStart',safeStart);tbSetValue('#tbEnd',end);
  tbSetValue('#tbRep',task?task.rep:'موقت');
  tbRenderCategories(task?task.cat:tbDefaultCategory(),task?task.sub:'');
  tbRenderDays(task&&Array.isArray(task.days)&&task.days.length?task.days:(task&&task.day!=null?[task.day]:[wIdxOf(date)]));
  const reminder=task?(S.alerts||[]).find(a=>String(a.taskId||'')===String(task.id)):null;
  const reminderWrap=$('#tbReminderTimeWrap');if(reminderWrap)reminderWrap.hidden=!reminder;
  const reminderCheck=$('#tbReminderChk');if(reminderCheck)reminderCheck.checked=!!reminder;
  tbSetValue('#tbReminderTime',reminder?reminder.time:start);
  const del=$('#tbDeleteBlock');if(del)del.hidden=!task;
  const days=$('#tbDaysWrap');if(days)days.hidden=$('#tbRep').value!=='هفتگی';
  tbUpdateDurationHint();tbOpenModal('timeBlockModal');
  setTimeout(()=>{const input=$('#tbTitle');if(input)input.focus();},60);
}
function tbOpenNewAt(date,minute){tbOpenEditor(null,{date:date||SEL,start:minute==null?9*60:minute,end:(minute==null?9*60:minute)+60});}
function tbOpenSettings(){
  const st=tbTimelineState(),wrap=$('#tsWorkDays');
  if(wrap)wrap.innerHTML=JDAYS.map((name,i)=>`<label class="tb-day-check ${st.workDays.includes(i)?'on':''}"><input type="checkbox" value="${i}" ${st.workDays.includes(i)?'checked':''}><span>${esc(name)}</span></label>`).join('');
  tbSetValue('#tsNightStart',st.nightStart);tbSetValue('#tsNightEnd',st.nightEnd);tbOpenModal('timelineSettingsModal');
}
function tbSyncAlert(task,enabled,time){
  if(!Array.isArray(S.alerts))S.alerts=[];
  const linked=S.alerts.filter(a=>String(a.taskId||'')===String(task.id));
  if(!enabled){S.alerts=S.alerts.filter(a=>String(a.taskId||'')!==String(task.id));return;}
  const data={t:task.t,time:time||task.start||'09:00',rep:task.rep==='موقت'?'یک‌بار':task.rep,date:task.rep==='موقت'?task.date:null,taskId:String(task.id)};
  if(linked.length)Object.assign(linked[0],data);else S.alerts.push({id:'a'+Date.now()+'-'+Math.random().toString(36).slice(2,6),...data});
}

/* The modal and board use their own action namespace, so the existing global
   task/modal handlers keep their original behavior. */
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-tb-act]');if(!el)return;
  const act=el.dataset.tbAct;
  if(act==='mode'){UI.todayView=el.dataset.mode==='list'?'list':'timeline';renderToday();return;}
  if(act==='scheduleView'){UI.todayScheduleView=el.dataset.view==='week'?'week':'day';if(UI.todayScheduleView==='week')UI.weekOff=tbWeekOffset(SEL);renderToday();return;}
  if(act==='prev'||act==='next'){tbShiftDate(act==='prev'?-1:1);renderCurrent();return;}
  if(act==='today'){tbSelectDate(TODAY,true);UI.weekOff=0;renderCurrent();return;}
  if(act==='selectDate'){tbSelectDate(el.dataset.date,true);UI.todayView='timeline';CUR='today';renderCurrent();return;}
  if(act==='newBlock'){tbOpenEditor(null,{date:SEL});return;}
  if(act==='newAt'){tbOpenNewAt(el.dataset.date,+el.dataset.minute);return;}
  if(act==='editBlock'){tbOpenEditor(el.dataset.id,{date:el.dataset.date});return;}
  if(act==='editClass'){
    if(typeof UniversityTab!=='undefined'&&UniversityTab.openScheduleCell)UniversityTab.openScheduleCell(+el.dataset.day,+el.dataset.index);
    return;
  }
  if(act==='toggleBlock'){
    const t=S.tasks.find(x=>String(x.id)===String(el.dataset.id)),d=el.dataset.date||SEL;if(!t)return;
    toggleTask(t,d);toast(taskDoneOn(t,d)?'بلاک انجام شد':'بلاک به لیست بازگردانده شد');return;
  }
  if(act==='toggleNight'){UI.tbShowNight=!UI.tbShowNight;renderToday();if(CUR==='week')renderWeek();if(CUR==='table')renderTable();return;}
  if(act==='closeBlock'){closeModalById('timeBlockModal');return;}
  if(act==='pickDate'){const input=$('#tbDate'),trigger=$('#tbDateTrigger');if(input)openJalaliPicker(input,trigger);return;}
  if(act==='stepTime'){
    const input=document.getElementById(el.dataset.target);if(!input)return;
    const current=tbTimeMinutes(input.value)||0,next=Math.max(0,Math.min(1439,current+(+el.dataset.delta||0)));input.value=tbTimeText(next);tbUpdateDurationHint();return;
  }
  if(act==='category'){tbRenderCategories(el.dataset.cat,'');return;}
  if(act==='settings'){tbOpenSettings();return;}
  if(act==='closeSettings'){closeModalById('timelineSettingsModal');return;}
  if(act==='deleteBlock'){
    const task=S.tasks.find(t=>String(t.id)===String(TBEDIT.id));if(!task)return;
    if(!await askConfirm('بلاک «'+task.t+'» و یادآور متصل به آن حذف شوند؟'))return;
    S.tasks=S.tasks.filter(t=>String(t.id)!==String(task.id));S.alerts=(S.alerts||[]).filter(a=>String(a.taskId||'')!==String(task.id));
    closeModalById('timeBlockModal');save();toast('بلاک حذف شد');return;
  }
  if(act==='weekTimeline'){UI.weekView='timeline';UI.weekOff=tbWeekOffset(SEL);renderWeek();return;}
  if(act==='tableToday'){UI.todayView='timeline';UI.todayScheduleView='week';CUR='today';renderCurrent();return;}
});

document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.closest){
    const el=e.target.closest('[data-tb-act]');
    if(el&&e.target===el&&(el.tagName==='DIV'||el.tagName==='SPAN')){e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
  }
});

document.addEventListener('change',e=>{
  if(e.target.id==='tbDate'){TBEDIT.date=e.target.value||TBEDIT.date;tbSetValue('#tbDateLabel',TBEDIT.date?jd(TBEDIT.date):'انتخاب تاریخ');tbRenderDays([...document.querySelectorAll('#tbDays input:checked')].map(x=>+x.value));}
  if(e.target.id==='tbRep'){const wrap=$('#tbDaysWrap');if(wrap)wrap.hidden=e.target.value!=='هفتگی';}
  if(e.target.id==='tbStart'||e.target.id==='tbEnd'){
    const minute=tbTimeMinutes(e.target.value);if(minute!==null)e.target.value=tbTimeText(minute);
    tbUpdateDurationHint();
  }
  if(e.target.id==='tbReminderChk'){const wrap=$('#tbReminderTimeWrap');if(wrap)wrap.hidden=!e.target.checked;if(e.target.checked&&!$('#tbReminderTime').value)tbSetValue('#tbReminderTime',$('#tbStart').value);}
  if(e.target.id==='dayDateInput'&&e.target.value&&typeof tbSelectDate==='function')tbSelectDate(e.target.value);
});

const timeBlockForm=$('#timeBlockForm');
if(timeBlockForm)timeBlockForm.addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('#tbTitle').value.trim(),date=$('#tbDate').value||TBEDIT.date||SEL,start=$('#tbStart').value,end=$('#tbEnd').value;
  if(!title){toast('عنوان بلاک را بنویس');return;}
  if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(parseISO(date).getTime())||iso(parseISO(date))!==date){toast('تاریخ بلاک را انتخاب کن');return;}
  const a=tbTimeMinutes(start),b=tbTimeMinutes(end);if(a===null||b===null||b<=a){toast('ساعت پایان باید بعد از ساعت شروع باشد');return;}
  const rep=$('#tbRep').value,existing=TBEDIT.id?S.tasks.find(t=>String(t.id)===String(TBEDIT.id)):null;
  const days=rep==='هفتگی'?[...document.querySelectorAll('#tbDays input:checked')].map(x=>+x.value):[];
  if(rep==='هفتگی'&&!days.length){toast('حداقل یک روز هفته را انتخاب کن');return;}
  const id=existing?String(existing.id):'tb'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
  const task=existing||{id,done:false,doneDate:null,goalId:null,desc:'',pri:'متوسط',xp:Math.round((b-a)/8)};
  Object.assign(task,{id,t:title,cat:$('#tbCat').value||tbDefaultCategory(),sub:$('#tbSub')&&$('#tbSub').value||'',rep,date,start:tbTimeText(a),end:tbTimeText(b),min:b-a,days,day:rep==='هفتگی'&&days.length===1?days[0]:null,timeBlock:true});
  if(rep==='هفتگی')task.week=existing&&existing.week?existing.week:weekStart(date);else delete task.week;
  if(!existing)S.tasks.push(task);
  tbSyncAlert(task,$('#tbReminderChk').checked,$('#tbReminderTime').value);
  TBEDIT={id:String(task.id),date};tbSelectDate(date);closeModalById('timeBlockModal');save();toast(existing?'بلاک به‌روزرسانی شد':'بلاک و کار هم‌زمان شدند');
});

const timelineSettingsForm=$('#timelineSettingsForm');
if(timelineSettingsForm)timelineSettingsForm.addEventListener('submit',e=>{
  e.preventDefault();const st=tbTimelineState(),a=tbTimeMinutes($('#tsNightStart').value),b=tbTimeMinutes($('#tsNightEnd').value);
  if(a===null||b===null){toast('ساعت‌های شب را درست وارد کن');return;}
  st.workDays=[...document.querySelectorAll('#tsWorkDays input:checked')].map(x=>+x.value);st.nightStart=$('#tsNightStart').value;st.nightEnd=$('#tsNightEnd').value;
  closeModalById('timelineSettingsModal');save();toast('تنظیمات تایم‌لاین ذخیره شد');
});
