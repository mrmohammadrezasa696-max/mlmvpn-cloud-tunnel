/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function roadFlatSteps(){
  const out=[];
  S.roadmap.forEach((ph,pi)=>(ph.items||[]).forEach((it,ii)=>out.push({pi,ii,ph,it})));
  return out;
}
function roadCurrentIndex(){
  const steps=roadFlatSteps();if(!steps.length)return-1;
  if(Number.isInteger(UI.roadStep)&&UI.roadStep>=0&&UI.roadStep<steps.length)return UI.roadStep;
  const next=steps.findIndex(x=>!x.it.done);return next<0?steps.length-1:next;
}
function roadStepperHtml(){
  const steps=roadFlatSteps(),current=roadCurrentIndex();
  if(!steps.length)return '<div class="empty road-stepper-empty">برای شروع حالت گام‌به‌گام یک قدم به مسیر اضافه کن.</div>';
  const done=steps.filter(x=>x.it.done).length,pct=Math.round(done/steps.length*100),step=steps[current];
  const currentPhase=step?step.pi:-1;
  return `<section class="road-stepper" aria-label="پیشرفت گام‌به‌گام مسیر">
    <div class="road-stepper-head"><div><span class="chip cat">مسیر گام‌به‌گام</span><b class="num">گام ${fa(current+1)} از ${fa(steps.length)}</b></div><span class="hint num">${fa(done)}/${fa(steps.length)} · ${fa(pct)}٪</span></div>
    <div class="road-step-track" aria-hidden="true">${S.roadmap.map((ph,pi)=>{
      const items=ph.items||[],pd=items.filter(x=>x.done).length,complete=items.length>0&&pd===items.length;
      return `<span class="road-track-phase ${complete?'done':''} ${pi===currentPhase?'current':''}"><i>${complete?ic('check','sm'):fa(pi+1)}</i><span>${esc(ph.t)}</span></span>`;
    }).join('')}</div>
    <div class="road-current-step" aria-live="polite"><span class="road-current-number num">${fa(current+1)}</span><div class="road-current-copy"><div class="hint">${esc(step.ph.t)}</div><div class="t">${esc(step.it.t)}</div>${step.ph.desc?`<div class="sub2">${esc(step.ph.desc)}</div>`:''}</div><span class="chip ${step.it.done?'ok':'soon'}">${step.it.done?'انجام‌شده':'قدم فعلی'}</span></div>
    <div class="road-step-controls"><button type="button" class="btn ghost sm" data-act="roadStepPrev" ${current===0?'disabled':''}>${ic('chevR','sm')} گام قبلی</button><button type="button" class="btn sm" data-act="roadStepDone">${step.it.done?'بازگشایی این گام':'انجام گام و بعدی'} ${ic('check','sm')}</button><button type="button" class="btn ghost sm" data-act="roadStepNext" ${current===steps.length-1?'disabled':''}>گام بعدی ${ic('chevL','sm')}</button></div>
  </section>`;
}
function renderRoad(){
  $('#roadHeadIcon').innerHTML=ic('flag');
  if(!UI.roadOpen)UI.roadOpen=S.roadmap.map((_,i)=>i);
  const steps=roadFlatSteps(),totalDone=steps.filter(x=>x.it.done).length,overallPct=steps.length?Math.round(totalDone/steps.length*100):0;
  const current=roadCurrentIndex(),currentPhase=current>=0?steps[current].pi:-1,stepMode=UI.roadMode==='steps';
  const modeBtn=$('#roadModeBtn');if(modeBtn){modeBtn.textContent=stepMode?'نمایش همه‌ی فازها':'حالت گام‌به‌گام';modeBtn.classList.toggle('on',stepMode);modeBtn.setAttribute('aria-pressed',String(stepMode));}
  $('#roadOverall').innerHTML=`<div class="road-overall-head"><span>پیشرفت کل مسیر</span><b class="num">${fa(totalDone)}/${fa(steps.length)} · ${fa(overallPct)}٪</b></div><div class="pbar road-overall-bar" role="progressbar" aria-label="پیشرفت کل نقشه راه" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${overallPct}"><i style="width:${overallPct}%"></i></div>`;
  $('#roadWrap').innerHTML=(stepMode?roadStepperHtml():'')+S.roadmap.map((ph,pi)=>{
    const items=ph.items||[];
    const done=items.filter(i=>i.done).length;
    const pct=items.length?Math.round(done/items.length*100):0;
    const open=stepMode?pi===currentPhase:UI.roadOpen.includes(pi);
    return `<div class="phase2 ${stepMode?'road-step-phase':''} ${pi===currentPhase&&stepMode?'is-current-phase':''} ${items.length&&done===items.length?'is-complete':''}">
      <div class="sec-h">
        <span class="ic sm drag-handle road-drag-handle" data-i="${pi}" title="برای جابه‌جایی بکشید" style="color:var(--muted)">${IC.grip||'⋮⋮'}</span>
        <span style="font-weight:700">${esc(ph.t)}</span>
        ${ph.range?`<span class="chip num">${esc(ph.range)}</span>`:''}
        <span class="hint num" style="margin:0">${fa(done)}/${fa(items.length)} · ${fa(pct)}٪</span>
        <span style="margin-inline-start:auto;display:flex;gap:6px">
          <button type="button" class="iconbtn" data-act="phaseEdit" data-i="${pi}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
          <button type="button" class="iconbtn" data-act="delPhase" data-i="${pi}" title="حذف"><span class="ic">${IC.trash}</span></button>
          <button type="button" class="chevbtn${open?' open':''}" data-act="roadCollapse" data-i="${pi}" aria-expanded="${open?'true':'false'}" aria-label="${open?'جمع‌کردن':'بازکردن'} فاز ${esc(ph.t)}">${ic('chevD')}</button>
        </span>
      </div>
      ${ph.desc?`<div class="hint" style="margin:4px 0">${esc(ph.desc)}</div>`:''}
      <div class="pbar road-phase-bar" role="progressbar" aria-label="پیشرفت فاز ${esc(ph.t)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" style="margin:6px 0 8px"><i style="width:${pct}%"></i></div>
      ${open?items.map((it,ii)=>`<div class="subgoal ${stepMode&&current===steps.findIndex(x=>x.pi===pi&&x.ii===ii)?'road-current-item':''}" data-act="roadItem" data-p="${pi}" data-i="${ii}"><span class="chk ${it.done?'on':''}">${ic('check')}</span><span class="${it.done?'done':''}">${esc(it.t)}</span>${stepMode&&current===steps.findIndex(x=>x.pi===pi&&x.ii===ii)?'<span class="chip soon">قدم فعلی</span>':''}<button type="button" class="del" data-act="delRoadItem" data-p="${pi}" data-i="${ii}" aria-label="حذف قدم ${esc(it.t)}" style="margin-inline-start:auto">${ic('x','sm')}</button></div>`).join(''):''}
      ${open?`<form class="f" data-roadform2="${pi}" style="border:none;padding-top:8px"><input placeholder="قدم تازه..." data-roadinput2 style="flex:1;min-width:150px"><button class="btn ghost sm" type="submit">＋</button></form>`:''}
    </div>`;
  }).join('')||'<div class="empty">فازی نیست — با «فاز جدید» شروع کن</div>';
  document.querySelectorAll('[data-roadform2]').forEach(f=>{
    f.onsubmit=e=>{
      e.preventDefault();
      const inp=f.querySelector('[data-roadinput2]');
      const t=inp.value.trim();if(!t)return;
      const ph=S.roadmap[+f.dataset.roadform2];
      ph.items=ph.items||[];
      ph.items.push({t,done:false});
      save();
    };
  });
}
let PHEDIT={i:null};
function openPhaseModal(i){
  PHEDIT.i=(i==null?null:i);
  const ph=i!=null?S.roadmap[i]:null;
  $('#phHead').textContent=ph?'ویرایش فاز':'فاز جدید';
  $('#phTitle').value=ph?ph.t:'';
  $('#phRange').value=ph?(ph.range||''):'';
  $('#phDesc').value=ph?(ph.desc||''):'';
  $('#phaseModal').classList.add('open');
  setTimeout(()=>$('#phTitle').focus(),60);
}
$('#phaseModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#phTitle').value.trim();
  if(!t){toast('عنوان فاز رو بنویس');return;}
  const data={t,range:$('#phRange').value.trim(),desc:$('#phDesc').value.trim()};
  if(PHEDIT.i!=null){
    Object.assign(S.roadmap[PHEDIT.i],data);
    toast('فاز به‌روزرسانی شد');
  }else{
    S.roadmap.push({items:[],...data});
    if(!UI.roadOpen)UI.roadOpen=[];
    UI.roadOpen.push(S.roadmap.length-1);
    toast('فاز اضافه شد');
  }
  closeModalById('phaseModal');
  save();
});

