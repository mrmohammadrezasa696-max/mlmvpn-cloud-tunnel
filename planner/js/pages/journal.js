/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function diaryEntries(){
  const list=S.journal.map(e=>({date:e.date,type:e.type,tx:e.tx,stars:e.stars||0,sleep:e.sleep||'',tags:e.tags||[],cats:e.cats||[],id:e.id}));
  Object.keys(S.notes||{}).forEach(d=>{
    const n=S.notes[d];
    if(n&&n.tx&&!list.some(e=>e.date===d&&e.tx===n.tx))list.push({date:d,type:'روزانه',tx:n.tx,stars:n.r||0,sleep:n.sl||'',tags:n.tags||[],cats:n.cats||[],id:'note-'+d});
  });
  return list.sort((a,b)=>a.date<b.date?1:-1);
}
function upsertDayJournal(){
  const n=S.notes[SEL];
  if(!n||!(n.tx||n.r||n.sl)){toast('اول یادداشت روز رو بنویس');return false;}
  const ex=S.journal.find(e=>e.id==='j-'+SEL);
  const entry={id:'j-'+SEL,date:SEL,type:'روزانه',tx:n.tx||'',stars:n.r||0,sleep:n.sl||'',tags:n.tags||[],cats:n.cats||[]};
  if(ex)Object.assign(ex,entry);else S.journal.push(entry);
  return true;
}
function renderDiary(){
  $('#diaryTitleIcon').innerHTML=ic('book');
  const filters=['همه','روزانه','هفتگی','ماهانه'];
  $('#diaryFilters').innerHTML=filters.map(f=>`<button class="btn ghost sm ${UI.diaryFilter===f?'on':''}" data-act="diaryFilter" data-f="${esc(f)}">${f}</button>`).join('');
  const allCats=['همه‌ی دسته‌ها'];
  effCats().forEach(c=>{allCats.push(c.n);c.subs.forEach(s=>{if(!allCats.includes(s))allCats.push(s);});});
  $('#diaryCats').innerHTML=allCats.map(cn=>`<span class="chip ${UI.diaryCat===cn?'sel':''}" data-act="diaryCat" data-c="${esc(cn)}">${esc(cn)}</span>`).join('');
  const q=(UI.diarySearch||'').trim();
  let list=diaryEntries();
  if(UI.diaryFilter&&UI.diaryFilter!=='همه')list=list.filter(e=>e.type===UI.diaryFilter);
  if(UI.diaryCat&&UI.diaryCat!=='همه‌ی دسته‌ها')list=list.filter(e=>(e.cats||[]).includes(UI.diaryCat));
  if(q)list=list.filter(e=>(e.tx+' '+(e.tags||[]).join(' ')+' '+(e.cats||[]).join(' ')).includes(q));
  const groups={};
  list.forEach(e=>{const j=jparts(parseISO(e.date));const k=JMONTHS[j.m-1]+' '+fa(j.y);if(!groups[k])groups[k]=[];groups[k].push(e);});
  $('#diaryList').innerHTML=Object.keys(groups).length?Object.keys(groups).map(k=>`
    <div class="sec-t" style="font-size:13.5px;margin-top:16px">${k} <span class="hint">${fa(groups[k].length)} نوشته</span></div>
    ${groups[k].map(e=>`<div class="jentry" data-act="diaryEntry">
      <div class="jhead">
        <span class="chip cat">${e.type}</span>
        <span class="num" style="font-weight:600">${jd(e.date)}</span>
        ${e.stars?Array.from({length:5},(_,i)=>`<span style="color:${i<e.stars?'#f0b429':'#ddd3c0'}">${ic('star','sm')}</span>`).join(''):''}
        ${e.sleep?`<span class="chip num">خواب: ${fa(e.sleep)}</span>`:''}
        <span class="hint" style="margin-inline-start:auto">${ic('chevL','sm')}</span>
      </div>
      <div style="margin-top:8px;font-size:13.5px">${e.tx?esc(e.tx):'<span class="hint">—</span>'}</div>
      ${(e.tags&&e.tags.length)||(e.cats&&e.cats.length)?`<div class="notecat">${(e.cats||[]).map(c=>`<span class="chip">${esc(c)}</span>`).join('')}${(e.tags||[]).map(t=>`<span class="chip cat">${esc(t)}</span>`).join('')}</div>`:''}
    </div>`).join('')}`).join('')
  :'<div class="empty" style="margin-top:14px">نوشته‌ای پیدا نشد</div>';
}
function openDiary(){
  UI.diaryFilter=UI.diaryFilter||'همه';
  UI.diaryCat=UI.diaryCat||'همه‌ی دسته‌ها';
  renderDiary();
  $('#diaryDrawer').classList.add('open');
}

