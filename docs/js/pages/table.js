/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function ttEnsure(){
  if(!Array.isArray(S.ttRows))S.ttRows=[];
  if(!S.timetable||typeof S.timetable!=='object'||Array.isArray(S.timetable))S.timetable={};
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
    html+=`<div class="tm2 num" data-act="wkTableTime" data-i="${si}" title="تغییر ساعت">${esc(r.time)} <button type="button" class="del" data-act="ttDelRow" data-i="${si}" title="حذف ردیف" style="margin-inline-start:3px;padding:1px 5px">${ic('x','sm')}</button></div>`;
    for(let d=0;d<7;d++){
      const raw=S.timetable[d+':'+si]||'';
      const v=typeof universityTimetableLabel==='function'?universityTimetableLabel(raw):raw;
      const linkedColor=typeof universityTimetableColor==='function'?universityTimetableColor(raw):null;
      html+=`<div class="slot2 ${v?'filled':''}" ${v?`style="background:${esc(linkedColor||ttColor(v))}"`:''} data-act="wkTableCell" data-d="${esc(d)}" data-s="${si}">${esc(v||'—')}</div>`;
    }
  });
  html+='</div>';
  $('#ttWrap').innerHTML=S.ttRows.length?html:'<div class="empty">هنوز ردیفی اضافه نشده؛ با «افزودن ردیف» شروع کن.</div>';
  if(typeof renderTableTimeline==='function')renderTableTimeline();
}

/* ── تاریخچه ── */
