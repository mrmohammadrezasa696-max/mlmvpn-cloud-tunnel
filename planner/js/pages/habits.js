/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function habitBaseDate(h,d){
  if(!h||!h.freq||h.freq==='روزانه')return d;
  if(h.freq==='هفتگی'){
    const wd=h.weekday!=null?h.weekday:5;
    return addDays(d,wIdxOf(d)-wd);
  }
  if(h.freq==='ماهانه')return jalaliMonthRange(d).first;
  return d;
}
function habitLogKey(h,d,hid){return (h?habitBaseDate(h,d):d)+'|'+hid;}
function habitLegacyLogKey(h,d,hid){return h&&h.freq==='ماهانه'?d.slice(0,8)+'01|'+hid:null;}
function habitDone(d,hid){
  const h=effHabits().find(x=>x.id===hid);
  const base=h?habitBaseDate(h,d):d;
  const k=habitLogKey(h,d,hid);
  if(k in S.habitsLog)return !!S.habitsLog[k];
  const legacy=habitLegacyLogKey(h,d,hid);
  if(legacy&&legacy in S.habitsLog)return !!S.habitsLog[legacy];
  /* Only explicit habit log entries count; never invent past completions. */
  return false;
}
function habitScheduled(h,d){
  if(!h||!h.freq||h.freq==='روزانه')return true;
  if(h.freq==='هفتگی')return wIdxOf(d)===(h.weekday!=null?h.weekday:5);
  if(h.freq==='ماهانه')return jparts(parseISO(d)).d===1;
  return true;
}
function scheduleDays(h,from,to){
  const out=[];let d=from,g=0;
  while(d<=to&&g<400){if(habitScheduled(h,d))out.push(d);d=addDays(d,1);g++;}
  return out;
}
function habitStreak(hid){
  const h=effHabits().find(x=>x.id===hid);
  if(h&&h.freq==='هفتگی'){
    let n=0,base=habitBaseDate(h,TODAY);
    if(!habitDone(base,hid))base=addDays(base,-7);
    let g=0;
    while(habitDone(base,hid)&&g<60){n++;base=addDays(base,-7);g++;}
    return n;
  }
  if(h&&h.freq==='ماهانه'){
    let n=0,off=0;
    let base=jalaliMonthOffset(TODAY,-off).first;
    if(!habitDone(base,hid)){off=1;base=jalaliMonthOffset(TODAY,-off).first;}
    let g=0;
    while(habitDone(base,hid)&&g<24){n++;off++;base=jalaliMonthOffset(TODAY,-off).first;g++;}
    return n;
  }
  let n=0,d=TODAY;
  if(!habitDone(d,hid))d=addDays(d,-1);
  let g=0;
  while(habitDone(d,hid)&&g<400){n++;d=addDays(d,-1);g++;}
  return n;
}
function habitBest(hid){
  const h=effHabits().find(x=>x.id===hid);
  if(h&&h.freq==='هفتگی'){
    let best=0,run=0;
    for(let i=51;i>=0;i--){
      const base=addDays(habitBaseDate(h,TODAY),-7*i);
      if(habitDone(base,hid)){run++;best=Math.max(best,run);}else run=0;
    }
    return best;
  }
  if(h&&h.freq==='ماهانه'){
    let best=0,run=0;
    for(let off=23;off>=0;off--){
      const base=jalaliMonthOffset(TODAY,-off).first;
      if(habitDone(base,hid)){run++;best=Math.max(best,run);}else run=0;
    }
    return best;
  }
  let best=0,run=0;
  for(let off=89;off>=0;off--){const d=addDays(TODAY,-off);if(habitDone(d,hid)){run++;best=Math.max(best,run);}else run=0;}
  return best;
}
function habitStatsRange(hid,from,to){
  const h=effHabits().find(x=>x.id===hid);
  const days=scheduleDays(h,from,to<TODAY?to:TODAY);
  const done=days.filter(d=>habitDone(d,hid)).length;
  return{done,tot:days.length,pct:days.length?Math.round(done/days.length*100):0};
}
function miniRing(pct){
  const C=2*Math.PI*18;
  return `<div class="miniring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="var(--soft)" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct/100)}"/></svg><div class="rv num">${fa(pct)}٪</div></div>`;
}
function renderHabitsTable(){
  $('#habitsHeadIcon').innerHTML=ic('repeat');
  $('#habitTrendIcon').innerHTML=ic('trendUp');
  $('#bestHabitIcon').innerHTML=ic('trophy');
  $('#streakHabitIcon').innerHTML=ic('flame');
  const hsAll=effHabits();
  const f=UI.habitFilter||'همه';
  const hs=f==='همه'?hsAll:hsAll.filter(h=>(h.freq||'روزانه')===f);
  $('#habitFilters').innerHTML=['همه','روزانه','هفتگی'].map(x=>`<button type="button" class="fpill ${f===x?'on':''}" data-act="habitFilter" data-f="${esc(x)}">${x}</button>`).join('');
  const mr=jalaliMonthOffset(TODAY,UI.habitMonthOff||0);
  $('#habitMonthLabel').textContent=JMONTHS[mr.month-1]+' '+fa(mr.year);
  const habitMonthJump=$('#habitMonthJumpDate');if(habitMonthJump)habitMonthJump.value=mr.first;
  const ws=weekStart(TODAY);
  const todaySched=hs.filter(h=>habitScheduled(h,TODAY));
  const todayDone=todaySched.filter(h=>habitDone(TODAY,h.id)).length;
  const weekStats=hs.reduce((a,h)=>{const s=habitStatsRange(h.id,ws,TODAY);a.done+=s.done;a.tot+=s.tot;return a;},{done:0,tot:0});
  const curMr=jalaliMonthRange(TODAY);
  const monthStats=hs.reduce((a,h)=>{const s=habitStatsRange(h.id,curMr.first,TODAY);a.done+=s.done;a.tot+=s.tot;return a;},{done:0,tot:0});
  const last7=hs.reduce((a,h)=>{const s=habitStatsRange(h.id,addDays(TODAY,-6),TODAY);a.done+=s.done;a.tot+=s.tot;return a;},{done:0,tot:0});
  const prev7=hs.reduce((a,h)=>{const s=habitStatsRange(h.id,addDays(TODAY,-13),addDays(TODAY,-7));a.done+=s.done;a.tot+=s.tot;return a;},{done:0,tot:0});
  const p7=last7.tot?Math.round(last7.done/last7.tot*100):0;
  const pp7=prev7.tot?Math.round(prev7.done/prev7.tot*100):0;
  const wpct=weekStats.tot?Math.round(weekStats.done/weekStats.tot*100):0;
  const mpct=monthStats.tot?Math.round(monthStats.done/monthStats.tot*100):0;
  const tpct=todaySched.length?Math.round(todayDone/todaySched.length*100):0;
  $('#habitStats').innerHTML=`
    <div class="stat ringstat">${miniRing(tpct)}<div><div class="big num" style="font-size:17px">${fa(todayDone)}/${fa(todaySched.length)}</div><div class="lbl">امروز</div></div></div>
    <div class="stat ringstat">${miniRing(wpct)}<div><div class="big num" style="font-size:17px">${fa(weekStats.done)}/${fa(weekStats.tot)}</div><div class="lbl">این هفته تا امروز</div></div></div>
    <div class="stat ringstat">${miniRing(mpct)}<div><div class="big num" style="font-size:17px">${fa(monthStats.done)}/${fa(monthStats.tot)}</div><div class="lbl">این ماه</div></div></div>
    <div class="stat ringstat">${miniRing(p7)}<div><div class="big num" style="font-size:17px">${fa(p7)}٪</div><div class="lbl">۷ روز اخیر</div><div class="sub num">قبلش ${fa(pp7)}٪ ${p7>=pp7?ic('trendUp','sm'):ic('trendDown','sm')}</div></div></div>`;
  const monthPossible=hs.reduce((a,h)=>a+scheduleDays(h,mr.first,mr.last).length,0);
  const monthDone=hs.reduce((a,h)=>a+scheduleDays(h,mr.first,mr.last).filter(d=>habitDone(d,h.id)).length,0);
  const daysLeft=mr.days.filter(d=>d>TODAY).length;
  $('#habitLegend').innerHTML=`<span class="dotc" style="background:#3ba770"></span> انجام‌شده <b class="num">${fa(monthDone)}</b> · <span class="dotc" style="background:var(--accent)"></span> مانده <b class="num">${fa(monthPossible-monthDone)}</b> · <b class="num">${fa(daysLeft)}</b> روز تا آخر ماه`;
  const weeksN=Math.ceil(mr.days.length/7);
  let th='<tr><th class="habit-name-head" rowspan="2" style="text-align:right">عادت</th>';
  for(let w=0;w<weeksN;w++)th+=`<th class="weekhead ${w%2?'weekhead-alt':''}" colspan="7">هفته‌ی ${fa(w+1)}</th>`;
  th+='<th class="habit-target-head" rowspan="2">هدف و پیشرفت</th></tr><tr>';
  mr.days.forEach((d,i)=>{th+=`<th class="num dayhead weekhead ${Math.floor(i/7)%2?'weekhead-alt':''}">${fa(jparts(parseISO(d)).d)}</th>`;});
  th+='</tr>';
  let tb='';
  hs.forEach(h=>{
    const days=scheduleDays(h,mr.first,mr.last);
    const doneC=days.filter(d=>habitDone(d,h.id)).length;
    const target=h.monthTarget||days.length||1;
    const pct=target?Math.round(doneC/target*100):0;
    tb+=`<tr><td class="habit-name-cell"><div class="habit-name-click" data-act="habitEdit" data-id="${esc(h.id)}" title="ویرایش عادت"><span class="habitico">${symIcon(h.ic)||symIcon('star')}</span><span>${esc(h.n)}</span>${h.freq&&h.freq!=='روزانه'?` <span class="chip">${h.freq}</span>`:''}<span class="habit-edit-hint">${ic('edit','sm')}</span></div></td>`;
    mr.days.forEach(d=>{
      if(!habitScheduled(h,d)){tb+='<td><div class="cell unscheduled" aria-hidden="true"><span class="cell-dot"></span></div></td>';return;}
      const on=habitDone(d,h.id);
      const fut=d>TODAY;
      tb+=`<td><div class="cell ${on?'on':''} ${d===TODAY?'today':''} ${fut?'fut':''}" ${fut?'':`data-act="habitCell" data-d="${esc(d)}" data-id="${esc(h.id)}" role="button" tabindex="0" aria-label="${esc((on?'لغو انجام':'ثبت انجام')+' '+h.n+' در '+jd(d))}" aria-pressed="${on?'true':'false'}"`}>${on?ic('check','sm'):''}</div></td>`;
    });
    tb+=`<td class="habit-target-cell"><div class="habit-target" data-act="habitTargetOpen" data-id="${esc(h.id)}" title="هدف ماهانه"><div class="habit-target-meta"><span class="target-pct num">${fa(pct)}٪ ${ic('flame','sm')}</span><span class="target-count hint num">${fa(doneC)}/${fa(target)}</span></div><div class="pbar"><i style="width:${Math.min(100,pct)}%"></i></div></div></td></tr>`;
  });
  $('#habitTableWrap').innerHTML=hs.length?`<table class="ht">${th}${tb}</table>`:'<div class="empty">عادتی در این فیلتر نیست</div>';
  const pts=[];
  for(let off=29;off>=0;off--){
    const d=addDays(TODAY,-off);
    const sched=hsAll.filter(h=>habitScheduled(h,d));
    const dn=sched.filter(h=>habitDone(d,h.id)).length;
    pts.push({d,done:dn,total:sched.length,pct:sched.length?dn/sched.length*100:0});
  }
  const scheduled=pts.filter(x=>x.total>0);
  const avg=scheduled.length?Math.round(scheduled.reduce((a,x)=>a+x.pct,0)/scheduled.length):0;
  const bestDay=scheduled.slice().sort((a,b)=>b.pct-a.pct||(a.d<b.d?1:-1))[0];
  const W=720,H=250,left=46,right=16,top=18,bottom=44,plotW=W-left-right,plotH=H-top-bottom;
  const slot=plotW/pts.length,barW=Math.max(7,Math.min(15,slot*.58));
  const yFor=pct=>top+(100-pct)/100*plotH;
  const avgY=yFor(avg).toFixed(1);
  const xTicks=[0,6,14,22,29];
  const rangeLabel=JMONTHS[jparts(parseISO(addDays(TODAY,-29))).m-1]+' تا '+JMONTHS[jparts(parseISO(TODAY)).m-1];
  $('#trendChart').innerHTML=`
    <div class="hint trend-chart-head"><span>۳۰ روز اخیر · ${rangeLabel}</span><b class="num">میانگین روزهای برنامه‌ریزی‌شده ${fa(avg)}٪</b></div>
    <div class="trend-chart-sub"><span>${fa(pts.reduce((a,x)=>a+x.done,0))} انجام از ${fa(pts.reduce((a,x)=>a+x.total,0))} برنامه</span>${bestDay?`<span>بهترین روز: ${jd(bestDay.d)} · ${fa(Math.round(bestDay.pct))}٪</span>`:''}</div>
    <div class="habit-trend-scroll">
    <svg class="habit-trend-svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img" aria-label="نمودار ستونی پیشرفت روزانه عادت‌ها در ۳۰ روز اخیر">
      ${[0,.25,.5,.75,1].map(fr=>{const y=yFor(fr*100);return `<line class="habit-trend-grid" x1="${left}" x2="${W-right}" y1="${y}" y2="${y}"/><text class="habit-trend-axis num" x="${left-8}" y="${y+4}" text-anchor="end">${fa(Math.round(fr*100))}٪</text>`;}).join('')}
      <line class="habit-trend-average" x1="${left}" x2="${W-right}" y1="${avgY}" y2="${avgY}"/>
      <text class="habit-trend-average-label" x="${W-right}" y="${+avgY-6}" text-anchor="end">میانگین ${fa(avg)}٪</text>
      ${pts.map((x,i)=>{
        const cx=left+i*slot+slot/2,bx=cx-barW/2;
        const bh=x.total?Math.max(3,x.pct/100*plotH):2,by=x.total?yFor(x.pct):H-bottom-2;
        const label=jd(x.d)+' — '+(x.total?fa(x.done)+' از '+fa(x.total)+' عادت، '+fa(Math.round(x.pct))+'٪':'بدون عادت برنامه‌ریزی‌شده');
        return `<g class="habit-trend-point ${x.total===0?'no-schedule':''} ${x.d===TODAY?'is-today':''}" data-act="trendDay" data-d="${x.d}" data-p="${Math.round(x.pct)}" data-done="${x.done}" data-total="${x.total}" tabindex="0" role="button" aria-label="${esc(label)}"><rect class="habit-trend-hit" x="${left+i*slot}" y="${top}" width="${slot}" height="${plotH}" fill="transparent"/><rect class="habit-trend-bar" x="${bx}" y="${by}" width="${barW}" height="${bh}" rx="4"><title>${esc(label)}</title></rect>${x.total===0?`<line class="habit-trend-empty" x1="${bx}" x2="${bx+barW}" y1="${H-bottom-2}" y2="${H-bottom-2}"/>`:''}</g>`;
      }).join('')}
      ${xTicks.map(i=>`<text class="habit-trend-date num" x="${left+i*slot+slot/2}" y="${H-12}" text-anchor="middle">${fa(jparts(parseISO(pts[i].d)).d)}</text>`).join('')}
    </svg>
    </div>
    <div class="trend-chart-footer"><span><i class="trend-key done"></i> درصد انجام عادت‌های برنامه‌ریزی‌شده</span><span><i class="trend-key unscheduled"></i> بدون برنامه</span><span id="trendDayDetail" class="trend-day-detail" aria-live="polite">روی هر ستون بزن تا جزئیات آن روز را ببینی.</span></div>`;
  const medals=['#f0b429','#c0c8d4','#d08a4e','#8fa6c2'];
  const best=hsAll.map(h=>({h,s:habitStatsRange(h.id,mr.first,mr.last)})).filter(x=>x.s.tot>0).sort((a,b)=>b.s.pct-a.s.pct).slice(0,4);
  $('#bestHabits').innerHTML=best.map((x,i)=>`<div class="best-habit-row" style="--medal:${medals[i]||'#8fa6c2'}">
    <div class="best-habit-head habit-edit-surface" data-act="habitEdit" data-id="${esc(x.h.id)}" title="ویرایش عادت"><span class="best-habit-ico">${symIcon(x.h.ic)||symIcon('star')}</span><span class="best-habit-name">${esc(x.h.n)}</span><span class="best-habit-meta hint num">${fa(x.s.done)}/${fa(x.s.tot)} · ${fa(x.s.pct)}٪</span></div>
    <div class="pbar"><i style="width:${x.s.pct}%"></i></div>
  </div>`).join('')||'<div class="empty">داده‌ای نیست</div>';
  $('#streakCards').innerHTML=hsAll.map(h=>{
    const cur=habitStreak(h.id),bst=habitBest(h.id);
    return `<div class="item streak-item habit-edit-surface" data-act="habitEdit" data-id="${esc(h.id)}" title="ویرایش عادت"><span class="streak-flame">${ic('flame','sm')}</span>
      <span style="flex:1;font-weight:600">${esc(h.n)}</span>
      <span class="chip cat num">استریک فعلی ${fa(cur)}</span>
      <span class="chip num">بهترین ${fa(bst)}</span>
    </div>`;
  }).join('')||'<div class="empty">عادتی نیست</div>';
}
const HABIT_ICONS=['star','heart','diamond','circle','triangle','square','sun','moon','flag','music','smile','flower','zap','sparkle','hexagon','gem','crown','plus','trophy','plane','target','leaf','flame','bookOpen','bell','clock','chart','home','car','gift','bulb','smartphone','folder','save','palette','headphones'];
function renderHabitIconGrid(){
  $('#hmIcons').innerHTML=HABIT_ICONS.map(ch=>`<button type="button" class="${UI.habitModalIcon===ch?'sel':''}" data-act="habitIconPick" data-ic="${ch}" title="${ch}">${UI.habitModalIcon===ch?ic('check','sm'):symIcon(ch)}</button>`).join('');
}
function renderHabitPerDaySeg(){
  document.querySelectorAll('#hmPerDaySeg .fpill').forEach(b=>b.classList.toggle('sel',b.dataset.v===UI.habitModalPerDay));
}
/* Keep edits in the existing habitCustom array.  Built-in habits get an
   override record with the same id; custom habits are updated in place. */
