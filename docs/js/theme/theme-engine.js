/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function allThemes(){return THEMES.concat((typeof S!=='undefined'&&S&&S.customThemes)||[]);}
function applyThemeFor(tid,palOverride){
  const t=palOverride?{pal:palOverride,dark:ctLum(palOverride.bg||'#000000')<0.25}:(typeof THEMES!=='undefined'?allThemes().find(x=>x.id===tid):null);
  const b=document.body;
  b.dataset.theme=tid||'cappuccino';
  ['bg','card','ink','muted','line','accent','accent2','soft','accent-ink','glass','glass2','glass-brd','shc'].forEach(k=>b.style.removeProperty('--'+k));
  if(t&&t.pal)Object.entries(t.pal).forEach(([k,v])=>b.style.setProperty('--'+k,v));
  const appDark=S.appearance==='dark'||(S.appearance==='auto'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('dark',!!(appDark||(t&&t.dark)));
}
function applyTheme(){applyThemeFor(S.theme||'cappuccino');applyFont();}
function setAppearance(v){
  S.appearance=v;
  var osDark=false;try{osDark=!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}catch(e){}
  var wantDark=(v==='dark')||(v==='auto'&&osDark);
  var cur=allThemes().find(function(t){return t.id===S.theme;});
  var curDark=cur?isThemeDark(cur):false;
  if(wantDark&&!curDark)S.theme='midnight-violet';
  else if(!wantDark&&curDark)S.theme='monochrome-premium';
  save();applyTheme();
}
function applyFont(){try{document.body.dataset.font=(S&&S.font)||'vazirmatn';}catch(e){}}
function isThemeDark(t){return t.dark!==undefined&&t.dark!==null?!!t.dark:(t.pal?ctLum(t.pal.bg)<0.25:false);}
function renderThemesGrid(curId){
  const g=$('#themesGrid');if(!g)return;
  const chip=t=>`<button class="themecard ${curId===t.id?'sel':''}" data-act="themePrev" data-id="${esc(t.id)}"><span class="tsw2" style="background:linear-gradient(135deg,${t.c} 50%,${t.c2||t.c} 50%)"></span><span style="flex:1">${t.n}</span>${t.pop?'<span class="popbdg">پرطرفدار</span>':''}</button>`;
  g.innerHTML=`<div class="themegrp" style="grid-column:1/-1">روشن</div>`+allThemes().filter(t=>!isThemeDark(t)).map(chip).join('')+`<div class="themegrp" style="grid-column:1/-1">تیره</div>`+allThemes().filter(isThemeDark).map(chip).join('');
}
function openThemesModal(){
  UI.themeFrom=S.theme;UI.themePrevId=S.theme;
  renderThemesGrid(S.theme);
  $('#themesModal').classList.add('open');
}
/* همه‌ی تب‌ها */

/* E6: custom theme builder helpers */
function ctRgb(h){h=String(h||'').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0];}
function ctLum(hex){var c=ctRgb(hex).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];}
function ctRatio(a,b){var la=ctLum(a),lb=ctLum(b);return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05);}
function ctRgba(h,a){var c=ctRgb(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';}
function ctTuneMuted(mut,card){if(ctRatio(mut,card)>=4.5)return mut;var c=ctRgb(mut);if(ctLum(card)>0.35){for(var k=99;k>=30;k--){var f=k/100;var cand='#'+c.map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('');if(ctRatio(cand,card)>=4.5)return cand;}}else{for(var t=2;t<=90;t+=2){var f2=t/100;var cand2='#'+c.map(v=>Math.round(v+(255-v)*f2).toString(16).padStart(2,'0')).join('');if(ctRatio(cand2,card)>=4.5)return cand2;}}return mut;}
function ctAccentInk(acc,ink){var cands=['#FFFFFF',ink,'#171321','#000000'];for(var i=0;i<cands.length;i++){if(ctRatio(cands[i],acc)>=4.5)return cands[i];}return cands.reduce(function(best,c){return ctRatio(c,acc)>ctRatio(best,acc)?c:best;},cands[0]);}
function ctCompletePal(pal){
  var p=Object.assign({},pal); var dark=ctLum(p.bg||'#111111')<0.3;
  if(p.card)p.muted=ctTuneMuted(p.muted||'#888888',p.card);
  p['accent-ink']=ctAccentInk(p.accent||'#888888',p.ink||'#222222');
  if(dark){p.glass=ctRgba(p.card,.55);p.glass2=ctRgba(p.card,.85);p['glass-brd']=ctRgba(p.accent,.3);p.shc='rgba(0,0,0,.5)';}
  else{p.glass=ctRgba(p.card,.55);p.glass2=ctRgba(p.card,.82);p['glass-brd']='rgba(255,255,255,.85)';p.shc=ctRgba(p.ink||'#222222',.22);}
  return p;
}
function __ctRenderList(){
  var el=document.getElementById('ctList'); if(!el)return;
  var list=(typeof S!=='undefined'&&S.customThemes)||[];
  el.innerHTML=list.length?list.map(function(t){
    var on=S.theme===t.id;
    return '<span class="chip" style="display:inline-flex;gap:6px;align-items:center;padding:6px 10px">'+esc(t.n)+(on?' · فعال':'')+' <button class="btn ghost sm" data-act="ctUse" data-id="'+esc(t.id)+'">فعال‌کردن</button> <button class="btn ghost sm" data-act="ctEdit" data-id="'+esc(t.id)+'">ویرایش</button> <button class="btn ghost sm" data-act="ctDel" data-id="'+esc(t.id)+'">حذف</button></span>';
  }).join(''):'<span class="hint">هنوز تم شخصی‌ای نساخته‌ای؛ از رنگ‌های بالا شروع کن.</span>';
}
