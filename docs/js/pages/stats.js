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

function statsChartHTML(bucketData,cats,maxB,total){
  const ticks=[0,1,2,3,4].map(i=>Math.round(maxB*i/4));
  const minWidth=Math.max(240,bucketData.length*30);
  const chartLabel=esc('نمودار ساعت‌های دسته‌ها در بازه‌ی انتخابی؛ مجموع '+faDur(total));
  return `<div class="stats-chart-heading"><div><span class="stats-chart-kicker">تحلیل زمان</span><h3>توزیع ساعت‌ها بر اساس دسته</h3></div><span class="stats-chart-total num">${faDur(total)}</span></div>
  <div class="stats-chart-layout">
    <div class="chart-y-axis num" aria-hidden="true">${ticks.map(v=>`<span>${fmtHM(v)}</span>`).join('')}</div>
    <div class="chart-plot">
      <div class="chart-scroll" style="--chart-min-width:${minWidth}px">
        <div class="stackchart chart-board" role="group" aria-label="${chartLabel}">
          ${bucketData.map(b=>{
            const breakdown=cats.filter(c=>b.seg[c.id]>0).map(c=>c.n+': '+faDur(b.seg[c.id])).join(' · ')||'بدون فعالیت';
            const columnTip=b.label+' — '+faDur(b.tot)+(breakdown?' · '+breakdown:'');
            return `<div class="chart-col" tabindex="0" role="img" data-chart-tip="${esc(columnTip)}" aria-label="${esc(columnTip)}" title="${esc(columnTip)}">
            <div class="chart-stack">${cats.map(c=>b.seg[c.id]?`<span class="seg chart-seg" tabindex="0" role="img" data-chart-tip="${esc(b.label)} · ${esc(c.n)}: ${esc(faDur(b.seg[c.id]))}" data-tip="${esc(b.label)} · ${esc(c.n)}: ${esc(faDur(b.seg[c.id]))}" style="height:${(b.seg[c.id]/maxB*100).toFixed(2)}%;--seg-color:${esc(c.c)}" title="${esc(b.label)} · ${esc(c.n)}: ${esc(faDur(b.seg[c.id]))}" aria-label="${esc(b.label)}، ${esc(c.n)}، ${esc(faDur(b.seg[c.id]))}"></span>`:'').join('')||'<span class="chart-zero" aria-hidden="true"></span>'}</div>
          </div>`;
          }).join('')}
        </div>
        <div class="chart-labels">${bucketData.map((b,i)=>`<div class="chart-label num ${bucketData.length>14&&i%2?'chart-label-minor':''}" ${bucketData.length>14&&i%2?'aria-hidden="true"':''} title="${esc(b.label)}">${b.label}</div>`).join('')}</div>
      </div>
      ${bucketData.length>14?'<div class="chart-scroll-note">برای دیدن همه‌ی بازه‌ها، نمودار را جابه‌جا کنید. با Tab هم می‌توان جزئیات هر ستون را خواند.</div>':'<div class="chart-scroll-note">نشانگر ماوس یا کلید Tab را روی ستون‌ها بگذار تا جزئیات را به‌صورت خوانا ببینند.</div>'}
    </div>
  </div>`;
}

