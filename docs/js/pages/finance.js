/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function finAccounts(){
  const F=S.finance;
  if(!Array.isArray(F.accounts)){
    const old=F.accounts||{};
    F.accounts=[
      {id:'main',name:'حساب اصلی',bal:+old.main||0,icon:'landmark',primary:true},
      {id:'saving',name:'پس‌انداز',bal:+old.saving||0,icon:'piggy'},
    ];
    if(typeof PlannerStore!=='undefined'&&PlannerStore)PlannerStore.writeSoon();
    else try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  }
  if(!F.accounts.length)F.accounts=[{id:'main',name:'حساب اصلی',bal:0,icon:'landmark',primary:true}];
  return F.accounts;
}
function finAccById(id){return finAccounts().find(a=>a.id===id)||finAccounts().find(a=>a.name===id);}
function finAccName(id){const a=finAccById(id);return a?a.name:(id||'حساب اصلی');}
function finPrimaryId(){const a=finAccounts().find(x=>x.primary)||finAccounts()[0];return a?a.id:'main';}
function finApplyTx(t,dir){
  const a=finAccById(t.account)||finAccounts()[0];
  if(!a)return;
  a.bal=(a.bal||0)+(t.ty==='in'?t.amt:-t.amt)*dir;
}
function finTransferPair(t){
  const all=(S.finance&&S.finance.tx)||[];
  if(!t||t.cat!=='انتقال')return[];
  if(t.transferId){
    const pair=all.filter(x=>x.transferId===t.transferId);
    if(pair.length===2)return pair;
  }
  const base=String(t.id||'').replace(/[ab]$/,'');
  const byId=all.filter(x=>x.id===t.id||x.id===base+'a'||x.id===base+'b');
  if(byId.length===2)return byId;
  const candidates=all.filter(x=>x.id!==t.id&&x.cat==='انتقال'&&x.ty!==t.ty&&x.amt===t.amt&&x.date===t.date&&(x.desc||'')===(t.desc||'')&&x.account!==t.account);
  return candidates.length===1?[t,candidates[0]]:[t];
}
function parseAmt(s){
  s=String(s||'').replace(/[۰-۹]/g,ch=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)).replace(/[^\d]/g,'');
  return s?parseInt(s,10):0;
}
const FIN_CATS_OUT=['خوراک','حمل‌ونقل','اجاره','تفریح','ورزش','آموزش','حقوق','بیمه','خرید','سایر'];
const FIN_CATS_IN=['حقوق','پروژه','فریلنس','هدیه','سرمایه‌گذاری','سایر'];
function finCats(ty){
  const F=S.finance;
  if(!F.extraCats)F.extraCats=[];
  return [...(ty==='in'?FIN_CATS_IN:FIN_CATS_OUT),...F.extraCats];
}
/* Repeating transactions are materialised into real transactions once per
   day, not once per render. The old version walked every transaction for
   every template and every month, which made each render of the finance
   view quadratic in the number of records.

   Two things keep it cheap now:
     · an index of the repeat keys that already exist, so the lookup is a
       set membership test instead of a scan
     · a day stamp, so a second render on the same day does no work at all
*/
let FIN_MATERIALIZED_DAY=null;
let FIN_REP_KEYS=null;

function finRepKeyIndex(){
  if(FIN_REP_KEYS)return FIN_REP_KEYS;
  const set=new Set();
  const tx=(S.finance&&S.finance.tx)||[];
  for(let i=0;i<tx.length;i+=1){
    const key=tx[i]&&tx[i].repKey;
    if(key)set.add(key);
  }
  FIN_REP_KEYS=set;
  return set;
}

/* The index is only valid while the transaction list is unchanged, so it is
   dropped whenever a transaction is added or removed. */
function finInvalidateRepIndex(){
  FIN_REP_KEYS=null;
  /* The day stamp says "this has been done today". If the transactions
     change, that is no longer true and the materialisation has to run
     again — otherwise a deleted repeating transaction would never come
     back. */
  FIN_MATERIALIZED_DAY=null;
}
/* The helper is global because transactions are also deleted from
   core/events.js, which runs before this file in some load orders. */
if(typeof window!=='undefined')window.finInvalidateRepIndex=finInvalidateRepIndex;

