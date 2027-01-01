const catOf=id=>effCats().find(c=>c.id===id)||{n:'—',c:'#999',subs:[]};
const subList=catId=>catOf(catId).subs||[];

/* History contains only explicit logs saved by the user. No synthetic demo
   history is generated for a blank planner. */
const HIST_BASE={};
/* histEntry() is called hundreds of times per render (totalXP walks 365 days,
   the dashboards walk 365 more). It used to deep-clone a template on every
   call; the result is cached per day and the cache is dropped whenever the
   day log changes. */
const histCache=new Map();
function invalidateHist(){histCache.clear();}
function histEntry(d){
  const cached=histCache.get(d);
  if(cached)return cached;
  const base=HIST_BASE[d]?JSON.parse(JSON.stringify(HIST_BASE[d])):{min:{},sleep:0,stars:0,xp:0,note:''};
  const l=S.log[d];
  if(l){
    if(l.minutesByCat)Object.keys(l.minutesByCat).forEach(k=>{base.min[k]=(base.min[k]||0)+l.minutesByCat[k];});
    if(l.awards)base.xp+=Object.values(l.awards).reduce((a,b)=>a+b,0);
  }
  base.totalMin=Object.values(base.min).reduce((a,b)=>a+b,0);
  histCache.set(d,base);
  return base;
}
const dayXP=d=>histEntry(d).xp;
const totalXP=()=>{let s=0;for(let off=364;off>=0;off--)s+=dayXP(addDays(TODAY,-off));return s;};
function catMinutes(cid,from,to){let s=0;let d=from;let g=0;while(d<=to&&g<800){s+=histEntry(d).min[cid]||0;d=addDays(d,1);g++;}return s;}
function rangeMinutes(from,to){let s=0;let d=from;let g=0;while(d<=to&&g<800){s+=histEntry(d).totalMin;d=addDays(d,1);g++;}return s;}
function activeDays(from,to,pred){let s=0;let d=from;let g=0;while(d<=to&&g<800){if(pred(d))s++;d=addDays(d,1);g++;}return s;}
function catStreak(cid){
  let n=0,d=TODAY;
  if(!(histEntry(d).min[cid]>0))d=addDays(d,-1);
  while(histEntry(d).min[cid]>0){n++;d=addDays(d,-1);}
  return n;
}
const LV_STEP=500;
const LV_NAMES=['تازه‌کار','کوشا','مصمم','پیشرو','مشتاق','استوار','کهکشانی'];
function lvl(){const x=totalXP();let n=1,need=LV_STEP,base=0;while(x>=base+need&&n<50){base+=need;n++;need=Math.min(need*2,2000);}return{n,p:x-base,need,name:LV_NAMES[Math.min(n-1,LV_NAMES.length-1)]};}

/* ── XP / دقیقه روی لاگ روزانه ── */
/* Any mutation of the task list must drop the cached index. */
function setTasks(list){S.tasks=Array.isArray(list)?list:[];invalidateTaskIndex();invalidateHist();}
function ensureLog(d){if(!S.log[d])S.log[d]={awards:{},minutesByCat:{}};if(!S.log[d].awards)S.log[d].awards={};if(!S.log[d].minutesByCat)S.log[d].minutesByCat={};if(!S.log[d].taskSpent)S.log[d].taskSpent={};if(!S.log[d].taskCredit)S.log[d].taskCredit={};return S.log[d];}
function award(d,key,pts){const l=ensureLog(d);if(pts>0)l.awards[key]=pts;else delete l.awards[key];invalidateHist();}
function addMinutes(d,cid,min){const l=ensureLog(d);l.minutesByCat[cid]=Math.max(0,(l.minutesByCat[cid]||0)+min);invalidateHist();}
const isAwarded=(d,key)=>!!(S.log[d]&&S.log[d].awards&&S.log[d].awards[key]);
function xpForTask(t){return t.xp||(Math.round((t.min||60)/8)+(t.pri==='مهم'?8:t.pri==='متوسط'?4:0));}

/* ── تسک‌ها ── */
/* Task index.
   The week and month views used to scan the whole task list once per day
   (49 full passes for a week, 31 for a month), which made a planner with a
   few hundred records feel frozen. The index groups tasks once and turns
   those lookups into a map read.
   The index is rebuilt lazily whenever the task list changes. */
