/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function tasksOnCal(d){
  const lines=[];
  const ts=tasksForDate(d);
  ts.forEach(t=>lines.push(t.t));
  if(S.reminders.some(r=>r.date===d&&!r.done))lines.unshift('یادم باشه');
  if(S.goals.some(g=>g.deadline===d))lines.unshift('ددلاین هدف');
  if(typeof universityClassesOnDate==='function')lines.push(...universityClassesOnDate(d).map(c=>c.label));
  return lines;
}






function histDetailHtml(d){
  const e=histEntry(d);
  const nt=diaryEntries().find(x=>x.date===d)||null;
  const stars=nt?(nt.stars||0):(e.stars||0);
  const sleep=nt&&nt.sleep?nt.sleep:(e.sleep?fa(Math.floor(e.sleep))+':'+fa(String(Math.round((e.sleep%1)*60)).padStart(2,'0')):'—');
  const note=nt?(nt.tx||''):(e.note||'');
  const cats=effCats().filter(c=>!S.chartCats||S.chartCats.includes(c.id));
  const tiles=cats.map(c=>{const m=e.min[c.id]||0;return `<div class="tile" style="text-align:center;padding:10px 4px"><div class="hint" style="font-size:11px">${esc(c.n)}</div><div class="num" style="font-weight:700;font-size:16px;color:${m?'#2e9e62':'var(--muted)'}">${m?faDur(m):'۰'}</div></div>`;}).join('');
  const log=S.log[d]||{};
  const known=new Set(taskIndex().byId.keys());
  const ghostIds=new Set();
  Object.keys(log.awards||{}).forEach(k=>{if(k.startsWith('task:')&&!known.has(k.slice(5)))ghostIds.add(k.slice(5));});
  Object.keys(log.taskCredit||{}).forEach(id=>{if(!known.has(id))ghostIds.add(id);});
  const dayTasks=tasksForDate(d);
  const routines=dayTasks.filter(t=>t.rep!=='موقت');
  const oneOff=dayTasks.filter(t=>t.rep==='موقت');
  const dayReminders=(S.reminders||[]).filter(r=>r.date===d);
  const wi=wIdxOf(d);
  ttEnsure();
  const ttItems=[];(S.ttRows||[]).forEach((rr,si)=>{const raw=S.timetable[wi+':'+si];if(raw){const v=typeof universityTimetableLabel==='function'?universityTimetableLabel(raw):raw;ttItems.push({v,time:rr.time});}});
  const rrow=(t,done,chip)=>`<div style="display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px dashed var(--line)">
    <span style="width:20px;height:20px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;font-size:11px;${done?'background:#2e9e62;color:#fff':'border:1.5px solid var(--muted);color:var(--muted)'}">${done?ic('check','sm'):''}</span>
    <span style="flex:1;${done?'':'color:var(--muted)'}">${esc(t)}</span>${chip?`<span class="chip">${esc(chip)}</span>`:''}</div>`;
  return `<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
    <div style="display:flex;align-items:center;gap:8px">
      <b>${jwd(d)} <span class="num">${jd(d)}</span></b>
      ${dayStatusBadge(d,true)}
      <button type="button" class="btn ghost sm" data-act="histDayGo" data-d="${esc(d)}" style="margin-inline-start:auto">مشاهده در امروز ${ic('arrowLeft','sm')}</button>
    </div>
    <div class="tiles" style="grid-template-columns:repeat(3,1fr);margin-top:10px">${tiles}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
      <div class="tile" style="text-align:center;padding:10px 4px"><div class="hint" style="font-size:11px">خواب</div><div class="num" style="font-weight:700;font-size:17px">${esc(sleep)}</div></div>
      <div class="tile" style="text-align:center;padding:10px 4px"><div class="hint" style="font-size:11px">XP</div><div class="num" style="font-weight:700;font-size:17px;color:#e8a13c">${fa(e.xp||0)}</div></div>
    </div>
    <div style="margin-top:10px" class="num">ارزیابی: ${starSummary(stars,'ارزیابی '+jd(d))}</div>
    <div class="sec-t" style="font-size:13px;margin-top:14px">تسک‌های روتین</div>
    ${routines.length?routines.map(t=>rrow(typeof tbTaskLabel==='function'?tbTaskLabel(t):t.t,taskDoneOn(t,d),t.sub||catOf(t.cat).n)).join(''):'<div class="hint">روتینی برای این روز نیست</div>'}
    ${oneOff.length?`<div class="sec-t" style="font-size:13px;margin-top:14px">کارهای موقت</div>`+oneOff.map(t=>rrow(typeof tbTaskLabel==='function'?tbTaskLabel(t):t.t,taskDoneOn(t,d),'موقت')).join(''):''}
    ${dayReminders.length?`<div class="sec-t" style="font-size:13px;margin-top:14px">یادم باشه</div>`+dayReminders.map(r=>rrow(r.t,!!r.done,'یادم باشه')).join(''):''}
    ${[...ghostIds].map(g=>rrow('(تسک حذف شده: '+g+')',true,'')).join('')}
    ${ttItems.length?`<div class="sec-t" style="font-size:13px;margin-top:14px">کارهای برنامه هفتگی</div>`+ttItems.map(x=>rrow(x.v,true,x.time)).join(''):''}
    <div class="sec-t" style="font-size:13px;margin-top:14px">یادداشت</div>
    <div style="font-size:13px;margin-top:4px;line-height:1.9">${esc(note||'—')}</div>
  </div>`;
}