function statsYearCardHTML(c,weeks,yearDays){
  const mins=yearDays.map(x=>histEntry(x).min[c.id]||0);
  const mx=Math.max(1,...mins);
  const totalY=mins.reduce((a,b)=>a+b,0);
  const activeY=mins.filter(x=>x>0).length;
  const bestIndex=mins.indexOf(Math.max(...mins));
  const bestDay=bestIndex>=0&&mins[bestIndex]>0?yearDays[bestIndex]:null;
  const restY=yearDays.filter(x=>S.restDays&&S.restDays[x]).length;
  const streak=catStreak(c.id);
  const summary=c.n+'؛ '+faDur(totalY)+' در '+fa(activeY)+' روز فعال؛ '+fa(restY)+' روز آزاد';
  const weekHtml=weeks.map(wk=>{
    const firstInWk=wk.find(x=>jparts(parseISO(x)).d===1);
    const mLabel=firstInWk?JMONTHS[jparts(parseISO(firstInWk)).m-1]:'';
    return `<div class="heatmap-week">
      <span class="heatmap-month" title="${esc(mLabel)}">${mLabel}</span>
      <div class="heatmap-days">${wk.map(x=>{
        const mm=histEntry(x).min[c.id]||0;
        const level=mm?Math.max(22,Math.round(28+62*mm/mx)):0;
        const rest=!!(S.restDays&&S.restDays[x]);
        const tip=jd(x)+' · '+c.n+': '+faDur(mm)+(rest?' · روز آزاد':'')+(x===TODAY?' · امروز':'');
        return `<span class="ycell ${mm?'has-time':''} ${rest?'rest':''} ${x===TODAY?'is-today':''}" data-date="${x}" data-min="${mm}" data-chart-tip="${esc(tip)}" style="--heat:${level}%" title="${esc(tip)}" aria-label="${esc(tip)}"></span>`;
      }).join('')}</div>
    </div>`;
  }).join('');
  return `<article class="stats-year-card" style="--stats-cat:${esc(c.c)}">
    <div class="stats-year-head">
      <div class="stats-category-name"><span class="dotc"></span><span>${esc(c.n)}</span></div>
      <span class="stats-year-total num">${faDur(totalY)}</span>
    </div>
    <div class="stats-year-meta">
      ${streak?`<span class="chip soon num stats-streak-chip">${ic('flame','sm')} ${fa(streak)} روز پیاپی</span>`:''}
      <span class="chip ok">${fa(activeY)} روز فعال</span>
      <span class="chip">${fa(restY)} روز آزاد</span>
      <span class="hint">هر خونه یک روز</span>
    </div>
    ${bestDay?`<div class="stats-year-best"><span>بهترین روز</span><b class="num">${jd(bestDay)} · ${faDur(mins[bestIndex])}</b></div>`:''}
    <div class="heatmap-body">
      <div class="heatmap-weekdays" aria-hidden="true">${JDAYS.map(n=>`<span>${n.slice(0,1)}</span>`).join('')}</div>
      <div class="heatmap-scroll"><div class="heatmap-grid" role="group" tabindex="0" data-chart-tip="${esc(summary)}" aria-label="${esc(summary)}؛ هیتمپ یک‌ساله">${weekHtml}</div></div>
    </div>
    <div class="heatmap-footer">
      <span>کم</span><span class="heatmap-scale" aria-hidden="true"><i class="heat-level-1"></i><i class="heat-level-2"></i><i class="heat-level-3"></i><i class="heat-level-4"></i></span><span>زیاد</span>
      <span class="heatmap-today-key"><i></i>امروز</span><span class="heatmap-rest-key"><i></i>روز آزاد</span>
    </div>
  </article>`;
}

