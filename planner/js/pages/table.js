/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function ttEnsure(){
  if(!S.ttRows||!S.ttRows.length){
    S.ttRows=[{time:'09:00-09:30'},{time:'09:45-11:15'},{time:'11:00-13:00'},{time:'14:00-15:30'},{time:'15:45-17:15'}];
    if(!S.timetable)S.timetable={};
    const seed={'0:0':'آمار','1:0':'ریاضی ۲','2:1':'آمار','3:2':'اقتصاد خرد','4:3':'ریاضی ۲'};
    Object.keys(seed).forEach(k=>{if(!S.timetable[k])S.timetable[k]=seed[k];});
    try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  }
  if(!S.timetable)S.timetable={};
}
const TT_COLORS=['#f6c6d4','#f9dc7a','#bfe3cd','#aecfee','#dccdf5','#f7cfa9','#a9dede','#f3b8b8','#c9e7a8'];
function ttColor(txt){
  let h=0;txt=String(txt||'');
  for(let i=0;i<txt.length;i++)h=(h*31+txt.charCodeAt(i))>>>0;
  return TT_COLORS[h%TT_COLORS.length];
}
function renderTable(){
  $('#ttHeadIcon').innerHTML=ic('cal');
  ttEnsure();
  let html='<div class="tt2grid"><div class="hd">ساعت</div>'+JDAYS.map(n=>`<div class="hd">${n}</div>`).join('');
  S.ttRows.forEach((r,si)=>{
    html+=`<div class="tm2 num" data-act="wkTableTime" data-i="${si}" title="تغییر ساعت">${esc(r.time)} <button class="del" data-act="ttDelRow" data-i="${si}" title="حذف ردیف" style="margin-inline-start:3px;padding:1px 5px">${ic('x','sm')}</button></div>`;
    for(let d=0;d<7;d++){
      const v=S.timetable[d+':'+si]||'';
      html+=`<div class="slot2 ${v?'filled':''}" ${v?`style="background:${ttColor(v)}"`:''} data-act="wkTableCell" data-d="${esc(d)}" data-s="${si}">${esc(v||'—')}</div>`;
    }
  });
  html+='</div>';
  $('#ttWrap').innerHTML=html;
}

/* ── تاریخچه ── */
