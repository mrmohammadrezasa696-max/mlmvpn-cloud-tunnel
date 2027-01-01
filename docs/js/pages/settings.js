/* E7 extraction (verbatim move from inline script; behavior unchanged) */
/* ── تنظیمات + تم‌ها + همه‌ی تب‌ها + تور راهنما + FAQ + حذف تب فلش‌کارت ── */
function effCats(){
  const ovs=S.catOverrides||{};
  const cats=BASE_CATS.map(c=>{
    const ov=ovs[c.id]||{};
    return{...c,n:ov.n||c.n,c:ov.c||c.c,icon:ov.icon||c.icon||'',subs:[...c.subs,...((S.subsExtra||{})[c.id]||[])].filter(s=>!(((S.deletedSubs||{})[c.id])||[]).includes(s))};
  }).filter(c=>!(S.deletedCats||[]).includes(c.id));
  (S.catsExtra||[]).forEach(c=>{
    const ov=ovs[c.id]||{};
    cats.push({id:c.id,n:ov.n||c.n,c:ov.c||c.c,icon:ov.icon||c.icon||'',subs:[...((S.subsExtra||{})[c.id]||[])].filter(s=>!(((S.deletedSubs||{})[c.id])||[]).includes(s))});
  });
  return cats;
}
const CAT_COLORS=['#a97c50','#4c9ee0','#7a6ff0','#3ba770','#e8a13c','#e0526e','#67b7a5','#d65d9e','#8a7f8d','#f0b429'];
const CAT_ICONS=[
  {n:'school',k:'gradCap'},{n:'briefcase',k:'briefcase'},{n:'language',k:'message'},{n:'sport',k:'activity'},
  {n:'book',k:'bookOpen'},{n:'home',k:'home'},{n:'heart',k:'heart'},{n:'star',k:'star'},
  {n:'music',k:'music'},{n:'food',k:'utensils'},{n:'travel',k:'plane'},{n:'money',k:'coins'},
  {n:'health',k:'pill'},{n:'code',k:'laptop'},{n:'art',k:'palette'},{n:'game',k:'gamepad'},
  {n:'car',k:'car'},{n:'gift',k:'gift'},{n:'bulb',k:'bulb'},{n:'target',k:'target'},
  {n:'calendar',k:'calDays'},{n:'clock',k:'clock'},{n:'leaf',k:'leaf'},{n:'flame',k:'flame'},
];
function ensureSubsExtra(cid){if(!S.subsExtra)S.subsExtra={};if(!S.subsExtra[cid])S.subsExtra[cid]=[];}
function removeSubEverywhere(cid,sub){
  ensureSubsExtra(cid);
  S.subsExtra[cid]=S.subsExtra[cid].filter(x=>x!==sub);
  const base=BASE_CATS.find(c=>c.id===cid);
  if(base&&base.subs.includes(sub)){
    if(!S.deletedSubs)S.deletedSubs={};
    if(!S.deletedSubs[cid])S.deletedSubs[cid]=[];
    if(!S.deletedSubs[cid].includes(sub))S.deletedSubs[cid].push(sub);
  }
}
function addSubTo(cid,sub){
  ensureSubsExtra(cid);
  if(S.deletedSubs&&S.deletedSubs[cid])S.deletedSubs[cid]=S.deletedSubs[cid].filter(x=>x!==sub);
  if(!S.subsExtra[cid].includes(sub))S.subsExtra[cid].push(sub);
}
function remapCatId(oldId,newId){
  (S.catsExtra||[]).forEach(c=>{if(c.id===oldId)c.id=newId;});
  S.tasks.forEach(t=>{if(t.cat===oldId)t.cat=newId;});
  S.goals.forEach(g=>{if(g.cat===oldId)g.cat=newId;});
  if(S.subsExtra&&S.subsExtra[oldId]){S.subsExtra[newId]=S.subsExtra[oldId];delete S.subsExtra[oldId];}
  if(S.deletedSubs&&S.deletedSubs[oldId]){S.deletedSubs[newId]=S.deletedSubs[oldId];delete S.deletedSubs[oldId];}
  if((S.catOverrides||{})[oldId]){S.catOverrides[newId]=S.catOverrides[oldId];delete S.catOverrides[oldId];}
  Object.values(S.log||{}).forEach(l=>{if(l.minutesByCat&&l.minutesByCat[oldId]!=null){l.minutesByCat[newId]=(l.minutesByCat[newId]||0)+l.minutesByCat[oldId];delete l.minutesByCat[oldId];}});
  Object.values(HIST_BASE).forEach(e=>{if(e.min&&e.min[oldId]!=null){e.min[newId]=(e.min[newId]||0)+e.min[oldId];delete e.min[oldId];}});
  if(S.streakCat===oldId)S.streakCat=newId;
}
function renderSettings(){
  const tw=$('#themeWrap');if(tw)tw.innerHTML=(typeof allThemes==='function'?allThemes():THEMES).map(t=>`<button type="button" class="themechip ${S.theme===t.id?'on':''}" data-act="theme" data-id="${esc(t.id)}"><span class="sw" style="background:linear-gradient(135deg,${t.c} 50%,${t.c2||t.c} 50%)"></span>${t.n}</button>`).join('');
  if(window.__ctRenderList)__ctRenderList();
  document.querySelectorAll('[data-act="setAppearance"]').forEach(b=>b.classList.toggle('sel',b.dataset.v===(S.appearance||'auto')));
  document.querySelectorAll('[data-act="setHabitModel"]').forEach(b=>b.classList.toggle('sel',b.dataset.v===((S.settings&&S.settings.habitModel)||'جدول ماه')));
  const wrap=$('#setCatsWrap');
  if(wrap){
    const iconBtns=(editAct,delAct,attrs)=>{const cid=(attrs.match(/data-id="([^"]+)"/)||[])[1]||'';const on=!S.chartCats||S.chartCats.includes(cid);return `<span class="chips" style="margin:0">
      <button type="button" class="iconbtn ${on?'charton':''}" data-act="setCatChart" data-id="${cid}" title="نمایش نمودار ساعت در آمار و داشبورد">${ic('chart')}</button>
      <button type="button" class="iconbtn" data-act="${editAct}" ${attrs} title="ویرایش"><span class="ic">${IC.edit}</span></button>
      <button type="button" class="iconbtn catdelbtn" data-act="${delAct}" ${attrs} title="حذف"><span class="ic">${IC.trash}</span></button>
    </span>`;};
    let html='';
    effCats().forEach(c=>{
      html+=`<div class="setcatrow">
        <span class="ic sm" style="color:var(--muted)">⠿</span>
        <span style="width:15px;height:15px;border-radius:5px;background:${cssColor(c.c)};flex:none"></span>
        <div style="flex:1;min-width:0"><div style="font-weight:600">${c.icon?symIcon(c.icon):''}${esc(c.n)} ${c.subs.length?'<span class="chip" style="font-size:10px">گروه</span>':''} <span class="chip num" style="font-size:10px">${esc(c.id)}</span></div><div class="hint" style="font-size:11px">زیرمجموعه‌های ${esc(c.n)} · <span class="num">${fa(c.subs.length)}</span> مورد</div></div>
        ${iconBtns('setCatEdit','setCatDel','data-id="'+c.id+'"')}
      </div>`;
      c.subs.forEach(s=>{
        html+=`<div class="setcatrow" style="margin-inline-start:22px">
          <span class="ic sm" style="color:var(--muted)">⠿</span>
          <span style="width:12px;height:12px;border-radius:4px;background:${cssColor(c.c)};opacity:.55;flex:none"></span>
          <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13.5px">${esc(s)}</div><div class="hint" style="font-size:11px">زیرمجموعه‌ی ${esc(c.n)}</div></div>
          <span class="chips" style="margin:0">
            <button type="button" class="iconbtn" data-act="setSubEdit" data-c="${esc(c.id)}" data-s="${esc(s)}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
            <button type="button" class="iconbtn catdelbtn" data-act="delSub" data-c="${esc(c.id)}" data-s="${esc(s)}" title="حذف"><span class="ic">${IC.trash}</span></button>
          </span>
        </div>`;
      });
    });
    wrap.innerHTML=html||'<div class="empty">دسته‌ای نیست</div>';
  }
  const ss=$('#streakCatSel');
  if(ss&&document.activeElement!==ss){ss.innerHTML=effCats().map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');ss.value=S.streakCat||'study';}
  const nd=$('#ntDeadline');if(nd&&document.activeElement!==nd)nd.checked=!!S.settings.deadlineRemind;
  const nh=$('#ntHour');if(nh&&!nh.options.length){for(let i=0;i<24;i++){const o=document.createElement('option');o.value=i;o.textContent=fa(String(i).padStart(2,'0'));nh.appendChild(o);}}if(nh&&document.activeElement!==nh)nh.value=S.settings.hour;
  const nm=$('#ntMin');if(nm&&!nm.options.length){for(let i=0;i<60;i++){const o=document.createElement('option');o.value=i;o.textContent=fa(String(i).padStart(2,'0'));nm.appendChild(o);}}if(nm&&document.activeElement!==nm)nm.value=S.settings.min;
  const xm=$('#xpModeSel');if(xm&&document.activeElement!==xm)xm.value=['item','simple','full'].includes(S.settings.xpMode)?S.settings.xpMode:'item';
  const bs=$('#backupState');if(bs)bs.textContent=S.backupAt?('آخرین پشتیبان: '+jd(S.backupAt)):'هنوز بکاپی نگرفتی';
  if(typeof renderIdentitySettings==='function')renderIdentitySettings();
  if(typeof renderLayoutSettings==='function')renderLayoutSettings();
}
/* FAQ */
/* مودال دسته‌بندی تنظیمات */
let CMEDIT={kind:'new',id:null,cat:null,sub:null,color:'#3ba770',icon:'gradCap'};
function renderCmColors(){
  $('#cmColors').innerHTML=CAT_COLORS.map(k=>`<button type="button" class="sw ${CMEDIT.color===k?'sel':''}" data-act="cmColorPick" data-c="${esc(k)}" aria-label="انتخاب رنگ ${esc(k)}" aria-pressed="${CMEDIT.color===k}" style="background:${k}"></button>`).join('');
  const hx=$('#cmHex');if(hx)hx.value=CMEDIT.color;
  const pk=$('#cmColorPick');if(pk)pk.value=CMEDIT.color;
}
function renderCmIcons(){
  $('#cmIcons').innerHTML=CAT_ICONS.map(o=>`<button type="button" class="${CMEDIT.icon===o.k?'sel':''}" data-act="cmIconPick" data-ic="${esc(o.k)}" title="${esc(o.n)}">${symIcon(o.k)}</button>`).join('');
  const nm=$('#cmIconName');if(nm)nm.value=(CAT_ICONS.find(o=>o.k===CMEDIT.icon)||{}).n||'';
}
function openCatModalEdit(ctx){
  CMEDIT={kind:ctx.kind,id:ctx.id||null,cat:ctx.cat||null,sub:ctx.sub||null,color:'#3ba770',icon:'gradCap'};
  let title='دسته‌بندی جدید',name='',slug='',parentSel='';
  if(ctx.kind==='cat'){
    const c=effCats().find(x=>x.id===ctx.id);
    if(!c)return;
    title='ویرایش دسته';name=c.n;slug=c.id;CMEDIT.color=c.c;CMEDIT.icon=iconKeyOf(c.icon)||'gradCap';
  }
  if(ctx.kind==='sub'){
    const pc=effCats().find(x=>x.id===ctx.cat);
    title='ویرایش دسته';name=ctx.sub;parentSel=ctx.cat;
    CMEDIT.color=pc?pc.c:'#3ba770';
  }
  $('#cmHead').textContent=title;
  $('#cmName').value=name;
  $('#cmSlug').value=slug;
  $('#cmParent').innerHTML='<option value="">— بدون والد (ندارم) —</option>'+effCats().map(c=>`<option value="${esc(c.id)}" ${parentSel===c.id?'selected':''}>${esc(c.n)}</option>`).join('');
  if(ctx.kind==='cat')$('#cmParent').value='';
  renderCmColors();
  renderCmIcons();
  $('#catSetModal').classList.add('open');
  setTimeout(()=>$('#cmName').focus(),60);
}
$('#catSetModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#cmName').value.trim();
  if(!name){toast('نام دسته رو بنویس');return;}
  const parent=$('#cmParent').value||null;
  const slugRaw=($('#cmSlug').value.trim()||'').replace(/[^a-zA-Z0-9_-]/g,'');
  if(!S.catOverrides)S.catOverrides={};
  if(CMEDIT.kind==='new'){
    if(parent){
      addSubTo(parent,name);
      toast('زیرمجموعه اضافه شد');
    }else{
      const id=slugRaw||('c'+Date.now());
      if(effCats().some(c=>c.id===id)){toast('این شناسه (انگلیسی) قبلاً استفاده شده');return;}
      if(!S.catsExtra)S.catsExtra=[];
      S.catsExtra.push({id,n:name,c:CMEDIT.color,icon:CMEDIT.icon});
      toast('دسته جدید اضافه شد');
    }
  }else if(CMEDIT.kind==='cat'){
    const id=CMEDIT.id;
    if(parent&&parent!==id){toast('دسته‌ی اصلی نمی‌تونه زیرمجموعه‌ی دسته‌ی دیگه بشه');return;}
    S.catOverrides[id]={n:name,c:CMEDIT.color,icon:CMEDIT.icon};
    const custom=(S.catsExtra||[]).find(c=>c.id===id);
    if(custom&&slugRaw&&slugRaw!==id&&!effCats().some(c=>c.id===slugRaw)){
      remapCatId(id,slugRaw);
    }
    toast('دسته به‌روزرسانی شد');
  }else if(CMEDIT.kind==='sub'){
    const target=parent||CMEDIT.cat;
    removeSubEverywhere(CMEDIT.cat,CMEDIT.sub);
    addSubTo(target,name);
    toast('زیرمجموعه به‌روزرسانی شد');
  }
  closeModalById('catSetModal');
  save();
});
document.addEventListener('input',e=>{
  if(e.target.id==='cmColorPick'){CMEDIT.color=e.target.value;renderCmColors();}
  if(e.target.id==='cmIconName'){
    const f=CAT_ICONS.find(o=>o.n===e.target.value.trim());
    if(f){CMEDIT.icon=f.k;renderCmIcons();}
  }
  if(e.target.id==='allTabsSearch'){UI.allTabsQ=e.target.value;renderAllTabsGrid();}
});
document.addEventListener('change',e=>{
  if(e.target.id==='cmHex'){
    const v=e.target.value.trim();
    if(/^#[0-9a-fA-F]{6}$/.test(v)){CMEDIT.color=v;renderCmColors();}
  }
});
/* تم‌ها */

/* E6: custom theme builder controller */
(function(){
  var editId=null;
  function val(id){var el=document.getElementById(id);return el?el.value:'';}
  function readPal(){return {bg:val('ctBg'),card:val('ctCard'),ink:val('ctInk'),muted:val('ctMuted'),line:val('ctLine'),accent:val('ctAccent'),accent2:val('ctAccent2'),soft:val('ctSoft')};}
  function warn(){
    var w=document.getElementById('ctWarn'); if(!w)return;
    var p=readPal(),msgs=[];
    if(ctRatio(p.ink,p.card)<4.5)msgs.push('کنتراست متن اصلی روی کارت کمتر از ۴٫۵ است');
    if(ctRatio(p.muted,p.card)<4.5)msgs.push('کنتراست متن فرعی روی کارت کمتر از ۴٫۵ است');
    if(ctRatio(ctAccentInk(p.accent,p.ink),p.accent)<4.5)msgs.push('کنتراست متن روی دکمه‌ی اصلی کمتر از ۴٫۵ است');
    w.textContent=msgs.length?msgs.join(' · '):'';
  }
  document.addEventListener('input',function(e){if(e.target.id&&e.target.id.indexOf('ct')===0)warn();});
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest('[data-act]'); if(!el)return;
    var act=el.dataset.act; if(!act||act.indexOf('ct')!==0)return;
    if(act==='ctPreview'){applyThemeFor(null,ctCompletePal(readPal()));toast('پیش‌نمایش تم اعمال شد؛ برای لغو یک تم دیگر را انتخاب کن');}
    else if(act==='ctReset'){applyTheme();var w=document.getElementById('ctWarn');if(w)w.textContent='پیش‌نمایش لغو شد';}
    else if(act==='ctSave'){
      var p=ctCompletePal(readPal()),name=val('ctName').trim()||'تم شخصی';
      S.customThemes=S.customThemes||[];
      if(editId){var t=S.customThemes.find(function(x){return x.id===editId;});if(t){t.n=name;t.pal=p;t.c=p.accent;t.c2=p.accent2;}toast('تم به‌روزرسانی شد');}
      else{var nid='custom-'+Date.now().toString(36);S.customThemes.push({id:nid,n:name,c:p.accent,c2:p.accent2,pal:p});editId=null;toast('تم شخصی ذخیره و فعال شد');}
      S.theme=editId||nid;save();applyTheme();
    }
    else if(act==='ctUse'){S.theme=el.dataset.id;save();applyTheme();}
    else if(act==='ctEdit'){
      var t2=(S.customThemes||[]).find(function(x){return x.id===el.dataset.id;}); if(!t2)return; editId=t2.id;
      var set=function(id,v){var n=document.getElementById(id);if(n&&v)n.value=v;};
      set('ctName',t2.n);set('ctBg',t2.pal.bg);set('ctCard',t2.pal.card);set('ctInk',t2.pal.ink);set('ctMuted',t2.pal.muted);set('ctLine',t2.pal.line);set('ctAccent',t2.pal.accent);set('ctAccent2',t2.pal.accent2);set('ctSoft',t2.pal.soft);
      warn();toast('تم «'+t2.n+'» برای ویرایش بارگذاری شد');
    }
    else if(act==='ctDel'){
      var id=el.dataset.id;
      S.customThemes=(S.customThemes||[]).filter(function(x){return x.id!==id;});
      if(S.theme===id)S.theme='glass-aurora';
      if(editId===id)editId=null;
      save();applyTheme();toast('تم شخصی حذف شد');
    }
  });
})();

/* E9: font picker */
(function(){
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest('[data-act="setFont"]'); if(!el)return;
    S.font=el.dataset.v||'vazirmatn'; save(); applyFont();
    toast('فونت رابط کاربری تغییر کرد');
  });
})();
