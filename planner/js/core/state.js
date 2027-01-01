/* The planner starts without demo content. Existing browser data is kept,
   except for the exact records that came from the old demo seed. */
const SEED={
  theme:'glass-aurora',appearance:'auto',
  tasks:[],reminders:[],alerts:[],goals:[],journal:[],library:[],roadmap:[],
  habits:[],ttRows:[],timetable:{},
  university:{courses:[]},
  timeline:{workDays:[0,1,2,3,4],nightStart:'22:00',nightEnd:'06:00'},
  leitner:{cards:[],categories:[],reviewLog:[]},
  finance:{
    accounts:[{id:'main',name:'حساب اصلی',bal:0,icon:'landmark',primary:true}],
    tx:[],debts:[],budgets:[],trend:[],
  },
  log:{},notes:{},habitsLog:{},restDays:{},todayMode:'full',habitCustom:[],
  weekJournal:{},monthJournal:{},goalWeeks:{},
  catsExtra:[],subsExtra:{},deletedSubs:{},streakCat:'study',
  settings:{deadlineRemind:true,hour:9,min:0,xpMode:'item',identity:{title:'پلنر من',text:'',image:''}},
  backupAt:null,
  language:{
    languages:[],vocab:[],grammar:[],topics:[],goals:[],tasks:[],resources:[],records:[],mocks:[],ideas:[],
  },
  wellness:{days:{}},
  food:{goal:2500,entries:[]},
  body:{entries:[]},
  mindDump:{items:[]},
  freshTasks:[],
};
const KEY='yasi-planner-v3';
/* Appearance preferences are kept separate from planner records. Missing
   layout settings keep the original responsive shell byte-for-byte. */
const LAYOUT_DEFAULTS={
  fontScale:100,tabFontSize:0,tabWidth:0,tabHeight:0,
  boxScale:100,controlScale:100,orientation:'auto',placement:'auto',
};
const IDENTITY_DEFAULTS={title:'پلنر من',text:'',image:''};
function normalizeIdentitySettings(value){
  const src=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const text=(key,fallback,max)=>typeof src[key]==='string'?src[key].trim().slice(0,max):fallback;
  const image=typeof src.image==='string'&&src.image.length<=1500000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src.image)?src.image:'';
  return{
    title:text('title',IDENTITY_DEFAULTS.title,60)||IDENTITY_DEFAULTS.title,
    text:text('text',IDENTITY_DEFAULTS.text,180),
    image,
  };
}
function normalizeLayoutSettings(value){
  const src=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const number=(key,min,max,fallback)=>{
    const n=Number(src[key]);
    return Number.isFinite(n)&&n>0?Math.round(Math.min(max,Math.max(min,n))):fallback;
  };
  const optionalNumber=(key,min,max)=>{
    const n=Number(src[key]);
    return Number.isFinite(n)&&n>0?Math.round(Math.min(max,Math.max(min,n))):0;
  };
  let orientation=['auto','horizontal','vertical'].includes(src.orientation)?src.orientation:LAYOUT_DEFAULTS.orientation;
  const placement=['auto','top','bottom','left','right'].includes(src.placement)?src.placement:LAYOUT_DEFAULTS.placement;
  /* A fixed edge has a natural direction. If an imported backup contains a
     conflicting pair, the edge wins and orientation returns to automatic. */
  if((placement==='top'||placement==='bottom')&&orientation==='vertical')orientation='auto';
  if((placement==='left'||placement==='right')&&orientation==='horizontal')orientation='auto';
  return{
    fontScale:number('fontScale',90,120,LAYOUT_DEFAULTS.fontScale),
    tabFontSize:optionalNumber('tabFontSize',12,20),
    tabWidth:optionalNumber('tabWidth',72,240),
    tabHeight:optionalNumber('tabHeight',36,72),
    boxScale:number('boxScale',85,125,LAYOUT_DEFAULTS.boxScale),
    controlScale:number('controlScale',90,125,LAYOUT_DEFAULTS.controlScale),
    orientation,placement,
  };
}
let S;
try{const raw=localStorage.getItem(KEY);const base=JSON.parse(JSON.stringify(SEED));S=raw?Object.assign(base,JSON.parse(raw)):base;}catch(e){S=JSON.parse(JSON.stringify(SEED));}

/* Only exact demo identities are removed. A user-created or renamed record
   with a different title is left untouched. */
