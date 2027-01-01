/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function renderDash(){
  if(!window._dashStg){window._dashStg=1;try{const v=$('#v-dash');if(v){v.classList.add('stg');setTimeout(()=>{v.classList.remove('stg');},950);}}catch(e){}}
  const td=tasksForDate(TODAY);
  const doneTd=td.filter(t=>taskDoneOn(t,TODAY)).length;
  const minsToday=histEntry(TODAY).totalMin;
  const rems=S.reminders.filter(r=>!r.done);
  const ws=weekStart(TODAY);
  const wkMin=rangeMinutes(ws,addDays(ws,6));
  const prevMin=rangeMinutes(addDays(ws,-7),addDays(ws,-1));
  $('#dashIcon1').innerHTML=ic('sun');
  $('#dashIcon2').innerHTML=ic('list');
  $('#dashIcon3').innerHTML=ic('trophy');
  $('#dashIcon4').innerHTML=ic('target');
  $('#dashIcon5').innerHTML=ic('flame');
  $('#dashIcon6').innerHTML=ic('flame');
  setDayStatusClass($('#v-dash [data-wid="hero"]'),TODAY);
  const dashStatusSlot=$('#dashDayStatus');if(dashStatusSlot)dashStatusSlot.innerHTML=dayStatusBadge(TODAY);
  const pct=td.length?doneTd/td.length:0;
  const C=2*Math.PI*52;
  $('#dashRing').innerHTML=`
    <svg viewBox="0 0 120 120" style="width:100%;height:100%;transform:rotate(-90deg)">
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--soft)" stroke-width="10"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/>
    </svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <div style="font-weight:700;font-size:19px" class="num">${fa(doneTd)}/${fa(td.length)}</div>
      <div class="hint">کار</div>
    </div>`;
  $('#dashBoxToday').innerHTML=`<span class="ic sm">${IC.clock}</span> ${faDur(minsToday)}`;
  $('#dashBoxRemind').innerHTML=`<span class="ic sm">${IC.bell}</span> ${fa(rems.length)}`;
  $('#dashBoxWeek').innerHTML=`<span class="ic sm">${IC.chart}</span> ${faDur(wkMin)}`;
  const diff=wkMin-prevMin;
  $('#dashCompare').innerHTML=diff>=0
    ?`${ic('trendUp','sm')} ${faDur(diff)} بیشتر از هفته‌ی قبل (${faDur(prevMin)})`
    :`${ic('arrowDown','sm')} ${faDur(-diff)} کمتر از هفته‌ی قبل (${faDur(prevMin)})`;
  $('#remCountHint').textContent=rems.length?fa(rems.length)+' مورد باز':'';
  $('#dashRemind').innerHTML=rems.length?rems.slice(0,6).map(r=>`<div class="item" data-act="gotoToday" style="cursor:pointer">
    <div class="chk" data-act="rem" data-id="${esc(r.id)}" role="button" tabindex="0" aria-label="ثبت انجام ${esc(r.t)}">${ic('check')}</div>
    <div style="flex:1"><div class="t">${esc(r.t)}</div></div>
    ${r.date?`<span class="chip num">${jd(r.date)}</span>`:''}
  </div>`).join(''):'<div class="empty">یادآوری نداری — آرومی</div>';
  const L=lvl();const sc=S.streakCat||'study';
  $('#levelCard').innerHTML=`
    <div class="sec-h"><span style="font-weight:700">سطح ${fa(L.n)} · ${L.name}</span><span class="hint num" style="margin:0">${faNum(L.p)} / ${faNum(L.need)} XP</span></div>
    <div class="pbar" style="margin:10px 0 4px"><i style="width:${L.p/L.need*100}%"></i></div>`;
  const tiles=[];
  tiles.push({label:'روز فعلی',val:fa(jparts(parseISO(TODAY)).d)});
  tiles.push({label:'استریک '+catOf(sc).n,val:'<span class="ic sm" style="color:#e8a13c">'+ic('flame')+'</span> '+fa(catStreak(sc))});
  let totAll=0;
  effCats().forEach(c=>{
    let tot=0;for(let off=364;off>=0;off--)tot+=histEntry(addDays(TODAY,-off)).min[c.id]||0;
    totAll+=tot;
    if(S.chartCats&&!S.chartCats.includes(c.id))return;
    tiles.push({label:c.n,val:fmtHM(tot),cat:c.id});
  });
  tiles.push({label:'کل ساعت‌ها',val:fmtHM(totAll)});
  $('#levelTiles').innerHTML=tiles.map(t=>`<div class="tile ${t.cat?'clickable':''}" ${t.cat?`data-act="openCat" data-id="${esc(t.cat)}" title="دیدن ساعت‌های ${esc(catOf(t.cat).n)}"`:''}>
    <div class="tl">${esc(t.label)}</div><div class="tv num">${t.val}</div></div>`).join('');
  const goalTasks=S.tasks.filter(t=>t.goalId&&t.rep==='موقت'&&!t.done&&t.date).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  const linkedGoals=new Set(goalTasks.map(t=>t.goalId));
  const deadlines=S.goals.filter(g=>g.deadline&&!g.archived&&!linkedGoals.has(g.id)).sort((a,b)=>a.deadline<b.deadline?-1:1);
  const urg=[
    ...goalTasks.map(t=>({kind:'task',task:t,goal:S.goals.find(g=>g.id===t.goalId),date:t.date})),
    ...deadlines.map(g=>({kind:'deadline',goal:g,date:g.deadline}))
  ];
  $('#urgentList').innerHTML=urg.length?urg.map(u=>{
    const days=Math.round((parseISO(u.date)-parseISO(TODAY))/864e5);
    const cls=days<=2?'hot':days<=7?'warm':'';
    if(u.kind==='task'){
      const goalName=u.goal?u.goal.t:'هدف';
      return `<div class="urgrow ${cls} urgent-goal-task" data-act="urgentTask" data-id="${esc(u.task.id)}" title="رفتن به کار در ${jd(u.date)}">
        <span class="urgent-icon">${ic('target','sm')}</span>
        <div class="urgent-copy"><div class="hint">${esc(goalName)}</div><div class="t">${esc(u.task.t)}</div></div>
        <span class="urgent-date num">${days<0?'گذشت':days===0?'امروز':fa(days)+' روز مونده'}<br>${jd(u.date)}</span>
      </div>`;
    }
    const sg=(u.goal.subs||[]).find(s=>!s.done)||(u.goal.subs||[])[0]||{t:''};
    return `<div class="urgrow ${cls}" data-act="gotoGoals">
      <span class="urgent-icon">${ic('clock','sm')}</span>
      <div class="urgent-copy"><div class="hint">${esc(u.goal.t)}</div><div class="t">${esc(sg.t||u.goal.t)}</div></div>
      <span class="urgent-date num">${days<0?'گذشت':days===0?'امروز':fa(days)+' روز مونده'} · ${jd(u.date)}</span>
    </div>`;
  }).join(''):'<div class="empty">کار سریع هدف‌دار یا ددلاین نزدیکی نداری</div>';
  const scName=catOf(sc).n;
  $('#streak28Title').textContent='استریک '+scName+' ( ۲۸ روز اخیر )';
  const restDays=S.restDays||{};
  const activeOn=d=>!restDays[d]&&((histEntry(d).min[sc]||0)>0||dayXP(d)>0);
  let s28='';let onCount28=0;
  for(let off=27;off>=0;off--){
    const d=addDays(TODAY,-off),rest=!!restDays[d],on=activeOn(d);
    if(on)onCount28++;
    const state=rest?'روز آزاد':on?'روز فعال':'بدون فعالیت';
    s28+=`<div class="cell28 ${on?'on':''} ${rest?'rest':''}${d===TODAY?' today':''}" data-date="${d}" title="${jd(d)} — ${state}" aria-label="${jd(d)} — ${state}"></div>`;
  }
  $('#streak28').innerHTML=s28;
  let currentStreak=0,cursor=TODAY;
  if(!restDays[cursor]&&!activeOn(cursor))cursor=addDays(cursor,-1);
  for(let guard=0;guard<365;guard++){
    if(restDays[cursor]){cursor=addDays(cursor,-1);continue;}
    if(!activeOn(cursor))break;
    currentStreak++;cursor=addDays(cursor,-1);
  }
  const sSum=$('#streak28Summary');if(sSum)sSum.textContent='روزهای فعال در ۲۸ روز اخیر: '+fa(onCount28)+' · استریک فعلی '+scName+': '+fa(currentStreak)+' روز (روز آزاد نادیده گرفته می‌شود)';
  const heatStart=addDays(TODAY,-364),gridStart=weekStart(heatStart);
  let heatTotal=0,heatActive=0,heatRest=0,bestHeat={d:heatStart,m:0};
  for(let off=364;off>=0;off--){
    const d=addDays(TODAY,-off),e=histEntry(d),m=e.totalMin||0;
    heatTotal+=m;if(m>0)heatActive++;if(restDays[d])heatRest++;
    if(m>bestHeat.m)bestHeat={d,m};
  }
  const heatSummary=$('#heatYearSummary');
  if(heatSummary)heatSummary.innerHTML=`
    <div class="heat-metric"><span>زمان یک سال</span><b class="num">${faDur(heatTotal)}</b></div>
    <div class="heat-metric"><span>روز فعال</span><b class="num">${fa(heatActive)}</b></div>
    <div class="heat-metric"><span>روز آزاد</span><b class="num">${fa(heatRest)}</b></div>
    <div class="heat-metric heat-best"><span>بهترین روز</span><b class="num">${bestHeat.m?faDur(bestHeat.m):'—'}</b><small>${bestHeat.m?jd(bestHeat.d):'داده‌ای ثبت نشده'}</small></div>`;
  let hy='<div class="hm-layout"><div class="hm-weekdays" aria-hidden="true">'+JDAYS.map(n=>`<span>${n.slice(0,1)}</span>`).join('')+'</div><div class="hm-grid">';
  let previousMonth=null;
  for(let w=0;w<53;w++){
    const first=addDays(gridStart,w*7),fm=jparts(parseISO(first));
    const monthLabel=w===0||fm.m!==previousMonth?JMONTHS[fm.m-1]:'';previousMonth=fm.m;
    hy+='<div class="col"><span class="hm-month">'+monthLabel+'</span><div class="hm-days">';
    for(let i=0;i<7;i++){
      const d=addDays(first,i),inRange=d>=heatStart&&d<=TODAY,rest=inRange&&!!restDays[d];
      const m=inRange?histEntry(d).totalMin:0,x=inRange?dayXP(d):0;
      let cl='';
      if(inRange){
        if(UI.heatMode==='hours')cl=m===0?'':m<60?'l1':m<150?'l2':m<280?'l3':'l4';
        else cl=x===0?'':x<30?'l1':x<70?'l2':x<120?'l3':'l4';
      }
      const detail=!inRange?'خارج از بازه‌ی یک سال':jd(d)+' — '+faDur(m)+(UI.heatMode==='tasks'?' · '+fa(x)+' XP':'')+(rest?' · روز آزاد':'');
      hy+=`<span class="sq ${cl} ${rest?'rest':''} ${!inRange?'future':''}${d===TODAY?' today':''}" data-date="${d}" title="${esc(detail)}" aria-label="${esc(detail)}"></span>`;
    }
    hy+='</div></div>';
  }
  hy+='</div></div>';
  $('#heatYear').innerHTML=hy;
  document.querySelectorAll('[data-act="heatMode"]').forEach(b=>b.classList.toggle('on',b.dataset.m===UI.heatMode));
  applyDashLayout();
}


