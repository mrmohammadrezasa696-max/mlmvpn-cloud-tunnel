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
const LANG_STATUSES=[
  {value:'all',n:'همه'},
  {value:'new',n:'تازه'},
  {value:'learning',n:'در حال یادگیری'},
  {value:'nearly',n:'تقریباً بلد'},
  {value:'known',n:'یاد گرفتم'},
];
const LANG_REVIEW_DAYS=[1,2,4,8,16];
const LANG_TASK_SKILLS=[...LANG_SKILLS,{id:'vocab_grammar',n:'لغت و گرامر',fa:'واژگان و گرامر'}];
const LANG_GOAL_TYPES=[
  {value:'manual',n:'پیشرفت دستی'},
  {value:'study_hours',n:'ساعت مطالعه یک مهارت'},
  {value:'practice',n:'تمرین یا آزمون یک مهارت'},
  {value:'new_vocab',n:'لغت تازه'},
  {value:'checked_tasks',n:'کارهای تیک‌خورده این هدف'},
];
const LANG_ERROR_LABELS={fluency:'روانی',pronunciation:'تلفظ',grammar:'گرامر',tense:'زمان',vocabulary:'واژگان',preposition:'حرف اضافه',spelling:'املا',cohesion:'انسجام',answer:'پاسخ'};
const LANG_RESOURCE_TYPES=[{value:'کتاب',n:'کتاب'},{value:'پادکست',n:'پادکست'},{value:'فیلم',n:'فیلم'},{value:'ویدیو',n:'ویدیو'},{value:'اپ',n:'اپ'},{value:'سایت',n:'سایت'},{value:'دوره',n:'دوره'},{value:'PDF',n:'PDF'},{value:'لینک',n:'لینک'},{value:'دیگر',n:'دیگر'}];
let langState={tab:'plan',planMode:'day',ref:TODAY,vocabView:'list',topic:'all',vocabQuery:'',vocabStatus:'all',vocabLevel:'all',flashIndex:0,flashFlipped:false,flashAll:false,ideaFilter:'all',skill:'Reading',skillView:'all',planSection:'plan',resourceSkill:'all',resourceType:'all',resourceQuery:'',topicOpen:null,languageId:null,timer:null};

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
  return[{value:'',n:'بدون هدف'},...langData().goals.filter(g=>g.languageId===lid).map(g=>({value:g.id,n:g.title||LANG_GOAL_TYPES.find(t=>t.value===g.type)?.n||'هدف'}))];
}
function langRefreshTaskGoals(){
  const language=document.getElementById('langTaskLanguage'),select=document.getElementById('langTaskGoal');if(!language||!select)return;const old=select.value,options=langGoalOptionsFor(language.value);select.innerHTML=options.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(options.some(o=>o.value===old))select.value=old;
}
function langRefreshIdeaVocab(){
  const language=document.getElementById('langIdeaVocabLanguage'),select=document.getElementById('langIdeaVocab');if(!language||!select)return;
  const lid=language.value||(langCurrent()&&langCurrent().id),old=select.value,rows=langData().vocab.filter(v=>v.languageId===lid),options=[{value:'',n:'انتخاب لغت'},...rows.map(v=>({value:v.id,n:v.word+' — '+(v.translation||'')}))];
  select.innerHTML=options.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(rows.some(v=>v.id===old))select.value=old;
  const chips=document.getElementById('langIdeaVocabChips');if(chips){const checked=[...chips.querySelectorAll('input:checked')].map(x=>x.value);chips.innerHTML=rows.map(v=>`<label class="lang-chip-check"><input type="checkbox" name="vocabIds" value="${esc(v.id)}" ${checked.includes(v.id)?'checked':''}> ${esc(v.word)}</label>`).join('');}
}
function langRefreshIdeaOptions(){
  const select=document.getElementById('langIdeaIdeaId');if(!select)return;const form=select.closest('form'),current=form&&form.elements.namedItem('id')&&form.elements.namedItem('id').value,old=select.value;
  const rows=langData().ideas.filter(i=>i.id!==current);select.innerHTML=[{value:'',n:'—'},...rows.map(i=>({value:i.id,n:i.title||i.content||'ایده'}))].map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(rows.some(i=>i.id===old))select.value=old;
}
function langAddIdeaFromVocab(v,category){
  if(!v)return;const d=langData();let idea=d.ideas.find(i=>i.vocabId===v.id&&i.languageId===v.languageId);
  if(idea){idea.category=category||idea.category||'';}else d.ideas.push({id:langUid('li'),languageId:v.languageId,vocabId:v.id,title:v.word,content:v.translation||'',category:category||'',used:false,createdAt:TODAY});
  langState.skillView='ideas';langCloseModal('langIdeaVocabModal');save();renderLanguage();toast('لغت به ایده‌پردازی اضافه شد');
}
/* The label is linked to its control so screen readers announce it.
   The control id is read out of the markup that was passed in. */