const DEMO_TASK_TITLES={
  d1:'کلاس‌های دانشگاه',d2:'مرور فلش‌کارت‌های امروز',
  w1:'آناتومی',w2:'فیزیولوژی',w3:'بیوشیمی',w4:'فیزیولوژی',w5:'مرور آناتومی',w6:'میکروب‌شناسی',w7:'فیزیک پزشکی',w8:'مهارت پرستاری',w9:'مرور آزاد',w10:'مرور هفتگی',w11:'آزمون آزمایشی',w12:'مطالعه سبک',
  m1:'خلاصه‌نویسی فصل اسکلت',m2:'چرخه‌ی قلبی را با شکل بکشم',m3:'حل ۱۰ تست گلیکولیز',m4:'آماده‌شدن ارائه‌ی اندیشه',
};
const DEMO_REMINDER_TITLES={
  r1:'برنامه‌ی امتحان‌ها رو از سایت دانشگاه چک کنم',r2:'تولد مامان؛ کیک رو سفارش بدم',r3:'گرفتن لباس‌ها از خشکشویی',
};
const DEMO_GOAL_TITLES={g1:'قبولی ترم ۱ هوشبری',g2:'معدل بالای ۱۷ این ترم',g3:'دوازده جلسه باشگاه',g4:'تموم کردن کتاب «عادت‌های اتمی»'};
const DEMO_JOURNAL_TEXT={
  j1:'امروز تمرکزم خیلی بهتر بود؛ تکنیک پومودورو واقعاً جواب می‌ده.',
  j2:'ایده: هفته‌ای یک روز فقط برای مرور بذارم.',
  j3:'ماک تست ۶٫۵ شد. رایتینگ هنوز ضعیفه؛ هفته‌ی بعد روزی یک نمونه.',
  j4:'بهترین دستاورد: ماک تست کامل. چیزی که یاد گرفتم: صبح‌ها بهتر درس می‌خونم.',
};
const DEMO_LIBRARY_TITLES={l1:'عادت‌های اتمی',l2:'Cambridge IELTS 18',l3:'پادکست بی‌پلاس',l4:'فیلم The Pursuit of Happyness',l5:'صد سال تنهایی',l6:'شازده کوچولو'};
const DEMO_PHASES={
  'فاز ۱ · پایه':'ترم ۱ هوشبری — آناتومی، فیزیو، بیوشیمی، میکروب',
  'فاز ۲ · تخصصی':'فیزیک پزشکی، مهارت پرستاری، اطلاع‌رسانی',
  'فاز ۳ · بالینی':'کارآموزی و ورود به محیط بالینی',
};
const DEMO_FIN_TX_TITLES={x1:'سینما با دوستان',x2:'خرید هفته',x3:'ترجمه‌ی فریلنس',x4:'کتاب درسی',x5:'اسنپ',x6:'حقوق پاره‌وقت',x7:'سهم من',x8:'خوراک ماه',x9:'اسنپ و مترو',x10:'شهریه‌ی باشگاه'};
const DEMO_FIN_TREND=[0,7800000,7800000,7800000,7400000];
const DEMO_TABLE_TIMES=['09:00-09:30','09:45-11:15','11:00-13:00','14:00-15:30','15:45-17:15'];
const DEMO_TABLE_CELLS={'0:0':'آمار','1:0':'ریاضی ۲','2:1':'آمار','3:2':'اقتصاد خرد','4:3':'ریاضی ۲'};

