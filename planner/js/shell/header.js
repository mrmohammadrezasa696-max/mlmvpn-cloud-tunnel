/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function renderHeader(){
  const L=lvl();
  const a=$('#lvlPill');if(a)a.textContent='سطح '+fa(L.n);
  const b=$('#xpPill');if(b)b.textContent=faNum(totalXP())+' XP';
}
function doHeroSearch(q){
  q=(q||'').trim();
  const box=$('#heroResults');
  if(!q){box.classList.remove('show');box.innerHTML='';return;}
  const res=[];
  S.tasks.forEach(t=>{if(t.t.includes(q))res.push({title:t.t,tab:'today',label:'کار'});});
  S.goals.forEach(g=>{
    if(g.t.includes(q))res.push({title:g.t,tab:'goals',label:'هدف'});
    (g.subs||[]).forEach(s=>{if(s.t.includes(q))res.push({title:s.t,tab:'goals',label:'هدف'});});
  });
  S.reminders.forEach(r=>{if(r.t.includes(q))res.push({title:r.t,tab:'today',label:'یادم باشه'});});
  diaryEntries().forEach(e=>{if(e.tx&&e.tx.includes(q))res.push({title:e.tx.slice(0,60),tab:'journal',label:'دفترچه'});});
  S.library.forEach(l=>{if(l.t.includes(q))res.push({title:l.t,tab:'library',label:'کتابخانه'});});
  box.innerHTML=res.length?res.slice(0,8).map(r=>`<button data-act="gotoTab" data-id="${r.tab}">${r.label}: ${esc(r.title)}</button>`).join(''):'<button>چیزی پیدا نشد</button>';
  box.classList.add('show');
}

