/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function weeklyDays(t){if(t.days&&t.days.length)return t.days;if(t.day!=null&&t.day>=0)return[t.day];return[];}
function weekMatches(t,ws){if(t.rep!=='هفتگی')return false;if(!t.week)return true;return t.week===ws;}
function weeklyDone(t,ws){
  const ds=weeklyDays(t);
  if(!ds.length)return taskDoneOn(t,ws);
  return ds.some(di=>taskDoneOn(t,addDays(ws,di)));
}
/* One shared monthly-goal model is used by Week, Month and Goals. */
function activeMonthlyGoals(){return S.goals.filter(g=>g.type==='ماهانه'&&!g.archived);}
function monthlyGoalPct(g){return g&&g.target?Math.max(0,Math.min(100,Math.round((g.count||0)/g.target*100))):0;}
function goalWeekSelected(gid,ws){return !!(S.goalWeeks&&S.goalWeeks[gid]&&S.goalWeeks[gid][ws]);}
function toggleGoalWeek(gid,ws){
  if(!S.goalWeeks)S.goalWeeks={};
  if(!S.goalWeeks[gid])S.goalWeeks[gid]={};
  const next=!goalWeekSelected(gid,ws);
  if(next)S.goalWeeks[gid][ws]=true;else delete S.goalWeeks[gid][ws];
  if(!Object.keys(S.goalWeeks[gid]).length)delete S.goalWeeks[gid];
  return next;
}
function goalWeeksInRange(gid,from,to){
  const out=[];
  if(!S.goalWeeks||!S.goalWeeks[gid])return out;
  let d=weekStart(from),guard=0;
  while(d<=to&&guard<60){if(goalWeekSelected(gid,d))out.push(d);d=addDays(d,7);guard++;}
  return out;
}
function universityClassChip(c,d){
  return `<div class="wkchip uni-week-class" data-act="weekGoDay" data-d="${esc(d)}" title="${esc(c.label+' · '+c.time)}">${esc(c.label)}<span class="cl num">${esc(c.time)}</span></div>`;
}
function wkChipHtml(t,d){
  const on=taskDoneOn(t,d);
  const time=typeof tbTaskTime==='function'?tbTaskTime(t):'';
  const lbl=time||(t.rep==='روزانه'?'روزانه':(t.sub||catOf(t.cat).n));
  const col=t.rep==='روزانه'?'#3ba770':t.rep==='هفتگی'?'#7a6ff0':'#e0526e';
  const priCls=t.pri==='مهم'?'pri-hi':t.pri==='متوسط'?'pri-md':'pri-lo';
  return `<div class="wkchip ${priCls} ${on?'done':''}" data-act="wkEdit" data-id="${esc(t.id)}">${esc(t.t)}<span class="cl ${time?'num':''}" style="color:${col}">${esc(lbl)}</span></div>`;
}
function renderWeek(){
  $('#weekListIcon').innerHTML=ic('cal');
  $('#weekGoalIcon').innerHTML=ic('target');
  $('#weekSumIcon').innerHTML=ic('chart');
  $('#weekJournalIcon').innerHTML=ic('book');
  $('#weekDiaryIcon').innerHTML=ic('book');
  const ws=addDays(weekStart(TODAY),(UI.weekOff||0)*7);
  const we=addDays(ws,6);
  const weekJump=$('#weekJumpDate');if(weekJump&&document.activeElement!==weekJump)weekJump.value=ws;
  $('#weekRangePill').innerHTML=`<span class="ic sm">${IC.cal}</span> <span class="num">${jd(ws)} تا ${jd(we)}</span>${UI.weekOff===0?' <span class="chip urgent">این هفته</span>':''}`;
  $('#weekViewTableBtn').className=UI.weekView==='table'?'btn sm':'btn ghost sm';
  $('#weekViewListBtn').className=UI.weekView==='list'?'btn sm':'btn ghost sm';
  const weekTimelineBtn=$('#weekViewTimelineBtn');if(weekTimelineBtn)weekTimelineBtn.className=UI.weekView==='timeline'?'btn sm':'btn ghost sm';
  const wrap=$('#weekGridWrap');
  if(UI.weekView==='timeline'&&typeof tbBoardHtml==='function'){
    const dates=Array.from({length:7},(_,i)=>addDays(ws,i));
    wrap.innerHTML=tbBoardHtml(dates,{compact:true});
  }else if(UI.weekView==='list'){
    if(!Array.isArray(UI.weekListOpen))UI.weekListOpen=[TODAY];
    let html='';
    for(let i=0;i<7;i++){
      const d=addDays(ws,i);
      const daily=S.tasks.filter(t=>t.rep==='روزانه');
      const dailyDone=daily.filter(t=>taskDoneOn(t,d)).length;
      const wk=S.tasks.filter(t=>weekMatches(t,ws)&&weeklyDays(t).includes(i));
      const temp=S.tasks.filter(t=>t.rep==='موقت'&&t.date===d);
      const rems=S.reminders.filter(r=>r.date===d&&!r.done);
      const uniClasses=typeof universityClassesOnDate==='function'?universityClassesOnDate(d):[];
      const open=UI.weekListOpen.includes(d);
      const dayState=dayProgress(d);
      html+=`<div class="dayacc day-status-${dayState.status}" data-day-status="${esc(d)}">
        <div class="dayacch" data-act="weekDayToggle" data-d="${esc(d)}">
          <span>${jwd(d)} <span class="num">${fa(jparts(parseISO(d)).d)} ${JMONTHS[jparts(parseISO(d)).m-1]}</span></span>
          ${dayStatusBadge(d)}
          <span class="hint num" style="margin-inline-start:auto">روتین‌ها ${fa(dailyDone)} از ${fa(daily.length)}${temp.length||rems.length?' · موقت '+(temp.length+rems.length):''}${uniClasses.length?' · کلاس '+fa(uniClasses.length):''} ${open?ic('chevU','sm'):ic('chevD','sm')}</span>
        </div>`;
      if(open){
        html+='<div class="dayaccb">';
        html+='<div class="hint" style="font-weight:600;margin-bottom:4px">روتین‌ها</div>';
        html+=daily.map(t=>`<div class="item" style="padding:6px 8px"><span class="dotc" style="background:${t.pri==='مهم'?'#e0526e':t.pri==='متوسط'?'#e8a13c':'#6ea8dd'}"></span><span class="${taskDoneOn(t,d)?'done':''}">${esc(typeof tbTaskLabel==='function'?tbTaskLabel(t):t.t)}</span><span class="chips"><span class="chip">روزانه</span></span></div>`).join('');
        const dayTasks=[...wk.map(t=>({t,kind:'هفتگی'})),...temp.map(t=>({t,kind:'موقت'}))];
        if(dayTasks.length){
          html+='<div class="hint" style="font-weight:600;margin:10px 0 4px">کارهای این روز</div>';
          html+=dayTasks.map(x=>`<div class="item" style="padding:6px 8px;cursor:pointer" data-act="wkEdit" data-id="${esc(x.t.id)}"><span class="dotc" style="background:${x.kind==='هفتگی'?'#7a6ff0':'#e0526e'}"></span><span class="${taskDoneOn(x.t,d)?'done':''}">${esc(typeof tbTaskLabel==='function'?tbTaskLabel(x.t):x.t.t)}</span><span class="chips"><span class="chip">${x.kind}</span></span></div>`).join('');
        }
        if(rems.length){
          html+='<div class="hint" style="font-weight:600;margin:10px 0 4px">یادم باشه</div>';
          html+=rems.map(r=>`<div class="item" style="padding:6px 8px;cursor:pointer" data-act="weekGoDay" data-d="${esc(d)}"><span class="dotc" style="background:#e8a13c"></span><span>${esc(r.t)}</span><span class="chips"><span class="chip soon">موقت</span></span></div>`).join('');
        }
        if(uniClasses.length){
          html+='<div class="hint" style="font-weight:600;margin:10px 0 4px">کلاس‌های این روز</div>';
          html+=uniClasses.map(c=>`<div class="item uni-week-class" style="padding:6px 8px;cursor:pointer" data-act="weekGoDay" data-d="${esc(d)}"><span class="dotc" style="background:${esc(c.color)}"></span><span>${esc(c.label)}</span><span class="chips"><span class="chip soon num">${esc(c.time)}</span></span></div>`).join('');
        }
        html+=`<div style="text-align:left;margin-top:8px"><button class="btn ghost sm" data-act="weekGoDay" data-d="${esc(d)}">برو به این روز ${ic('chevR','sm')}</button></div>`;
        html+='</div>';
      }
      html+='</div>';
    }
    wrap.innerHTML=html;
  }else{
    let html='<div class="weekcols">';
    for(let i=0;i<7;i++){
      const d=addDays(ws,i);
      const daily=S.tasks.filter(t=>t.rep==='روزانه');
      const wk=S.tasks.filter(t=>weekMatches(t,ws)&&weeklyDays(t).includes(i));
      const temp=S.tasks.filter(t=>t.rep==='موقت'&&t.date===d);
      const uniClasses=typeof universityClassesOnDate==='function'?universityClassesOnDate(d):[];
      const dayState=dayProgress(d);
      html+=`<div class="wcol day-status-${dayState.status} ${d===TODAY?'today':''}" data-day-status="${esc(d)}"><div class="wcolh">${jwd(d)}<span class="num">${fa(jparts(parseISO(d)).d)} ${JMONTHS[jparts(parseISO(d)).m-1]}</span>${dayStatusBadge(d,true)}</div>`;
      html+=daily.map(t=>wkChipHtml(t,d)).join('');
      html+=wk.map(t=>wkChipHtml(t,d)).join('');
      html+=temp.map(t=>wkChipHtml(t,d)).join('');
      html+=uniClasses.map(c=>universityClassChip(c,d)).join('');
      html+='</div>';
    }
    html+='</div>';
    wrap.innerHTML=html;
  }
  const wkAll=S.tasks.filter(t=>weekMatches(t,ws));
  const undone=wkAll.filter(t=>!weeklyDone(t,ws));
  $('#transferCount').textContent=undone.length?'('+fa(undone.length)+')':'';
  $('#weekTaskList').innerHTML=wkAll.length?wkAll.map(t=>{
    const ds=weeklyDays(t);
    const dFor=ds.length?addDays(ws,ds[0]):ws;
    const on=weeklyDone(t,ws);
    const dayOpts=`<option value="-1" ${!ds.length?'selected':''}>آزاد</option>`+JDAYS.map((n,idx)=>`<option value="${idx}" ${ds.length===1&&ds[0]===idx?'selected':''}>${n}</option>`).join('');
    return `<div class="item">
      <div class="chk ${on?'on':''}" data-act="taskDay" data-id="${esc(t.id)}" data-d="${esc(dFor)}">${ic('check')}</div>
      <div style="flex:1;cursor:pointer" data-act="wkEdit" data-id="${esc(t.id)}"><div class="t ${on?'done':''}">${esc(typeof tbTaskLabel==='function'?tbTaskLabel(t):t.t)}</div><div class="sub2 num">${fa(t.min||0)} دقیقه${t.goalId?' · متصل به هدف':''}</div></div>
      <div class="chips"><span class="chip cat">${esc(t.sub||catOf(t.cat).n)}</span>
      <select data-act-ch="assignDay" data-id="${esc(t.id)}" aria-label="اختصاص ${esc(t.t)} به روز" style="padding:3px 7px;font-size:12px">${dayOpts}</select>
      <button type="button" class="del" data-act="delTask" data-id="${esc(t.id)}" title="حذف کار هفتگی" aria-label="حذف ${esc(t.t)}">${ic('x','sm')}</button></div>
    </div>`;
  }).join(''):'<div class="empty">برای این هفته کار هفتگی‌ای ثبت نشده — با «کار جدید» اضافه کن</div>';
  const monthly=activeMonthlyGoals();
  const selectedMonthly=monthly.filter(g=>goalWeekSelected(g.id,ws)).length;
  $('#monthGoalsWeek').innerHTML=monthly.length?monthly.map(g=>{
    const on=goalWeekSelected(g.id,ws),pct=monthlyGoalPct(g);
    return `<div class="item monthly-goal-item ${on?'is-connected':''}">
      <div class="monthly-goal-main"><div class="t">${esc(g.t)}</div><div class="sub2 num">${fa(g.count||0)} از ${fa(g.target||1)} ${esc(g.unit||'')} · ${fa(pct)}٪</div><div class="pbar monthly-goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="پیشرفت ${esc(g.t)}"><i style="width:${pct}%"></i></div></div>
      <div class="chips monthly-goal-actions"><button class="btn ghost sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="-1" aria-label="کاهش پیشرفت ${esc(g.t)}">−</button><button class="btn ghost sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="1" aria-label="افزایش پیشرفت ${esc(g.t)}">＋۱</button><button class="${on?'btn sm':'btn ghost sm'}" data-act="goalWeekToggle" data-id="${esc(g.id)}" data-week="${ws}" aria-pressed="${on?'true':'false'}">${on?'✓ این هفته':'+ این هفته'}</button></div>
    </div>`;
  }).join(''):'<div class="empty">هدف ماهانه‌ای نداری</div>';
  const daily=S.tasks.filter(t=>t.rep==='روزانه');
  let dDone=0,dTot=0;
  for(let i=0;i<7;i++){const d=addDays(ws,i);daily.forEach(t=>{dTot++;if(taskDoneOn(t,d))dDone++;});}
  const wDone=wkAll.filter(t=>weeklyDone(t,ws)).length;
  const remDone=S.reminders.filter(r=>r.done).length;
  const sumBar=(label,done,tot,color)=>`<div class="sumrow"><span class="sumlbl">${label}</span><span class="pbar sumbar"><i style="width:${tot?done/tot*100:0}%;background:${color}"></i></span><span class="hint num">${fa(done)} / ${fa(tot)}</span></div>`;
  let sumHtml=sumBar('کارهای روزانه',dDone,dTot,'#3ba770')+sumBar('کارهای هفتگی',wDone,wkAll.length,'#6ea8dd')+sumBar('یادم باشه',remDone,S.reminders.length,'#4db6ac')+sumBar('اهداف ماهانه انتخاب‌شده',selectedMonthly,monthly.length,'#a97c50');
  effCats().forEach(c=>{
    const m=catMinutes(c.id,ws,we);
    sumHtml+=`<div class="rowline"><span>ساعت ${esc(c.n)}</span><b class="num">${faDur(m)}</b></div>`;
  });
  sumHtml+=`<div class="rowline"><span>کل ساعت‌ها</span><b class="num">${faDur(rangeMinutes(ws,we))}</b></div>`;
  sumHtml+=`<div class="rowline"><span>روزهای فعال</span><b class="num">${fa(activeDays(ws,TODAY,d=>histEntry(d).totalMin>0))} / ۷</b></div>`;
  $('#weekSummaryCard').innerHTML=sumHtml;
  const su=journalDraftValue('week',ws);
  if(document.activeElement!==$('#weekJournalText'))$('#weekJournalText').value=su;
}

