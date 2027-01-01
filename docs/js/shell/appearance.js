/* User-controlled appearance geometry. Planner records and theme palettes are
   deliberately untouched; all values live in S.settings.layout. */
function getLayoutPreferences(){
  const value=typeof S!=='undefined'&&S&&S.settings?S.settings.layout:null;
  return normalizeLayoutSettings(value);
}
function layoutNumber(value){return typeof fa==='function'?fa(String(value)):String(value);}
function layoutOutput(key,value){
  if(['fontScale','boxScale','controlScale'].includes(key))return layoutNumber(value)+'٪';
  if(!value)return 'پیش‌فرض';
  return layoutNumber(value)+' پیکسل';
}
function layoutSelectField(key,label,options,value){
  const id='layout-'+key,opts=options.slice(),dynamic=value&&!opts.some(([v])=>String(v)===String(value));
  if(dynamic)opts.push([value,layoutNumber(value)+' پیکسل']);
  return `<label class="layout-field" for="${id}"><span>${label}</span><select id="${id}" data-layout-setting="${key}">${opts.map(([v,l])=>`<option value="${v}" ${String(value)===String(v)?'selected':''} ${dynamic&&String(value)===String(v)?'data-layout-dynamic="true"':''}>${l}</option>`).join('')}</select></label>`;
}
function layoutRangeField(key,label,min,max,step,value){
  const id='layout-'+key;
  return `<label class="layout-field layout-field-range" for="${id}"><span>${label} <output data-layout-output="${key}" for="${id}">${layoutOutput(key,value)}</output></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-layout-setting="${key}"></label>`;
}
function layoutSettingsMarkup(p){
  const widths=[[0,'پیش‌فرض'],[80,'۸۰ پیکسل'],[96,'۹۶ پیکسل'],[112,'۱۱۲ پیکسل'],[128,'۱۲۸ پیکسل'],[144,'۱۴۴ پیکسل'],[160,'۱۶۰ پیکسل'],[192,'۱۹۲ پیکسل'],[224,'۲۲۴ پیکسل']];
  const heights=[[0,'پیش‌فرض'],[36,'۳۶ پیکسل'],[40,'۴۰ پیکسل'],[44,'۴۴ پیکسل'],[48,'۴۸ پیکسل'],[52,'۵۲ پیکسل'],[56,'۵۶ پیکسل'],[64,'۶۴ پیکسل'],[72,'۷۲ پیکسل']];
  const fonts=[[0,'پیش‌فرض'],[12,'۱۲ پیکسل'],[13,'۱۳ پیکسل'],[14,'۱۴ پیکسل'],[15,'۱۵ پیکسل'],[16,'۱۶ پیکسل'],[18,'۱۸ پیکسل'],[20,'۲۰ پیکسل']];
  return `<div class="layout-settings-head"><span class="hint">اندازه‌ها و چیدمان نوار ناوبری</span><button class="btn ghost sm" type="button" data-act="resetLayoutPreferences">بازنشانی ظاهر</button></div>
  <div class="layout-settings-grid">
    ${layoutRangeField('fontScale','اندازه متن رابط',90,120,1,p.fontScale)}
    ${layoutSelectField('tabFontSize','اندازه فونت تب‌ها',fonts,p.tabFontSize)}
    ${layoutSelectField('tabWidth','عرض تب / نوار جانبی',widths,p.tabWidth)}
    ${layoutSelectField('tabHeight','ارتفاع تب',heights,p.tabHeight)}
    ${layoutRangeField('boxScale','اندازه کادرها (فاصله داخلی)',85,125,1,p.boxScale)}
    ${layoutRangeField('controlScale','اندازه دکمه‌ها و فیلدها',90,125,1,p.controlScale)}
    ${layoutSelectField('orientation','جهت نوار تب',[['auto','خودکار'],['horizontal','افقی'],['vertical','عمودی']],p.orientation)}
    ${layoutSelectField('placement','محل نوار تب',[['auto','خودکار'],['top','بالا'],['bottom','پایین'],['left','چپ'],['right','راست']],p.placement)}
  </div>
  <div class="hint layout-settings-note">حالت خودکار همان چیدمان قبلی را نگه می‌دارد: دسکتاپ منوی جانبی و موبایل نوار پایین. محل دستی جهت مناسب را خودکار انتخاب می‌کند و منوی جانبی قدیمی را مخفی می‌کند تا ناوبری تکراری نشود. بازنشانی فقط تنظیمات ظاهر را برمی‌گرداند؛ اطلاعات شما حذف نمی‌شود. این مقادیر روی همین دستگاه ذخیره و همراه بکاپ JSON منتقل می‌شوند.</div>`;
}
function renderLayoutSettings(){
  const root=document.getElementById('layoutSettings');
  if(!root)return;
  const p=getLayoutPreferences();
  if(!root.querySelector('[data-layout-setting]'))root.innerHTML=layoutSettingsMarkup(p);
  root.querySelectorAll('[data-layout-setting]').forEach(el=>{
    const key=el.dataset.layoutSetting,current=String(p[key]);
    if(el.tagName==='SELECT'){
      el.querySelectorAll('option[data-layout-dynamic]').forEach(option=>{if(option.value!==current)option.remove();});
      if(current&&![...el.options].some(option=>option.value===current)){
        const option=document.createElement('option');option.value=current;option.textContent=layoutOutput(key,p[key]);option.dataset.layoutDynamic='true';el.appendChild(option);
      }
    }
    if(document.activeElement!==el)el.value=current;
    const out=root.querySelector('[data-layout-output="'+key+'"]');
    if(out)out.textContent=layoutOutput(key,p[key]);
  });
}
function setLayoutVar(name,value){document.body.style.setProperty(name,value);}
function clearLayoutVar(name){document.body.style.removeProperty(name);}
let layoutClearanceFrame=0;
function syncLayoutClearance(){
  const b=document.body,bar=document.getElementById('tabsBar');
  if(!b||!bar||b.dataset.layoutManual!=='true')return;
  const placement=b.dataset.layoutPlacement;
  if(placement!=='top'&&placement!=='bottom')return;
  const height=bar.getBoundingClientRect().height;
  if(height>0){
    /* The bar is fixed; its measured height is the reliable source for the
       header/search clearance, including font and control scaling. */
    setLayoutVar('--layout-top-clearance',Math.round(height+20)+'px');
    setLayoutVar('--layout-search-clearance',Math.round(height+30)+'px');
    setLayoutVar('--layout-bottom-clearance',Math.round(height+20)+'px');
  }
}
function scheduleLayoutClearance(){
  if(layoutClearanceFrame)return;
  const run=()=>{layoutClearanceFrame=0;syncLayoutClearance();};
  layoutClearanceFrame=window.requestAnimationFrame?window.requestAnimationFrame(run):setTimeout(run,0);
}
function applyLayoutPreferences(){
  if(typeof S==='undefined'||!S||!document.body)return;
  const p=getLayoutPreferences(),b=document.body;
  const desktop=window.innerWidth>=1024;
  const rtl=document.documentElement.dir==='rtl';
  let placement=p.placement;
  if(placement==='auto'){
    if(p.orientation==='horizontal')placement=desktop?'top':'bottom';
    else if(p.orientation==='vertical')placement=rtl?'right':'left';
  }
  const manual=placement!=='auto';
  const side=placement==='left'||placement==='right';
  const orientation=manual?(side?'vertical':'horizontal'):(p.orientation==='auto'?(desktop?'vertical':'horizontal'):p.orientation);
  b.dataset.layoutManual=manual?'true':'false';
  b.dataset.layoutPlacement=placement;
  b.dataset.layoutOrientation=orientation;
  b.dataset.layoutFont=p.fontScale===100?'default':'custom';
  b.dataset.layoutBox=p.boxScale===100?'default':'custom';
  b.dataset.layoutControl=p.controlScale===100?'default':'custom';
  b.dataset.tabFont=p.tabFontSize?'custom':'auto';
  b.dataset.tabWidth=p.tabWidth?'custom':'auto';
  b.dataset.tabHeight=p.tabHeight?'custom':'auto';

  const fontScale=p.fontScale/100;
  const fontTokens={
    '--fs-title':17,'--fs-display':23,'--fs-page':21,'--fs-section':17,
    '--fs-card':15,'--fs-body':14.5,'--fs-small':13,'--fs-caption':12,
    '--fs-micro':11,'--fs-numeric':19,'--fs-search':16,
  };
  const fontMinimums={'--fs-title':16,'--fs-display':20,'--fs-page':18,'--fs-section':16,'--fs-card':14,'--fs-body':13,'--fs-small':12,'--fs-caption':12,'--fs-micro':11,'--fs-numeric':18,'--fs-search':14};
  Object.entries(fontTokens).forEach(([name,base])=>{
    if(p.fontScale===100)clearLayoutVar(name);
    else setLayoutVar(name,Math.round(Math.max(fontMinimums[name],base*fontScale)*10)/10+'px');
  });

  const controlScale=p.controlScale/100;
  const controlTokens={
    '--ctrl-h-sm':Math.max(36,36*controlScale),
    '--ctrl-h-md':Math.max(36,40*controlScale),
    '--ctrl-h-lg':Math.max(40,44*controlScale),
    '--ctrl-h-filter':Math.max(36,38*controlScale),
    '--ctrl-icon-size':Math.max(36,40*controlScale),
    '--icon-xs':Math.max(12,14*controlScale),
    '--icon-sm':Math.max(14,16*controlScale),
    '--icon-md':Math.max(16,18*controlScale),
    '--icon-lg':Math.max(18,20*controlScale),
    '--icon-xl':Math.max(20,22*controlScale),
    '--icon-display':Math.max(22,24*controlScale),
  };
  Object.entries(controlTokens).forEach(([name,value])=>{
    if(p.controlScale===100)clearLayoutVar(name);
    else setLayoutVar(name,Math.round(value*10)/10+'px');
  });
  if(p.controlScale===100)clearLayoutVar('--layout-app-height');
  else setLayoutVar('--layout-app-height',Math.round(Math.max(64,84*controlScale))+'px');

  const boxScale=p.boxScale/100;
  if(p.boxScale===100){clearLayoutVar('--layout-box-desktop');clearLayoutVar('--layout-box-mobile');}
  else{
    setLayoutVar('--layout-box-desktop',Math.round(20*boxScale*10)/10+'px');
    setLayoutVar('--layout-box-mobile',Math.round(14*boxScale*10)/10+'px');
  }

  const tabHeight=p.tabHeight||48,tabWidth=p.tabWidth||220;
  const sideWidth=Math.max(180,tabWidth+24);
  setLayoutVar('--layout-tab-width',(p.tabWidth||112)+'px');
  setLayoutVar('--layout-tab-height',(p.tabHeight||44)+'px');
  setLayoutVar('--layout-tab-font-size',(p.tabFontSize||13)+'px');
  setLayoutVar('--layout-side-width',sideWidth+'px');
  setLayoutVar('--layout-side-space',(sideWidth+20)+'px');
  setLayoutVar('--layout-top-clearance',(tabHeight+24)+'px');
  setLayoutVar('--layout-search-clearance',(tabHeight+34)+'px');
  setLayoutVar('--layout-bottom-clearance',(tabHeight+24)+'px');
  if(p.tabWidth)setLayoutVar('--sb-w',sideWidth+'px');
  else clearLayoutVar('--sb-w');
  scheduleLayoutClearance();
}
function writeLayoutPreferences(){
  /* The sliders fire on every input event, so the write is scheduled
     rather than done for each step of the drag. */
  if(typeof PlannerStore!=='undefined'&&PlannerStore)PlannerStore.writeSoon();
  else try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
}
function updateLayoutPreference(key,value){
  if(!key||typeof S==='undefined'||!S)return;
  if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={};
  if(key==='placement'||key==='orientation')document.body.classList.remove('sb-open');
  const next=Object.assign({},getLayoutPreferences(),{[key]:value});
  if(key==='placement'&&['top','bottom','left','right'].includes(next.placement))next.orientation='auto';
  if(key==='orientation'){
    if(next.orientation==='horizontal'&&['left','right'].includes(next.placement))next.placement='auto';
    if(next.orientation==='vertical'&&['top','bottom'].includes(next.placement))next.placement='auto';
  }
  S.settings.layout=normalizeLayoutSettings(next);
  applyLayoutPreferences();
  renderLayoutSettings();
  writeLayoutPreferences();
  if(typeof syncPolishUI==='function')syncPolishUI();
}
function resetLayoutPreferences(){
  if(typeof S==='undefined'||!S)return;
  if(S.settings)delete S.settings.layout;
  document.body.classList.remove('sb-open');
  applyLayoutPreferences();
  renderLayoutSettings();
  writeLayoutPreferences();
  if(typeof syncPolishUI==='function')syncPolishUI();
  if(typeof toast==='function')toast('تنظیمات ظاهر به حالت پیش‌فرض برگشت');
}
function layoutEventTarget(event){
  const el=event.target&&event.target.closest?event.target.closest('[data-layout-setting]'):null;
  return el&&el.dataset.layoutSetting?el:null;
}
document.addEventListener('input',event=>{
  const el=layoutEventTarget(event);
  if(el&&el.tagName==='INPUT'&&el.type==='range')updateLayoutPreference(el.dataset.layoutSetting,el.value);
});
document.addEventListener('change',event=>{
  const el=layoutEventTarget(event);
  if(el)updateLayoutPreference(el.dataset.layoutSetting,el.value);
});
document.addEventListener('click',event=>{
  const el=event.target&&event.target.closest?event.target.closest('[data-act="resetLayoutPreferences"]'):null;
  if(el)resetLayoutPreferences();
});
let layoutResizeFrame=0;
window.addEventListener('resize',()=>{
  if(layoutResizeFrame)return;
  layoutResizeFrame=window.requestAnimationFrame?window.requestAnimationFrame(()=>{layoutResizeFrame=0;applyLayoutPreferences();if(typeof syncPolishUI==='function')syncPolishUI();}):setTimeout(()=>{layoutResizeFrame=0;applyLayoutPreferences();},80);
});
window.addEventListener('load',scheduleLayoutClearance);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(scheduleLayoutClearance);
if(window.ResizeObserver){
  const bar=document.getElementById('tabsBar');
  if(bar){bar._layoutResizeObserver=new ResizeObserver(scheduleLayoutClearance);bar._layoutResizeObserver.observe(bar);}
}
