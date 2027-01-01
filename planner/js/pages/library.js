/* E7 extraction (verbatim move from inline script; behavior unchanged) */
const dmin=(a,b)=>a<b?a:b;
let LMEDIT={id:null,rate:0};
function libTypeIcon(t){return (t||'').includes('پادکست')?'headphones':(t||'').includes('فیلم')?'clapper':'bookOpen';}
function libNormStatus(s){return s==='می‌خوام'?'می‌خوام ببینم/بخونم':(s||'می‌خوام ببینم/بخونم');}
function renderLibrary(){
  $('#libHeadIcon').innerHTML=ic('book');
  const types=['همه','کتاب','پادکست','فیلم'];
  $('#libTypeFilters').innerHTML=types.map(t=>`<button type="button" class="fpill ${UI.libType===t?'on':''}" data-act="libTypeFilter" data-f="${esc(t)}">${t==='همه'?'همه':ic(libTypeIcon(t),'sm')+' '+t} <span class="num">${fa(t==='همه'?S.library.length:S.library.filter(l=>(l.type||'').includes(t)).length)}</span></button>`).join('');
  const doneBooks=S.library.filter(l=>(l.type||'').includes('کتاب')&&libNormStatus(l.status)==='تمام شد').length;
  const reading=S.library.filter(l=>libNormStatus(l.status)==='در حال انجام').length;
  $('#libStatsLine').textContent='امسال '+fa(doneBooks)+' کتاب · الان می‌خونی '+fa(reading);
  const query=(UI.libSearch||'').trim().toLowerCase();
  const list=(UI.libType==='همه'?S.library:S.library.filter(l=>(l.type||'').includes(UI.libType))).filter(l=>!query||[l.t,l.creator,l.note,l.type,l.status,...(l.episodes||[]).map(e=>e.t)].join(' ').toLowerCase().includes(query));
  $('#libList').innerHTML=list.length?list.map(l=>{
    const eps=l.episodes||[];
    const epDone=eps.filter(e=>e.done).length;
    const st=libNormStatus(l.status);
    const prog=l.total?Math.min(100,Math.round((l.cur||0)/l.total*100)):0;
    return `<div class="libitem">
      <div class="sec-h">
        <span class="libico">${symIcon(libTypeIcon(l.type))}</span>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700">${esc(l.t)}</div>
          ${l.creator?`<div class="hint">${esc(l.creator)}</div>`:''}
        </div>
        <span class="chips" style="margin:0">
          <button type="button" class="iconbtn" data-act="libEdit" data-id="${esc(l.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
          <button type="button" class="iconbtn" data-act="delLib" data-id="${esc(l.id)}" title="حذف"><span class="ic">${IC.trash}</span></button>
        </span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px">
        <span class="chip cat">${esc(l.type)}</span>
        <select data-act-ch="libStatus2" data-id="${esc(l.id)}" style="padding:3px 8px;font-size:12px">${['می‌خوام ببینم/بخونم','در حال انجام','تمام شد'].map(s=>`<option ${st===s?'selected':''}>${esc(s)}</option>`).join('')}</select>
        ${l.rating?starSummary(l.rating,'امتیاز '+l.t,'برای تغییر امتیاز، مورد را ویرایش کنید'):''}
        ${l.total?`<span class="chip num">${(l.type||'').includes('پادکست')?'قسمت':(l.type||'').includes('فیلم')?'دقیقه‌ی':'صفحه‌ی'} ${fa(l.cur||0)} از ${fa(l.total)}</span>`:''}
        ${eps.length?`<span class="chip num">${fa(epDone)}/${fa(eps.length)} قسمت</span>`:''}
        ${l.fin?`<span class="chip num">${ic('flag','sm')} اتمام: ${jd(l.fin)}</span>`:''}
      </div>
      ${l.total?`<div class="pbar" style="margin-top:8px"><i style="width:${prog}%"></i></div>`:''}
      ${l.note?`<div class="hint" style="margin-top:6px">${esc(l.note)}</div>`:''}
      ${eps.length?`<div style="margin-top:8px">${eps.map((e,ei)=>`<div class="subgoal" style="padding:5px 2px"><span class="chk ${e.done?'on':''}" data-act="libEpToggle" data-id="${esc(l.id)}" data-i="${ei}" role="button" tabindex="0" aria-label="${esc((e.done?'بازگرداندن':'ثبت انجام')+' قسمت '+e.t)}" aria-pressed="${e.done?'true':'false'}">${ic('check')}</span><span class="${e.done?'done':''}" style="flex:1">${e.t}</span><button type="button" class="del" data-act="libEpDel" data-id="${esc(l.id)}" data-i="${ei}" aria-label="حذف قسمت ${esc(e.t)}">${ic('x','sm')}</button></div>`).join('')}</div>`:''}
      ${((l.type||'').includes('پادکست')||(l.type||'').includes('فیلم'))?`<button type="button" class="btn ghost sm" data-act="libEpAdd" data-id="${esc(l.id)}" style="width:100%;margin-top:8px;border-style:dashed">＋ افزودن قسمت‌ها</button>`:''}
    </div>`;
  }).join(''):'<div class="empty">موردی در این فیلتر نیست — با «افزودن» اضافه کن</div>';
}
function renderLmStars(){
  const rate=Math.max(0,Math.min(5,Number(LMEDIT.rate)||0));
  $('#lmStars').innerHTML=Array.from({length:5},(_,i)=>`<button type="button" class="lm-star ${i<rate?'on':''}" data-act="lmStar" data-i="${i+1}" aria-label="امتیاز ${fa(i+1)} از ۵" aria-pressed="${i<rate}" title="ثبت امتیاز ${fa(i+1)} از ۵">${ic('star')}</button>`).join('')+(rate?`<button type="button" class="lm-star-clear" data-act="lmStar" data-i="0" aria-label="پاک کردن امتیاز">پاک کن</button>`:'');
}
function openLibModal(id){
  LMEDIT.id=id||null;
  const l=id?S.library.find(x=>x.id===id):null;
  $('#lmHead').textContent=l?'ویرایش':'افزودن به کتابخانه';
  $('#lmType').value=l?((l.type||'کتاب').replace(/[^\u0600-\u06FF]/g,'').trim()||'کتاب'):'کتاب';
  $('#lmTitle').value=l?l.t:'';
  $('#lmCreator').value=l?(l.creator||''):'';
  $('#lmStatus').value=l?libNormStatus(l.status):'می‌خوام ببینم/بخونم';
  $('#lmTotal').value=l?(l.total||''):'';
  $('#lmCur').value=l?(l.cur||''):'';
  $('#lmFin').value=l?(l.fin||''):'';
  LMEDIT.rate=l?(l.rating||0):0;
  $('#lmNote').value=l?(l.note||''):'';
  renderLmStars();
  libFieldLabels();
  $('#libModal').classList.add('open');
  setTimeout(()=>$('#lmTitle').focus(),60);
}
$('#libModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#lmTitle').value.trim();
  if(!t){toast('عنوان رو بنویس');return;}
  const data={
    t,type:$('#lmType').value,creator:$('#lmCreator').value.trim(),
    status:$('#lmStatus').value,total:parseInt($('#lmTotal').value)||null,
    cur:parseInt($('#lmCur').value)||0,fin:$('#lmFin').value||null,rating:LMEDIT.rate,note:$('#lmNote').value.trim(),
  };
  if(LMEDIT.id){
    const l=S.library.find(x=>x.id===LMEDIT.id);
    if(l){Object.assign(l,data);toast('به‌روزرسانی شد');}
  }else{
    S.library.unshift({id:'l'+Date.now(),episodes:[],...data});
    toast('به کتابخانه اضافه شد');
  }
  closeModalById('libModal');
  save();
});
document.addEventListener('change',e=>{
  const sel=e.target.closest('[data-act-ch="libStatus2"]');
  if(!sel)return;
  const l=S.library.find(x=>x.id===sel.dataset.id);
  if(l){l.status=sel.value;if(sel.value==='تمام شد'&&!l.fin)l.fin=TODAY;save();}
});

