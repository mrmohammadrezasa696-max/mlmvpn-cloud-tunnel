const catOf=id=>effCats().find(c=>c.id===id)||{n:'—',c:'#999',subs:[]};
const subList=catId=>catOf(catId).subs||[];

/* ── تاریخچه‌ی ساخته‌شده (مثل دمو پر) + داده‌ی واقعی کاربر ── */
const HIST_BASE={};
(function buildHist(){
  const W={study:.374,lang:.128,work:.178,sport:.137,read:.061,family:.072,fun:.050};
  const TARGET={study:7820,lang:2650,work:3675,sport:2945,read:1285,family:1575,fun:1070};
  const hand={
    0:{study:125},
    1:{study:265,lang:50,sport:65},
    2:{study:210,lang:45,work:65,sport:65,read:30},
    3:{work:160,read:30,family:45,fun:25},
    4:{study:75,lang:90,work:70,sport:30,read:25,family:40,fun:25},
    5:{study:75,lang:90,work:70,sport:35,read:25,family:40,fun:25},
    6:{study:70,lang:80,work:70,sport:25,read:20,family:40,fun:20},
    7:{study:120,work:60,sport:40,lang:20,read:20},
    8:{study:115,work:60,sport:35,lang:25,read:20},
    9:{study:110,work:55,sport:40,lang:25,read:20},
  };
  const sleeps={0:7.75,1:7.75,2:8,3:7.25,4:7,5:7.5,6:6.75,7:7,8:7.5,9:7};
  const xps={0:24,1:78,2:84,3:70,4:62,5:66,6:58,7:52,8:50,9:48};
  for(let off=0;off<=9;off++){const d=addDays(TODAY,-off);HIST_BASE[d]={min:Object.assign({},hand[off]),sleep:sleeps[off],stars:(off===0||off===1)?4:3,xp:xps[off],note:off===1?NOTES_POOL[0]:''};}
  for(let off=10;off<=364;off++){
    const d=addDays(TODAY,-off);
    const r=seeded('day'+d);
    const e={min:{},sleep:Math.round((5.5+seeded('sl'+d)*3)*4)/4,stars:0,xp:0,note:''};
    if(r<.206){
      const total=Math.round((150+seeded('tot'+d)*280)/5)*5;
      Object.keys(W).forEach(cid=>{const m=Math.round(total*W[cid]*(0.45+seeded(d+cid)*1.1)/5)*5;if(m>=15)e.min[cid]=m;});
      e.stars=2+Math.floor(seeded('st'+d)*4);
      const tm=Object.values(e.min).reduce((a,b)=>a+b,0);
      e.xp=Math.round(tm*.18)+10*Math.floor(seeded('xp'+d)*5);
      if(seeded('nt'+d)<.16)e.note=NOTES_POOL[Math.floor(seeded('nt'+d+'x')*NOTES_POOL.length)];
    }
    HIST_BASE[d]=e;
  }
  Object.keys(TARGET).forEach(cid=>{
    let sum=0;for(let off=10;off<=364;off++)sum+=HIST_BASE[addDays(TODAY,-off)].min[cid]||0;
    if(!sum)return;const f=TARGET[cid]/sum;
    for(let off=10;off<=364;off++){const e=HIST_BASE[addDays(TODAY,-off)];if(e.min[cid])e.min[cid]=Math.max(5,Math.round(e.min[cid]*f/5)*5);}
  });
  const TT={study:8985,lang:3075,work:4285,sport:3280,read:1475,family:1740,fun:1165};
  Object.keys(TT).forEach(cid=>{
    for(let pass=0;pass<40;pass++){
      let sum=0;for(let off=0;off<=364;off++)sum+=HIST_BASE[addDays(TODAY,-off)].min[cid]||0;
      let diff=TT[cid]-sum;if(!diff)break;
      let bo=null,bv=-1;for(let off=10;off<=364;off++){const e=HIST_BASE[addDays(TODAY,-off)];if(e.min[cid]&&e.min[cid]>bv){bv=e.min[cid];bo=e;}}
      if(!bo)break;
      bo.min[cid]=Math.max(5,bv+diff);
    }
  });
  let xs=0;for(let off=0;off<=364;off++)xs+=HIST_BASE[addDays(TODAY,-off)].xp||0;
  if(xs>0){const f=5110/xs;for(let off=0;off<=364;off++){const e=HIST_BASE[addDays(TODAY,-off)];e.xp=Math.round(e.xp*f);}let xs2=0;for(let off=0;off<=364;off++)xs2+=HIST_BASE[addDays(TODAY,-off)].xp||0;HIST_BASE[TODAY].xp+=5110-xs2;}if(SEED_LOG_XP){const y1d=addDays(TODAY,-1);if(HIST_BASE[y1d])HIST_BASE[y1d].xp=Math.max(0,(HIST_BASE[y1d].xp||0)-SEED_LOG_XP);}
})();
function histEntry(d){
  const base=HIST_BASE[d]?JSON.parse(JSON.stringify(HIST_BASE[d])):{min:{},sleep:0,stars:0,xp:0,note:''};
  const l=S.log[d];
  if(l){
    if(l.minutesByCat)Object.keys(l.minutesByCat).forEach(k=>{base.min[k]=(base.min[k]||0)+l.minutesByCat[k];});
    if(l.awards)base.xp+=Object.values(l.awards).reduce((a,b)=>a+b,0);
  }
  base.totalMin=Object.values(base.min).reduce((a,b)=>a+b,0);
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
function ensureLog(d){if(!S.log[d])S.log[d]={awards:{},minutesByCat:{}};if(!S.log[d].awards)S.log[d].awards={};if(!S.log[d].minutesByCat)S.log[d].minutesByCat={};if(!S.log[d].taskSpent)S.log[d].taskSpent={};if(!S.log[d].taskCredit)S.log[d].taskCredit={};return S.log[d];}
function award(d,key,pts){const l=ensureLog(d);if(pts>0)l.awards[key]=pts;else delete l.awards[key];}
function addMinutes(d,cid,min){const l=ensureLog(d);l.minutesByCat[cid]=Math.max(0,(l.minutesByCat[cid]||0)+min);}
const isAwarded=(d,key)=>!!(S.log[d]&&S.log[d].awards&&S.log[d].awards[key]);
function xpForTask(t){return t.xp||(Math.round((t.min||60)/8)+(t.pri==='مهم'?8:t.pri==='متوسط'?4:0));}

/* ── تسک‌ها ── */
function tasksForDate(d){
  const wi=wIdxOf(d);
  return S.tasks.filter(t=>{
    if(t.rep==='روزانه')return true;
    if(t.rep==='هفتگی'){
      const days=Array.isArray(t.days)&&t.days.length?t.days:(t.day!=null&&t.day>=0?[t.day]:[]);
      return (!t.week||t.week===weekStart(d))&&days.includes(wi);
    }
    if(t.rep==='موقت')return t.date===d||(!t.done&&t.date&&t.date<d);
    return false;
  });
}
function taskDoneOn(t,d){
  if(t.rep==='موقت')return t.done&&(!t.doneDate||t.doneDate===d);
  return isAwarded(d,'task:'+t.id);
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
  save();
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
  save();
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
