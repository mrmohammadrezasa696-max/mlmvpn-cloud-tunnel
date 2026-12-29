/* E7 extraction (verbatim move from inline script; behavior unchanged) */
/* ── پومودورو ── */
let POMO={mode:'focus',left:25*60,running:false,timer:null};
const POMO_DUR={focus:25*60,short:5*60,long:15*60};
function pomoSessionsToday(){const l=S.log[TODAY];return l&&l.pomoSessions?l.pomoSessions:0;}
function pomoFinish(){
  POMO.running=false;clearInterval(POMO.timer);POMO.timer=null;
  const cat=$('#pomoCatSel').value||'study';
  const mins=Math.round(POMO_DUR[POMO.mode]/60);
  addMinutes(TODAY,cat,mins);
  const l=ensureLog(TODAY);
  l.pomoSessions=(l.pomoSessions||0)+1;
  award(TODAY,'pomo:'+Date.now(),POMO.mode==='focus'?15:5);
  toast('جلسه تموم شد · '+fa(mins)+' دقیقه ثبت شد');
  POMO.left=POMO_DUR[POMO.mode];
  save();
}

/* ═══ رویدادها ═══ */
/* ── هفته (جدول/فهرست + انتقال ناتموم‌ها) ── */
function renderPomo(){
  const m=Math.floor(POMO.left/60),s=POMO.left%60;
  const pt=$('#pomoTime');if(pt)pt.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  const sess=pomoSessionsToday();
  const cyc=(sess%6)+1;
  const cl=$('#pomoCycleLabel');if(cl)cl.textContent='دور '+fa(cyc)+' · '+fa(sess)+' جلسه امروز';
  const pd=$('#pomoDots');if(pd)pd.innerHTML=Array.from({length:6},(_,i)=>`<i class="${i<cyc?'on':''}"></i>`).join('');
  document.querySelectorAll('[data-pmode]').forEach(b=>b.classList.toggle('on',b.dataset.pmode===POMO.mode));
  const st=$('#pomoStart');if(st)st.textContent=POMO.running?'توقف':'شروع ▷';
  const pc=$('#pomoCatSel');
  if(pc){const v=pc.value;pc.innerHTML=effCats().map(c=>`<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('');pc.value=(v&&effCats().some(c=>c.id===v))?v:(effCats().some(c=>c.id==='study')?'study':((effCats()[0]||{}).id||''));}
  const f1=$('#pomoStatFocus'),f2=$('#pomoStatShort'),f3=$('#pomoStatLong');
  if(f1)f1.textContent=fa(POMO_DUR.focus/60);
  if(f2)f2.textContent=fa(POMO_DUR.short/60);
  if(f3)f3.textContent=fa(POMO_DUR.long/60);
}
$('#pomoClose')?.addEventListener('click',()=>{const p=$('#pomoPanel');if(p)p.classList.remove('open');});