/* ── برنامه هفتگی (جدول ثابت) ── */

function roadReorderByOrder(order){
  if(!Array.isArray(order)||order.length!==S.roadmap.length)return false;
  const old=S.roadmap.slice();const seen=new Set();
  for(const i of order){if(!Number.isInteger(i)||i<0||i>=old.length||seen.has(i))return false;seen.add(i);}
  S.roadmap=order.map(i=>old[i]);
  if(Array.isArray(UI.roadOpen))UI.roadOpen=UI.roadOpen.map(oi=>order.indexOf(oi)).filter(x=>x>=0);
  save();return true;
}
/* E13.4: drag-to-reorder roadmap phases by the grip handle (pointer, mouse+touch) */
(function(){
  let drag=null;
  function roadCleanup(){
    if(!drag)return;
    if(drag.clone&&drag.clone.parentNode)drag.clone.parentNode.removeChild(drag.clone);
    if(drag.ph&&drag.ph.parentNode)drag.ph.parentNode.removeChild(drag.ph);
    drag.row.style.opacity='';
    drag=null;
  }
  document.addEventListener('pointerdown',e=>{
    const h=e.target.closest&&e.target.closest('.road-drag-handle');if(!h)return;
    const row=h.closest('.phase2');if(!row||!row.parentNode)return;
    e.preventDefault();
    const r=row.getBoundingClientRect();
    const ph=document.createElement('div');ph.className='tk-placeholder';ph.style.height=r.height+'px';ph.style.marginBottom='10px';
    row.parentNode.insertBefore(ph,row);
    const clone=row.cloneNode(true);clone.classList.add('tk-drag-clone');
    clone.style.width=r.width+'px';clone.style.left=r.left+'px';clone.style.top=r.top+'px';
    document.body.appendChild(clone);
    row.style.opacity=.25;
    drag={row,ph,clone,startY:e.clientY,top0:r.top};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag)return;
    drag.clone.style.top=(drag.top0+(e.clientY-drag.startY))+'px';
    let under=null;
    try{under=document.elementFromPoint(e.clientX,e.clientY);}catch(err){}
    const over=under&&under.closest?under.closest('.phase2'):null;
    const list=drag.row.parentNode;
    if(over&&over!==drag.row&&list&&over.parentElement===list){
      const rr=over.getBoundingClientRect();
      if(e.clientY<rr.top+rr.height/2)list.insertBefore(drag.ph,over);else list.insertBefore(drag.ph,over.nextSibling);
    }
  });
  function roadCommit(){
    if(!drag)return;
    const row=drag.row,ph=drag.ph,list=row.parentNode;
    if(list&&ph&&ph.parentNode===list)list.insertBefore(row,ph);
    const order=list?[...list.querySelectorAll('.road-drag-handle')].map(x=>+x.dataset.i):[];
    roadCleanup();
    if(order.length&&roadReorderByOrder(order))renderRoad();
  }
  document.addEventListener('pointerup',roadCommit);
  document.addEventListener('pointercancel',roadCommit);
})();
