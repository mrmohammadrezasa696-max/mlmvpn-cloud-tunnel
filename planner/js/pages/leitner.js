/* Card-based Leitner box.
   Cards live in S.leitner so they are included in the planner's existing
   local persistence and JSON backup/import.  The older topic-based Review
   tab is intentionally left untouched. */
(function(){
  'use strict';

  const BOX_COUNT=5;
  const INTERVALS=[1,2,4,8,16];
  const DEFAULT_CATEGORY='بدون درس';

  if(typeof UI!=='undefined')Object.assign(UI,{
    leitnerCategory:'all',
    leitnerBox:'all',
    leitnerQuery:'',
    leitnerEditing:null,
    leitnerSaveNext:false,
    leitnerReview:null,
  });

  function leitnerUid(){return 'lt-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
  function leitnerText(value){return value==null?'':String(value);}
  function leitnerClampBox(value){return Math.max(1,Math.min(BOX_COUNT,Math.round(Number(value)||1)));}
  function leitnerValidDate(value){
    const valueText=leitnerText(value);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(valueText))return false;
    const parsed=parseISO(valueText);
    return !isNaN(parsed.getTime())&&iso(parsed)===valueText;
  }
  function normalizeCard(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const question=leitnerText(raw.question!=null?raw.question:(raw.title!=null?raw.title:(raw.t!=null?raw.t:raw.front))).trim();
    const answer=leitnerText(raw.answer!=null?raw.answer:(raw.back!=null?raw.back:(raw.a!=null?raw.a:raw.backText))).trim();
    if(!question&&!answer)return null;
    const archived=!!raw.archived||Number(raw.box)===6;
    const dueValue=raw.due!=null?raw.due:(raw.date!=null?raw.date:raw.nextReview);
    const due=archived?null:(leitnerValidDate(dueValue)?dueValue:TODAY);
    return {
      ...raw,
      id:String(raw.id||leitnerUid()),
      question:question||'بدون سؤال',
      answer,
      category:leitnerText(raw.category!=null?raw.category:(raw.course!=null?raw.course:raw.subject)).trim()||DEFAULT_CATEGORY,
      box:archived?BOX_COUNT:leitnerClampBox(raw.box),
      archived,
      due,
      correct:Math.max(0,Math.round(Number(raw.correct)||0)),
      wrong:Math.max(0,Math.round(Number(raw.wrong)||0)),
      lastReview:leitnerValidDate(raw.lastReview)?raw.lastReview:null,
      history:Array.isArray(raw.history)?raw.history:[],
      createdAt:raw.createdAt||new Date().toISOString(),
      updatedAt:raw.updatedAt||null,
    };
  }
  function normalizeEvent(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const date=leitnerValidDate(raw.date)?raw.date:TODAY;
    return {
      ...raw,
      id:String(raw.id||leitnerUid()),
      cardId:String(raw.cardId!=null?raw.cardId:(raw.taskId!=null?raw.taskId:'')),
      date,
      result:raw.result==='bad'?'bad':'good',
      fromBox:leitnerClampBox(raw.fromBox),
      toBox:leitnerClampBox(raw.toBox),
      nextReview:leitnerValidDate(raw.nextReview)?raw.nextReview:null,
    };
  }
  function leitnerState(){
    if(typeof S==='undefined'||!S)return null;
    if(!S.leitner||typeof S.leitner!=='object'||Array.isArray(S.leitner))S.leitner={cards:[],categories:[],reviewLog:[]};
    if(!Array.isArray(S.leitner.cards))S.leitner.cards=[];
    if(!Array.isArray(S.leitner.categories))S.leitner.categories=[];
    if(!Array.isArray(S.leitner.reviewLog))S.leitner.reviewLog=[];
    S.leitner.cards=S.leitner.cards.map(normalizeCard).filter(Boolean);
    S.leitner.reviewLog=S.leitner.reviewLog.map(normalizeEvent).filter(Boolean);
    const categories=new Set();
    S.leitner.categories.forEach(category=>{
      const name=leitnerText(category&&typeof category==='object'?category.name:category).trim();
      if(name)categories.add(name);
    });
    S.leitner.cards.forEach(card=>categories.add(card.category));
    S.leitner.categories=[...categories];
    return S;
  }
  function cards(){const s=leitnerState();return s?s.leitner.cards:[];}
  function findCard(id){return cards().find(card=>String(card.id)===String(id))||null;}
  function categories(){return leitnerState()?leitnerState().leitner.categories.slice().sort((a,b)=>a.localeCompare(b,'fa')):[];}
  function leitnerDateLabel(date){return leitnerValidDate(date)?jd(date):'بدون نوبت';}
  function leitnerRelativeLabel(date){
    if(!leitnerValidDate(date))return 'بدون نوبت';
    const diff=Math.round((parseISO(date)-parseISO(TODAY))/86400000);
    if(diff<0)return fa(Math.abs(diff))+' روز عقب';
    if(diff===0)return 'امروز';
    if(diff===1)return 'فردا';
    return fa(diff)+' روز بعد';
  }
  function boxLabel(card){return card.archived?'بایگانی':'خونه‌ی '+fa(card.box);}
  function scopedCards(includeQuery){
    let list=cards();
    const category=UI.leitnerCategory||'all',box=UI.leitnerBox||'all',query=leitnerText(UI.leitnerQuery).trim().toLocaleLowerCase('fa');
    if(category!=='all')list=list.filter(card=>card.category===category);
    if(box==='archived')list=list.filter(card=>card.archived);
    else if(box!=='all')list=list.filter(card=>!card.archived&&card.box===Number(box));
    if(includeQuery&&query)list=list.filter(card=>[card.question,card.answer,card.category].join(' ').toLocaleLowerCase('fa').includes(query));
    return list.slice().sort((a,b)=>{
      if(a.archived!==b.archived)return a.archived?1:-1;
      const ad=a.due||'9999-12-31',bd=b.due||'9999-12-31';
      return ad.localeCompare(bd)||a.box-b.box||leitnerText(a.createdAt).localeCompare(leitnerText(b.createdAt));
    });
  }
  function dueInScope(){return scopedCards(false).filter(card=>!card.archived&&leitnerValidDate(card.due)&&card.due<=TODAY);}
  function reviewQueue(){return dueInScope().slice().sort((a,b)=>a.box-b.box||leitnerText(a.due).localeCompare(leitnerText(b.due))||leitnerText(a.createdAt).localeCompare(leitnerText(b.createdAt)));}
  function nextDue(){return scopedCards(false).filter(card=>!card.archived&&leitnerValidDate(card.due)&&card.due>TODAY).map(card=>card.due).sort()[0]||null;}
  function currentStreak(){
    const days=new Set(leitnerState().leitner.reviewLog.filter(event=>event.result==='good'&&leitnerValidDate(event.date)).map(event=>event.date));
    let cursor=days.has(TODAY)?TODAY:addDays(TODAY,-1),streak=0;
    while(days.has(cursor)){streak++;cursor=addDays(cursor,-1);}
    return streak;
  }
  function leitnerReviewStats(){
    const s=leitnerState(),todayLog=s.leitner.reviewLog.filter(event=>event.date===TODAY),correct=todayLog.filter(event=>event.result==='good').length;
    const boxes={archived:0};for(let i=1;i<=BOX_COUNT;i++)boxes[i]=0;
    s.leitner.cards.forEach(card=>{if(card.archived)boxes.archived++;else boxes[card.box]=(boxes[card.box]||0)+1;});
    return{
      due:s.leitner.cards.filter(card=>!card.archived&&leitnerValidDate(card.due)&&card.due<=TODAY).length,
      accuracy:todayLog.length?Math.round(correct/todayLog.length*100):0,
      answers:todayLog.length,
      streak:currentStreak(),
      boxes,
    };
  }
  function leitnerStatCard(label,value,key){return `<div class="leitner-stat" data-leitner-stat="${key}"><strong class="num">${fa(value)}</strong><span>${esc(label)}</span></div>`;}
  function boxButton(box,count,label){
    const selected=String(UI.leitnerBox||'all')===String(box);
    return `<button type="button" class="leitner-box ${selected?'on':''}" data-leitner-act="boxFilter" data-box="${esc(box)}" aria-pressed="${selected?'true':'false'}"><strong class="num">${fa(count)}</strong><span>${esc(label)}</span></button>`;
  }
  function categoryButton(value,label){
    const selected=(UI.leitnerCategory||'all')===value;
    return `<button type="button" class="leitner-category ${selected?'on':''}" data-leitner-act="categoryFilter" data-category="${esc(value)}" aria-pressed="${selected?'true':'false'}">${esc(label)}</button>`;
  }
  function cardRow(card){
    const due=!card.archived&&leitnerValidDate(card.due)&&card.due<=TODAY;
    return `<article class="leitner-row ${card.archived?'is-archived':''}" data-leitner-card="${esc(card.id)}">
      <div class="leitner-row-main">
        <span class="leitner-row-box ${card.archived?'archived':''}">${card.archived?ic('archive','sm'):''}<b class="num">${card.archived?'':fa(card.box)}</b><span>${esc(boxLabel(card))}</span></span>
        <div class="leitner-row-copy">
          <div class="leitner-row-question" dir="auto">${esc(card.question)}</div>
          <div class="leitner-row-answer" dir="auto">${esc(card.answer||'جوابی ثبت نشده')}</div>
          <div class="leitner-row-meta"><span>${esc(card.category)}</span><span class="num">${esc(leitnerDateLabel(card.due))}</span><span class="num">${fa(card.correct)} درست · ${fa(card.wrong)} غلط</span></div>
        </div>
      </div>
      <div class="leitner-row-actions">
        ${due?`<button type="button" class="btn ghost sm" data-leitner-act="reviewOne" data-id="${esc(card.id)}">${ic('play','sm')} مرور</button>`:''}
        <button type="button" class="iconbtn" data-leitner-act="editCard" data-id="${esc(card.id)}" aria-label="ویرایش کارت" title="ویرایش">${ic('edit','sm')}</button>
        <button type="button" class="iconbtn leitner-delete" data-leitner-act="deleteCard" data-id="${esc(card.id)}" aria-label="حذف کارت" title="حذف">${ic('trash','sm')}</button>
      </div>
    </article>`;
  }
  function dashboardHtml(){
    const s=leitnerState(),stats=leitnerReviewStats(),rows=scopedCards(true),due=dueInScope(),next=nextDue(),cats=categories();
    const category=UI.leitnerCategory||'all';
    const scopeLabel=category==='all'?'همه درس‌ها':category;
    const boxButtons=Array.from({length:BOX_COUNT},(_,i)=>i+1).map(box=>boxButton(box,stats.boxes[box]||0,'خونه‌ی '+fa(box))).join('')+boxButton('archived',stats.boxes.archived,'بایگانی');
    const reviewBanner=due.length?`<div class="leitner-review-banner"><div><strong>${fa(due.length)} کارت نوبت مرورش</strong><span>${esc(scopeLabel)}، اول خونه‌های پایین‌تر</span></div><button type="button" class="btn sm" data-leitner-act="startReview">${ic('play','sm')} شروع مرور</button></div>`:`<div class="leitner-review-banner is-empty"><div><strong>${ic('check','sm')} امروز کارتی برای مرور نیست</strong><span>${next?'نوبت بعدی: '+esc(leitnerDateLabel(next)):'با افزودن کارت، مرور از همین‌جا شروع می‌شود.'}</span></div></div>`;
    return `<div class="leitner-panel">
      <div class="leitner-head">
        <div class="leitner-title-group"><span class="leitner-title-icon">${ic('repeat')}</span><div><h2>جعبه لایتنر</h2><p>سؤال و جواب، به‌ترتیب و بدون سردرگمی.</p></div></div>
        <div class="leitner-head-actions"><button type="button" class="btn ghost sm" data-leitner-act="newBulk">${ic('list','sm')} چند کارت با هم</button><button type="button" class="btn sm" data-leitner-act="newCard">${ic('plus','sm')} کارت تازه</button></div>
      </div>
      <p class="leitner-help">هر کارت یه سؤال و جوابه. اگر بلد باشی، میره خونه‌ی بعد و دیرتر برمی‌گرده (۱، ۲، ۴، ۸، ۱۶ روز)؛ اگر بلد نباشی، برمی‌گرده خونه‌ی یک.</p>
      <div class="leitner-stats">${leitnerStatCard('مرور امروز',stats.due,'due')}${leitnerStatCard('درست امروز',stats.accuracy+'٪','accuracy')}${leitnerStatCard('روز پشت سر هم',stats.streak,'streak')}</div>
      <div class="leitner-boxes" aria-label="فیلتر جعبه‌ها">${boxButtons}</div>
      <div class="leitner-category-filters" role="group" aria-label="فیلتر درس‌ها">${categoryButton('all','همه درس‌ها')}${cats.map(category=>categoryButton(category,category)).join('')}</div>
      ${reviewBanner}
      <div class="leitner-list-head"><div><h3>${rows.length?'همه‌ی کارت‌ها':'کارت‌ها'}</h3><span class="hint num">${fa(rows.length)} کارت</span></div><input id="leitnerSearch" type="search" value="${esc(UI.leitnerQuery||'')}" placeholder="جستجو..." aria-label="جستجوی کارت‌های لایتنر"></div>
      <div class="leitner-list">${rows.length?rows.map(cardRow).join(''):`<div class="leitner-empty"><span>${ic('bookOpen')}</span><strong>${cards().length?'کارتی با این فیلتر پیدا نشد':'هنوز کارتی ثبت نشده است'}</strong><p>${cards().length?'فیلتر یا جستجو را تغییر بده.':'اولین سؤال و جواب را اضافه کن تا مرور شروع شود.'}</p><button type="button" class="btn sm" data-leitner-act="newCard">${ic('plus','sm')} کارت تازه</button></div>`}</div>
      <p class="leitner-save-note">کارت‌ها و تاریخچه‌ی مرور در بکاپ JSON همین پلنر ذخیره می‌شوند.</p>
    </div>`;
  }
  function reviewHtml(){
    const session=UI.leitnerReview;
    if(!session)return dashboardHtml();
    if(session.done||session.index>=session.ids.length)return `<div class="leitner-panel leitner-complete"><div class="leitner-complete-emoji" aria-hidden="true">${ic('party')}</div><h2>مرور امروز تموم شد</h2><p>${fa(session.total)} کارت، ${fa(session.correct)} بلد بودی</p><button type="button" class="btn" data-leitner-act="finishReview">باشه</button></div>`;
    const card=findCard(session.ids[session.index]);
    if(!card){session.index++;session.flipped=false;if(session.index>=session.ids.length)session.done=true;return reviewHtml();}
    const flipped=!!session.flipped;
    return `<div class="leitner-panel leitner-review">
      <div class="leitner-review-top"><span>${esc(card.category)} · ${esc(boxLabel(card))}</span><span class="num">${fa(session.index+1)} از ${fa(session.total)}</span></div>
      <div class="leitner-flashcard" ${!flipped?'data-leitner-act="flip" role="button" tabindex="0" aria-label="نمایش جواب"':''}>
        <div class="leitner-flash-question" dir="auto">${esc(card.question)}</div>
        ${flipped?`<div class="leitner-flash-answer" dir="auto">${esc(card.answer||'جوابی ثبت نشده')}</div>`:''}
      </div>
      ${!flipped?`<button type="button" class="btn leitner-reveal" data-leitner-act="flip">${ic('bookOpen','sm')} جواب رو نشون بده</button>`:`<div class="leitner-answer-actions"><button type="button" class="btn leitner-good" data-leitner-act="answerGood">${ic('check','sm')} بلد بودم</button><button type="button" class="btn leitner-bad" data-leitner-act="answerBad">${ic('x','sm')} بلد نبودم</button></div>`}
      <button type="button" class="btn ghost sm leitner-later" data-leitner-act="reviewLater">بعدأ ادامه می‌دم</button>
    </div>`;
  }
  function renderLeitner(){
    const root=$('#leitnerRoot');if(!root)return;
    root.innerHTML=UI.leitnerReview?reviewHtml():dashboardHtml();
    refreshCategoryOptions();
  }
  function refreshCategoryOptions(){
    const list=$('#leitnerCategoryOptions');if(!list)return;
    list.innerHTML=categories().map(category=>`<option value="${esc(category)}"></option>`).join('');
  }
  function leitnerOpenModal(id){const modal=document.getElementById(id);if(modal)modal.classList.add('open');if(window.syncPolishUI)window.syncPolishUI();}
  function leitnerCloseModal(id){const modal=document.getElementById(id);if(modal)modal.classList.remove('open');if(typeof closeModalById==='function')closeModalById(id);}
  function leitnerSetValue(selector,value){const el=$(selector);if(!el)return;if(el.matches('input,textarea,select'))el.value=value==null?'':value;else el.textContent=value==null?'':value;}
  function openCardEditor(idValue){
    const card=idValue?findCard(idValue):null;
    UI.leitnerEditing=card?String(card.id):null;UI.leitnerSaveNext=false;
    const form=$('#leitnerCardForm');if(!form)return;
    form.reset();
    leitnerSetValue('#leitnerCardModalTitle',card?'ویرایش کارت':'کارت تازه');
    leitnerSetValue('#ltQuestion',card?card.question:'');
    leitnerSetValue('#ltAnswer',card?card.answer:'');
    const defaultCategory=UI.leitnerCategory!=='all'?UI.leitnerCategory:'';
    leitnerSetValue('#ltCategory',card?card.category:defaultCategory);
    refreshCategoryOptions();leitnerOpenModal('leitnerCardModal');
    setTimeout(()=>{const input=$('#ltQuestion');if(input)input.focus();},60);
  }
  function openBulkEditor(){
    UI.leitnerSaveNext=false;const form=$('#leitnerBulkForm');if(!form)return;
    form.reset();leitnerSetValue('#ltBulkCategory',UI.leitnerCategory!=='all'?UI.leitnerCategory:'');refreshCategoryOptions();leitnerOpenModal('leitnerBulkModal');
    setTimeout(()=>{const input=$('#ltBulkCards');if(input)input.focus();},60);
  }
  function rememberCategory(category){const name=leitnerText(category).trim()||DEFAULT_CATEGORY;if(!S.leitner.categories.includes(name))S.leitner.categories.push(name);return name;}
  function newCard(question,answer,category){
    const now=new Date().toISOString();
    const card={id:leitnerUid(),question:leitnerText(question).trim(),answer:leitnerText(answer).trim(),category:rememberCategory(category),box:1,archived:false,due:TODAY,correct:0,wrong:0,lastReview:null,history:[],createdAt:now,updatedAt:null};
    S.leitner.cards.push(card);return card;
  }
  function saveCardForm(saveNext){
    const s=leitnerState();if(!s)return;
    const question=leitnerText($('#ltQuestion')&&$('#ltQuestion').value).trim(),answer=leitnerText($('#ltAnswer')&&$('#ltAnswer').value).trim(),category=leitnerText($('#ltCategory')&&$('#ltCategory').value).trim()||DEFAULT_CATEGORY;
    if(!question||!answer){toast('سؤال و جواب کارت را بنویس');return;}
    const existing=UI.leitnerEditing?findCard(UI.leitnerEditing):null;
    if(existing){
      existing.question=question;existing.answer=answer;existing.category=rememberCategory(category);existing.updatedAt=new Date().toISOString();
      if(!leitnerValidDate(existing.due)&&!existing.archived)existing.due=TODAY;
    }else newCard(question,answer,category);
    UI.leitnerEditing=null;UI.leitnerSaveNext=false;
    if(saveNext&&!existing){
      const form=$('#leitnerCardForm');if(form)form.reset();leitnerSetValue('#ltCategory',category);refreshCategoryOptions();
      save();toast('کارت اضافه شد؛ کارت بعدی');setTimeout(()=>{const input=$('#ltQuestion');if(input)input.focus();},60);return;
    }
    leitnerCloseModal('leitnerCardModal');save();toast(existing?'کارت به‌روزرسانی شد':'کارت اضافه شد');
  }
  function parseBulk(value){
    const valid=[],invalid=[];
    leitnerText(value).split(/\r?\n/).forEach((line,index)=>{
      const source=line.trim();if(!source)return;
      const separator=source.includes('>')?'>':(source.includes('=')?'=':(source.includes('|')?'|':null));
      if(!separator){invalid.push(index+1);return;}
      const parts=source.split(separator),question=parts.shift().trim(),answer=parts.join(separator).trim();
      if(!question||!answer)invalid.push(index+1);else valid.push({question,answer});
    });
    return{valid,invalid};
  }
  function saveBulkForm(){
    const s=leitnerState();if(!s)return;
    const category=leitnerText($('#ltBulkCategory')&&$('#ltBulkCategory').value).trim()||DEFAULT_CATEGORY,parsed=parseBulk($('#ltBulkCards')&&$('#ltBulkCards').value);
    if(!parsed.valid.length){toast('حداقل یک خطِ «سوال > جواب» وارد کن');return;}
    parsed.valid.forEach(card=>newCard(card.question,card.answer,category));
    leitnerCloseModal('leitnerBulkModal');save();toast(fa(parsed.valid.length)+' کارت اضافه شد'+(parsed.invalid.length?'؛ '+fa(parsed.invalid.length)+' خط نادیده گرفته شد':''));
  }
  function startReview(ids){
    const queue=ids&&ids.length?ids.map(id=>findCard(id)).filter(Boolean).map(card=>String(card.id)):reviewQueue().map(card=>String(card.id));
    if(!queue.length){toast('برای این فیلتر کارتی برای مرور نیست');return;}
    UI.leitnerReview={ids:queue,index:0,flipped:false,correct:0,wrong:0,total:queue.length,done:false};renderLeitner();
  }
  function answerCurrent(good){
    const session=UI.leitnerReview;if(!session||session.done)return;
    const card=findCard(session.ids[session.index]);if(!card){session.index++;session.flipped=false;if(session.index>=session.ids.length)session.done=true;renderLeitner();return;}
    const fromBox=card.box,wasArchived=card.archived;
    if(good){
      card.box=Math.min(BOX_COUNT,fromBox+1);card.archived=wasArchived||fromBox>=BOX_COUNT;
      card.due=card.archived?null:addDays(TODAY,INTERVALS[card.box-1]);card.correct++;card.lastReview=TODAY;
      card.history.push({date:TODAY,result:'good',fromBox,toBox:card.box,nextReview:card.due});
    }else{
      card.box=1;card.archived=false;card.due=TODAY;card.wrong++;card.lastReview=TODAY;
      card.history.push({date:TODAY,result:'bad',fromBox,toBox:1,nextReview:TODAY});
    }
    const event={id:leitnerUid(),cardId:String(card.id),date:TODAY,result:good?'good':'bad',fromBox,toBox:card.box,nextReview:card.due};
    S.leitner.reviewLog.push(event);
    session[good?'correct':'wrong']++;session.index++;session.flipped=false;if(session.index>=session.ids.length)session.done=true;
    save();toast(good?'کارت به جعبه‌ی بعدی رفت':'کارت به خونه‌ی یک برگشت');
  }
  async function deleteCard(id){
    const card=findCard(id);if(!card)return;
    if(typeof askConfirm==='function'&&!await askConfirm('این کارت و تاریخچه‌ی مرورش حذف بشه؟'))return;
    S.leitner.cards=S.leitner.cards.filter(item=>String(item.id)!==String(id));
    S.leitner.reviewLog=S.leitner.reviewLog.filter(event=>String(event.cardId)!==String(id));
    if(UI.leitnerReview){UI.leitnerReview.ids=UI.leitnerReview.ids.filter(item=>String(item)!==String(id));UI.leitnerReview.total=UI.leitnerReview.ids.length;if(!UI.leitnerReview.ids.length||UI.leitnerReview.index>=UI.leitnerReview.total)UI.leitnerReview.done=true;}
    save();toast('کارت حذف شد');
  }

  document.addEventListener('click',async e=>{
    const el=e.target&&e.target.closest?e.target.closest('[data-leitner-act]'):null;if(!el)return;
    const act=el.dataset.leitnerAct;
    if(act==='saveNext'){UI.leitnerSaveNext=true;return;}
    e.preventDefault();
    try{
      if(act==='newCard')openCardEditor(null);
      else if(act==='editCard')openCardEditor(el.dataset.id);
      else if(act==='newBulk')openBulkEditor();
      else if(act==='closeCard'){UI.leitnerEditing=null;leitnerCloseModal('leitnerCardModal');}
      else if(act==='closeBulk')leitnerCloseModal('leitnerBulkModal');
      else if(act==='categoryFilter'){UI.leitnerCategory=el.dataset.category||'all';UI.leitnerBox='all';renderLeitner();}
      else if(act==='boxFilter'){const box=el.dataset.box;UI.leitnerBox=String(UI.leitnerBox||'all')===String(box)?'all':box;renderLeitner();}
      else if(act==='startReview')startReview();
      else if(act==='reviewOne')startReview([el.dataset.id]);
      else if(act==='flip'){if(UI.leitnerReview){UI.leitnerReview.flipped=true;renderLeitner();}}
      else if(act==='answerGood')answerCurrent(true);
      else if(act==='answerBad')answerCurrent(false);
      else if(act==='reviewLater'||act==='finishReview'){UI.leitnerReview=null;renderLeitner();}
      else if(act==='deleteCard')await deleteCard(el.dataset.id);
    }catch(error){console.error(error);toast('انجام نشد؛ دوباره تلاش کن');}
  });

  document.addEventListener('submit',e=>{
    if(e.target&&e.target.id==='leitnerCardForm'){
      e.preventDefault();const saveNext=!!(e.submitter&&e.submitter.dataset.leitnerAct==='saveNext')||!!UI.leitnerSaveNext;saveCardForm(saveNext);return;
    }
    if(e.target&&e.target.id==='leitnerBulkForm'){e.preventDefault();saveBulkForm();}
  });
  document.addEventListener('input',e=>{
    if(e.target&&e.target.id==='leitnerSearch'){
      UI.leitnerQuery=e.target.value;const position=e.target.selectionStart;renderLeitner();const input=$('#leitnerSearch');if(input){input.focus();try{input.setSelectionRange(position,position);}catch(err){}}
    }
  });
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.matches&&e.target.matches('[data-leitner-act="flip"]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
  });

  window.renderLeitner=renderLeitner;
  window.LeitnerTab={render:renderLeitner,leitnerState,cards,findCard,categories,leitnerReviewStats,reviewQueue,parseBulk,openCardEditor,openBulkEditor,startReview,answerCurrent,intervals:[...INTERVALS],boxes:BOX_COUNT};
})();
