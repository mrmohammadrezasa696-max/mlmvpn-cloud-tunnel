/* YasiPlanner UI Polish — progressive enhancements, no data-model changes. */
(function(){
  if(window.__yasiPlannerPolish)return;
  window.__yasiPlannerPolish=true;

  const raf=window.requestAnimationFrame?window.requestAnimationFrame.bind(window):fn=>setTimeout(fn,0);
  const reducedMotion=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function keepActiveTabVisible(){
    const bar=document.getElementById('tabsBar');
    if(!bar||!window.getComputedStyle)return;
    const style=getComputedStyle(bar);
    if(style.position!=='fixed')return;
    const active=bar.querySelector('.tab.on');
    if(!active)return;
    const br=bar.getBoundingClientRect(),ar=active.getBoundingClientRect();
    const vertical=style.flexDirection==='column'||style.flexDirection==='column-reverse';
    if(vertical){
      if(ar.top>=br.top+4&&ar.bottom<=br.bottom-4)return;
      const delta=ar.top-br.top-(br.height-ar.height)/2;
      if(typeof bar.scrollBy==='function')bar.scrollBy({top:delta,behavior:reducedMotion()?'auto':'smooth'});
      else bar.scrollTop+=delta;
      return;
    }
    if(ar.left>=br.left+4&&ar.right<=br.right-4)return;
    const delta=ar.left-br.left-(br.width-ar.width)/2;
    if(typeof bar.scrollBy==='function')bar.scrollBy({left:delta,behavior:reducedMotion()?'auto':'smooth'});
    else bar.scrollLeft+=delta;
  }
  function syncNavigation(){raf(keepActiveTabVisible);}

  /* Native inputs remain the ISO data source; the visible trigger is Jalali. */
  let polishDateCounter=0;
  const polishDateSkip=new Set(['dayDateInput','weekJumpDate','monthJumpDate','habitMonthJumpDate','statsJumpDate','finMonthJumpDate','catJumpDate']);
  function polishDateLabel(input){
    if(!input.value)return 'انتخاب تاریخ';
    try{return jd(input.value);}catch(e){return input.value;}
  }
  function polishDateExistingTrigger(input){
    if(input.id==='dayDateInput')return document.getElementById('dayPill');
    return document.querySelector('[data-act="datePick"][data-date-input="'+input.id+'"]:not([data-polish-date-for])');
  }
  function polishDateAccessibility(input,trigger){
    if(!trigger)return;
    trigger.classList.add('polish-date-jalali-label');
    trigger.setAttribute('aria-haspopup','dialog');
    if(trigger.tagName!=='BUTTON'){
      trigger.setAttribute('role','button');
      trigger.setAttribute('tabindex','0');
    }
    if(!trigger.getAttribute('aria-label'))trigger.setAttribute('aria-label','انتخاب تاریخ جلالی'+(input.title?' — '+input.title:''));
  }
  function polishDateTrigger(input){
    const parent=input.parentElement;
    if(!parent)return;
    let trigger=parent.querySelector('[data-polish-date-for="'+input.id+'"]');
    if(!trigger){
      trigger=document.createElement('button');
      trigger.type='button';
      trigger.className='jalali-date-trigger';
      trigger.dataset.act='datePick';
      trigger.dataset.dateInput=input.id;
      trigger.dataset.polishDateFor=input.id;
      parent.insertBefore(trigger,input.nextSibling);
    }
    trigger.setAttribute('aria-label','انتخاب تاریخ جلالی'+(input.title?' — '+input.title:''));
    let label=trigger.querySelector('.jalali-date-label');
    if(!label){label=document.createElement('span');label.className='jalali-date-label';trigger.appendChild(label);}
    label.textContent=polishDateLabel(input);
    if(!trigger.querySelector('.ic')){
      const icon=document.createElement('span');icon.className='ic sm';icon.innerHTML=(window.IC&&IC.cal)||'';
      trigger.insertBefore(icon,label);
    }
    polishDateAccessibility(input,trigger);
  }
  function syncDateControls(){
    const inputs=[...document.querySelectorAll('input[type="date"]')];
    const sections=window.__secs||(window.toggleViews&&window.toggleViews._s)||[];
    sections.forEach(section=>section.querySelectorAll&&section.querySelectorAll('input[type="date"]').forEach(input=>{if(!inputs.includes(input))inputs.push(input);}));
    inputs.forEach(input=>{
      if(!input.id)input.id='polish-date-'+(++polishDateCounter);
      if(polishDateSkip.has(input.id)){
        input.setAttribute('tabindex','-1');
        input.setAttribute('aria-hidden','true');
        if(input.id==='weekJumpDate'){
          input.classList.add('polish-date-native-hidden');
          const row=input.closest('.quickrow');if(row)row.classList.add('polish-week-jump-hidden');
        }
        polishDateAccessibility(input,polishDateExistingTrigger(input));
        return;
      }
      if(input.style.display==='none'||input.hidden)return;
      if(input.dataset.polishDateReady!=='true'){
        input.classList.add('polish-date-native');
        input.dataset.polishDateReady='true';
        input.setAttribute('tabindex','-1');
        input.setAttribute('aria-hidden','true');
      }
      polishDateTrigger(input);
    });
  }

  /* Theme presentation keeps every theme in the DOM and only changes visibility. */
  function polishThemeContainers(id){
    const found=[];
    const current=document.getElementById(id);if(current)found.push(current);
    const sections=window.__secs||(window.toggleViews&&window.toggleViews._s)||[];
    sections.forEach(section=>{const el=section.querySelector&&section.querySelector('#'+id);if(el&&!found.includes(el))found.push(el);});
    return found;
  }
  function polishThemeContainer(container,kind){
    if(!container)return;
    if(typeof UI.themesExpanded==='undefined')UI.themesExpanded=false;
    const expanded=!!UI.themesExpanded;
    const current=kind==='modal'?(UI.themePrevId||S.theme):S.theme;
    const themes=typeof allThemes==='function'?allThemes():[];
    container.querySelectorAll('.themecard,.themechip').forEach(card=>{
      const theme=themes.find(t=>t.id===card.dataset.id);
      const show=expanded||!!(theme&&theme.pop)||card.dataset.id===current;
      card.hidden=!show;
    });
    let more=[...container.children].find(el=>el.classList&&el.classList.contains('polish-theme-more'));
    if(!more){
      more=document.createElement('button');more.type='button';more.className='btn ghost sm polish-theme-more';more.dataset.act='toggleThemes';container.appendChild(more);
    }
    more.textContent=expanded?'تم‌های کمتر':'تم‌های بیشتر';
    more.setAttribute('aria-expanded',expanded?'true':'false');
  }
  function syncThemePresentation(){
    polishThemeContainers('themesGrid').forEach(el=>polishThemeContainer(el,'modal'));
    polishThemeContainers('themeWrap').forEach(el=>polishThemeContainer(el,'settings'));
  }

  /* Search is sticky, but yields to downward reading and returns on upward scrolling. */
  let searchLastY=Math.max(0,window.scrollY||0),searchTicking=false;
  function updateSearchScroll(){
    searchTicking=false;
    const dock=document.querySelector('.search-dock');if(!dock)return;
    const y=Math.max(0,window.scrollY||(document.documentElement&&document.documentElement.scrollTop)||0);
    const delta=y-searchLastY;
    if(y<=80||delta < -4){
      dock.classList.remove('search-hidden');dock.classList.add('search-visible');
    }else if(delta > 4){
      dock.classList.remove('search-visible');dock.classList.add('search-hidden');
    }else if(!dock.classList.contains('search-hidden'))dock.classList.add('search-visible');
    searchLastY=y;
  }
  function queueSearchScroll(){if(!searchTicking){searchTicking=true;raf(updateSearchScroll);}}
  window.addEventListener('scroll',queueSearchScroll,{passive:true});
  document.addEventListener('keydown',e=>{
    if(!((e.ctrlKey||e.metaKey)&&e.key&&e.key.toLowerCase()==='k')&&e.key!=='/')return;
    const dock=document.querySelector('.search-dock');
    if(dock){dock.classList.remove('search-hidden');dock.classList.add('search-visible');}
  },true);
  updateSearchScroll();

  /* Later tasks extend this same idempotent synchronization entry point. */
  function syncPolishUI(){syncNavigation();syncDateControls();syncThemePresentation();}
  window.syncPolishUI=syncPolishUI;

  function wrapRender(name){
    const original=window[name];
    if(typeof original!=='function'||original.__yasiPolishWrapped)return;
    const wrapped=function(){const result=original.apply(this,arguments);syncPolishUI();return result;};
    wrapped.__yasiPolishWrapped=true;
    window[name]=wrapped;
  }
  ['renderAll','renderTabs','toggleViews','renderToday','renderSettings','renderThemesGrid'].forEach(wrapRender);

  document.addEventListener('click',e=>{
    const themeToggle=e.target.closest&&e.target.closest('[data-act="toggleThemes"]');
    if(themeToggle){UI.themesExpanded=!UI.themesExpanded;syncThemePresentation();}
    if(e.target.closest&&e.target.closest('[data-act="tab"]'))setTimeout(syncNavigation,0);
    if(e.target.closest&&e.target.closest('[data-act]'))setTimeout(syncDateControls,0);
  });
  document.addEventListener('keydown',e=>{
    if(!['Enter',' ','ArrowDown'].includes(e.key))return;
    const trigger=e.target.closest&&e.target.closest('[data-act="datePick"],[data-act="dayPick"]');
    if(!trigger||trigger.tagName==='BUTTON'||trigger.tagName==='INPUT')return;
    e.preventDefault();e.stopPropagation();trigger.click();
  });
  document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input[type="date"]'))syncDateControls();},true);
  window.addEventListener('resize',syncNavigation);
  syncPolishUI();
})();