/* ── مودال کار هفتگی ── */
let WKEDIT={id:null,week:null};
function openWeeklyModal(id){
  WKEDIT.id=id||null;
  WKEDIT.week=addDays(weekStart(TODAY),(UI.weekOff||0)*7);
  const t=id?S.tasks.find(x=>x.id===id):null;
  $('#wmHead').textContent=t?'ویرایش کار هفتگی':'کار هفتگی جدید';
  $('#wmTitle').value=t?t.t:'';
  $('#wmDesc').value=t?(t.desc||''):'';
  $('#wmCatSub').innerHTML=effCats().map(c=>{
    if(!c.subs.length)return `<option value="${esc(c.id)}|" ${t&&t.cat===c.id&&!t.sub?'selected':''}>${esc(c.n)}</option>`;
    return `<optgroup label="${esc(c.n)}">`+c.subs.map(s=>`<option value="${esc(c.id)}|${esc(s)}" ${t&&t.cat===c.id&&t.sub===s?'selected':''}>${esc(s)}</option>`).join('')+'</optgroup>';
  }).join('');
  const defaultCat=effCats().some(c=>c.id==='study')?'study':((effCats()[0]||{}).id||'');
  const selectedCatSub=t?t.cat+'|'+(t.sub||''):defaultCat+'|'+(subList(defaultCat)[0]||'');
  ensureSelectValue($('#wmCatSub'),selectedCatSub,t?(t.sub||t.cat):catOf(defaultCat).n);
  $('#wmPri').value=t?(t.pri||'بدون اولویت'):'بدون اولویت';
  const ds=t?weeklyDays(t):[];
  $('#wmDay').value=ds.length===1?String(ds[0]):'';
  $('#wmGoal').innerHTML='<option value="">— بدون اتصال —</option>'+S.goals.filter(g=>!g.archived).map(g=>`<option value="${esc(g.id)}" ${t&&t.goalId===g.id?'selected':''}>${esc(g.t)}</option>`).join('');
  $('#wmLink').value=t?(t.link||''):'';
  $('#weeklyModal').classList.add('open');
  setTimeout(()=>$('#wmTitle').focus(),60);
}
$('#weeklyModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('#wmTitle').value.trim();
  if(!title){toast('عنوان کار رو بنویس');return;}
  const [cat,sub]=($('#wmCatSub').value||'study|').split('|');
  const priRaw=$('#wmPri').value;
  const pri=priRaw==='بدون اولویت'?'':priRaw;
  const dayVal=$('#wmDay').value;
  const data={
    t:title,desc:$('#wmDesc').value.trim(),cat,sub:sub||'',pri,
    rep:'هفتگی',week:WKEDIT.week,link:$('#wmLink').value.trim(),
    goalId:$('#wmGoal').value||null,
  };
  if(dayVal===''){data.day=null;data.days=[];}
  else{data.day=+dayVal;data.days=[+dayVal];}
  if(WKEDIT.id){
    const t=S.tasks.find(x=>x.id===WKEDIT.id);
    if(t){Object.assign(t,data);toast('کار به‌روزرسانی شد');}
  }else{
    data.id='t'+Date.now();data.min=60;data.xp=15;data.done=false;
    S.tasks.push(data);
    toast('کار هفتگی اضافه شد');
  }
  closeModalById('weeklyModal');
  save();
});

/* ── ماه (تقویم + فیلترها + خلاصه + پریود + جمع‌بندی) ── */
