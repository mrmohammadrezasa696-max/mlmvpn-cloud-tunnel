
const $=s=>{const el=document.querySelector(s);if(el)return el;try{const secs=toggleViews._s||[];for(let i=0;i<secs.length;i++){const f=secs[i].querySelector(s);if(f)return f;}}catch(e){}return null;};
/* Null-safe readers. `$('#x').value` throws when the element is absent, which
   turned a missing control into a broken page instead of a skipped update. */
const $el=(s,root=document)=>root.querySelector(s);
const $v=(s,root=document)=>{const el=root.querySelector(s);return el?el.value:'';};
const $text=(s,root=document)=>{const el=root.querySelector(s);return el?(el.textContent||'').trim():'';};
/* Only allow real CSS colours into inline styles. */
const cssColor=v=>{const s=String(v==null?'':v).trim();return /^#[0-9a-fA-F]{3,8}$/.test(s)?s:'#999';};
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const faNum=n=>Number(n||0).toLocaleString('fa-IR');
const iso=d=>{const p=new Date(d);return p.getFullYear()+'-'+String(p.getMonth()+1).padStart(2,'0')+'-'+String(p.getDate()).padStart(2,'0');};
/* Strict ISO date parser. `new Date(y, m-1, d)` silently rolls over impossible
   dates (2024-13-45 became 2025-02-14), which corrupted imported data.
   Anything that is not a real calendar date now yields an Invalid Date. */
const parseISO=s=>{
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s==null?'':s).trim());
  if(!m)return new Date(NaN);
  const y=+m[1],mo=+m[2],d=+m[3];
  if(mo<1||mo>12||d<1||d>31)return new Date(NaN);
  const dt=new Date(y,mo-1,d);
  if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==d)return new Date(NaN);
  return dt;
};
/* True when the value is a real YYYY-MM-DD calendar date. */
const validDate=s=>!isNaN(parseISO(s).getTime());
/* Single source of truth for record ids. `Date.now()` alone repeats when two
   records are created inside the same millisecond, which merged their logs. */
let _uidSeq=0;
const uid=(prefix='id')=>`${prefix}-${Date.now().toString(36)}-${(_uidSeq++).toString(36)}-${Math.random().toString(36).slice(2,6)}`;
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
function jalaliMonthRange(ref){const j=jparts(parseISO(ref));let first=ref;while(jparts(parseISO(first)).d!==1)first=addDays(first,-1);let days=[first];let d=first;while(jparts(parseISO(addDays(d,1))).m===j.m){d=addDays(d,1);days.push(d);}return{first,last:d,days,year:j.y,month:j.m};}
function jalaliMonthOffset(ref,off){const j=jparts(parseISO(ref));let first=ref;while(jparts(parseISO(first)).d!==1)first=addDays(first,-1);let f=first;const step=off>0?1:-1;for(let i=0;i<Math.abs(off);i++){let d=f;do{d=addDays(d,step);}while(jparts(parseISO(d)).d!==1);f=d;}return jalaliMonthRange(f);}
/* Converts a Jalali date to an ISO day.

   The year, the month and the day all have to be real numbers inside
   their range. Without that check an empty or broken field turned into
   NaN, which made the calendar helpers work on a date that does not
   exist — and the format function threw on it. A date the user cannot
   mean is refused instead of guessed. */
function jalaliToISO(jy,jm,jdd){
  /* An empty field arrives as an empty string and a missing one as
     undefined or null. None of them is a date. */
  if(jy===null||jy===undefined||jm===null||jm===undefined||jdd===null||jdd===undefined)return null;
  if(typeof jy==='string'&&!jy.trim())return null;
  if(typeof jm==='string'&&!jm.trim())return null;
  if(typeof jdd==='string'&&!jdd.trim())return null;
  const y=Number(jy),m=Number(jm),d=Number(jdd);
  if(!Number.isInteger(y)||!Number.isInteger(m)||!Number.isInteger(d))return null;
  if(y<1||y>9999)return null;
  if(m<1||m>12||d<1||d>31)return null;
  const cur=jparts(parseISO(TODAY));
  const delta=(y-cur.y)*12+(m-cur.m);
  const mr=jalaliMonthOffset(TODAY,delta);
  if(!mr||!mr.days||d>mr.days.length)return null;
  const iso=addDays(mr.first,d-1);
  return validDate(iso)?iso:null;
}

/* ── دسته‌ها و درس‌ها ── */
/* Keep the category names, but do not ship sample subjects. Custom subjects
   added in Settings are still merged from S.subsExtra by effCats(). */
