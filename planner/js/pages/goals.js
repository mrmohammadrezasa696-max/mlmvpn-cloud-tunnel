/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function subDone(s){if(s.subs&&s.subs.length)return s.subs.every(subDone);return !!s.done;}
function setSubtreeDone(s,done){s.done=done;s.date=done?TODAY:null;if(s.subs)s.subs.forEach(x=>setSubtreeDone(x,done));}
function createGoalQuickTask(gid,title,date){
  const g=S.goals.find(x=>x.id===gid);
  if(!g||!String(title||'').trim())return null;
  const task={
    id:'t'+Date.now()+'-'+Math.random().toString(36).slice(2,7),
    t:String(title).trim(),cat:g.cat||'study',sub:catOf(g.cat||'study').n,
    min:30,xp:8,pri:'متوسط',rep:'موقت',date:date||TODAY,done:false,
    goalId:g.id,goalTask:true,source:'goal'
  };
  S.tasks.push(task);
  return task;
}
function goalPct(g){
  if(g.type==='ماهانه')return monthlyGoalPct(g);
  const subs=g.subs||[];
  if(!subs.length)return g.done?100:0;
  return Math.round(subs.filter(subDone).length/subs.length*100);
}
function goalDoneCount(g){
  if(g.type==='ماهانه')return g.count||0;
  const subs=g.subs||[];
  if(!subs.length)return g.done?1:0;
  return subs.filter(subDone).length;
}
function goalTotalCount(g){
  if(g.type==='ماهانه')return g.target||1;
  const subs=g.subs||[];
  return subs.length||1;
}
function isComplete(g){
  if(g.type==='ماهانه')return (g.count||0)>=(g.target||1);
  const subs=g.subs||[];
  if(!subs.length)return !!g.done;
  return subs.every(subDone);
}
function goalCard(g){
  if(!Array.isArray(UI.goalMinimized))UI.goalMinimized=[];
  if(!Array.isArray(UI.openGoals))UI.openGoals=[];
  const open=UI.openGoals.includes(g.id)&&!UI.goalMinimized.includes(g.id);
  const minimized=UI.goalMinimized.includes(g.id);
  const pct=goalPct(g);
  const doneC=goalDoneCount(g),totC=goalTotalCount(g);
  const typeChip=g.type==='بلندمدت'?'<span class="chip cat">بلندمدت</span>':g.type==='کوتاه‌مدت'?'<span class="chip ok">کوتاه‌مدت</span>':'<span class="chip goal-month-chip">ماهانه</span>';
  const selectedWeeks=g.type==='ماهانه'?goalWeeksInRange(g.id,addDays(TODAY,-364),addDays(TODAY,364)):[];
  let metaParts=[];
  if(g.start)metaParts.push('شروع: '+jd(g.start));
  if(g.deadline){const days=Math.round((parseISO(g.deadline)-parseISO(TODAY))/864e5);metaParts.push((days>=0?fa(days)+' روز مونده':'گذشته')+' · '+jd(g.deadline));}
  if(g.cat)metaParts.push(esc(catOf(g.cat).n));
  if(g.targetText)metaParts.push(esc(g.targetText));
  if(g.type==='ماهانه'&&selectedWeeks.length)metaParts.push(fa(selectedWeeks.length)+' هفته انتخاب‌شده');
  const meta=metaParts.length?`<div class="goalmeta">${metaParts.join(' · ')}</div>`:'';
  const headerMeta=g.type==='ماهانه'?`<span class="hint num goal-header-meta">${(g.start?jd(g.start):'')}${g.deadline?' · '+jd(g.deadline):''}</span>`:`<span class="hint num goal-header-meta">${(g.subs||[]).length?fa(totC)+' زیرهدف':'هدف ساده'}</span>`;
  let h=`<article class="goalcard ${open?'is-open':''} ${minimized?'is-minimized':''}" data-goal-id="${esc(g.id)}">
    <div class="goalhead">
      <span class="ic sm drag-handle goal-drag-handle" data-id="${esc(g.id)}" title="برای جابه‌جایی با ماوس بکشید" aria-label="جابه‌جایی هدف ${esc(g.t)}">${IC.grip}</span>
      <div class="chk ${isComplete(g)?'on':''}" data-act="goalCheckAll" data-id="${esc(g.id)}" role="button" tabindex="0" aria-label="${isComplete(g)?'بازگشایی':'تکمیل'} هدف ${esc(g.t)}">${ic('check')}</div>
      <button type="button" class="chevbtn${open?' open':''}" data-act="goalCollapse" data-id="${esc(g.id)}" aria-expanded="${open?'true':'false'}" aria-label="${open?'جمع‌کردن جزئیات':'بازکردن جزئیات'} هدف ${esc(g.t)}">${ic('chevD')}</button>
      <div class="goal-title"><span class="gt">${esc(g.t)}</span><span class="goal-badges">${typeChip}${g.archived?'<span class="chip">آرشیو شده</span>':''}</span></div>
      ${headerMeta}
      <span class="goal-actions">
        <button type="button" class="iconbtn goal-minimize-btn" data-act="goalMinimize" data-id="${esc(g.id)}" title="${minimized?'بازگردانی هدف':'کوچک‌کردن هدف'}" aria-label="${minimized?'بازگردانی':'کوچک‌کردن'} هدف ${esc(g.t)}" aria-pressed="${minimized?'true':'false'}"><span class="ic">${minimized?IC.chevD:IC.chevU}</span></button>
        <button type="button" class="iconbtn" data-act="goalArchive" data-id="${esc(g.id)}" title="${g.archived?'بازگردانی از آرشیو':'آرشیو'}">${''}<span class="ic">${IC.archive}</span></button>
        <button type="button" class="iconbtn" data-act="goalEdit" data-id="${esc(g.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
        <button type="button" class="iconbtn" data-act="delGoal" data-id="${esc(g.id)}" title="حذف"><span class="ic">${IC.trash}</span></button>
      </span>
    </div>`;
  if(!minimized){
    h+=meta;
    h+=`<div class="goal-progress"><div class="sec-h"><span class="hint num">${fa(doneC)} / ${fa(totC)}</span><span class="goal-percent num">${fa(pct)}٪</span></div><div class="pbar" role="progressbar" aria-label="پیشرفت هدف ${esc(g.t)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div>`;
    if(open){
      if(g.type==='ماهانه'){
        h+=`<div class="item goal-month-panel">
          <div style="flex:1"><div class="t">پیشرفت این ماه</div><div class="sub2 num">${fa(g.count||0)} از ${fa(g.target||1)} ${esc(g.unit||'')}${selectedWeeks.length?' · '+fa(selectedWeeks.length)+' هفته متصل':''}</div></div>
          <div class="chips"><button type="button" class="btn ghost sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="-1" aria-label="کاهش پیشرفت هدف">−۱</button><button type="button" class="btn sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="1" aria-label="افزایش پیشرفت هدف">＋۱</button></div>
        </div>`;
      }else{
        const subs=g.subs||[];
        h+=subs.map((s,si)=>{
          const dn=subDone(s);
          const key=g.id+':'+si;
          const subOpen=UI.openSubs.includes(key);
          let sh=`<div class="subrow">
            <div class="chk ${dn?'on':''}" data-act="subgoal" data-gid="${esc(g.id)}" data-i="${si}" role="button" tabindex="0" aria-label="${dn?'بازگشایی':'تکمیل'} مرحله ${esc(s.t)}">${ic('check')}</div>
            ${s.subs?`<button type="button" class="chevbtn${subOpen?' open':''}" data-act="subExpand" data-gid="${esc(g.id)}" data-i="${si}" aria-expanded="${subOpen?'true':'false'}" aria-label="${subOpen?'جمع‌کردن':'بازکردن'} زیرمرحله ${esc(s.t)}">${ic('chevD')}</button>`:''}
            <div style="flex:1;min-width:0">
              <span class="${dn?'done':''}">${esc(s.t)}</span>
              ${s.deadline&&!dn?(()=>{const dd=Math.round((parseISO(s.deadline)-parseISO(TODAY))/864e5);return `<span class="chip ${dd<=7?'urgent':'soon'}" style="margin-inline-start:6px">${fa(dd)} روز مونده · ${jd(s.deadline)}</span>`;})():''}
              ${dn&&s.date?`<span class="hint" style="margin-inline-start:8px">انجام شد · ${jd(s.date)}</span>`:''}
              ${s.subs?`<div class="hint num">${fa(s.subs.filter(x=>x.done).length)}/${fa(s.subs.length)} مرحله (${fa(s.subs.length?Math.round(s.subs.filter(x=>x.done).length/s.subs.length*100):0)}٪)</div>`:''}
            </div>
            <button type="button" class="iconbtn" data-act="delGSub" data-gid="${esc(g.id)}" data-i="${si}" title="حذف مرحله"><span class="ic">${IC.trash}</span></button>
          </div>`;
          if(s.subs&&subOpen){
            sh+=s.subs.map((st,sti)=>`<div class="subrow nested">
              <div class="chk ${st.done?'on':''}" data-act="subStep" data-gid="${esc(g.id)}" data-i="${si}" data-si="${sti}" role="button" tabindex="0" aria-label="${st.done?'بازگشایی':'تکمیل'} زیرمرحله ${esc(st.t)}">${ic('check')}</div>
              <span class="${st.done?'done':''}" style="flex:1">${esc(st.t)}</span>
              ${st.done&&st.date?`<span class="hint">انجام شد · ${jd(st.date)}</span>`:''}
              <button type="button" class="iconbtn" data-act="delGStep" data-gid="${esc(g.id)}" data-i="${si}" data-si="${sti}" title="حذف"><span class="ic">${IC.trash}</span></button>
            </div>`).join('');
            sh+=`<div class="quickrow2" style="margin-inline-start:22px">
              <input data-quickstep="${esc(g.id)}:${si}" placeholder="مرحله سریع...">
              <button type="button" class="btn ghost sm" data-act="quickStep" data-gid="${esc(g.id)}" data-i="${si}">＋</button>
              <button type="button" class="btn ghost sm" data-act="openStepSub" data-gid="${esc(g.id)}" data-i="${si}">کامل</button>
            </div>`;
          }
          return sh;
        }).join('');
        h+=`<div class="quickrow2 goal-sub-form">
          <input data-quickgoal="${esc(g.id)}" placeholder="${subs.length?'مرحله سریع...':'افزودن مرحله...'}">
          <button type="button" class="btn ghost sm" data-act="quickSub" data-gid="${esc(g.id)}">＋</button>
          <button type="button" class="btn ghost sm" data-act="openStep" data-gid="${esc(g.id)}">کامل</button>
        </div>`;
      }
      h+=`<form class="quickrow2 goal-quick-form" data-goal-quick-form="${esc(g.id)}">
        <input data-quick-task="${esc(g.id)}" placeholder="کار سریع برای امروز..." aria-label="کار سریع برای هدف ${esc(g.t)}">
        <button class="btn sm" type="submit">＋ کار سریع</button>
      </form>`;
    }
  }
  h+='</article>';
  return h;
}
function renderGoals(){
  $('#goalsHeadIcon').innerHTML=ic('target');
  if(!Array.isArray(UI.goalMinimized))UI.goalMinimized=[];
  if(!Array.isArray(S.goalOrder))S.goalOrder=[];
  if(!UI.openInit){
    UI.openInit=true;
    if(S.goals.length&&!UI.openGoals.length)UI.openGoals=[S.goals[0].id];
  }
  const types=['همه','بلندمدت','کوتاه‌مدت','ماهانه'];
  $('#goalTypeFilters').innerHTML=types.map(t=>{
    const n=t==='همه'?S.goals.filter(g=>!g.archived).length:S.goals.filter(g=>g.type===t&&!g.archived).length;
    return `<button type="button" class="fpill ${UI.goalType===t?'on':''}" data-act="goalTypeFilter" data-f="${esc(t)}">${t} <span class="num">${fa(n)}</span></button>`;
  }).join('');
  const st=$('#goalStatusSel');
  if(st&&document.activeElement!==st)st.value=UI.goalStatus||'فعال';
  let list=S.goals.filter(g=>{
    if(UI.goalType&&UI.goalType!=='همه'&&g.type!==UI.goalType)return false;
    const s=UI.goalStatus||'فعال';
    if(s==='فعال')return !g.archived&&!isComplete(g);
    if(s==='تموم شده')return !g.archived&&isComplete(g);
    if(s==='آرشیو شده')return !!g.archived;
    return true;
  });
  const dir=UI.goalSortDir||1;
  if(UI.goalSort==='manual'){
    const order=new Map(S.goalOrder.map((id,i)=>[id,i]));
    list.sort((a,b)=>(order.get(a.id)??9999)-(order.get(b.id)??9999));
  }else if(UI.goalSort==='progress')list.sort((a,b)=>dir*(goalPct(b)-goalPct(a)));
  else list.sort((a,b)=>{
    const da=a.deadline||'9999-12-31',db=b.deadline||'9999-12-31';
    return dir*(da<db?-1:da>db?1:0);
  });
  $('#goalsWrap').innerHTML=list.length?list.map(goalCard).join(''):'<div class="empty">هدفی در این فیلتر نیست</div>';
}
function reorderGoalsByOrder(ids){
  if(!Array.isArray(ids)||!ids.length)return false;
  const visible=new Set(ids),byId=new Map(S.goals.map(g=>[g.id,g]));
  if(ids.length!==visible.size||ids.some(id=>!byId.has(id)))return false;
  const positions=[];
  S.goals.forEach((g,i)=>{if(visible.has(g.id))positions.push(i);});
  if(positions.length!==ids.length)return false;
  positions.forEach((pos,i)=>{S.goals[pos]=byId.get(ids[i]);});
  S.goalOrder=S.goals.map(g=>g.id);
  UI.goalSort='manual';UI.goalSortDir=1;
  save();
  return true;
}
let GOALEDIT={id:null};
function openGoalModal(id){
  GOALEDIT.id=id||null;
  const g=id?S.goals.find(x=>x.id===id):null;
  $('#gmHead').textContent=g?'ویرایش هدف':'هدف جدید';
  $('#gmTitle').value=g?g.t:'';
  $('#gmDesc').value=g?(g.desc||''):'';
  $('#gmType').value=g?g.type:'بلندمدت';
  $('#gmCat').innerHTML=effCats().map(c=>`<option value="${esc(c.id)}" ${g&&g.cat===c.id?'selected':''}>${esc(c.n)}</option>`).join('');
  $('#gmLink').value=g?(g.link||''):'';
  $('#gmTarget').value=g?((g.type==='ماهانه'?(g.target||''):(g.targetText||''))):'';
  $('#gmStart').value=g?(g.start||''):'';
  $('#gmDeadline').value=g?(g.deadline||''):'';
  $('#goalModal').classList.add('open');
  setTimeout(()=>$('#gmTitle').focus(),60);
}
$('#goalModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('#gmTitle').value.trim();
  if(!title){toast('عنوان هدف رو بنویس');return;}
  const type=$('#gmType').value;
  const targetRaw=$('#gmTarget').value.trim();
  const data={
    t:title,desc:$('#gmDesc').value.trim(),type,cat:$('#gmCat').value,
    link:$('#gmLink').value.trim(),start:$('#gmStart').value||null,deadline:$('#gmDeadline').value||null,
  };
  if(type==='ماهانه'){
    data.target=Math.max(1,parseInt(targetRaw.replace(/[^\d]/g,''))||1);
    data.targetText='';
    if(!data.unit)data.unit='';
  }else{
    data.targetText=targetRaw;
  }
  if(GOALEDIT.id){
    const g=S.goals.find(x=>x.id===GOALEDIT.id);
    if(g){
      const wasMonthly=g.type==='ماهانه';
      Object.assign(g,data);
      if(type==='ماهانه'){if(g.count==null)g.count=0;if(!g.unit)g.unit='';}
      else if(wasMonthly&&!g.subs)g.subs=[];
      toast('هدف به‌روزرسانی شد');
    }
  }else{
    const g={id:'g'+Date.now(),archived:false,...data};
    if(type==='ماهانه'){g.count=0;if(!g.unit)g.unit='';}
    else g.subs=[];
    S.goals.push(g);
    if(!UI.openGoals.includes(g.id))UI.openGoals.push(g.id);
    toast('هدف اضافه شد');
  }
  closeModalById('goalModal');
  save();
});
let STEPCTX={gid:null,parentIdx:-1};
function openStepModal(gid,parentIdx){
  STEPCTX={gid,parentIdx:parentIdx==null?-1:parentIdx};
  $('#smTitle').value='';$('#smDesc').value='';$('#smDeadline').value='';$('#smLink').value='';
  $('#stepModal').classList.add('open');
  setTimeout(()=>$('#smTitle').focus(),60);
}
$('#stepModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#smTitle').value.trim();
  if(!t){toast('عنوان مرحله رو بنویس');return;}
  const g=S.goals.find(x=>x.id===STEPCTX.gid);
  if(!g)return;
  const step={t,desc:$('#smDesc').value.trim(),deadline:$('#smDeadline').value||null,link:$('#smLink').value.trim(),done:false};
  if(STEPCTX.parentIdx>=0){
    const p=g.subs[STEPCTX.parentIdx];
    if(p){if(!p.subs)p.subs=[];p.subs.push(step);}
  }else{
    if(!g.subs)g.subs=[];
    g.subs.push(step);
  }
  closeModalById('stepModal');
  toast('مرحله اضافه شد');
  save();
});
document.addEventListener('change',e=>{
  if(e.target.id==='goalStatusSel'){UI.goalStatus=e.target.value;renderGoals();}
});
document.addEventListener('submit',e=>{
  const form=e.target.closest&&e.target.closest('[data-goal-quick-form]');
  if(!form)return;
  e.preventDefault();
  const gid=form.dataset.goalQuickForm;
  const input=form.querySelector('[data-quick-task]');
  const title=input&&input.value.trim();
  if(!title){toast('متن کار سریع را بنویس');input&&input.focus();return;}
  const task=createGoalQuickTask(gid,title,TODAY);
  if(!task){toast('هدف موردنظر پیدا نشد');return;}
  input.value='';
  save();
  toast('کار سریع به امروز و کارهای فوری اضافه شد');
});