/* ── لیسنرهای مودال‌ها و ورودی‌های پویا ── */
$('#taskModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('#tmTitle').value.trim();
  if(!title){toast('عنوان کار رو بنویس');return;}
  const [cat,sub]=($('#tmCatSub').value||'study|').split('|');
  const priRaw=$('#tmPri').value;
  const pri=priRaw==='بدون اولویت'?'':priRaw;
  let rep=$('#tmRep').value;
  if($('#tmWeeklyChk').checked)rep='هفتگی';
  const min=Math.max(5,+$('#tmMin').value||60);
  const xpVal=$('#tmXp').value===''?null:+$('#tmXp').value;
  const data={
    t:title,desc:$('#tmDesc').value.trim(),cat,sub:sub||'',pri,min,
    xp:xpVal!==null&&!isNaN(xpVal)?xpVal:Math.round(min/8)+(pri==='مهم'?8:pri==='متوسط'?4:0),
    rep,link:$('#tmLink').value.trim(),
    alertTime:$('#tmTimeWrap').style.display!=='none'?$('#tmTime').value:'',
  };
  if(TASKEDIT.id){
    const t=S.tasks.find(x=>x.id===TASKEDIT.id);
    if(t){
      Object.assign(t,data);
      if(rep==='موقت'&&!t.date)t.date=SEL;
      if(rep==='هفتگی'&&t.day===undefined)t.day=wIdxOf(SEL);
      toast('کار به‌روزرسانی شد');
    }
  }else{
    const nt={id:'t'+Date.now(),done:false,...data};
    if(rep==='موقت')nt.date=SEL;
    if(rep==='هفتگی')nt.day=wIdxOf(SEL);
    S.tasks.push(nt);
    toast('کار اضافه شد');
  }
  closeModalById('taskModal');
  save();
});
$('#alertModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#amText').value.trim();
  if(!t){toast('متن یادآور رو بنویس');return;}
  if(!S.alerts)S.alerts=[];
  S.alerts.push({id:'a'+Date.now(),t,time:$('#amTime').value||'--:--',rep:$('#amRep').value,date:$('#amDate').value||SEL});
  $('#amText').value='';
  closeModalById('alertModal');
  toast('یادآور ثبت شد');
  save();
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.classList&&el.classList.contains('tkTime')){
    const t=S.tasks.find(x=>x.id===el.dataset.id);
    if(t){t[el.dataset.f]=el.value;save();}
    return;
  }
  if(el.id==='dayDateInput'&&el.value){SEL=el.value;renderAll();}
});
document.addEventListener('input',e=>{
  if(e.target.id==='diarySearch'){UI.diarySearch=e.target.value;renderDiary();}
  if(e.target.id==='heroSearch'){doHeroSearch(e.target.value);}
});
document.addEventListener('keydown',e=>{
  if(e.target.id==='quickTaskInput'&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('[data-act="quickAdd"]');if(b)b.click();}
  if(e.target.id==='heroSearch'&&e.key==='Enter'){e.preventDefault();doHeroSearch(e.target.value);}
  if(e.target.id==='tagInput'&&e.key==='Enter'){e.preventDefault();document.querySelector('[data-act="addTag"]').click();}
  if(e.key==='Escape'){['catModal','taskModal','alertModal','diaryDrawer'].forEach(closeModalById);}
});
['catModal','taskModal','alertModal','diaryDrawer'].forEach(mid=>{
  document.getElementById(mid).addEventListener('click',e=>{if(e.target===e.currentTarget)closeModalById(mid);});
});
const TOUR_STEPS=[
  {tab:'today',t:'امروزت اینجاست',x:'کارهای امروز، روتین‌ها و یادم‌باشه‌ها از همین‌جا مدیریت می‌شن. هر کاری رو تیک بزنی، ساعتش خودش توی آمار حساب می‌شه.'},
  {tab:'week',t:'هفته‌ات به‌جا',x:'کل هفته رو این‌جا می‌بینی؛ کلاسبندی، کار، ورزش و قرارها هر روز جدا. هر کاری رو تیک بزنی ساعتش خودش توی آمار حساب می‌شه.'},
  {tab:'goals',t:'هدف‌ها و ریزمرحله‌ها',x:'برای هر هدف، مرحله و زیرمرحله بساز و پیشرفتت رو درصد ببین؛ ددلاین‌ها هم توی امروز یادآوری می‌شن.'},
  {tab:'habits',t:'عادت‌ها و استریک',x:'عادت‌های روزانه‌ت رو تیک بزن و استریکت رو حفظ کن؛ آمار هفتگی و ماهانه‌ش خودکار حساب می‌شه.'},
  {tab:'finance',t:'مالی',x:'درآمد، خرج، حساب‌ها و قرض‌ها؛ همه‌ی پولت این‌جاست و نمودار روندش هم خودکار کشیده می‌شه.'},
  {tab:'stats',t:'آمار ساعت‌ها',x:'ببین ساعت‌هات کجا می‌رن؛ بر اساس هر دسته، هر هفته و کل سال، با هیتمپ رنگی هر روز.'},
];
function startTour(){UI.tourStep=0;showTour();}
function showTour(){
  const i=UI.tourStep||0;
  const st=TOUR_STEPS[i];
  if(!st){endTour();return;}
  CUR=st.tab;
  const tt=$('#tourTitle');if(tt)tt.textContent=st.t;
  const tx=$('#tourText');if(tx)tx.textContent=st.x;
  const dt=$('#tourDots');if(dt)dt.innerHTML=TOUR_STEPS.map((_,k)=>`<span style="width:7px;height:7px;border-radius:50%;display:inline-block;background:${k===i?'#6ea8dd':'#3a5578'}"></span>`).join('');
  const nx=$('#tourNext');if(nx)nx.textContent=i===TOUR_STEPS.length-1?'تمومه ✓':'بعدی';
  const card=$('#tourCard');if(card)card.style.display='block';
  renderAll();
}
function endTour(){
  const c=$('#tourCard');if(c)c.style.display='none';
  try{localStorage.setItem('yasi-tour-done','1');}catch(e){}
}
setTimeout(()=>{try{if(!localStorage.getItem('yasi-tour-done'))startTour();}catch(e){}},700);
/* مدل کارت‌های عادت‌ها */