function libFieldLabels(){
  const tEl=$('#lmType');if(!tEl)return;const t=tEl.value||'';
  const lt=$('#lmTotalLbl'),lc=$('#lmCurLbl'),it=$('#lmTotal'),ic=$('#lmCur');if(!lt)return;
  if(t.includes('پادکست')){lt.textContent='تعداد قسمت‌ها (اختیاری)';it.placeholder='مثلاً ۲۴';lc.textContent='قسمت فعلی (اختیاری)';ic.placeholder='مثلاً ۳';}
  else if(t.includes('فیلم')){lt.textContent='مدت فیلم (دقیقه) (اختیاری)';it.placeholder='مثلاً ۱۱۰';lc.textContent='دقیقه‌ی فعلی (اختیاری)';ic.placeholder='مثلاً ۴۵';}
  else{lt.textContent='کل صفحه‌ها (اختیاری)';it.placeholder='مثلاً ۳۲۰';lc.textContent='الان صفحه‌ی چندم (اختیاری)';ic.placeholder='مثلاً ۱۱۰';}
}
document.addEventListener('change',e=>{if(e.target.id==='lmType')libFieldLabels();});
$('#libSearch').addEventListener('input',e=>{UI.libSearch=e.target.value;renderLibrary();});

/* ── نقشه راه ── */
