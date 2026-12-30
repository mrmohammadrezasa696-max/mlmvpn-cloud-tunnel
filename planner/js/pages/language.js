/* Language workspace: a separate, saved planner for languages.
   It deliberately does not reuse or rewrite the planner's tasks, goals, logs,
   or demo records. All language data lives under S.language and is included in
   the existing JSON backup/import flow. */
const LANG_SKILLS=[
  {id:'Reading',n:'Reading',fa:'خواندن'},
  {id:'Listening',n:'Listening',fa:'شنیدن'},
  {id:'Writing',n:'Writing',fa:'نوشتن'},
  {id:'Speaking',n:'Speaking',fa:'صحبت کردن'},
];
const LANG_LEVELS=['A1','A2','B1','B2','C1','C2'];
const LANG_REVIEW_DAYS=[1,3,7,16,30];
let langState={tab:'plan',planMode:'day',ref:TODAY,vocabView:'list',topic:'all',vocabQuery:'',vocabStatus:'all',vocabLevel:'all',flashIndex:0,flashFlipped:false,flashAll:false,ideaFilter:'all',languageId:null,timer:null};

function langData(){
  if(!S.language||typeof S.language!=='object'||Array.isArray(S.language))S.language={};
  ['languages','vocab','grammar','topics','goals','tasks','resources','records','mocks','ideas'].forEach(k=>{if(!Array.isArray(S.language[k]))S.language[k]=[];});
  return S.language;
}
function langUid(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function langCurrent(){
  const d=langData();
  if(!d.languages.length)return null;
  if(!d.languages.some(l=>l.id===langState.languageId))langState.languageId=d.languages[0].id;
  return d.languages.find(l=>l.id===langState.languageId)||d.languages[0];
}
function langLanguageOptions(selected){
  return langData().languages.map(l=>`<option value="${esc(l.id)}" ${l.id===selected?'selected':''}>${esc(l.name)}</option>`).join('')||'<option value="">ابتدا زبان را اضافه کن</option>';
}
function langLanguageField(id,selected){
  return `<select id="${id}" name="languageId" class="lang-language-field" required>${langLanguageOptions(selected||(langCurrent()&&langCurrent().id))}</select>`;
}
function langGoalOptionsFor(languageId){
  const lid=languageId||(langCurrent()&&langCurrent().id);
  return[{value:'',n:'بدون هدف'},...langData().goals.filter(g=>g.languageId===lid).map(g=>({value:g.id,n:g.title}))];
}
function langRefreshTaskGoals(){
  const language=document.getElementById('langTaskLanguage'),select=document.getElementById('langTaskGoal');if(!language||!select)return;const old=select.value,options=langGoalOptionsFor(language.value);select.innerHTML=options.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(options.some(o=>o.value===old))select.value=old;
}
function langRefreshIdeaVocab(){
  const language=document.getElementById('langIdeaVocabLanguage'),select=document.getElementById('langIdeaVocab');if(!language||!select)return;const lid=language.value||(langCurrent()&&langCurrent().id),old=select.value,rows=langData().vocab.filter(v=>v.languageId===lid),options=[{value:'',n:'انتخاب لغت'},...rows.map(v=>({value:v.id,n:v.word+' — '+(v.translation||'')}))];select.innerHTML=options.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(rows.some(v=>v.id===old))select.value=old;
}
function langField(label,control){return `<div class="fld"><label>${label}</label>${control}</div>`;}
function langInput(id,name,type,value,extra){return `<input id="${id}" name="${name}" type="${type||'text'}" value="${esc(value==null?'':value)}" ${extra||''}>`;}
function langTextArea(id,name,value){return `<textarea id="${id}" name="${name}" rows="3">${esc(value==null?'':value)}</textarea>`;}
function langSelect(id,name,options,value){return `<select id="${id}" name="${name}">${options.map(o=>{const v=typeof o==='string'?o:o.value;const n=typeof o==='string'?o:o.n;return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(n)}</option>`;}).join('')}</select>`;}
function langEmpty(text,action){return `<div class="empty lang-empty">${esc(text)}${action?` <button type="button" class="btn sm" data-lang-act="${action.act}">${esc(action.label)}</button>`:''}</div>`;}
function langDateLabel(d){try{return jd(d)+' · '+jwd(d);}catch(e){return d;}}
function langRange(mode){
  const ref=langState.ref||TODAY;
  if(mode==='week'){const first=weekStart(ref),last=addDays(first,6);return{first,last,label:jd(first)+' تا '+jd(last)};}
  if(mode==='month'){const r=jalaliMonthRange(ref);return{first:r.first,last:r.last,label:JMONTHS[r.month-1]+' '+fa(r.year)};}
  return{first:ref,last:ref,label:langDateLabel(ref)};
}
function langShift(dir){
  if(langState.planMode==='week')langState.ref=addDays(langState.ref,dir*7);
  else if(langState.planMode==='month')langState.ref=jalaliMonthOffset(langState.ref,dir).first;
  else langState.ref=addDays(langState.ref,dir);
  langState.flashIndex=0;
}
function langTaskOccurs(t,d){
  if(!t.date||d<t.date)return false;
  if(t.frequency==='daily')return true;
  if(t.frequency==='weekly'){
    const days=Array.isArray(t.days)&&t.days.length?t.days:[wIdxOf(t.date)];
    return days.map(Number).includes(wIdxOf(d));
  }
  return t.date===d;
}
function langOccurrences(from,to,languageId){
  const lid=languageId||(langCurrent()&&langCurrent().id),out=[];
  if(!lid)return out;
  let d=from,guard=0;
  while(d<=to&&guard++<400){
    langData().tasks.filter(t=>t.languageId===lid&&langTaskOccurs(t,d)).forEach(t=>out.push({task:t,date:d,done:langTaskDone(t,d)}));
    d=addDays(d,1);
  }
  return out;
}
function langTaskDone(t,d){
  if(t.doneDates&&Object.prototype.hasOwnProperty.call(t.doneDates,d))return !!t.doneDates[d];
  return t.frequency!=='daily'&&t.frequency!=='weekly'&&!!t.done&&t.date===d;
}
function langTaskMinutes(t,d){return Number((t.doneMinutes&&t.doneMinutes[d])||t.minutes||0);}
function langToggleTask(id,d){
  const t=langData().tasks.find(x=>x.id===id);if(!t)return;
  const next=!langTaskDone(t,d);
  if(!t.doneDates)t.doneDates={};if(!t.doneMinutes)t.doneMinutes={};
  t.doneDates[d]=next;
  if(next)t.doneMinutes[d]=Number(t.minutes)||30;else delete t.doneMinutes[d];
  if(t.frequency!=='daily'&&t.frequency!=='weekly'){t.done=next;t.doneDate=next?d:null;}
  save();toast(next?'کار زبان انجام شد':'کار زبان به انجام‌نشده برگردانده شد');
}
function langReviewItems(all){
  const lid=langCurrent()&&langCurrent().id;if(!lid)return[];
  const d=langData();
  const rows=[];
  d.vocab.filter(x=>x.languageId===lid).forEach(x=>rows.push({...x,type:'vocab'}));
  d.grammar.filter(x=>x.languageId===lid).forEach(x=>rows.push({...x,type:'grammar'}));
  return rows.filter(x=>all||!x.reviewDate||x.reviewDate<=TODAY).sort((a,b)=>String(a.reviewDate||'').localeCompare(String(b.reviewDate||'')));
}
function langBoxDots(box){return `<span class="lang-box-dots" aria-label="جعبه ${fa(box||1)} از ۵">${[1,2,3,4,5].map(n=>`<i class="${n<=Number(box||1)?'on':''}"></i>`).join('')}</span>`;}
function langSafeUrl(url){try{const u=new URL(url);return u.protocol==='http:'||u.protocol==='https:'?u.href:'';}catch(e){return'';}}
function langSkillName(id){const s=LANG_SKILLS.find(x=>x.id===id);return s?s.n+' · '+s.fa:id||'—';}
function langAvg(values){return values.length?Math.round(values.reduce((a,b)=>a+Number(b||0),0)/values.length):null;}
function langMockAverage(m){return langAvg(LANG_SKILLS.map(s=>m.scores&&m.scores[s.id]).filter(v=>v!==null&&v!==undefined&&v!==''));}
function langSkillStats(skill){
  const lid=langCurrent()&&langCurrent().id,d=langData(),values=[];
  d.records.filter(r=>r.languageId===lid&&r.skill===skill).forEach(r=>values.push({score:Number(r.score),date:r.date||TODAY}));
  d.mocks.filter(m=>m.languageId===lid&&m.scores&&m.scores[skill]!==undefined&&m.scores[skill]!=='').forEach(m=>values.push({score:Number(m.scores[skill]),date:m.date||TODAY}));
  values.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return{values,avg:langAvg(values.map(v=>v.score)),latest:values.length?values[values.length-1].score:null};
}
function langCountdown(date){
  if(!date)return'—';
  const days=Math.round((parseISO(date)-parseISO(TODAY))/86400000);
  if(days>0)return fa(days)+' روز';
  if(days===0)return'امروز';
  return fa(Math.abs(days))+' روز گذشته';
}

function langLanguageBar(){
  const bar=$('#langLanguageBar');if(!bar)return;
  const d=langData(),current=langCurrent();
  bar.innerHTML=`<div class="lang-language-bar-inner"><div><span class="lang-eyebrow">فضای یادگیری</span><strong>${current?esc(current.name):'زبان خودت را بساز'}</strong></div><div class="lang-language-actions">${d.languages.length?`<select id="langLanguageSelect" aria-label="انتخاب زبان">${langLanguageOptions(current.id)}</select><button type="button" class="btn ghost sm" data-lang-act="langEditLanguage" data-id="${esc(current.id)}">ویرایش</button><button type="button" class="btn ghost sm lang-delete" data-lang-act="langDeleteLanguage" data-id="${esc(current.id)}">حذف</button>`:''}<button type="button" class="btn sm" data-lang-act="langNewLanguage">＋ زبان جدید</button></div></div>`;
}
function langNoLanguage(){return langEmpty('برای شروع برنامه، واژگان و آزمون، یک زبان اضافه کن.',{act:'langNewLanguage',label:'＋ افزودن زبان'});}

function langTaskRow(o){
  const t=o.task,d=o.date,done=o.done;
  return `<article class="lang-task ${done?'is-done':''}"><div class="lang-task-check"><button type="button" class="lang-round-check" data-lang-act="langTaskToggle" data-id="${esc(t.id)}" data-date="${esc(d)}" aria-label="${done?'بازگرداندن':'انجام'} ${esc(t.title)}">${done?'✓':''}</button></div><div class="lang-task-body"><div class="lang-task-title">${esc(t.title)}</div><div class="lang-task-meta"><span>${esc(t.kind==='work'?'کار':t.kind==='vocab'?'واژگان':t.kind==='resource'?'منبع':'مطالعه')}</span>${t.skill?`<span>${esc(langSkillName(t.skill))}</span>`:''}${t.isClass?'<span>تکلیف کلاس</span>':''}<span>${fa(langTaskMinutes(t,d))} دقیقه</span></div>${t.note?`<div class="hint">${esc(t.note)}</div>`:''}</div><div class="lang-item-actions"><button type="button" class="btn ghost sm" data-lang-act="langTimerStart" data-id="${esc(t.id)}" data-date="${esc(d)}">شروع مطالعه</button><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="task" data-id="${esc(t.id)}" aria-label="ویرایش کار">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="task" data-id="${esc(t.id)}" aria-label="حذف کار">${ic('trash','sm')}</button></div></article>`;
}
function langTimerBlock(){
  const timer=langState.timer;if(!timer)return'';
  const t=langData().tasks.find(x=>x.id===timer.id),elapsed=timer.running?Math.max(0,Math.floor((Date.now()-timer.started)/1000)):timer.elapsed||0;
  const clock=fa(String(Math.floor(elapsed/60)).padStart(2,'0'))+':'+fa(String(elapsed%60).padStart(2,'0'));
  return `<div class="lang-timer"><div><span class="lang-eyebrow">تایمر مطالعه</span><strong>${t?esc(t.title):'کار زبان'}</strong></div><span id="langTimerClock" class="lang-timer-clock">${clock}</span><button type="button" class="btn sm" data-lang-act="langTimerStop">پایان و ثبت</button><button type="button" class="btn ghost sm" data-lang-act="langTimerCancel">لغو</button></div>`;
}
function langGoalsBlock(){
  const lid=langCurrent()&&langCurrent().id,goals=langData().goals.filter(g=>g.languageId===lid);
  const periods=[['day','روزانه'],['week','هفتگی'],['month','ماهانه']];
  return `<div class="lang-goals"><div class="sec-h"><span class="sec-t">اهداف زبان</span><button type="button" class="btn ghost sm" data-lang-act="langNewGoal">＋ هدف جدید</button></div>${goals.length?`<div class="lang-goal-grid">${periods.map(([p,n])=>{const rows=goals.filter(g=>(g.period||'week')===p);return `<div class="lang-goal-period"><h3>${n}</h3>${rows.length?rows.map(g=>{const target=Math.max(1,Number(g.target)||1),current=Math.max(0,Number(g.current)||0),pct=Math.min(100,Math.round(current/target*100));return `<div class="lang-goal"><div class="rowline"><strong>${esc(g.title)}</strong><span class="num">${fa(current)} / ${fa(target)} ${esc(g.unit||'')}</span></div><div class="lang-progress"><i style="width:${pct}%"></i></div><div class="hint">${fa(pct)}٪ · <button type="button" class="lang-linkbtn" data-lang-act="langEdit" data-kind="goal" data-id="${esc(g.id)}">ویرایش هدف</button></div></div>`;}).join(''):'<div class="hint">هنوز هدفی ثبت نشده</div>'}</div>`;}).join('')}</div>`:langEmpty('برای برنامه‌ی روزانه، هفتگی و ماهانه هدف بگذار.')}</div>`;
}
function langResourcesBlock(){
  const lid=langCurrent()&&langCurrent().id,rows=langData().resources.filter(r=>r.languageId===lid);
  return `<div class="lang-resources"><div class="sec-h"><span class="sec-t">منابع</span><button type="button" class="btn ghost sm" data-lang-act="langNewResource">＋ منبع جدید</button></div>${rows.length?`<div class="lang-resource-list">${rows.map(r=>{const url=langSafeUrl(r.url);return `<article class="lang-resource"><div><strong>${esc(r.title)}</strong><div class="hint">${esc(r.type||'منبع')}${r.unit?' · '+esc(r.unit):''}${r.from||r.to?' · '+(r.from?esc(r.from):'شروع')+(r.to?' تا '+esc(r.to):''):''}</div>${r.note?`<div class="hint">${esc(r.note)}</div>`:''}</div><div class="lang-item-actions">${url?`<a class="btn ghost sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">باز کردن</a>`:''}<button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="resource" data-id="${esc(r.id)}" aria-label="ویرایش منبع">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="resource" data-id="${esc(r.id)}" aria-label="حذف منبع">${ic('trash','sm')}</button></div></article>`;}).join('')}</div>`:langEmpty('کتاب، پادکست یا منبع آموزشی خودت را اینجا نگه دار.')}</div>`;
}
function langMonthWeeks(range){
  const lid=langCurrent()&&langCurrent().id,weeks=[];let cursor=range.first,index=0;
  while(cursor<=range.last&&index<6){const start=weekStart(cursor)<range.first?range.first:weekStart(cursor),end=addDays(start,6)>range.last?range.last:addDays(start,6),items=langOccurrences(start,end,lid);weeks.push({start,end,items,index:index+1});cursor=addDays(end,1);index++;}
  return `<div class="lang-month-weeks"><div class="sec-h"><span class="sec-t">هفته‌های این ماه</span><span class="hint">برای دیدن برنامه، یک هفته را انتخاب کن</span></div><div class="lang-month-week-grid">${weeks.map(w=>`<button type="button" class="lang-month-week" data-lang-act="langOpenWeek" data-date="${esc(w.start)}"><strong>هفته‌ی ${fa(w.index)}</strong><span>${esc(jd(w.start))}</span><b>${fa(w.items.filter(x=>x.done).length)} / ${fa(w.items.length)}</b></button>`).join('')}</div></div>`;
}
function langPlan(){
  const l=langCurrent();if(!l)return langNoLanguage();
  const d=langData(),range=langRange(langState.planMode),week=langRange('week');
  const weekItems=langOccurrences(week.first,week.last,l.id),done=weekItems.filter(x=>x.done),minutes=done.reduce((n,x)=>n+langTaskMinutes(x.task,x.date),0);
  const due=langReviewItems(false).length;
  const mocks=d.mocks.filter(m=>m.languageId===l.id).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const lastMock=mocks.length?langMockAverage(mocks[mocks.length-1]):null;
  const occurrences=langOccurrences(range.first,range.last,l.id);
  let groups=[];
  if(langState.planMode==='day')groups=[{date:range.first,items:occurrences}];
  else{const dates=[...new Set(occurrences.map(x=>x.date))].sort();groups=dates.map(date=>({date,items:occurrences.filter(x=>x.date===date)}));}
  return `<div class="lang-stack">
    <section class="card lang-overview"><div class="sec-h"><div><span class="lang-eyebrow">زبان</span><h2>${esc(l.name)}</h2></div><span class="lang-level-chip">${esc(l.level||'سطح انتخاب نشده')}</span></div><div class="lang-exam"><div><span>آزمون</span><strong>${esc(l.exam||'انتخاب نشده')}</strong></div><div><span>تاریخ آزمون</span><strong>${l.examDate?esc(jd(l.examDate)):'انتخاب نشده'}</strong></div><div class="lang-countdown"><span>زمان باقی‌مانده</span><strong>${esc(langCountdown(l.examDate))}</strong></div></div>${l.goal?`<div class="hint lang-overall-goal">هدف کلی: ${esc(l.goal)}</div>`:''}<div class="lang-metric-grid"><div class="lang-metric"><strong>${fa(minutes)}</strong><span>دقیقه مطالعه این هفته</span></div><div class="lang-metric"><strong>${fa(due)}</strong><span>کارت برای مرور امروز</span></div><div class="lang-metric"><strong>${weekItems.length?fa(Math.round(done.length/weekItems.length*100))+'٪':'—'}</strong><span>برنامه این هفته انجام‌شده</span></div><div class="lang-metric"><strong>${lastMock===null?'—':fa(lastMock)}</strong><span>نمره آخرین آزمون آزمایشی</span></div></div></section>
    <section class="card lang-plan-card"><div class="sec-h"><div><span class="lang-eyebrow">برنامه</span><h2>روز، هفته و ماه</h2></div><div class="lang-actions"><button type="button" class="btn ghost sm" data-lang-act="langNewResource">منابع</button><button type="button" class="btn sm" data-lang-act="langNewTask">＋ کار جدید</button></div></div><div class="lang-segmented" aria-label="بازۀ برنامه">${[['day','روز'],['week','هفته'],['month','ماه']].map(([m,n])=>`<button type="button" class="${langState.planMode===m?'on':''}" data-lang-act="langPlanMode" data-mode="${m}">${n}</button>`).join('')}</div><div class="lang-date-nav"><button type="button" class="btn ghost sm" data-lang-act="langDateShift" data-dir="-1" aria-label="دوره قبل">›</button><strong>${esc(range.label)}</strong><button type="button" class="btn ghost sm" data-lang-act="langDateShift" data-dir="1" aria-label="دوره بعد">‹</button><button type="button" class="btn ghost sm" data-lang-act="langToday">امروز</button></div>${langTimerBlock()}${langGoalsBlock()}${langState.planMode==='month'?langMonthWeeks(range):''}<div class="lang-plan-list"><div class="sec-h"><span class="sec-t">${langState.planMode==='day'?'کارهای روز':langState.planMode==='week'?'کارهای هفته':'کارهای ماه'}</span><span class="hint">${fa(occurrences.filter(x=>x.done).length)} از ${fa(occurrences.length)} انجام‌شده</span></div>${groups.length?groups.map(g=>`<div class="lang-day-group"><h3>${esc(langDateLabel(g.date))}</h3>${g.items.map(langTaskRow).join('')}</div>`).join(''):langEmpty('در این بازه کاری ثبت نشده است.',{act:'langNewTask',label:'＋ افزودن کار'})}</div>${langResourcesBlock()}<div class="lang-review-cta"><span>${fa(due)} کارت برای مرور امروز</span><button type="button" class="btn sm" data-lang-act="langStartReview">شروع مرور</button></div></section>
  </div>`;
}

function langVocabMatches(x){
  const q=langState.vocabQuery.trim().toLowerCase(),hay=[x.word,x.title,x.translation,x.note,x.topic].filter(Boolean).join(' ').toLowerCase();
  return(!q||hay.includes(q))&&(langState.vocabStatus==='all'||x.status===langState.vocabStatus)&&(langState.vocabLevel==='all'||x.level===langState.vocabLevel);
}
function langVocabFilters(){
  return `<div class="lang-vocab-filters"><input id="langVocabSearch" type="search" value="${esc(langState.vocabQuery)}" placeholder="جستجو در لغت، معنا یا موضوع" aria-label="جستجو در واژگان و گرامر"><div class="lang-filter-selects">${langSelect('langVocabStatusFilter','statusFilter',[{value:'all',n:'همه وضعیت‌ها'},{value:'new',n:'تازه'},{value:'learning',n:'در حال یادگیری'},{value:'known',n:'یاد گرفته شده'}],langState.vocabStatus)}${langSelect('langVocabLevelFilter','levelFilter',[{value:'all',n:'همه سطوح'},...LANG_LEVELS.map(x=>({value:x,n:x}))],langState.vocabLevel)}</div></div>`;
}
function langVocabCard(v){
  return `<article class="lang-vocab-card"><div class="lang-vocab-main"><div class="lang-word" dir="ltr">${esc(v.word)}</div><div class="lang-translation">${esc(v.translation||'بدون معنا')}</div><div class="lang-meta"><span>${esc(v.topic||'بدون موضوع')}</span><span>سطح ${esc(v.level||'—')}</span><span>${esc(v.status==='known'?'یاد گرفته شده':v.status==='learning'?'در حال یادگیری':'جدید')}</span></div>${v.note?`<div class="hint">${esc(v.note)}</div>`:''}</div><div class="lang-vocab-side">${langBoxDots(v.box)}<div class="hint">مرور بعدی: ${v.reviewDate?esc(jd(v.reviewDate)):'امروز'}</div><div class="lang-item-actions"><button type="button" class="btn ghost sm" data-lang-act="langUseVocab" data-id="${esc(v.id)}">به ایده‌پردازی</button><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="vocab" data-id="${esc(v.id)}" aria-label="ویرایش لغت">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="vocab" data-id="${esc(v.id)}" aria-label="حذف لغت">${ic('trash','sm')}</button></div></div></article>`;
}
function langGrammarCard(g){
  return `<article class="lang-vocab-card lang-grammar-card"><div class="lang-vocab-main"><div class="lang-word" dir="ltr">${esc(g.title)}</div><div class="lang-translation">${esc(g.topic||'گرامر')}</div><div class="lang-meta"><span>سطح ${esc(g.level||'—')}</span><span>${esc(g.status==='known'?'یاد گرفته شده':g.status==='learning'?'در حال یادگیری':'جدید')}</span></div>${g.note?`<div class="hint">${esc(g.note)}</div>`:''}</div><div class="lang-vocab-side">${langBoxDots(g.box)}<div class="hint">مرور بعدی: ${g.reviewDate?esc(jd(g.reviewDate)):'امروز'}</div><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="grammar" data-id="${esc(g.id)}" aria-label="ویرایش گرامر">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="grammar" data-id="${esc(g.id)}" aria-label="حذف گرامر">${ic('trash','sm')}</button></div></div></article>`;
}
function langTopicsBlock(){
  const lid=langCurrent()&&langCurrent().id,d=langData(),topics=d.topics.filter(t=>t.languageId===lid);
  return `<div class="lang-topics"><div class="sec-h"><span class="sec-t">موضوع‌های واژگان</span><button type="button" class="btn sm" data-lang-act="langNewTopic">＋ موضوع جدید</button></div>${topics.length?`<div class="lang-topic-grid">${topics.map(t=>{const count=d.vocab.filter(v=>v.languageId===lid&&v.topic===t.title).length+ d.grammar.filter(g=>g.languageId===lid&&g.topic===t.title).length;return `<button type="button" class="lang-topic ${langState.topic===t.title?'on':''}" data-lang-act="langTopicFilter" data-topic="${esc(t.title)}"><strong>${esc(t.title)}</strong><span>${fa(count)} کارت</span></button>`;}).join('')}</div>`:langEmpty('موضوع‌ها را گروه‌بندی کن تا مرور هدفمندتر شود.',{act:'langNewTopic',label:'＋ موضوع جدید'})}</div>`;
}
function langBoxSummary(){
  const items=langReviewItems(true),boxes=[1,2,3,4,5].map(box=>({box,count:items.filter(x=>Number(x.box||1)===box).length}));
  const upcoming=Array.from({length:7},(_,i)=>{const date=addDays(TODAY,i);return{date,count:items.filter(x=>(x.reviewDate||TODAY)===date).length};});
  return `<div class="lang-box-summary"><div class="lang-box-grid">${boxes.map(x=>`<div class="lang-box-summary-item"><strong>جعبه‌ی ${fa(x.box)}</strong><span>${fa(x.count)} کارت</span>${langBoxDots(x.box)}</div>`).join('')}</div><div class="lang-upcoming"><div class="sec-h"><span class="sec-t">مرورهای ۷ روز آینده</span><span class="hint">${fa(items.filter(x=>x.reviewDate&&x.reviewDate<=addDays(TODAY,6)).length)} کارت</span></div><div class="lang-upcoming-grid">${upcoming.map(x=>`<div class="${x.count?'has-cards':''}"><strong>${fa(x.count)}</strong><span>${esc(jd(x.date))}</span></div>`).join('')}</div></div></div>`;
}
function langFlashcard(){
  const items=langReviewItems(langState.flashAll);if(!items.length)return langEmpty('کارتی برای مرور امروز نیست. می‌توانی همه‌ی کارت‌ها را دوباره مرور کنی.',{act:'langFlashAll',label:'مرور همه کارت‌ها'});
  if(langState.flashIndex>=items.length)langState.flashIndex=0;
  const item=items[langState.flashIndex],front=item.type==='vocab'?item.word:item.title,back=item.type==='vocab'?item.translation:item.note;
  return `<div class="lang-flash-wrap"><div class="sec-h"><span class="sec-t">جعبه‌ی لایتنر</span><span class="hint">${fa(langState.flashIndex+1)} از ${fa(items.length)} کارت</span></div><button type="button" class="lang-flashcard" data-lang-act="langFlashShow" aria-label="نمایش یا پنهان کردن پاسخ"><span class="lang-eyebrow">${item.type==='vocab'?'واژگان':'گرامر'}</span><strong dir="ltr">${esc(front)}</strong>${langState.flashFlipped?`<span class="lang-flash-answer">${esc(back||'پاسخی ثبت نشده')}</span>`:'<span class="hint">برای دیدن پاسخ بزن</span>'}</button><div class="lang-flash-actions"><button type="button" class="btn ghost" data-lang-act="langFlashAgain">دوباره</button><button type="button" class="btn" data-lang-act="langFlashGood">یادم بود</button><button type="button" class="btn ghost" data-lang-act="langFlashNext">کارت بعدی</button></div><div class="hint">جعبه‌های مرور با فاصله‌ی ۱، ۳، ۷، ۱۶ و ۳۰ روز پیش می‌روند.</div></div>`;
}
function langVocab(){
  const l=langCurrent();if(!l)return langNoLanguage();
  const d=langData(),lid=l.id,view=langState.vocabView;
  let content='';
  if(view==='grammar'){
    const rows=d.grammar.filter(g=>g.languageId===lid&&langVocabMatches(g));
    content=`<div class="lang-list-head"><span class="sec-t">گرامر</span><button type="button" class="btn sm" data-lang-act="langNewGrammar">＋ نکته‌ی گرامر</button></div>${langVocabFilters()}${rows.length?rows.map(langGrammarCard).join(''):langEmpty('هنوز نکته‌ی گرامری اضافه نشده.',{act:'langNewGrammar',label:'＋ افزودن گرامر'})}`;
  }else if(view==='boxes')content=langBoxSummary()+langFlashcard();
  else if(view==='topics')content=langTopicsBlock();
  else{
    const topics=d.topics.filter(t=>t.languageId===lid),rows=d.vocab.filter(v=>v.languageId===lid&&(langState.topic==='all'||v.topic===langState.topic)&&langVocabMatches(v));
    content=`<div class="lang-list-head"><span class="sec-t">فهرست لغات</span><button type="button" class="btn sm" data-lang-act="langNewVocab">＋ لغت جدید</button></div>${langVocabFilters()}${topics.length?`<div class="jfilters lang-filter-chips"><button type="button" class="btn ghost sm ${langState.topic==='all'?'on':''}" data-lang-act="langTopicFilter" data-topic="all">همه</button>${topics.map(t=>`<button type="button" class="btn ghost sm ${langState.topic===t.title?'on':''}" data-lang-act="langTopicFilter" data-topic="${esc(t.title)}">${esc(t.title)}</button>`).join('')}</div>`:''}${rows.length?rows.map(langVocabCard).join(''):langEmpty('لغتی در این موضوع نیست.',{act:'langNewVocab',label:'＋ افزودن لغت'})}`;
  }
  return `<div class="lang-stack"><section class="card lang-section-card"><div class="sec-h"><div><span class="lang-eyebrow">واژگان و گرامر</span><h2>واژگان</h2></div><span class="hint">${fa(d.vocab.filter(v=>v.languageId===lid).length)} لغت · ${fa(d.grammar.filter(g=>g.languageId===lid).length)} نکته‌ی گرامر</span></div><nav class="lang-subtabs" aria-label="بخش واژگان">${[['list','فهرست لغات'],['grammar','گرامر'],['boxes','جعبه‌ی لایتنر'],['topics','موضوع‌ها']].map(([v,n])=>`<button type="button" class="${view===v?'on':''}" data-lang-act="langVocabView" data-view="${v}">${n}</button>`).join('')}</nav></section><section class="card lang-content-card">${content}</section></div>`;
}

function langChart(){
  const d=langData(),lid=langCurrent()&&langCurrent().id;
  const rows=[
    ...d.records.filter(r=>r.languageId===lid).map(r=>({skill:r.skill,score:Number(r.score)||0,date:r.date||TODAY})),
    ...d.mocks.filter(m=>m.languageId===lid).flatMap(m=>LANG_SKILLS.filter(s=>m.scores&&m.scores[s.id]!==undefined&&m.scores[s.id]!=='').map(s=>({skill:s.id,score:Number(m.scores[s.id])||0,date:m.date||TODAY}))),
  ].sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-12);
  if(rows.length<2)return langEmpty('برای نمودار پیشرفت حداقل دو ثبت لازم است.');
  const width=680,height=190,pad=34,step=rows.length>1?(width-pad*2)/(rows.length-1):0;
  const points=rows.map((r,i)=>({x:pad+i*step,y:height-pad-(Number(r.score)||0)/100*(height-pad*2),r}));
  return `<div class="lang-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="نمودار نمره‌های ثبت‌شده"><line x1="${pad}" y1="${height-pad}" x2="${width-pad}" y2="${height-pad}" class="lang-chart-axis"/><polyline points="${points.map(p=>p.x+','+p.y).join(' ')}" class="lang-chart-line"/>${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="5" class="lang-chart-point"><title>${esc(langSkillName(p.r.skill))}: ${fa(p.r.score)} · ${esc(p.r.date||'')}</title></circle>`).join('')}</svg><div class="lang-chart-legend">${rows.map(r=>`<span><i style="background:${r.skill==='Reading'?'#4c9ee0':r.skill==='Listening'?'#7a6ff0':r.skill==='Writing'?'#e8a13c':'#3ba770'}"></i>${esc(langSkillName(r.skill))} · ${fa(r.score)}</span>`).join('')}</div></div>`;
}
function langWeaknesses(){
  const stats=LANG_SKILLS.map(s=>({skill:s,...langSkillStats(s.id)})).filter(s=>s.values.length).sort((a,b)=>(a.avg||0)-(b.avg||0));
  if(!stats.length)return langEmpty('هنوز نمره‌ای ثبت نشده؛ بعد از آزمون‌ها نقطه‌ضعف‌ها اینجا مشخص می‌شود.');
  return `<div class="lang-weak-list">${stats.slice(0,2).map(s=>`<div class="lang-weak"><span>${esc(s.skill.n)}</span><strong>${fa(s.avg)}٪</strong><div class="lang-progress"><i style="width:${s.avg||0}%"></i></div></div>`).join('')}</div>`;
}
function langMocksBlock(){
  const lid=langCurrent()&&langCurrent().id,rows=langData().mocks.filter(m=>m.languageId===lid).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return `<section class="card lang-content-card"><div class="sec-h"><span class="sec-t">آزمون‌های آزمایشی</span><button type="button" class="btn sm" data-lang-act="langNewMock">＋ آزمون جدید</button></div>${rows.length?`<div class="lang-mock-list">${rows.map(m=>`<article class="lang-mock"><div><strong>${esc(m.title)}</strong><div class="hint">${m.date?esc(jd(m.date)):'بدون تاریخ'}${m.duration?' · '+fa(m.duration)+' دقیقه':''}</div></div><strong class="lang-mock-score">${langMockAverage(m)===null?'—':fa(langMockAverage(m))}</strong><div class="lang-mock-scores">${LANG_SKILLS.map(s=>`<span>${esc(s.n)} <b>${m.scores&&m.scores[s.id]!==undefined&&m.scores[s.id]!==''?fa(m.scores[s.id]):'—'}</b></span>`).join('')}</div><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="mock" data-id="${esc(m.id)}" aria-label="ویرایش آزمون">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="mock" data-id="${esc(m.id)}" aria-label="حذف آزمون">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('هنوز آزمون آزمایشی ثبت نشده است.',{act:'langNewMock',label:'＋ ثبت آزمون'})}</section>`;
}
function langIdeasBlock(){
  const lid=langCurrent()&&langCurrent().id,d=langData(),all=d.ideas.filter(i=>i.languageId===lid),rows=all.filter(i=>langState.ideaFilter==='all'||(langState.ideaFilter==='used'?i.used:!i.used));
  return `<section class="card lang-content-card"><div class="sec-h"><span class="sec-t">ایده‌پردازی</span><div class="lang-actions"><button type="button" class="btn ghost sm" data-lang-act="langNewIdeaFromVocab">از واژگان</button><button type="button" class="btn sm" data-lang-act="langNewIdea">＋ ایده جدید</button></div></div><div class="jfilters lang-filter-chips"><button type="button" class="btn ghost sm ${langState.ideaFilter==='all'?'on':''}" data-lang-act="langIdeaFilter" data-filter="all">همه · ${fa(all.length)}</button><button type="button" class="btn ghost sm ${langState.ideaFilter==='used'?'on':''}" data-lang-act="langIdeaFilter" data-filter="used">به کار رفته · ${fa(all.filter(i=>i.used).length)}</button><button type="button" class="btn ghost sm ${langState.ideaFilter==='unused'?'on':''}" data-lang-act="langIdeaFilter" data-filter="unused">برای استفاده · ${fa(all.filter(i=>!i.used).length)}</button></div>${rows.length?`<div class="lang-idea-list">${rows.map(i=>`<article class="lang-idea ${i.used?'is-used':''}"><div><strong>${esc(i.title)}</strong>${i.content?`<div class="hint">${esc(i.content)}</div>`:''}</div><div class="lang-item-actions"><button type="button" class="btn ghost sm" data-lang-act="langIdeaToggle" data-id="${esc(i.id)}">${i.used?'برای استفاده':'به کار رفته'}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="idea" data-id="${esc(i.id)}" aria-label="حذف ایده">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('لغت یا ایده‌ای برای کار بعدی نداری.',{act:'langNewIdea',label:'＋ ایده جدید'})}</section>`;
}
function langRecordsBlock(){
  const lid=langCurrent()&&langCurrent().id,rows=langData().records.filter(r=>r.languageId===lid).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return `<section class="card lang-content-card" id="langRecords"><div class="sec-h"><span class="sec-t">ثبت‌های مهارت</span><button type="button" class="btn ghost sm" data-lang-act="langNewRecord">＋ ثبت نمره</button></div>${rows.length?`<div class="lang-record-list">${rows.map(r=>`<article class="lang-record"><div><strong>${esc(langSkillName(r.skill))}</strong><div class="hint">${r.date?esc(jd(r.date)):'بدون تاریخ'}${r.note?' · '+esc(r.note):''}</div></div><strong class="lang-record-score">${fa(Number(r.score)||0)}</strong><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="record" data-id="${esc(r.id)}" aria-label="ویرایش ثبت">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="record" data-id="${esc(r.id)}" aria-label="حذف ثبت">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('هنوز نمره‌ای ثبت نشده است.',{act:'langNewRecord',label:'＋ ثبت نمره'})}</section>`;
}
function langSkills(){
  const l=langCurrent();if(!l)return langNoLanguage();
  return `<div class="lang-stack"><section class="card lang-section-card"><div class="sec-h"><div><span class="lang-eyebrow">پیشرفت و ارزیابی</span><h2>مهارت‌ها و آزمون</h2></div></div><div class="lang-skill-grid">${LANG_SKILLS.map(s=>{const st=langSkillStats(s.id);return `<article class="lang-skill-card"><strong>${esc(s.n)}</strong><span>${esc(s.fa)}</span><b>${st.latest===null?'—':fa(st.latest)}</b><small>میانگین ${st.avg===null?'—':fa(st.avg)+'٪'}</small><div class="lang-progress"><i style="width:${st.avg||0}%"></i></div><button type="button" class="btn ghost sm" data-lang-act="langNewRecord" data-skill="${s.id}">＋ ثبت نمره</button></article>`;}).join('')}</div><div class="lang-actions lang-skill-actions"><button type="button" class="btn sm" data-lang-act="langNewMock">آزمون آزمایشی</button><button type="button" class="btn ghost sm" data-lang-act="langScrollWeaknesses">نقطه‌ضعف‌ها</button><button type="button" class="btn ghost sm" data-lang-act="langScrollIdeas">ایده‌پردازی</button></div></section><section class="card lang-content-card" id="langProgressChart"><div class="sec-h"><span class="sec-t">نمودار پیشرفت</span><button type="button" class="btn ghost sm" data-lang-act="langNewRecord">＋ ثبت نمره</button></div>${langChart()}</section>${langRecordsBlock()}<section class="card lang-content-card" id="langWeaknesses"><div class="sec-h"><span class="sec-t">نقطه‌ضعف‌ها</span><span class="hint">کوچک‌ترین میانگین‌ها</span></div>${langWeaknesses()}</section>${langMocksBlock()}<div id="langIdeas">${langIdeasBlock()}</div></div>`;
}

function renderLanguage(){
  if(typeof S==='undefined'||!S)return;
  langData();langCurrent();langLanguageBar();
  const plan=$('#langPlan'),vocab=$('#langVocab'),skills=$('#langSkills');if(!plan||!vocab||!skills)return;
  plan.innerHTML=langPlan();vocab.innerHTML=langVocab();skills.innerHTML=langSkills();
  document.querySelectorAll('[data-lang-tab]').forEach(b=>{const on=b.dataset.langTab===langState.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');});
  ['plan','vocab','skills'].forEach(tab=>{const el=$('#lang'+tab.charAt(0).toUpperCase()+tab.slice(1));if(el)el.hidden=tab!==langState.tab;});
}

/* Modal markup is generated once, outside the view container so the existing
   view guard never removes it. */
function langModal(id,title,body){const formId=id.replace(/Modal$/,'')+'Form';return `<div class="overlay lang-overlay" id="${id}"><form class="modalcard lang-modal" id="${formId}"><div class="mtitle"><span>${esc(title)}</span><button type="button" class="del" data-lang-act="langCloseModal" data-id="${id}" aria-label="بستن">${ic('x','sm')}</button></div>${body}<div class="modal-actions"><button type="submit" class="btn">ذخیره</button><button type="button" class="btn ghost" data-lang-act="langCloseModal" data-id="${id}">انصراف</button></div></form></div>`;}
function langEnsureModals(){
  if(document.getElementById('langModals'))return;
  const skillOptions=LANG_SKILLS.map(s=>({value:s.id,n:s.n+' · '+s.fa}));
  const levelOptions=LANG_LEVELS.map(x=>({value:x,n:x}));
  const statusOptions=[{value:'new',n:'جدید'},{value:'learning',n:'در حال یادگیری'},{value:'known',n:'یاد گرفته شده'}];
  const topicOptions=[{value:'',n:'بدون موضوع'},...langData().topics.map(t=>({value:t.title,n:t.title}))];
  const vocabOptions=[{value:'',n:'انتخاب لغت'},...langData().vocab.map(v=>({value:v.id,n:v.word+' — '+(v.translation||'')}))];
  const modals=[
    langModal('langLanguageModal','زبان جدید',[
      langInput('langLanguageId','id','hidden',''),
      langField('نام زبان',langInput('langName','name','text','','required placeholder="مثلاً انگلیسی"')),
      langField('سطح',langSelect('langLevel','level',[{value:'',n:'—'},...levelOptions],'')),
      langField('آزمون',langInput('langExam','exam','text','','placeholder="مثلاً TCF یا IELTS"')),
      langField('تاریخ آزمون',langInput('langExamDate','examDate','date','')),
      langField('هدف کلی (اختیاری)',langInput('langLanguageGoal','goal','text','','placeholder="مثلاً رسیدن به C1"')),
    ].join('')),
    langModal('langTaskModal','کار زبان',[
      langInput('langTaskId','id','hidden',''),
      langField('زبان',langLanguageField('langTaskLanguage','')),
      langField('عنوان',langInput('langTaskTitle','title','text','','required')),
      langField('تاریخ شروع',langInput('langTaskDate','date','date',TODAY,'required')),
      langField('تکرار',langSelect('langTaskFrequency','frequency',[{value:'once',n:'یک‌بار'},{value:'daily',n:'روزانه'},{value:'weekly',n:'هفتگی'}],'once')),
      langField('روزهای هفتگی (برای تکرار هفتگی)',`<div class="lang-day-checks">${JDAYS.map((n,i)=>`<label><input type="checkbox" name="days" value="${i}"> ${n}</label>`).join('')}</div>`),
      langField('نوع کار',langSelect('langTaskKind','kind',[{value:'study',n:'مطالعه'},{value:'work',n:'کار'},{value:'vocab',n:'واژگان'},{value:'resource',n:'منبع'}],'study')),
      langField('مهارت (اختیاری)',langSelect('langTaskSkill','skill',[{value:'',n:'بدون مهارت'},...skillOptions],'')) ,
      langField('هدف مرتبط',langSelect('langTaskGoal','goalId',langGoalOptionsFor(),'')),
      langField('تکلیف کلاس',`<label class="lang-check-line"><input type="checkbox" name="isClass"> تکلیف کلاس</label>`),
      langField('مدت (دقیقه)',langInput('langTaskMinutes','minutes','number','30','min="1" max="600" required')),
      langField('یادداشت',langTextArea('langTaskNote','note','')),
    ].join('')),
    langModal('langGoalModal','هدف زبان',[
      langInput('langGoalId','id','hidden',''),
      langField('زبان',langLanguageField('langGoalLanguage','')),
      langField('عنوان هدف',langInput('langGoalTitle','title','text','','required')),
      langField('دوره',langSelect('langGoalPeriod','period',[{value:'day',n:'روزانه'},{value:'week',n:'هفتگی'},{value:'month',n:'ماهانه'}],'week')),
      langField('هدف و واحد',`<div class="lang-two-fields">${langInput('langGoalTarget','target','number','10','min="1" required')}${langInput('langGoalUnit','unit','text','','placeholder="مثلاً کارت یا ساعت"')}</div>`),
      langField('پیشرفت فعلی',langInput('langGoalCurrent','current','number','0','min="0"')),
    ].join('')),
    langModal('langResourceModal','منبع زبان',[
      langInput('langResourceId','id','hidden',''),
      langField('زبان',langLanguageField('langResourceLanguage','')),
      langField('عنوان',langInput('langResourceTitle','title','text','','required')),
      langField('نوع',langSelect('langResourceType','type',[{value:'کتاب',n:'کتاب'},{value:'پادکست',n:'پادکست'},{value:'فیلم',n:'فیلم'},{value:'سایت',n:'سایت'},{value:'دیگر',n:'دیگر'}],'کتاب')),
      langField('مهارت‌ها',`<div class="lang-day-checks lang-skill-checks">${LANG_SKILLS.map(s=>`<label><input type="checkbox" name="skills" value="${s.id}"> ${s.n}</label>`).join('')}</div>`),
      langField('وضعیت',langSelect('langResourceStatus','status',[{value:'در حال استفاده',n:'در حال استفاده'},{value:'انجام‌شده',n:'انجام‌شده'},{value:'بعدها',n:'بعدها'}],'در حال استفاده')),
      langField('تا کجا؟ (اختیاری)',langInput('langResourceTo','to','text','','placeholder="مثلاً فصل ۲"')),
      langField('از کجا؟ (اختیاری)',langInput('langResourceFrom','from','text','','placeholder="مثلاً بخش ۱"')),
      langField('واحد (مثلاً تست، فصل، قسمت)',langInput('langResourceUnit','unit','text','')),
      langField('لینک',langInput('langResourceUrl','url','url','','placeholder="https://"')),
      langField('یادداشت',langTextArea('langResourceNote','note','')),
    ].join('')),
    langModal('langVocabModal','لغت جدید',[
      langInput('langVocabId','id','hidden',''),
      langField('زبان',langLanguageField('langVocabLanguage','')),
      langField('لغت',langInput('langVocabWord','word','text','','required dir="ltr"')),
      langField('معنا',langInput('langVocabTranslation','translation','text','')),
      langField('موضوع',langSelect('langVocabTopic','topic',topicOptions,'')),
      langField('سطح',langSelect('langVocabLevel','level',levelOptions,'B1')),
      langField('وضعیت یادگیری',langSelect('langVocabStatus','status',statusOptions,'new')),
      langField('تاریخ مرور',langInput('langVocabReviewDate','reviewDate','date',TODAY)),
      langField('یادداشت',langTextArea('langVocabNote','note','')),
    ].join('')),
    langModal('langGrammarModal','نکته‌ی گرامر',[
      langInput('langGrammarId','id','hidden',''),
      langField('زبان',langLanguageField('langGrammarLanguage','')),
      langField('عنوان نکته',langInput('langGrammarTitle','title','text','','required dir="ltr"')),
      langField('موضوع',langSelect('langGrammarTopic','topic',topicOptions,'')),
      langField('سطح',langSelect('langGrammarLevel','level',levelOptions,'B1')),
      langField('وضعیت',langSelect('langGrammarStatus','status',statusOptions,'new')),
      langField('تاریخ مرور',langInput('langGrammarReviewDate','reviewDate','date',TODAY)),
      langField('توضیح / مثال',langTextArea('langGrammarNote','note','')),
    ].join('')),
    langModal('langTopicModal','موضوع جدید',[
      langInput('langTopicId','id','hidden',''),
      langField('زبان',langLanguageField('langTopicLanguage','')),
      langField('عنوان موضوع',langInput('langTopicTitle','title','text','','required')),
    ].join('')),
    langModal('langRecordModal','ثبت نمره‌ی مهارت',[
      langInput('langRecordId','id','hidden',''),
      langField('زبان',langLanguageField('langRecordLanguage','')),
      langField('مهارت',langSelect('langRecordSkill','skill',skillOptions,'Reading')),
      langField('نمره (از ۱۰۰)',langInput('langRecordScore','score','number','','min="0" max="100" required')),
      langField('تاریخ',langInput('langRecordDate','date','date',TODAY,'required')),
      langField('یادداشت',langTextArea('langRecordNote','note','')),
    ].join('')),
    langModal('langMockModal','آزمون آزمایشی',[
      langInput('langMockId','id','hidden',''),
      langField('زبان',langLanguageField('langMockLanguage','')),
      langField('عنوان آزمون',langInput('langMockTitle','title','text','','required')),
      langField('تاریخ',langInput('langMockDate','date','date',TODAY)),
      langField('مدت (دقیقه)',langInput('langMockDuration','duration','number','','min="0"')),
      `<div class="lang-mock-form-grid">${LANG_SKILLS.map(s=>langField(s.n,langInput('langMockScore'+s.id,'score_'+s.id,'number','','min="0" max="100"'))).join('')}</div>`,
    ].join('')),
    langModal('langIdeaModal','ایده‌ی جدید',[
      langInput('langIdeaId','id','hidden',''),
      langField('زبان',langLanguageField('langIdeaLanguage','')),
      langField('عنوان',langInput('langIdeaTitle','title','text','','required')),
      langField('توضیح / جمله‌ی نمونه',langTextArea('langIdeaContent','content','')),
    ].join('')),
    langModal('langIdeaVocabModal','لغت برای ایده‌پردازی',[
      langField('زبان',langLanguageField('langIdeaVocabLanguage','')),
      langField('لغت',langSelect('langIdeaVocab','vocabId',vocabOptions,'')),
    ].join('')),
  ];
  const wrap=document.createElement('div');wrap.id='langModals';wrap.innerHTML=modals.join('');document.body.appendChild(wrap);
}
function langOpenModal(id){
  langEnsureModals();langData();
  document.querySelectorAll('.lang-language-field').forEach(s=>{const old=s.value;s.innerHTML=langLanguageOptions(old||(langCurrent()&&langCurrent().id));});
  langRefreshTaskGoals();
  const topicOptions=[{value:'',n:'بدون موضوع'},...langData().topics.map(t=>({value:t.title,n:t.title}))];
  ['langVocabTopic','langGrammarTopic'].forEach(id=>{const s=document.getElementById(id);if(s){const old=s.value;s.innerHTML=topicOptions.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(topicOptions.some(o=>o.value===old))s.value=old;}});
  langRefreshIdeaVocab();
  const el=document.getElementById(id);if(el)el.classList.add('open');
  setTimeout(()=>{if(window.syncPolishUI)window.syncPolishUI();},0);
}
function langCloseModal(id){const el=document.getElementById(id);if(el)el.classList.remove('open');}
function langSet(form,name,value){if(!form)return;const el=form.elements.namedItem(name);if(!el)return;if(el.tagName==='SELECT'&&value!=null&&value!==''&&![...el.options].some(o=>o.value===String(value)))ensureSelectValue(el,String(value),String(value));el.value=value==null?'':value;}
function langCheck(form,name,values){if(!form)return;form.querySelectorAll(`[name="${name}"]`).forEach(x=>{x.checked=values.map(String).includes(x.value);});}
function langFormValues(form){const fd=new FormData(form),get=n=>String(fd.get(n)||'').trim();return{fd,get};}
function langRequireLanguage(get){const id=get('languageId');if(!id){toast('اول یک زبان اضافه کن');return null;}return id;}
function langOpenEditor(kind,id){
  const d=langData(),item=({
    task:d.tasks,vocab:d.vocab,grammar:d.grammar,resource:d.resources,goal:d.goals,record:d.records,mock:d.mocks,topic:d.topics,
  }[kind]||[]).find(x=>x.id===id);if(!item)return;
  if(kind==='task'){
    langOpenModal('langTaskModal');const f=$('#langTaskForm');langSet(f,'id',id);langSet(f,'languageId',item.languageId);langRefreshTaskGoals();langSet(f,'title',item.title);langSet(f,'date',item.date);langSet(f,'frequency',item.frequency||'once');langCheck(f,'days',item.days||[]);langSet(f,'kind',item.kind||'study');langSet(f,'skill',item.skill||'');langSet(f,'goalId',item.goalId||'');langSet(f,'minutes',item.minutes||30);langSet(f,'note',item.note||'');const classCheck=f.elements.namedItem('isClass');if(classCheck)classCheck.checked=!!item.isClass;
  }else if(kind==='goal'){
    langOpenModal('langGoalModal');const f=$('#langGoalForm');['id','languageId','title','period','target','unit','current'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='resource'){
    langOpenModal('langResourceModal');const f=$('#langResourceForm');['id','languageId','title','type','status','from','to','unit','url','note'].forEach(n=>langSet(f,n,item[n]));langCheck(f,'skills',item.skills||[]);
  }else if(kind==='vocab'){
    langOpenModal('langVocabModal');const f=$('#langVocabForm');['id','languageId','word','translation','topic','level','status','reviewDate','note'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='grammar'){
    langOpenModal('langGrammarModal');const f=$('#langGrammarForm');['id','languageId','title','topic','level','status','reviewDate','note'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='topic'){
    langOpenModal('langTopicModal');const f=$('#langTopicForm');['id','languageId','title'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='record'){
    langOpenModal('langRecordModal');const f=$('#langRecordForm');['id','languageId','skill','score','date','note'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='mock'){
    langOpenModal('langMockModal');const f=$('#langMockForm');['id','languageId','title','date','duration'].forEach(n=>langSet(f,n,item[n]));LANG_SKILLS.forEach(s=>langSet(f,'score_'+s.id,item.scores&&item.scores[s.id]));
  }
}
function langDelete(kind,id){
  const d=langData(),map={task:'tasks',vocab:'vocab',grammar:'grammar',resource:'resources',goal:'goals',record:'records',mock:'mocks',idea:'ideas',topic:'topics'};
  if(!map[kind])return;if(!window.confirm('این مورد از بخش زبان حذف شود؟'))return;
  d[map[kind]]=d[map[kind]].filter(x=>x.id!==id);save();toast('مورد حذف شد');
}
function langReviewAnswer(good){
  const items=langReviewItems(langState.flashAll);if(!items.length)return;const item=items[Math.min(langState.flashIndex,items.length-1)],d=langData(),list=item.type==='vocab'?d.vocab:d.grammar,original=list.find(x=>x.id===item.id);if(!original)return;
  const box=good?Math.min(5,Number(original.box||1)+1):1;original.box=box;original.status=good&&box>=5?'known':'learning';original.reviewDate=addDays(TODAY,LANG_REVIEW_DAYS[box-1]);langState.flashIndex=(langState.flashIndex+1)%Math.max(1,items.length);langState.flashFlipped=false;save();toast(good?'کارت به جعبه‌ی بعدی رفت':'کارت برای مرور دوباره ثبت شد');
}
function langStartTimer(id,date){
  const t=langData().tasks.find(x=>x.id===id);if(!t)return;
  if(langState.timer)clearInterval(langState.timer.interval);
  langState.timer={id,date,started:Date.now(),elapsed:0,running:true,interval:null};
  langState.timer.interval=setInterval(()=>{const tm=langState.timer;if(!tm||!tm.running)return;tm.elapsed=Math.floor((Date.now()-tm.started)/1000);const el=$('#langTimerClock');if(el){const total=tm.elapsed;el.textContent=fa(String(Math.floor(total/60)).padStart(2,'0'))+':'+fa(String(total%60).padStart(2,'0'));}else clearInterval(tm.interval);},1000);
  renderLanguage();toast('تایمر مطالعه شروع شد');
}
function langStopTimer(){
  const tm=langState.timer;if(!tm)return;clearInterval(tm.interval);tm.elapsed=Math.max(0,Math.floor((Date.now()-tm.started)/1000));tm.running=false;
  const t=langData().tasks.find(x=>x.id===tm.id);if(t){const minutes=Math.max(1,Math.round(tm.elapsed/60));if(!t.doneDates)t.doneDates={};if(!t.doneMinutes)t.doneMinutes={};t.doneDates[tm.date]=true;t.doneMinutes[tm.date]=minutes;if(t.frequency!=='daily'&&t.frequency!=='weekly'){t.done=true;t.doneDate=tm.date;}}
  langState.timer=null;save();toast('زمان مطالعه ثبت شد');
}
function langCancelTimer(){if(langState.timer)clearInterval(langState.timer.interval);langState.timer=null;renderLanguage();}

/* Delegated actions keep this module independent from the planner's existing
   data-act dispatcher. */
document.addEventListener('click',e=>{
  const tab=e.target.closest&&e.target.closest('[data-lang-tab]');if(tab){langState.tab=tab.dataset.langTab;langState.flashFlipped=false;renderLanguage();return;}
  const el=e.target.closest&&e.target.closest('[data-lang-act]');if(!el)return;const a=el.dataset.langAct,id=el.dataset.id;
  if(a==='langCloseModal'){langCloseModal(el.dataset.id);return;}
  if(a==='langNewLanguage'){langOpenModal('langLanguageModal');const f=$('#langLanguageForm');if(f)f.reset();langSet(f,'id','');return;}
  if(a==='langEditLanguage'){langOpenModal('langLanguageModal');const l=langData().languages.find(x=>x.id===id);if(!l)return;const f=$('#langLanguageForm');['id','name','level','exam','examDate','goal'].forEach(n=>langSet(f,n,l[n]));return;}
  if(a==='langDeleteLanguage'){
    const l=langData().languages.find(x=>x.id===id);if(!l)return;if(!window.confirm('زبان «'+l.name+'» و همه‌ی برنامه، واژگان، منابع و آزمون‌های مرتبط با آن حذف شوند؟'))return;
    const d=langData();if(langState.timer){clearInterval(langState.timer.interval);langState.timer=null;};['vocab','grammar','topics','goals','tasks','resources','records','mocks','ideas'].forEach(k=>{d[k]=d[k].filter(x=>x.languageId!==id);});d.languages=d.languages.filter(x=>x.id!==id);langState.languageId=null;langState.topic='all';save();toast('زبان و داده‌های مرتبط حذف شد');return;
  }
  if(a==='langPlanMode'){langState.planMode=el.dataset.mode;renderLanguage();return;}
  if(a==='langDateShift'){langShift(Number(el.dataset.dir));renderLanguage();return;}
  if(a==='langToday'){langState.ref=TODAY;renderLanguage();return;}
  if(a==='langTaskToggle'){langToggleTask(id,el.dataset.date);return;}
  if(a==='langNewTask'){langOpenModal('langTaskModal');const f=$('#langTaskForm');f.reset();langSet(f,'id','');langSet(f,'date',langState.ref);langSet(f,'languageId',langCurrent()&&langCurrent().id);langRefreshTaskGoals();return;}
  if(a==='langNewGoal'){langOpenModal('langGoalModal');const f=$('#langGoalForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewResource'){langOpenModal('langResourceModal');const f=$('#langResourceForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewVocab'){langOpenModal('langVocabModal');const f=$('#langVocabForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'reviewDate',TODAY);return;}
  if(a==='langNewGrammar'){langOpenModal('langGrammarModal');const f=$('#langGrammarForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'reviewDate',TODAY);return;}
  if(a==='langNewTopic'){langOpenModal('langTopicModal');const f=$('#langTopicForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewRecord'){langOpenModal('langRecordModal');const f=$('#langRecordForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'skill',el.dataset.skill||'Reading');langSet(f,'date',TODAY);return;}
  if(a==='langNewMock'){langOpenModal('langMockModal');const f=$('#langMockForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'date',TODAY);return;}
  if(a==='langNewIdea'){langOpenModal('langIdeaModal');const f=$('#langIdeaForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewIdeaFromVocab'){langOpenModal('langIdeaVocabModal');const f=$('#langIdeaVocabForm');f.reset();langSet(f,'languageId',langCurrent()&&langCurrent().id);langRefreshIdeaVocab();return;}
  if(a==='langEdit'){langOpenEditor(el.dataset.kind,id);return;}
  if(a==='langDelete'){langDelete(el.dataset.kind,id);return;}
  if(a==='langStartReview'){langState.tab='vocab';langState.vocabView='boxes';langState.flashAll=false;langState.flashIndex=0;renderLanguage();return;}
  if(a==='langOpenWeek'){langState.planMode='week';langState.ref=el.dataset.date;renderLanguage();return;}
  if(a==='langVocabView'){langState.vocabView=el.dataset.view;langState.flashIndex=0;langState.flashAll=false;renderLanguage();return;}
  if(a==='langTopicFilter'){langState.topic=el.dataset.topic;renderLanguage();return;}
  if(a==='langFlashAll'){langState.flashAll=true;langState.flashIndex=0;renderLanguage();return;}
  if(a==='langFlashShow'){langState.flashFlipped=!langState.flashFlipped;renderLanguage();return;}
  if(a==='langFlashNext'){langState.flashIndex++;langState.flashFlipped=false;renderLanguage();return;}
  if(a==='langFlashAgain'){langReviewAnswer(false);return;}
  if(a==='langFlashGood'){langReviewAnswer(true);return;}
  if(a==='langUseVocab'){
    const v=langData().vocab.find(x=>x.id===id);if(!v)return;langData().ideas.push({id:langUid('li'),languageId:v.languageId,vocabId:v.id,title:v.word,content:v.translation||'',used:false,createdAt:TODAY});save();toast('لغت به ایده‌پردازی اضافه شد');return;
  }
  if(a==='langIdeaFilter'){langState.ideaFilter=el.dataset.filter;renderLanguage();return;}
  if(a==='langIdeaToggle'){const i=langData().ideas.find(x=>x.id===id);if(i){i.used=!i.used;save();}return;}
  if(a==='langTimerStart'){langStartTimer(id,el.dataset.date);return;}
  if(a==='langTimerStop'){langStopTimer();return;}
  if(a==='langTimerCancel'){langCancelTimer();return;}
  if(a==='langScrollWeaknesses'){const x=$('#langWeaknesses');if(x)x.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(a==='langScrollIdeas'){const x=$('#langIdeas');if(x)x.scrollIntoView({behavior:'smooth',block:'start'});return;}
});

document.addEventListener('change',e=>{
  if(e.target.id==='langLanguageSelect'){if(langState.timer){clearInterval(langState.timer.interval);langState.timer=null;}langState.languageId=e.target.value;langState.flashIndex=0;langState.topic='all';langState.vocabQuery='';langState.vocabStatus='all';langState.vocabLevel='all';renderLanguage();}
  if(e.target.id==='langTaskLanguage')langRefreshTaskGoals();
  if(e.target.id==='langVocabStatusFilter'){langState.vocabStatus=e.target.value;renderLanguage();}
  if(e.target.id==='langVocabLevelFilter'){langState.vocabLevel=e.target.value;renderLanguage();}
  if(e.target.id==='langIdeaVocabLanguage')langRefreshIdeaVocab();
  if(e.target.id==='langIdeaVocab'&&e.target.value){const v=langData().vocab.find(x=>x.id===e.target.value);if(v){langState.languageId=v.languageId;langData().ideas.push({id:langUid('li'),languageId:v.languageId,vocabId:v.id,title:v.word,content:v.translation||'',used:false,createdAt:TODAY});langCloseModal('langIdeaVocabModal');save();toast('لغت به ایده‌پردازی اضافه شد');}}
});

document.addEventListener('input',e=>{
  if(e.target.id!=='langVocabSearch')return;
  langState.vocabQuery=e.target.value;const pos=e.target.selectionStart;renderLanguage();const next=document.getElementById('langVocabSearch');if(next){next.focus();try{next.setSelectionRange(pos,pos);}catch(err){}}
});

document.addEventListener('submit',e=>{
  const f=e.target,formId=f.getAttribute('id')||'';if(!formId.startsWith('lang')||!formId.endsWith('Form'))return;e.preventDefault();
  const {fd,get}=langFormValues(f),id=get('id');
  if(formId==='langLanguageForm'){
    const name=get('name');if(!name){toast('نام زبان را بنویس');return;}const d=langData(),existing=d.languages.find(l=>l.id===id);const row={id:id||langUid('ll'),name,level:get('level'),exam:get('exam'),examDate:get('examDate'),goal:get('goal')};if(existing)Object.assign(existing,row);else d.languages.push(row);langState.languageId=row.id;langCloseModal('langLanguageModal');save();toast('زبان ذخیره شد');return;
  }
  const languageId=langRequireLanguage(get);if(!languageId)return;langState.languageId=languageId;const d=langData();
  if(formId==='langTaskForm'){
    const title=get('title');if(!title)return;const row={id:id||langUid('lt'),languageId,title,date:get('date'),frequency:get('frequency')||'once',days:fd.getAll('days').map(Number),kind:get('kind')||'study',skill:get('skill'),goalId:get('goalId')||null,isClass:fd.get('isClass')==='on',minutes:Math.max(1,Number(get('minutes'))||30),note:get('note'),doneDates:id&&d.tasks.find(t=>t.id===id)?d.tasks.find(t=>t.id===id).doneDates||{}:{},doneMinutes:id&&d.tasks.find(t=>t.id===id)?d.tasks.find(t=>t.id===id).doneMinutes||{}:{}};const old=d.tasks.find(t=>t.id===id);if(old)Object.assign(old,row);else d.tasks.push(row);langCloseModal('langTaskModal');
  }else if(formId==='langGoalForm'){
    const row={id:id||langUid('lg'),languageId,title:get('title'),period:get('period')||'week',target:Math.max(1,Number(get('target'))||1),unit:get('unit'),current:Math.max(0,Number(get('current'))||0)};const old=d.goals.find(x=>x.id===id);if(old)Object.assign(old,row);else d.goals.push(row);langCloseModal('langGoalModal');
  }else if(formId==='langResourceForm'){
    const url=get('url');if(url&&!langSafeUrl(url)){toast('لینک باید با https:// یا http:// شروع شود');return;}const row={id:id||langUid('lr'),languageId,title:get('title'),type:get('type'),skills:fd.getAll('skills'),status:get('status'),from:get('from'),to:get('to'),unit:get('unit'),url,note:get('note')};const old=d.resources.find(x=>x.id===id);if(old)Object.assign(old,row);else d.resources.push(row);langCloseModal('langResourceModal');
  }else if(formId==='langVocabForm'||formId==='langGrammarForm'){
    const isVocab=formId==='langVocabForm',list=isVocab?d.vocab:d.grammar,prefix=isVocab?'langVocab':'langGrammar',title=get(isVocab?'word':'title');if(!title)return;const row={id:id||langUid(isVocab?'lv':'lgr'),languageId,...(isVocab?{word:title,translation:get('translation')}:{title}),topic:get('topic'),level:get('level'),status:get('status')||'new',reviewDate:get('reviewDate')||TODAY,note:get('note'),box:id&&list.find(x=>x.id===id)?list.find(x=>x.id===id).box||1:1};const old=list.find(x=>x.id===id);if(old)Object.assign(old,row);else list.push(row);langCloseModal(prefix+'Modal');
  }else if(formId==='langTopicForm'){
    const title=get('title');if(!title)return;const row={id:id||langUid('ltop'),languageId,title};const old=d.topics.find(x=>x.id===id);if(old)Object.assign(old,row);else d.topics.push(row);langCloseModal('langTopicModal');
  }else if(formId==='langRecordForm'){
    const score=Math.max(0,Math.min(100,Number(get('score'))));if(!get('score')&&get('score')!=='0'){toast('نمره را وارد کن');return;}const row={id:id||langUid('lrec'),languageId,skill:get('skill'),score,date:get('date')||TODAY,note:get('note')};const old=d.records.find(x=>x.id===id);if(old)Object.assign(old,row);else d.records.push(row);langCloseModal('langRecordModal');
  }else if(formId==='langMockForm'){
    const scores={};LANG_SKILLS.forEach(s=>{const v=get('score_'+s.id);if(v!=='')scores[s.id]=Math.max(0,Math.min(100,Number(v)));});const row={id:id||langUid('lm'),languageId,title:get('title'),date:get('date')||TODAY,duration:Number(get('duration'))||0,scores};const old=d.mocks.find(x=>x.id===id);if(old)Object.assign(old,row);else d.mocks.push(row);langCloseModal('langMockModal');
  }else if(formId==='langIdeaForm'){
    const row={id:id||langUid('li'),languageId,title:get('title'),content:get('content'),used:false,createdAt:TODAY};d.ideas.push(row);langCloseModal('langIdeaModal');
  }else return;
  save();toast('تغییرات زبان ذخیره شد');
});

langEnsureModals();