let taskIndexCache=null;
let taskIndexStamp='';

/* The signature of the task list.

   The index used to be keyed on the length of the list, which meant a
   task that changed in place — a one-off task turned into a daily one,
   a task moved to another day — left a stale index behind. The task then
   disappeared from the day it belonged to, with nothing to explain why.

   The signature covers the fields the index actually reads, so any
   change that matters rebuilds the index and nothing else does. */
function taskListSignature(){
  const tasks=Array.isArray(S.tasks)?S.tasks:[];
  const parts=[];
  for(let i=0;i<tasks.length;i+=1){
    const t=tasks[i];
    if(!t){parts.push('n');continue;}
    parts.push(t.id||'',t.rep||'',t.date||'',t.week||'',t.day==null?'':t.day,
      Array.isArray(t.days)?t.days.join('.'):'');
  }
  return parts.join('\u0001');
}

function invalidateTaskIndex(){taskIndexCache=null;taskIndexStamp='';}
function buildTaskIndex(){
  const idx={daily:[],weekly:[],byDate:new Map(),byId:new Map(),all:[]};
  const tasks=Array.isArray(S.tasks)?S.tasks:[];
  for(const t of tasks){
    idx.all.push(t);
    if(t&&t.id)idx.byId.set(t.id,t);
    if(!t)continue;
    if(t.rep==='روزانه'){idx.daily.push(t);continue;}
    if(t.rep==='هفتگی'){
      idx.weekly.push(t);
      const days=Array.isArray(t.days)&&t.days.length?t.days:(t.day!=null&&t.day>=0?[t.day]:[]);
      for(const di of days){
        const key='w'+(t.week||'')+':'+di;
        if(!idx.byDate.has(key))idx.byDate.set(key,[]);
        idx.byDate.get(key).push(t);
      }
      continue;
    }
    if(t.rep==='موقت'&&t.date){
      if(!idx.byDate.has(t.date))idx.byDate.set(t.date,[]);
      idx.byDate.get(t.date).push(t);
    }
  }
  return idx;
}
function taskIndex(){
  const stamp=taskListSignature();
  if(taskIndexCache&&taskIndexStamp===stamp)return taskIndexCache;
  const built=buildTaskIndex();
  taskIndexCache=built;
  taskIndexStamp=stamp;
  return built;
}
/* Daily (recurring) tasks, grouped once instead of per render. */
function dailyTasks(){return taskIndex().daily;}
/* Weekly tasks scheduled on weekday index `di` of week starting `ws`. */
function weeklyTasksOn(ws,di){
  const idx=taskIndex();
  const key='w'+(ws||'')+':'+di;
  return idx.byDate.get(key)||[];
}
/* One-off tasks dated `d`. */
function tasksOnDate(d){
  const idx=taskIndex();
  return idx.byDate.get(d)||[];
}
function tasksForDate(d){
  const wi=wIdxOf(d);
  const idx=taskIndex();
  const out=[];
  for(const t of idx.daily)out.push(t);
  const wk=idx.byDate.get('w'+(S.tasksWeek||'')+':'+wi);
  /* Weekly tasks are stored per week; the exact week key is only known by
     the task itself, so fall back to the index when a direct match is absent. */
  if(wk)for(const t of wk)out.push(t);
  for(const t of idx.weekly){
    if(out.indexOf(t)!==-1)continue;
    const days=Array.isArray(t.days)&&t.days.length?t.days:(t.day!=null&&t.day>=0?[t.day]:[]);
    if((!t.week||t.week===weekStart(d))&&days.includes(wi))out.push(t);
  }
  for(const t of idx.byDate.get(d)||[]){
    if(t.rep!=='موقت')continue;
    if(t.date===d||(!t.done&&t.date&&t.date<d))out.push(t);
  }
  return out;
}
function taskDoneOn(t,d){
  if(t.universityKind&&t.rep==='موقت')return !!t.done&&(!t.doneDate||d===t.date||d===t.doneDate);
  if(t.rep==='موقت')return t.done&&(!t.doneDate||t.doneDate===d);
  return isAwarded(d,'task:'+t.id);
}
/* taskDoneOn() was called once per task per render, and each call walked the
   day log again. The day's award map is now read once and reused. */
