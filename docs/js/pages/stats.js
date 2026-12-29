/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function statsRangeCalc(mode,off){
  if(mode==='ماه'){
    const mr=jalaliMonthOffset(TODAY,off);
    return{mode,from:mr.first,to:mr.last,buckets:mr.days.map(d=>({from:d,to:d,label:String(fa(jparts(parseISO(d)).d))})),title:JMONTHS[mr.month-1]+' '+fa(mr.year)+(off===0?' · این ماه':'')};
  }
  if(mode==='۳ ماه'){
    const endW=addDays(weekStart(TODAY),off*7);
    const start=addDays(endW,-84);
    const buckets=[];
    for(let i=0;i<13;i++){const f=addDays(start,i*7);buckets.push({from:f,to:addDays(f,6),label:jd(f)});}
    return{mode,from:start,to:addDays(endW,6),buckets,title:jd(start)+' تا '+jd(addDays(endW,6))+' · ۳ ماه اخیر'};
  }
  if(mode==='سال'){
    const current=jparts(parseISO(TODAY));
    const y=current.y+(off||0);
    const m1=jalaliMonthOffset(TODAY,(y-current.y)*12+(1-current.m));
    const buckets=[];
    for(let i=0;i<12;i++){const mm=jalaliMonthOffset(m1.first,i);buckets.push({from:mm.first,to:mm.last,label:JMONTHS[i]});}
    return{mode,from:buckets[0].from,to:buckets[11].to,buckets,title:fa(y)+(off===0?' · امسال':'')};
  }
  const ws=addDays(weekStart(TODAY),off*7);
  const days=[];
  for(let i=0;i<7;i++)days.push(addDays(ws,i));
  return{mode:'هفته',from:ws,to:addDays(ws,6),buckets:days.map(d=>({from:d,to:d,label:jwd(d)})),title:jd(ws)+' تا '+jd(addDays(ws,6))+(off===0?' · این هفته':off===-1?' · هفته‌ی قبل':'')};
}
function catSubMinutes(cid,from,to){
  const res={};
  let d=from,g=0;
  while(d<=to&&g<400){
    tasksForDate(d).forEach(t=>{if(t.cat===cid&&taskDoneOn(t,d)){const k=t.sub||catOf(cid).n;res[k]=(res[k]||0)+(t.min||0);}});
    d=addDays(d,1);
    g++;
  }
  return res;
}
function renderStats(){
  $('#statsHeadIcon').innerHTML=ic('chart');
  $('#overallHeadIcon').innerHTML=ic('chart');
  const modes=['هفته','ماه','۳ ماه','سال'];
  $('#statsRangePills').innerHTML=modes.map(m=>`<button class="fpill ${(UI.statsRange||'هفته')===m?'on':''}" data-act="statsRange" data-f="${esc(m)}">${m}</button>`).join('');
  const rc=statsRangeCalc(UI.statsRange||'هفته',UI.statsOff||0);
  $('#statsRangeTitle').textContent=rc.title;
  const statsJump=$('#statsJumpDate');if(statsJump)statsJump.value=rc.from;
  const toEff=dmin(rc.to,TODAY);
  const cats=effCats();
  const bucketData=rc.buckets.map(b=>{
    const seg={};
    let tot=0;
    cats.forEach(c=>{const m=catMinutes(c.id,b.from,dmin(b.to,TODAY));seg[c.id]=m;tot+=m;});
    return{...b,seg,tot};
  });
  const total=bucketData.reduce((a,b)=>a+b.tot,0);
  const maxB=Math.max(1,...bucketData.map(b=>b.tot));
  const elapsedDays=Math.max(1,Math.round((parseISO(toEff)-parseISO(rc.from))/864e5)+1);
  const perDay=Math.round(total/elapsedDays);
  const prev=statsRangeCalc(UI.statsRange||'هفته',(UI.statsOff||0)-1);
  const prevToEff=dmin(prev.to,addDays(prev.from,elapsedDays-1));
  const prevTotal=cats.reduce((a,c)=>a+catMinutes(c.id,prev.from,prevToEff),0);
  const diff=prevTotal?Math.round((total-prevTotal)/prevTotal*100):0;
  $('#statsTiles').innerHTML=`
    <div class="stat"><div class="big num" style="font-size:17px">${fmtHM(total)}</div><div class="lbl">کل</div></div>
    <div class="stat"><div class="big num" style="font-size:17px">${fmtHM(perDay)}</div><div class="lbl">میانگین روزانه</div></div>
    <div class="stat"><div class="big num ${diff>=0?'fin-inc':'fin-out'}" style="font-size:17px">${diff>=0?ic('trendUp','sm'):ic('trendDown','sm')} ${fa(Math.abs(diff))}٪</div><div class="lbl">نسبت به دوره‌ی قبل${prevToEff<prev.to?` (${fa(elapsedDays)} روز اول)`:''}</div></div>`;
  $('#statsChart').innerHTML=total?`<div class="stackchart chart-board">${bucketData.map(b=>`<div class="chart-col" title="${b.label}: ${faDur(b.tot)}">${cats.map(c=>b.seg[c.id]?`<div class="seg chart-seg" data-tip="${b.label} · ${esc(c.n)}: ${faDur(b.seg[c.id])}" style="height:${(b.seg[c.id]/maxB*100).toFixed(1)}%;background:${c.c}" title="${b.label} · ${esc(c.n)}: ${faDur(b.seg[c.id])}"></div>`:'').join('')}</div>`).join('')}</div><div class="chart-labels">${bucketData.map((b,i)=>`<div class="chart-label num ${bucketData.length>14&&i%2?'chart-label-minor':''}" ${bucketData.length>14&&i%2?'aria-hidden="true"':''}>${b.label}</div>`).join('')}</div>`:`<div class="empty chart-empty">${ic('chart')}<div>برای این بازه داده‌ای ثبت نشده است</div><span class="hint">با ثبت اولین فعالیت، نمودار این دوره کامل می‌شود.</span></div>`;
  $('#statsLegend').innerHTML=cats.map(c=>{
    const m=catMinutes(c.id,rc.from,toEff);
    return `<span class="chip num"><span class="dotc" style="background:${c.c}"></span>${esc(c.n)} · ${fa(total?Math.round(m/total*100):0)}٪</span>`;
  }).join('');
  const curJ=jparts(parseISO(TODAY));
  const yStart=addDays(TODAY,-364);
  const wStart=weekStart(yStart);
  const yearDays=[];
  {let d=wStart,g=0;while(d<=TODAY&&g<420){yearDays.push(d);d=addDays(d,1);g++;}}
  const weeks=[];
  for(let i=0;i<yearDays.length;i+=7)weeks.push(yearDays.slice(i,i+7));
  $('#catYearWrap').innerHTML=cats.map(c=>{
    const mins=yearDays.map(x=>histEntry(x).min[c.id]||0);
    const mx=Math.max(1,...mins);
    const totalY=mins.reduce((a,b)=>a+b,0);
    const streak=catStreak(c.id);
    return `<div style="border:1px solid var(--line);border-radius:16px;padding:12px 14px">
      <div class="sec-h"><span style="font-weight:700"><span class="dotc" style="background:${c.c}"></span> ${esc(c.n)}</span>
      <span class="hint num" style="margin:0">${faDur(totalY)}</span>
      ${streak?`<span class="chip soon num">${ic('flame','sm')} ${fa(streak)}</span>`:''}<span class="chip ok">امروز</span></div>
      <div style="display:flex;gap:2px;margin-top:8px;overflow-x:auto;padding-bottom:2px">
        ${weeks.map(wk=>{
          const firstInWk=wk.find(x=>jparts(parseISO(x)).d===1);
          const mLabel=firstInWk?JMONTHS[jparts(parseISO(firstInWk)).m-1]:'';
          return `<div style="display:flex;flex-direction:column;gap:2px">
            <div style="font-size:8.5px;color:var(--muted);height:12px;min-width:9px;white-space:nowrap">${mLabel}</div>
            ${wk.map(x=>{
              const mm=histEntry(x).min[c.id]||0;
              return `<div class="ycell" title="${jd(x)} · ${esc(c.n)}: ${faDur(mm)}" style="background:${mm?c.c:'var(--soft)'};opacity:${mm?(.25+.75*mm/mx):1};${x===TODAY?'outline:1.5px solid #fff;outline-offset:-1px':''}"></div>`;
            }).join('')}
          </div>`;
        }).join('')}
      </div></div>`;
  }).join('');
  let active365=0,sumMin=0,sumXP=0,sleepSum=0,sleepN=0;
  for(let off=364;off>=0;off--){
    const d=addDays(TODAY,-off);
    const e=histEntry(d);
    if(e.totalMin>0)active365++;
    sumMin+=e.totalMin;
    sumXP+=e.xp||0;
    if(e.sleep){sleepSum+=+e.sleep;sleepN++;}
  }
  const avgSleep=sleepN?sleepSum/sleepN:0;
  const sleepTxt=avgSleep?fa(Math.floor(avgSleep))+':'+fa(String(Math.round((avgSleep%1)*60)).padStart(2,'0')):'—';
  $('#overallTiles').innerHTML=`
    <div class="stat"><div class="big num fin-inc" style="font-size:18px">${fa(active365)}</div><div class="lbl">روزهای فعال</div><div class="sub num">از ${fa(365)} روز</div></div>
    <div class="stat"><div class="big num" style="font-size:18px">${fmtHM(sumMin)}</div><div class="lbl">ساعت کل کار</div></div>
    <div class="stat"><div class="big num fin-amber" style="font-size:18px">${fa(sumXP)}</div><div class="lbl">XP کل</div></div>
    <div class="stat"><div class="big num" style="font-size:18px">${sleepTxt}</div><div class="lbl">میانگین خواب</div></div>`;
  const ws2=weekStart(TODAY);
  const mr2=jalaliMonthRange(TODAY);
  if(!UI.statsCatOpen)UI.statsCatOpen=[];
  $('#overallCatCards').innerHTML=cats.filter(c=>!S.chartCats||S.chartCats.includes(c.id)).map(c=>{
    const todayM=histEntry(TODAY).min[c.id]||0;
    const weekM=catMinutes(c.id,ws2,TODAY);
    const monthM=catMinutes(c.id,mr2.first,TODAY);
    const yearM=catMinutes(c.id,addDays(TODAY,-364),TODAY);
    const activeM=activeDays(mr2.first,TODAY,d=>(histEntry(d).min[c.id]||0)>0);
    const openCal=UI.statsCatOpen.includes('cal:'+c.id);
    const openSubs=UI.statsCatOpen.includes('sub:'+c.id);
    let extra='';
    if(openCal){
      extra+=`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:10px">${JDAYS.map(n=>`<div style="text-align:center;font-size:10px;color:var(--muted);font-weight:600">${n}</div>`).join('')}${Array.from({length:wIdxOf(mr2.first)},()=>'<div></div>').join('')}${mr2.days.map(d=>{
        const mm=histEntry(d).min[c.id]||0;
        return `<div class="num" title="${jd(d)} · ${faDur(mm)}" style="text-align:center;font-size:11px;padding:5px 0;border-radius:8px;background:${mm?c.c+'33':'var(--soft)'};${d===TODAY?'outline:1.5px solid var(--accent)':''}">${fa(jparts(parseISO(d)).d)}</div>`;
      }).join('')}</div>`;
    }
    if(openSubs){
      const subs=catSubMinutes(c.id,mr2.first,TODAY);
      const totS=Object.values(subs).reduce((a,b)=>a+b,0)||1;
      extra+=`<div style="margin-top:10px">${Object.entries(subs).sort((a,b)=>b[1]-a[1]).map(([sn,sm])=>`<div class="rowline num"><span>${esc(sn)}</span><b>${faDur(sm)}</b></div><div class="pbar" style="height:5px;margin:3px 0 7px"><i style="width:${Math.round(sm/totS*100)}%;background:${c.c}"></i></div>`).join('')||'<div class="hint">این ماه فعالیتی برای زیرشاخه‌ها ثبت نشده</div>'}</div>`;
    }
    return `<div style="border:1px solid var(--line);border-radius:16px;padding:13px 15px">
      <div class="sec-h"><span class="sec-t" style="margin:0;font-size:14px"><span class="dotc" style="background:${c.c}"></span> ساعت‌های ${esc(c.n)}</span></div>
      <div class="catminis" style="margin-top:10px">
        <div class="catmini"><div class="v num">${fmtHM(todayM)}</div><div class="l">امروز</div></div>
        <div class="catmini"><div class="v num">${fmtHM(weekM)}</div><div class="l">این هفته</div></div>
        <div class="catmini"><div class="v num">${fmtHM(monthM)}</div><div class="l">این ماه</div></div>
        <div class="catmini"><div class="v num">${fmtHM(yearM)}</div><div class="l">کل</div></div>
      </div>
      <div class="sec-h" style="margin-top:9px"><span class="hint num" style="margin:0">${fa(activeM)} روز فعال در ${JMONTHS[mr2.month-1]}</span><button class="btn ghost sm" data-act="statsCatCal" data-id="${esc(c.id)}">تقویم ${openCal?ic('chevU','sm'):ic('chevD','sm')}</button></div>
      ${extra}
      <button class="btn ghost sm" data-act="statsCatSubs" data-id="${esc(c.id)}" style="width:100%;margin-top:10px">تفکیک زیرشاخه‌ها ${openSubs?ic('chevU','sm'):ic('chevD','sm')}</button>
    </div>`;
  }).join('');
}
document.addEventListener('change',e=>{
  if(e.target.id!=='statsJumpDate'||!e.target.value)return;
  const mode=UI.statsRange||'هفته',cur=jparts(parseISO(TODAY)),picked=jparts(parseISO(e.target.value));
  if(mode==='سال')UI.statsOff=picked.y-cur.y;
  else if(mode==='ماه')UI.statsOff=(picked.y-cur.y)*12+(picked.m-cur.m);
  else UI.statsOff=Math.round((parseISO(weekStart(e.target.value))-parseISO(weekStart(TODAY)))/6048e5);
  renderStats();
});
/* پومودورو — نمای جدید */
