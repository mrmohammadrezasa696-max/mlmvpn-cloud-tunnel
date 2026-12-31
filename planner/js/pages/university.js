/* University workspace.
   Courses live in S.university.courses. Assignments, projects and exams are
   ordinary one-off tasks in S.tasks, so Today, Week, Month, XP and JSON backup
   all use the same records instead of a separate demo dataset. */
(function(){
  'use strict';

  const KINDS=['assignment','project','exam'];
  const KIND_LABEL={assignment:'تکلیف',project:'پروژه',exam:'امتحان'};
  const COLORS=['#c4b5fd','#a5b4fc','#93c5fd','#86efac','#fcd34d','#f9a8d4','#fdba74','#67e8f9'];
  const COURSE_PREFIX='uni:';

  if(typeof UI!=='undefined')Object.assign(UI,{
    universityAssignmentFilter:'all',
    universityEditingCourse:null,
    universityEditingItem:null,
    universityItemType:'assignment',
    universityScheduleCell:null,
  });

  function uniUid(prefix){return (prefix||'u')+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
  function safeColor(value){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:COLORS[0];}
  function uniState(){
    if(typeof S==='undefined'||!S)return null;
    if(!S.university||typeof S.university!=='object'||Array.isArray(S.university))S.university={courses:[]};
    if(!Array.isArray(S.university.courses))S.university.courses=[];
    S.university.courses=S.university.courses.map(course=>{
      if(!course||typeof course!=='object'||Array.isArray(course))return null;
      if(!course.id)course.id=uniUid('c');
      course.id=String(course.id);
      course.name=typeof course.name==='string'?course.name.trim():'';
      if(!course.name)return null;
      course.code=typeof course.code==='string'?course.code.trim():'';
      course.instructor=typeof course.instructor==='string'?course.instructor.trim():'';
      course.credits=course.credits===''||course.credits==null?null:Number(course.credits);
      if(!Number.isFinite(course.credits))course.credits=null;
      course.color=safeColor(course.color);
      return course;
    }).filter(Boolean);
    if(!Array.isArray(S.tasks))S.tasks=[];
    if(!Array.isArray(S.ttRows))S.ttRows=[];
    if(!S.timetable||typeof S.timetable!=='object'||Array.isArray(S.timetable))S.timetable={};
    return S;
  }
  function courses(){const s=uniState();return s?s.university.courses:[];}
  function courseById(id){return courses().find(c=>String(c.id)===String(id))||null;}
  function isUniversityTask(task){return !!task&&KINDS.includes(task.universityKind);}
  function items(kind){
    const s=uniState();if(!s)return[];
    return s.tasks.filter(task=>isUniversityTask(task)&&(!kind||task.universityKind===kind));
  }
  function findItem(id){return items().find(task=>String(task.id)===String(id))||null;}
  function uniValidDate(value){
    const text=String(value||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return false;
    const parsed=parseISO(text);
    return !isNaN(parsed.getTime())&&iso(parsed)===text;
  }
  function itemDate(task){return task&&uniValidDate(task.date)?task.date:'';}
  function courseName(task){
    const linked=task&&task.courseId?courseById(task.courseId):null;
    if(linked)return linked.name;
    if(task&&task.courseId)return 'درس حذف‌شده';
    return task&&task.sub&&task.sub!=='دانشگاه'?task.sub:'بدون درس';
  }
  function numeric(value){
    if(value===null||value===undefined||value==='')return null;
    const text=String(value).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.').trim();
    if(!text||!Number.isFinite(Number(text)))return null;
    return Number(text);
  }
  function uniFormatNumber(value){
    if(value===null||value===undefined||value==='')return '—';
    return fa(String(value).replace('.', '٫'));
  }
  function grade(task){return task?numeric(task.grade):null;}
  function gradeMax(task){const value=numeric(task&&task.gradeMax);return value>0?value:20;}
  function gradeLabel(task){
    const value=grade(task);if(value===null)return 'نمره ثبت نشده';
    return uniFormatNumber(value)+' از '+uniFormatNumber(gradeMax(task));
  }
  function averageGrade(){
    const values=items('exam').map(grade).filter(value=>value!==null);
    if(!values.length)return null;
    return values.reduce((sum,value)=>sum+value,0)/values.length;
  }
  function uniDateLabel(date){try{return jd(date);}catch(e){return date;}}
  function uniShortDate(date){try{const j=jparts(parseISO(date));return fa(j.d)+' '+JMONTHS[j.m-1];}catch(e){return date;}}
  function uniRelativeLabel(date){
    if(!uniValidDate(date))return '';
    const diff=Math.round((parseISO(date)-parseISO(TODAY))/86400000);
    if(diff<0)return fa(Math.abs(diff))+' روز عقب';
    if(diff===0)return 'امروز';
    if(diff===1)return 'فردا';
    return fa(diff)+' روز بعد';
  }
  function sortedItems(kind){
    return items(kind).slice().sort((a,b)=>{
      const ad=itemDate(a),bd=itemDate(b);
      if(!!ad!==!!bd)return ad?-1:1;
      return ad.localeCompare(bd)||String(a.createdAt||'').localeCompare(String(b.createdAt||''));
    });
  }
  function uniOpenModal(id){const modal=document.getElementById(id);if(modal)modal.classList.add('open');}
  function uniCloseModal(id){if(typeof closeModalById==='function')closeModalById(id);else{const modal=document.getElementById(id);if(modal)modal.classList.remove('open');}}
  function uniSetValue(selector,value){
    const el=$(selector);if(!el)return;
    if(el.matches('input,textarea,select'))el.value=value==null?'':value;
    else el.textContent=value==null?'':value;
  }
  function fillCourseSelect(select,selected){
    if(!select)return;
    select.innerHTML='<option value="">بدون درس</option>'+courses().map(c=>`<option value="${esc(c.id)}">${esc(c.name)}${c.code?' · '+esc(c.code):''}</option>`).join('');
    const value=selected==null?'':String(selected);
    ensureSelectValue(select,value,value||'بدون درس');
  }
  function fillScheduleCourseSelect(raw){
    const select=$('#uniScheduleCourse');if(!select)return;
    const linked=typeof raw==='string'&&raw.startsWith(COURSE_PREFIX);
    select.innerHTML='<option value="">بدون کلاس</option>'+courses().map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')+(raw&&!linked?`<option value="__custom__">متن فعلی: ${esc(raw)}</option>`:'');
    select.value=linked?raw.slice(COURSE_PREFIX.length):raw?'__custom__':'';
  }

  /* The existing weekly table stores plain text. University cells use a
     course id prefixed with uni: so renaming a course updates every view. */
  function timetableLabel(raw){
    if(typeof raw==='string'&&raw.startsWith(COURSE_PREFIX)){
      const linked=courseById(raw.slice(COURSE_PREFIX.length));
      return linked?linked.name:'درس حذف‌شده';
    }
    return raw==null?'':String(raw);
  }
  function timetableColor(raw){return typeof raw==='string'&&raw.startsWith(COURSE_PREFIX)?safeColor((courseById(raw.slice(COURSE_PREFIX.length))||{}).color):null;}
  function timetableInput(value,current){
    const text=String(value||'').trim();
    if(!text)return'';
    if(text===timetableLabel(current))return current||'';
    const linked=courses().find(c=>c.name===text);
    return linked?COURSE_PREFIX+linked.id:text;
  }
  function classesOnDate(date){
    const s=uniState();if(!s||!uniValidDate(date))return[];
    const day=wIdxOf(date);
    return (s.ttRows||[]).map((row,index)=>{
      const raw=s.timetable&&s.timetable[day+':'+index];
      if(!raw)return null;
      return{row,index,day,time:row&&row.time?row.time:'',raw,label:timetableLabel(raw),color:timetableColor(raw)||'#a5b4fc'};
    }).filter(Boolean);
  }

  function openCourseEditor(id){
    const s=uniState();if(!s)return;
    const course=id?courseById(id):null;
    UI.universityEditingCourse=course?String(course.id):null;
    uniSetValue('#universityCourseModal .mtitle>span',course?'ویرایش درس':'درس جدید');
    const form=$('#universityCourseForm');if(!form)return;
    form.reset();
    uniSetValue('#uniCourseName',course?course.name:'');
    uniSetValue('#uniCourseCode',course?course.code:'');
    uniSetValue('#uniCourseCredits',course&&course.credits!=null?course.credits:'');
    uniSetValue('#uniCourseInstructor',course?course.instructor:'');
    uniSetValue('#uniCourseColor',course?course.color:COLORS[0]);
    const del=$('#uniCourseDelete');if(del){del.hidden=!course;del.dataset.id=course?String(course.id):'';}
    uniOpenModal('universityCourseModal');
    if(window.syncPolishUI)window.syncPolishUI();
    setTimeout(()=>{const input=$('#uniCourseName');if(input)input.focus();},60);
  }
  function syncItemForm(){
    const type=KINDS.includes(UI.universityItemType)?UI.universityItemType:'assignment';
    UI.universityItemType=type;
    uniSetValue('#uniItemType',type);
    const exam=type==='exam';
    const fields=$('#uniExamFields');if(fields){fields.hidden=!exam;fields.style.display=exam?'grid':'none';}
    uniSetValue('#uniItemDateLabel',exam?'تاریخ امتحان':'تاریخ تحویل');
    document.querySelectorAll('[data-uni-act="itemType"]').forEach(button=>{
      const on=button.dataset.type===type;
      button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));
    });
    const editing=UI.universityEditingItem?findItem(UI.universityEditingItem):null;
    uniSetValue('#uniItemModalTitle',(editing?'ویرایش ':'ثبت ')+(KIND_LABEL[type]||'مورد'));
  }
  function openItemEditor(id,type){
    const s=uniState();if(!s)return;
    const item=id?findItem(id):null;
    const kind=item?item.universityKind:(KINDS.includes(type)?type:'assignment');
    UI.universityEditingItem=item?String(item.id):null;
    UI.universityItemType=kind;
    uniSetValue('#uniItemModalTitle',item?'ویرایش '+(KIND_LABEL[kind]||'مورد'):'ثبت مورد جدید');
    const form=$('#universityItemForm');if(!form)return;
    form.reset();
    uniSetValue('#uniItemTitle',item?item.t:'');
    fillCourseSelect($('#uniItemCourse'),item?item.courseId:'');
    uniSetValue('#uniItemDate',item?itemDate(item):TODAY);
    uniSetValue('#uniItemNotes',item?item.desc||'':'');
    uniSetValue('#uniItemPriority',item?item.pri||'':'');
    uniSetValue('#uniItemGrade',item?grade(item):'');
    uniSetValue('#uniItemGradeMax',item?gradeMax(item):20);
    const del=$('#uniItemDelete');if(del){del.hidden=!item;del.dataset.id=item?String(item.id):'';}
    syncItemForm();
    uniOpenModal('universityItemModal');
    if(window.syncPolishUI)window.syncPolishUI();
    setTimeout(()=>{const input=$('#uniItemTitle');if(input)input.focus();},60);
  }
  function openScheduleCell(day,index){
    const s=uniState();if(!s)return;
    const row=Number(index),d=Number(day);
    if(!s.ttRows[row]||d<0||d>6)return;
    UI.universityScheduleCell={day:d,row};
    const raw=s.timetable&&s.timetable[d+':'+row]||'';
    UI.universityScheduleCell.raw=raw;
    fillScheduleCourseSelect(raw);
    uniSetValue('#uniScheduleCellLabel',JDAYS[d]+' · '+(s.ttRows[row].time||'بدون ساعت'));
    uniOpenModal('universityScheduleModal');
  }

  function uniStatCard(label,value,key){
    return `<div class="uni-stat" data-uni-stat="${key}"><strong class="num">${value}</strong><span>${esc(label)}</span></div>`;
  }
  function courseRow(course){
    const related=items().filter(task=>String(task.courseId)===String(course.id)).length;
    const meta=[course.code?`<span>${esc(course.code)}</span>`:'',course.credits!=null?`<span class="num">${uniFormatNumber(course.credits)} واحد</span>`:'',course.instructor?`<span>${esc(course.instructor)}</span>`:''].filter(Boolean).join('');
    return `<article class="uni-course-row">
      <span class="uni-course-dot" style="--uni-course-color:${esc(course.color)}"></span>
      <div class="uni-course-main"><div class="uni-course-name">${esc(course.name)}</div><div class="uni-course-meta">${meta||'<span>بدون جزئیات</span>'}<span>${fa(related)} مورد دانشگاهی</span></div></div>
      <div class="uni-row-actions"><button type="button" class="iconbtn" data-uni-act="editCourse" data-id="${esc(course.id)}" aria-label="ویرایش ${esc(course.name)}" title="ویرایش">${ic('edit','sm')}</button><button type="button" class="iconbtn uni-danger" data-uni-act="deleteCourse" data-id="${esc(course.id)}" aria-label="حذف ${esc(course.name)}" title="حذف">${ic('trash','sm')}</button></div>
    </article>`;
  }
  function itemRow(task){
    const done=!!task.done,date=itemDate(task),overdue=!done&&date&&date<TODAY;
    const exam=task.universityKind==='exam';
    return `<article class="uni-item-row ${done?'is-done':''} ${overdue?'is-overdue':''}">
      <button type="button" class="uni-check ${done?'on':''}" data-uni-act="toggleItem" data-id="${esc(task.id)}" aria-label="${done?'بازگرداندن':'انجام شد'} ${esc(task.t)}" aria-pressed="${done?'true':'false'}">${done?ic('check','sm'):''}</button>
      <div class="uni-item-main"><div class="uni-item-title">${esc(task.t)}</div><div class="uni-item-meta"><span class="uni-chip">${esc(KIND_LABEL[task.universityKind])}</span><span class="uni-chip">${esc(courseName(task))}</span><span class="uni-chip ${overdue?'uni-overdue':''}">${ic('cal','sm')} ${date?esc(uniDateLabel(date)):'بدون تاریخ'}</span></div>${task.desc?`<div class="uni-item-note">${esc(task.desc)}</div>`:''}</div>
      <div class="uni-item-side">${exam?`<strong class="uni-grade num">${esc(gradeLabel(task))}</strong>`:''}<span class="uni-relative ${overdue?'uni-overdue':''}">${esc(uniRelativeLabel(date))}</span><div class="uni-row-actions"><button type="button" class="iconbtn" data-uni-act="editItem" data-id="${esc(task.id)}" aria-label="ویرایش ${esc(task.t)}" title="ویرایش">${ic('edit','sm')}</button><button type="button" class="iconbtn uni-danger" data-uni-act="deleteItem" data-id="${esc(task.id)}" aria-label="حذف ${esc(task.t)}" title="حذف">${ic('trash','sm')}</button></div></div>
    </article>`;
  }
  function upcomingRow(task){
    const date=itemDate(task);
    return `<button type="button" class="uni-upcoming-row" data-uni-act="editItem" data-id="${esc(task.id)}"><span class="uni-upcoming-icon">${ic(task.universityKind==='exam'?'gradCap':'bookOpen','sm')}</span><span class="uni-upcoming-main"><strong>${esc(task.t)}</strong><small>${esc(KIND_LABEL[task.universityKind])} · ${esc(courseName(task))}</small></span><span class="uni-upcoming-date num">${date?esc(uniShortDate(date)):'—'}<small>${esc(uniRelativeLabel(date))}</small></span></button>`;
  }
  function emptyState(text,action,label,type){
    return `<div class="uni-empty"><span>${ic('bookOpen','sm')}</span><p>${esc(text)}</p>${action?`<button type="button" class="btn uni-primary sm" data-uni-act="${action}"${type?` data-type="${type}"`:''}>${ic('plus','sm')} ${esc(label)}</button>`:''}</div>`;
  }
  function scheduleGrid(){
    const s=uniState();if(!s)return'';
    const rows=Array.isArray(s.ttRows)?s.ttRows:[];
    if(!rows.length)return emptyState('جدول هنوز خالی است. یک بازه‌ی ساعت اضافه کن و درس‌ها را در خانه‌ها بگذار.','scheduleAddRow','افزودن بازه‌ی ساعت');
    let html='<div class="uni-schedule-scroll"><div class="uni-schedule-grid"><div class="uni-schedule-head">ساعت</div>'+JDAYS.map(day=>`<div class="uni-schedule-head">${esc(day)}</div>`).join('');
    rows.forEach((row,index)=>{
      html+=`<div class="uni-time-cell"><button type="button" class="uni-time" data-uni-act="scheduleTime" data-i="${index}" title="تغییر ساعت">${esc(row.time||'—')}</button><button type="button" class="iconbtn uni-danger" data-uni-act="scheduleDeleteRow" data-i="${index}" aria-label="حذف بازه ${esc(row.time||'')}" title="حذف ردیف">${ic('x','sm')}</button></div>`;
      for(let day=0;day<7;day++){
        const raw=s.timetable&&s.timetable[day+':'+index]||'';
        const label=timetableLabel(raw),color=timetableColor(raw)||'#a5b4fc';
        html+=`<button type="button" class="uni-schedule-slot ${label?'filled':''}" data-uni-act="scheduleCell" data-d="${day}" data-s="${index}" style="--uni-course-color:${esc(color)}" aria-label="${esc(JDAYS[day]+'، '+(row.time||'ساعت')+'، '+(label||'بدون کلاس'))}">${label?`<span>${esc(label)}</span>`:'<span class="uni-slot-empty">—</span>'}</button>`;
      }
    });
    return html+'</div></div>';
  }

  function renderUniversity(){
    const s=uniState(),root=$('#universityRoot');if(!s||!root)return;
    const all=items(),assignments=all.filter(task=>task.universityKind!=='exam'),exams=items('exam');
    const pendingAssignments=assignments.filter(task=>task.universityKind==='assignment'&&!task.done).length;
    const pendingProjects=assignments.filter(task=>task.universityKind==='project'&&!task.done).length;
    const average=averageGrade();
    const upcoming=all.filter(task=>!task.done&&itemDate(task)).sort((a,b)=>itemDate(a).localeCompare(itemDate(b)));
    const next=upcoming[0]||null;
    const filter=UI.universityAssignmentFilter||'all';
    const visibleAssignments=assignments.filter(task=>filter==='all'||filter==='done'&&task.done||filter===task.universityKind).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||itemDate(a).localeCompare(itemDate(b)));
    const filterButton=(value,label)=>`<button type="button" class="uni-filter ${filter===value?'on':''}" data-uni-act="assignmentFilter" data-filter="${value}" aria-pressed="${filter===value?'true':'false'}">${esc(label)}</button>`;
    root.innerHTML=`
      <div class="uni-shell">
        <section class="uni-card uni-hero">
          <div class="uni-hero-head"><div class="uni-title-group"><span class="uni-title-icon">${ic('gradCap')}</span><div><span class="uni-eyebrow">ترم تحصیلی</span><h1>دانشگاه</h1><p>درس‌ها، تکالیف و امتحان‌ها در یک برنامه.</p></div></div><div class="uni-hero-actions"><button type="button" class="btn uni-primary sm" data-uni-act="newCourse">${ic('plus','sm')} درس جدید</button><button type="button" class="btn uni-secondary sm" data-uni-act="newItem" data-type="assignment">${ic('plus','sm')} تکلیف یا پروژه</button><button type="button" class="btn uni-secondary sm" data-uni-act="newItem" data-type="exam">${ic('plus','sm')} امتحان</button></div></div>
          <div class="uni-stats">${uniStatCard('درس',fa(courses().length),'courses')}${uniStatCard('تکلیف',fa(pendingAssignments),'assignments')}${uniStatCard('پروژه',fa(pendingProjects),'projects')}${uniStatCard('میانگین نمره',average===null?'—':uniFormatNumber(average.toFixed(1)),'average')}</div>
          <div class="uni-next">${next?`<span class="uni-next-label">${ic('clock','sm')} بعدی</span>${upcomingRow(next)}`:'<span class="uni-next-label">برنامه‌ات را بساز</span><span class="uni-next-empty">اولین درس، تکلیف یا امتحان را اضافه کن.</span>'}</div>
        </section>

        <section class="uni-card">
          <div class="uni-card-head"><div class="uni-section-title"><span>${ic('bookOpen')}</span><div><h2>درس‌ها</h2><p>درس‌های این ترم و مشخصات هر درس.</p></div></div><button type="button" class="btn uni-primary sm" data-uni-act="newCourse">${ic('plus','sm')} درس جدید</button></div>
          <div class="uni-course-list">${courses().length?courses().map(courseRow).join(''):emptyState('هنوز درسی اضافه نشده؛ با «درس جدید» ترم را شروع کن.','newCourse','افزودن درس')}</div>
        </section>

        <section class="uni-card">
          <div class="uni-card-head"><div class="uni-section-title"><span>${ic('list')}</span><div><h2>تکالیف و پروژه‌ها</h2><p>ددلاین‌ها همین‌جا با تقویم ماه و کارهای امروز هماهنگ می‌شوند.</p></div></div><button type="button" class="btn uni-primary sm" data-uni-act="newItem" data-type="assignment">${ic('plus','sm')} ثبت مورد</button></div>
          <div class="uni-filters" role="group" aria-label="فیلتر تکالیف و پروژه‌ها">${filterButton('all','همه')}${filterButton('assignment','تکلیف')}${filterButton('project','پروژه')}${filterButton('done','انجام‌شده')}</div>
          <div class="uni-item-list">${visibleAssignments.length?visibleAssignments.map(itemRow).join(''):emptyState(filter==='done'?'هنوز تکلیف یا پروژه‌ای انجام‌شده نیست.':'برای این فیلتر موردی نیست. یک تکلیف یا پروژه جدید ثبت کن.','newItem','ثبت تکلیف یا پروژه','assignment')}</div>
        </section>

        <section class="uni-card" id="uniScheduleCard">
          <div class="uni-card-head"><div class="uni-section-title"><span>${ic('calDays')}</span><div><h2>برنامه هفتگی کلاسی</h2><p>همین جدول در تب «برنامه هفتگی» و روزهای ماه هم دیده می‌شود.</p></div></div><div class="uni-card-actions"><button type="button" class="btn uni-secondary sm" data-uni-act="scheduleAddRow">${ic('plus','sm')} ردیف</button><button type="button" class="btn uni-primary sm" data-uni-act="newCourse">${ic('plus','sm')} درس</button></div></div>
          ${scheduleGrid()}
          <div class="uni-schedule-help">روی هر خانه بزن تا درس آن ساعت را انتخاب کنی؛ روی ساعت برای ویرایش یا حذف ردیف بزن.</div>
        </section>

        <section class="uni-card">
          <div class="uni-card-head"><div class="uni-section-title"><span>${ic('gradCap')}</span><div><h2>امتحانات و نمره‌ها</h2><p>تاریخ امتحان و نمره‌ها را ثبت کن؛ میانگین خودکار حساب می‌شود.</p></div></div><button type="button" class="btn uni-primary sm" data-uni-act="newItem" data-type="exam">${ic('plus','sm')} امتحان جدید</button></div>
          <div class="uni-item-list uni-exam-list">${exams.length?sortedItems('exam').map(itemRow).join(''):emptyState('هنوز امتحانی ثبت نشده؛ تاریخ و نمره‌ی امتحان را اضافه کن.','newItem','افزودن امتحان','exam')}</div>
        </section>

        <div class="uni-sync-links"><span>هماهنگ با بقیه‌ی پلنر:</span><button type="button" class="btn uni-secondary sm" data-act="gotoTab" data-id="today">امروز</button><button type="button" class="btn uni-secondary sm" data-act="gotoTab" data-id="week">هفته</button><button type="button" class="btn uni-secondary sm" data-act="gotoTab" data-id="month">ماه</button><button type="button" class="btn uni-secondary sm" data-act="gotoTab" data-id="table">برنامه هفتگی</button></div>
        <button type="button" class="uni-fab" data-uni-act="newItem" data-type="assignment" aria-label="ثبت تکلیف یا پروژه جدید" title="ثبت مورد جدید">${ic('plus')}</button>
      </div>`;
  }

  async function deleteCourse(id){
    const s=uniState(),course=courseById(id);if(!s||!course)return;
    const linked=s.tasks.filter(task=>isUniversityTask(task)&&String(task.courseId)===String(course.id));
    const cells=Object.keys(s.timetable||{}).filter(key=>String(s.timetable[key])===COURSE_PREFIX+course.id);
    const message=linked.length||cells.length?`درس «${course.name}» و ${fa(linked.length)} مورد دانشگاهی و ${fa(cells.length)} خانه‌ی کلاسی مرتبط حذف شوند؟`:'درس «'+course.name+'» حذف شود؟';
    if(!await askConfirm(message))return;
    s.tasks=s.tasks.filter(task=>!(isUniversityTask(task)&&String(task.courseId)===String(course.id)));
    Object.keys(s.timetable||{}).forEach(key=>{if(String(s.timetable[key])===COURSE_PREFIX+course.id)delete s.timetable[key];});
    s.university.courses=s.university.courses.filter(c=>String(c.id)!==String(course.id));
    UI.universityEditingCourse=null;uniCloseModal('universityCourseModal');save();toast('درس حذف شد');
  }
  async function deleteItem(id){
    const s=uniState(),item=findItem(id);if(!s||!item)return;
    if(!await askConfirm('«'+item.t+'» از دانشگاه و برنامه‌ی پلنر حذف شود؟'))return;
    s.tasks=s.tasks.filter(task=>String(task.id)!==String(item.id));
    UI.universityEditingItem=null;uniCloseModal('universityItemModal');save();toast('مورد دانشگاهی حذف شد');
  }
  function toggleItem(id){
    const item=findItem(id);if(!item)return;
    toggleTask(item,TODAY);
    toast(item.done?'انجام شد':'به لیست بازگردانده شد');
  }
  async function addScheduleRow(){
    const s=uniState();if(!s)return;
    const value=await askPrompt('ساعت (مثلاً 08:00-09:30):','08:00-09:30');
    if(value===null)return;
    const time=value.trim();if(!time){toast('ساعت را وارد کن');return;}
    if(!Array.isArray(s.ttRows))s.ttRows=[];if(!s.timetable||typeof s.timetable!=='object')s.timetable={};
    s.ttRows.push({time});save();toast('بازه‌ی ساعت اضافه شد');
  }
  async function editScheduleRow(index){
    const s=uniState();if(!s||!s.ttRows[index])return;
    const value=await askPrompt('ساعت (مثلاً 08:00-09:30):',s.ttRows[index].time);
    if(value===null||!value.trim())return;
    s.ttRows[index].time=value.trim();save();toast('ساعت به‌روزرسانی شد');
  }
  async function deleteScheduleRow(index){
    const s=uniState();if(!s||!s.ttRows[index])return;
    if(!await askConfirm('ردیف «'+s.ttRows[index].time+'» و خانه‌های آن حذف شوند؟'))return;
    s.ttRows.splice(index,1);
    const next={};Object.keys(s.timetable||{}).forEach(key=>{const parts=key.split(':'),day=Number(parts[0]),row=Number(parts[1]);if(row===index)return;next[day+':'+(row>index?row-1:row)]=s.timetable[key];});
    s.timetable=next;save();toast('ردیف حذف شد');
  }
  function saveScheduleCell(){
    const s=uniState(),cell=UI.universityScheduleCell;if(!s||!cell||!s.ttRows[cell.row])return;
    const select=$('#uniScheduleCourse'),value=select?select.value:'';
    let next='';
    if(value==='__custom__')next=cell.raw||'';
    else if(value)next=COURSE_PREFIX+value;
    const key=cell.day+':'+cell.row;
    if(next)s.timetable[key]=next;else delete s.timetable[key];
    UI.universityScheduleCell=null;uniCloseModal('universityScheduleModal');save();toast('کلاس این خانه ثبت شد');
  }
  function clearScheduleCell(){
    const s=uniState(),cell=UI.universityScheduleCell;if(!s||!cell)return;
    delete s.timetable[cell.day+':'+cell.row];UI.universityScheduleCell=null;uniCloseModal('universityScheduleModal');save();toast('کلاس از این خانه برداشته شد');
  }

  document.addEventListener('click',async event=>{
    const el=event.target&&event.target.closest?event.target.closest('[data-uni-act]'):null;if(!el)return;
    event.preventDefault();
    const act=el.dataset.uniAct;
    try{
      if(act==='newCourse')openCourseEditor(null);
      else if(act==='editCourse')openCourseEditor(el.dataset.id);
      else if(act==='deleteCourse')await deleteCourse(el.dataset.id);
      else if(act==='newItem')openItemEditor(null,el.dataset.type||'assignment');
      else if(act==='editItem')openItemEditor(el.dataset.id);
      else if(act==='deleteItem')await deleteItem(el.dataset.id);
      else if(act==='toggleItem')toggleItem(el.dataset.id);
      else if(act==='itemType'){UI.universityItemType=el.dataset.type;syncItemForm();}
      else if(act==='assignmentFilter'){UI.universityAssignmentFilter=el.dataset.filter||'all';renderUniversity();}
      else if(act==='scheduleCell')openScheduleCell(el.dataset.d,el.dataset.s);
      else if(act==='scheduleAddRow')await addScheduleRow();
      else if(act==='scheduleTime')await editScheduleRow(Number(el.dataset.i));
      else if(act==='scheduleDeleteRow')await deleteScheduleRow(Number(el.dataset.i));
      else if(act==='clearScheduleCell')clearScheduleCell();
      else if(act==='close')uniCloseModal(el.dataset.modal);
    }catch(error){console.error(error);toast('انجام نشد؛ دوباره تلاش کن');}
  });

  document.addEventListener('submit',event=>{
    const form=event.target;if(!form)return;
    if(form.id==='universityCourseForm'){
      event.preventDefault();const s=uniState();if(!s)return;
      const name=$('#uniCourseName').value.trim();
      if(!name){toast('نام درس را بنویس');return;}
      const duplicate=courses().find(c=>c.name===name&&String(c.id)!==String(UI.universityEditingCourse||''));
      if(duplicate){toast('درسی با این نام وجود دارد');return;}
      const creditsText=$('#uniCourseCredits').value.trim(),credits=creditsText===''?null:numeric(creditsText);
      if(creditsText&&credits===null||credits!==null&&credits<0){toast('تعداد واحد معتبر نیست');return;}
      const data={name,code:$('#uniCourseCode').value.trim(),instructor:$('#uniCourseInstructor').value.trim(),credits,color:safeColor($('#uniCourseColor').value)};
      const existing=UI.universityEditingCourse?courseById(UI.universityEditingCourse):null;
      if(existing){Object.assign(existing,data);s.tasks.forEach(task=>{if(isUniversityTask(task)&&String(task.courseId)===String(existing.id))task.sub=existing.name;});}
      else s.university.courses.push({id:uniUid('c'),...data});
      UI.universityEditingCourse=null;uniCloseModal('universityCourseModal');save();toast(existing?'درس به‌روزرسانی شد':'درس اضافه شد');return;
    }
    if(form.id==='universityItemForm'){
      event.preventDefault();const s=uniState();if(!s)return;
      const title=$('#uniItemTitle').value.trim(),date=$('#uniItemDate').value;
      if(!title){toast('عنوان را بنویس');return;}
      if(!uniValidDate(date)){toast('تاریخ را درست انتخاب کن');return;}
      const type=KINDS.includes(UI.universityItemType)?UI.universityItemType:'assignment';
      const courseId=$('#uniItemCourse').value||'',linked=courseId?courseById(courseId):null;
      const gradeText=$('#uniItemGrade').value.trim(),maxText=$('#uniItemGradeMax').value.trim();
      const gradeValue=gradeText===''?null:numeric(gradeText),maxValue=maxText===''?20:numeric(maxText);
      if(type==='exam'&&(maxValue===null||maxValue<=0||gradeValue!==null&&(gradeValue<0||gradeValue>maxValue))){toast('نمره باید بین صفر و حداکثر نمره باشد');return;}
      const existing=UI.universityEditingItem?findItem(UI.universityEditingItem):null;
      const data={t:title,desc:$('#uniItemNotes').value.trim(),cat:'study',sub:linked?linked.name:'دانشگاه',pri:$('#uniItemPriority').value||'',rep:'موقت',date,universityKind:type,courseId:linked?String(linked.id):'',grade:type==='exam'?gradeValue:null,gradeMax:type==='exam'?(maxValue||20):20};
      if(existing){Object.assign(existing,data);existing.updatedAt=new Date().toISOString();}
      else s.tasks.push({id:uniUid('u'),done:false,doneDate:null,min:60,xp:12,createdAt:new Date().toISOString(),...data});
      UI.universityEditingItem=null;uniCloseModal('universityItemModal');save();toast(existing?'تغییرات ذخیره شد':'مورد دانشگاهی اضافه شد');return;
    }
    if(form.id==='universityScheduleForm'){
      event.preventDefault();saveScheduleCell();
    }
  });

  window.renderUniversity=renderUniversity;
  window.UniversityTab={
    render:renderUniversity,uniState,courses,items,findItem,isUniversityTask,openCourseEditor,openItemEditor,openScheduleCell,
    timetableLabel,timetableColor,timetableInput,classesOnDate,uniValidDate,averageGrade,
  };
  window.universityTimetableLabel=timetableLabel;
  window.universityTimetableColor=timetableColor;
  window.universityTimetableInput=timetableInput;
  window.universityClassesOnDate=classesOnDate;
})();