function taskDoneMap(d){
  const l=S.log&&S.log[d];
  const awards=l&&l.awards?l.awards:null;
  return {
    awarded(id){return awards?!!awards['task:'+id]:false;},
  };
}
/* Day status is derived from the current day items, never from XP or a saved color. */
function dayProgress(d){
  const tasks=tasksForDate(d);
  const reminders=(S.reminders||[]).filter(r=>r.date===d);
  const total=tasks.length+reminders.length;
  const done=tasks.filter(t=>taskDoneOn(t,d)).length+reminders.filter(r=>r.done).length;
  const status=!total||done===0?'open':done===total?'complete':'partial';
  return {status,total,done};
}
function dayStatusText(p){
  if(!p.total)return 'بدون کار';
  if(p.status==='complete')return 'انجام‌شده';
  if(p.status==='partial')return 'نسبی';
  return 'انجام‌نشده';
}
function dayStatusBadge(d,compact){
  const p=dayProgress(d),label=dayStatusText(p);
  const description=label+(p.total?' · '+fa(p.done)+' از '+fa(p.total):'');
  return `<span class="day-status-badge day-status-${p.status}${compact?' day-status-mini':''}" title="${esc(description)}" aria-label="${esc(description)}"><span class="day-status-label">${esc(label)}</span>${p.total?`<span class="num">${fa(p.done)}/${fa(p.total)}</span>`:''}</span>`;
}
function setDayStatusClass(el,d){
  if(!el)return;
  ['complete','partial','open'].forEach(status=>el.classList.remove('day-status-'+status));
  el.classList.add('day-status-'+dayProgress(d).status);
}
function toggleTask(t,d,quiet){
  const l=ensureLog(d);
  const key='task:'+t.id;
  const spent=(l.taskSpent&&l.taskSpent[t.id])||0;
  if(t.rep==='موقت'){
    if(t.done){const cr=(l.taskCredit&&l.taskCredit[t.id])||0;addMinutes(d,t.cat,-cr);if(l.taskCredit)l.taskCredit[t.id]=0;t.done=false;t.doneDate=null;award(d,key,0);}
    else{t.done=true;t.doneDate=d;const credit=Math.max(0,(t.min||0)-spent);addMinutes(d,t.cat,credit);l.taskCredit[t.id]=credit;award(d,key,xpForTask(t));}
  }else{
    if(isAwarded(d,key)){const cr=(l.taskCredit&&l.taskCredit[t.id])||0;addMinutes(d,t.cat,-cr);if(l.taskCredit)l.taskCredit[t.id]=0;award(d,key,0);}
    else{const credit=Math.max(0,(t.min||0)-spent);addMinutes(d,t.cat,credit);l.taskCredit[t.id]=credit;award(d,key,xpForTask(t));}
  }
  save('task');
}
function adjustSpent(id,delta){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  const l=ensureLog(SEL);
  const cur=l.taskSpent[id]||0;
  const nv=Math.max(0,cur+delta);
  const realDelta=nv-cur;
  l.taskSpent[id]=nv;
  if(isAwarded(SEL,'task:'+id)||(t.rep==='موقت'&&t.done)){
    addMinutes(SEL,t.cat,realDelta);
    l.taskCredit[id]=Math.max(0,(l.taskCredit[id]||0)+realDelta);
  }
  save('task');
}
const priChip=p=>p==='مهم'?'<span class="chip pri-hi">مهم</span>':p==='متوسط'?'<span class="chip pri-md">متوسط</span>':'<span class="chip pri-lo">کم</span>';
const repDot=r=>r==='روزانه'?'#a97c50':r==='هفتگی'?'#7a6ff0':'#e0526e';

/* ── عادت‌ها ── */
/* Habits keep their original records in habitCustom.  A record with the same
   id as a built-in habit is an override; a deleted record is a tombstone.
   This lets the editor work without adding keys to the saved planner object. */
const effHabits=()=>{
  const rows=new Map();
  ROUTINE.forEach(h=>rows.set(h.id,{...h}));
  (Array.isArray(S.habitCustom)?S.habitCustom:[]).forEach(h=>{
    if(!h||!h.id)return;
    if(h.deleted){rows.delete(h.id);return;}
    const next={...(rows.get(h.id)||{}),...h};
    delete next.deleted;
    rows.set(h.id,next);
  });
  return [...rows.values()];
};

/* ── فلش‌کارت ── */

/* ── تب‌ها ── */
