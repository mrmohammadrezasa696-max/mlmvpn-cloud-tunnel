/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function spentOf(t,d,doneMap){
  const l=S.log[d];
  if(l&&l.taskSpent&&t.id in l.taskSpent)return l.taskSpent[t.id]||0;
  const done=doneMap?doneMap.awarded(t.id):taskDoneOn(t,d);
  return done?(t.min||0):0;
}
/* The expanded body of a task card carries six inline SVG icons and a row of
   controls — roughly 1.5 kB of markup per card. Rendering it for every card
   produced megabytes of HTML for a long task list. Cards outside the visible
   window are therefore rendered collapsed and filled in when they scroll
   into view. The user-visible result is identical. */
const TASK_WINDOW=40;
let taskViewportStart=0;
function taskIsNearViewport(index){
  return index>=taskViewportStart&&index<taskViewportStart+TASK_WINDOW;
}
function taskCardHtml(t,doneMap,index){
  const on=doneMap?doneMap.awarded(t.id):taskDoneOn(t,SEL);
  const spent=spentOf(t,SEL,doneMap);
  const fullMode=S.todayMode!=='compact';
  if(!UI.collapsed)UI.collapsed=new Set();
  const wanted=UI.expanded.has(t.id)||(fullMode&&!UI.collapsed.has(t.id));
  const expanded=wanted&&(index===undefined||taskIsNearViewport(index));
  const delayed=t.rep==='موقت'&&t.date&&t.date<SEL&&!t.done;
  const priCls=t.pri==='مهم'?'pri-hi':t.pri==='متوسط'?'pri-md':'pri-lo';
  let h=`<div class="tkcard ${priCls}${expanded?' expanded':''}" data-tid="${esc(t.id)}"><div class="tkhead"><div class="chk ${on?'on':''}" data-act="task" data-id="${esc(t.id)}" data-d="${esc(SEL)}">${ic('check')}</div><div style="flex:1;min-width:0"><span class="t ${on?'done':''}">${esc(t.t)}</span>${t.pri?priChip(t.pri):''}<span class="chip cat">${esc(t.sub||catOf(t.cat).n)}</span>${typeof tbTaskTime==='function'&&tbTaskTime(t)?`<span class="chip tb-task-time num">${esc(tbTaskTime(t))}</span>`:''}${t.link&&/^https?:\/\//i.test(t.link)?`<a class="chip" href="${esc(t.link)}" target="_blank" rel="noopener">لینک</a>`:''}${delayed?'<span class="chip urgent">عقب‌افتاده</span>':''}</div><span class="hint num tkmeta">${fa(t.min||0)} دقیقه · ${fa(xpForTask(t))} XP</span><button type="button" class="chevbtn task-expand-btn${wanted?' open':''}" data-act="taskExpand" data-id="${esc(t.id)}" aria-expanded="${wanted?'true':'false'}" aria-label="${wanted?'جمع‌کردن جزئیات کار':'بازکردن جزئیات کار'}">${ic('chevD')}</button><span class="ic sm drag-handle" data-id="${esc(t.id)}" title="برای جابه‌جایی بکشید" style="color:var(--muted)">${IC.grip}</span></div>`;
  if(expanded){
    if(t.desc)h+=`<div class="sub2" style="margin-top:6px">${esc(t.desc)}</div>`;
    h+=`<div class="tk-times"><span>از</span><input type="time" class="tkTime" data-f="start" data-id="${esc(t.id)}" value="${t.start||''}"><span>تا</span><input type="time" class="tkTime" data-f="end" data-id="${esc(t.id)}" value="${t.end||''}"><button type="button" class="btn ghost sm" data-act="taskNow" data-id="${esc(t.id)}">الان</button><button type="button" class="btn ghost sm" data-act="spendMinus" data-id="${esc(t.id)}">−۱۵ دقیقه</button><button type="button" class="btn ghost sm" data-act="spendPlus" data-id="${esc(t.id)}">＋۱۵ دقیقه</button><button type="button" class="del" data-act="delTask" data-id="${esc(t.id)}" title="حذف">${ic('x','sm')}</button></div>`;
    if(spent>0||on){
      const left=(t.min||0)-spent;
      h+=`<div class="tkprog num">${fa(spent)} از ${fa(t.min||0)} دقیقه ${left>0?ic('arrowDown','sm')+'-'+fa(left):'کامل شد'}</div>`;
    }
    h+=`<div class="tk-actions"><button type="button" class="btn ghost sm" data-act="editTask" data-id="${esc(t.id)}">${ic('edit','sm')} ویرایش</button><button type="button" class="btn ghost sm" data-act="delTask" data-id="${esc(t.id)}">حذف</button></div>`;
  }
  h+='</div>';
  return h;
}
function renderToday(){
  $('#todayIcon').innerHTML=ic('calCheck');
  $('#todayListIcon').innerHTML=ic('list');
  $('#remIcon').innerHTML=ic('bookmark');
  $('#alertIcon').innerHTML=ic('bell');
  $('#deadlineIcon').innerHTML=ic('target');
  $('#habitTodayIcon').innerHTML=ic('repeat');
  setDayStatusClass($('#v-today .stack > .card:first-child'),SEL);
  const todayStatusSlot=$('#todayStatus');if(todayStatusSlot)todayStatusSlot.innerHTML=dayStatusBadge(SEL);
  $('#diaryBtnIcon').innerHTML=ic('bookOpen');
  const td=tasksForDate(SEL);
  const doneMap=taskDoneMap(SEL);
  const doneCnt=td.filter(t=>doneMap.awarded(t.id)||taskDoneOn(t,SEL)).length;
  $('#todayModeBtn').textContent=S.todayMode==='full'?'حالت فشرده':'حالت کامل';
  $('#restDayBtn').classList.toggle('reston',!!(S.restDays&&S.restDays[SEL]));
  $('#restDayBtn').setAttribute('aria-pressed',String(!!(S.restDays&&S.restDays[SEL])));
  const quickGoal=$('#quickGoalSel');
  if(quickGoal){
    const selected=quickGoal.value;
    quickGoal.innerHTML='<option value="">بدون هدف</option>'+S.goals.filter(g=>!g.archived).map(g=>`<option value="${esc(g.id)}">${esc(g.t)}</option>`).join('');
    quickGoal.value=S.goals.some(g=>g.id===selected&&!g.archived)?selected:'';
  }
  $('#dayPill').innerHTML=`<span class="ic sm">${IC.calCheck}</span> <span class="num">${jd(SEL)}</span>${SEL===TODAY?' <span class="chip urgent">امروز</span>':''}`;
  $('#dayPill').setAttribute('aria-label','انتخاب تاریخ، '+jd(SEL));
  const dayDate=$('#dayDateInput');if(dayDate)dayDate.value=SEL;
  $('#todayList').innerHTML=td.length?td.map((t,i)=>taskCardHtml(t,doneMap,i)).join(''):'<div class="empty">برای این روز کاری نیست — استراحت هم بخشی از پلنه</div>';
  const uniClasses=typeof universityClassesOnDate==='function'?universityClassesOnDate(SEL):[];
  const uniClassCard=$('#todayUniversityClasses');
  if(uniClassCard)uniClassCard.hidden=!uniClasses.length;
  const uniClassList=$('#todayClassList');
  if(uniClassList)uniClassList.innerHTML=uniClasses.map(c=>`<div class="item uni-today-class"><span class="dotc" style="background:${esc(c.color)}"></span><span><span class="t">${esc(c.label)}</span><span class="sub2 num">${esc(c.time)}</span></span><span class="chip soon">کلاس</span></div>`).join('');
  const rems=S.reminders.filter(r=>!r.done);
  const old=rems.filter(r=>r.date&&r.date<SEL);
  $('#remOldBanner').innerHTML=old.length?`<div class="oldbanner">${ic('bell','sm')} <span>${fa(old.length)} مورد از روزهای قبل مونده</span></div>`:'';
  $('#remList2').innerHTML=rems.length?rems.map(r=>`<div class="item">
    <div class="chk" data-act="rem" data-id="${esc(r.id)}" role="button" tabindex="0" aria-label="ثبت انجام ${esc(r.t)}">${ic('check')}</div>
    <div style="flex:1"><div class="t">${esc(r.t)}</div>${r.date?`<div class="sub2 num">${jd(r.date)}</div>`:''}</div>
    <div class="chips">
      ${(!r.date||r.date!==SEL)?`<button type="button" class="btn ghost sm" data-act="remToday" data-id="${esc(r.id)}">بردن به امروز</button>`:''}
      <button type="button" class="btn ghost sm" data-act="remTomorrow" data-id="${esc(r.id)}">بردن به فردا</button>
      <button type="button" class="del" data-act="delRem" data-id="${esc(r.id)}" aria-label="حذف یادآوری ${esc(r.t)}">${ic('x','sm')}</button>
    </div></div>`).join(''):'<div class="empty">یادآوری نداری — آرومی</div>';
  $('#alertList').innerHTML=(S.alerts&&S.alerts.length)?S.alerts.map(a=>`<div class="item">
    <span class="chip soon num">${esc(a.time||'')}</span>
    <div style="flex:1"><div class="t">${esc(a.t)}</div><div class="sub2">${esc(a.rep||'یک‌بار')}${a.date?' · '+jd(a.date):''}</div></div>
    <button type="button" class="del" data-act="delAlert" data-id="${esc(a.id)}" aria-label="حذف یادآور ${esc(a.t)}">${ic('x','sm')}</button></div>`).join(''):'<div class="empty">هنوز یادآوری نداری. مثلاً «زنگ به مامان، ساعت ۶ عصر».</div>';
  const dls=S.goals.filter(g=>g.deadline).sort((a,b)=>a.deadline<b.deadline?-1:1).slice(0,5);
  $('#deadlineList').innerHTML=dls.length?dls.map(g=>{
    const sub=(g.subs||[]).find(s=>!s.done)||{t:''};
    const days=Math.round((parseISO(g.deadline)-parseISO(TODAY))/864e5);
    return `<div class="item" data-act="gotoGoals" style="cursor:pointer">
      <span class="ic sm">${IC.flag}</span>
      <div style="flex:1"><div class="hint">${esc(g.t)}</div><div class="t">${esc(sub.t||g.t)}</div></div>
      <span class="num" style="font-size:12.5px;color:var(--muted)">${days<0?'گذشت':fa(days)+' روز مونده'}<br>${jd(g.deadline)}</span>
    </div>`;
  }).join(''):'<div class="empty">ددلاین هدفی ثبت نشده</div>';
  const hs=effHabits();
  const doneH=hs.filter(h=>habitDone(SEL,h.id)).length;
  $('#habitTodayCount').textContent='('+fa(doneH)+' از '+fa(hs.length)+')';
  $('#restBanner').innerHTML=(S.restDays&&S.restDays[SEL])?'<span class="chip soon" style="margin-top:8px">امروز روز آزاده — استراحت هم بخشی از پلنه</span>':'';
  $('#habitToday').innerHTML=hs.map(h=>{
    const on=habitDone(SEL,h.id);
    return `<button type="button" class="habitchip ${on?'on':''}" data-act="habitToday" data-id="${esc(h.id)}" data-d="${esc(SEL)}">${on?ic('check','sm')+' ':''}${esc(h.n)}</button>`;
  }).join('');
  const n=S.notes[SEL]||{r:0,sl:'',tx:'',tags:[],cats:[]};
  const he=histEntry(SEL);
  const effStars=n.r||he.stars||0;
  [...$('#stars').children].forEach((s,i)=>{
    s.classList.toggle('on',i<effStars);
    s.setAttribute('aria-label','ثبت امتیاز '+fa(i+1)+' از ۵');
    s.setAttribute('aria-pressed',String(i<effStars));
  });
  if(document.activeElement!==$('#sleepH'))$('#sleepH').value=n.sl||(he.sleep?fa(Math.floor(he.sleep))+':'+fa(String(Math.round((he.sleep%1)*60)).padStart(2,'0')):'');
  if(document.activeElement!==$('#dayNote'))$('#dayNote').value=n.tx||(he.note||'');
  const presets=['#تمرکز','#دانشگاه','#ورزش','#خانواده','#قافیه'];
  $('#tagPresets').innerHTML=presets.map(t=>`<span class="chip ${(n.tags||[]).includes(t)?'sel':''}" data-act="presetTag" data-t="${esc(t)}">${esc(t)}</span>`).join('');
  const allCats=[];
  effCats().forEach(c=>{allCats.push(c.n);c.subs.forEach(s=>allCats.push(s));});
  $('#noteCats').innerHTML=[...new Set(allCats)].map(cn=>{
    const cat=effCats().find(c=>c.n===cn||c.subs.includes(cn));
    const col=cat?cat.c:'#999';
    const sel=(n.cats||[]).includes(cn);
    return `<span class="chip ${sel?'sel':''}" data-act="noteCat" data-c="${esc(cn)}"><span class="dotc" style="background:${col}"></span> ${esc(cn)}</span>`;
  }).join('');
  const selChips=[];
  (n.tags||[]).forEach(t=>selChips.push(`<span class="chip cat">${esc(t)} <button type="button" class="del" data-act="removeTag" data-t="${esc(t)}" aria-label="حذف تگ ${esc(t)}" style="padding:0 2px">${ic('x','sm')}</button></span>`));
  (n.cats||[]).forEach(c=>selChips.push(`<span class="chip">${esc(c)} <button type="button" class="del" data-act="removeNoteCat" data-c="${esc(c)}" aria-label="حذف دسته ${esc(c)}" style="padding:0 2px">${ic('x','sm')}</button></span>`));
  $('#noteSelChips').innerHTML=selChips.join(' ');
  $('#tagsPanel').style.display=UI.showTags?'block':'none';
  $('#catsPanel').style.display=UI.showCats?'block':'none';
  if(typeof renderTodayTimeline==='function')renderTodayTimeline();
}
/* Keep the rendered window in step with the scroll position, so long task
   lists stay light without the user ever seeing a missing card. */
