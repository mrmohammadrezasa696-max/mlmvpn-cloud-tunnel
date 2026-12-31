/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function openCatModal(cid){
  UI.catModal=cid;UI.catOff=0;
  renderCatModal();
  $('#catModal').classList.add('open');
}
function renderCatModal(){
  const cid=UI.catModal;if(!cid)return;
  const c=catOf(cid);
  const mr=jalaliMonthOffset(TODAY,UI.catOff||0);
  $('#catModalTitle').textContent='ساعت‌های '+c.n;
  const catJump=$('#catJumpDate');if(catJump)catJump.value=mr.first;
  let tot=0,act=0,mx=0;
  mr.days.forEach(d=>{const m=histEntry(d).min[cid]||0;tot+=m;if(m>0)act++;mx=Math.max(mx,m);});
  const avg=act?Math.round(tot/act):0;
  const tile=(v,l)=>`<div class="tile" style="padding:9px 4px"><div class="tv num" style="font-size:16px">${esc(v)}</div><div class="tl" style="min-height:0">${esc(l)}</div></div>`;
  $('#catModalBody').innerHTML=`
    <div class="tiles" style="grid-template-columns:repeat(4,1fr);margin-top:2px">
      ${tile(fmtHM(tot),'جمع ماه')}
      ${tile(fa(act),'روز فعال')}
      ${tile(fmtHM(avg),'میانگین روز')}
      ${tile(fmtHM(mx),'بیشترین')}
    </div>
    <div style="display:flex;align-items:center;gap:10px;justify-content:center;margin:14px 0 8px">
      <button type="button" class="btn ghost sm" data-act="catPrev" aria-label="ماه قبل">${ic('chevR')}</button>
      <b class="num date-pick-label" data-act="datePick" data-date-input="catJumpDate" title="انتخاب ماه تقویم">${JMONTHS[mr.month-1]} ${fa(mr.year)}</b>
      <button type="button" class="btn ghost sm" data-act="catNext" aria-label="ماه بعد">${ic('chevL')}</button>
    </div>
    <div class="calgrid">
      ${JDAYS.map(n=>`<div class="ch">${n.slice(0,2)}</div>`).join('')}
      ${Array.from({length:wIdxOf(mr.first)},()=>'<div class="cd2 blank"></div>').join('')}
      ${mr.days.map(d=>{
        const m=histEntry(d).min[cid]||0;
        return `<div class="cd2 ${m>0?'act':''} ${d===TODAY?'today':''}" data-act="catDay" data-d="${esc(d)}" data-c="${esc(cid)}"><span class="num">${fa(jparts(parseISO(d)).d)}</span>${m>0?`<span class="tm num">${fmtHM(m)}</span>`:''}</div>`;
      }).join('')}
    </div>
    <div class="hint" style="margin-top:8px;text-align:center">${fa(act)} روز فعال در ${JMONTHS[mr.month-1]} تقویم — روی هر روز بزن تا ساعتش بیاد</div>`;
}
document.addEventListener('change',e=>{
  if(e.target.id==='catJumpDate'&&e.target.value){
    const cur=jparts(parseISO(TODAY)),picked=jparts(parseISO(e.target.value));
    UI.catOff=(picked.y-cur.y)*12+(picked.m-cur.m);
    renderCatModal();
  }
});