function renderStats(){
  $('#statsHeadIcon').innerHTML=ic('chart');
  $('#overallHeadIcon').innerHTML=ic('chart');
  const modes=['هفته','ماه','۳ ماه','سال'];
  $('#statsRangePills').innerHTML=modes.map(m=>`<button type="button" class="fpill ${(UI.statsRange||'هفته')===m?'on':''}" data-act="statsRange" data-f="${esc(m)}">${m}</button>`).join('');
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
    <div class="stat stats-range-tile"><div class="big num">${fmtHM(total)}</div><div class="lbl">کل زمان</div><div class="sub">در بازه‌ی انتخابی</div></div>
    <div class="stat stats-range-tile"><div class="big num">${fmtHM(perDay)}</div><div class="lbl">میانگین روزانه</div><div class="sub">در ${fa(elapsedDays)} روز</div></div>
    <div class="stat stats-range-tile"><div class="big num ${diff>=0?'fin-inc':'fin-out'}">${diff>=0?ic('trendUp','sm'):ic('trendDown','sm')} ${fa(Math.abs(diff))}٪</div><div class="lbl">نسبت به دوره‌ی قبل</div><div class="sub">${prevToEff<prev.to?`(${fa(elapsedDays)} روز اول)`:'دوره‌ی مقایسه'}</div></div>`;
  $('#statsChart').innerHTML=total?statsChartHTML(bucketData,cats,maxB,total):`<div class="empty chart-empty">${ic('chart')}<div>برای این بازه داده‌ای ثبت نشده است</div><span class="hint">با ثبت اولین فعالیت، نمودار این دوره کامل می‌شود.</span></div>`;
  $('#statsLegend').innerHTML=cats.map(c=>{
    const m=catMinutes(c.id,rc.from,toEff);
    const pct=total?Math.round(m/total*100):0;
    return `<span class="chip stats-legend-chip num" style="--legend-color:${esc(c.c)}" title="${esc(c.n)}: ${esc(faDur(m))}"><span class="dotc"></span><span>${esc(c.n)}</span><b>${fa(pct)}٪</b></span>`;
  }).join('');
  const curJ=jparts(parseISO(TODAY));
  const yStart=addDays(TODAY,-364);
  const wStart=weekStart(yStart);
  const yearDays=[];
  {let d=wStart,g=0;while(d<=TODAY&&g<420){yearDays.push(d);d=addDays(d,1);g++;}}
  const weeks=[];
  for(let i=0;i<yearDays.length;i+=7)weeks.push(yearDays.slice(i,i+7));
  $('#catYearWrap').innerHTML=cats.map(c=>statsYearCardHTML(c,weeks,yearDays)).join('');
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
    <div class="stat stats-overview-tile"><div class="big num fin-inc">${fa(active365)}</div><div class="lbl">روزهای فعال</div><div class="sub num">از ${fa(365)} روز</div></div>
    <div class="stat stats-overview-tile"><div class="big num">${fmtHM(sumMin)}</div><div class="lbl">ساعت کل کار</div><div class="sub">در یک سال اخیر</div></div>
    <div class="stat stats-overview-tile"><div class="big num fin-amber">${fa(sumXP)}</div><div class="lbl">XP کل</div><div class="sub">امتیاز فعالیت‌ها</div></div>
    <div class="stat stats-overview-tile"><div class="big num">${sleepTxt}</div><div class="lbl">میانگین خواب</div><div class="sub">ساعت و دقیقه</div></div>`;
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
    const monthMax=Math.max(1,...mr2.days.map(d=>histEntry(d).min[c.id]||0));
    let extra='';
    if(openCal){
      extra+=`<div class="stats-details-panel stats-calendar-panel" id="stats-cal-${esc(c.id)}">
        <div class="stats-details-title">تقویم ${JMONTHS[mr2.month-1]} <span class="hint">رنگ تیره‌تر یعنی زمان بیشتر</span></div>
        <div class="stats-calendar-weekdays">${JDAYS.map(n=>`<span>${n}</span>`).join('')}</div>
        <div class="stats-calendar-grid">${Array.from({length:wIdxOf(mr2.first)},()=>'<span class="stats-calendar-filler"></span>').join('')}${mr2.days.map(d=>{
          const mm=histEntry(d).min[c.id]||0;
          const level=mm?Math.max(18,Math.round(22+38*mm/monthMax)):0;
          const dayTip=jd(d)+' · '+c.n+': '+faDur(mm)+(d===TODAY?' · امروز':'');
          return `<span class="stats-calendar-day ${mm?'has-time':''} ${d===TODAY?'is-today':''}" tabindex="0" role="img" data-date="${d}" data-min="${mm}" data-chart-tip="${esc(dayTip)}" style="--day-strength:${level}%" title="${esc(dayTip)}" aria-label="${esc(dayTip)}"><span class="num">${fa(jparts(parseISO(d)).d)}</span>${mm?`<span class="stats-calendar-time num">${fmtHM(mm)}</span>`:''}</span>`;
        }).join('')}</div>
      </div>`;
    }
    if(openSubs){
      const subs=catSubMinutes(c.id,mr2.first,TODAY);
      const subTotal=Object.values(subs).reduce((a,b)=>a+b,0);
      const totS=subTotal||1;
      const rows=Object.entries(subs).filter(([,sm])=>sm>0).sort((a,b)=>b[1]-a[1]);
      extra+=`<div class="stats-details-panel stats-subs-panel" id="stats-subs-${esc(c.id)}">
        <div class="stats-details-title">تفکیک زیرشاخه‌ها <span class="hint">سهم از زمان این ماه</span></div>
        ${rows.length?rows.map(([sn,sm])=>{
          const share=Math.max(1,Math.round(sm/totS*100));
          const subTip=sn+' · '+faDur(sm)+' · '+fa(share)+'٪ از زمان این ماه';
          return `<div class="stats-subcategory" data-chart-tip="${esc(subTip)}" tabindex="0" role="img" aria-label="${esc(subTip)}"><div class="stats-subcategory-head"><span>${esc(sn)}</span><b class="num">${faDur(sm)}</b><span class="stats-subcategory-pct num">${fa(share)}٪</span></div><div class="pbar stats-subcategory-track"><i style="width:${(sm/totS*100).toFixed(2)}%"></i></div></div>`;
        }).join(''):'<div class="hint stats-empty-inline">این ماه فعالیتی برای زیرشاخه‌ها ثبت نشده</div>'}
      </div>`;
    }
    return `<article class="stats-category-card" style="--stats-cat:${esc(c.c)}">
      <div class="stats-category-head"><div class="stats-category-name"><span class="dotc"></span><span>ساعت‌های ${esc(c.n)}</span></div><span class="stats-category-badge num">${fmtHM(monthM)} این ماه</span></div>
      <div class="catminis">
        <div class="catmini"><div class="v num">${fmtHM(todayM)}</div><div class="l">امروز</div></div>
        <div class="catmini"><div class="v num">${fmtHM(weekM)}</div><div class="l">این هفته</div></div>
        <div class="catmini"><div class="v num">${fmtHM(monthM)}</div><div class="l">این ماه</div></div>
        <div class="catmini"><div class="v num">${fmtHM(yearM)}</div><div class="l">یک سال</div></div>
      </div>
      <div class="stats-category-actions">
        <span class="hint num">${fa(activeM)} روز فعال در ${JMONTHS[mr2.month-1]}</span>
        <div class="stats-category-buttons">
          <button type="button" class="btn ghost sm" data-act="statsCatCal" data-id="${esc(c.id)}" aria-expanded="${openCal}" aria-controls="stats-cal-${esc(c.id)}">تقویم ${openCal?ic('chevU','sm'):ic('chevD','sm')}</button>
          <button type="button" class="btn ghost sm" data-act="statsCatSubs" data-id="${esc(c.id)}" aria-expanded="${openSubs}" aria-controls="stats-subs-${esc(c.id)}">زیرشاخه‌ها ${openSubs?ic('chevU','sm'):ic('chevD','sm')}</button>
        </div>
      </div>
      ${extra}
    </article>`;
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

/* A single fixed tooltip keeps chart information readable inside scroll containers. */
(function(){
  let active=null;
  const tooltip=()=>document.getElementById('statsTooltip');
  function place(target,x,y){
    const tip=tooltip();if(!tip)return;
    const rect=target.getBoundingClientRect(),px=Number.isFinite(x)?x:rect.left+rect.width/2,py=Number.isFinite(y)?y:rect.top;
    const tw=tip.offsetWidth||220,th=tip.offsetHeight||44;
    let left=Math.max(8,Math.min(window.innerWidth-tw-8,px-tw/2));
    let top=py-th-12;
    if(top<8)top=rect.bottom+10;
    top=Math.max(8,Math.min(window.innerHeight-th-8,top));
    tip.style.left=left+'px';tip.style.top=top+'px';
  }
  function show(target,x,y){
    const tip=tooltip(),text=target&&target.dataset?target.dataset.chartTip:'';
    if(!tip||!text||!target.closest||!target.closest('#v-stats'))return;
    if(active&&active!==target)active.removeAttribute('aria-describedby');
    active=target;tip.textContent=text;tip.hidden=false;target.setAttribute('aria-describedby','statsTooltip');place(target,x,y);
  }
  function hide(target){
    const tip=tooltip();if(!tip)return;
    if(target&&active&&target!==active&&active.contains(target))return;
    if(active)active.removeAttribute('aria-describedby');active=null;tip.hidden=true;
  }
  document.addEventListener('pointerover',e=>{
    const target=e.target.closest&&e.target.closest('[data-chart-tip]');
    if(target)show(target,e.clientX,e.clientY);
  });
  document.addEventListener('pointermove',e=>{if(active)place(active,e.clientX,e.clientY);});
  document.addEventListener('pointerout',e=>{
    const target=e.target.closest&&e.target.closest('[data-chart-tip]');
    if(target&&(!e.relatedTarget||!target.contains(e.relatedTarget)))hide(target);
  });
  document.addEventListener('focusin',e=>{const target=e.target.closest&&e.target.closest('[data-chart-tip]');if(target)show(target);});
  document.addEventListener('focusout',e=>{const target=e.target.closest&&e.target.closest('[data-chart-tip]');if(target)hide(target);});
  document.addEventListener('scroll',()=>hide(),true);
  document.addEventListener('keydown',e=>{
    const grid=e.target.closest&&e.target.closest('.heatmap-grid');
    if(!grid||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const cells=[...grid.querySelectorAll('.ycell')];if(!cells.length)return;
    e.preventDefault();let index=cells.indexOf(e.target);if(index<0)index=0;
    const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowUp'?-7:7;
    index=Math.max(0,Math.min(cells.length-1,index+delta));
    cells.forEach(c=>c.tabIndex=-1);cells[index].tabIndex=0;cells[index].focus();show(cells[index]);
  });
})();
