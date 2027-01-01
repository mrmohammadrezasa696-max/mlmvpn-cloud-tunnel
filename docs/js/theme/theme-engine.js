/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function allThemes(){return THEMES.concat((typeof S!=='undefined'&&S&&S.customThemes)||[]);}
function applyThemeFor(tid,palOverride){
  const t=palOverride?{pal:palOverride,dark:ctLum(palOverride.bg||'#000000')<0.25}:(typeof THEMES!=='undefined'?allThemes().find(x=>x.id===tid):null);
  const b=document.body;
  b.dataset.theme=tid||'glass-aurora';
  ['bg','card','ink','muted','line','accent','accent2','accent3','soft','accent-ink','glass','glass2','glass-brd','shc'].forEach(k=>b.style.removeProperty('--'+k));
  if(t&&t.pal)Object.entries(t.pal).forEach(([k,v])=>b.style.setProperty('--'+k,v));
  const appDark=S.appearance==='dark'||(S.appearance==='auto'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('dark',!!(appDark||(t&&t.dark)));
  try{if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){b.classList.remove('theme-anim');void b.offsetWidth;b.classList.add('theme-anim');clearTimeout(b._taT);b._taT=setTimeout(()=>{b.classList.remove('theme-anim');},240);}}catch(e){}
}
function applyTheme(){applyThemeFor(S.theme||'glass-aurora');applyFont();}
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
  const chip=t=>`<button type="button" class="themecard ${curId===t.id?'sel':''}" data-act="themePrev" data-id="${esc(t.id)}"><span class="tsw2" style="background:linear-gradient(135deg,${t.c} 33%,${t.c2||t.c} 66%,${(t.pal&&t.pal.accent3)||t.c2||t.c})"></span><span style="flex:1">${t.n}</span>${t.pop?'<span class="popbdg">پرطرفدار</span>':''}</button>`;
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
function ctToHsl(hex){var c=ctRgb(hex).map(function(v){return v/255;});var mx=Math.max.apply(null,c),mn=Math.min.apply(null,c),l=(mx+mn)/2;if(mx===mn)return{h:0,s:0,l:l*100};var d=mx-mn,sv=l>0.5?d/(2-mx-mn):d/(mx+mn);var h;if(mx===c[0])h=(c[1]-c[2])/d+(c[1]<c[2]?6:0);else if(mx===c[1])h=(c[2]-c[0])/d+2;else h=(c[0]-c[1])/d+4;return{h:h*60,s:sv*100,l:l*100};}
function ctFromHsl(h,sv,l){h=((h%360)+360)%360;sv=Math.max(0,Math.min(100,sv))/100;l=Math.max(0,Math.min(100,l))/100;var c=(1-Math.abs(2*l-1))*sv,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;var r,g,b;if(h<60){r=c;g=x;b=0;}else if(h<120){r=x;g=c;b=0;}else if(h<180){r=0;g=c;b=x;}else if(h<240){r=0;g=x;b=c;}else if(h<300){r=x;g=0;b=c;}else{r=c;g=0;b=x;}var to=function(v){return Math.round((v+m)*255).toString(16).padStart(2,'0');};return '#'+to(r)+to(g)+to(b);}
function ctAccent3(acc,acc2){var a=ctToHsl(acc||'#888888'),b=ctToHsl(acc2||acc||'#888888');if(a.s<15){var l3=b.l>a.l?a.l-18:a.l+18;return ctFromHsl(a.h,Math.max(a.s,6),Math.max(8,Math.min(92,l3)));}var c1=a.h+120,c2=a.h+240;var d1=Math.abs(((c1-b.h+540)%360)-180),d2=Math.abs(((c2-b.h+540)%360)-180);var h3=d1>=d2?c1:c2;return ctFromHsl(h3,Math.max(a.s,35),Math.max(32,Math.min(68,a.l)));}
function ctAccentInk(acc,ink){var cands=['#FFFFFF',ink,'#171321','#000000'];for(var i=0;i<cands.length;i++){if(ctRatio(cands[i],acc)>=4.5)return cands[i];}return cands.reduce(function(best,c){return ctRatio(c,acc)>ctRatio(best,acc)?c:best;},cands[0]);}
function ctCompletePal(pal){
  var p=Object.assign({},pal); var dark=ctLum(p.bg||'#111111')<0.3;
  if(p.card)p.muted=ctTuneMuted(p.muted||'#888888',p.card);
  p['accent-ink']=ctAccentInk(p.accent||'#888888',p.ink||'#222222');
  if(!p.accent3)p.accent3=ctAccent3(p.accent,p.accent2);
  if(dark){p.glass=ctRgba(p.card,.55);p.glass2=ctRgba(p.card,.85);p['glass-brd']=ctRgba(p.accent,.3);p.shc='rgba(0,0,0,.5)';}
  else{p.glass=ctRgba(p.card,.55);p.glass2=ctRgba(p.card,.82);p['glass-brd']='rgba(255,255,255,.85)';p.shc=ctRgba(p.ink||'#222222',.22);}
  return p;
}
function __ctRenderList(){
  var el=document.getElementById('ctList'); if(!el)return;
  var list=(typeof S!=='undefined'&&S.customThemes)||[];
  el.innerHTML=list.length?list.map(function(t){
    var on=S.theme===t.id;
    return '<span class="chip" style="display:inline-flex;gap:6px;align-items:center;padding:6px 10px;max-width:100%;flex-wrap:wrap;white-space:normal">'+esc(t.n)+(on?' · فعال':'')+' <button type="button" class="btn ghost sm" data-act="ctUse" data-id="'+esc(t.id)+'">فعال‌کردن</button> <button type="button" class="btn ghost sm" data-act="ctEdit" data-id="'+esc(t.id)+'">ویرایش</button> <button type="button" class="btn ghost sm" data-act="ctDel" data-id="'+esc(t.id)+'">حذف</button></span>';
  }).join(''):'<span class="hint">هنوز تم شخصی‌ای نساخته‌ای؛ از رنگ‌های بالا شروع کن.</span>';
}