/* ── جستجو (هیرو) ── */
function renderJournal(){
  $('#journalHeadIcon').innerHTML=ic('book');
  const types=['همه','روزانه','هفتگی','ماهانه'];
  $('#journalTypeFilters').innerHTML=types.map(t=>{
    const n=t==='همه'?diaryEntries().length:diaryEntries().filter(e=>e.type===t).length;
    return `<button class="fpill ${UI.journalType===t?'on':''}" data-act="journalTypeFilter" data-f="${esc(t)}">${t} <span class="num">${fa(n)}</span></button>`;
  }).join('');
  const allCats=['همه‌ی دسته‌ها'];
  diaryEntries().forEach(e=>(e.cats||[]).forEach(c=>{if(!allCats.includes(c))allCats.push(c);}));
  effCats().forEach(c=>{if(!allCats.includes(c.n))allCats.push(c.n);});
  $('#journalCatFilters').innerHTML=allCats.map(cn=>`<button class="fpill ${UI.journalCat===cn?'on':''}" data-act="journalCatFilter" data-c="${esc(cn)}">${esc(cn)}</button>`).join('');
  const allTags=['همه'];
  diaryEntries().forEach(e=>(e.tags||[]).forEach(t=>{if(!allTags.includes(t))allTags.push(t);}));
  $('#journalTagFilters').innerHTML=allTags.map(t=>`<button class="fpill ${UI.journalTag===t?'on':''}" data-act="journalTagFilter" data-t="${esc(t)}">${t==='همه'?'همه‌ی تگ‌ها':esc(t)}</button>`).join('');
  const q=(UI.journalSearch||'').trim();
  let list=diaryEntries();
  if(UI.journalType&&UI.journalType!=='همه')list=list.filter(e=>e.type===UI.journalType);
  if(UI.journalCat&&UI.journalCat!=='همه‌ی دسته‌ها')list=list.filter(e=>(e.cats||[]).includes(UI.journalCat));
  if(UI.journalTag&&UI.journalTag!=='همه')list=list.filter(e=>(e.tags||[]).includes(UI.journalTag));
  if(q)list=list.filter(e=>(e.tx+' '+(e.tags||[]).join(' ')+' '+(e.cats||[]).join(' ')).includes(q));
  const groups={};
  list.forEach(e=>{const j=jparts(parseISO(e.date));const k=JMONTHS[j.m-1]+' '+fa(j.y);if(!groups[k])groups[k]=[];groups[k].push(e);});
  $('#journalList').innerHTML=Object.keys(groups).length?Object.keys(groups).map(k=>`
    <div class="sec-t" style="font-size:13.5px;margin-top:16px">${k} <span class="hint num">${fa(groups[k].length)} نوشته</span></div>
    ${groups[k].map(e=>`<div class="jentry" data-act="diaryEntry" data-d="${esc(e.date)}">
      <div class="jhead">
        <span class="chip cat">${e.type}</span>
        <span class="num" style="font-weight:600">${jd(e.date)}</span>
        ${e.stars?Array.from({length:5},(_,i)=>`<span style="color:${i<e.stars?'#f0b429':'#ddd3c0'}">${ic('star','sm')}</span>`).join(''):''}
        ${e.sleep?`<span class="chip num">خواب: ${fa(e.sleep)}</span>`:''}
        <span class="hint" style="margin-inline-start:auto">${ic('chevL','sm')}</span>
      </div>
      <div style="margin-top:8px;font-size:13.5px">${e.tx?esc(e.tx):'<span class="hint">—</span>'}</div>
      ${(e.tags&&e.tags.length)||(e.cats&&e.cats.length)?`<div class="notecat">${(e.cats||[]).map(c=>`<span class="chip">${esc(c)}</span>`).join('')}${(e.tags||[]).map(t=>`<span class="chip cat">${esc(t)}</span>`).join('')}</div>`:''}
    </div>`).join('')}`).join('')
  :'<div class="empty" style="margin-top:14px">نوشته‌ای پیدا نشد</div>';
}
document.addEventListener('input',e=>{
  if(e.target.id==='journalSearch'){UI.journalSearch=e.target.value;renderJournal();}
  if(e.target.id==='finTxSearch'){UI.finTxSearch=e.target.value;renderFinance();}
});

/* ── مالی ── */
