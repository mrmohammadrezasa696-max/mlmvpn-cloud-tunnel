/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function renderRoad(){
  $('#roadHeadIcon').innerHTML=ic('flag');
  if(!UI.roadOpen)UI.roadOpen=S.roadmap.map((_,i)=>i);
  $('#roadWrap').innerHTML=S.roadmap.map((ph,pi)=>{
    const items=ph.items||[];
    const done=items.filter(i=>i.done).length;
    const pct=items.length?Math.round(done/items.length*100):0;
    const open=UI.roadOpen.includes(pi);
    return `<div class="phase2">
      <div class="sec-h">
        <span class="ic sm" style="color:var(--muted)">${IC.grip||'⋮⋮'}</span>
        <span style="font-weight:700">${esc(ph.t)}</span>
        ${ph.range?`<span class="chip num">${esc(ph.range)}</span>`:''}
        <span class="hint num" style="margin:0">${fa(done)}/${fa(items.length)} · ${fa(pct)}٪</span>
        <span style="margin-inline-start:auto;display:flex;gap:6px">
          <button class="iconbtn" data-act="phaseEdit" data-i="${pi}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
          <button class="iconbtn" data-act="delPhase" data-i="${pi}" title="حذف"><span class="ic">${IC.trash}</span></button>
          <button class="chevbtn" data-act="roadCollapse" data-i="${pi}">${open?ic('chevD'):ic('chevL')}</button>
        </span>
      </div>
      ${ph.desc?`<div class="hint" style="margin:4px 0">${esc(ph.desc)}</div>`:''}
      <div class="pbar" style="margin:6px 0 8px"><i style="width:${pct}%"></i></div>
      ${open?items.map((it,ii)=>`<div class="subgoal" data-act="roadItem" data-p="${pi}" data-i="${ii}"><span class="chk ${it.done?'on':''}">${ic('check')}</span><span class="${it.done?'done':''}">${esc(it.t)}</span><button class="del" data-act="delRoadItem" data-p="${pi}" data-i="${ii}" style="margin-inline-start:auto">${ic('x','sm')}</button></div>`).join(''):''}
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