function storeHabitRecord(h){
  if(!Array.isArray(S.habitCustom))S.habitCustom=[];
  const i=S.habitCustom.findIndex(x=>x&&x.id===h.id);
  const next={...(i>=0?S.habitCustom[i]:{}),...h};
  delete next.deleted;
  if(i>=0)S.habitCustom[i]=next;else S.habitCustom.push(next);
  return next;
}
function openHabitModal(id){
  const h=id?effHabits().find(x=>x.id===id):null;
  if(id&&!h)return;
  UI.habitEditId=h?h.id:null;
  UI.habitModalIcon=h?(h.ic||''):'star';
  UI.habitModalPerDay=h&&h.perDay?h.perDay:'یک بار در روز';
  $('#hmHead').textContent=h?'ویرایش عادت':'عادت جدید';
  $('#hmName').value=h?h.n:'';
  $('#hmDesc').value=h?(h.desc||''):'';
  $('#hmTime').value=h?(h.alertTime||''):'';
  $('#hmTimeWrap').style.display=h&&h.alertTime?'inline':'none';
  $('#hmGroup').value=h&&h.group?h.group:'بدون گروه';
  $('#hmFreq').value=h&&h.freq?h.freq:'روزانه';
  const wd=$('#hmWeekday');if(wd)wd.value=String(h&&h.weekday!=null?h.weekday:5);
  const wf=$('#hmWeekdayField');if(wf)wf.hidden=$('#hmFreq').value!=='هفتگی';
  const del=$('#hmDelete');if(del){del.hidden=!h;del.dataset.id=h?h.id:'';}
  renderHabitIconGrid();
  renderHabitPerDaySeg();
  $('#habitModal').classList.add('open');
  setTimeout(()=>$('#hmName').focus(),60);
}
async function deleteHabit(id){
  const h=effHabits().find(x=>x.id===id);
  if(!h)return;
  if(!await askConfirm('عادت «'+h.n+'» حذف بشه؟ تاریخچه‌ی انجام‌شده‌ها پاک نمی‌شود.'))return;
  if(!Array.isArray(S.habitCustom))S.habitCustom=[];
  if(ROUTINE.some(x=>x.id===id)){
    const i=S.habitCustom.findIndex(x=>x&&x.id===id);
    const tombstone={...h,deleted:true};
    if(i>=0)S.habitCustom[i]=tombstone;else S.habitCustom.push(tombstone);
  }else{
    S.habitCustom=S.habitCustom.filter(x=>!x||x.id!==id);
  }
  closeModalById('habitModal');
  toast('عادت حذف شد');
  save();
}
$('#habitModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#hmName').value.trim();
  if(!n){toast('نام عادت رو بنویس');return;}
  const old=UI.habitEditId?effHabits().find(x=>x.id===UI.habitEditId):null;
  const freq=$('#hmFreq').value;
  const weekday=$('#hmWeekday')?+$('#hmWeekday').value:5;
  const next={
    ...(old||{}),
    id:old?old.id:'h'+Date.now(),n,desc:$('#hmDesc').value.trim(),ic:UI.habitModalIcon||(old&&old.ic!==undefined?old.ic:'star'),
    freq,group:$('#hmGroup').value,perDay:UI.habitModalPerDay||'یک بار در روز',
    alertTime:$('#hmTimeWrap').style.display!=='none'?$('#hmTime').value:'',
    weekday:freq==='هفتگی'?weekday:null,rate:old&&old.rate!=null?old.rate:.6,
    monthTarget:old&&old.monthTarget!==undefined?old.monthTarget:null,
  };
  storeHabitRecord(next);
  UI.habitEditId=null;
  closeModalById('habitModal');
  toast(old?'عادت به‌روزرسانی شد':'عادت اضافه شد');
  save();
});
document.addEventListener('change',e=>{
  if(e.target.id==='hmFreq'){
    const field=$('#hmWeekdayField');if(field)field.hidden=e.target.value!=='هفتگی';
  }
  if(e.target.id==='habitMonthJumpDate'&&e.target.value){
    const cur=jparts(parseISO(TODAY)),picked=jparts(parseISO(e.target.value));
    UI.habitMonthOff=(picked.y-cur.y)*12+(picked.m-cur.m);
    renderHabits();
  }
});
let HTARGET={id:null};
function openHabitTarget(id){
  const h=effHabits().find(x=>x.id===id);
  if(!h)return;
  HTARGET.id=id;
  $('#htName').textContent=h.n;
  $('#htDays').value=h.monthTarget||'';
  $('#habitTargetModal').classList.add('open');
}
$('#habitTargetForm').addEventListener('submit',e=>{
  e.preventDefault();
  let h=effHabits().find(x=>x.id===HTARGET.id);
  if(!h)return;
  const v=$('#htDays').value;
  const val=v===''?null:Math.max(1,Math.min(31,parseInt(v)||1));
  storeHabitRecord({...h,monthTarget:val});
  closeModalById('habitTargetModal');
  toast(val?'هدف ماهانه ثبت شد':'هدف ماهانه خودکار شد');
  save();
});