/* ── E11 شخصی‌سازی داشبورد: ترتیب/مخفی‌کردن/بازیابی (ذخیره افزایشی S.dashOrder / S.dashHidden) ── */
const DASH_WIDGETS=[
  {id:'hero',n:'امروز در یک نگاه'},
  {id:'remind',n:'یادم باشه'},
  {id:'level',n:'سطح فعلی'},
  {id:'urgent',n:'کارهای فوری'},
  {id:'streak',n:'استریک ۲۸ روز اخیر'},
  {id:'heat',n:'هیتمپ سالانه'},
];
function dashLayout(){
  const ids=DASH_WIDGETS.map(w=>w.id);
  let order=Array.isArray(S.dashOrder)?S.dashOrder.filter(id=>ids.includes(id)):[];
  ids.forEach(id=>{if(!order.includes(id))order.push(id);});
  S.dashOrder=order;
  if(!Array.isArray(S.dashHidden))S.dashHidden=[];
  S.dashHidden=S.dashHidden.filter(id=>ids.includes(id));
}
function applyDashLayout(){
  dashLayout();
  const stack=document.querySelector('#v-dash .stack');
  if(!stack)return;
  S.dashOrder.forEach(id=>{const el=stack.querySelector('[data-wid="'+id+'"]');if(el)stack.appendChild(el);});
  S.dashOrder.forEach(id=>{const el=stack.querySelector('[data-wid="'+id+'"]');if(el)el.classList.toggle('dash-hidden',S.dashHidden.includes(id));});
}
function renderDashCustomList(){
  const box=$('#dashCustomList');if(!box)return;
  box.innerHTML=S.dashOrder.map((id,i)=>{
    const w=DASH_WIDGETS.find(x=>x.id===id);const hid=S.dashHidden.includes(id);
    return `<div class="dashcrow${hid?' is-hidden':''}"><span class="dashcrow-t">${w.n}${hid?' (مخفی)':''}</span><span class="dashcrow-b"><button type="button" class="btn ghost sm" data-act="dashMove" data-id="${id}" data-dir="-1" ${i===0?'disabled':''} title="انتقال به بالا">${ic('arrowUp','sm')}</button><button type="button" class="btn ghost sm" data-act="dashMove" data-id="${id}" data-dir="1" ${i===S.dashOrder.length-1?'disabled':''} title="انتقال به پایین">${ic('arrowDown','sm')}</button><button type="button" class="btn ghost sm" data-act="dashToggle" data-id="${id}">${hid?'نمایش':'مخفی'}</button></span></div>`;
  }).join('');
}
function openDashCustomize(){
  dashLayout();renderDashCustomList();
  const m=$('#dashCustomModal');if(m)m.classList.add('open');
}
function dashMoveWidget(id,dir){
  dashLayout();
  const i=S.dashOrder.indexOf(id);const j=i+Number(dir);
  if(j<0||j>=S.dashOrder.length)return;
  const tmp=S.dashOrder[i];S.dashOrder[i]=S.dashOrder[j];S.dashOrder[j]=tmp;
  save();applyDashLayout();renderDashCustomList();
}
function dashToggleWidget(id){
  dashLayout();
  const i=S.dashHidden.indexOf(id);
  if(i>=0)S.dashHidden.splice(i,1);else S.dashHidden.push(id);
  save();applyDashLayout();renderDashCustomList();
}
function dashResetLayout(){
  S.dashOrder=DASH_WIDGETS.map(w=>w.id);S.dashHidden=[];
  save();applyDashLayout();renderDashCustomList();
}

/* ── آیکون‌های خطی ── */