/* ── بستن روز: انتقال کارهای باقی‌مانده ── */
function openCloseDay(){
  const d=SEL;
  const rems=(S.reminders||[]).filter(r=>!r.done&&(!r.date||r.date<=d));
  const todays=tasksForDate(d).filter(t=>!taskDoneOn(t,d));
  const oneOff=todays.filter(t=>t.rep==='موقت');
  const recur=todays.filter(t=>t.rep!=='موقت');
  const tmrIds=new Set(tasksForDate(addDays(d,1)).map(t=>t.id));
  UI.cdItems=[
    ...rems.map(r=>({kind:'rem',id:r.id,label:r.t,chip:'یادم باشه',checked:true})),
    ...oneOff.map(t=>({kind:'task',id:t.id,label:t.t,chip:t.sub||catOf(t.cat).n,checked:true})),
    ...recur.map(t=>({kind:'task',id:t.id,label:t.t,chip:tmrIds.has(t.id)?'فردا هم هست':'تکراری',checked:false,rec:true})),
  ];
  $('#cdTitle').innerHTML=ic('moon','sm')+' '+fa(UI.cdItems.length)+' تا کار از امروز باقی مونده';
  const pr=$('#cdPickRow');if(pr)pr.style.display='none';
  renderCloseDay();
  $('#closeDayModal').classList.add('open');
}
function renderCloseDay(){
  const cdRow=i=>`<div style="display:flex;align-items:center;gap:9px;border:1px solid var(--line);border-radius:13px;padding:9px 11px;margin-top:8px;cursor:pointer" data-act="cdToggle" data-id="${esc(i.id)}" data-kind="${i.kind}">
    <span style="width:20px;height:20px;border-radius:6px;flex:none;display:inline-flex;align-items:center;justify-content:center;font-size:12px;${i.checked?'background:var(--accent);color:var(--accent-ink,#fff)':'border:1.5px solid var(--muted);color:transparent'}">${ic('check','sm')}</span>
    <span style="flex:1;font-weight:700">${i.label}</span>
    <span class="chip">${i.chip}</span>
    <button type="button" class="iconbtn" data-act="cdDoneItem" data-id="${esc(i.id)}" data-kind="${i.kind}" title="انجام شد" style="color:#2e9e62">${ic('check')}</button>
  </div>`;
  const g1=(UI.cdItems||[]).filter(i=>!i.rec),g2=(UI.cdItems||[]).filter(i=>i.rec);
  $('#cdList').innerHTML=(g1.map(cdRow).join('')+(g2.length?`<div class="hint" style="margin:12px 0 2px">کارهای تکراری (خودشان دوباره می‌آیند)</div>`+g2.map(cdRow).join(''):''))||'<div class="empty">کار ناتمامی نداری — آفرین!</div>';
  const n=(UI.cdItems||[]).filter(i=>i.checked).length;
  const mb=$('#cdMainBtn');if(mb)mb.textContent='انتقال به فردا ('+fa(n)+')';
}
function cdMove(targetDate){
  (UI.cdItems||[]).filter(i=>i.checked).forEach(i=>{
    if(i.kind==='rem'){const r=(S.reminders||[]).find(x=>x.id===i.id);if(r)r.date=targetDate;}
    else{const t=S.tasks.find(x=>x.id===i.id);if(!t)return;
      if(t.universityKind){t.date=targetDate;t.done=false;t.doneDate=null;}
      else if(t.rep==='موقت')t.date=targetDate;
      else{const cp=Object.assign({},t,{id:'t'+Date.now()+Math.random().toString(36).slice(2,6),rep:'موقت',date:targetDate,done:false,doneDate:null});S.tasks.push(cp);}}
  });
}
function cdFinish(){
  closeModalById('closeDayModal');
  if(upsertDayJournal()){award(SEL,'closeDay',15);toast('روز بسته شد و توی دفترچه ثبت شد');}
  save();
}
function cdShowPick(){
  const row=$('#cdPickRow');if(!row)return;
  const jp=jparts(parseISO(addDays(SEL,1)));
  const dy=$('#cdDay'),mn=$('#cdMonth'),yr=$('#cdYear');
  if(dy&&!dy.options.length){
    for(let i=1;i<=31;i++){const o=document.createElement('option');o.value=i;o.textContent=fa(i);dy.appendChild(o);}
    JMONTHS.forEach((m,i)=>{const o=document.createElement('option');o.value=i+1;o.textContent=m;mn.appendChild(o);});
    for(let y=jp.y-1;y<=jp.y+3;y++){const o=document.createElement('option');o.value=y;o.textContent=fa(y);yr.appendChild(o);}
  }
  if(dy){dy.value=jp.d;mn.value=jp.m;yr.value=jp.y;}
  row.style.display='block';
}