/* ── کتابخانه من ── */
function renderHabits(){
  if(!(S.settings&&S.settings.habitModel==='کارت‌ها')){renderHabitsTable();return;}
  renderHabitsTable();
  const hsAll=effHabits();
  const f=UI.habitFilter||'همه';
  const hs=f==='همه'?hsAll:hsAll.filter(h=>(h.freq||'روزانه')===f);
  const mr=jalaliMonthOffset(TODAY,UI.habitMonthOff||0);
  const habitCardJump=$('#habitMonthJumpDate');if(habitCardJump)habitCardJump.value=mr.first;
  const lg=$('#habitLegend');if(lg)lg.textContent='مدل کارت‌ها: هر عادت یه کارت با استریک و پیشرفت امروز و این ماه';
  const tw=$('#habitTableWrap');
  if(tw){
    tw.innerHTML=`<div class="g2">${hs.map(h=>{
      const schedToday=habitScheduled(h,TODAY);
      const on=habitDone(TODAY,h.id);
      const ms=habitStatsRange(h.id,mr.first,TODAY);
      const streak=habitStreak(h.id);
      let weekDots='';
      for(let i=6;i>=0;i--){
        const d=addDays(TODAY,-i);
        if(!habitScheduled(h,d))continue;
        const dn=habitDone(d,h.id);
        weekDots+=`<span title="${jd(d)}" style="width:17px;height:17px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;background:${dn?'#3ba770':'var(--soft)'};color:${dn?'#fff':'var(--muted)'}">${dn?ic('check','sm'):''}</span>`;
      }
      return `<div class="habitcard2">
        <div class="sec-h habit-edit-surface" data-act="habitEdit" data-id="${esc(h.id)}" title="ویرایش عادت"><span class="habitico">${symIcon(h.ic)||symIcon('star')}</span><span style="font-weight:700">${esc(h.n)}</span>${h.freq&&h.freq!=='روزانه'?`<span class="chip">${h.freq}</span>`:''}<span class="chip soon num" style="margin-inline-start:auto">${ic('flame','sm')} ${fa(streak)}</span></div>
        <div style="display:flex;gap:4px;margin-top:10px">${weekDots}</div>
        <div class="hint num" style="margin-top:8px">این ماه: ${fa(ms.done)}/${fa(ms.tot)} · ${fa(ms.pct)}٪</div>
        <div class="pbar" style="margin-top:5px"><i style="width:${ms.pct}%"></i></div>
        ${schedToday?`<button type="button" class="btn ${on?'':'ghost'} sm" data-act="habitToday" data-id="${esc(h.id)}" data-d="${TODAY}" style="width:100%;margin-top:10px">${on?'انجام شد':'ثبت امروز'}</button>`:'<div class="hint" style="margin-top:10px">امروز نوبتش نیست</div>'}
      </div>`;
    }).join('')||'<div class="empty">عادتی نیست</div>'}</div>`;
  }
}

/* Keyboard activation for the SVG trend points. */
document.addEventListener('keydown',e=>{
  const point=e.target.closest&&e.target.closest('[data-act="trendDay"]');
  if(point&&(e.key==='Enter'||e.key===' ')){e.preventDefault();point.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
});
