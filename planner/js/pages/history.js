/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function renderHistory(){
  $('#histHeadIcon').innerHTML=ic('clock');
  const sel=$('#histFilterSel');
  if(sel&&document.activeElement!==sel)sel.value=UI.histFilter||'همه روزها';
  const f=UI.histFilter||'همه روزها';
  const notes={};
  diaryEntries().forEach(e=>{notes[e.date]=e;});
  const months=[];
  let cur=null;
  for(let off=0;off<365;off++){
    const d=addDays(TODAY,-off);
    const j=jparts(parseISO(d));
    const key=j.y+'-'+j.m;
    if(!cur||cur.key!==key){cur={key,y:j.y,m:j.m,days:[]};months.push(cur);}
    cur.days.push(d);
  }
  if(!UI.histOpen)UI.histOpen=[];
  const pageSize=UI.histPageSize||3;
  const pageCount=Math.max(1,Math.ceil(months.length/pageSize));
  UI.histPage=Math.max(0,Math.min(pageCount-1,Math.floor(Number(UI.histPage)||0)));
  const pageMonths=months.slice(UI.histPage*pageSize,UI.histPage*pageSize+pageSize);
  let html='';
  pageMonths.forEach((mo,mi)=>{
    const actDays=mo.days.filter(d=>histEntry(d).totalMin>0).length;
    const mins=mo.days.reduce((a,d)=>a+histEntry(d).totalMin,0);
    const xp=mo.days.reduce((a,d)=>a+histEntry(d).xp,0);
    const filtered=mo.days.filter(d=>{
      const e=histEntry(d);
      const rest=!!(S.restDays&&S.restDays[d]);
      if(f==='فقط روزهای فعال')return e.totalMin>0;
      if(f==='فقط Free Day ها')return rest;
      if(f==='فقط ناتمام')return !rest&&e.totalMin===0;
      return true;
    });
    const isCur=mo.key===months[0].key;
    const open=isCur||UI.histOpen.includes(mo.key);
    if(!isCur){
      html+=`<div class="histmonth" data-act="histMonthToggle" data-k="${mo.key}">
        <div class="sec-h"><span style="font-weight:700">${JMONTHS[mo.m-1]} <span class="num">${fa(mo.y)}</span></span><span class="hint num" style="margin:0">${fa(mo.days.length)} روز · ${fa(actDays)} فعال · ${faDur(mins)} · XP ${fa(xp)} ${open?ic('chevU','sm'):ic('chevD','sm')}</span></div>
      </div>`;
    }
    if(open){
      html+=filtered.length?filtered.map(d=>{
        const e=histEntry(d);
        const nt=notes[d];
        const rest=!!(S.restDays&&S.restDays[d]);
        const stars=nt?(nt.stars||0):(e.stars||0);
        const sleep=nt&&nt.sleep?nt.sleep:(e.sleep?String(e.sleep):'');
        const note=nt?(nt.tx||''):(e.note||'');
        const jp=jparts(parseISO(d));
        const dayState=dayProgress(d);
        return `<div class="histrow day-status-${dayState.status}" data-act="histDayToggle" data-d="${esc(d)}" data-day-status="${esc(d)}">
          <div class="sec-h">
            <span style="font-weight:700">${jwd(d)} <span class="num">${fa(jp.d)} ${JMONTHS[jp.m-1]} ${fa(jp.y)}</span></span>
            ${dayStatusBadge(d)}
            <span class="hint num" style="margin:0">${stars?starSummary(stars,'ارزیابی '+jd(d)):''}${sleep?' · '+ic('moon','sm')+' '+fa(sleep):''}${e.totalMin?' · '+ic('clock','sm')+' '+faDur(e.totalMin):''}${e.xp?' · XP '+fa(e.xp):''}</span>
          </div>
          ${rest?'<span class="chip soon" style="margin-top:6px">Free Day</span>':''}
          ${note?`<div style="font-size:13px;margin-top:6px">${esc(note)}</div>`:''}
          ${nt&&((nt.tags&&nt.tags.length)||(nt.cats&&nt.cats.length))?`<div class="notecat">${(nt.cats||[]).map(c=>`<span class="chip">${esc(c)}</span>`).join('')}${(nt.tags||[]).map(t=>`<span class="chip cat">${esc(t)}</span>`).join('')}</div>`:''}
          ${UI.histDayOpen===d?histDetailHtml(d):''}
        </div>`;
      }).join(''):'<div class="empty">روزی در این فیلتر نیست</div>';
    }
  });
  $('#historyWrap').innerHTML=html;
  const pager=$('#historyPagination');
  if(pager){
    const button=(page,label,disabled,icon)=>`<button type="button" class="btn ghost sm" data-act="histPage" data-page="${page}" ${disabled?'disabled':''} aria-label="${label}">${ic(icon,'sm')} ${label}</button>`;
    pager.innerHTML=button(UI.histPage-1,'قبلی',UI.histPage===0,'chevR')+`<span class="hint num">صفحه ${fa(UI.histPage+1)} از ${fa(pageCount)}</span>`+button(UI.histPage+1,'بعدی',UI.histPage>=pageCount-1,'chevL');
  }
}
document.addEventListener('change',e=>{
  if(e.target.id==='histFilterSel'){UI.histFilter=e.target.value;UI.histPage=0;renderHistory();}
});

/* ── دفترچه‌ی من (تب) ── */