const COURSES=[];
const BASE_CATS=[
  {id:'study',n:'درس و دانشگاه',c:'#a97c50',subs:[]},
  {id:'lang',n:'زبان انگلیسی',c:'#4c9ee0',subs:[]},
  {id:'work',n:'کار',c:'#7a6ff0',subs:[]},
  {id:'sport',n:'ورزش و سلامتی',c:'#3ba770',subs:[]},
  {id:'read',n:'کتاب‌خوانی',c:'#e8a13c',subs:[]},
  {id:'family',n:'خانواده و دوستان',c:'#e0526e',subs:[]},
  {id:'fun',n:'تفریح',c:'#67b7a5',subs:[]},
];
/* Habits are user-created; the old built-in demo routine is intentionally empty. */
const ROUTINE=[];

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Keep an existing value available in an editor even when it is no longer a
   bundled preset. This prevents editing a custom record from erasing its data. */
function ensureSelectValue(select,value,label){
  if(!select)return;
  if(![...select.options].some(o=>o.value===value)){
    const option=document.createElement('option');
    option.value=value;option.textContent=label||value;select.add(option);
  }
  select.value=value;
}
/* Read-only rating summaries stay distinct from the editable daily/library controls. */
function starSummary(stars,label,title){
  const value=Math.max(0,Math.min(5,Number(stars)||0));
  return `<span class="stars-summary" role="img" data-readonly="true" aria-label="${esc(label||'ارزیابی')} ثبت‌شده: ${fa(value)} از ۵" title="${esc(title||'ارزیابی ثبت‌شده')}"><span class="stars-summary-text" aria-hidden="true">امتیاز ثبت‌شده</span>${Array.from({length:5},(_,i)=>`<span class="${i<value?'star-on':'star-off'}" aria-hidden="true">${ic('star','sm')}</span>`).join('')}</span>`;
}
function gregFa(d){try{return new Intl.DateTimeFormat('fa-IR-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(parseISO(d));}catch(e){return d;}}
function nowTimeStr(){const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');}

/* E14: small themed Jalali calendar picker for date inputs */
let jpState=null;
function jpAddDays(dt,n){const x=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate());x.setDate(x.getDate()+n);return x;}
function jpIso(dt){const p2=n=>String(n).padStart(2,'0');return dt.getFullYear()+'-'+p2(dt.getMonth()+1)+'-'+p2(dt.getDate());}
function jpDaysIn(first,y,m){let n=0;while(n<=31){const j=jparts(jpAddDays(first,n));if(j.y!==y||j.m!==m)break;n++;}return n;}
function jpEnsure(){
  let p=document.getElementById('jalaliPicker');if(p)return p;
  p=document.createElement('div');p.id='jalaliPicker';p.className='jalali-picker';p.hidden=true;
  p.innerHTML='<div class="jp-head"><button type="button" class="headbtn jp-nav" data-jp="prev" aria-label="ماه قبل"><span class="ic" style="width:22px;height:22px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span></button><div class="jp-title"></div><button type="button" class="headbtn jp-nav" data-jp="next" aria-label="ماه بعد"><span class="ic" style="width:22px;height:22px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></span></button></div><div class="jp-grid"></div><div class="jp-foot"><button type="button" class="btn ghost sm" data-jp="today">امروز</button><button type="button" class="btn ghost sm" data-jp="clear">پاک‌کردن</button><button type="button" class="btn ghost sm" data-jp="close">بستن</button></div>';
  document.body.appendChild(p);
  p.addEventListener('click',e=>{
    const day=e.target.closest&&e.target.closest('[data-jp-day]');
    if(day){jpPick(parseISO(day.dataset.jpDay));return;}
    const b=e.target.closest&&e.target.closest('[data-jp]');if(!b||!jpState)return;
    const a=b.dataset.jp;
    if(a==='close'){jpClose();return;}
    if(a==='clear'){jpState.input.value='';jpState.input.dispatchEvent(new Event('change',{bubbles:true}));jpClose();return;}
    if(a==='today'){jpPick(new Date());return;}
    if(a==='prev'||a==='next'){
      const j=jparts(jpState.first);
      if(a==='next'){jpState.first=jpAddDays(jpState.first,jpDaysIn(jpState.first,j.y,j.m));}
      else{let py=j.y,pm=j.m-1;if(pm<1){pm=12;py--;}const dimPrev=jpDaysIn(jpAddDays(jpState.first,-1),py,pm);jpState.first=jpAddDays(jpState.first,-dimPrev);}
      jpRender();
    }
  });
  document.addEventListener('pointerdown',e=>{
    const pp=document.getElementById('jalaliPicker');
    const anchor=jpState&&jpState.anchor;
    const path=e.composedPath?e.composedPath():[];
    const inside=anchor&&(path.includes(anchor)||(anchor.contains&&anchor.contains(e.target)));
    if(pp&&!pp.hidden&&!(e.target.closest&&e.target.closest('#jalaliPicker'))&&!jpDateInput(e.target,e)&&!inside)jpClose();
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')jpClose();});
  return p;
}
function jpRender(){
  const p=jpEnsure(),j=jparts(jpState.first),y=j.y,m=j.m;
  p.querySelector('.jp-title').textContent=JMONTHS[m-1]+' '+fa(y);
  const dim=jpDaysIn(jpState.first,y,m);
  const startIdx=(jpState.first.getDay()+1)%7;
  const selVal=jpState.input?jpState.input.value:'';
  const todayIso=jpIso(new Date());
  let h=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'].map(x=>'<div class="jp-dow">'+x+'</div>').join('');
  for(let i=0;i<startIdx;i++)h+='<div class="jp-day empty"></div>';
  for(let d=1;d<=dim;d++){
    const iso=jpIso(jpAddDays(jpState.first,d-1));
    const cls=['jp-day'];if(iso===todayIso)cls.push('today');if(iso===selVal)cls.push('sel');
    h+='<button type="button" class="'+cls.join(' ')+'" data-jp-day="'+iso+'">'+fa(d)+'</button>';
  }
  p.querySelector('.jp-grid').innerHTML=h;
}
function jpPick(dt){
  if(!jpState)return;
  jpState.input.value=jpIso(dt);
  jpState.input.dispatchEvent(new Event('change',{bubbles:true}));
  jpClose();
}
function jpClose(){
  const p=document.getElementById('jalaliPicker');
  if(p){p.hidden=true;p.setAttribute('aria-hidden','true');}
  if(jpState&&jpState.input&&jpState.input.setAttribute)jpState.input.setAttribute('aria-expanded','false');
  if(jpState&&jpState.anchor&&jpState.anchor.setAttribute)jpState.anchor.setAttribute('aria-expanded','false');
  jpState=null;
}
function jpPosition(input,anchorEl){
  const p=document.getElementById('jalaliPicker');if(!p)return;
  const anchor=anchorEl||(jpState&&jpState.anchor)||input;
  let r=null;
  try{r=(anchor&&anchor.getBoundingClientRect&&anchor.getBoundingClientRect().width)?anchor.getBoundingClientRect():input.getBoundingClientRect();}catch(e){}
  if(!r||!r.width)r={left:12,top:90,bottom:130,width:280};
  const vw=Math.max(1,window.innerWidth||1024),vh=Math.max(1,window.innerHeight||720);
  const pw=Math.min(p.offsetWidth||Math.min(320,vw-24),Math.max(1,vw-24)),ph=p.offsetHeight||360;
  let left=Math.max(12,Math.min(r.left,vw-pw-12));
  let top=r.bottom+8;
  if(top+ph>vh-12)top=r.top-ph-8;
  top=Math.max(12,Math.min(top,Math.max(12,vh-ph-12)));
  p.style.left=left+'px';p.style.top=top+'px';
}
function openJalaliPicker(input,anchorEl,baseDate){
  if(!input||input.disabled)return;
  const p=jpEnsure();
  let base=baseDate instanceof Date?baseDate:(baseDate?parseISO(baseDate):(input.value?parseISO(input.value):new Date()));
  if(isNaN(base.getTime()))base=new Date();
  const j=jparts(base);
  jpState={input:input,anchor:anchorEl||input,first:jpAddDays(base,-(j.d-1))};
  jpRender();
  p.hidden=false;p.setAttribute('aria-hidden','false');
  input.setAttribute('aria-expanded','true');
  if((anchorEl||input).setAttribute)(anchorEl||input).setAttribute('aria-expanded','true');
  jpPosition(input,anchorEl);
}
function jpDateInput(target,event){
  if(target&&target.closest){const inp=target.closest('input[type="date"]');if(inp)return inp;}
  const path=event&&event.composedPath?event.composedPath():[];
  return path.find(node=>node&&node.tagName==='INPUT'&&node.type==='date')||null;
}
document.addEventListener('click',e=>{
  const inp=jpDateInput(e.target,e);
  if(inp&&!inp.disabled){
    e.preventDefault();
    const p=document.getElementById('jalaliPicker');
    if(jpState&&jpState.input===inp&&p&&!p.hidden){jpClose();return;}
    openJalaliPicker(inp);
  }
},true);
document.addEventListener('keydown',e=>{
  const inp=jpDateInput(e.target,e);
  if(inp&&!inp.disabled&&['Enter',' ','ArrowDown'].includes(e.key)){
    e.preventDefault();openJalaliPicker(inp);
  }
});
window.addEventListener('resize',()=>{if(jpState){const p=document.getElementById('jalaliPicker');if(p&&!p.hidden)jpPosition(jpState.input,jpState.anchor);}});
