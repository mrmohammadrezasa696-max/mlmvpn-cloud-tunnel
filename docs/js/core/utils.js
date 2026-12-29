
const $=s=>{const el=document.querySelector(s);if(el)return el;try{const secs=toggleViews._s||[];for(let i=0;i<secs.length;i++){const f=secs[i].querySelector(s);if(f)return f;}}catch(e){}return null;};
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const faNum=n=>Number(n||0).toLocaleString('fa-IR');
const iso=d=>{const p=new Date(d);return p.getFullYear()+'-'+String(p.getMonth()+1).padStart(2,'0')+'-'+String(p.getDate()).padStart(2,'0');};
const parseISO=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c);};
const addDays=(s,n)=>{const d=parseISO(s);d.setDate(d.getDate()+n);return iso(d);};
const todayISO=()=>iso(new Date());
const TODAY=todayISO();
let SEL=TODAY;
const JMONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const JDAYS=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'];
const jFmt=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric'});
function jparts(d){const o={};jFmt.formatToParts(d).forEach(p=>o[p.type]=p.value);return{y:+o.year,m:+o.month,d:+o.day};}
const jd=d=>{const j=jparts(parseISO(d));return fa(j.d)+' '+JMONTHS[j.m-1]+' '+fa(j.y);};
const jwd=d=>JDAYS[(parseISO(d).getDay()+1)%7];
const wIdxOf=d=>(parseISO(d).getDay()+1)%7;
const weekStart=d=>addDays(d,-wIdxOf(d));
const fmtHM=min=>{min=Math.round(min||0);const h=Math.floor(min/60),m=min%60;return fa(h)+':'+fa(String(m).padStart(2,'0'));};
function faDur(min){min=Math.round(min||0);const h=Math.floor(min/60),m=min%60;if(h&&m)return fa(h)+' ساعت و '+fa(m)+' دقیقه';if(h)return fa(h)+' ساعت';return fa(m)+' دقیقه';}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),1900);}
function seeded(s){let h=2166136261;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),16777619);}return((h>>>0)%10000)/10000;}
function jalaliMonthRange(ref){const j=jparts(parseISO(ref));let first=ref;while(jparts(parseISO(first)).d!==1)first=addDays(first,-1);let days=[first];let d=first;while(jparts(parseISO(addDays(d,1))).m===j.m){d=addDays(d,1);days.push(d);}return{first,last:d,days,year:j.y,month:j.m};}
function jalaliMonthOffset(ref,off){const j=jparts(parseISO(ref));let first=ref;while(jparts(parseISO(first)).d!==1)first=addDays(first,-1);let f=first;const step=off>0?1:-1;for(let i=0;i<Math.abs(off);i++){let d=f;do{d=addDays(d,step);}while(jparts(parseISO(d)).d!==1);f=d;}return jalaliMonthRange(f);}
function jalaliToISO(jy,jm,jdd){const cur=jparts(parseISO(TODAY));const delta=(jy-cur.y)*12+(jm-cur.m);const mr=jalaliMonthOffset(TODAY,delta);if(!mr||jdd<1||jdd>mr.days.length)return null;return addDays(mr.first,jdd-1);}

/* ── دسته‌ها و درس‌ها ── */
const COURSES=['آناتومی','فیزیولوژی','بیوشیمی','میکروب‌شناسی','اندیشه اسلامی','مهارت پرستاری','اطلاع‌رسانی پزشکی','فیزیک پزشکی'];
const BASE_CATS=[
  {id:'study',n:'درس و دانشگاه',c:'#a97c50',subs:[...COURSES,'کلاس‌ها','تکلیف و پروژه‌ی درسی']},
  {id:'lang',n:'زبان انگلیسی',c:'#4c9ee0',subs:[]},
  {id:'work',n:'کار',c:'#7a6ff0',subs:['پروژه‌ها','جلسه‌ها']},
  {id:'sport',n:'ورزش و سلامتی',c:'#3ba770',subs:['باشگاه','پیاده‌روی']},
  {id:'read',n:'کتاب‌خوانی',c:'#e8a13c',subs:[]},
  {id:'family',n:'خانواده و دوستان',c:'#e0526e',subs:[]},
  {id:'fun',n:'تفریح',c:'#67b7a5',subs:[]},
];
const ROUTINE=[
  {id:'study',n:'مطالعه درس امروز',ic:'',rate:.85},
  {id:'review',n:'مرور فلش‌کارت‌ها',ic:'',rate:.8},
  {id:'water',n:'هشت لیوان آب',ic:'',rate:.6},
  {id:'sport',n:'ده دقیقه نرمش صبح',ic:'',rate:.55},
  {id:'words',n:'ده لغت تازه‌ی انگلیسی',ic:'',rate:.5},
  {id:'phone',n:'بدون گوشی بعد از ساعت ۱۱',ic:'',rate:.5},
];
const NOTES_POOL=['امروز تمرکزم خیلی بهتر بود؛ تکنیک پومودورو واقعاً جواب می‌ده.','ایده: هفته‌ای یک روز فقط برای مرور بذارم.','ماک تست خوب شد ولی مرور شبانه لازم دارم.','جلسه‌ی تیم طول کشید و تکلیف موند برای شب.','خسته بودم ولی برنامه رو نپیچوندم.','هفته‌ی پرباری بود؛ میان‌ترم هم خوب پیش رفت.'];

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function gregFa(d){try{return new Intl.DateTimeFormat('fa-IR-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(parseISO(d));}catch(e){return d;}}
function nowTimeStr(){const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');}