(function(){
  let pending=false;
  const update=()=>{
    pending=false;
    const list=document.getElementById('todayList');
    if(!list)return;
    const cards=list.querySelectorAll('.tkcard');
    if(!cards.length)return;
    const listTop=list.getBoundingClientRect().top;
    let first=cards.length;
    for(let i=0;i<cards.length;i++){
      const rect=cards[i].getBoundingClientRect();
      if(rect.bottom>=listTop-800){first=i;break;}
    }
    if(first===taskViewportStart)return;
    taskViewportStart=Math.max(0,first);
    if(typeof renderToday==='function')renderToday();
  };
  const onScroll=()=>{
    if(pending)return;
    pending=true;
    if(window.requestAnimationFrame)window.requestAnimationFrame(update);
    else setTimeout(update,60);
  };
  document.addEventListener('scroll',onScroll,true);
  window.addEventListener('resize',onScroll);
})();

/* ── مودال ساعت دسته (عکس ۳) ── */

/* E14: drag-to-reorder today's tasks by the grip handle (pointer, mouse+touch) */
(function(){
  let drag=null;
  function todayCleanup(){
    if(!drag)return;
    if(drag.clone&&drag.clone.parentNode)drag.clone.parentNode.removeChild(drag.clone);
    if(drag.ph&&drag.ph.parentNode)drag.ph.parentNode.removeChild(drag.ph);
    drag.row.style.opacity='';
    drag=null;
  }
  document.addEventListener('pointerdown',e=>{
    const h=e.target.closest&&e.target.closest('.drag-handle');if(!h)return;
    const row=h.closest('.tkcard');if(!row||!row.parentNode)return;
    e.preventDefault();
    const r=row.getBoundingClientRect();
    const ph=document.createElement('div');ph.className='tk-placeholder';ph.style.height=r.height+'px';
    row.parentNode.insertBefore(ph,row);
    const clone=row.cloneNode(true);clone.classList.add('tk-drag-clone');
    clone.style.width=r.width+'px';clone.style.left=r.left+'px';clone.style.top=r.top+'px';
    document.body.appendChild(clone);
    row.style.opacity=.25;
    drag={row,ph,clone,id:h.dataset.id,startY:e.clientY,top0:r.top};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag)return;
    drag.clone.style.top=(drag.top0+(e.clientY-drag.startY))+'px';
    let under=null;
    try{under=document.elementFromPoint(e.clientX,e.clientY);}catch(err){}
    const over=under&&under.closest?under.closest('.tkcard'):null;
    const list=drag.row.parentNode;
    if(over&&over!==drag.row&&list&&over.parentElement===list){
      const rr=over.getBoundingClientRect();
      if(e.clientY<rr.top+rr.height/2)list.insertBefore(drag.ph,over);else list.insertBefore(drag.ph,over.nextSibling);
    }
  });
  function todayCommit(){
    if(!drag)return;
    const row=drag.row,ph=drag.ph,list=row.parentNode;
    if(list&&ph&&ph.parentNode===list)list.insertBefore(row,ph);
    todayCleanup();
    if(!list)return;
    const ids=[...list.querySelectorAll('.tkcard[data-tid]')].map(x=>x.dataset.tid);
    const td=tasksForDate(SEL);const byId={};td.forEach(t=>byId[t.id]=t);
    const pos=[];S.tasks.forEach((t,i)=>{if(byId[t.id])pos.push(i);});
    if(pos.length===ids.length&&ids.every(id=>byId[id])){pos.forEach((p,i)=>{S.tasks[p]=byId[ids[i]];});save();}
  }
  document.addEventListener('pointerup',todayCommit);
  document.addEventListener('pointercancel',todayCommit);
})();