function langField(label,control,extra){
  const idm=String(control||'').match(/\bid="([^"]+)"/);
  const forAttr=idm?` for="${idm[1]}"`:'';
  return `<div class="fld ${extra||''}"${extra?` data-field-group="${esc(extra)}"`:''}><label${forAttr}>${label}</label>${control}</div>`;
}
function langInput(id,name,type,value,extra){return `<input id="${id}" name="${name}" type="${type||'text'}" value="${esc(value==null?'':value)}" ${extra||''}>`;}
function langTextArea(id,name,value,extra){return `<textarea id="${id}" name="${name}" rows="3" ${extra||''}>${esc(value==null?'':value)}</textarea>`;}
function langSelect(id,name,options,value,extra){return `<select id="${id}" name="${name}" ${extra||''}>${options.map(o=>{const v=typeof o==='string'?o:o.value;const n=typeof o==='string'?o:o.n;return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(n)}</option>`;}).join('')}</select>`;}
function langEmpty(text,action){
  const attrs=action&&action.skill?` data-skill="${esc(action.skill)}"`:'';
  return `<div class="empty lang-empty">${esc(text)}${action?` <button type="button" class="btn sm" data-lang-act="${action.act}"${attrs}>${esc(action.label)}</button>`:''}</div>`;
}
function langDateLabel(d){try{return jd(d)+' · '+jwd(d);}catch(e){return d;}}
function langStatus(value){
  if(value==='almost'||value==='nearlyKnown'||value==='nearly_known')return 'nearly';
  return value||'new';
}
function langStatusLabel(value){
  const status=langStatus(value),item=LANG_STATUSES.find(x=>x.value===status);
  return item?item.n:status==='new'?'تازه':status;
}
function langStatusOptions(includeAll){
  return LANG_STATUSES.filter(x=>includeAll||x.value!=='all');
}
function langSpeakerButton(text){
  return `<button type="button" class="lang-speak" data-lang-act="langSpeak" data-text="${esc(text)}" aria-label="پخش تلفظ ${esc(text)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`;
}
function langSpeak(text){
  const value=String(text||'').trim();if(!value)return;
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){toast('پخش صدا در این مرورگر در دسترس نیست');return;}
  window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(value);utterance.lang='en-US';utterance.rate=.9;window.speechSynthesis.speak(utterance);
}
async function langPasteQuick(){
  if(!navigator.clipboard||!navigator.clipboard.readText){toast('دسترسی به کلیپ‌بورد در دسترس نیست');return;}
  try{
    const text=(await navigator.clipboard.readText()).trim();if(!text)return;
    const word=document.getElementById('langQuickWord'),translation=document.getElementById('langQuickTranslation');
    if(word){const parts=text.split(/\t|\s+[–-]\s+/);word.value=parts.shift()||text;if(translation&&parts.length)translation.value=parts.join(' – ');word.focus();}
  }catch(e){toast('خواندن کلیپ‌بورد ممکن نشد؛ می‌توانی متن را دستی بچسبانی');}
}
function langQuickSave(){
  const current=langCurrent();if(!current){toast('اول یک زبان اضافه کن');return;}
  const word=document.getElementById('langQuickWord'),translation=document.getElementById('langQuickTranslation'),topic=document.getElementById('langQuickTopic');
  if(!word||!word.value.trim()){toast('لغت را وارد کن');word&&word.focus();return;}
  const d=langData();d.vocab.push({id:langUid('lv'),languageId:current.id,word:word.value.trim(),translation:translation?translation.value.trim():'',topic:topic?topic.value:'',level:'B1',status:'new',reviewDate:TODAY,note:'',box:1,createdAt:TODAY});save();langState.vocabView='list';renderLanguage();toast('لغت سریع اضافه شد');
}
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
  if(!t.date){if(t.frequency==='daily')return true;if(t.frequency==='weekly')return (Array.isArray(t.days)&&t.days.length?t.days:[0]).map(Number).includes(wIdxOf(d));return false;}
  if(d<t.date)return false;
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
  langData().tasks.filter(t=>t.languageId===lid&&!t.date&&t.frequency!=='daily'&&t.frequency!=='weekly').forEach(t=>out.push({task:t,date:from,done:langTaskDone(t,from),undated:true}));
  return out;
}
function langTaskDone(t,d){
  if(t.doneDates&&Object.prototype.hasOwnProperty.call(t.doneDates,d))return !!t.doneDates[d];
  return t.frequency!=='daily'&&t.frequency!=='weekly'&&!!t.done&&(!t.date||t.date===d);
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
function langSkillName(id){if(id==='vocab_grammar')return 'لغت و گرامر';const s=LANG_SKILLS.find(x=>x.id===id);return s?s.n+' · '+s.fa:id||'—';}
function langAvg(values){return values.length?Math.round(values.reduce((a,b)=>a+Number(b||0),0)/values.length):null;}
function langMockAverage(m){return langAvg(LANG_SKILLS.map(s=>m.scores&&m.scores[s.id]).filter(v=>v!==null&&v!==undefined&&v!==''));}
function langSkillStats(skill){
  const lid=langCurrent()&&langCurrent().id,d=langData(),values=[];
  d.records.filter(r=>r.languageId===lid&&r.skill===skill).forEach(r=>values.push({score:Number(r.score),date:r.date||TODAY}));
  d.mocks.filter(m=>m.languageId===lid&&m.scores&&m.scores[skill]!==undefined&&m.scores[skill]!=='').forEach(m=>values.push({score:Number(m.scores[skill]),date:m.date||TODAY}));
  values.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return{values,avg:langAvg(values.map(v=>v.score)),latest:values.length?values[values.length-1].score:null};
}
function langGoalInPeriod(date,goal){
  if(!date)return false;const ref=langState.ref||TODAY;
  if(goal.period==='day')return date===ref;if(goal.period==='week'){const r=langRange('week');return date>=r.first&&date<=r.last;}if(goal.period==='month'){const r=langRange('month');return date>=r.first&&date<=r.last;}return true;
}
function langGoalCurrent(goal){
  const d=langData(),type=goal.type||'manual';if(type==='manual')return Math.max(0,Number(goal.current)||0);
  if(type==='checked_tasks')return d.tasks.filter(t=>t.languageId===goal.languageId&&t.goalId===goal.id).reduce((n,t)=>n+Object.values(t.doneDates||{}).filter(Boolean).length+(t.frequency!=='daily'&&t.frequency!=='weekly'&&t.done?1:0),0);
  if(type==='new_vocab')return d.vocab.filter(v=>v.languageId===goal.languageId&&langGoalInPeriod(v.createdAt||v.reviewDate||TODAY,goal)).length;
  if(type==='study_hours')return d.tasks.filter(t=>t.languageId===goal.languageId&&(!goal.skill||t.skill===goal.skill)).reduce((n,t)=>n+Object.keys(t.doneMinutes||{}).filter(date=>langGoalInPeriod(date,goal)).reduce((m,date)=>m+Number(t.doneMinutes[date]||0),0),0)+d.records.filter(r=>r.languageId===goal.languageId&&(!goal.skill||r.skill===goal.skill)&&langGoalInPeriod(r.date,goal)).reduce((n,r)=>n+Number(r.minutes)||0,0);
  if(type==='practice')return d.records.filter(r=>r.languageId===goal.languageId&&(!goal.skill||r.skill===goal.skill)&&langGoalInPeriod(r.date,goal)).length+d.mocks.filter(m=>m.languageId===goal.languageId&&(!goal.skill||m.scores&&m.scores[goal.skill]!==undefined)&&langGoalInPeriod(m.date,goal)).length;
  return Math.max(0,Number(goal.current)||0);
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
function langNoLanguage(){return `<section class="card lang-no-language"><div class="sec-h"><span class="sec-t">زبان</span></div>${langEmpty('برای شروع برنامه، واژگان و آزمون، یک زبان اضافه کن.',{act:'langNewLanguage',label:'＋ افزودن زبان'})}</section>`;}

function langTaskRow(o){
  const t=o.task,d=o.date,done=o.done;
  return `<article class="lang-task ${done?'is-done':''}"><div class="lang-task-check"><button type="button" class="lang-round-check" data-lang-act="langTaskToggle" data-id="${esc(t.id)}" data-date="${esc(d)}" aria-label="${done?'بازگرداندن':'انجام'} ${esc(t.title)}">${done?ic('check','sm'):''}</button></div><div class="lang-task-body"><div class="lang-task-title">${esc(t.title)}</div><div class="lang-task-meta"><span>${esc(t.kind==='work'?'کار':t.kind==='vocab'?'واژگان':t.kind==='resource'?'منبع':'مطالعه')}</span>${t.skill?`<span>${esc(langSkillName(t.skill))}</span>`:''}${t.isClass?'<span>تکلیف کلاس</span>':''}<span>${fa(langTaskMinutes(t,d))} دقیقه</span></div>${t.note?`<div class="hint">${esc(t.note)}</div>`:''}</div><div class="lang-item-actions"><button type="button" class="btn ghost sm" data-lang-act="langTimerStart" data-id="${esc(t.id)}" data-date="${esc(d)}">شروع مطالعه</button><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="task" data-id="${esc(t.id)}" aria-label="ویرایش کار">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="task" data-id="${esc(t.id)}" aria-label="حذف کار">${ic('trash','sm')}</button></div></article>`;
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
  return `<div class="lang-goals"><div class="sec-h"><span class="sec-t">اهداف زبان</span><button type="button" class="btn ghost sm" data-lang-act="langNewGoal">＋ هدف جدید</button></div>${goals.length?`<div class="lang-goal-grid">${periods.map(([p,n])=>{const rows=goals.filter(g=>(g.period||'week')===p);return `<div class="lang-goal-period"><h3>${n}</h3>${rows.length?rows.map(g=>{const target=Math.max(1,Number(g.target)||1),current=langGoalCurrent(g),pct=Math.min(100,Math.round(current/target*100));return `<div class="lang-goal"><div class="rowline"><strong>${esc(g.title)}</strong><span class="num">${fa(current)} / ${fa(target)} ${esc(g.unit||'')}</span></div><div class="lang-progress"><i style="width:${pct}%"></i></div><div class="hint">${fa(pct)}٪ · <button type="button" class="lang-linkbtn" data-lang-act="langEdit" data-kind="goal" data-id="${esc(g.id)}">ویرایش هدف</button></div></div>`;}).join(''):'<div class="hint">هنوز هدفی ثبت نشده</div>'}</div>`;}).join('')}</div>`:langEmpty('برای برنامه‌ی روزانه، هفتگی و ماهانه هدف بگذار.')}</div>`;
}
function langResourcesBlock(){
  const lid=langCurrent()&&langCurrent().id,all=langData().resources.filter(r=>r.languageId===lid),q=langState.resourceQuery.trim().toLowerCase();
  const rows=all.filter(r=>{
    const skills=Array.isArray(r.skills)?r.skills:[],skill=langState.resourceSkill||'all',type=langState.resourceType||'all',hay=[r.title,r.type,r.note,r.url,r.unit].filter(Boolean).join(' ').toLowerCase();
    return(skill==='all'||skills.includes(skill))&&(type==='all'||r.type===type)&&(!q||hay.includes(q));
  });
  const skillOptions=[{value:'all',n:'همه مهارت‌ها'},...LANG_TASK_SKILLS.map(s=>({value:s.id,n:s.n}))],typeOptions=[{value:'all',n:'همه نوع‌ها'},...LANG_RESOURCE_TYPES];
  return `<div class="lang-resources" id="langResourcesView"><div class="sec-h"><span class="sec-t">منابع</span><button type="button" class="btn ghost sm" data-lang-act="langNewResource">＋ منبع جدید</button></div><div class="lang-resource-filters"><input id="langResourceSearch" type="search" value="${esc(langState.resourceQuery)}" placeholder="جستجو در منابع" aria-label="جستجو در منابع">${langSelect('langResourceSkillFilter','resourceSkill',skillOptions,langState.resourceSkill||'all')}${langSelect('langResourceTypeFilter','resourceType',typeOptions,langState.resourceType||'all')}</div>${rows.length?`<div class="lang-resource-list">${rows.map(r=>{const url=langSafeUrl(r.url);return `<article class="lang-resource"><div><strong>${esc(r.title)}</strong><div class="hint">${esc(r.type||'منبع')}${r.unit?' · '+esc(r.unit):''}${r.from||r.to?' · '+(r.from?esc(r.from):'شروع')+(r.to?' تا '+esc(r.to):''):''}</div>${r.note?`<div class="hint">${esc(r.note)}</div>`:''}</div><div class="lang-item-actions">${url?`<a class="btn ghost sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">باز کردن</a>`:''}<button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="resource" data-id="${esc(r.id)}" aria-label="ویرایش منبع">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="resource" data-id="${esc(r.id)}" aria-label="حذف منبع">${ic('trash','sm')}</button></div></article>`;}).join('')}</div>`:langEmpty(all.length?'منبعی با این فیلترها پیدا نشد.':'کتاب، پادکست یا منبع آموزشی خودت را اینجا نگه دار.',{act:'langNewResource',label:'＋ منبع جدید'})}</div>`;
}
function langMonthlyGoalsBlock(contribution){
  const lid=langCurrent()&&langCurrent().id,goals=langData().goals.filter(g=>g.languageId===lid&&(g.period||'week')==='month');
  return `<div class="lang-goals lang-month-goals"><div class="sec-h"><span class="sec-t">${contribution?'سهم این هفته از اهداف ماه':'اهداف ماهانه'}</span><button type="button" class="btn ghost sm" data-lang-act="langNewGoal">＋ هدف</button></div>${goals.length?goals.map(g=>{const source=contribution?{...g,period:'week'}:g,current=langGoalCurrent(source),target=Math.max(1,Number(g.target)||1),pct=Math.min(100,Math.round(current/target*100)),unit=g.unit||(g.type==='study_hours'?'ساعت':g.type==='new_vocab'?'لغت':g.type==='checked_tasks'?'کار':'تمرین'),title=g.title||(LANG_GOAL_TYPES.find(t=>t.value===g.type)||{}).n||'هدف ماهانه';return `<div class="lang-goal"><div class="rowline"><strong>${esc(title)}${g.skill?' · '+esc(langSkillName(g.skill)):''}</strong><span class="num">${fa(current)} / ${fa(target)} ${esc(unit)}</span></div><div class="lang-progress"><i style="width:${pct}%"></i></div><div class="hint">${fa(pct)}٪ · <button type="button" class="lang-linkbtn" data-lang-act="langEdit" data-kind="goal" data-id="${esc(g.id)}">ویرایش هدف</button></div></div>`;}).join(''):langEmpty('برای این ماه هدف بگذار.')}</div>`;
}
function langWeekDays(range){
  const lid=langCurrent()&&langCurrent().id,days=Array.from({length:7},(_,i)=>addDays(range.first,i)),undated=langOccurrences(range.first,range.last,lid).filter(x=>x.undated);
  return `<div class="lang-week-section"><div class="sec-h"><span class="sec-t">روزهای این هفته</span><span class="hint">برای دیدن روز، آن را انتخاب کن</span></div><div class="lang-week-day-grid">${days.map(date=>{const items=langOccurrences(date,date,lid).filter(x=>!x.undated),done=items.filter(x=>x.done).length,first=items[0];return `<button type="button" class="lang-week-day ${date===langState.ref?'on':''}" data-lang-act="langOpenDay" data-date="${esc(date)}"><strong>${esc(jwd(date))}</strong><span>${esc(jd(date))}</span><b>${first?esc(first.task.title):'—'}</b><i>${fa(done)} / ${fa(items.length)} انجام</i></button>`;}).join('')}</div>${undated.length?`<div class="lang-undated"><div class="sec-h"><span class="sec-t">کارهای این هفته که روز ندارند</span><button type="button" class="btn ghost sm" data-lang-act="langNewTask">＋ کار</button></div>${undated.map(langTaskRow).join('')}</div>`:''}</div>`;
}
function langMonthWeeks(range){
  const lid=langCurrent()&&langCurrent().id,weeks=[];let cursor=range.first,index=0;
  while(cursor<=range.last&&index<6){const start=weekStart(cursor)<range.first?range.first:weekStart(cursor),end=addDays(start,6)>range.last?range.last:addDays(start,6),items=langOccurrences(start,end,lid).filter(x=>!x.undated);weeks.push({start,end,items,index:index+1});cursor=addDays(end,1);index++;}
  return `<div class="lang-month-weeks"><div class="sec-h"><span class="sec-t">هفته‌های این ماه</span><span class="hint">برای دیدن برنامه، یک هفته را انتخاب کن</span></div><div class="lang-month-week-grid">${weeks.map(w=>`<button type="button" class="lang-month-week" data-lang-act="langOpenWeek" data-date="${esc(w.start)}"><strong>هفته‌ی ${fa(w.index)}</strong><span>${esc(jd(w.start))}</span><b>${fa(w.items.filter(x=>x.done).length)} / ${fa(w.items.length)}</b></button>`).join('')}</div></div>`;
}
function langResourcesPlan(){
  const l=langCurrent();if(!l)return langNoLanguage();
  const tabs=`<div class="lang-plan-tabs" aria-label="بخش برنامه"><button type="button" class="btn ghost sm" data-lang-act="langPlanSection" data-section="plan">برنامه</button><button type="button" class="btn sm on" data-lang-act="langPlanSection" data-section="resources">منابع</button></div>`;
  return `<div class="lang-stack"><section class="card lang-overview"><div class="sec-h"><div><span class="lang-eyebrow">زبان</span><h2>${esc(l.name)}</h2></div><span class="lang-level-chip">${esc(l.level||'سطح انتخاب نشده')}</span></div><div class="lang-exam"><div><span>آزمون</span><strong>${esc(l.exam||'انتخاب نشده')}</strong></div><div><span>تاریخ آزمون</span><strong>${l.examDate?esc(jd(l.examDate)):'انتخاب نشده'}</strong></div><div class="lang-countdown"><span>زمان باقی‌مانده</span><strong>${esc(langCountdown(l.examDate))}</strong></div></div></section><section class="card lang-plan-card"><div class="sec-h"><div><span class="lang-eyebrow">کتابخانه</span><h2>منابع</h2></div>${tabs}</div>${langResourcesBlock()}</section></div>`;
}
function langPlan(){
  if((langState.planSection||'plan')==='resources')return langResourcesPlan();
  return langPlanLegacy();
}
function langPlanLegacy(){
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
  const periodGoals=langState.planMode==='day'?langGoalsBlock():langMonthlyGoalsBlock(langState.planMode==='week');
  const weekDays=langState.planMode==='week'?langWeekDays(range):'';
  const groupMarkup=groups.length?groups.map(g=>`<div class="lang-day-group"><h3>${esc(langDateLabel(g.date))}</h3>${g.items.map(langTaskRow).join('')}</div>`).join(''):langEmpty('در این بازه کاری ثبت نشده است.',{act:'langNewTask',label:'＋ افزودن کار'});
  const planList=`<div class="lang-plan-list"><div class="sec-h"><span class="sec-t">${langState.planMode==='day'?'کارهای روز':langState.planMode==='week'?'کارهای هفته':'کارهای ماه'}</span><span class="hint">${fa(occurrences.filter(x=>x.done).length)} از ${fa(occurrences.length)} انجام‌شده</span></div>${groupMarkup}</div>`;
  const planDetails=langState.planMode==='day'?planList:`<details class="lang-plan-details"><summary>جزئیات کارهای ${langState.planMode==='week'?'هفته':'ماه'}</summary>${planList}</details>`;
  return `<div class="lang-stack">
    <section class="card lang-overview"><div class="sec-h"><div><span class="lang-eyebrow">زبان</span><h2>${esc(l.name)}</h2></div><span class="lang-level-chip">${esc(l.level||'سطح انتخاب نشده')}</span></div><div class="lang-exam"><div><span>آزمون</span><strong>${esc(l.exam||'انتخاب نشده')}</strong></div><div><span>تاریخ آزمون</span><strong>${l.examDate?esc(jd(l.examDate)):'انتخاب نشده'}</strong></div><div class="lang-countdown"><span>زمان باقی‌مانده</span><strong>${esc(langCountdown(l.examDate))}</strong></div></div>${l.goal?`<div class="hint lang-overall-goal">هدف کلی: ${esc(l.goal)}</div>`:''}<div class="lang-metric-grid"><div class="lang-metric"><strong>${fa(minutes)}</strong><span>دقیقه مطالعه این هفته</span></div><div class="lang-metric"><strong>${fa(due)}</strong><span>کارت برای مرور امروز</span></div><div class="lang-metric"><strong>${weekItems.length?fa(Math.round(done.length/weekItems.length*100))+'٪':'—'}</strong><span>برنامه این هفته انجام‌شده</span></div><div class="lang-metric"><strong>${lastMock===null?'—':fa(lastMock)}</strong><span>نمره آخرین آزمون آزمایشی</span></div></div></section>
    <section class="card lang-plan-card"><div class="sec-h"><div><span class="lang-eyebrow">برنامه</span><h2>روز، هفته و ماه</h2></div><div class="lang-plan-tabs" aria-label="بخش برنامه"><button type="button" class="btn ghost sm ${langState.planSection==='resources'?'':'on'}" data-lang-act="langPlanSection" data-section="plan">برنامه</button><button type="button" class="btn ghost sm" data-lang-act="langPlanSection" data-section="resources">منابع</button></div><div class="lang-actions"><button type="button" class="btn sm" data-lang-act="langNewTask">＋ کار جدید</button></div></div><div class="lang-segmented" aria-label="بازۀ برنامه">${[['day','روز'],['week','هفته'],['month','ماه']].map(([m,n])=>`<button type="button" class="${langState.planMode===m?'on':''}" data-lang-act="langPlanMode" data-mode="${m}">${n}</button>`).join('')}</div><div class="lang-date-nav"><button type="button" class="btn ghost sm" data-lang-act="langDateShift" data-dir="-1" aria-label="دوره قبل">›</button><strong>${esc(range.label)}</strong><button type="button" class="btn ghost sm" data-lang-act="langDateShift" data-dir="1" aria-label="دوره بعد">‹</button><button type="button" class="btn ghost sm" data-lang-act="langToday">امروز</button></div>${langTimerBlock()}${periodGoals}${langState.planMode==='month'?langMonthWeeks(range):weekDays}${planDetails}<div class="lang-review-cta"><span>${fa(due)} کارت برای مرور امروز</span><button type="button" class="btn sm" data-lang-act="langStartReview">شروع مرور</button></div></section>
  </div>`;
}

function langVocabMatches(x){
  const q=langState.vocabQuery.trim().toLowerCase(),hay=[x.word,x.title,x.translation,x.note,x.topic,x.examples,x.example].filter(Boolean).join(' ').toLowerCase();
  return(!q||hay.includes(q))&&(langState.vocabStatus==='all'||langStatus(x.status)===langStatus(langState.vocabStatus))&&(langState.vocabLevel==='all'||x.level===langState.vocabLevel);
}
function langVocabFilters(kind){
  const d=langData(),lid=langCurrent()&&langCurrent().id,source=kind==='grammar'?d.grammar:d.vocab;
  const q=langState.vocabQuery.trim().toLowerCase();
  const base=source.filter(x=>x.languageId===lid).filter(x=>{
    const hay=[x.word,x.title,x.translation,x.note,x.topic,x.examples,x.example].filter(Boolean).join(' ').toLowerCase();
    return(!q||hay.includes(q))&&(langState.vocabLevel==='all'||x.level===langState.vocabLevel)&&(langState.topic==='all'||x.topic===langState.topic);
  });
  const counts={all:base.length};LANG_STATUSES.filter(x=>x.value!=='all').forEach(x=>counts[x.value]=base.filter(v=>langStatus(v.status)===x.value).length);
  const chips=LANG_STATUSES.map(x=>`<button type="button" class="btn ghost sm ${langState.vocabStatus===x.value?'on':''}" data-lang-act="langVocabStatus" data-status="${x.value}">${esc(x.n)} · ${fa(counts[x.value]||0)}</button>`).join('');
  const topics=langData().topics.filter(t=>t.languageId===lid);
  return `<div class="lang-vocab-filters"><input id="langVocabSearch" type="search" value="${esc(langState.vocabQuery)}" placeholder="جستجو در لغت، معنا یا موضوع" aria-label="جستجو در واژگان و گرامر"><div class="lang-filter-selects">${langSelect('langVocabLevelFilter','levelFilter',[{value:'all',n:'همه سطوح'},...LANG_LEVELS.map(x=>({value:x,n:x}))],langState.vocabLevel)}${langSelect('langVocabTopicFilter','topicFilter',[{value:'all',n:'همه موضوع‌ها'},...topics.map(t=>({value:t.title,n:t.title}))],langState.topic)}</div></div><div class="lang-status-chips" aria-label="فیلتر وضعیت">${chips}</div>${langSelect('langVocabStatusFilter','statusFilter',LANG_STATUSES,langState.vocabStatus,'class="lang-status-filter-legacy" aria-label="فیلتر وضعیت (نسخه سازگار)"')}`;
}
function langQuickAdd(){
  const lid=langCurrent()&&langCurrent().id,topics=langData().topics.filter(t=>t.languageId===lid);
  return `<section class="lang-quick-add" aria-label="افزودن سریع لغت"><div class="sec-h"><span class="sec-t">افزودن سریع <small>(Enter برای ذخیره)</small></span></div><div class="lang-quick-fields"><input id="langQuickWord" type="text" placeholder="لغت" aria-label="لغت سریع" dir="ltr"><input id="langQuickTranslation" type="text" placeholder="معنی" aria-label="معنی لغت سریع"><select id="langQuickTopic" aria-label="موضوع لغت سریع"><option value="">موضوع</option>${topics.map(t=>`<option value="${esc(t.title)}">${esc(t.title)}</option>`).join('')}</select></div><div class="lang-quick-actions"><button type="button" class="btn sm" data-lang-act="langQuickSave">ذخیره لغت</button><button type="button" class="btn ghost sm" data-lang-act="langQuickPaste">چسباندن از جای دیگر</button><button type="button" class="btn ghost sm" data-lang-act="langNewVocab">＋ لغت</button></div></section>`;
}
function langVocabCard(v){
  return `<article class="lang-vocab-card"><div class="lang-vocab-main"><div class="lang-word-row"><div class="lang-word" dir="ltr">${esc(v.word)}</div>${langSpeakerButton(v.word)}</div><div class="lang-translation">${esc(v.translation||'بدون معنا')}</div><div class="lang-meta"><span>${esc(v.topic||'بدون موضوع')}</span><span>سطح ${esc(v.level||'—')}</span><span>${esc(langStatusLabel(v.status))}</span></div>${v.note?`<div class="hint">${esc(v.note)}</div>`:''}</div><div class="lang-vocab-side">${langBoxDots(v.box)}<div class="hint">مرور بعدی: ${v.reviewDate?esc(jd(v.reviewDate)):'امروز'}</div><div class="lang-item-actions"><button type="button" class="btn ghost sm" data-lang-act="langUseVocab" data-id="${esc(v.id)}">به ایده‌پردازی</button><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="vocab" data-id="${esc(v.id)}" aria-label="ویرایش لغت">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="vocab" data-id="${esc(v.id)}" aria-label="حذف لغت">${ic('trash','sm')}</button></div></div></article>`;
}
function langGrammarCard(g){
  return `<article class="lang-vocab-card lang-grammar-card"><div class="lang-vocab-main"><div class="lang-word" dir="ltr">${esc(g.title)}</div><div class="lang-translation">${esc(g.topic||'گرامر')}</div><div class="lang-meta"><span>سطح ${esc(g.level||'—')}</span><span>${esc(langStatusLabel(g.status))}</span></div>${g.note?`<div class="hint">${esc(g.note)}</div>`:''}</div><div class="lang-vocab-side">${langBoxDots(g.box)}<div class="hint">مرور بعدی: ${g.reviewDate?esc(jd(g.reviewDate)):'امروز'}</div><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="grammar" data-id="${esc(g.id)}" aria-label="ویرایش گرامر">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="grammar" data-id="${esc(g.id)}" aria-label="حذف گرامر">${ic('trash','sm')}</button></div></div></article>`;
}
function langTopicsBlock(){
  const lid=langCurrent()&&langCurrent().id,d=langData(),topics=d.topics.filter(t=>t.languageId===lid);
  return `<div class="lang-topics"><div class="sec-h"><span class="sec-t">موضوع‌های واژگان</span><button type="button" class="btn sm" data-lang-act="langNewTopic">＋ موضوع جدید</button></div>${topics.length?`<div class="lang-topic-list">${topics.map(t=>{
    const vocab=d.vocab.filter(v=>v.languageId===lid&&(v.topic===t.title||(Array.isArray(v.topics)&&v.topics.includes(t.title)))),questions=Array.isArray(t.questions)?t.questions:[],open=langState.topicOpen===t.id;
    return `<article class="lang-topic-row ${open?'open':''}"><button type="button" class="lang-topic-toggle ${open?'on':''}" data-lang-act="langTopicToggle" data-id="${esc(t.id)}" aria-expanded="${open}"><span><strong>${esc(t.title)}</strong><small>${fa(vocab.length)} لغت · ${fa(questions.length)} سؤال احتمالی</small></span><span aria-hidden="true">${open?'−':'＋'}</span></button>${open?`<div class="lang-topic-detail"><div class="sec-h"><span class="sec-t">واژگان موضوع</span><button type="button" class="btn ghost sm" data-lang-act="langTopicFilter" data-topic="${esc(t.title)}">فیلتر واژگان</button></div>${vocab.length?`<div class="lang-topic-vocab">${vocab.map(v=>`<div class="lang-topic-word"><span dir="ltr">${esc(v.word)}</span><span>${esc(v.translation||'')}</span><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="vocab" data-id="${esc(v.id)}" aria-label="ویرایش ${esc(v.word)}">${ic('edit','sm')}</button></div>`).join('')}</div>`:'<div class="hint">لغتی برای این موضوع ثبت نشده است.</div>'}<div class="sec-h"><span class="sec-t">سؤال‌های احتمالی</span><button type="button" class="btn ghost sm" data-lang-act="langNewTopicQuestion" data-id="${esc(t.id)}">＋ افزودن سؤال</button></div>${questions.length?`<div class="lang-question-list">${questions.map(q=>`<div class="lang-question"><span>${esc(q.title)}</span><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEditQuestion" data-id="${esc(q.id)}" data-topic="${esc(t.id)}" aria-label="ویرایش سؤال">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDeleteQuestion" data-id="${esc(q.id)}" data-topic="${esc(t.id)}" aria-label="حذف سؤال">${ic('trash','sm')}</button></div></div>`).join('')}</div>`:'<div class="hint">هنوز سؤال احتمالی اضافه نشده است.</div>'}<div class="lang-topic-actions"><button type="button" class="btn ghost sm" data-lang-act="langEdit" data-kind="topic" data-id="${esc(t.id)}">ویرایش موضوع</button><button type="button" class="btn ghost sm lang-delete" data-lang-act="langDelete" data-kind="topic" data-id="${esc(t.id)}">حذف موضوع</button></div></div>`:''}</article>`;
  }).join('')}</div>`:langEmpty('موضوع‌ها را گروه‌بندی کن تا مرور هدفمندتر شود.',{act:'langNewTopic',label:'＋ موضوع جدید'})}</div>`;
}
function langBoxSummary(){
  const items=langReviewItems(true),boxes=[1,2,3,4,5].map(box=>({box,count:items.filter(x=>Number(x.box||1)===box).length}));
  const upcoming=Array.from({length:7},(_,i)=>{const date=addDays(TODAY,i);return{date,count:items.filter(x=>(x.reviewDate||TODAY)===date).length};});
  return `<div class="lang-box-summary"><div class="lang-box-start"><button type="button" class="btn sm" data-lang-act="langStartReview">شروع مرور</button><span class="hint">فاصله‌های مرور: ۱، ۲، ۴، ۸ و ۱۶ روز</span></div><div class="lang-box-grid">${boxes.map(x=>`<div class="lang-box-summary-item"><strong>جعبه‌ی ${fa(x.box)}</strong><span>${fa(x.count)} کارت</span>${langBoxDots(x.box)}</div>`).join('')}</div><div class="lang-upcoming"><div class="sec-h"><span class="sec-t">مرورهای ۷ روز آینده</span><span class="hint">${fa(items.filter(x=>x.reviewDate&&x.reviewDate<=addDays(TODAY,6)).length)} کارت</span></div><div class="lang-upcoming-grid">${upcoming.map(x=>`<div class="${x.count?'has-cards':''}"><strong>${fa(x.count)}</strong><span>${esc(jd(x.date))}</span></div>`).join('')}</div></div></div>`;
}
function langFlashcard(){
  const items=langReviewItems(langState.flashAll);if(!items.length)return langEmpty('کارتی برای مرور امروز نیست. می‌توانی همه‌ی کارت‌ها را دوباره مرور کنی.',{act:'langFlashAll',label:'مرور همه کارت‌ها'});
  if(langState.flashIndex>=items.length)langState.flashIndex=0;
  const item=items[langState.flashIndex],front=item.type==='vocab'?item.word:item.title,back=item.type==='vocab'?item.translation:item.note;
  return `<div class="lang-flash-wrap"><div class="sec-h"><span class="sec-t">جعبه‌ی لایتنر</span><span class="hint">${fa(langState.flashIndex+1)} از ${fa(items.length)} کارت · جعبه‌ی ${fa(item.box||1)}</span></div><div class="lang-flashcard" role="button" tabindex="0" data-lang-act="langFlashShow" aria-label="نمایش یا پنهان کردن پاسخ"><span class="lang-eyebrow">${item.type==='vocab'?'واژگان':'گرامر'}</span><div class="lang-flash-front"><strong dir="ltr">${esc(front)}</strong>${langSpeakerButton(front)}</div>${langState.flashFlipped?`<span class="lang-flash-answer">${esc(back||'پاسخی ثبت نشده')}</span>`:'<span class="hint">برای دیدن پاسخ بزن</span>'}</div><div class="lang-flash-actions"><button type="button" class="btn ghost" data-lang-act="langFlashAgain">دوباره</button><button type="button" class="btn" data-lang-act="langFlashGood">یادم بود</button><button type="button" class="btn ghost" data-lang-act="langFlashNext">کارت بعدی</button></div><div class="hint">جعبه‌های مرور با فاصله‌ی ۱، ۲، ۴، ۸ و ۱۶ روز پیش می‌روند.</div></div>`;
}
function langVocab(){
  const l=langCurrent();if(!l)return langNoLanguage();
  const d=langData(),lid=l.id,view=langState.vocabView;
  let content='';
  if(view==='grammar'){
    const rows=d.grammar.filter(g=>g.languageId===lid&&(langState.topic==='all'||g.topic===langState.topic)&&langVocabMatches(g));
    content=`<div class="lang-list-head"><span class="sec-t">گرامر</span><button type="button" class="btn sm" data-lang-act="langNewGrammar">＋ نکته‌ی گرامر</button></div>${langVocabFilters('grammar')}${rows.length?rows.map(langGrammarCard).join(''):langEmpty('هنوز نکته‌ی گرامری اضافه نشده.',{act:'langNewGrammar',label:'＋ افزودن گرامر'})}`;
  }else if(view==='boxes')content=langBoxSummary()+langFlashcard();
  else if(view==='topics')content=langTopicsBlock();
  else{
    const topics=d.topics.filter(t=>t.languageId===lid),rows=d.vocab.filter(v=>v.languageId===lid&&(langState.topic==='all'||v.topic===langState.topic)&&langVocabMatches(v));
    content=`${langQuickAdd()}<div class="lang-list-head"><span class="sec-t">فهرست لغات</span><button type="button" class="btn sm" data-lang-act="langNewVocab">＋ لغت جدید</button></div>${langVocabFilters('vocab')}${topics.length?`<div class="jfilters lang-filter-chips"><button type="button" class="btn ghost sm ${langState.topic==='all'?'on':''}" data-lang-act="langTopicFilter" data-topic="all">همه</button>${topics.map(t=>`<button type="button" class="btn ghost sm ${langState.topic===t.title?'on':''}" data-lang-act="langTopicFilter" data-topic="${esc(t.title)}">${esc(t.title)}</button>`).join('')}</div>`:''}${rows.length?rows.map(langVocabCard).join(''):langEmpty('لغتی در این موضوع نیست.',{act:'langNewVocab',label:'＋ افزودن لغت'})}`;
  }
  return `<div class="lang-stack"><section class="card lang-section-card"><div class="sec-h"><div><span class="lang-eyebrow">واژگان و گرامر</span><h2>واژگان</h2></div><span class="hint">${fa(d.vocab.filter(v=>v.languageId===lid).length)} لغت · ${fa(d.grammar.filter(g=>g.languageId===lid).length)} نکته‌ی گرامر</span></div><nav class="lang-subtabs" aria-label="بخش واژگان">${[['list','فهرست لغات'],['grammar','گرامر'],['boxes','جعبه‌ی لایتنر'],['topics','موضوع‌ها']].map(([v,n])=>`<button type="button" class="${view===v?'on':''}" data-lang-act="langVocabView" data-view="${v}">${n}</button>`).join('')}</nav></section><section class="card lang-content-card">${content}</section></div>`;
}

function langChart(){
  const d=langData(),lid=langCurrent()&&langCurrent().id,skill=langState.skill||'Reading';
  const rows=[
    ...d.records.filter(r=>r.languageId===lid&&r.skill===skill&&r.score!==null&&r.score!==undefined&&r.score!=='').map(r=>({score:Number(r.score),date:r.date||TODAY})),
    ...d.mocks.filter(m=>m.languageId===lid&&m.scores&&m.scores[skill]!==undefined&&m.scores[skill]!==null&&m.scores[skill]!=='').map(m=>({score:Number(m.scores[skill]),date:m.date||TODAY})),
  ].filter(r=>Number.isFinite(r.score)).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-8);
  if(rows.length<2)return langEmpty('برای نمودار '+esc(skill)+' حداقل دو ثبت لازم است.');
  const width=680,height=220,left=48,right=22,top=18,bottom=38,values=rows.map(r=>r.score);
  let min=Math.max(0,Math.min(...values)-5),max=Math.min(100,Math.max(...values)+5);if(max===min){min=Math.max(0,min-5);max=Math.min(100,max+5);}if(max===min){min=0;max=100;}
  const x=i=>left+(rows.length===1?0:i*(width-left-right)/(rows.length-1)),y=value=>top+(max-value)/(max-min)*(height-top-bottom);
  const grid=[0,.25,.5,.75,1].map(p=>{const value=max-(max-min)*p,yy=top+p*(height-top-bottom);return `<line x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}" class="lang-chart-axis"/><text x="${left-8}" y="${yy+4}" text-anchor="end" class="lang-chart-label">${fa(Math.round(value))}</text>`;}).join('');
  const labels=rows.map((r,i)=>(i===0||i===rows.length-1||i===Math.floor((rows.length-1)/2))?`<text x="${x(i)}" y="${height-10}" text-anchor="middle" class="lang-chart-label">${esc(r.date?jd(r.date):r.date)}</text>`:'').join('');
  return `<div class="lang-chart"><div class="sec-h"><span class="sec-t">پیشرفت · ${fa(rows.length)} ثبت آخر</span><span class="hint">${esc(skill)}</span></div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="نمودار پیشرفت ${esc(skill)}">${grid}<line x1="${left}" y1="${height-bottom}" x2="${width-right}" y2="${height-bottom}" class="lang-chart-axis"/>${labels}<polyline points="${rows.map((r,i)=>x(i)+','+y(r.score)).join(' ')}" class="lang-chart-line"/>${rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.score)}" r="5" class="lang-chart-point"><title>${esc(skill)}: ${fa(r.score)} · ${esc(r.date?jd(r.date):r.date)}</title></circle>`).join('')}</svg></div>`;
}
function langSkillMetrics(skill){
  const current=langCurrent(),lid=current&&current.id,d=langData(),week=langRange('week'),month=langRange('month'),since=addDays(TODAY,-30);
  const weekItems=langOccurrences(week.first,week.last,lid).filter(x=>x.task.skill===skill||(skill==='vocab_grammar'&&(x.task.skill==='vocab'||x.task.skill==='grammar'))),minutes=weekItems.filter(x=>x.done).reduce((n,x)=>n+langTaskMinutes(x.task,x.date),0);
  const records=d.records.filter(r=>r.languageId===lid&&r.skill===skill&&r.date>=month.first&&r.date<=month.last),mocks=d.mocks.filter(m=>m.languageId===lid&&m.date>=month.first&&m.date<=month.last&&m.scores&&m.scores[skill]!==undefined&&m.scores[skill]!=='');
  const answered=records.filter(r=>Number(r.questionCount)>0&&r.correct!==null&&r.correct!==undefined),correct=answered.length?Math.round(answered.reduce((n,r)=>n+Number(r.correct)||0,0)/answered.reduce((n,r)=>n+Number(r.questionCount)||0,0)*100):null;
  const errors={};d.records.filter(r=>r.languageId===lid&&r.skill===skill&&r.date>=since&&r.date<=TODAY&&r.errors).forEach(r=>Object.keys(r.errors).forEach(k=>errors[k]=(errors[k]||0)+Number(r.errors[k]||0)));const weakest=Object.entries(errors).sort((a,b)=>b[1]-a[1])[0];
  return `<div class="lang-metric-grid lang-skill-metrics"><div class="lang-metric"><strong>${fa(minutes)}</strong><span>دقیقه مطالعه این هفته</span></div><div class="lang-metric"><strong>${fa(records.length+mocks.length)}</strong><span>تمرین این ماه</span></div><div class="lang-metric"><strong>${correct===null?'—':fa(correct)+'٪'}</strong><span>درستی این ماه</span></div><div class="lang-metric"><strong>${weakest?fa(weakest[1]):'—'}</strong><span>ضعف‌ترین بخش${weakest?' · '+esc(LANG_ERROR_LABELS[weakest[0]]||weakest[0]):''}</span></div></div>`;
}
function langWeaknesses(){
  const d=langData(),lid=langCurrent()&&langCurrent().id,since=addDays(TODAY,-30),totals={};
  d.records.filter(r=>r.languageId===lid&&['Writing','Speaking'].includes(r.skill)&&r.date>=since&&r.date<=TODAY&&r.errors).forEach(r=>Object.keys(r.errors).forEach(k=>totals[k]=(totals[k]||0)+Number(r.errors[k]||0)));
  const rows=Object.keys(totals).sort((a,b)=>totals[b]-totals[a]);
  if(!rows.length)return langEmpty('هنوز خطایی در ۳۰ روز اخیر برای Writing یا Speaking ثبت نشده است.');
  return `<div class="lang-weak-list">${rows.map(k=>`<div class="lang-weak"><span>${esc(LANG_ERROR_LABELS[k]||k)}</span><strong>${fa(totals[k])}</strong><div class="lang-progress"><i style="width:${Math.min(100,totals[k]*10)}%"></i></div></div>`).join('')}</div>`;
}
function langMocksBlock(){
  const lid=langCurrent()&&langCurrent().id,rows=langData().mocks.filter(m=>m.languageId===lid).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return `<section class="card lang-content-card" id="langMocks"><div class="sec-h"><span class="sec-t">آزمون‌های آزمایشی</span><button type="button" class="btn sm" data-lang-act="langNewMock">＋ آزمون جدید</button></div>${rows.length?`<div class="lang-mock-list">${rows.map(m=>`<article class="lang-mock"><div><strong>${esc(m.title)}</strong><div class="hint">${m.date?esc(jd(m.date)):'بدون تاریخ'}${m.duration?' · '+fa(m.duration)+' دقیقه':''}${m.organizer?' · '+esc(m.organizer):''}${m.overall!==null&&m.overall!==undefined?' · کلی '+fa(m.overall):''}</div>${m.note?`<div class="hint">${esc(m.note)}</div>`:''}</div><strong class="lang-mock-score">${langMockAverage(m)===null?'—':fa(langMockAverage(m))}</strong><div class="lang-mock-scores">${LANG_SKILLS.map(s=>`<span>${esc(s.n)} <b>${m.scores&&m.scores[s.id]!==undefined&&m.scores[s.id]!==''?fa(m.scores[s.id]):'—'}</b></span>`).join('')}</div><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="mock" data-id="${esc(m.id)}" aria-label="ویرایش آزمون">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="mock" data-id="${esc(m.id)}" aria-label="حذف آزمون">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('هنوز آزمون آزمایشی ثبت نشده است.',{act:'langNewMock',label:'＋ ثبت آزمون'})}</section>`;
}
function langIdeasBlock(){
  const lid=langCurrent()&&langCurrent().id,d=langData(),all=d.ideas.filter(i=>i.languageId===lid),vocabCount=all.filter(i=>i.vocabId).length,usedCount=all.filter(i=>i.used).length,rows=all.filter(i=>langState.ideaFilter==='all'||(langState.ideaFilter==='used'?i.used:!i.used));
  return `<section class="card lang-content-card" id="langIdeasView"><div class="sec-h"><span class="sec-t">لغت و ایده‌پردازی <small>${fa(vocabCount)} لغت · ${fa(usedCount)} به کار رفته</small></span><div class="lang-actions"><button type="button" class="btn ghost sm" data-lang-act="langNewIdeaFromVocab">از واژگان</button><button type="button" class="btn sm" data-lang-act="langNewIdea">＋ ایده جدید</button></div></div><div class="jfilters lang-filter-chips"><button type="button" class="btn ghost sm ${langState.ideaFilter==='all'?'on':''}" data-lang-act="langIdeaFilter" data-filter="all">همه · ${fa(all.length)}</button><button type="button" class="btn ghost sm ${langState.ideaFilter==='used'?'on':''}" data-lang-act="langIdeaFilter" data-filter="used">به کار رفته · ${fa(all.filter(i=>i.used).length)}</button><button type="button" class="btn ghost sm ${langState.ideaFilter==='unused'?'on':''}" data-lang-act="langIdeaFilter" data-filter="unused">برای استفاده · ${fa(all.filter(i=>!i.used).length)}</button></div>${rows.length?`<div class="lang-idea-list">${rows.map(i=>`<article class="lang-idea ${i.used?'is-used':''}"><div><strong>${esc(i.title)}</strong>${i.category?`<div class="hint">${esc(i.category)}</div>`:''}${i.content?`<div class="hint">${esc(i.content)}</div>`:''}</div><div class="lang-item-actions"><button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="idea" data-id="${esc(i.id)}" aria-label="ویرایش ایده">${ic('edit','sm')}</button><button type="button" class="btn ghost sm" data-lang-act="langIdeaToggle" data-id="${esc(i.id)}">${i.used?'برای استفاده':'به کار رفته'}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="idea" data-id="${esc(i.id)}" aria-label="حذف ایده">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('لغت یا ایده‌ای برای کار بعدی نداری.',{act:'langNewIdea',label:'＋ ایده جدید'})}</section>`;
}
function langRecordsBlock(){
  const current=langCurrent(),lid=current&&current.id,skill=langState.skill||'Reading',rows=langData().records.filter(r=>r.languageId===lid&&r.skill===skill).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return `<section class="card lang-content-card" id="langRecords"><div class="sec-h"><span class="sec-t">ثبت‌های ${esc(skill)}</span><button type="button" class="btn sm" data-lang-act="langNewRecord" data-skill="${esc(skill)}">＋ ثبت ${esc(skill)}</button></div>${rows.length?`<div class="lang-record-list lang-record-detailed">${rows.map(r=>`<article class="lang-record"><div class="lang-record-main"><strong>${esc(langSkillName(r.skill))}</strong><span>${r.date?esc(jd(r.date)):'بدون تاریخ'}</span></div><span>${esc(r.type||'تمرین')}</span><span>${esc(r.source||r.topic||'—')}</span><span>${r.correct!=null?esc(r.correct)+(r.questionCount!=null?'/'+esc(r.questionCount):''):'—'}</span><span>${r.minutes?fa(r.minutes)+' د':'—'}</span><span>${esc(r.unfamiliar||'—')}</span><strong class="lang-record-score">${r.score===null||r.score===undefined?'—':fa(r.score)}</strong><div class="lang-item-actions">${r.audio&&langSafeUrl(r.audio)?`<a class="btn ghost sm" href="${esc(langSafeUrl(r.audio))}" target="_blank" rel="noopener noreferrer">صدا</a>`:''}<button type="button" class="iconbtn" data-lang-act="langEdit" data-kind="record" data-id="${esc(r.id)}" aria-label="ویرایش ثبت">${ic('edit','sm')}</button><button type="button" class="iconbtn lang-delete" data-lang-act="langDelete" data-kind="record" data-id="${esc(r.id)}" aria-label="حذف ثبت">${ic('trash','sm')}</button></div></article>`).join('')}</div>`:langEmpty('هنوز ثبتی برای '+esc(skill)+' ثبت نشده است.',{act:'langNewRecord',label:'＋ ثبت '+skill,skill})}</section>`;
}
function langSkills(){
  const l=langCurrent();if(!l)return langNoLanguage();const selected=LANG_SKILLS.some(s=>s.id===langState.skill)?langState.skill:'Reading';langState.skill=selected;const view=langState.skillView||'all',records=view==='all'||view==='records',weaknesses=view==='all'||view==='weaknesses',mocks=view==='all'||view==='mocks',ideas=view==='all'||view==='ideas';
  const tabs=[['records','ثبت‌ها'],['mocks','آزمون'],['weaknesses','نقطه‌ضعف‌ها'],['ideas','ایده‌پردازی']].map(([id,n])=>`<button type="button" class="btn ghost sm ${view===id?'on':''}" data-lang-act="langSkillView" data-view="${id}">${n}</button>`).join('');
  return `<div class="lang-stack"><section class="card lang-section-card"><div class="sec-h"><div><span class="lang-eyebrow">پیشرفت و ارزیابی</span><h2>مهارت‌ها و آزمون</h2></div></div><div class="lang-skill-grid">${LANG_SKILLS.map(s=>{const st=langSkillStats(s.id),on=s.id===selected;return `<article class="lang-skill-card ${on?'on':''}" data-lang-act="langSelectSkill" data-skill="${s.id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="انتخاب مهارت ${s.n}"><strong>${esc(s.n)}</strong><span>${esc(s.fa)}</span><b>${st.latest===null?'—':fa(st.latest)}</b><small>میانگین ${st.avg===null?'—':fa(st.avg)+'٪'}</small><div class="lang-progress"><i style="width:${st.avg||0}%"></i></div><button type="button" class="btn ghost sm" data-lang-act="langNewRecord" data-skill="${s.id}">＋ ثبت نمره</button></article>`;}).join('')}</div><div class="lang-skill-view-tabs" aria-label="بخش‌های مهارت">${tabs}</div><div class="lang-actions lang-skill-actions"><button type="button" class="btn sm" data-lang-act="langNewMock">آزمون آزمایشی</button><button type="button" class="btn ghost sm" data-lang-act="langScrollWeaknesses">نقطه‌ضعف‌ها</button><button type="button" class="btn ghost sm" data-lang-act="langScrollIdeas">ایده‌پردازی</button></div></section>${records?langSkillMetrics(selected):''}${records?`<section class="card lang-content-card" id="langProgressChart"><div class="sec-h"><span class="sec-t">نمودار پیشرفت · ${esc(selected)}</span><button type="button" class="btn ghost sm" data-lang-act="langNewRecord" data-skill="${esc(selected)}">＋ ثبت نمره</button></div>${langChart()}</section>${langRecordsBlock()}`:''}${weaknesses?`<section class="card lang-content-card" id="langWeaknesses"><div class="sec-h"><span class="sec-t">نقطه‌ضعف‌ها</span><span class="hint">خطاهای ۳۰ روز اخیر</span></div>${langWeaknesses()}</section>`:''}${mocks?langMocksBlock():''}${ideas?`<div id="langIdeas">${langIdeasBlock()}</div>`:''}</div>`;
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
  const statusOptions=LANG_STATUSES.filter(x=>x.value!=='all');
  const topicOptions=[{value:'',n:'بدون موضوع'},...langData().topics.map(t=>({value:t.title,n:t.title}))];
  const vocabOptions=[{value:'',n:'انتخاب لغت'},...langData().vocab.map(v=>({value:v.id,n:v.word+' — '+(v.translation||'')}))];
  const modals=[
    langModal('langLanguageModal','افزودن زبان',[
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
      langField('تاریخ (خالی: کل هفته)',langInput('langTaskDate','date','date','')),
      langField('تکرار',langSelect('langTaskFrequency','frequency',[{value:'once',n:'یک‌بار'},{value:'daily',n:'روزانه'},{value:'weekly',n:'هفتگی'}],'once')),
      langField('روزهای هفتگی (برای تکرار هفتگی)',`<div class="lang-day-checks">${JDAYS.map((n,i)=>`<label><input type="checkbox" name="days" value="${i}"> ${n}</label>`).join('')}</div>`),
      langField('نوع کار',langSelect('langTaskKind','kind',[{value:'study',n:'مطالعه'},{value:'work',n:'کار'},{value:'vocab',n:'واژگان'},{value:'resource',n:'منبع'}],'study')),
      langField('مهارت (اختیاری)',langSelect('langTaskSkill','skill',[{value:'',n:'بدون مهارت'},...LANG_TASK_SKILLS.map(s=>({value:s.id,n:s.n+' · '+s.fa}))],'')) ,
      langField('هدف مرتبط',langSelect('langTaskGoal','goalId',langGoalOptionsFor(),'')),
      langField('تکلیف کلاس',`<label class="lang-check-line"><input type="checkbox" name="isClass"> تکلیف کلاس</label>`),
      langField('مدت (دقیقه، اختیاری)',langInput('langTaskMinutes','minutes','number','','min="0" max="600"')),
      langField('یادداشت',langTextArea('langTaskNote','note','')),
    ].join('')),
    langModal('langGoalModal','هدف زبان',[
      langInput('langGoalId','id','hidden',''),
      langField('زبان',langLanguageField('langGoalLanguage','')),
      langField('اسم دلخواه (اختیاری)',langInput('langGoalTitle','title','text','')),
      langField('چی رو بشمارم',langSelect('langGoalType','type',LANG_GOAL_TYPES,'manual')),
      langField('مهارت',langSelect('langGoalSkill','skill',[{value:'',n:'همه مهارت‌ها'},...LANG_TASK_SKILLS.map(s=>({value:s.id,n:s.n+' · '+s.fa}))],'')),
      langField('دوره',langSelect('langGoalPeriod','period',[{value:'day',n:'روزانه'},{value:'week',n:'هفتگی'},{value:'month',n:'ماهانه'}],'week')),
      langField('هدف و واحد',`<div class="lang-two-fields">${langInput('langGoalTarget','target','number','10','min="1" required')}${langInput('langGoalUnit','unit','text','','placeholder="مثلاً کارت یا ساعت"')}</div>`),
      langField('پیشرفت فعلی',langInput('langGoalCurrent','current','number','0','min="0"')),
    ].join('')),
    langModal('langResourceModal','منبع زبان',[
      langInput('langResourceId','id','hidden',''),
      langField('زبان',langLanguageField('langResourceLanguage','')),
      langField('عنوان',langInput('langResourceTitle','title','text','','required')),
      langField('نوع',langSelect('langResourceType','type',LANG_RESOURCE_TYPES,'کتاب')),
      langField('مهارت‌ها',`<div class="lang-chip-checks lang-skill-checks">${LANG_TASK_SKILLS.map(s=>`<label class="lang-chip-check"><input type="checkbox" name="skills" value="${s.id}"> ${s.n}</label>`).join('')}</div>`),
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
      langField('تلفظ',langInput('langVocabPronunciation','pronunciation','text','','placeholder="مثلاً /sɪnˈdɪpɪti/"')),
      langField('مثال',langTextArea('langVocabExample','example','')),
      langField('مترادف',langInput('langVocabSynonyms','synonyms','text','','placeholder="با کاما جدا کن"')),
      langField('متضاد',langInput('langVocabAntonyms','antonyms','text','','placeholder="با کاما جدا کن"')),
      langField('موضوع',langSelect('langVocabTopic','topic',topicOptions,'')),
      langField('موضوع‌های اضافی',`<div class="lang-chip-checks">${langData().topics.filter(t=>t.languageId===langCurrent().id).map(t=>`<label class="lang-chip-check"><input type="checkbox" name="topics" value="${esc(t.title)}"> ${esc(t.title)}</label>`).join('')}</div>`),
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
      langField('توضیح',langTextArea('langGrammarNote','note','')),
      langField('مثال‌ها',langTextArea('langGrammarExamples','examples','')),
    ].join('')),
    langModal('langTopicModal','موضوع جدید',[
      langInput('langTopicId','id','hidden',''),
      langField('زبان',langLanguageField('langTopicLanguage','')),
      langField('عنوان موضوع',langInput('langTopicTitle','title','text','','required')),
    ].join('')),
    langModal('langTopicQuestionModal','سؤال احتمالی',[
      langInput('langTopicQuestionLanguage','languageId','hidden',''),
      langInput('langTopicQuestionTopic','topicId','hidden',''),
      langInput('langTopicQuestionId','questionId','hidden',''),
      langField('سؤال',langTextArea('langTopicQuestionTitle','title','','required')),
    ].join('')),
    langModal('langRecordModal','ثبت تمرین',[
      langInput('langRecordId','id','hidden',''),
      langField('زبان',langLanguageField('langRecordLanguage','')),
      langField('مهارت',langSelect('langRecordSkill','skill',skillOptions,'Reading')),
      langField('نوع',langSelect('langRecordType','type',[{value:'practice',n:'تمرین'},{value:'exam',n:'آزمون'},{value:'Task 1',n:'Task 1'},{value:'Task 2',n:'Task 2'}],'practice')),
      langField('تاریخ',langInput('langRecordDate','date','date',TODAY,'required')),
      langField('موضوع',langSelect('langRecordTopic','topic',topicOptions,'')),
      langField('سؤال',langTextArea('langRecordQuestion','question','')),
      langField('منبع',langInput('langRecordSource','source','text','','placeholder="مثلاً Nature یا کتاب درسی"')),
      langField('بخش (مثلاً Part 3)',langInput('langRecordPart','part','text',''),'lang-for-reading lang-for-listening'),
      langField('تعداد سؤال',langInput('langRecordQuestionCount','questionCount','number','','min="0"'),'lang-for-reading lang-for-listening'),
      langField('جواب درست',langInput('langRecordCorrect','correct','number','','min="0"'),'lang-for-reading lang-for-listening'),
      langField('مدت (دقیقه)',langInput('langRecordMinutes','minutes','number','','min="0"')),
      langField('لغت‌های ناآشنا',langTextArea('langRecordUnfamiliar','unfamiliar','','placeholder="هر خط یک لغت (با معنی اگر خواستی: لغت – معنی)"'),'lang-for-reading lang-for-listening'),
      langField('نسخه‌ی اول',langTextArea('langRecordDraft','draft',''),'lang-for-writing'),
      langField('تصحیح‌شده',langTextArea('langRecordCorrected','corrected',''),'lang-for-writing'),
      langField('بهترشده',langTextArea('langRecordImproved','improved',''),'lang-for-writing'),
      langField('اشتباه‌ها',`<div class="lang-error-grid">${Object.keys(LANG_ERROR_LABELS).map(k=>`<div class="lang-error-step"><span>${esc(LANG_ERROR_LABELS[k])}</span><button type="button" data-lang-act="langErrorStep" data-field="${k}" data-delta="-1" aria-label="کاهش ${esc(LANG_ERROR_LABELS[k])}">−</button><input id="langRecordError_${k}" name="error_${k}" type="number" value="0" min="0" aria-label="${esc(LANG_ERROR_LABELS[k])}"><button type="button" data-lang-act="langErrorStep" data-field="${k}" data-delta="1" aria-label="افزایش ${esc(LANG_ERROR_LABELS[k])}">+</button></div>`).join('')}</div>`),
      langField('نمره (از ۱۰۰)',langInput('langRecordScore','score','number','','min="0" max="100" required')),
      langField('لینک ضبط صدا',langInput('langRecordAudio','audio','url','','placeholder="https://"'),'lang-for-speaking'),
      langField('یادداشت',langTextArea('langRecordNote','note','')),
    ].join('')),
    langModal('langMockModal','آزمون آزمایشی',[
      langInput('langMockId','id','hidden',''),
      langField('زبان',langLanguageField('langMockLanguage','')),
      langField('عنوان آزمون',langInput('langMockTitle','title','text','','required')),
      langField('برگزارکننده',langInput('langMockOrganizer','organizer','text','','placeholder="مثلاً TCF یا آیلتس"')),
      langField('تاریخ',langInput('langMockDate','date','date',TODAY)),
      langField('مدت (دقیقه)',langInput('langMockDuration','duration','number','','min="0"')),
      `<div class="lang-mock-form-grid">${LANG_SKILLS.map(s=>langField(s.n,langInput('langMockScore'+s.id,'score_'+s.id,'number','','min="0" max="100"'))).join('')}</div>`,
      langField('نمره کلی',langInput('langMockOverall','overall','number','','min="0" max="100"')),
      langField('یادداشت',langTextArea('langMockNote','note','')),
    ].join('')),
    langModal('langIdeaModal','لغت',[
      langInput('langIdeaId','id','hidden',''),
      langField('زبان',langLanguageField('langIdeaLanguage','')),
      langField('لغت یا اصطلاح',langInput('langIdeaTitle','title','text','','required')),
      langField('معنی / جمله نمونه',langTextArea('langIdeaContent','content','')),
      langField('دسته (مثلاً Linking)',langInput('langIdeaCategory','category','text','')),
      langField('برای کدام ایده',langSelect('langIdeaIdeaId','ideaId',[{value:'',n:'—'}],'')),
      langField('به کار بردم',`<label class="lang-check-line"><input type="checkbox" name="used"> به کار بردم</label>`),
    ].join('')),
    langModal('langIdeaVocabModal','از واژگان',[
      langField('زبان',langLanguageField('langIdeaVocabLanguage','')),
      langField('انتخاب سریع لغت',langSelect('langIdeaVocab','vocabId',vocabOptions,'')),
      langField('دسته (مثلاً Linking)',langInput('langIdeaVocabCategory','category','text','')),
      langField('لغت‌ها را چندتایی انتخاب کن',`<div id="langIdeaVocabChips" class="lang-chip-checks"></div>`),
    ].join('')),
  ];

  const wrap=document.createElement('div');wrap.id='langModals';wrap.innerHTML=modals.join('');document.body.appendChild(wrap);
}
function langRefreshTopicSelects(){
  ['langVocabTopic','langGrammarTopic','langRecordTopic'].forEach(id=>{
    const select=document.getElementById(id);if(!select)return;const form=select.closest('form'),language=form&&form.elements.namedItem('languageId'),lid=language&&language.value||(langCurrent()&&langCurrent().id),old=select.value;
    const options=[{value:'',n:'بدون موضوع'},...langData().topics.filter(t=>!lid||t.languageId===lid).map(t=>({value:t.title,n:t.title}))];
    select.innerHTML=options.map(o=>`<option value="${esc(o.value)}">${esc(o.n)}</option>`).join('');if(options.some(o=>o.value===old))select.value=old;
  });
}
function langOpenModal(id,title){
  langEnsureModals();langData();
  document.querySelectorAll('.lang-modal-delete').forEach(b=>b.remove());
  if(title){const label=document.querySelector('#'+id+' .mtitle span');if(label)label.textContent=title;}
  document.querySelectorAll('.lang-language-field').forEach(s=>{const old=s.value;s.innerHTML=langLanguageOptions(old||(langCurrent()&&langCurrent().id));});
  langRefreshTaskGoals();
  langRefreshTopicSelects();
  langRefreshIdeaVocab();langRefreshIdeaOptions();
  const el=document.getElementById(id);if(el)el.classList.add('open');
  setTimeout(()=>{if(window.syncPolishUI)window.syncPolishUI();},0);
}
function langCloseModal(id){const el=document.getElementById(id);if(el)el.classList.remove('open');}
function langSetModalDelete(id,kind,itemId){
  const form=document.querySelector('#'+id+' .modalcard');if(!form||!itemId)return;
  const actions=form.querySelector('.modal-actions');if(!actions)return;
  const button=document.createElement('button');button.type='button';button.className='btn ghost sm lang-delete lang-modal-delete';button.textContent='حذف';button.dataset.langAct=kind==='language'?'langDeleteLanguage':'langDelete';button.dataset.id=itemId;if(kind!=='language')button.dataset.kind=kind;actions.prepend(button);
}
function langSet(form,name,value){if(!form)return;const el=form.elements.namedItem(name);if(!el)return;if(el.tagName==='SELECT'&&value!=null&&value!==''&&![...el.options].some(o=>o.value===String(value)))ensureSelectValue(el,String(value),String(value));el.value=value==null?'':value;}
function langCheck(form,name,values){if(!form)return;form.querySelectorAll(`[name="${name}"]`).forEach(x=>{x.checked=values.map(String).includes(x.value);});}
function langFormValues(form){const fd=new FormData(form),get=n=>String(fd.get(n)||'').trim();return{fd,get};}
function langRequireLanguage(get){const id=get('languageId');if(!id){toast('اول یک زبان اضافه کن');return null;}return id;}
function langOpenEditor(kind,id){
  const d=langData(),item=({
    task:d.tasks,vocab:d.vocab,grammar:d.grammar,resource:d.resources,goal:d.goals,record:d.records,mock:d.mocks,topic:d.topics,idea:d.ideas,
  }[kind]||[]).find(x=>x.id===id);if(!item)return;
  if(kind==='task'){
    langOpenModal('langTaskModal');const f=$('#langTaskForm');langSet(f,'id',id);langSet(f,'languageId',item.languageId);langRefreshTaskGoals();langSet(f,'title',item.title);langSet(f,'date',item.date);langSet(f,'frequency',item.frequency||'once');langCheck(f,'days',item.days||[]);langSet(f,'kind',item.kind||'study');langSet(f,'skill',item.skill||'');langSet(f,'goalId',item.goalId||'');langSet(f,'minutes',item.minutes||30);langSet(f,'note',item.note||'');const classCheck=f.elements.namedItem('isClass');if(classCheck)classCheck.checked=!!item.isClass;
  }else if(kind==='goal'){
    langOpenModal('langGoalModal');const f=$('#langGoalForm');['id','languageId','title','period','target','unit','current','type','skill'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='resource'){
    langOpenModal('langResourceModal');const f=$('#langResourceForm');['id','languageId','title','type','status','from','to','unit','url','note'].forEach(n=>langSet(f,n,item[n]));langCheck(f,'skills',item.skills||[]);
  }else if(kind==='vocab'){
    langOpenModal('langVocabModal');const f=$('#langVocabForm');['id','languageId','word','translation','pronunciation','example','synonyms','antonyms','topic','level','status','reviewDate','note'].forEach(n=>langSet(f,n,item[n]));langCheck(f,'topics',Array.isArray(item.topics)&&item.topics.length?item.topics:[item.topic].filter(Boolean));
  }else if(kind==='grammar'){
    langOpenModal('langGrammarModal');const f=$('#langGrammarForm');['id','languageId','title','topic','level','status','reviewDate','note','examples'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='topic'){
    langOpenModal('langTopicModal');const f=$('#langTopicForm');['id','languageId','title'].forEach(n=>langSet(f,n,item[n]));
  }else if(kind==='record'){
    langState.skill=item.skill||langState.skill||'Reading';langOpenModal('langRecordModal');const f=$('#langRecordForm');['id','languageId','skill','type','score','date','topic','question','source','part','questionCount','correct','minutes','unfamiliar','draft','corrected','improved','audio','note'].forEach(n=>langSet(f,n,item[n]));Object.keys(LANG_ERROR_LABELS).forEach(k=>langSet(f,'error_'+k,item.errors&&item.errors[k]||0));
  }else if(kind==='mock'){
    langOpenModal('langMockModal','آزمون آزمایشی');const f=$('#langMockForm');['id','languageId','title','date','duration','organizer','overall','note'].forEach(n=>langSet(f,n,item[n]));LANG_SKILLS.forEach(s=>langSet(f,'score_'+s.id,item.scores&&item.scores[s.id]));
  }else if(kind==='idea'){
    langOpenModal('langIdeaModal','لغت');const f=$('#langIdeaForm');['id','languageId','title','content','category','ideaId'].forEach(n=>langSet(f,n,item[n]));const used=f.elements.namedItem('used');if(used)used.checked=!!item.used;langRefreshIdeaOptions();
  }
  const modalId={task:'langTaskModal',vocab:'langVocabModal',grammar:'langGrammarModal',resource:'langResourceModal',goal:'langGoalModal',record:'langRecordModal',mock:'langMockModal',topic:'langTopicModal',idea:'langIdeaModal'}[kind];if(modalId)langSetModalDelete(modalId,kind,id);
}
function langDelete(kind,id){
  const d=langData(),map={task:'tasks',vocab:'vocab',grammar:'grammar',resource:'resources',goal:'goals',record:'records',mock:'mocks',idea:'ideas',topic:'topics'};
  if(!map[kind])return;if(!window.confirm('این مورد از بخش زبان حذف شود؟'))return;
  d[map[kind]]=d[map[kind]].filter(x=>x.id!==id);document.querySelectorAll('.lang-overlay.open').forEach(x=>x.classList.remove('open'));save();renderLanguage();toast('مورد حذف شد');
}
function langReviewAnswer(good){
  const items=langReviewItems(langState.flashAll);if(!items.length)return;const item=items[Math.min(langState.flashIndex,items.length-1)],d=langData(),list=item.type==='vocab'?d.vocab:d.grammar,original=list.find(x=>x.id===item.id);if(!original)return;
  const box=good?Math.min(5,Number(original.box||1)+1):1;original.box=box;original.status=!good?'new':box===1?'new':box===2?'learning':box===3?'nearly':'known';original.reviewDate=addDays(TODAY,LANG_REVIEW_DAYS[box-1]);langState.flashIndex=(langState.flashIndex+1)%Math.max(1,items.length);langState.flashFlipped=false;save();toast(good?'کارت به جعبه‌ی بعدی رفت':'کارت برای مرور دوباره ثبت شد');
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
  if(a==='langEditLanguage'){langOpenModal('langLanguageModal','تنظیم زبان');const l=langData().languages.find(x=>x.id===id);if(!l)return;const f=$('#langLanguageForm');['id','name','level','exam','examDate','goal'].forEach(n=>langSet(f,n,l[n]));langSetModalDelete('langLanguageModal','language',id);return;}
  if(a==='langDeleteLanguage'){
    const l=langData().languages.find(x=>x.id===id);if(!l)return;if(!window.confirm('زبان «'+l.name+'» و همه‌ی برنامه، واژگان، منابع و آزمون‌های مرتبط با آن حذف شوند؟'))return;
    const d=langData();if(langState.timer){clearInterval(langState.timer.interval);langState.timer=null;};['vocab','grammar','topics','goals','tasks','resources','records','mocks','ideas'].forEach(k=>{d[k]=d[k].filter(x=>x.languageId!==id);});d.languages=d.languages.filter(x=>x.id!==id);langState.languageId=null;langState.topic='all';save();renderLanguage();toast('زبان و داده‌های مرتبط حذف شد');return;
  }
  if(a==='langSelectSkill'){langState.skill=el.dataset.skill;langState.skillView='records';renderLanguage();return;}
  if(a==='langSkillView'){langState.skillView=el.dataset.view;renderLanguage();return;}
  if(a==='langPlanSection'){langState.planSection=el.dataset.section;renderLanguage();return;}
  if(a==='langPlanMode'){langState.planMode=el.dataset.mode;renderLanguage();return;}
  if(a==='langDateShift'){langShift(Number(el.dataset.dir));renderLanguage();return;}
  if(a==='langToday'){langState.ref=TODAY;renderLanguage();return;}
  if(a==='langTaskToggle'){langToggleTask(id,el.dataset.date);return;}
  if(a==='langNewTask'){langOpenModal('langTaskModal');const f=$('#langTaskForm');f.reset();langSet(f,'id','');langSet(f,'date',langState.ref);langSet(f,'languageId',langCurrent()&&langCurrent().id);langRefreshTaskGoals();return;}
  if(a==='langNewGoal'){langOpenModal('langGoalModal');const f=$('#langGoalForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'type','manual');return;}
  if(a==='langNewResource'){langOpenModal('langResourceModal');const f=$('#langResourceForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewVocab'){langOpenModal('langVocabModal');const f=$('#langVocabForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'reviewDate',TODAY);return;}
  if(a==='langNewGrammar'){langOpenModal('langGrammarModal');const f=$('#langGrammarForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'reviewDate',TODAY);return;}
  if(a==='langNewTopic'){langOpenModal('langTopicModal');const f=$('#langTopicForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewRecord'){langState.skill=el.dataset.skill||langState.skill||'Reading';langOpenModal('langRecordModal');const f=$('#langRecordForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'skill',langState.skill);langSet(f,'date',TODAY);renderLanguage();return;}
  if(a==='langNewMock'){langOpenModal('langMockModal');const f=$('#langMockForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);langSet(f,'date',TODAY);return;}
  if(a==='langNewIdea'){langOpenModal('langIdeaModal');const f=$('#langIdeaForm');f.reset();langSet(f,'id','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langNewIdeaFromVocab'){langOpenModal('langIdeaVocabModal');const f=$('#langIdeaVocabForm');f.reset();langSet(f,'languageId',langCurrent()&&langCurrent().id);langRefreshIdeaVocab();return;}
  if(a==='langEdit'){langOpenEditor(el.dataset.kind,id);return;}
  if(a==='langDelete'){langDelete(el.dataset.kind,id);return;}
  if(a==='langStartReview'){langState.tab='vocab';langState.vocabView='boxes';langState.flashAll=false;langState.flashIndex=0;renderLanguage();return;}
  if(a==='langOpenWeek'){langState.planMode='week';langState.ref=el.dataset.date;renderLanguage();return;}
  if(a==='langOpenDay'){langState.planMode='day';langState.ref=el.dataset.date;renderLanguage();return;}
  if(a==='langVocabView'){langState.vocabView=el.dataset.view;langState.flashIndex=0;langState.flashAll=false;renderLanguage();return;}
  if(a==='langTopicToggle'){langState.topicOpen=langState.topicOpen===id?null:id;renderLanguage();return;}
  if(a==='langTopicFilter'){langState.topic=el.dataset.topic;langState.vocabView='list';renderLanguage();return;}
  if(a==='langNewTopicQuestion'){langOpenModal('langTopicQuestionModal','سؤال احتمالی');const f=$('#langTopicQuestionForm');f.reset();langSet(f,'topicId',id);langSet(f,'questionId','');langSet(f,'languageId',langCurrent()&&langCurrent().id);return;}
  if(a==='langEditQuestion'){const topic=langData().topics.find(t=>t.id===el.dataset.topic),q=topic&&(topic.questions||[]).find(x=>x.id===id);if(!topic||!q)return;langOpenModal('langTopicQuestionModal','ویرایش سؤال');const f=$('#langTopicQuestionForm');langSet(f,'topicId',topic.id);langSet(f,'questionId',q.id);langSet(f,'languageId',topic.languageId);langSet(f,'title',q.title);return;}
  if(a==='langDeleteQuestion'){const topic=langData().topics.find(t=>t.id===el.dataset.topic);if(!topic||!window.confirm('این سؤال حذف شود؟'))return;topic.questions=(topic.questions||[]).filter(x=>x.id!==id);save();renderLanguage();toast('سؤال حذف شد');return;}
  if(a==='langVocabStatus'){langState.vocabStatus=el.dataset.status;renderLanguage();return;}
  if(a==='langQuickSave'){langQuickSave();return;}
  if(a==='langQuickPaste'){langPasteQuick();return;}
  if(a==='langSpeak'){langSpeak(el.dataset.text);return;}
  if(a==='langErrorStep'){const input=document.getElementById('langRecordError_'+el.dataset.field);if(input)input.value=Math.max(0,(Number(input.value)||0)+Number(el.dataset.delta||0));return;}
  if(a==='langFlashAll'){langState.flashAll=true;langState.flashIndex=0;renderLanguage();return;}
  if(a==='langFlashShow'){langState.flashFlipped=!langState.flashFlipped;renderLanguage();return;}
  if(a==='langFlashNext'){langState.flashIndex++;langState.flashFlipped=false;renderLanguage();return;}
  if(a==='langFlashAgain'){langReviewAnswer(false);return;}
  if(a==='langFlashGood'){langReviewAnswer(true);return;}
  if(a==='langUseVocab'){const v=langData().vocab.find(x=>x.id===id);langAddIdeaFromVocab(v,'');return;}
  if(a==='langIdeaFilter'){langState.ideaFilter=el.dataset.filter;renderLanguage();return;}
  if(a==='langIdeaToggle'){const i=langData().ideas.find(x=>x.id===id);if(i){i.used=!i.used;save();}return;}
  if(a==='langTimerStart'){langStartTimer(id,el.dataset.date);return;}
  if(a==='langTimerStop'){langStopTimer();return;}
  if(a==='langTimerCancel'){langCancelTimer();return;}
  if(a==='langScrollWeaknesses'){langState.skillView='weaknesses';renderLanguage();return;}
  if(a==='langScrollIdeas'){langState.skillView='ideas';renderLanguage();return;}
});

document.addEventListener('change',e=>{
  if(e.target.id==='langLanguageSelect'){if(langState.timer){clearInterval(langState.timer.interval);langState.timer=null;}langState.languageId=e.target.value;langState.flashIndex=0;langState.topic='all';langState.vocabQuery='';langState.vocabStatus='all';langState.vocabLevel='all';renderLanguage();}
  if(e.target.id==='langTaskLanguage')langRefreshTaskGoals();
  if(e.target.classList&&e.target.classList.contains('lang-language-field'))langRefreshTopicSelects();
  if(e.target.id==='langVocabStatusFilter'){langState.vocabStatus=e.target.value;renderLanguage();}
  if(e.target.id==='langVocabLevelFilter'){langState.vocabLevel=e.target.value;renderLanguage();}
  if(e.target.id==='langVocabTopicFilter'){langState.topic=e.target.value;renderLanguage();}
  if(e.target.id==='langResourceSkillFilter'){langState.resourceSkill=e.target.value;renderLanguage();}
  if(e.target.id==='langResourceTypeFilter'){langState.resourceType=e.target.value;renderLanguage();}
  if(e.target.id==='langIdeaVocabLanguage')langRefreshIdeaVocab();
  if(e.target.id==='langIdeaVocab'&&e.target.value){const v=langData().vocab.find(x=>x.id===e.target.value),category=document.getElementById('langIdeaVocabCategory');if(v){langState.languageId=v.languageId;langAddIdeaFromVocab(v,category?category.value:'');}}
});

document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-lang-act="langSelectSkill"],[data-lang-act="langFlashShow"]')){e.preventDefault();e.target.click();return;}
  if(e.key==='Enter'&&['langQuickWord','langQuickTranslation'].includes(e.target.id)){e.preventDefault();langQuickSave();}
});
document.addEventListener('input',e=>{
  if(e.target.id==='langResourceSearch'){langState.resourceQuery=e.target.value;const pos=e.target.selectionStart;renderLanguage();const next=document.getElementById('langResourceSearch');if(next){next.focus();try{next.setSelectionRange(pos,pos);}catch(err){}}return;}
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
    const title=get('title');if(!title)return;const row={id:id||langUid('lt'),languageId,title,date:get('date')||null,frequency:get('frequency')||'once',days:fd.getAll('days').map(Number),kind:get('kind')||'study',skill:get('skill'),goalId:get('goalId')||null,isClass:fd.get('isClass')==='on',minutes:get('minutes')===''?null:Math.max(0,Number(get('minutes'))||0),note:get('note'),doneDates:id&&d.tasks.find(t=>t.id===id)?d.tasks.find(t=>t.id===id).doneDates||{}:{},doneMinutes:id&&d.tasks.find(t=>t.id===id)?d.tasks.find(t=>t.id===id).doneMinutes||{}:{}};const old=d.tasks.find(t=>t.id===id);if(old)Object.assign(old,row);else d.tasks.push(row);langCloseModal('langTaskModal');
  }else if(formId==='langGoalForm'){
    const old=d.goals.find(x=>x.id===id),row={id:id||langUid('lg'),languageId,title:get('title'),type:get('type')||(old&&old.type)||'manual',skill:get('skill')||(old&&old.skill)||'',period:get('period')||(old&&old.period)||'week',target:Math.max(1,Number(get('target'))||1),unit:get('unit')||(old&&old.unit)||'',current:get('current')===''?old?Number(old.current)||0:0:Math.max(0,Number(get('current'))||0)};if(old)Object.assign(old,row);else d.goals.push(row);langCloseModal('langGoalModal');
  }else if(formId==='langResourceForm'){
    const url=get('url');if(url&&!langSafeUrl(url)){toast('لینک باید با https:// یا http:// شروع شود');return;}const row={id:id||langUid('lr'),languageId,title:get('title'),type:get('type'),skills:fd.getAll('skills'),status:get('status'),from:get('from'),to:get('to'),unit:get('unit'),url,note:get('note')};const old=d.resources.find(x=>x.id===id);if(old)Object.assign(old,row);else d.resources.push(row);langCloseModal('langResourceModal');
  }else if(formId==='langVocabForm'||formId==='langGrammarForm'){
    const isVocab=formId==='langVocabForm',list=isVocab?d.vocab:d.grammar,prefix=isVocab?'langVocab':'langGrammar',title=get(isVocab?'word':'title');if(!title)return;const row={id:id||langUid(isVocab?'lv':'lgr'),languageId,...(isVocab?{word:title,translation:get('translation'),pronunciation:get('pronunciation'),example:get('example'),synonyms:get('synonyms'),antonyms:get('antonyms')}:{title,examples:get('examples')}),topic:get('topic')||fd.getAll('topics')[0]||'',topics:isVocab?fd.getAll('topics'):undefined,level:get('level'),status:get('status')||'new',reviewDate:get('reviewDate')||TODAY,note:get('note'),box:id&&list.find(x=>x.id===id)?list.find(x=>x.id===id).box||1:1};const old=list.find(x=>x.id===id);if(old)Object.assign(old,row);else list.push(row);langCloseModal(prefix+'Modal');
  }else if(formId==='langTopicForm'){
    const title=get('title');if(!title)return;const row={id:id||langUid('ltop'),languageId,title};const old=d.topics.find(x=>x.id===id);if(old)Object.assign(old,row);else d.topics.push(row);langCloseModal('langTopicModal');
  }else if(formId==='langTopicQuestionForm'){
    const topic=d.topics.find(t=>t.id===get('topicId')),title=get('title'),qid=get('questionId');if(!topic||!title)return;if(!Array.isArray(topic.questions))topic.questions=[];const old=topic.questions.find(q=>q.id===qid);if(old)old.title=title;else topic.questions.push({id:langUid('tq'),title});langCloseModal('langTopicQuestionModal');langState.topicOpen=topic.id;save();toast('سؤال ذخیره شد');return;
  }else if(formId==='langRecordForm'){
    const old=d.records.find(x=>x.id===id),rawScore=get('score');if(rawScore===''){toast('نمره را وارد کن');return;}
    const score=Math.max(0,Math.min(100,Number(rawScore)||0)),number=(name,fallback=null)=>{const raw=get(name);if(raw==='')return fallback;const value=Number(raw);return Number.isFinite(value)?value:fallback;},text=name=>get(name)||(old&&old[name]!=null?old[name]:'');
    const audio=text('audio');if(audio&&!langSafeUrl(audio)){toast('لینک صدا باید با http:// یا https:// شروع شود');return;}
    const row={id:id||langUid('lrec'),languageId,type:text('type')||'practice',skill:get('skill')||(old&&old.skill)||'Reading',date:get('date')||(old&&old.date)||TODAY,topic:text('topic'),question:text('question'),source:text('source'),part:text('part'),questionCount:number('questionCount'),correct:number('correct'),minutes:number('minutes',0),unfamiliar:text('unfamiliar'),draft:text('draft'),corrected:text('corrected'),improved:text('improved'),score,audio,note:text('note'),errors:{}};
    Object.keys(LANG_ERROR_LABELS).forEach(k=>row.errors[k]=Math.max(0,number('error_'+k,old&&old.errors?old.errors[k]||0:0)));langState.skill=row.skill;if(old)Object.assign(old,row);else d.records.push(row);langCloseModal('langRecordModal');
  }else if(formId==='langMockForm'){
    const old=d.mocks.find(x=>x.id===id),scores={...(old&&old.scores?old.scores:{})};LANG_SKILLS.forEach(s=>{const value=get('score_'+s.id);if(value!=='')scores[s.id]=Math.max(0,Math.min(100,Number(value)||0));else delete scores[s.id];});
    const row={id:id||langUid('lm'),languageId,title:get('title'),date:get('date')||TODAY,organizer:get('organizer'),duration:Number(get('duration'))||0,scores,overall:get('overall')===''?old?old.overall??null:null:Math.max(0,Math.min(100,Number(get('overall'))||0)),note:get('note')};if(old)Object.assign(old,row);else d.mocks.push(row);langCloseModal('langMockModal');
  }else if(formId==='langIdeaForm'){
    const old=d.ideas.find(x=>x.id===id),row={id:id||langUid('li'),languageId,title:get('title'),content:get('content'),category:get('category'),ideaId:get('ideaId')||null,vocabId:old?old.vocabId||null:null,used:fd.get('used')==='on',createdAt:old?old.createdAt||TODAY:TODAY};if(old)Object.assign(old,row);else d.ideas.push(row);langCloseModal('langIdeaModal');langState.skillView='ideas';
  }else if(formId==='langIdeaVocabForm'){
    const category=get('category'),ids=fd.getAll('vocabIds'),selected=ids.length?ids:get('vocabId')?[get('vocabId')]:[];selected.forEach(vid=>{const v=d.vocab.find(x=>x.id===vid);if(v)langAddIdeaFromVocab(v,category);});langCloseModal('langIdeaVocabModal');save();renderLanguage();toast('لغت به ایده‌پردازی اضافه شد');return;
  }else return;
  save();toast('تغییرات زبان ذخیره شد');
});

langEnsureModals();
