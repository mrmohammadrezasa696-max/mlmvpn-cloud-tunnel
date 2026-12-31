/* Food and body workspaces.
   Food entries and body measurements live in S so the existing JSON backup,
   import, and reset flows keep them with the rest of the planner. Water is
   shared with the existing Wellness tab instead of being stored twice. */
(function(){
  'use strict';

  const MEALS=[
    {value:'breakfast',label:'صبحانه',icon:'sun'},
    {value:'lunch',label:'ناهار',icon:'utensils'},
    {value:'dinner',label:'شام',icon:'moon'},
    {value:'snack',label:'میان‌وعده',icon:'sparkle'},
  ];
  const BODY_FIELDS=[
    {key:'waist',id:'bodyWaist',label:'دور کمر (سانتی‌متر)',short:'کمر'},
    {key:'hip',id:'bodyHip',label:'دور باسن (سانتی‌متر)',short:'باسن'},
    {key:'chest',id:'bodyChest',label:'دور سینه (سانتی‌متر)',short:'سینه'},
    {key:'arm',id:'bodyArm',label:'دور بازو (سانتی‌متر)',short:'بازو'},
    {key:'thigh',id:'bodyThigh',label:'دور ران (سانتی‌متر)',short:'ران'},
    {key:'neck',id:'bodyNeck',label:'دور گردن (سانتی‌متر)',short:'گردن'},
  ];

  if(typeof UI!=='undefined')Object.assign(UI,{
    foodDate:TODAY,
    foodHistoryOffset:0,
    foodHistoryDate:TODAY,
    foodBreakdownMonth:false,
    foodEditing:null,
    foodDraft:{meal:'breakfast',name:'',calories:''},
    bodyDate:TODAY,
    bodyEditing:null,
    bodyDraft:null,
  });
  if(typeof IC!=='undefined'&&!IC.glass){
    IC.glass='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l-1.2 16.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 3Z"/><path d="M7 9h10"/><path d="M8 13h8"/></svg>';
  }

  function healthText(value){return value==null?'':String(value);}
  function num(value,fallback){
    if(value===null||value===undefined||String(value).trim()==='')return fallback;
    const normalized=String(value)
      .replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248))
      .replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
      .replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
      .replace(/[،,\s]/g,'').replace(/٫/g,'.');
    const n=Number(normalized);
    return Number.isFinite(n)?n:fallback;
  }
  function healthFormatNumber(value){
    if(value===null||value===undefined||value==='')return '—';
    return fa(String(value)).replace('.','٫');
  }
  function signed(value){
    if(value===null||value===undefined||!Number.isFinite(Number(value)))return '—';
    const n=Number(value);
    if(n>0)return '+'+healthFormatNumber(n);
    if(n<0)return '−'+healthFormatNumber(Math.abs(n));
    return healthFormatNumber(0);
  }
  function healthValidDate(value){
    const v=healthText(value);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
    const parsed=parseISO(v);
    return !isNaN(parsed.getTime())&&iso(parsed)===v;
  }
  function healthUid(prefix){return prefix+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
  function round1(value){return Math.round((Number(value)+Number.EPSILON)*10)/10;}
  function healthState(){
    if(typeof S==='undefined'||!S)return null;
    if(!S.food||typeof S.food!=='object'||Array.isArray(S.food))S.food={goal:2500,entries:[]};
    if(!Array.isArray(S.food.entries))S.food.entries=[];
    S.food.goal=Math.max(1,Math.round(num(S.food.goal,2500)));
    S.food.entries=S.food.entries.filter(item=>item&&typeof item==='object'&&!Array.isArray(item)).map(item=>({
      ...item,
      id:String(item.id||healthUid('food-')),
      date:healthValidDate(item.date)?item.date:TODAY,
      meal:MEALS.some(meal=>meal.value===item.meal)?item.meal:'breakfast',
      name:healthText(item.name!=null?item.name:(item.title!=null?item.title:item.food)).trim()||'غذای ثبت‌شده',
      calories:Math.max(0,Math.round(num(item.calories!=null?item.calories:(item.calorie!=null?item.calorie:item.kcal),0))),
    }));
    if(!S.body||typeof S.body!=='object'||Array.isArray(S.body))S.body={entries:[]};
    if(!Array.isArray(S.body.entries))S.body.entries=[];
    S.body.entries=S.body.entries.filter(item=>item&&typeof item==='object'&&!Array.isArray(item)&&num(item.weight,0)>0).map(item=>{
      const clean={...item,id:String(item.id||healthUid('body-')),date:healthValidDate(item.date)?item.date:TODAY,weight:round1(num(item.weight,0)),note:healthText(item.note||'')};
      BODY_FIELDS.forEach(field=>{const value=num(item[field.key],null);clean[field.key]=value===null||value<0?null:round1(value);});
      return clean;
    });
    if(!S.wellness||typeof S.wellness!=='object'||Array.isArray(S.wellness))S.wellness={days:{}};
    if(!S.wellness.days||typeof S.wellness.days!=='object'||Array.isArray(S.wellness.days))S.wellness.days={};
    return S;
  }
  function healthOpenModal(id){const modal=document.getElementById(id);if(modal)modal.classList.add('open');if(window.syncPolishUI)window.syncPolishUI();}
  function healthCloseModal(id){if(typeof closeModalById==='function')closeModalById(id);else{const modal=document.getElementById(id);if(modal)modal.classList.remove('open');}}
  function healthSetValue(selector,value){const el=$(selector);if(!el)return;if(el.matches('input,textarea,select'))el.value=value==null?'':value;else el.textContent=value==null?'':value;}

  /* ── Food data and monthly calculations ── */
  function foodEntries(date){
    const s=healthState();if(!s)return[];
    return s.food.entries.filter(item=>item.date===date).slice().sort((a,b)=>healthText(a.createdAt).localeCompare(healthText(b.createdAt)));
  }
  function foodTotal(date){return foodEntries(date).reduce((sum,item)=>sum+item.calories,0);}
  function wellnessDay(date,create){
    const s=healthState();if(!s)return{};
    const days=s.wellness.days;
    if(!days[date]&&create)days[date]={};
    const day=days[date]||{};
    if(create){
      day.water=Math.max(0,Math.round(num(day.water,0)));
      day.waterGoal=Math.max(1,Math.min(30,Math.round(num(day.waterGoal,8))));
    }
    return day;
  }
  function waterGoal(date){return Math.max(1,Math.min(30,Math.round(num(wellnessDay(date,false).waterGoal,8))));}
  function waterValue(date){return Math.max(0,Math.round(num(wellnessDay(date,false).water,0)));}
  function monthOffsetForDate(date){
    const current=jparts(parseISO(TODAY)),target=jparts(parseISO(healthValidDate(date)?date:TODAY));
    return(target.y-current.y)*12+(target.m-current.m);
  }
  function healthMonthLabel(range){return JMONTHS[range.month-1]+' '+fa(range.year);}
  function foodStats(range){
    const s=healthState();if(!s)return{rows:[],total:0,average:0,logged:0,onGoal:0,adherence:0,above:0,waterTotal:0,waterDays:0,fullWater:0,averageWater:0,highest:null};
    const goal=s.food.goal;
    const rows=range.days.map(date=>{
      const entries=s.food.entries.filter(item=>item.date===date),total=entries.reduce((sum,item)=>sum+item.calories,0);
      return{date,entries,total,water:waterValue(date),waterGoal:waterGoal(date)};
    });
    const byDate=new Map(rows.map(row=>[row.date,row]));
    s.food.entries.forEach(item=>{const row=byDate.get(item.date);if(row&&!row.entries.some(entry=>entry.id===item.id))row.entries.push(item);});
    rows.forEach(row=>{row.total=row.entries.reduce((sum,item)=>sum+item.calories,0);});
    const loggedRows=rows.filter(row=>row.entries.length>0),waterRows=rows.filter(row=>row.water>0);
    const onGoal=loggedRows.filter(row=>row.total<=goal).length;
    const total=rows.reduce((sum,row)=>sum+row.total,0),waterTotal=waterRows.reduce((sum,row)=>sum+row.water,0);
    const highest=loggedRows.slice().sort((a,b)=>b.total-a.total||a.date.localeCompare(b.date))[0]||null;
    return{
      rows,total,
      average:loggedRows.length?Math.round(total/loggedRows.length):0,
      logged:loggedRows.length,
      onGoal,
      adherence:loggedRows.length?Math.round(onGoal/loggedRows.length*100):0,
      above:rows.filter(row=>row.total>goal).length,
      waterTotal,
      waterDays:waterRows.length,
      fullWater:rows.filter(row=>row.water>=row.waterGoal).length,
      averageWater:waterRows.length?Math.round(waterTotal/waterRows.length):0,
      highest,
    };
  }
  function foodStat(label,value,key){return `<div class="health-report-stat" data-food-stat="${key}"><strong class="num">${value}</strong><span>${esc(label)}</span></div>`;}
  function foodHistoryHtml(){
    const range=jalaliMonthOffset(TODAY,Number(UI.foodHistoryOffset)||0),stats=foodStats(range);
    let selected=UI.foodHistoryDate;
    if(!healthValidDate(selected)||!range.days.includes(selected))selected=stats.highest?stats.highest.date:range.first;
    UI.foodHistoryDate=selected;
    const selectedEntries=foodEntries(selected),selectedTotal=selectedEntries.reduce((sum,item)=>sum+item.calories,0);
    const lead=wIdxOf(range.first);
    const days=range.days.map(date=>{
      const total=foodTotal(date),water=waterValue(date),has=foodEntries(date).length>0,on=date===selected;
      const tip=jd(date)+(has?' · '+fa(total)+' کالری':' · بدون ثبت غذا')+(water?' · '+fa(water)+' لیوان':'');
      return `<button type="button" class="health-food-day ${on?'on':''} ${date===TODAY?'today':''} ${has?'has-food':''}" data-food-act="foodHistoryDay" data-date="${esc(date)}" aria-pressed="${on?'true':'false'}" aria-label="${esc(tip)}" title="${esc(tip)}"><span class="num">${fa(jparts(parseISO(date)).d)}</span>${has?`<span class="health-food-day-value num">${fa(total)}</span>`:''}${water?`<span class="health-food-day-water">${ic('glass','sm')}<span class="num">${fa(water)}</span></span>`:''}</button>`;
    }).join('');
    const breakdownEntries=UI.foodBreakdownMonth?stats.rows.flatMap(row=>row.entries):selectedEntries;
    const breakdownTotal=breakdownEntries.reduce((sum,item)=>sum+item.calories,0);
    const breakdown=MEALS.map(meal=>({...meal,total:breakdownEntries.filter(item=>item.meal===meal.value).reduce((sum,item)=>sum+item.calories,0)})).filter(meal=>meal.total>0).map(meal=>{
      const percent=breakdownTotal?Math.round(meal.total/breakdownTotal*100):0;
      return `<div class="health-meal-breakdown-row"><div class="health-meal-breakdown-label"><span>${ic(meal.icon,'sm')} ${esc(meal.label)}</span><strong class="num">${fa(meal.total)}</strong><span class="num">${fa(percent)}٪</span></div><div class="health-mini-track" role="progressbar" aria-label="${esc(meal.label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div></div>`;
    }).join('');
    return `<div class="health-report-stats">
      ${foodStat('میانگین کالری',fa(stats.average),'average')}
      ${foodStat('روز ثبت‌شده',fa(stats.logged),'logged')}
      ${foodStat('بالاتر سقف',fa(stats.above),'above')}
      ${foodStat('جمع ماه',fa(stats.total),'total')}
      ${foodStat('میانگین لیوان',fa(stats.averageWater),'averageWater')}
      ${foodStat('روز با آب',fa(stats.waterDays),'waterDays')}
      ${foodStat('هشتم لیوان کامل',fa(stats.fullWater),'fullWater')}
      ${foodStat('لیوان این ماه',fa(stats.waterTotal),'waterTotal')}
    </div>
    <div class="health-adherence"><span>پایبندی به هدف</span><strong class="num">${fa(stats.adherence)}٪</strong><small>از ${fa(stats.logged)} روز ثبت‌شده</small></div>
    <div class="health-month-nav"><button type="button" class="iconbtn" data-food-act="foodHistoryPrev" aria-label="ماه قبل">${ic('chevR','sm')}</button><strong>${healthMonthLabel(range)}</strong><button type="button" class="iconbtn" data-food-act="foodHistoryNext" aria-label="ماه بعد">${ic('chevL','sm')}</button></div>
    <div class="health-food-calendar" role="group" aria-label="تقویم تاریخچه‌ی غذا">${JDAYS.map(day=>`<span class="health-calendar-weekday">${day.slice(0,1)}</span>`).join('')}${Array.from({length:lead},()=>'<span class="health-calendar-blank"></span>').join('')}${days}</div>
    <p class="health-report-hint">روی هر روز بزن تا وعده‌هایش را ثبت یا ویرایش کنی.</p>
    <section class="health-breakdown"><div class="health-section-head"><h3>کالری از کجا می‌آید؟</h3><div class="health-breakdown-tools"><span class="num">${fa(breakdownTotal)} کالری</span><button type="button" class="btn ghost sm" data-food-act="foodBreakdownToggle">${UI.foodBreakdownMonth?'روز انتخابی':'این ماه'}</button></div></div>${breakdown||`<div class="health-inline-empty">${UI.foodBreakdownMonth?'برای این ماه غذایی ثبت نشده است.':'برای این روز غذایی ثبت نشده است.'}</div>`}</section>
    <div class="health-report-footer"><span>نکته‌ها</span><strong>${stats.highest?'پرکالری‌ترین روز: '+esc(jd(stats.highest.date))+' — '+fa(stats.highest.total)+' کالری':'هنوز روز پرکالری‌ای ثبت نشده است.'}</strong><button type="button" class="btn sm" data-food-act="foodHistoryEdit">${ic('edit','sm')} ثبت یا ویرایش روز ${esc(jd(selected))}</button></div>`;
  }
  function renderFoodHistory(){const root=document.getElementById('foodHistoryBody');if(root)root.innerHTML=foodHistoryHtml();}

  function foodRow(item){
    const meal=MEALS.find(entry=>entry.value===item.meal)||MEALS[0];
    return `<article class="health-food-row" data-food-entry="${esc(item.id)}"><div class="health-food-row-copy"><strong dir="auto">${esc(item.name)}</strong><span>${ic(meal.icon,'sm')} ${esc(meal.label)}</span></div><strong class="health-food-calories num">${fa(item.calories)} <small>کالری</small></strong><div class="health-row-actions"><button type="button" class="iconbtn" data-food-act="foodEdit" data-id="${esc(item.id)}" aria-label="ویرایش ${esc(item.name)}" title="ویرایش">${ic('edit','sm')}</button><button type="button" class="iconbtn health-delete" data-food-act="foodDelete" data-id="${esc(item.id)}" aria-label="حذف ${esc(item.name)}" title="حذف">${ic('trash','sm')}</button></div></article>`;
  }
  function renderFood(){
    const s=healthState(),root=document.getElementById('foodRoot');if(!s||!root)return;
    const date=healthValidDate(UI.foodDate)?UI.foodDate:TODAY;UI.foodDate=date;
    const entries=foodEntries(date),total=entries.reduce((sum,item)=>sum+item.calories,0),goal=s.food.goal,remaining=goal-total;
    const percent=goal?Math.min(100,Math.round(total/goal*100)):0,water=waterValue(date),waterGoalValue=waterGoal(date),glasses=Math.max(1,waterGoalValue,water);
    const draft=UI.foodDraft||{meal:'breakfast',name:'',calories:''};
    const mealOptions=MEALS.map(meal=>`<option value="${meal.value}" ${draft.meal===meal.value?'selected':''}>${esc(meal.label)}</option>`).join('');
    const mealSections=MEALS.map(meal=>{
      const rows=entries.filter(item=>item.meal===meal.value);if(!rows.length)return'';
      const mealTotal=rows.reduce((sum,item)=>sum+item.calories,0);
      return `<section class="health-meal-group"><div class="health-meal-group-head"><h3>${ic(meal.icon,'sm')} ${esc(meal.label)}</h3><span class="num">${fa(mealTotal)} کالری</span></div>${rows.map(foodRow).join('')}</section>`;
    }).join('');
    root.innerHTML=`<div class="health-panel food-panel">
      <div class="health-head"><div class="health-title-group"><span class="health-title-icon">${ic('utensils')}</span><div><h2>غذای ${date===TODAY?'امروز':'روز انتخابی'}</h2><p>کالری‌شماری روزانه · <span class="num">${esc(jd(date))}</span></p></div></div><div class="health-head-actions"><button type="button" class="btn ghost sm" data-food-act="foodHistory">${ic('history','sm')} تاریخچه</button><button type="button" class="btn ghost sm" data-food-act="foodGoal">${ic('target','sm')} هدف روزانه</button></div></div>
      <div class="health-datebar"><button type="button" class="iconbtn" data-food-act="foodPrev" aria-label="روز قبل">${ic('chevR','sm')}</button><input id="foodDateInput" class="health-date-input" type="date" value="${esc(date)}" aria-label="تاریخ غذای جلالی"><button type="button" class="iconbtn" data-food-act="foodNext" aria-label="روز بعد">${ic('chevL','sm')}</button><button type="button" class="btn ghost sm" data-food-act="foodToday">امروز</button><span class="health-date-caption num">${esc(jd(date))}</span></div>
      <div class="health-food-stats"><div class="health-food-stat health-food-consumed"><strong class="num">${fa(total)}</strong><span>کالری مصرف‌شده</span></div><div class="health-food-stat"><strong class="num">${fa(goal)}</strong><span>هدف روزانه</span></div><div class="health-food-stat ${remaining<0?'over':''}"><strong class="num">${remaining>=0?fa(remaining):'−'+fa(Math.abs(remaining))}</strong><span>${remaining>=0?'باقی‌مانده':'بیشتر از هدف'}</span></div></div>
      <div class="health-progress ${remaining<0?'over':''}" role="progressbar" aria-label="پیشرفت کالری روزانه" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>
      <section class="health-water-section"><div class="health-section-head"><h3>آب</h3><button type="button" class="btn ghost sm" data-food-act="foodWaterGoal">هدف ${fa(waterGoalValue)} لیوان</button></div><div class="health-glasses" role="group" aria-label="ثبت لیوان‌های آب">${Array.from({length:glasses},(_,index)=>{const n=index+1,on=n<=water;return `<button type="button" class="health-glass ${on?'on':''}" data-food-act="foodWater" data-index="${n}" aria-label="ثبت ${fa(n)} لیوان" aria-pressed="${on?'true':'false'}" title="${on&&n===water?'برای کم‌کردن دوباره بزن':'ثبت '+fa(n)+' لیوان'}">${ic('glass')}</button>`;}).join('')}</div><div class="health-water-meta"><strong class="num">${fa(water)} از ${fa(waterGoalValue)} لیوان</strong><span>برای کم‌کردن، روی آخرین لیوان بزن.</span></div></section>
      <section class="health-food-compose-section"><div class="health-section-head"><h3>چی خوردی؟</h3><span class="hint">غذا و کالری‌اش را ثبت کن</span></div><form id="foodEntryForm" class="health-food-compose"><select id="foodMeal" data-food-field="meal" aria-label="وعده غذایی">${mealOptions}</select><input id="foodName" data-food-field="name" type="healthText" value="${esc(draft.name||'')}" placeholder="مثلاً نان و پنیر" autocomplete="off" required aria-label="نام غذا"><input id="foodCalories" data-food-field="calories" type="number" min="1" step="1" inputmode="numeric" value="${esc(draft.calories||'')}" placeholder="کالری" required aria-label="کالری غذا"><button class="health-add-button" type="submit" aria-label="افزودن غذا">${ic('plus')}</button></form></section>
      <div class="health-list-head"><h3>وعده‌های این روز</h3><span class="num">${fa(entries.length)} مورد</span></div><div class="health-meal-list">${mealSections||`<div class="health-empty">${ic('utensils')}<strong>هنوز غذایی ثبت نشده است</strong><p>اولین وعده‌ی روز ${esc(jd(date))} را از فرم بالا اضافه کن.</p></div>`}</div>
    </div>`;
    renderFoodHistory();
  }
  function openFoodHistory(){
    const date=healthValidDate(UI.foodDate)?UI.foodDate:TODAY;UI.foodHistoryDate=date;UI.foodHistoryOffset=monthOffsetForDate(date);renderFoodHistory();healthOpenModal('foodHistoryModal');
  }
  function editFood(idValue){
    const s=healthState();if(!s)return;const item=s.food.entries.find(entry=>String(entry.id)===String(idValue));if(!item)return;
    UI.foodEditing=String(item.id);healthSetValue('#foodEditDate',item.date);healthSetValue('#foodEditMeal',item.meal);healthSetValue('#foodEditName',item.name);healthSetValue('#foodEditCalories',item.calories);healthOpenModal('foodEntryModal');setTimeout(()=>{const input=$('#foodEditName');if(input)input.focus();},60);
  }
  async function deleteFood(idValue){
    const s=healthState();if(!s)return;const item=s.food.entries.find(entry=>String(entry.id)===String(idValue));if(!item)return;
    if(typeof askConfirm==='function'&&!await askConfirm('این غذا از ثبت روز حذف بشه؟'))return;
    s.food.entries=s.food.entries.filter(entry=>String(entry.id)!==String(item.id));if(UI.foodEditing&&String(UI.foodEditing)===String(item.id))UI.foodEditing=null;save();toast('غذا حذف شد');
  }

  /* ── Body measurements ── */
  function blankBodyDraft(date){return{date:healthValidDate(date)?date:TODAY,weight:'',waist:'',hip:'',chest:'',arm:'',thigh:'',neck:'',note:''};}
  function bodyDraft(){if(!UI.bodyDraft)UI.bodyDraft=blankBodyDraft(UI.bodyDate||TODAY);return UI.bodyDraft;}
  function bodyEntries(){const s=healthState();return s?s.body.entries.slice():[];}
  function bodyEntry(idValue){return bodyEntries().find(item=>String(item.id)===String(idValue))||null;}
  function bodySorted(ascending){
    return bodyEntries().slice().sort((a,b)=>{
      const direction=ascending?1:-1,dateCompare=healthText(a.date).localeCompare(healthText(b.date))*direction;
      return dateCompare||healthText(a.createdAt).localeCompare(healthText(b.createdAt))*direction;
    });
  }
  function bodyStats(){
    const rows=bodySorted(true),latest=rows[rows.length-1]||null,previous=rows[rows.length-2]||null,first=rows[0]||null;
    return{rows,latest,previous,first,current:latest?latest.weight:null,sinceLast:latest&&previous?round1(latest.weight-previous.weight):null,sinceStart:latest&&first&&rows.length>1?round1(latest.weight-first.weight):null};
  }
  function bodyChart(){
    const rows=bodySorted(true);if(!rows.length)return `<div class="health-empty health-chart-empty">${ic('activity')}<strong>نمودار وزن هنوز خالی است</strong><p>با ثبت اولین وزن، روند تغییرات بدنت اینجا شکل می‌گیرد.</p></div>`;
    const width=720,height=260,left=48,right=22,top=22,bottom=38,weights=rows.map(item=>item.weight),min=Math.min(...weights),max=Math.max(...weights),range=max-min||1,flat=max===min;
    const x=index=>rows.length===1?(left+width-right)/2:left+index*(width-left-right)/(rows.length-1);
    const y=weight=>flat?(top+height-bottom)/2:top+(max-weight)/range*(height-top-bottom),points=rows.map((item,index)=>({x:x(index),y:y(item.weight),item}));
    const line=points.map((point,index)=>(index?'L':'M')+point.x.toFixed(2)+' '+point.y.toFixed(2)).join(' ');
    const area=points.length?`M ${points[0].x.toFixed(2)} ${height-bottom} L ${points.map(point=>point.x.toFixed(2)+' '+point.y.toFixed(2)).join(' L ')} L ${points[points.length-1].x.toFixed(2)} ${height-bottom} Z`:'';
    return `<div class="health-body-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="نمودار روند وزن؛ از ${healthFormatNumber(min)} تا ${healthFormatNumber(max)} کیلوگرم"><path d="${area}" style="fill:var(--surface-active)"></path><path d="${line}" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round"></path>${points.map(point=>`<circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="5" style="fill:var(--accent)"><title>${esc(jd(point.item.date))}: ${healthFormatNumber(point.item.weight)} کیلوگرم</title></circle>`).join('')}<healthText x="8" y="${top+5}" style="fill:var(--muted);font-size:12px" class="num">${healthFormatNumber(max)}</healthText><healthText x="8" y="${height-bottom}" style="fill:var(--muted);font-size:12px" class="num">${healthFormatNumber(min)}</healthText></svg><div class="health-chart-dates"><span class="num">${esc(jd(rows[0].date))}</span><span class="num">${esc(jd(rows[rows.length-1].date))}</span></div>${rows.length<2?'<p class="health-chart-note">برای دیدن خط روند، حداقل دو ثبت وزن لازم است.</p>':''}</div>`;
  }
  function bodyMeasurementSummary(item){const parts=BODY_FIELDS.filter(field=>item[field.key]!==null&&item[field.key]!==undefined).map(field=>field.short+' '+healthFormatNumber(item[field.key]));return parts.length?parts.join(' · '):'فقط وزن';}
  function bodyRow(item,previous){
    const delta=previous?round1(item.weight-previous.weight):null;
    return `<article class="health-body-row" data-body-entry="${esc(item.id)}"><div class="health-body-row-main"><strong class="num">${esc(jd(item.date))}</strong><span>وزن ${healthFormatNumber(item.weight)} کیلوگرم ${delta===null?'':`<b class="health-body-delta num">${signed(delta)}</b>`}</span><p>${esc(bodyMeasurementSummary(item))}</p>${item.note?`<p class="health-body-note" dir="auto">${esc(item.note)}</p>`:''}</div><div class="health-row-actions"><button type="button" class="iconbtn" data-body-act="bodyEdit" data-id="${esc(item.id)}" aria-label="ویرایش ثبت ${esc(jd(item.date))}" title="ویرایش">${ic('edit','sm')}</button><button type="button" class="iconbtn health-delete" data-body-act="bodyDelete" data-id="${esc(item.id)}" aria-label="حذف ثبت ${esc(jd(item.date))}" title="حذف">${ic('trash','sm')}</button></div></article>`;
  }
  function bodyHistoryRows(){
    const rows=bodySorted(true);
    return rows.slice().reverse().map((item,index)=>({item,previous:rows[rows.length-2-index]||null}));
  }
  function bodyField(field,draft){return `<label class="health-field" for="${field.id}"><span>${esc(field.label)}</span><input id="${field.id}" data-body-field="${field.key}" type="number" min="0" step="0.1" inputmode="decimal" value="${esc(draft[field.key]==null?'':draft[field.key])}" placeholder="اختیاری"></label>`;}
  function renderBody(){
    const s=healthState(),root=document.getElementById('bodyRoot');if(!s||!root)return;
    const draft=bodyDraft(),stats=bodyStats(),editing=UI.bodyEditing?bodyEntry(UI.bodyEditing):null;
    if(UI.bodyEditing&&!editing){UI.bodyEditing=null;UI.bodyDraft=blankBodyDraft(UI.bodyDate);}
    const currentDraft=UI.bodyDraft||draft;
    root.innerHTML=`<div class="health-panel body-panel">
      <div class="health-head"><div class="health-title-group"><span class="health-title-icon">${ic('activity')}</span><div><h2>وزن و اندازه‌ها</h2><p>ثبت وزن و اندازه‌های بدن در طول زمان؛ روند تغییراتت را ببین.</p></div></div>${editing?'<span class="health-editing-badge">در حال ویرایش</span>':''}</div>
      <form id="bodyEntryForm" class="health-body-form"><div class="health-body-form-grid"><label class="health-field" for="bodyDate"><span>تاریخ (جلالی)</span><input id="bodyDate" data-body-field="date" type="date" value="${esc(currentDraft.date||TODAY)}" required></label><label class="health-field" for="bodyWeight"><span>وزن (کیلوگرم)</span><input id="bodyWeight" data-body-field="weight" type="number" min="0.1" step="0.1" inputmode="decimal" value="${esc(currentDraft.weight==null?'':currentDraft.weight)}" placeholder="مثلاً ۷۰" required></label>${BODY_FIELDS.map(field=>bodyField(field,currentDraft)).join('')}<label class="health-field health-field-wide" for="bodyNote"><span>یادداشت (اختیاری)</span><textarea id="bodyNote" data-body-field="note" rows="2" placeholder="چیزی که دوست داری به خاطر بسپاری..." dir="auto">${esc(currentDraft.note||'')}</textarea></label><div class="health-body-form-actions health-field-wide"><button type="submit" class="btn">${ic('save','sm')} ${editing?'ذخیره‌ی تغییرات':'ذخیره'}</button>${editing?'<button type="button" class="btn ghost" data-body-act="bodyCancelEdit">انصراف از ویرایش</button>':''}</div></div></form>
      <div class="health-body-stats"><div class="health-body-stat"><strong class="num">${stats.current===null?'—':healthFormatNumber(stats.current)}</strong><span>وزن فعلی (کیلوگرم)</span></div><div class="health-body-stat"><strong class="num">${signed(stats.sinceLast)}</strong><span>نسبت به ثبت قبلی</span></div><div class="health-body-stat"><strong class="num">${signed(stats.sinceStart)}</strong><span>نسبت به شروع</span></div></div>
      <section class="health-chart-section"><div class="health-section-head"><h3>روند وزن</h3><span class="hint">${fa(stats.rows.length)} ثبت</span></div>${bodyChart()}</section>
      <div class="health-list-head"><h3>تاریخچه‌ی اندازه‌ها</h3><span class="num">${fa(stats.rows.length)} ثبت</span></div><div class="health-body-list">${stats.rows.length?bodyHistoryRows().map(row=>bodyRow(row.item,row.previous)).join(''):`<div class="health-empty">${ic('activity')}<strong>هنوز وزن یا اندازه‌ای ثبت نشده است</strong><p>تاریخ، وزن و اندازه‌هایت را از فرم بالا ثبت کن.</p></div>`}</div>
    </div>`;
  }
  function editBody(idValue){
    const item=bodyEntry(idValue);if(!item)return;UI.bodyEditing=String(item.id);UI.bodyDate=item.date;UI.bodyDraft={date:item.date,weight:item.weight,note:item.note||''};BODY_FIELDS.forEach(field=>{UI.bodyDraft[field.key]=item[field.key]==null?'':item[field.key];});renderBody();setTimeout(()=>{const form=document.getElementById('bodyEntryForm');if(form)form.scrollIntoView({behavior:'smooth',block:'start'});},40);
  }
  async function deleteBody(idValue){
    const s=healthState();if(!s)return;const item=bodyEntry(idValue);if(!item)return;
    if(typeof askConfirm==='function'&&!await askConfirm('این ثبت وزن و اندازه‌ها حذف بشه؟'))return;
    s.body.entries=s.body.entries.filter(entry=>String(entry.id)!==String(item.id));if(UI.bodyEditing&&String(UI.bodyEditing)===String(item.id)){UI.bodyEditing=null;UI.bodyDraft=blankBodyDraft(UI.bodyDate);}save();toast('ثبت بدنی حذف شد');
  }
  function readBodyForm(){
    const draft=bodyDraft(),date=$('#bodyDate'),weight=$('#bodyWeight'),note=$('#bodyNote');
    if(date)draft.date=date.value;if(weight)draft.weight=weight.value;if(note)draft.note=note.value;
    BODY_FIELDS.forEach(field=>{const input=document.getElementById(field.id);if(input)draft[field.key]=input.value;});
    return draft;
  }
  function saveBodyForm(){
    const s=healthState();if(!s)return;const draft=readBodyForm(),date=draft.date,weight=num(draft.weight,0);
    if(!healthValidDate(date)){toast('تاریخ معتبری انتخاب کن');return;}if(weight<=0){toast('وزن باید بیشتر از صفر باشد');return;}
    const values={date,weight:round1(weight),note:healthText(draft.note||'').trim()};let invalid=false;
    BODY_FIELDS.forEach(field=>{const value=num(draft[field.key],null);if(value!==null&&value<0)invalid=true;values[field.key]=value===null||value<0?null:round1(value);});
    if(invalid){toast('اندازه‌ها نمی‌توانند منفی باشند');return;}
    const editing=UI.bodyEditing?bodyEntry(UI.bodyEditing):null;
    if(editing)Object.assign(editing,values,{updatedAt:new Date().toISOString()});
    else s.body.entries.push({id:healthUid('body-'),...values,createdAt:new Date().toISOString(),updatedAt:null});
    UI.bodyEditing=null;UI.bodyDate=date;UI.bodyDraft=blankBodyDraft(date);save();toast(editing?'ثبت بدنی به‌روزرسانی شد':'وزن و اندازه‌ها ثبت شد');
  }

  document.addEventListener('click',async e=>{
    const foodEl=e.target&&e.target.closest?e.target.closest('[data-food-act]'):null;
    if(foodEl){
      const act=foodEl.dataset.foodAct;
      try{
        if(act==='foodPrev'||act==='foodNext'){UI.foodDate=addDays(healthValidDate(UI.foodDate)?UI.foodDate:TODAY,act==='foodPrev'?-1:1);UI.foodDraft={meal:'breakfast',name:'',calories:''};renderFood();}
        else if(act==='foodToday'){UI.foodDate=TODAY;UI.foodDraft={meal:'breakfast',name:'',calories:''};renderFood();}
        else if(act==='foodHistory')openFoodHistory();
        else if(act==='foodGoal'){const value=await askPrompt('هدف کالری روزانه را وارد کن:',healthState().food.goal);if(value===null)return;const goal=Math.round(num(value,0));if(goal<=0){toast('هدف باید بیشتر از صفر باشد');return;}healthState().food.goal=goal;save();toast('هدف کالری روزانه ذخیره شد');}
        else if(act==='foodWaterGoal'){const date=healthValidDate(UI.foodDate)?UI.foodDate:TODAY,value=await askPrompt('هدف روزانه‌ی آب را بر حسب لیوان وارد کن:',waterGoal(date));if(value===null)return;const goal=Math.round(num(value,0));if(goal<1||goal>30){toast('هدف باید بین ۱ تا ۳۰ لیوان باشد');return;}wellnessDay(date,true).waterGoal=goal;save();}
        else if(act==='foodWater'){const date=healthValidDate(UI.foodDate)?UI.foodDate:TODAY,day=wellnessDay(date,true),n=Math.max(1,Math.round(num(foodEl.dataset.index,1))),current=Math.max(0,Math.round(num(day.water,0)));day.water=current===n?n-1:n;save();}
        else if(act==='foodEdit')editFood(foodEl.dataset.id);
        else if(act==='foodDelete')await deleteFood(foodEl.dataset.id);
        else if(act==='foodEditClose'){UI.foodEditing=null;healthCloseModal('foodEntryModal');}
        else if(act==='foodBreakdownToggle'){UI.foodBreakdownMonth=!UI.foodBreakdownMonth;renderFoodHistory();}
        else if(act==='foodHistoryPrev'||act==='foodHistoryNext'){UI.foodHistoryOffset=(Number(UI.foodHistoryOffset)||0)+(act==='foodHistoryPrev'?-1:1);UI.foodHistoryDate=jalaliMonthOffset(TODAY,UI.foodHistoryOffset).first;renderFoodHistory();}
        else if(act==='foodHistoryDay'){UI.foodHistoryDate=foodEl.dataset.date;UI.foodDate=foodEl.dataset.date;healthCloseModal('foodHistoryModal');renderFood();}
        else if(act==='foodHistoryEdit'){UI.foodDate=UI.foodHistoryDate;healthCloseModal('foodHistoryModal');renderFood();setTimeout(()=>{const input=$('#foodName');if(input)input.focus();},80);}
      }catch(error){console.error(error);toast('انجام نشد؛ دوباره تلاش کن');}
      return;
    }
    const bodyEl=e.target&&e.target.closest?e.target.closest('[data-body-act]'):null;if(!bodyEl)return;
    const act=bodyEl.dataset.bodyAct;
    try{
      if(act==='bodyEdit')editBody(bodyEl.dataset.id);
      else if(act==='bodyDelete')await deleteBody(bodyEl.dataset.id);
      else if(act==='bodyCancelEdit'){UI.bodyEditing=null;UI.bodyDraft=blankBodyDraft(UI.bodyDate);renderBody();}
    }catch(error){console.error(error);toast('انجام نشد؛ دوباره تلاش کن');}
  });

  document.addEventListener('submit',e=>{
    const form=e.target;
    if(form&&form.id==='foodEntryForm'){
      e.preventDefault();const s=healthState();if(!s)return;const date=healthValidDate(UI.foodDate)?UI.foodDate:TODAY,meal=$('#foodMeal'),name=$('#foodName'),calories=$('#foodCalories'),mealValue=meal&&MEALS.some(item=>item.value===meal.value)?meal.value:'breakfast',foodName=name?name.value.trim():'',calorieValue=Math.round(num(calories?calories.value:0,0));
      if(!foodName||calorieValue<=0){toast('نام غذا و کالری بیشتر از صفر را وارد کن');return;}
      s.food.entries.push({id:healthUid('food-'),date,meal:mealValue,name:foodName,calories:calorieValue,createdAt:new Date().toISOString(),updatedAt:null});UI.foodDraft={meal:mealValue,name:'',calories:''};save();toast('غذا به روز انتخابی اضافه شد');setTimeout(()=>{const input=$('#foodName');if(input)input.focus();},60);return;
    }
    if(form&&form.id==='foodEntryEditForm'){
      e.preventDefault();const s=healthState(),item=s&&s.food.entries.find(entry=>String(entry.id)===String(UI.foodEditing));if(!item)return;const date=$('#foodEditDate'),meal=$('#foodEditMeal'),name=$('#foodEditName'),calories=$('#foodEditCalories'),dateValue=date?date.value:'',foodName=name?name.value.trim():'',calorieValue=Math.round(num(calories?calories.value:0,0));
      if(!healthValidDate(dateValue)||!foodName||calorieValue<=0){toast('تاریخ، نام غذا و کالری معتبر را وارد کن');return;}
      item.date=dateValue;item.meal=meal&&MEALS.some(entry=>entry.value===meal.value)?meal.value:'breakfast';item.name=foodName;item.calories=calorieValue;item.updatedAt=new Date().toISOString();UI.foodEditing=null;healthCloseModal('foodEntryModal');save();toast('غذا به‌روزرسانی شد');return;
    }
    if(form&&form.id==='bodyEntryForm'){e.preventDefault();saveBodyForm();}
  });

  document.addEventListener('input',e=>{
    const target=e.target;if(!target||!target.dataset)return;
    if(target.dataset.foodField&&UI.foodDraft){UI.foodDraft[target.dataset.foodField]=target.value;}
    if(target.dataset.bodyField){const draft=bodyDraft();draft[target.dataset.bodyField]=target.value;if(target.dataset.bodyField==='date'&&healthValidDate(target.value))UI.bodyDate=target.value;}
  });
  document.addEventListener('change',e=>{
    const target=e.target;if(!target||!target.dataset)return;
    if(target.id==='foodDateInput'){UI.foodDate=healthValidDate(target.value)?target.value:TODAY;UI.foodDraft={meal:'breakfast',name:'',calories:''};renderFood();}
    if(target.dataset.bodyField==='date'&&healthValidDate(target.value)){UI.bodyDate=target.value;bodyDraft().date=target.value;}
  });

  window.renderFood=renderFood;
  window.renderBody=renderBody;
  window.FoodTab={entries:foodEntries,total:foodTotal,stats:foodStats,water:value=>waterValue(value),render:renderFood,openHistory:openFoodHistory};
  window.BodyTab={entries:bodyEntries,stats:bodyStats,chart:bodyChart,render:renderBody};
})();
