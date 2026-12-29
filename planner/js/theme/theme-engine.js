/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function applyThemeFor(tid){
  const t=(typeof THEMES!=='undefined')?THEMES.find(x=>x.id===tid):null;
  const b=document.body;
  b.dataset.theme=tid||'cappuccino';
  ['bg','card','ink','muted','line','accent','accent2','soft','accent-ink','glass','glass2','glass-brd','shc'].forEach(k=>b.style.removeProperty('--'+k));
  if(t&&t.pal)Object.entries(t.pal).forEach(([k,v])=>b.style.setProperty('--'+k,v));
  const appDark=S.appearance==='dark'||(S.appearance==='auto'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('dark',!!(appDark||(t&&t.dark)));
}
function applyTheme(){applyThemeFor(S.theme||'cappuccino');}
function renderThemesGrid(curId){
  const g=$('#themesGrid');if(!g)return;
  const chip=t=>`<button class="themecard ${curId===t.id?'sel':''}" data-act="themePrev" data-id="${esc(t.id)}"><span class="tsw2" style="background:linear-gradient(135deg,${t.c} 50%,${t.c2||t.c} 50%)"></span><span style="flex:1">${t.n}</span>${t.pop?'<span class="popbdg">پرطرفدار</span>':''}</button>`;
  g.innerHTML=`<div class="themegrp" style="grid-column:1/-1">روشن</div>`+THEMES.filter(t=>!t.dark).map(chip).join('')+`<div class="themegrp" style="grid-column:1/-1">تیره</div>`+THEMES.filter(t=>t.dark).map(chip).join('');
}
function openThemesModal(){
  UI.themeFrom=S.theme;
  renderThemesGrid(S.theme);
  $('#themesModal').classList.add('open');
}
/* همه‌ی تب‌ها */
