/* Review and exam: a small, persistent Leitner box for study topics.
   ISO dates are the data source; the shared Jalali helpers are only for display. */
(function(){
  'use strict';

  const REVIEW_INTERVALS=[1,3,7,14,30];
  const REVIEW_BOXES=5;
  const REVIEW_TYPES=['مرور','آزمون'];
  const REVIEW_CATEGORIES=['کنکور ارشد','کنکور دکترا','رزیدنتی','آزمون بزرگ','عمومی'];
  const MODAL_PRESETS=[
    {days:1,label:'۱ روز'},
    {days:30,label:'۳۰ روز'},
    {days:49,label:'۷ هفته'},
    {days:210,label:'۳۰ هفته'},
    {days:300,label:'۱۰ ماه'},
  ];

  if(typeof UI!=='undefined')Object.assign(UI,{
    reviewFilter:'all',
    reviewWeekOffset:0,
    reviewEditing:null,
  });

  function reviewUid(){return 'rev-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
  function reviewValidDate(value){
    const text=String(value||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return false;
    const parsed=parseISO(text);
    return !isNaN(parsed.getTime())&&iso(parsed)===text;
  }
  function reviewClampBox(value){return Math.max(1,Math.min(REVIEW_BOXES,Math.round(Number(value)||1)));}
  function normalizeTopic(topic){
    if(!topic||typeof topic!=='object'||Array.isArray(topic))return null;
    if(!topic.id)topic.id=reviewUid();
    topic.title=typeof topic.title==='string'?topic.title:(typeof topic.t==='string'?topic.t:'');
    if(!topic.title)topic.title='مبحث بدون عنوان';
    topic.type=typeof topic.type==='string'&&topic.type?topic.type:'مرور';
    topic.category=typeof topic.category==='string'?topic.category:'';
    const date=reviewValidDate(topic.date)?topic.date:(reviewValidDate(topic.nextReview)?topic.nextReview:(reviewValidDate(topic.reviewDate)?topic.reviewDate:TODAY));
    topic.date=date;
    topic.note=typeof topic.note==='string'?topic.note:'';
    topic.box=reviewClampBox(topic.box);
    topic.done=!!topic.done;
    topic.lastReview=reviewValidDate(topic.lastReview)?topic.lastReview:null;
    if(!Array.isArray(topic.history))topic.history=[];
    if(!topic.createdAt)topic.createdAt=new Date().toISOString();
    return topic;
  }
  function reviewState(){
    if(typeof S==='undefined'||!S)return null;
    if(!Array.isArray(S.reviewTopics))S.reviewTopics=[];
    S.reviewTopics=S.reviewTopics.map(normalizeTopic).filter(Boolean);
    return S;
  }
  function topics(){const s=reviewState();return s?s.reviewTopics:[];}
  function findTopic(idValue){return topics().find(t=>String(t.id)===String(idValue));}
  /* A completed review stays in the completed filter until its next due date.
     On the due date it automatically becomes pending again. */
  function isDone(topic){return !!topic.done&&topic.date>TODAY;}
  function reviewDateLabel(date){try{return jd(date);}catch(e){return date;}}
  function reviewShortDate(date){try{const j=jparts(parseISO(date));return fa(j.d)+' '+JMONTHS[j.m-1];}catch(e){return date;}}
  function reviewRelativeLabel(date){
    const diff=Math.round((parseISO(date)-parseISO(TODAY))/86400000);
    if(diff<0)return fa(Math.abs(diff))+' روز عقب';
    if(diff===0)return 'امروز';
    if(diff===1)return 'فردا';
    return fa(diff)+' روز بعد';
  }
  function weekRange(offset){
    const first=addDays(weekStart(TODAY),(Number(offset)||0)*7);
    return{first,last:addDays(first,6)};
  }
  function filteredTopics(){
    const filter=UI.reviewFilter||'all',range=weekRange(UI.reviewWeekOffset||0);
    return topics().filter(topic=>{
      const done=isDone(topic),date=topic.date;
      if(filter==='all')return true;
      if(filter==='done')return done;
      if(done)return false;
      if(filter==='today')return date<=TODAY;
      if(filter==='week')return date>=range.first&&date<=range.last;
      if(filter==='later')return date>range.last;
      return true;
    }).sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
  }
  function reviewReviewStats(){
    const pending=topics().filter(t=>!isDone(t)),end=weekRange(0).last;
    return{
      overdue:pending.filter(t=>t.date<TODAY).length,
      today:pending.filter(t=>t.date===TODAY).length,
      week:pending.filter(t=>t.date>=TODAY&&t.date<=end).length,
    };
  }
  function boxDots(box){
    return `<span class="review-box-dots" aria-label="جعبه‌ی ${fa(box)} از ${fa(REVIEW_BOXES)}">${Array.from({length:REVIEW_BOXES},(_,i)=>`<i class="${i<box?'on':''}"></i>`).join('')}</span>`;
  }
  function intervalButtons(topic){
    return `<div class="review-next"><span>نوبت بعدی:</span><div class="review-intervals">${REVIEW_INTERVALS.map(days=>`<button type="button" class="review-interval" data-review-act="schedule" data-id="${esc(topic.id)}" data-days="${days}" title="ثبت مرور و تعیین مرور بعدی پس از ${fa(days)} روز" aria-label="مرور بعدی پس از ${fa(days)} روز">${fa(days)} روز</button>`).join('')}</div></div>`;
  }
  function reviewItem(topic){
    const done=isDone(topic),overdue=!done&&topic.date<TODAY,today=!done&&topic.date===TODAY;
    return `<article class="review-item ${done?'is-done':''} ${overdue?'is-overdue':''}" data-review-id="${esc(topic.id)}">
      <div class="review-item-main">
        <button type="button" class="review-check ${done?'on':''}" data-review-act="toggle" data-id="${esc(topic.id)}" aria-label="${done?'بازگرداندن مرور':'ثبت مرور و برنامه‌ریزی خودکار'}" aria-pressed="${done?'true':'false'}">${done?ic('check','sm'):''}</button>
        <div class="review-item-body">
          <div class="review-item-title">${esc(topic.title)}</div>
          <div class="review-meta">
            <span class="review-chip">${esc(topic.category||'بدون دسته')}</span>
            <span class="review-chip ${done?'review-status-done':''}">${done?'انجام':esc(topic.type||'مرور')}</span>
            <span class="review-chip review-date ${overdue?'overdue':today?'today':''}">${ic('cal','sm')} ${esc(reviewDateLabel(topic.date))}</span>
            <span class="review-relative">${esc(reviewRelativeLabel(topic.date))}</span>
          </div>
          ${topic.note?`<div class="review-note">${esc(topic.note)}</div>`:''}
          <div class="review-box-row"><span>جعبه‌ی ${fa(topic.box)} از ${fa(REVIEW_BOXES)}</span>${boxDots(topic.box)}</div>
          ${done?'':intervalButtons(topic)}
        </div>
      </div>
      <div class="review-actions">
        <button type="button" class="iconbtn" data-review-act="edit" data-id="${esc(topic.id)}" aria-label="ویرایش مبحث" title="ویرایش">${ic('edit','sm')}</button>
        <button type="button" class="iconbtn review-delete" data-review-act="delete" data-id="${esc(topic.id)}" aria-label="حذف مبحث" title="حذف">${ic('trash','sm')}</button>
      </div>
    </article>`;
  }
  function filterButton(value,label){
    return `<button type="button" class="review-filter ${UI.reviewFilter===value?'on':''}" data-review-act="filter" data-filter="${value}" aria-pressed="${UI.reviewFilter===value?'true':'false'}">${label}</button>`;
  }
  function reviewStatCard(label,value,key){
    return `<div class="review-stat" data-review-stat="${key}"><strong class="num">${fa(value)}</strong><span>${esc(label)}</span></div>`;
  }
  function emptyMessage(filter){
    return({
      today:'هیچ مرور امروز یا عقب‌افتاده‌ای نداری.',
      week:'در این هفته مرور برنامه‌ریزی‌شده‌ای نداری.',
      later:'مرور بعدی برای بعد از این هفته نداری.',
      done:'هنوز مرور انجام‌شده‌ای نداری.',
      all:'هنوز مبحثی ثبت نشده است. اولین مبحثت را اضافه کن.',
    })[filter]||'موردی برای نمایش نیست.';
  }
  function weekContent(range){
    const pending=topics().filter(t=>!isDone(t)&&t.date>=range.first&&t.date<=range.last).sort((a,b)=>a.date.localeCompare(b.date));
    const days=Array.from({length:7},(_,i)=>addDays(range.first,i));
    const empty=pending.length?'':`<div class="empty review-empty">${esc(emptyMessage('week'))}<button type="button" class="btn sm" data-review-act="new">${ic('plus','sm')} مبحث جدید</button></div>`;
    return `${empty}<div class="review-week-days">${days.map(date=>{
      const rows=pending.filter(t=>t.date===date);
      return `<section class="review-day ${date===TODAY?'is-today':''}" data-review-day="${date}">
        <header><div><strong>${esc(jwd(date))}</strong><span>${esc(reviewShortDate(date))}</span></div><b class="num">${fa(rows.length)}</b></header>
        <div class="review-day-items">${rows.length?rows.map(reviewItem).join(''):'<span class="review-day-empty">مروری نیست</span>'}</div>
      </section>`;
    }).join('')}</div>`;
  }
  function renderReview(){
    const s=reviewState(),root=$('#reviewRoot');if(!s||!root)return;
    const filter=UI.reviewFilter||'all',rows=filteredTopics(),stats=reviewReviewStats(),range=weekRange(UI.reviewWeekOffset||0),current=weekRange(0);
    root.innerHTML=`
      <div class="review-card">
        <div class="review-head">
          <div class="review-title-group"><span class="review-title-icon">${ic('repeat')}</span><div><h2>مرور و آزمون</h2><p class="review-subtitle">جعبه‌ی کوچک لایتنر برای مبحث‌هایی که خوندی.</p></div></div>
          <button type="button" class="btn sm" data-review-act="new">${ic('plus','sm')} مبحث جدید</button>
        </div>
        <p class="review-help">هر مبحثی که خوندی رو ثبت کن و تاریخ مرورش رو بذار. با دکمه‌های فاصله می‌تونی چند نوبت مرور پشت‌سر هم بسازی؛ هر هفته دقیقاً بدونی چه مبحثی رو چه روزی مرور کنی.</p>
        <div class="review-stats">
          ${reviewStatCard('عقب‌افتاده',stats.overdue,'overdue')}
          ${reviewStatCard('امروز',stats.today,'today')}
          ${reviewStatCard('تا '+jwd(current.last)+' ('+reviewShortDate(current.last)+')',stats.week,'week')}
        </div>
        <div class="review-filters" role="group" aria-label="فیلتر مرورها">
          ${filterButton('today','امروز و عقب‌افتاده')}
          ${filterButton('week','این هفته')}
          ${filterButton('later','بعد')}
          ${filterButton('done','انجام‌شده')}
          ${filterButton('all','همه')}
        </div>
        ${filter==='week'?`<div class="review-week-banner"><div><strong>${Number(UI.reviewWeekOffset)===0?'این هفته':'هفته‌ی انتخابی'}</strong><span>${esc(reviewDateLabel(range.first))} تا ${esc(reviewDateLabel(range.last))}</span></div><div class="review-week-actions"><button type="button" class="iconbtn" data-review-act="weekPrev" aria-label="هفته‌ی قبل">${ic('chevR','sm')}</button><button type="button" class="btn ghost sm" data-review-act="weekCurrent">این هفته</button><button type="button" class="iconbtn" data-review-act="weekNext" aria-label="هفته‌ی بعد">${ic('chevL','sm')}</button></div></div>`:''}
        <div class="review-list">
          ${filter==='week'?weekContent(range):(rows.length?rows.map(reviewItem).join(''):`<div class="empty review-empty">${esc(emptyMessage(filter))}<button type="button" class="btn sm" data-review-act="new">${ic('plus','sm')} مبحث جدید</button></div>`)}
        </div>
      </div>`;
  }

  function reviewOpenModal(id){const modal=document.getElementById(id);if(modal)modal.classList.add('open');}
  function reviewCloseModal(id){if(typeof closeModalById==='function')closeModalById(id);else{const modal=document.getElementById(id);if(modal)modal.classList.remove('open');}}
  function reviewSetValue(selector,value){
    const el=$(selector);if(!el)return;
    if(el.matches('input,textarea,select'))el.value=value==null?'':value;
    else el.textContent=value==null?'':value;
  }
  function openEditor(idValue){
    const s=reviewState();if(!s)return;
    const topic=idValue?findTopic(idValue):null;
    UI.reviewEditing=topic?String(topic.id):null;
    const form=$('#reviewEditForm');if(!form)return;
    form.reset();
    reviewSetValue('#reviewModalTitle',topic?'ویرایش مبحث':'مبحث جدید');
    reviewSetValue('#reviewTitle',topic?topic.title:'');
    const type=$('#reviewType');
    if(type){const value=topic?topic.type:'مرور';ensureSelectValue(type,value,value);}
    const category=$('#reviewCategory');
    if(category){const value=topic?topic.category:'';ensureSelectValue(category,value,value||'بدون دسته');}
    reviewSetValue('#reviewDate',topic?topic.date:TODAY);
    reviewSetValue('#reviewNote',topic?topic.note:'');
    reviewOpenModal('reviewEditModal');
    setTimeout(()=>{const input=$('#reviewTitle');if(input)input.focus();if(window.syncPolishUI)window.syncPolishUI();},60);
  }
  function completeReview(topic,result,customDays){
    if(!topic)return;
    const fromBox=reviewClampBox(topic.box),toBox=Math.min(REVIEW_BOXES,fromBox+1);
    const days=Math.max(1,Math.round(Number(customDays)||REVIEW_INTERVALS[fromBox-1]));
    const previousDate=topic.date;
    topic.box=toBox;topic.date=addDays(TODAY,days);topic.done=true;topic.lastReview=TODAY;
    topic.history.push({date:TODAY,result:result||'good',fromBox,toBox,previousReview:previousDate,nextReview:topic.date});
    save();toast('مرور ثبت شد؛ مرور بعدی '+reviewDateLabel(topic.date));
  }
  function scheduleReview(topic,days){
    if(!topic)return;
    days=Math.max(1,Math.round(Number(days)||1));
    const fromBox=reviewClampBox(topic.box),index=REVIEW_INTERVALS.indexOf(days),toBox=index>=0?index+1:fromBox,previousDate=topic.date;
    topic.box=toBox;topic.date=addDays(TODAY,days);topic.done=true;topic.lastReview=TODAY;
    topic.history.push({date:TODAY,result:'scheduled',fromBox,toBox,previousReview:previousDate,nextReview:topic.date});
    save();toast('مرور بعدی '+reviewDateLabel(topic.date)+' ثبت شد');
  }
  function undoReview(topic){
    if(!topic)return;
    const last=Array.isArray(topic.history)?topic.history[topic.history.length-1]:null;
    topic.done=false;
    if(last&&last.previousReview){topic.date=last.previousReview;topic.box=reviewClampBox(last.fromBox);topic.history.pop();}
    else topic.date=TODAY;
    save();toast('مرور به لیست برگشت');
  }

  document.addEventListener('submit',e=>{
    const form=e.target&&e.target.closest?e.target.closest('[data-review-form]'):null;if(!form)return;
    e.preventDefault();const s=reviewState();if(!s)return;
    const title=$('#reviewTitle')?$('#reviewTitle').value.trim():'';
    if(!title){toast('اول عنوان مبحث را بنویس');return;}
    const date=$('#reviewDate')?$('#reviewDate').value:'';
    if(!reviewValidDate(date)){toast('تاریخ مرور را درست انتخاب کن');return;}
    const type=$('#reviewType')?$('#reviewType').value.trim():'مرور';
    const category=$('#reviewCategory')?$('#reviewCategory').value.trim():'';
    const note=$('#reviewNote')?$('#reviewNote').value.trim():'';
    const topic=UI.reviewEditing?findTopic(UI.reviewEditing):null;
    if(topic){
      const dateChanged=topic.date!==date;
      topic.title=title;topic.type=type||'مرور';topic.category=category;topic.note=note;
      if(dateChanged){topic.date=date;topic.done=false;}
      topic.updatedAt=new Date().toISOString();
    }else{
      s.reviewTopics.push({id:reviewUid(),title,type:type||'مرور',category,date,note,box:1,done:false,lastReview:null,history:[],createdAt:new Date().toISOString()});
    }
    UI.reviewEditing=null;reviewCloseModal('reviewEditModal');save();toast(topic?'تغییرات مبحث ذخیره شد':'مبحث به لیست مرورها اضافه شد');
  });

  document.addEventListener('click',async e=>{
    const el=e.target&&e.target.closest?e.target.closest('[data-review-act]'):null;if(!el)return;
    const act=el.dataset.reviewAct,s=reviewState();if(!s)return;
    try{
      if(act==='new')openEditor(null);
      else if(act==='edit')openEditor(el.dataset.id);
      else if(act==='filter'){UI.reviewFilter=el.dataset.filter||'all';if(UI.reviewFilter!=='week')UI.reviewWeekOffset=0;renderReview();}
      else if(act==='weekPrev'){UI.reviewWeekOffset=(Number(UI.reviewWeekOffset)||0)-1;renderReview();}
      else if(act==='weekNext'){UI.reviewWeekOffset=(Number(UI.reviewWeekOffset)||0)+1;renderReview();}
      else if(act==='weekCurrent'){UI.reviewWeekOffset=0;renderReview();}
      else if(act==='toggle'){const topic=findTopic(el.dataset.id);if(topic){if(isDone(topic))undoReview(topic);else completeReview(topic,'good');}}
      else if(act==='schedule'){scheduleReview(findTopic(el.dataset.id),el.dataset.days);}
      else if(act==='delete'){
        const topic=findTopic(el.dataset.id);if(!topic)return;
        const ok=typeof askConfirm==='function'?await askConfirm('این مبحث و تاریخچه‌ی مرورش حذف بشه؟'):true;
        if(ok){s.reviewTopics=s.reviewTopics.filter(t=>String(t.id)!==String(topic.id));save();toast('مبحث حذف شد');}
      }else if(act==='formInterval'){
        const input=$('#reviewDate');if(!input)return;
        const base=reviewValidDate(input.value)?input.value:TODAY,days=Math.max(1,Math.round(Number(el.dataset.days)||1));
        input.value=addDays(base,days);input.dispatchEvent(new Event('change',{bubbles:true}));
        if(window.syncPolishUI)window.syncPolishUI();
      }
    }catch(err){console.error(err);toast('انجام نشد؛ دوباره تلاش کن');}
  });

  window.renderReview=renderReview;
  window.ReviewTab={render:renderReview,openEditor,normalizeTopic,isDone,weekRange,intervals:[...REVIEW_INTERVALS],modalPresets:MODAL_PRESETS.map(x=>({...x})),boxes:REVIEW_BOXES};
})();