function isDemoRecord(item,map,key){
  return !!(item&&item.id&&Object.prototype.hasOwnProperty.call(map,item.id)&&item[key]===map[item.id]);
}
function withoutDemoRecords(list,map,key){
  return Array.isArray(list)?list.filter(item=>!isDemoRecord(item,map,key)):list;
}
function isDemoDebt(item){
  return !!(item&&((item.id==='db1'&&item.t==='برای شهریه')||(item.id==='db2'&&item.who==='هم‌اتاقی'&&(!item.t||item.t===''))));
}
function stripDemoData(data){
  if(!data||typeof data!=='object')return data;
  data.tasks=withoutDemoRecords(data.tasks,DEMO_TASK_TITLES,'t');
  data.reminders=withoutDemoRecords(data.reminders,DEMO_REMINDER_TITLES,'t');
  data.goals=withoutDemoRecords(data.goals,DEMO_GOAL_TITLES,'t');
  data.journal=withoutDemoRecords(data.journal,DEMO_JOURNAL_TEXT,'tx');
  data.library=withoutDemoRecords(data.library,DEMO_LIBRARY_TITLES,'t');
  if(Array.isArray(data.roadmap))data.roadmap=data.roadmap.filter(ph=>!ph||!ph.t||DEMO_PHASES[ph.t]!==ph.desc);

  const f=data.finance;
  if(f&&typeof f==='object'&&!Array.isArray(f)){
    const demoTx=Array.isArray(f.tx)&&f.tx.some(item=>isDemoRecord(item,DEMO_FIN_TX_TITLES,'t'));
    const demoDebt=Array.isArray(f.debts)&&f.debts.some(isDemoDebt);
    const oldAccounts=f.accounts;
    let accounts=oldAccounts;
    /* Older backups stored balances as {main:…, saving:…}. Convert that
       shape without discarding any additional custom accounts. */
    if(oldAccounts&&typeof oldAccounts==='object'&&!Array.isArray(oldAccounts)){
      accounts=Object.keys(oldAccounts).map(id=>{
        const value=oldAccounts[id];
        const base=id==='main'?{name:'حساب اصلی',icon:'landmark',primary:true}:id==='saving'?{name:'پس‌انداز',icon:'piggy'}:{name:id};
        if(value&&typeof value==='object'&&!Array.isArray(value))return {...base,...value,id:value.id||id,bal:+value.bal||0};
        return {...base,id,bal:+value||0};
      });
    }
    f.tx=withoutDemoRecords(f.tx,DEMO_FIN_TX_TITLES,'t');
    if(Array.isArray(f.debts))f.debts=f.debts.filter(item=>!isDemoDebt(item));
    if(JSON.stringify(f.trend)===JSON.stringify(DEMO_FIN_TREND))f.trend=[];
    const demoAccounts=Array.isArray(accounts)&&accounts.some(a=>a&&((a.id==='main'&&a.name==='حساب اصلی'&&+a.bal===47000000)||(a.id==='saving'&&a.name==='پس‌انداز'&&+a.bal===19500000)));
    if((demoTx||demoDebt||demoAccounts)&&Array.isArray(accounts)){
      accounts=accounts.map(a=>{
        if(a&&a.id==='main'&&a.name==='حساب اصلی'&&+a.bal===47000000)return {...a,bal:0};
        if(a&&a.id==='saving'&&a.name==='پس‌انداز'&&+a.bal===19500000)return null;
        return a;
      }).filter(Boolean);
    }
    if(!Array.isArray(accounts)||!accounts.length)accounts=[{id:'main',name:'حساب اصلی',bal:0,icon:'landmark',primary:true}];
    f.accounts=accounts;
  }

  /* Remove the old auto-filled timetable only when it is still exactly the
     demo table; a customized table is preserved as user data. */
  const rowsDefault=Array.isArray(data.ttRows)&&data.ttRows.length===DEMO_TABLE_TIMES.length&&data.ttRows.every((row,i)=>row&&row.time===DEMO_TABLE_TIMES[i]);
  const cells=data.timetable&&typeof data.timetable==='object'?data.timetable:{};
  const cellsDefault=Object.keys(cells).every(k=>Object.prototype.hasOwnProperty.call(DEMO_TABLE_CELLS,k)&&cells[k]===DEMO_TABLE_CELLS[k]);
  if(rowsDefault&&cellsDefault){data.ttRows=[];data.timetable={};}

  /* The old seed wrote one synthetic log entry on first run. Remove only that
     exact entry; real logs, including logs with additional activity, remain. */
  const y1=addDays(TODAY,-1),log=data.log&&data.log[y1];
  const credit=log&&log.taskCredit?log.taskCredit:{};
  const creditKeys=Object.keys(credit);
  const defaultCredit=creditKeys.length===0||(creditKeys.length===1&&credit['wk0-0']===0);
  if(log&&log.awards&&log.awards['task:d1']===30&&log.awards['task:wk0-0']===20&&Object.keys(log.awards).length===2&&Object.keys(log.minutesByCat||{}).length===0&&Object.keys(log.taskSpent||{}).length===0&&defaultCredit)delete data.log[y1];
  return data;
}
/* Prototype-pollution guard. `Object.assign` copies a "__proto__" key as a real
   property and can hand an imported backup control over Object.prototype, so
   every key is copied by hand and the dangerous ones are skipped. */
const BLOCKED_KEYS=new Set(['__proto__','constructor','prototype']);
function safeMerge(base,incoming){
  if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))return base;
  for(const key of Object.keys(incoming)){
    if(BLOCKED_KEYS.has(key))continue;
    const value=incoming[key];
    if(value&&typeof value==='object'&&!Array.isArray(value)){
      const child=base[key];
      base[key]=safeMerge(child&&typeof child==='object'&&!Array.isArray(child)?child:{},value);
    }else if(value!==undefined){
      base[key]=value;
    }
  }
  return base;
}
/* Repairs the free-text category names.

   A name is plain text. Anything that could act as markup is removed,
   the name is shortened, and a name that is left empty is dropped. */