/* Mouse and touch drag reordering, using the same grip pattern as Today. */
(function(){
  let drag=null;
  function goalCleanup(){
    if(!drag)return;
    if(drag.clone&&drag.clone.parentNode)drag.clone.parentNode.removeChild(drag.clone);
    if(drag.ph&&drag.ph.parentNode)drag.ph.parentNode.removeChild(drag.ph);
    if(drag.row)drag.row.style.display='';
    drag=null;
  }
  document.addEventListener('pointerdown',e=>{
    const handle=e.target.closest&&e.target.closest('.goal-drag-handle');
    if(!handle)return;
    const row=handle.closest('.goalcard');
    const list=row&&row.parentNode;
    if(!row||!list||list.id!=='goalsWrap')return;
    e.preventDefault();
    const rect=row.getBoundingClientRect();
    const placeholder=document.createElement('div');
    placeholder.className='tk-placeholder goal-placeholder';
    placeholder.style.height=rect.height+'px';
    list.insertBefore(placeholder,row);
    const clone=row.cloneNode(true);
    clone.classList.add('tk-drag-clone','goal-drag-clone');
    clone.style.width=rect.width+'px';clone.style.left=rect.left+'px';clone.style.top=rect.top+'px';
    document.body.appendChild(clone);
    row.style.display='none';
    drag={row,ph:placeholder,clone,startY:e.clientY,top0:rect.top};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag)return;
    drag.clone.style.top=(drag.top0+e.clientY-drag.startY)+'px';
    let under=null;
    try{under=document.elementFromPoint(e.clientX,e.clientY);}catch(err){}
    const over=under&&under.closest?under.closest('.goalcard'):null;
    const list=drag.row.parentNode;
    if(over&&over!==drag.row&&list&&over.parentElement===list&&over.id!=='goalsWrap'){
      const rect=over.getBoundingClientRect();
      if(e.clientY<rect.top+rect.height/2)list.insertBefore(drag.ph,over);else list.insertBefore(drag.ph,over.nextSibling);
    }
  });
  function goalCommit(){
    if(!drag)return;
    const row=drag.row,placeholder=drag.ph,list=row.parentNode;
    if(list&&placeholder.parentNode===list)list.insertBefore(row,placeholder);
    const ids=list?[...list.querySelectorAll(':scope > .goalcard')].map(x=>x.dataset.goalId):[];
    goalCleanup();
    if(ids.length)reorderGoalsByOrder(ids);
  }
  document.addEventListener('pointerup',goalCommit);
  document.addEventListener('pointercancel',goalCommit);
})();

/* ── عادت‌ها (تکرار روزانه/هفتگی/ماهانه + هدف ماهانه + مودال عادت جدید) ── */
