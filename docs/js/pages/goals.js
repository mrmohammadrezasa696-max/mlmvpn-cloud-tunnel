/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function subDone(s){if(s.subs&&s.subs.length)return s.subs.every(subDone);return !!s.done;}
function setSubtreeDone(s,done){s.done=done;s.date=done?TODAY:null;if(s.subs)s.subs.forEach(x=>setSubtreeDone(x,done));}
function goalPct(g){
  if(g.type==='ماهانه')return g.target?Math.min(100,Math.round((g.count||0)/g.target*100)):0;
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
  const open=UI.openGoals.includes(g.id);
  const pct=goalPct(g);
  const doneC=goalDoneCount(g),totC=goalTotalCount(g);
  const typeChip=g.type==='بلندمدت'?'<span class="chip cat">بلندمدت</span>':g.type==='کوتاه‌مدت'?'<span class="chip ok">کوتاه‌مدت</span>':'<span class="chip" style="background:var(--soft);color:var(--ink);border:1px solid var(--accent)">ماهانه</span>';
  let metaParts=[];
  if(g.start)metaParts.push('شروع: '+jd(g.start));
  if(g.deadline){const days=Math.round((parseISO(g.deadline)-parseISO(TODAY))/864e5);metaParts.push((days>=0?fa(days)+' روز مونده':'گذشته')+' · '+jd(g.deadline));}
  if(g.cat)metaParts.push(esc(catOf(g.cat).n));
  if(g.targetText)metaParts.push(esc(g.targetText));
  const meta=metaParts.length?`<div class="goalmeta">${metaParts.join(' · ')}</div>`:'';
  let h=`<div class="goalcard" style="border:1px solid var(--line);border-radius:18px;padding:16px;background:var(--card)">
    <div class="goalhead">
      <span class="ic sm" style="color:var(--muted)">${IC.grip}</span>
      <div class="chk ${isComplete(g)?'on':''}" data-act="goalCheckAll" data-id="${esc(g.id)}">${ic('check')}</div>
      <button class="chevbtn${open?' open':''}" data-act="goalCollapse" data-id="${esc(g.id)}" aria-expanded="${open?'true':'false'}" aria-label="${open?'جمع‌کردن':'بازکردن'} هدف ${esc(g.t)}">${ic('chevD')}</button>
      <span style="font-weight:700;font-size:15px">${esc(g.t)}</span>
      ${typeChip}
      ${g.type==='ماهانه'?`<span class="hint num">${(g.start?jd(g.start):'')} ${g.deadline?'· '+jd(g.deadline):''}</span>`:`<span class="hint num">${(g.subs||[]).length?fa(totC)+' زیرهدف':'هدف ساده'}</span>`}
      ${g.archived?'<span class="chip">آرشیو شده</span>':''}
      <span style="margin-inline-start:auto;display:flex;gap:6px">
        <button class="iconbtn" data-act="goalArchive" data-id="${esc(g.id)}" title="${g.archived?'بازگردانی از آرشیو':'آرشیو'}">${''}<span class="ic">${IC.archive}</span></button>
        <button class="iconbtn" data-act="goalEdit" data-id="${esc(g.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
        <button class="iconbtn" data-act="delGoal" data-id="${esc(g.id)}" title="حذف"><span class="ic">${IC.trash}</span></button>
      </span>
    </div>
    ${meta}
    <div class="sec-h" style="margin-top:4px"><span class="hint num">${fa(doneC)} / ${fa(totC)}</span><span class="hint num" style="margin:0">${fa(pct)}٪</span></div>
    <div class="pbar" style="margin-top:4px"><i style="width:${pct}%"></i></div>`;
  if(open){
    if(g.type==='ماهانه'){
      h+=`<div class="item" style="margin-top:8px">
        <div style="flex:1"><div class="t">پیشرفت این ماه</div><div class="sub2 num">${fa(g.count||0)} از ${fa(g.target||1)} ${esc(g.unit||'')}</div></div>
        <div class="chips"><button class="btn ghost sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="-1">−۱</button><button class="btn sm" data-act="goalCount" data-id="${esc(g.id)}" data-delta="1">＋۱</button></div>
      </div>`;
    }else{
      const subs=g.subs||[];
      h+=subs.map((s,si)=>{
        const dn=subDone(s);
        const key=g.id+':'+si;
        const subOpen=UI.openSubs.includes(key);
        let sh=`<div class="subrow">
          <div class="chk ${dn?'on':''}" data-act="subgoal" data-gid="${esc(g.id)}" data-i="${si}">${ic('check')}</div>
          ${s.subs?`<button class="chevbtn${subOpen?' open':''}" data-act="subExpand" data-gid="${esc(g.id)}" data-i="${si}" aria-expanded="${subOpen?'true':'false'}" aria-label="${subOpen?'جمع‌کردن':'بازکردن'} زیرمرحله ${esc(s.t)}">${ic('chevD')}</button>`:''}
          <div style="flex:1;min-width:0">
            <span class="${dn?'done':''}">${esc(s.t)}</span>
            ${s.deadline&&!dn?(()=>{const dd=Math.round((parseISO(s.deadline)-parseISO(TODAY))/864e5);return `<span class="chip ${dd<=7?'urgent':'soon'}" style="margin-inline-start:6px">${fa(dd)} روز مونده · ${jd(s.deadline)}</span>`;})():''}
            ${dn&&s.date?`<span class="hint" style="margin-inline-start:8px">انجام شد · ${jd(s.date)}</span>`:''}
            ${s.subs?`<div class="hint num">${fa(s.subs.filter(x=>x.done).length)}/${fa(s.subs.length)} مرحله (${fa(s.subs.length?Math.round(s.subs.filter(x=>x.done).length/s.subs.length*100):0)}٪)</div>`:''}
          </div>
          <button class="iconbtn" data-act="delGSub" data-gid="${esc(g.id)}" data-i="${si}" title="حذف مرحله"><span class="ic">${IC.trash}</span></button>
        </div>`;
        if(s.subs&&subOpen){
          sh+=s.subs.map((st,sti)=>`<div class="subrow nested">
            <div class="chk ${st.done?'on':''}" data-act="subStep" data-gid="${esc(g.id)}" data-i="${si}" data-si="${sti}">${ic('check')}</div>
            <span class="${st.done?'done':''}" style="flex:1">${esc(st.t)}</span>
            ${st.done&&st.date?`<span class="hint">انجام شد · ${jd(st.date)}</span>`:''}
            <button class="iconbtn" data-act="delGStep" data-gid="${esc(g.id)}" data-i="${si}" data-si="${sti}" title="حذف"><span class="ic">${IC.trash}</span></button>
          </div>`).join('');
          sh+=`<div class="quickrow2" style="margin-inline-start:22px">
            <input data-quickstep="${esc(g.id)}:${si}" placeholder="مرحله سریع...">
            <button class="btn ghost sm" data-act="quickStep" data-gid="${esc(g.id)}" data-i="${si}">＋</button>
            <button class="btn ghost sm" data-act="openStepSub" data-gid="${esc(g.id)}" data-i="${si}">کامل</button>
          </div>`;
        }
        return sh;
      }).join('');
      h+=`<div class="quickrow2">
        <input data-quickgoal="${esc(g.id)}" placeholder="${subs.length?'مرحله سریع...':'افزودن مرحله...'}">
        <button class="btn ghost sm" data-act="quickSub" data-gid="${esc(g.id)}">＋</button>
        <button class="btn ghost sm" data-act="openStep" data-gid="${esc(g.id)}">کامل</button>
      </div>`;
    }
  }
  h+='</div>';
  return h;
}
function renderGoals(){
  $('#goalsHeadIcon').innerHTML=ic('target');
  if(!UI.openInit){
    UI.openInit=true;
    if(S.goals.length&&!UI.openGoals.length)UI.openGoals=[S.goals[0].id];
  }
  const types=['همه','بلندمدت','کوتاه‌مدت','ماهانه'];
  $('#goalTypeFilters').innerHTML=types.map(t=>{
    const n=t==='همه'?S.goals.filter(g=>!g.archived).length:S.goals.filter(g=>g.type===t&&!g.archived).length;
    return `<button class="fpill ${UI.goalType===t?'on':''}" data-act="goalTypeFilter" data-f="${esc(t)}">${t} <span class="num">${fa(n)}</span></button>`;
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
  if(UI.goalSort==='progress')list.sort((a,b)=>dir*(goalPct(b)-goalPct(a)));
  else list.sort((a,b)=>{
    const da=a.deadline||'9999-12-31',db=b.deadline||'9999-12-31';
    return dir*(da<db?-1:da>db?1:0);
  });
  $('#goalsWrap').innerHTML=list.length?list.map(goalCard).join(''):'<div class="empty">هدفی در این فیلتر نیست</div>';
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

/* ── عادت‌ها (تکرار روزانه/هفتگی/ماهانه + هدف ماهانه + مودال عادت جدید) ── */