/* ── مودال کار جدید / ویرایش (عکس ۷) ── */
let TASKEDIT={id:null};
function buildTmCatOptions(selVal){
  $('#tmCatSub').innerHTML=effCats().map(c=>{
    if(!c.subs.length)return `<option value="${esc(c.id)}|" ${selVal===c.id+'|'?'selected':''}>${esc(c.n)}</option>`;
    return `<optgroup label="${esc(c.n)}">`+c.subs.map(s=>`<option value="${esc(c.id)}|${esc(s)}" ${selVal===c.id+'|'+s?'selected':''}>${esc(s)}</option>`).join('')+'</optgroup>';
  }).join('');
}
function openTaskModal(id){
  TASKEDIT.id=id||null;
  const t=id?S.tasks.find(x=>x.id===id):null;
  $('#tmHead').textContent=t?'ویرایش کار':'کار جدید';
  $('#tmTitle').value=t?t.t:'';
  $('#tmDesc').value=t?(t.desc||''):'';
  const defaultCat=effCats().some(c=>c.id==='study')?'study':((effCats()[0]||{}).id||'');
  const selectedCatSub=t?t.cat+'|'+(t.sub||''):defaultCat+'|';
  buildTmCatOptions(selectedCatSub);
  ensureSelectValue($('#tmCatSub'),selectedCatSub,t?(t.sub||t.cat):catOf(defaultCat).n);
  $('#tmPri').value=t?(t.pri||'بدون اولویت'):'بدون اولویت';
  $('#tmRep').value=t?t.rep:'روزانه';
  $('#tmWeeklyChk').checked=!!(t&&t.rep==='هفتگی');
  $('#tmLink').value=t?(t.link||''):'';
  $('#tmMin').value=t?(t.min||60):60;
  $('#tmStart').value=t?(t.start||''):'';
  $('#tmEnd').value=t?(t.end||''):'';
  $('#tmTimeWrap').style.display=(t&&t.alertTime)?'inline':'none';
  $('#tmTime').value=t?(t.alertTime||''):'';
  $('#tmXp').value=t?xpForTask(t):15;
  $('#taskModal').classList.add('open');
  setTimeout(()=>$('#tmTitle').focus(),60);
}
function closeModalById(mid){
  const m=document.getElementById(mid);
  if(mid==='themesModal'&&m&&m.classList.contains('open')&&!m.classList.contains('closing')&&typeof UI!=='undefined'&&UI.themeFrom){S.theme=UI.themeFrom;UI.themeFrom=null;applyTheme();}
  if(mid==='askModal'&&typeof _askSettle==='function')_askSettle(_askValue);
  if(!m||!m.classList.contains('open')||m.classList.contains('closing'))return;
  const rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;let dur=180;try{const v=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--dur-modal-exit'));if(v>0)dur=v;}catch(e){}const gen=(m._closeGen=(m._closeGen||0)+1);m.classList.add('closing');setTimeout(()=>{if(m._closeGen===gen){m.classList.remove('open');m.classList.remove('closing');}},rm?0:dur);
}
document.addEventListener('click',e=>{const ov=e.target&&e.target.closest?e.target.closest('.overlay.closing'):null;if(ov){ov._closeGen=(ov._closeGen||0)+1;ov.classList.remove('closing');}},true);
document.addEventListener('click',e=>{const ov=e.target;if(ov&&ov.classList&&ov.classList.contains('overlay')&&ov.classList.contains('open')&&!ov.classList.contains('closing'))closeModalById(ov.id);});

/* ── دفترچه‌ی من (عکس ۱۲) ── */
function fillTaskFormSelects(){
  const catSel=$('#tkCat');if(!catSel)return;
  const curCat=catSel.value||'study';
  catSel.innerHTML=effCats().map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');
  catSel.value=effCats().some(c=>c.id===curCat)?curCat:'study';
  const subSel=$('#tkSub');
  const curSub=subSel.value;
  const subs=subList(catSel.value);
  subSel.innerHTML=subs.length?subs.map(s=>`<option ${s===curSub?'selected':''}>${esc(s)}</option>`).join(''):'<option value="">—</option>';
  const gc=$('#gCat');if(gc){const v=gc.value;gc.innerHTML=effCats().map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');if(v)gc.value=v;}
  const pc=$('#pomoCatSel');if(pc){const v=pc.value||'study';pc.innerHTML=effCats().map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');pc.value=v;}
}
let CONFIRM_FN=null;
function openConfirm(msg,fn){
  CONFIRM_FN=fn;
  $('#confirmText').textContent=msg;
  $('#confirmModal').classList.add('open');
}

/* E13.5: promise-based confirm/prompt on the Paper UI ask modal (replaces native dialogs; identical return semantics) */
var _askResolve=null,_askValue=false,_askIsPrompt=false;
function _askSettle(v){if(!_askResolve)return;const r=_askResolve;_askResolve=null;r(v);}
function askConfirm(msg){
  if(_askResolve)_askSettle(false);
  return new Promise(res=>{
    _askResolve=res;_askValue=false;_askIsPrompt=false;
    $('#askText').textContent=msg;$('#askInput').hidden=true;$('#askOk').textContent='تأیید';
    $('#askModal').classList.add('open');
    setTimeout(()=>{try{$('#askOk').focus();}catch(e){}},60);
  });
}
function askPrompt(msg,def){
  if(_askResolve)_askSettle(null);
  return new Promise(res=>{
    _askResolve=res;_askValue=null;_askIsPrompt=true;
    $('#askText').textContent=msg;
    const inp=$('#askInput');inp.hidden=false;inp.value=(def===undefined||def===null)?'':String(def);
    $('#askOk').textContent='ثبت';
    $('#askModal').classList.add('open');
    setTimeout(()=>{try{inp.focus();inp.select();}catch(e){}},60);
  });
}
document.addEventListener('click',e=>{
  if(!e.target||!e.target.closest||!e.target.closest('#askModal'))return;
  if(e.target.closest('#askOk')){_askValue=_askIsPrompt?$('#askInput').value:true;closeModalById('askModal');}
  else if(e.target.closest('#askCancel')){_askValue=_askIsPrompt?null:false;closeModalById('askModal');}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&_askResolve&&_askIsPrompt){const m=document.getElementById('askModal');if(m&&m.classList.contains('open')&&document.activeElement===$('#askInput')){e.preventDefault();_askValue=$('#askInput').value;closeModalById('askModal');}}
},true);