const faMoney=n=>faNum(n)+' تومان';


const TT_SLOTS=['۸ تا ۱۰','۱۰ تا ۱۲','۱۴ تا ۱۶','۱۶ تا ۱۸','۱۸ تا ۲۰','۲۰ تا ۲۲'];
/* Timetable cells accept custom text; no sample subjects are cycled in. */
const TT_SUBJECTS=[''];
function gregParts(d){
  try{
    const o={};
    new Intl.DateTimeFormat('fa-IR-u-ca-gregory',{year:'numeric',month:'long',day:'numeric'}).formatToParts(parseISO(d)).forEach(p=>o[p.type]=p.value);
    return o;
  }catch(e){return{day:'',month:'',year:''};}
}
function monthCellLines(d){
  const lines=[];
  const types=UI.monthTypes||{routine:true,task:true,goal:true};
  const dayTasks=tasksForDate(d).filter(t=>!t.universityKind||t.date===d||(t.done&&t.doneDate===d));
  if(types.routine){
    dayTasks.filter(t=>t.rep==='روزانه').forEach(t=>lines.push({t:t.t,done:taskDoneOn(t,d),kind:'routine',time:typeof tbTaskTime==='function'?tbTaskTime(t):''}));
  }
  if(types.task){
    dayTasks.filter(t=>t.rep==='هفتگی').forEach(t=>lines.push({t:t.t,done:taskDoneOn(t,d),kind:'week',time:typeof tbTaskTime==='function'?tbTaskTime(t):''}));
    dayTasks.filter(t=>t.rep==='موقت').forEach(t=>lines.push({t:t.t,done:taskDoneOn(t,d),kind:'temp',time:typeof tbTaskTime==='function'?tbTaskTime(t):''}));
    S.reminders.filter(r=>r.date===d).forEach(r=>lines.push({t:r.t,done:!!r.done,kind:'rem'}));
    if(typeof universityClassesOnDate==='function')universityClassesOnDate(d).forEach(c=>lines.push({t:c.label,done:false,kind:'class',time:c.time}));
  }
  if(types.goal){
    S.goals.filter(g=>g.deadline===d&&!g.archived).forEach(g=>{
      const complete=isComplete(g);
      const sg=(g.subs||[]).find(s=>!subDone(s));
      lines.push({t:complete||g.type==='ماهانه'||!sg?g.t:sg.t,done:complete,kind:'goal'});
    });
  }
  const f=UI.monthDone||'all';
  if(f==='done')return lines.filter(l=>l.done);
  if(f==='undone')return lines.filter(l=>!l.done);
  return lines;
}
function renderMonth(){
  $('#monthSumIcon').innerHTML=ic('chart');
  $('#monthGoalIcon').innerHTML=ic('target');
  $('#monthJournalIcon').innerHTML=ic('book');
  const mr=jalaliMonthOffset(TODAY,UI.monthOff||0);
  $('#monthTitle').textContent=JMONTHS[mr.month-1]+' '+fa(mr.year);
  const monthJump=$('#monthJumpDate');if(monthJump)monthJump.value=mr.first;
  const cur=jparts(parseISO(TODAY));
  const ys=$('#monthYearSel'),ms=$('#monthSel');
  if(ys){
    ys.innerHTML=[cur.y-1,cur.y,cur.y+1].map(y=>`<option value="${y}" ${y===mr.year?'selected':''}>${fa(y)}</option>`).join('');
  }
  if(ms){
    ms.innerHTML=JMONTHS.map((n,i)=>`<option value="${i+1}" ${i+1===mr.month?'selected':''}>${n}</option>`).join('');
  }
  if(!UI.monthTypes)UI.monthTypes={routine:true,task:true,goal:true};
  const tf=$('#monthTypeFilters');
  if(tf){
    const allOn=UI.monthTypes.routine&&UI.monthTypes.task&&UI.monthTypes.goal;
    const pill=(key,label)=>`<button type="button" class="fpill ${UI.monthTypes[key]?'on':''}" data-act="monthTypeToggle" data-t="${key}">${UI.monthTypes[key]?ic('check','sm'):ic('circle','sm')} ${label}</button>`;
    tf.innerHTML=`<button type="button" class="fpill ${allOn?'on':''}" data-act="monthTypeAll">همه</button>`+pill('routine','روتین')+pill('task','کارها')+pill('goal','اهداف');
  }
  const df=$('#monthDoneFilters');
  if(df){
    df.innerHTML=[['all','همه'],['done','انجام‌شده'],['undone','انجام‌نشده']].map(([v,l])=>`<button type="button" class="fpill ${(UI.monthDone||'all')===v?'on':''}" data-act="monthDoneFilter" data-f="${esc(v)}">${esc(l)}</button>`).join('');
  }
  const lead=wIdxOf(mr.first);
  const totalCells=Math.ceil((lead+mr.days.length)/7)*7;
  let html=JDAYS.map(n=>`<div style="text-align:center;font-size:11px;color:var(--muted);font-weight:600">${n}</div>`).join('');
  for(let ci=0;ci<totalCells;ci++){
    const d=addDays(mr.first,ci-lead);
    const inMonth=jparts(parseISO(d)).m===mr.month&&jparts(parseISO(d)).y===mr.year;
    const lines=inMonth?monthCellLines(d):[];
    const isOpen=UI.calOpen&&UI.calOpen.has(d);
    const show=isOpen?lines:lines.slice(0,2);
    const hiddenCount=Math.max(0,lines.length-show.length);
    const kindOrder=['routine','week','temp','rem','class','goal'];
    const kinds=kindOrder.filter(k=>lines.some(l=>l.kind===k));
    const dots=inMonth&&lines.length?`<span class="caldots" aria-hidden="true">${kinds.map(k=>`<i class="caldot kind-${k}"></i>`).join('')}</span>`:'';
    const moreBtn=inMonth&&hiddenCount?`<button type="button" class="calmore" data-act="calMore" data-d="${esc(d)}">+${fa(hiddenCount)} مورد دیگر</button>`:'';
    const lessBtn=inMonth&&isOpen&&lines.length>2?`<button type="button" class="calmore" data-act="calMore" data-d="${esc(d)}">کمتر</button>`:'';
    const cellTitle=lines.length?esc(lines.map(l=>l.t).join('، ')):'';
    const dayState=inMonth?dayProgress(d):null;
    html+=`<div class="cd ${d===TODAY?'td':''} ${inMonth?'':'filler'} ${wIdxOf(d)===6?'fri':''} ${isOpen?'open':''} ${dayState?'day-status-'+dayState.status:''}" data-act="calDayGo" data-d="${esc(d)}" ${dayState?`data-day-status="${esc(d)}"`:''} style="cursor:pointer"${cellTitle?` title="${cellTitle}"`:''}>
      <div class="n num"><span class="daynum">${fa(jparts(parseISO(d)).d)}</span><span class="gregnum2">${fa(parseISO(d).getDate())}</span></div>
      ${dayState?`<div class="day-status-mini-row">${dayStatusBadge(d,true)}</div>`:''}
      ${show.map(l=>`<span class="tt2 kind-${l.kind} ${l.done?'done':''}">${esc(l.t)}${l.time?` <small class="cal-time num">${esc(l.time)}</small>`:''}</span>`).join('')}
      ${dots}${moreBtn}${lessBtn}
    </div>`;
  }
  $('#calendar2').innerHTML=html;
  const daily=dailyTasks();
  let dDone=0,dTot=0;
  mr.days.forEach(d=>{if(d>TODAY)return;daily.forEach(t=>{dTot++;if(taskDoneOn(t,d))dDone++;});});
  const wkInMonth=S.tasks.filter(t=>t.rep==='هفتگی'&&weeklyDays(t).some(di=>{
    const d=addDays(mr.first,di-wIdxOf(mr.first));
    return mr.days.includes(d);
  }));
  const wDone=wkInMonth.filter(t=>{
    const ws=weekStart(addDays(mr.first,weeklyDays(t)[0]||0));
    return weeklyDone(t,ws);
  }).length;
  const remDone=S.reminders.filter(r=>r.done).length;
  const sumBar=(label,done,tot,color)=>`<div class="sumrow"><span class="sumlbl">${label}</span><span class="pbar sumbar"><i style="width:${tot?done/tot*100:0}%;background:${color}"></i></span><span class="hint num">${fa(done)} / ${fa(tot)}</span></div>`;
  let sumHtml=sumBar('کارهای روزانه',dDone,dTot,'var(--success)')+sumBar('کارهای هفتگی',wDone,wkInMonth.length,'var(--info)')+sumBar('یادم باشه',remDone,S.reminders.length,'var(--page-accent)');
  sumHtml+=sumBar('اهداف ماهانه تکمیل‌شده',activeMonthlyGoals().filter(g=>monthlyGoalPct(g)>=100).length,activeMonthlyGoals().length,'#a97c50');
  effCats().forEach(c=>{sumHtml+=`<div class="rowline"><span>ساعت ${esc(c.n)}</span><b class="num">${faDur(catMinutes(c.id,mr.first,mr.last))}</b></div>`;});
  sumHtml+=`<div class="rowline"><span>کل ساعت‌ها</span><b class="num">${faDur(rangeMinutes(mr.first,mr.last))}</b></div>`;
  sumHtml+=`<div class="rowline"><span>روزهای فعال</span><b class="num">${fa(activeDays(mr.first,mr.last,d=>histEntry(d).totalMin>0))} / ${fa(mr.days.length)}</b></div>`;
  $('#monthSummaryCard').innerHTML=sumHtml;
  const monthly=activeMonthlyGoals();
  const monthWeeks=[];
  for(let d=weekStart(mr.first);d<=mr.last;d=addDays(d,7))if(addDays(d,6)>=mr.first)monthWeeks.push(d);
  $('#monthGoalsList').innerHTML=monthly.length?monthly.map(g=>{
    const pct=monthlyGoalPct(g),connected=goalWeeksInRange(g.id,mr.first,mr.last).length;
    return `<div class="item monthly-goal-item month-goal-item">
      <div class="monthly-goal-main"><div class="t">${esc(g.t)}</div><div class="sub2 num">${fa(g.count||0)} از ${fa(g.target||1)} ${esc(g.unit||'')} · ${fa(pct)}٪ · ${fa(connected)} هفته متصل</div><div class="pbar monthly-goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="پیشرفت ${esc(g.t)}"><i style="width:${pct}%"></i></div></div>
      <div class="chips monthly-goal-actions"><button type="button" class="btn ghost sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="-1" aria-label="کاهش پیشرفت ${esc(g.t)}">−</button><button type="button" class="btn sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="1" aria-label="افزایش پیشرفت ${esc(g.t)}">＋۱</button></div>
      <div class="month-goal-weeks" aria-label="هفته‌های متصل به ${esc(g.t)}">${monthWeeks.map((ws,i)=>{const on=goalWeekSelected(g.id,ws);return `<button type="button" class="fpill ${on?'on':''}" data-act="goalWeekToggle" data-id="${esc(g.id)}" data-week="${ws}" aria-pressed="${on?'true':'false'}" title="${jd(ws)} تا ${jd(addDays(ws,6))}">${on?ic('check','sm'):''} هفته‌ی ${fa(i+1)}</button>`;}).join('')}</div>
    </div>`;
  }).join(''):'<div class="empty">هدفی برای این ماه نداری</div>';
  const mj=journalDraftValue('month',mr.first);
  if(document.activeElement!==$('#monthJournalText'))$('#monthJournalText').value=mj;
}
document.addEventListener('change',e=>{
  if(e.target.id==='monthSel'||e.target.id==='monthYearSel'){
    const cur=jparts(parseISO(TODAY));
    const y=+($('#monthYearSel').value||cur.y);
    const m=+($('#monthSel').value||cur.m);
    UI.monthOff=(y-cur.y)*12+(m-cur.m);
    renderMonth();
  }
  if(e.target.id==='monthJumpDate'&&e.target.value){
    const cur=jparts(parseISO(TODAY)),picked=jparts(parseISO(e.target.value));
    UI.monthOff=(picked.y-cur.y)*12+(picked.m-cur.m);
    renderMonth();
  }
  if(e.target.id==='weekJumpDate'&&e.target.value){
    const diff=Math.round((parseISO(weekStart(e.target.value))-parseISO(weekStart(TODAY)))/6048e5);
    UI.weekOff=diff;
    SEL=addDays(weekStart(TODAY),(UI.weekOff||0)*7);
    renderWeek();
  }
});

/* ── اهداف (فیلترها + کارت‌های تو در تو + مودال‌های هدف/مرحله) ── */