function normalizeCategoryNames(list){
  if(!Array.isArray(list))return [];
  const out=[];
  const seen=new Set();
  for(let i=0;i<list.length;i+=1){
    const raw=list[i];
    if(typeof raw!=='string')continue;
    const name=raw.trim().replace(/[<>&"'`]/g,'').slice(0,40);
    if(!name)continue;
    if(seen.has(name))continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

/* Repairs the fields of a finance record that a renderer depends on.

   The date has to be a real ISO day, and the amount has to be a number.
   A record that cannot be repaired is dropped rather than kept in a shape
   that would break the finance view. */
function normalizeFinanceTx(list){
  if(!Array.isArray(list))return [];
  const out=[];
  for(let i=0;i<list.length;i+=1){
    const row=list[i];
    if(!row||typeof row!=='object'||Array.isArray(row))continue;
    const date=validDate(row.date)?String(row.date):TODAY;
    const amt=Number(row.amt);
    const fixed={
      ...row,
      id:String(row.id||('fin'+i+'-'+Math.random().toString(36).slice(2,8))),
      t:typeof row.t==='string'?row.t:'تراکنش',
      cat:typeof row.cat==='string'&&row.cat?row.cat:'سایر',
      ty:row.ty==='in'?'in':'out',
      amt:Number.isFinite(amt)?amt:0,
      date,
      account:typeof row.account==='string'&&row.account?row.account:'main',
    };
    if(typeof fixed.desc!=='string')fixed.desc='';
    out.push(fixed);
  }
  return out;
}

/* A finance account list must stay an array of account objects. A backup with
   `accounts:{main:5}` used to replace the array with a number and silently
   destroy every stored balance. */
function normalizeAccounts(value){
  const out=[];
  const push=account=>{
    if(!account||typeof account!=='object'||Array.isArray(account))return;
    const id=String(account.id||'').trim();
    if(!id)return;
    out.push({
      id,
      name:String(account.name||'حساب'),
      bal:Number.isFinite(Number(account.bal))?Number(account.bal):0,
      icon:String(account.icon||'landmark'),
      primary:!!account.primary,
    });
  };
  if(Array.isArray(value))value.forEach(push);
  else if(value&&typeof value==='object'){
    /* Legacy shape: { main: 47000000, saving: 19500000 } */
    for(const id of Object.keys(value)){
      const raw=value[id];
      if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
        push(Object.assign({},raw,{id:raw.id||id}));
      }else{
        const bal=Number(raw);
        push({
          id,
          name:id==='main'?'حساب اصلی':id==='saving'?'پس‌انداز':id,
          bal:Number.isFinite(bal)?bal:0,
          icon:id==='main'?'landmark':id==='saving'?'piggy':'landmark',
          primary:id==='main',
        });
      }
    }
  }
  return out;
}
/* Normalize old saved shapes without restoring any demo records. The same
   function is used for JSON imports so importing cannot bypass the cleanup. */
function normalizeState(data){
  if(!data||typeof data!=='object'||Array.isArray(data))data={};
  const DEF0=JSON.parse(JSON.stringify(SEED));
  ['tasks','reminders','goals','habits','library','roadmap','ttRows','journal','reviewTopics'].forEach(k=>{if(!Array.isArray(data[k]))data[k]=DEF0[k]||[];});
  ['log','notes','habitsLog','restDays','timetable','subsExtra','deletedSubs','weekJournal','monthJournal','goalWeeks'].forEach(k=>{if(!data[k]||typeof data[k]!=='object'||Array.isArray(data[k]))data[k]=DEF0[k]||{};});
  if(!data.university||typeof data.university!=='object'||Array.isArray(data.university))data.university={courses:[]};
  if(!Array.isArray(data.university.courses))data.university.courses=[];
  if(!data.leitner||typeof data.leitner!=='object'||Array.isArray(data.leitner))data.leitner=JSON.parse(JSON.stringify(DEF0.leitner));
  else{
    ['cards','categories','reviewLog'].forEach(k=>{if(!Array.isArray(data.leitner[k]))data.leitner[k]=[];});
  }
  if(!data.timeline||typeof data.timeline!=='object'||Array.isArray(data.timeline))data.timeline=JSON.parse(JSON.stringify(DEF0.timeline));
  else{
    if(!Array.isArray(data.timeline.workDays))data.timeline.workDays=[...DEF0.timeline.workDays];
    data.timeline.workDays=[...new Set(data.timeline.workDays.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))];
    if(!/^\d{2}:\d{2}$/.test(data.timeline.nightStart||''))data.timeline.nightStart=DEF0.timeline.nightStart;
    if(!/^\d{2}:\d{2}$/.test(data.timeline.nightEnd||''))data.timeline.nightEnd=DEF0.timeline.nightEnd;
  }
  /* safeMerge, not Object.assign: Object.assign copies a "__proto__" key and
     would let an imported backup attach properties to the settings object. */
  data.settings=safeMerge(safeMerge({},DEF0.settings),(data.settings&&typeof data.settings==='object'&&!Array.isArray(data.settings))?data.settings:{});
  if(Object.prototype.hasOwnProperty.call(data.settings,'layout'))data.settings.layout=normalizeLayoutSettings(data.settings.layout);
  data.settings.identity=normalizeIdentitySettings(data.settings.identity);
  if(!data.finance||typeof data.finance!=='object'||Array.isArray(data.finance))data.finance=JSON.parse(JSON.stringify(DEF0.finance));
  ['tx','debts','budgets','trend'].forEach(k=>{if(!Array.isArray(data.finance[k]))data.finance[k]=DEF0.finance[k]||[];});
  data.finance.accounts=normalizeAccounts(data.finance.accounts);
  if(!data.finance.accounts.length)data.finance.accounts=JSON.parse(JSON.stringify(DEF0.finance.accounts));
  /* A backup can carry a date the calendar cannot read. Such a record
     would break the finance view, so the fields that a renderer relies
     on are repaired here. */
  data.finance.tx=normalizeFinanceTx(data.finance.tx);
  data.finance.debts=normalizeFinanceTx(data.finance.debts);
  /* The extra category names are free text and are shown as text, so a
     restored backup is not allowed to carry markup in them. */
  data.finance.extraCats=normalizeCategoryNames(data.finance.extraCats);
  if(!data.language||typeof data.language!=='object'||Array.isArray(data.language))data.language={};
  ['languages','vocab','grammar','topics','goals','tasks','resources','records','mocks','ideas'].forEach(k=>{if(!Array.isArray(data.language[k]))data.language[k]=[];});
  if(!data.wellness||typeof data.wellness!=='object'||Array.isArray(data.wellness))data.wellness=DEF0.wellness;
  if(!data.wellness.days||typeof data.wellness.days!=='object'||Array.isArray(data.wellness.days))data.wellness.days={};
  if(!data.food||typeof data.food!=='object'||Array.isArray(data.food))data.food={goal:2500,entries:[]};
  if(!Array.isArray(data.food.entries))data.food.entries=[];
  data.food.goal=Math.max(1,Math.round(Number(data.food.goal)||2500));
  if(!data.body||typeof data.body!=='object'||Array.isArray(data.body))data.body={entries:[]};
  if(!Array.isArray(data.body.entries))data.body.entries=[];
  if(!data.mindDump||typeof data.mindDump!=='object'||Array.isArray(data.mindDump))data.mindDump={items:[]};
  if(!Array.isArray(data.mindDump.items))data.mindDump.items=[];
  if(!Array.isArray(data.freshTasks))data.freshTasks=[];
  if('period' in data)delete data.period;
  if('cards' in data)delete data.cards;
  return data;
}
S=stripDemoData(normalizeState(S));
/* Persist the planner. Returns true when the write succeeded, false when the
   browser storage is full — the caller can then warn the user instead of
   pretending the data was saved. */
const save=(scope)=>{
  /* Every mutation ends in save(), so this is the one place that has to
     invalidate the derived caches (task index, history cache). */
  try{if(typeof invalidateTaskIndex==='function')invalidateTaskIndex();}catch(e){}
  try{if(typeof invalidateHist==='function')invalidateHist();}catch(e){}
  /* The write goes through PlannerStore so that a full browser storage is
     reported the same way everywhere. */
  let ok=true;
  if(typeof PlannerStore!=='undefined'&&PlannerStore&&typeof PlannerStore.writeNow==='function'){
    ok=PlannerStore.writeNow();
  }else{
    try{localStorage.setItem(KEY,JSON.stringify(S));}
    catch(e){
      ok=false;
      try{console.error('storage write failed',e);}catch(_){}
      try{
        if(typeof toast==='function')toast('ذخیره نشد — حافظه‌ی مرورگر پر است؛ یک بکاپ JSON بگیر');
      }catch(_){}
    }
  }
  /* Ordinary writes only rebuild the attached view. An explicit `all`
     scope still asks for the complete refresh. */
  if(scope==='all'){
    if(typeof renderScope==='function')renderScope('all');
    else renderAll();
  }else if(typeof renderCurrent==='function')renderCurrent();
  else if(typeof renderScope==='function')renderScope(scope||'all');
  else renderAll();
  return ok;
};
try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