function finMaterializeRepeats(){
  const F=S.finance;
  if(!F.repTpl||!F.repTpl.length)return;
  /* Nothing changes between two renders on the same day, so the second one
     can skip the work entirely. */
  if(FIN_MATERIALIZED_DAY===TODAY)return;
  let changed=false;
  const cur=jparts(parseISO(TODAY));
  const known=finRepKeyIndex();
  F.repTpl.forEach(tpl=>{
    if(!validDate(tpl.date))return;
    const st=jparts(parseISO(tpl.date));
    const off=(cur.y-st.y)*12+(cur.m-st.m);
    for(let i=1;i<=off&&i<36;i++){
      const mr=jalaliMonthOffset(tpl.date,i);
      const key=tpl.id+'|'+mr.year+'-'+mr.month;
      if(known.has(key))continue;
      const day=Math.min(tpl.day||1,mr.days.length);
      const date=mr.days[day-1];
      if(date>TODAY)continue;
      const tx={id:'tx'+key.replace(/[^a-z0-9]/gi,''),t:tpl.t,cat:tpl.cat,ty:tpl.ty,amt:tpl.amt,date,account:tpl.account,desc:tpl.desc||'',repKey:key};
      F.tx.push(tx);
      known.add(key);
      finApplyTx(tx,1);
      changed=true;
    }
  });
  FIN_MATERIALIZED_DAY=TODAY;
  if(changed){
    if(typeof PlannerStore!=='undefined'&&PlannerStore)PlannerStore.writeSoon();
    else try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  }
}
const FIN_COLORS=['#3ba770','#6ea8dd','#e8a13c','#e0526e','#7a6ff0','#4db6ac','#d65d9e','#f0b429','#5b8def','#8a7f8d'];
function finDonutHTML(txs,ty){
  const g={};
  txs.filter(t=>t.ty===ty).forEach(t=>{g[t.cat]=(g[t.cat]||0)+t.amt;});
  const entries=Object.entries(g).sort((a,b)=>b[1]-a[1]);
  const tot=entries.reduce((a,e)=>a+e[1],0);
  if(!tot)return '<div class="empty">موردی نیست</div>';
  const R=42,C=2*Math.PI*R;
  let cum=0;
  const segs=entries.map((e,i)=>{
    const len=e[1]/tot*C;
    const s=`<circle class="donut-seg" cx="55" cy="55" r="${R}" fill="none" stroke="${FIN_COLORS[i%FIN_COLORS.length]}" stroke-width="15" stroke-dasharray="${len.toFixed(1)} ${(C-len).toFixed(1)}" stroke-dashoffset="${(-cum).toFixed(1)}"><title>${esc(e[0])}: ${faNum(e[1])} تومان · ${fa(Math.round(e[1]/tot*100))}٪</title></circle>`;
    cum+=len;
    return s;
  }).join('');
  const legend=entries.map((e,i)=>`<div class="fin-legend-row"><span class="dotc" style="background:${FIN_COLORS[i%FIN_COLORS.length]}"></span><span class="fin-legend-name">${esc(e[0])}</span><span class="hint num fin-legend-val">${faNum(e[1])} · ${fa(Math.round(e[1]/tot*100))}٪</span></div>`).join('');
  return `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:8px"><div class="donutwrap"><svg viewBox="0 0 110 110" width="118" height="118">${segs}</svg><div class="donutctr"><b class="num" style="font-size:13px">${faNum(tot)}</b><span class="hint" style="font-size:10px">تومان</span></div></div><div style="flex:1;min-width:150px">${legend}</div></div>`;
}
function renderFinance(){
  finAccounts();
  finMaterializeRepeats();
  $('#finHeadIcon').innerHTML=ic('wallet');
  $('#finBudgetIcon').innerHTML=ic('target');
  $('#finTxIcon').innerHTML=ic('swap');
  $('#debtHeadIcon').innerHTML=ic('hand');
  const F=S.finance;
  const mr=jalaliMonthOffset(TODAY,UI.finOff||0);
  $('#finMonthLabel').textContent=JMONTHS[mr.month-1]+' '+fa(mr.year);
  const finMonthJump=$('#finMonthJumpDate');if(finMonthJump)finMonthJump.value=mr.first;
  const cur=jparts(parseISO(TODAY));
  const ms=$('#finMonthSel'),ys=$('#finYearSel');
  if(ms&&document.activeElement!==ms)ms.innerHTML=JMONTHS.map((n,i)=>`<option value="${i+1}" ${i+1===mr.month?'selected':''}>${n}</option>`).join('');
  if(ys&&document.activeElement!==ys)ys.innerHTML=[cur.y-1,cur.y,cur.y+1].map(y=>`<option value="${y}" ${y===mr.year?'selected':''}>${fa(y)}</option>`).join('');
  const accs=finAccounts();
  const total=accs.reduce((a,x)=>a+(x.bal||0),0);
  $('#finTotalLbl').textContent=faMoney(total);
  $('#finAccounts').innerHTML=accs.map(a=>`<div class="accitem">
    <div class="accitem-main">
      <span class="accico">${symIcon(a.icon||'creditCard')}</span>
      <div class="accitem-name"><div>${esc(a.name)}</div></div>
      <b class="num accitem-balance">${faMoney(a.bal||0)}</b>
      <span class="chips accitem-actions">
        <button type="button" class="iconbtn${a.primary?' fin-amber':''}" data-act="finAccPrimary" data-id="${esc(a.id)}" title="حساب اصلی">${ic('star')}</button>
        <button type="button" class="iconbtn" data-act="finAccEdit" data-id="${esc(a.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button>
        <button type="button" class="iconbtn" data-act="finAccDel" data-id="${esc(a.id)}" title="حذف"><span class="ic">${IC.trash}</span></button>
      </span>
    </div></div>`).join('')||'<div class="empty">حسابی نیست</div>';
  /* A date that the calendar cannot read would break the whole view, so
     it is treated as "not in this month" rather than being parsed. */
  const inMonth=d=>{
    if(!validDate(d))return false;
    const j=jparts(parseISO(d));return j.y===mr.year&&j.m===mr.month;
  };
  const mtx=F.tx.filter(t=>inMonth(t.date));
  const inc=mtx.filter(t=>t.ty==='in').reduce((a,t)=>a+t.amt,0);
  const exp=mtx.filter(t=>t.ty==='out').reduce((a,t)=>a+t.amt,0);
  $('#finTiles').innerHTML=`
    <div class="stat"><div class="big num fin-inc">${faNum(inc)}</div><div class="lbl">درآمد این ماه</div></div>
    <div class="stat"><div class="big num fin-out">${faNum(exp)}</div><div class="lbl">خرج این ماه</div></div>
    <div class="stat"><div class="big num fin-bal">${faNum(inc-exp)}</div><div class="lbl">مانده این ماه</div></div>`;
  $('#finDonutIn').innerHTML=finDonutHTML(mtx,'in');
  $('#finDonutOut').innerHTML=finDonutHTML(mtx,'out');
  const endOff=(UI.finOff||0)+(UI.finTrendOff||0);
  const tMonths=[];
  for(let i=5;i>=0;i--)tMonths.push(jalaliMonthOffset(TODAY,endOff-i));
  $('#finTrendLabel').textContent='· '+JMONTHS[tMonths[0].month-1]+' تا '+JMONTHS[tMonths[5].month-1]+' '+fa(mr.year);
  const tData=tMonths.map(mm=>{
    const tt=F.tx.filter(t=>{if(!validDate(t.date))return false;const j=jparts(parseISO(t.date));return j.y===mm.year&&j.m===mm.month;});
    return{mm,inc:tt.filter(t=>t.ty==='in').reduce((a,t)=>a+t.amt,0),exp:tt.filter(t=>t.ty==='out').reduce((a,t)=>a+t.amt,0)};
  });
  const tMax=Math.max(1,...tData.flatMap(x=>[x.inc,x.exp]));
  const trendTotal=tData.reduce((a,x)=>a+x.inc+x.exp,0);
  $('#finTrendChart').innerHTML=trendTotal?`<div class="fin-trend-legend"><span><i class="fin-trend-dot inc"></i>درآمد</span><span><i class="fin-trend-dot exp"></i>خرج</span></div><div class="fin-trend">${tData.map(x=>`<div class="fin-trend-col"><div class="fin-trend-bars"><div class="tbar" data-tip="درآمد ${JMONTHS[x.mm.month-1]}: ${faMoney(x.inc)}" style="height:${Math.max(2,x.inc/tMax*100)}%;background:var(--success)" title="درآمد ${JMONTHS[x.mm.month-1]}: ${faMoney(x.inc)}"></div><div class="tbar" data-tip="خرج ${JMONTHS[x.mm.month-1]}: ${faMoney(x.exp)}" style="height:${Math.max(2,x.exp/tMax*100)}%;background:var(--danger)" title="خرج ${JMONTHS[x.mm.month-1]}: ${faMoney(x.exp)}"></div></div><div class="fin-trend-val num">${faNum(x.inc+x.exp)}</div><div class="fin-trend-lbl">${JMONTHS[x.mm.month-1]}</div></div>`).join('')}</div>`:`<div class="empty chart-empty">${ic('chart')}<div>برای این دوره تراکنشی ثبت نشده است</div><span class="hint">درآمد و خرج ماه‌های اخیر اینجا کنار هم دیده می‌شوند.</span></div>`;
  const budgets=F.budgets||[];
  $('#finBudgetList').innerHTML=budgets.length?budgets.map((b,i)=>{
    const spent=mtx.filter(t=>t.ty==='out'&&t.cat===b.cat).reduce((a,t)=>a+t.amt,0);
    const pct=b.cap?Math.min(100,Math.round(spent/b.cap*100)):0;
    return `<div style="padding:7px 2px;border-bottom:1px dashed var(--line)"><div class="sec-h"><span style="font-weight:600">${esc(b.cat)}</span><span class="hint num" style="margin:0">${faNum(spent)} از ${faNum(b.cap)} · ${fa(pct)}٪</span><button type="button" class="del" data-act="finBudgetDel" data-i="${i}" aria-label="حذف بودجه ${esc(b.cat)}">${ic('x','sm')}</button></div><div class="pbar" style="height:6px;margin-top:5px"><i style="width:${pct}%;background:${pct>=100?'var(--danger)':pct>=75?'var(--warning)':'var(--success)'}"></i></div></div>`;
  }).join(''):`<div class="empty"><div style="margin-bottom:6px"><span class="ic" style="width:34px;height:34px">${ic('target')}</span></div>هنوز بودجه‌ای تعریف نشده<br><span class="hint">برای هر دسته یه سقف خرج ماهانه بذار تا کنترل دستت باشه</span></div>`;
  const tf=UI.finTxFilter||'همه';
  const tq=(UI.finTxSearch||'').trim();
  $('#finTxFilters').innerHTML=[['همه','همه'],['in','درآمد'],['out','خرج']].map(([v,l])=>`<button type="button" class="fpill ${tf===v?'on':''}" data-act="finTxFilter" data-f="${esc(v)}">${esc(l)}</button>`).join('');
  let list=mtx.slice().sort((a,b)=>a.date<b.date?1:-1);
  if(tf!=='همه')list=list.filter(t=>t.ty===tf);
  if(tq)list=list.filter(t=>(t.t+' '+t.cat+' '+(t.desc||'')).includes(tq));
  const pageSize=UI.finTxPageSize||10;
  const pageCount=Math.max(1,Math.ceil(list.length/pageSize));
  UI.finTxPage=Math.max(0,Math.min(pageCount-1,Math.floor(Number(UI.finTxPage)||0)));
  const pageList=list.slice(UI.finTxPage*pageSize,UI.finTxPage*pageSize+pageSize);
  const byDay={};
  pageList.forEach(t=>{(byDay[t.date]=byDay[t.date]||[]).push(t);});
  $('#finTxList').innerHTML=Object.keys(byDay).length?Object.keys(byDay).map(d=>{
    const net=byDay[d].reduce((a,t)=>a+(t.ty==='in'?t.amt:-t.amt),0);
    const label=d===TODAY?'امروز':d===addDays(TODAY,-1)?'دیروز':jwd(d)+' '+jd(d);
    return `<div><div class="sec-h"><span style="font-weight:700;font-size:13px">${label}</span><span class="hint num" style="margin:0;color:${net>=0?'#2e9e62':'#d9534f'}">${net>=0?'+':''}${faNum(net)}</span></div>
    <div class="stack" style="gap:8px;margin-top:8px">${byDay[d].map(t=>`<div class="txrow">
      <span class="txico" style="background:${t.ty==='in'?'#2e9e62':'#d9534f'}">${t.ty==='in'?ic('trendUp'):ic('trendDown')}</span>
      <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(t.cat)}<span class="hint" style="font-weight:400"> · ${esc(t.t)}</span></div><div class="sub2 num">${jd(t.date)} · ${esc(finAccName(t.account))}</div></div>
      <b class="num ${t.ty==='in'?'fin-inc':'fin-out'}">${t.ty==='in'?'+':'−'}${faNum(t.amt)}</b>
      <span class="chips" style="margin:0"><button type="button" class="iconbtn" data-act="finTxEdit" data-id="${esc(t.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button><button type="button" class="iconbtn" data-act="finDelTx" data-id="${esc(t.id)}" title="حذف"><span class="ic">${IC.trash}</span></button></span>
    </div>`).join('')}</div></div>`;
  }).join(''):'<div class="empty">تراکنشی در این ماه نیست</div>';
  const txPager=$('#finTxPagination');
  if(txPager){
    const pageButton=(page,label,disabled,icon)=>`<button type="button" class="btn ghost sm" data-act="finTxPage" data-page="${page}" ${disabled?'disabled':''} aria-label="${label}">${ic(icon,'sm')} ${label}</button>`;
    txPager.innerHTML=pageButton(UI.finTxPage-1,'قبلی',UI.finTxPage===0,'chevR')+`<span class="hint num">صفحه ${fa(UI.finTxPage+1)} از ${fa(pageCount)}</span>`+pageButton(UI.finTxPage+1,'بعدی',UI.finTxPage>=pageCount-1,'chevL');
  }
  const debts=F.debts||[];
  const remOf=d=>Math.max(0,d.amt-(d.paid||0));
  const claimTot=debts.filter(d=>d.type==='طلب').reduce((a,d)=>a+remOf(d),0);
  const debtTot=debts.filter(d=>d.type==='بدهی').reduce((a,d)=>a+remOf(d),0);
  $('#debtTiles').innerHTML=`
    <div class="stat"><div class="big num fin-inc">${faNum(claimTot)}</div><div class="lbl">طلب من (دارم)</div></div>
    <div class="stat"><div class="big num fin-amber">${faNum(debtTot)}</div><div class="lbl">بدهی من (باید بدم)</div></div>
    <div class="stat"><div class="big num ${claimTot-debtTot>=0?'fin-inc':'fin-out'}">${faNum(claimTot-debtTot)}</div><div class="lbl">خالص</div></div>`;
  const df=UI.debtFilter||'باز';
  $('#debtFilterPills').innerHTML=['باز','تسویه شده','همه'].map(x=>`<button type="button" class="fpill ${df===x?'on':''}" data-act="debtFilter" data-f="${esc(x)}">${x}</button>`).join('');
  const dlist=debts.filter(d=>df==='همه'?true:df==='باز'?remOf(d)>0:remOf(d)===0);
  $('#debtList').innerHTML=dlist.length?dlist.map(d=>{
    const rem=remOf(d);
    const pct=d.amt?Math.round((d.paid||0)/d.amt*100):0;
    const settled=rem===0;
    let due='';
    if(d.deadline){
      const dd=Math.round((parseISO(d.deadline)-parseISO(TODAY))/864e5);
      due=dd<0?' · مهلت گذشته':dd===0?' · مهلت: امروز':' · '+fa(dd)+' روز تا مهلت';
    }
    return `<div class="debtcard" style="${settled?'opacity:.65':''}">
      <div style="display:flex;gap:10px;align-items:flex-start">
        <div class="chk ${settled?'on':''}" data-act="finDebtSettle" data-id="${esc(d.id)}" title="تسویه سریع">${ic('check')}</div>
        <div style="flex:1;min-width:0">
          <div class="sec-h"><span style="font-weight:700">${esc(d.who)}</span><span class="chip ${d.type==='بدهی'?'soon':'ok'}">${d.type==='بدهی'?'بدهی':'طلب'}</span><span class="chips" style="margin:0"><button type="button" class="iconbtn" data-act="finDebtEdit" data-id="${esc(d.id)}" title="ویرایش"><span class="ic">${IC.edit}</span></button><button type="button" class="iconbtn" data-act="finDebtDel" data-id="${esc(d.id)}" title="حذف"><span class="ic">${IC.trash}</span></button></span></div>
          ${d.t?`<div style="font-size:13px;margin-top:2px">${esc(d.t)}</div>`:''}
          <div class="hint num" style="margin-top:2px">${jd(d.date||TODAY)}${due} · ${esc(finAccName(d.account))}</div>
          <div class="pbar" style="height:6px;margin-top:8px"><i style="width:${pct}%;background:${d.type==='بدهی'?'#e8a13c':'#2e9e62'}"></i></div>
          <div class="hint num" style="margin-top:4px">پرداخت‌شده ${faNum(d.paid||0)} از ${faNum(d.amt)} · ${fa(pct)}٪</div>
        </div>
        <div style="text-align:left;flex:none"><b class="num" style="font-size:15px">${faNum(rem)}</b><div class="hint" style="font-size:10.5px">تومان مانده</div>
        ${!settled?`<button type="button" class="btn ghost sm" data-act="finDebtPay" data-id="${esc(d.id)}" style="margin-top:6px">ثبت پرداخت</button>`:'<span class="chip ok" style="margin-top:6px">تسویه شد</span>'}
        </div>
      </div></div>`;
  }).join(''):'<div class="empty">قرضی در این فیلتر نیست</div>';
}
document.addEventListener('change',e=>{
  if(e.target.id==='finMonthJumpDate'&&e.target.value){
    const cur=jparts(parseISO(TODAY)),picked=jparts(parseISO(e.target.value));
    UI.finOff=(picked.y-cur.y)*12+(picked.m-cur.m);
    UI.finTxPage=0;
    renderFinance();
  }
  if(e.target.id==='finMonthSel'||e.target.id==='finYearSel'){
    const cur=jparts(parseISO(TODAY));
    const y=+($('#finYearSel').value||cur.y),m=+($('#finMonthSel').value||cur.m);
    UI.finOff=(y-cur.y)*12+(m-cur.m);
    UI.finTxPage=0;
    renderFinance();
  }
});
document.addEventListener('input',e=>{
  if(['fmAmt','trAmt','acBal','dbAmt','bgCap'].includes(e.target.id)){
    const v=parseAmt(e.target.value);
    e.target.value=v?Number(v).toLocaleString('fa-IR'):'';
  }
});
/* مودال تراکنش */
let TXEDIT={id:null,ty:'out',cat:''};
function renderFmCats(){
  const cats=finCats(TXEDIT.ty);
  const extra=S.finance.extraCats||[];
  $('#fmCats').innerHTML=cats.map(c=>`<span class="fpill ${TXEDIT.cat===c?'on':''}" data-act="finCatPick" data-c="${esc(c)}" style="cursor:pointer">${esc(c)}${extra.includes(c)?` <button type="button" class="del" data-act="finCatDel" data-c="${esc(c)}" aria-label="حذف دسته ${esc(c)}" style="padding:0 1px">${ic('x','sm')}</button>`:''}</span>`).join('')+`<button type="button" class="fpill" data-act="finCatAdd">＋</button>`;
}
function openTxModal(ty,id){
  TXEDIT={id:id||null,ty:ty||'out',cat:''};
  const t=id?S.finance.tx.find(x=>x.id===id):null;
  if(t){TXEDIT.ty=t.ty;TXEDIT.cat=t.cat;}
  $('#fmHead').textContent=t?(t.ty==='in'?'ویرایش درآمد':'ویرایش خرج'):(TXEDIT.ty==='in'?'ثبت درآمد':'ثبت خرج');
  $('#fmAmt').value=t?faNum(t.amt):'';
  $('#fmTitle').value=t?t.t:'';
  const accs=finAccounts();
  $('#fmAccount').innerHTML=accs.map(a=>`<option value="${esc(a.id)}" ${t&&t.account===a.id?'selected':''}>${esc(a.name)}</option>`).join('');
  if(!t)$('#fmAccount').value=finPrimaryId();
  $('#fmDesc').value=t?(t.desc||''):'';
  $('#fmDate').value=t?(t.date||TODAY):TODAY;
  $('#fmRepeat').checked=false;
  $('#fmRepeat').closest('label').style.display=t?'none':'flex';
  renderFmCats();
  $('#txModal').classList.add('open');
}
$('#txModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const amt=parseAmt($('#fmAmt').value);
  if(!amt){toast('مبلغ رو بنویس');return;}
  const cat=TXEDIT.cat||finCats(TXEDIT.ty)[0];
  const title=$('#fmTitle').value.trim()||cat;
  const data={t:title,cat,ty:TXEDIT.ty,amt,date:$('#fmDate').value||TODAY,account:$('#fmAccount').value||finPrimaryId(),desc:$('#fmDesc').value.trim()};
  const F=S.finance;
  if(TXEDIT.id){
    const old=F.tx.find(x=>x.id===TXEDIT.id);
    let pairEdited=false;
    if(old&&old.cat==='انتقال'){
      const pair=finTransferPair(old);
      if(pair.length===2&&pair.some(x=>x.ty==='out')&&pair.some(x=>x.ty==='in')){
        const out=pair.find(x=>x.ty==='out'),inc=pair.find(x=>x.ty==='in');
        const selectedOut=old.ty==='out';
        const outAccount=finAccById(selectedOut?data.account:out.account)||finAccounts()[0];
        const inAccount=finAccById(selectedOut?inc.account:data.account)||finAccounts()[0];
        if(!outAccount||!inAccount||outAccount.id===inAccount.id){toast('حساب مبدأ و مقصد نباید یکی باشه');return;}
        pair.forEach(x=>finApplyTx(x,-1));
        const transferId=out.transferId||inc.transferId||'tr'+Date.now();
        Object.assign(out,{transferId,t:'انتقال به '+inAccount.name,cat:'انتقال',ty:'out',amt:data.amt,date:data.date,account:outAccount.id,desc:data.desc});
        Object.assign(inc,{transferId,t:'انتقال از '+outAccount.name,cat:'انتقال',ty:'in',amt:data.amt,date:data.date,account:inAccount.id,desc:data.desc});
        pair.forEach(x=>finApplyTx(x,1));
        pairEdited=true;
      }
    }
    if(old&&!pairEdited){finApplyTx(old,-1);Object.assign(old,data);finApplyTx(old,1);}
    toast('تراکنش به‌روزرسانی شد');
  }else{
    const tx={id:'tx'+Date.now(),...data};
    if($('#fmRepeat').checked){
      const tpl={id:'rep'+Date.now(),ty:tx.ty,cat:tx.cat,t:tx.t,amt:tx.amt,account:tx.account,desc:tx.desc,date:tx.date,day:jparts(parseISO(tx.date)).d};
      F.repTpl=F.repTpl||[];
      F.repTpl.push(tpl);
      const j=jparts(parseISO(tx.date));
      tx.repKey=tpl.id+'|'+j.y+'-'+j.m;
    }
    F.tx.push(tx);
    finApplyTx(tx,1);
    toast('ثبت شد');
  }
  closeModalById('txModal');
  save();
});
/* مودال انتقال */
function openTransferModal(){
  const accs=finAccounts();
  const opts=sel=>accs.map(a=>`<option value="${esc(a.id)}" ${a.id===sel?'selected':''}>${esc(a.name)}</option>`).join('');
  $('#trFrom').innerHTML=opts(finPrimaryId());
  const other=accs.find(a=>a.id!==finPrimaryId())||accs[0];
  $('#trTo').innerHTML=opts(other?other.id:finPrimaryId());
  $('#trAmt').value='';
  $('#trDesc').value='';
  $('#trDate').value=TODAY;
  $('#transferModal').classList.add('open');
}
$('#transferModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const amt=parseAmt($('#trAmt').value);
  if(!amt){toast('مبلغ رو بنویس');return;}
  const fromId=$('#trFrom').value,toId=$('#trTo').value;
  if(fromId===toId){toast('حساب مبدأ و مقصد نباید یکی باشه');return;}
  const from=finAccById(fromId),to=finAccById(toId);
  if(!from||!to)return;
  const date=$('#trDate').value||TODAY;
  const desc=$('#trDesc').value.trim();
  from.bal=(from.bal||0)-amt;
  to.bal=(to.bal||0)+amt;
  const uid=Date.now().toString(36)+Math.random().toString(36).slice(2,8),transferId='tr'+uid;
  S.finance.tx.push({id:'tx'+uid+'a',transferId,t:'انتقال به '+to.name,cat:'انتقال',ty:'out',amt,date,account:fromId,desc});
  S.finance.tx.push({id:'tx'+uid+'b',transferId,t:'انتقال از '+from.name,cat:'انتقال',ty:'in',amt,date,account:toId,desc});
  if(typeof finInvalidateRepIndex==='function')finInvalidateRepIndex();
  closeModalById('transferModal');
  toast('انتقال ثبت شد');
  save();
});
/* مودال حساب */
const FIN_ACC_ICONS=['landmark','creditCard','coins','piggy','wallet','trendUp','banknote','receipt','gift','plane','car','home','utensils','gradCap','pill','star'];
let ACCEDIT={id:null,icon:'creditCard'};
function renderAcIcons(){
  $('#acIcons').innerHTML=FIN_ACC_ICONS.map(ic2=>`<button type="button" class="${ACCEDIT.icon===ic2?'sel':''}" data-act="acIconPick" data-ic="${ic2}" aria-label="انتخاب آیکون ${ic2}" aria-pressed="${ACCEDIT.icon===ic2}">${symIcon(ic2)}</button>`).join('');
}
function openAccountModal(id){
  ACCEDIT.id=id||null;
  const a=id?finAccById(id):null;
  $('#acHead').textContent=a?'ویرایش حساب':'حساب جدید';
  $('#acName').value=a?a.name:'';
  $('#acBal').value=a?faNum(a.bal||0):'';
  ACCEDIT.icon=a?(iconKeyOf(a.icon||'creditCard')||'creditCard'):'creditCard';
  renderAcIcons();
  $('#accountModal').classList.add('open');
  setTimeout(()=>$('#acName').focus(),60);
}
$('#accountModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#acName').value.trim();
  if(!name){toast('نام حساب رو بنویس');return;}
  const bal=parseAmt($('#acBal').value);
  if(ACCEDIT.id){
    const a=finAccById(ACCEDIT.id);
    if(a){a.name=name;a.bal=bal;a.icon=ACCEDIT.icon;}
    toast('حساب به‌روزرسانی شد');
  }else{
    finAccounts().push({id:'acc'+Date.now(),name,bal,icon:ACCEDIT.icon});
    toast('حساب جدید اضافه شد');
  }
  closeModalById('accountModal');
  save();
});
/* مودال قرض */
let DEBTEDIT={id:null,ty:'طلب'};
function openDebtModal(ty,id){
  DEBTEDIT={id:id||null,ty:ty||'طلب'};
  const d=id?S.finance.debts.find(x=>x.id===id):null;
  if(d)DEBTEDIT.ty=d.type;
  $('#dbHead').textContent=d?'ویرایش قرض':(DEBTEDIT.ty==='طلب'?'قرض دادم (طلب)':'قرض گرفتم (بدهی)');
  $('#dbWho').value=d?d.who:'';
  $('#dbAmt').value=d?faNum(d.amt):'';
  const accs=finAccounts();
  $('#dbAccount').innerHTML=accs.map(a=>`<option value="${esc(a.id)}" ${d&&d.account===a.id?'selected':''}>${esc(a.name)}</option>`).join('');
  if(!d)$('#dbAccount').value=finPrimaryId();
  $('#dbDesc').value=d?(d.t||''):'';
  $('#dbDate').value=d?(d.date||TODAY):TODAY;
  $('#dbDeadline').value=d?(d.deadline||''):'';
  $('#debtModal').classList.add('open');
}
$('#debtModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const who=$('#dbWho').value.trim();
  const amt=parseAmt($('#dbAmt').value);
  if(!who){toast('طرف حساب رو بنویس');return;}
  if(!amt){toast('مبلغ رو بنویس');return;}
  const data={who,amt,account:$('#dbAccount').value||finPrimaryId(),t:$('#dbDesc').value.trim(),date:$('#dbDate').value||TODAY,deadline:$('#dbDeadline').value||null,type:DEBTEDIT.ty};
  if(DEBTEDIT.id){
    const d=S.finance.debts.find(x=>x.id===DEBTEDIT.id);
    if(d){
      const paid=d.paid||0;
      finDebtAdjust(d,-paid);
      Object.assign(d,data);
      finDebtAdjust(d,paid);
    }
    toast('قرض به‌روزرسانی شد');
  }else{
    S.finance.debts.unshift({id:'db'+Date.now(),paid:0,...data});
    toast('قرض ثبت شد');
  }
  closeModalById('debtModal');
  save();
});
function finDebtAdjust(d,delta){
  const a=finAccounts().find(x=>x.id===d.account||x.name===d.account)||finAccounts()[0];
  if(!a)return;
  a.bal=(a.bal||0)+(d.type==='بدهی'?-delta:delta);
}
/* مودال بودجه */
function openBudgetModal(){
  $('#bgCat').innerHTML=finCats('out').map(c=>`<option>${esc(c)}</option>`).join('');
  $('#bgCap').value='';
  $('#budgetModal').classList.add('open');
}
$('#budgetModalForm').addEventListener('submit',e=>{
  e.preventDefault();
  const cap=parseAmt($('#bgCap').value);
  if(!cap){toast('سقف بودجه رو بنویس');return;}
  const cat=$('#bgCat').value;
  const F=S.finance;
  if(!F.budgets)F.budgets=[];
  const ex=F.budgets.find(b=>b.cat===cat);
  if(ex)ex.cap=cap;else F.budgets.push({cat,cap});
  closeModalById('budgetModal');
  toast('بودجه تنظیم شد');
  save();
});

/* ── آمار پیشرفته ── */
