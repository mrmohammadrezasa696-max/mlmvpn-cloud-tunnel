/* E8: central delegated handlers (verbatim move) */
function animateStar(el){
  if(!el||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return;
  el.classList.remove('star-pop');
  void el.offsetWidth;
  el.classList.add('star-pop');
  clearTimeout(el._starPopTimer);
  el._starPopTimer=setTimeout(()=>el.classList.remove('star-pop'),260);
}
function animateTaskDone(el,t,d){
  const wasDone=t.rep==='موقت'?(t.done===true):isAwarded(d,'task:'+t.id);
  if(wasDone){toggleTask(t,d);return;}
  const row=el.closest?el.closest('.tkcard,.item,.trow,.urgrow'):null;
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!row||reduced){toggleTask(t,d,true);toast('انجام شد');return;}
  row.classList.add('task-done-anim');
  if(!row.querySelector('.task-done-badge')){const b=document.createElement('span');b.className='task-done-badge';b.textContent='انجام شد';(row.querySelector('.tkhead')||row).appendChild(b);}
  setTimeout(()=>{toggleTask(t,d,true);toast('انجام شد');},240);
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act]');
  if(el){
    const act=el.dataset.act;
    if(act==='tab'){CUR=el.dataset.id;renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='gotoToday'){CUR='today';SEL=TODAY;UI.weekOff=0;renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='gotoGoals'){CUR='goals';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='gotoHabits'){CUR='habits';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='gotoTab'){
      const hb=$('#heroResults');if(hb)hb.classList.remove('show');
      if(el.dataset.kind){goHeroSearchResult(el);return;}
      CUR=el.dataset.id;renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;
    }
    if(act==='headThemes'){openThemesModal();return;}
    if(act==='headGuide'){startTour();return;}
    if(act==='heroSearchBtn'){doHeroSearch($('#heroSearch').value);return;}
    if(act==='openCat'){openCatModal(el.dataset.id);return;}
    if(act==='catPrev'){UI.catOff=(UI.catOff||0)-1;renderCatModal();return;}
    if(act==='catNext'){UI.catOff=(UI.catOff||0)+1;renderCatModal();return;}
    if(act==='closeModal'){closeModalById(el.dataset.m);return;}
    if(act==='openTaskNew'){openTaskModal(null);return;}
    if(act==='editTask'){
      const task=S.tasks.find(x=>x.id===el.dataset.id);
      if(task&&window.UniversityTab&&UniversityTab.isUniversityTask(task)){UniversityTab.openItemEditor(task.id);return;}
      openTaskModal(el.dataset.id);return;
    }
    if(act==='tmAlertToggle'){const w=$('#tmTimeWrap');w.style.display=w.style.display==='none'?'inline':'none';return;}
    if(act==='taskExpand'){
      const id=el.dataset.id,fullMode=S.todayMode!=='compact';
      if(!UI.collapsed)UI.collapsed=new Set();
      if(fullMode){if(UI.collapsed.has(id))UI.collapsed.delete(id);else UI.collapsed.add(id);}
      else{if(UI.expanded.has(id))UI.expanded.delete(id);else UI.expanded.add(id);}
      renderToday();return;
    }
    if(act==='todayMode'){S.todayMode=S.todayMode==='full'?'compact':'full';UI.collapsed=new Set();UI.expanded=new Set();save();return;}
    if(act==='dayPrev'){if(typeof tbShiftDate==='function')tbShiftDate(-1);else SEL=addDays(SEL,-1);renderCurrent();return;}
    if(act==='dayNext'){if(typeof tbShiftDate==='function')tbShiftDate(1);else SEL=addDays(SEL,1);renderCurrent();return;}
    if(act==='dayPick'){const di=$('#dayDateInput');if(di){di.value=SEL;openJalaliPicker(di,el);}return;}
    if(act==='datePick'){const di=document.getElementById(el.dataset.dateInput||'');if(di)openJalaliPicker(di,el);return;}
    if(act==='quickAdd'){
      const inp=$('#quickTaskInput');const v=inp.value.trim();if(!v)return;
      const subs0=subList('study');
      const goal=$('#quickGoalSel')&&$('#quickGoalSel').value?S.goals.find(g=>g.id===$('#quickGoalSel').value&&!g.archived):null;
      S.tasks.push({id:'t'+Date.now()+'-'+Math.random().toString(36).slice(2,7),t:v,cat:goal?(goal.cat||'study'):'study',sub:goal?catOf(goal.cat||'study').n:(subs0[0]||''),min:goal?30:60,xp:goal?8:12,pri:'متوسط',rep:'موقت',date:SEL,done:false,goalId:goal?goal.id:null,goalTask:!!goal,source:goal?'goal':undefined});
      inp.value='';if($('#quickGoalSel'))$('#quickGoalSel').value='';
      toast(goal?'کار سریع هدف‌دار به امروز و کارهای فوری اضافه شد':'کار سریع اضافه شد');save();return;
    }
    if(act==='urgentTask'){
      const task=S.tasks.find(t=>t.id===el.dataset.id);
      if(!task)return;
      if(typeof tbSelectDate==='function')tbSelectDate(task.date||TODAY,true);else SEL=task.date||TODAY;CUR='today';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;
    }
    if(act==='taskNow'){
      const t=S.tasks.find(x=>x.id===el.dataset.id);
      if(t){if(!t.start)t.start=nowTimeStr();t.end=nowTimeStr();if(typeof tbSyncTaskDuration==='function')tbSyncTaskDuration(t);save();}
      return;
    }
    if(act==='spendPlus'){adjustSpent(el.dataset.id,15);return;}
    if(act==='spendMinus'){adjustSpent(el.dataset.id,-15);return;}
    if(act==='remToday'){const r=S.reminders.find(x=>x.id===el.dataset.id);if(r){r.date=SEL;save();toast('به امروز منتقل شد');}return;}
    if(act==='remTomorrow'){const r=S.reminders.find(x=>x.id===el.dataset.id);if(r){r.date=addDays(SEL,1);save();toast('به فردا منتقل شد');}return;}
    if(act==='openAlert'){const am=$('#amDate');if(am)am.value=SEL;$('#alertModal').classList.add('open');return;}
    if(act==='toggleTagsPanel'){UI.showTags=!UI.showTags;renderToday();return;}
    if(act==='toggleCatsPanel'){UI.showCats=!UI.showCats;renderToday();return;}
    if(act==='presetTag'){
      if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:'',tags:[],cats:[]};
      if(!S.notes[SEL].tags)S.notes[SEL].tags=[];
      const tg=el.dataset.t;
      if(!S.notes[SEL].tags.includes(tg))S.notes[SEL].tags.push(tg);
      save();return;
    }
    if(act==='addTag'){
      const inp=$('#tagInput');let v=inp.value.trim();if(!v)return;
      if(!v.startsWith('#'))v='#'+v;
      if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:'',tags:[],cats:[]};
      if(!S.notes[SEL].tags)S.notes[SEL].tags=[];
      if(!S.notes[SEL].tags.includes(v))S.notes[SEL].tags.push(v);
      inp.value='';save();return;
    }
    if(act==='removeTag'){
      const n=S.notes[SEL];if(n&&n.tags){n.tags=n.tags.filter(x=>x!==el.dataset.t);save();}
      return;
    }
    if(act==='noteCat'){
      if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:'',tags:[],cats:[]};
      if(!S.notes[SEL].cats)S.notes[SEL].cats=[];
      const cn=el.dataset.c;
      if(S.notes[SEL].cats.includes(cn))S.notes[SEL].cats=S.notes[SEL].cats.filter(x=>x!==cn);
      else S.notes[SEL].cats.push(cn);
      save();return;
    }
    if(act==='removeNoteCat'){
      const n=S.notes[SEL];if(n&&n.cats){n.cats=n.cats.filter(x=>x!==el.dataset.c);save();}
      return;
    }
    if(act==='diaryOpen'){openDiary();return;}
    if(act==='diaryFilter'){UI.diaryFilter=el.dataset.f;renderDiary();return;}
    if(act==='diaryCat'){UI.diaryCat=el.dataset.c;renderDiary();return;}
    if(act==='diaryEntry'){const c=el.closest('.jentry');if(c)c.classList.toggle('open');return;}
    if(act==='closeDay'){openCloseDay();return;}
    if(act==='cdToggle'){const it=(UI.cdItems||[]).find(x=>x.id===el.dataset.id&&x.kind===el.dataset.kind);if(it){it.checked=!it.checked;renderCloseDay();}return;}
    if(act==='cdDoneItem'){const kind=el.dataset.kind,id=el.dataset.id;if(kind==='rem'){const r=(S.reminders||[]).find(x=>x.id===id);if(r)r.done=true;}else{const t=S.tasks.find(x=>x.id===id);if(t&&!taskDoneOn(t,SEL))toggleTask(t,SEL);}UI.cdItems=(UI.cdItems||[]).filter(x=>!(x.id===id&&x.kind===kind));save();renderCloseDay();return;}
    if(act==='cdTransfer'){cdMove(addDays(SEL,1));cdFinish();return;}
    if(act==='cdPick'){cdShowPick();return;}
    if(act==='cdConfirmPick'){const iso=jalaliToISO(+$('#cdYear').value,+$('#cdMonth').value,+$('#cdDay').value);if(!iso){toast('تاریخ رو درست انتخاب کن');return;}cdMove(iso);cdFinish();return;}
    if(act==='cdJust'){cdFinish();return;}
    if(act==='restDay'){
      if(!S.restDays)S.restDays={};
      S.restDays[SEL]=!S.restDays[SEL];
      if(!S.restDays[SEL])delete S.restDays[SEL];
      save();
      renderToday();renderDash();
      const restBtn=$('#restDayBtn');if(restBtn)restBtn.setAttribute('aria-pressed',String(!!S.restDays[SEL]));
      toast(S.restDays[SEL]?'امروز روز آزاده؛ استریک به‌روز شد':'روز آزاد برداشته شد؛ استریک به‌روز شد');
      return;
    }
    if(act==='resetDay'){
      if(!await askConfirm('چک‌این امروز (خواب، ستاره، یادداشت، عادت‌ها) ریست بشه؟'))return;
      delete S.notes[SEL];
      effHabits().forEach(h=>{delete S.habitsLog[SEL+'|'+h.id];});
      if(S.restDays)delete S.restDays[SEL];
      toast('روز ریست شد');
      save();return;
    }
    if(act==='dashCustomize'){openDashCustomize();return;}
    if(act==='dashMove'){dashMoveWidget(el.dataset.id,el.dataset.dir);return;}
    if(act==='dashToggle'){dashToggleWidget(el.dataset.id);return;}
    if(act==='dashReset'){dashResetLayout();return;}
    if(act==='heatMode'){UI.heatMode=el.dataset.m;renderDash();return;}
    if(act==='task'||act==='taskDay'){
      const t=S.tasks.find(x=>x.id===el.dataset.id);
      if(t)animateTaskDone(el,t,el.dataset.d||TODAY);
      return;
    }
    if(act==='delTask'){if(await askConfirm('این کار حذف بشه؟')){S.tasks=S.tasks.filter(x=>x.id!==el.dataset.id);save();}return;}
    if(act==='rem'){const r=S.reminders.find(x=>x.id===el.dataset.id);if(r){r.done=true;award(TODAY,'rem:'+r.id,5);save();}return;}
    if(act==='delRem'){S.reminders=S.reminders.filter(x=>x.id!==el.dataset.id);save();return;}
    if(act==='delAlert'){S.alerts=(S.alerts||[]).filter(x=>x.id!==el.dataset.id);save();return;}
    if(act==='habitToday'||act==='habitCell'){
      const d=el.dataset.d||TODAY,id=el.dataset.id;
      const h=effHabits().find(x=>x.id===id);
      const k=habitLogKey(h,d,id);
      const cur=habitDone(d,id);
      S.habitsLog[k]=!cur;
      save();
      const ne=document.querySelector('[data-act="'+act+'"][data-id="'+id+'"]'+(el.dataset.d?'[data-d="'+d+'"]':''));
      if(ne){ne.classList.remove('pop');void ne.offsetWidth;ne.classList.add('pop');}
      return;
    }
    if(act==='goalCount'){
      const g=S.goals.find(x=>x.id===el.dataset.id);
      if(g){g.count=Math.max(0,Math.min(g.target||1,(g.count||0)+(+el.dataset.delta)));if(g.count>=(g.target||1))toast('هدف ماهانه کامل شد');save();}
      return;
    }
    if(act==='subgoal'){
      if(e.target.closest('.del'))return;
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      if(g&&g.subs[g.subs.length-1]!==undefined){
        const s=g.subs[+el.dataset.i];
        setSubtreeDone(s,!subDone(s));
        save();
        const ne2=document.querySelector('[data-act="subgoal"][data-gid="'+el.dataset.gid+'"][data-i="'+el.dataset.i+'"]');
        if(ne2){ne2.classList.remove('pop');void ne2.offsetWidth;ne2.classList.add('pop');}
      }
      return;
    }
    if(act==='delGoal'){if(await askConfirm('این هدف حذف بشه؟')){S.goals=S.goals.filter(x=>x.id!==el.dataset.id);save();}return;}
    if(act==='roadItem'){
      if(e.target.closest('.del'))return;
      const it=S.roadmap[+el.dataset.p].items[+el.dataset.i];
      it.done=!it.done;save();return;
    }
    if(act==='delRoadItem'){e.stopPropagation();S.roadmap[+el.dataset.p].items.splice(+el.dataset.i,1);save();return;}
    if(act==='delPhase'){
      const index=+el.dataset.i;
      if(await askConfirm('این فاز حذف بشه؟')){
        S.roadmap.splice(index,1);
        if(Array.isArray(UI.roadOpen))UI.roadOpen=UI.roadOpen.filter(i=>i!==index).map(i=>i>index?i-1:i);
        save();
      }
      return;
    }
    if(act==='calMore'){
      const d=el.dataset.d;
      if(UI.calOpen.has(d))UI.calOpen.delete(d);else UI.calOpen.add(d);
      renderMonth();return;
    }
    if(act==='weekBar'){UI.weekDayDetail=UI.weekDayDetail===el.dataset.d?null:el.dataset.d;renderStats();return;}
    if(act==='catDay'){
      const c=catOf(el.dataset.c);
      const m=histEntry(el.dataset.d).min[el.dataset.c]||0;
      toast(jd(el.dataset.d)+' · '+c.n+': '+fmtHM(m));
      return;
    }
    if(act==='journalEdit'){openJournalEdit(el.dataset.id);return;}
    if(act==='journalCancelEdit'){resetJournalForm();return;}
    if(act==='delJournal'){deleteJournalEntry(el.dataset.id);return;}
    if(act==='delTx'){
      const t=S.finance.tx.find(x=>x.id===el.dataset.id);
      if(t){S.finance.accounts.main-=t.ty==='in'?t.amt:-t.amt;S.finance.tx=S.finance.tx.filter(x=>x.id!==t.id);if(typeof finInvalidateRepIndex==='function')finInvalidateRepIndex();save();}
      return;
    }
    if(act==='payDebt'){
      const d=S.finance.debts.find(x=>x.id===el.dataset.id);
      if(!d)return;
      const rem=d.amt-d.paid;
      const v=await askPrompt('مبلغ پرداختی (تومان) — مانده: '+faNum(rem),String(rem));
      if(v===null)return;
      const amt=Math.min(rem,Math.max(0,parseInt(v.replace(/[^\d]/g,''))||0));
      if(amt<=0){toast('مبلغ معتبری نیست');return;}
      d.paid+=amt;
      toast('پرداخت ثبت شد');
      save();return;
    }
    if(act==='delLib'){S.library=S.library.filter(x=>x.id!==el.dataset.id);save();return;}
    if(act==='ttCell'){
      if(!S.timetable)S.timetable={};
      const k=el.dataset.d+':'+el.dataset.s;
      const cur=S.timetable[k]||'';
      const idx=TT_SUBJECTS.indexOf(cur);
      const nxt=TT_SUBJECTS[idx+1]||'';
      if(nxt)S.timetable[k]=nxt;else delete S.timetable[k];
      save();return;
    }
    if(act==='ttTime'){
      if(!S.ttTimes)S.ttTimes={};
      const i=+el.dataset.i;
      const v=await askPrompt('بازه‌ی ساعت (مثلاً ۸ تا ۱۰):',S.ttTimes[i]||TT_SLOTS[i]);
      if(v!==null&&v.trim()){S.ttTimes[i]=v.trim();save();}
      return;
    }
    if(act==='theme'){S.theme=el.dataset.id;save();applyTheme();renderSettings();return;}
    if(act==='themePrev'){UI.themePrevId=el.dataset.id;applyThemeFor(el.dataset.id);renderThemesGrid(el.dataset.id);return;}
    if(act==='themeApply'){var tid=UI.themePrevId||S.theme;S.theme=tid;UI.themeFrom=null;save();applyTheme();closeModalById('themesModal');renderSettings();toast('تم ذخیره شد');return;}
    if(act==='delSub'){
      const c=el.dataset.c,s=el.dataset.s;
      if(!await askConfirm('زیرشاخه‌ی «'+s+'» حذف بشه؟'))return;
      if(!S.deletedSubs)S.deletedSubs={};
      if(!S.deletedSubs[c])S.deletedSubs[c]=[];
      if(!S.deletedSubs[c].includes(s))S.deletedSubs[c].push(s);
      S.subsExtra[c]=(S.subsExtra[c]||[]).filter(x=>x!==s);
      save();return;
    }
    if(act==='taskDay'){
      const t=S.tasks.find(x=>x.id===el.dataset.id);
      if(t)animateTaskDone(el,t,el.dataset.d||SEL);
      return;
    }
    if(act==='weekPrev'){UI.weekOff=(UI.weekOff||0)-1;SEL=addDays(weekStart(TODAY),(UI.weekOff||0)*7);renderWeek();return;}
    if(act==='weekNext'){UI.weekOff=(UI.weekOff||0)+1;SEL=addDays(weekStart(TODAY),(UI.weekOff||0)*7);renderWeek();return;}
    if(act==='weekThis'){UI.weekOff=0;SEL=TODAY;renderWeek();return;}
    if(act==='weekViewTable'){UI.weekView='table';renderWeek();return;}
    if(act==='weekViewList'){UI.weekView='list';renderWeek();return;}
    if(act==='weekDayToggle'){
      const d=el.dataset.d;
      if(!UI.weekListOpen)UI.weekListOpen=[];
      if(UI.weekListOpen.includes(d))UI.weekListOpen=UI.weekListOpen.filter(x=>x!==d);
      else UI.weekListOpen.push(d);
      renderWeek();return;
    }
    if(act==='weekGoDay'){if(typeof tbSelectDate==='function')tbSelectDate(el.dataset.d,true);else SEL=el.dataset.d;CUR='today';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='wkEdit'){
      const t=S.tasks.find(x=>x.id===el.dataset.id);
      if(!t)return;
      if(window.UniversityTab&&UniversityTab.isUniversityTask(t)){UniversityTab.openItemEditor(t.id);return;}
      if(t.rep==='هفتگی')openWeeklyModal(t.id);else openTaskModal(t.id);
      return;
    }
    if(act==='openWeeklyNew'){openWeeklyModal(null);return;}
    if(act==='transferWeek'){
      const ws=addDays(weekStart(TODAY),(UI.weekOff||0)*7);
      const undone=S.tasks.filter(t=>weekMatches(t,ws)&&!weeklyDone(t,ws));
      if(!undone.length){toast('کار ناتموم هفتگی‌ای برای انتقال نیست');return;}
      openConfirm('این '+fa(undone.length)+' کار ناتموم رو می‌خوای به هفته‌ی بعد منتقل کنی؟',()=>{
        const nxt=addDays(ws,7);
        undone.forEach(t=>{t.week=nxt;t.transferredFrom=ws;t.transferredAt=TODAY;});
        save();
        /* Re-render the visible week as well as the next-week model. */
        renderWeek();
        toast(fa(undone.length)+' کار از این هفته خارج و به هفته‌ی بعد منتقل شد');
      });
      return;
    }
    if(act==='confirmYes'){closeModalById('confirmModal');if(CONFIRM_FN){const f=CONFIRM_FN;CONFIRM_FN=null;f();}return;}
    if(act==='goalWeekToggle'){
      const ws=el.dataset.week||addDays(weekStart(TODAY),(UI.weekOff||0)*7);
      const on=toggleGoalWeek(el.dataset.id,ws);
      save();
      toast(on?'هدف برای این هفته انتخاب شد':'هدف از این هفته جدا شد');return;
    }
    if(act==='journalPrompt'){
      const kind=el.dataset.target==='month'?'month':'week';
      const ta=kind==='month'?$('#monthJournalText'):$('#weekJournalText');
      if(!ta)return;
      const p=el.dataset.prompt;
      ta.value+=(ta.value&&!ta.value.endsWith('\n')?'\n':'')+p+' ';
      setJournalDraft(kind,ta.value);
      ta.focus();
      return;
    }
    if(act==='saveWeekJournal'){savePeriodJournal('week');return;}
    if(act==='saveMonthJournal'){savePeriodJournal('month');return;}
    if(act==='journalTab'){
      const tab=el.dataset.tab==='reports'?'reports':'journals';
      if(UI.journalTab!==tab){resetJournalForm();UI.journalType='همه';UI.journalCat='همه‌ی دسته‌ها';UI.journalTag='همه';UI.journalSearch='';}
      UI.journalTab=tab;renderJournal();return;
    }
    if(act==='openNotebookReports'){UI.journalTab='reports';CUR='journal';renderCurrent();window.scrollTo({top:0,behavior:'auto'});return;}
    if(act==='calDayGo'){if(typeof tbSelectDate==='function')tbSelectDate(el.dataset.d,true);else SEL=el.dataset.d;CUR='today';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='monthPrev'){UI.monthOff=(UI.monthOff||0)-1;const mv=$('#v-month');if(mv){mv.classList.remove('mdir-next');mv.classList.add('mdir-prev');}renderMonth();setTimeout(()=>{const m2=$('#v-month');if(m2)m2.classList.remove('mdir-prev');},280);return;}
    if(act==='monthNext'){UI.monthOff=(UI.monthOff||0)+1;const mv=$('#v-month');if(mv){mv.classList.remove('mdir-prev');mv.classList.add('mdir-next');}renderMonth();setTimeout(()=>{const m2=$('#v-month');if(m2)m2.classList.remove('mdir-next');},280);return;}
    if(act==='monthTypeToggle'){
      if(!UI.monthTypes)UI.monthTypes={routine:true,task:true,goal:true};
      const k=el.dataset.t;
      UI.monthTypes[k]=!UI.monthTypes[k];
      renderMonth();return;
    }
    if(act==='monthTypeAll'){UI.monthTypes={routine:true,task:true,goal:true};renderMonth();return;}
    if(act==='monthDoneFilter'){UI.monthDone=el.dataset.f;renderMonth();return;}
    if(act==='goalTypeFilter'){UI.goalType=el.dataset.f;renderGoals();return;}
    if(act==='goalSort'){
      const by=el.dataset.by;
      if(UI.goalSort===by)UI.goalSortDir=(UI.goalSortDir||1)*-1;
      else{UI.goalSort=by;UI.goalSortDir=1;}
      renderGoals();return;
    }
    if(act==='goalCollapse'){
      const id=el.dataset.id;
      if(!Array.isArray(UI.goalMinimized))UI.goalMinimized=[];
      UI.goalMinimized=UI.goalMinimized.filter(x=>x!==id);
      if(UI.openGoals.includes(id))UI.openGoals=UI.openGoals.filter(x=>x!==id);
      else UI.openGoals.push(id);
      renderGoals();return;
    }
    if(act==='goalMinimize'){
      const id=el.dataset.id;
      if(!Array.isArray(UI.goalMinimized))UI.goalMinimized=[];
      if(UI.goalMinimized.includes(id))UI.goalMinimized=UI.goalMinimized.filter(x=>x!==id);
      else UI.goalMinimized.push(id);
      renderGoals();return;
    }
    if(act==='goalCheckAll'){
      const g=S.goals.find(x=>x.id===el.dataset.id);
      if(!g)return;
      const all=isComplete(g);
      if(g.type==='ماهانه'){g.count=all?0:(g.target||1);}
      else if(!(g.subs||[]).length){g.done=!all;g.date=!all?TODAY:null;}
      else (g.subs||[]).forEach(s=>setSubtreeDone(s,!all));
      save();return;
    }
    if(act==='goalArchive'){
      const g=S.goals.find(x=>x.id===el.dataset.id);
      if(g){g.archived=!g.archived;toast(g.archived?'به آرشیو رفت':'از آرشیو برگشت');save();}
      return;
    }
    if(act==='goalEdit'){openGoalModal(el.dataset.id);return;}
    if(act==='goalNew'){openGoalModal(null);return;}
    if(act==='subExpand'){
      const key=el.dataset.gid+':'+el.dataset.i;
      if(UI.openSubs.includes(key))UI.openSubs=UI.openSubs.filter(x=>x!==key);
      else UI.openSubs.push(key);
      renderGoals();return;
    }
    if(act==='subStep'){
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      if(!g)return;
      const p=g.subs[+el.dataset.i];
      const st=p&&p.subs?p.subs[+el.dataset.si]:null;
      if(st){setSubtreeDone(st,!subDone(st));p.done=p.subs.every(subDone);p.date=p.done?TODAY:null;save();}
      return;
    }
    if(act==='delGSub'){
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      if(g&&await askConfirm('این مرحله حذف بشه؟')){g.subs.splice(+el.dataset.i,1);save();}
      return;
    }
    if(act==='delGStep'){
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      if(g&&await askConfirm('این مرحله حذف بشه؟')){
        const p=g.subs[+el.dataset.i];
        if(p&&p.subs){p.subs.splice(+el.dataset.si,1);p.done=p.subs.length?p.subs.every(subDone):p.done;save();}
      }
      return;
    }
    if(act==='quickSub'){
      const inp=document.querySelector('[data-quickgoal="'+el.dataset.gid+'"]');
      const v=inp&&inp.value.trim();if(!v)return;
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      if(g){if(!g.subs)g.subs=[];g.subs.push({t:v,done:false});if(!UI.openGoals.includes(g.id))UI.openGoals.push(g.id);save();}
      return;
    }
    if(act==='quickStep'){
      const inp=document.querySelector('[data-quickstep="'+el.dataset.gid+':'+el.dataset.i+'"]');
      const v=inp&&inp.value.trim();if(!v)return;
      const g=S.goals.find(x=>x.id===el.dataset.gid);
      const p=g&&g.subs[+el.dataset.i];
      if(p){if(!p.subs)p.subs=[];p.subs.push({t:v,done:false});save();}
      return;
    }
    if(act==='openStep'){openStepModal(el.dataset.gid,-1);return;}
    if(act==='openStepSub'){openStepModal(el.dataset.gid,+el.dataset.i);return;}
    if(act==='habitFilter'){UI.habitFilter=el.dataset.f;renderHabits();return;}
    if(act==='habitMonthPrev'){UI.habitMonthOff=(UI.habitMonthOff||0)-1;renderHabits();return;}
    if(act==='habitMonthNext'){UI.habitMonthOff=(UI.habitMonthOff||0)+1;renderHabits();return;}
    if(act==='habitGear'){
      CUR='settings';renderCurrent();
      setTimeout(()=>{const target=document.getElementById('settingsCategories');if(target&&typeof target.scrollIntoView==='function')target.scrollIntoView({behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'),block:'start'});else window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});},60);
      return;
    }
    if(act==='habitEdit'){openHabitModal(el.dataset.id);return;}
    if(act==='habitDelete'){deleteHabit(el.dataset.id);return;}
    if(act==='habitTargetOpen'){openHabitTarget(el.dataset.id);return;}
    if(act==='habitNewOpen'){openHabitModal();return;}
    if(act==='habitIconPick'){UI.habitModalIcon=el.dataset.ic;renderHabitIconGrid();return;}
    if(act==='hmPerDay'){UI.habitModalPerDay=el.dataset.v;renderHabitPerDaySeg();return;}
    if(act==='hmTimeToggle'){const w=$('#hmTimeWrap');w.style.display=w.style.display==='none'?'inline':'none';return;}
    if(act==='trendDay'){
      const detail=$('#trendDayDetail');
      const text=el.dataset.total==='0'?jd(el.dataset.d)+' — بدون عادت برنامه‌ریزی‌شده':jd(el.dataset.d)+' — '+fa(el.dataset.done)+' از '+fa(el.dataset.total)+' عادت انجام‌شده · '+fa(el.dataset.p)+'٪';
      if(detail)detail.textContent=text;else toast(text);
      return;
    }

    if(act==='libTypeFilter'){UI.libType=el.dataset.f;renderLibrary();return;}
    if(act==='libAddOpen'){openLibModal(null);return;}
    if(act==='libEdit'){openLibModal(el.dataset.id);return;}
    if(act==='lmStar'){
      LMEDIT.rate=+el.dataset.i;
      renderLmStars();
      if(LMEDIT.rate)animateStar($(`#lmStars [data-i="${LMEDIT.rate}"]`));
      return;
    }
    if(act==='libEpAdd'){
      const l=S.library.find(x=>x.id===el.dataset.id);
      if(!l)return;
      const v=await askPrompt('اسم قسمت جدید:');
      if(v&&v.trim()){l.episodes=l.episodes||[];l.episodes.push({t:v.trim(),done:false});save();}
      return;
    }
    if(act==='libEpToggle'){
      const l=S.library.find(x=>x.id===el.dataset.id);
      const e=l&&l.episodes[+el.dataset.i];
      if(e){e.done=!e.done;save();}
      return;
    }
    if(act==='libEpDel'){
      const l=S.library.find(x=>x.id===el.dataset.id);
      if(l&&await askConfirm('این قسمت حذف بشه؟')){l.episodes.splice(+el.dataset.i,1);save();}
      return;
    }
    if(act==='phaseNewOpen'){openPhaseModal(null);return;}
    if(act==='phaseEdit'){openPhaseModal(+el.dataset.i);return;}
    if(act==='roadCollapse'){
      const i=+el.dataset.i;
      if(!UI.roadOpen)UI.roadOpen=[];
      if(UI.roadOpen.includes(i))UI.roadOpen=UI.roadOpen.filter(x=>x!==i);
      else UI.roadOpen.push(i);
      renderRoad();return;
    }
    if(act==='roadMode'){
      UI.roadMode=UI.roadMode==='steps'?'full':'steps';
      if(UI.roadMode==='steps')UI.roadStep=roadCurrentIndex();
      renderRoad();return;
    }
    if(act==='roadStepPrev'||act==='roadStepNext'){
      const steps=roadFlatSteps(),current=roadCurrentIndex();
      UI.roadStep=Math.max(0,Math.min(steps.length-1,current+(act==='roadStepNext'?1:-1)));
      renderRoad();return;
    }
    if(act==='roadStepDone'){
      const steps=roadFlatSteps(),current=roadCurrentIndex(),step=steps[current];
      if(!step)return;
      step.it.done=!step.it.done;save();
      if(!step.it.done&&current<steps.length-1)UI.roadStep=current+1;
      else if(step.it.done)UI.roadStep=Math.min(steps.length-1,current+1);
      renderRoad();toast(step.it.done?'گام انجام شد؛ مسیر به‌روز شد':'گام به حالت انجام‌نشده بازگشت');return;
    }
    if(act==='wkTableAddRow'){
      ttEnsure();
      const v=await askPrompt('ساعت (مثلاً 08:00-09:30):','00:00-00:00');
      if(v===null)return;
      S.ttRows.push({time:v.trim()||'00:00-00:00'});
      save();return;
    }
    if(act==='wkTableTime'){
      ttEnsure();
      const i=+el.dataset.i;
      const v=await askPrompt('ساعت (مثلاً 08:00-09:30):',S.ttRows[i].time);
      if(v!==null&&v.trim()){S.ttRows[i].time=v.trim();save();}
      return;
    }
    if(act==='ttDelRow'){
      ttEnsure();const i=+el.dataset.i;
      if(!S.ttRows[i])return;
      if(!await askConfirm('ردیف «'+S.ttRows[i].time+'» حذف بشه؟'))return;
      S.ttRows.splice(i,1);
      const nt2={};Object.keys(S.timetable).forEach(k=>{const pp=k.split(':');const dd=+pp[0],ss=+pp[1];if(ss===i)return;nt2[dd+':'+(ss>i?ss-1:ss)]=S.timetable[k];});
      S.timetable=nt2;save();return;
    }
    if(act==='wkTableCell'){
      ttEnsure();
      const k=el.dataset.d+':'+el.dataset.s;
      const cur=S.timetable[k]||'';
      const currentLabel=typeof universityTimetableLabel==='function'?universityTimetableLabel(cur):cur;
      const v=await askPrompt('درس این خانه:',currentLabel);
      if(v===null)return;
      const next=typeof universityTimetableInput==='function'?universityTimetableInput(v,cur):v.trim();
      if(next)S.timetable[k]=next;else delete S.timetable[k];
      save();return;
    }
    if(act==='histPage'){
      UI.histPage=Math.max(0,Number(el.dataset.page)||0);
      renderHistory();return;
    }
    if(act==='histMonthToggle'){
      if(!UI.histOpen)UI.histOpen=[];
      const k=el.dataset.k;
      if(UI.histOpen.includes(k))UI.histOpen=UI.histOpen.filter(x=>x!==k);
      else UI.histOpen.push(k);
      renderHistory();return;
    }
    if(act==='histDayGo'){if(typeof tbSelectDate==='function')tbSelectDate(el.dataset.d,true);else SEL=el.dataset.d;CUR='today';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='histDayToggle'){UI.histDayOpen=(UI.histDayOpen===el.dataset.d)?null:el.dataset.d;renderHistory();return;}
    if(act==='finMonthPrev'){UI.finOff=(UI.finOff||0)-1;UI.finTxPage=0;renderFinance();return;}
    if(act==='finMonthNext'){UI.finOff=(UI.finOff||0)+1;UI.finTxPage=0;renderFinance();return;}
    if(act==='finTrendPrev'){UI.finTrendOff=(UI.finTrendOff||0)-1;renderFinance();return;}
    if(act==='finTrendNext'){UI.finTrendOff=(UI.finTrendOff||0)+1;renderFinance();return;}
    if(act==='finTxFilter'){UI.finTxFilter=el.dataset.f;UI.finTxPage=0;renderFinance();return;}
    if(act==='finTxPage'){UI.finTxPage=Math.max(0,Number(el.dataset.page)||0);renderFinance();return;}
    if(act==='finTxOpen'){openTxModal(el.dataset.ty,null);return;}
    if(act==='finTxEdit'){openTxModal(null,el.dataset.id);return;}
    if(act==='finDelTx'){
      const t=S.finance.tx.find(x=>x.id===el.dataset.id);
      if(t&&await askConfirm('این تراکنش حذف بشه؟')){
        const pair=t.cat==='انتقال'?finTransferPair(t):[];
        if(pair.length===2){
          pair.forEach(x=>finApplyTx(x,-1));
          const ids=new Set(pair.map(x=>x.id));
          S.finance.tx=S.finance.tx.filter(x=>!ids.has(x.id));
          if(typeof finInvalidateRepIndex==='function')finInvalidateRepIndex();
        }else{
          finApplyTx(t,-1);
          S.finance.tx=S.finance.tx.filter(x=>x.id!==t.id);
          if(typeof finInvalidateRepIndex==='function')finInvalidateRepIndex();
        }
        save();
      }
      return;
    }
    if(act==='finTransferOpen'){openTransferModal();return;}
    if(act==='finAccNewOpen'){openAccountModal(null);return;}
    if(act==='finAccEdit'){openAccountModal(el.dataset.id);return;}
    if(act==='finAccPrimary'){
      finAccounts().forEach(a=>{a.primary=a.id===el.dataset.id;});
      save();return;
    }
    if(act==='finAccDel'){
      const accs=finAccounts();
      if(accs.length<=1){toast('حداقل یه حساب لازم داری');return;}
      if(!await askConfirm('این حساب حذف بشه؟'))return;
      const id=el.dataset.id;
      S.finance.tx.forEach(t=>{if(t.account===id)t.account=accs.find(a=>a.id!==id).id;});
      S.finance.accounts=accs.filter(a=>a.id!==id);
      if(!finAccounts().some(a=>a.primary))finAccounts()[0].primary=true;
      save();return;
    }
    if(act==='acIconPick'){ACCEDIT.icon=el.dataset.ic;renderAcIcons();return;}
    if(act==='finCatPick'){TXEDIT.cat=el.dataset.c;renderFmCats();return;}
    if(act==='finCatDel'){
      const c=el.dataset.c;
      S.finance.extraCats=(S.finance.extraCats||[]).filter(x=>x!==c);
      if(TXEDIT.cat===c)TXEDIT.cat='';
      renderFmCats();return;
    }
    if(act==='finCatAdd'){
      const v=await askPrompt('نام دسته‌ی تازه:');
      if(v&&v.trim()){
        /* A category name is shown as text in more than one place, so it
           is shortened and stripped of the characters that would let it
           act as markup. */
        const c=v.trim().replace(/[<>&"'`]/g,'').slice(0,40);
        if(c){
          if(!S.finance.extraCats)S.finance.extraCats=[];
          if(!S.finance.extraCats.includes(c))S.finance.extraCats.push(c);
          TXEDIT.cat=c;
          renderFmCats();
        }
      }
      return;
    }
    if(act==='finBudgetOpen'){openBudgetModal();return;}
    if(act==='finBudgetDel'){
      if(await askConfirm('این بودجه حذف بشه؟')){S.finance.budgets.splice(+el.dataset.i,1);save();}
      return;
    }
    if(act==='finDebtOpen'){openDebtModal(el.dataset.ty,null);return;}
    if(act==='finDebtEdit'){openDebtModal(null,el.dataset.id);return;}
    if(act==='finDebtDel'){
      const d=S.finance.debts.find(x=>x.id===el.dataset.id);
      if(d&&await askConfirm('این قرض حذف بشه؟')){
        finDebtAdjust(d,-(d.paid||0));
        S.finance.debts=S.finance.debts.filter(x=>x.id!==d.id);
        save();
      }
      return;
    }
    if(act==='finDebtSettle'){
      const d=S.finance.debts.find(x=>x.id===el.dataset.id);
      if(!d)return;
      const rem=Math.max(0,d.amt-(d.paid||0));
      if(rem>0){
        if(!await askConfirm('تسویه‌ی کامل («'+d.who+'») ثبت بشه؟'))return;
        finDebtAdjust(d,rem);
        d.paid=d.amt;
      }else{
        finDebtAdjust(d,-d.amt);
        d.paid=0;
      }
      save();return;
    }
    if(act==='finDebtPay'){
      const d=S.finance.debts.find(x=>x.id===el.dataset.id);
      if(!d)return;
      const rem=Math.max(0,d.amt-(d.paid||0));
      const v=await askPrompt('مبلغ پرداختی (تومان) — مانده: '+faNum(rem),String(rem));
      if(v===null)return;
      const amt=Math.min(rem,parseAmt(v));
      if(amt<=0){toast('مبلغ معتبری نیست');return;}
      d.paid=(d.paid||0)+amt;
      finDebtAdjust(d,amt);
      toast('پرداخت ثبت شد');
      save();return;
    }
    if(act==='debtFilter'){UI.debtFilter=el.dataset.f;renderFinance();return;}
    if(act==='journalTypeFilter'){UI.journalType=el.dataset.f;renderJournal();return;}
    if(act==='journalCatFilter'){UI.journalCat=el.dataset.c;renderJournal();return;}
    if(act==='journalTagFilter'){UI.journalTag=el.dataset.t;renderJournal();return;}
    if(act==='statsRange'){UI.statsRange=el.dataset.f;UI.statsOff=0;renderStats();return;}
    if(act==='statsPrev'){UI.statsOff=(UI.statsOff||0)-1;renderStats();return;}
    if(act==='statsNext'){UI.statsOff=(UI.statsOff||0)+1;renderStats();return;}
    if(act==='statsGear'){CUR='settings';renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});return;}
    if(act==='statsCatCal'||act==='statsCatSubs'){
      if(!UI.statsCatOpen)UI.statsCatOpen=[];
      const k=(act==='statsCatCal'?'cal:':'sub:')+el.dataset.id;
      if(UI.statsCatOpen.includes(k))UI.statsCatOpen=UI.statsCatOpen.filter(x=>x!==k);
      else UI.statsCatOpen.push(k);
      renderStats();return;
    }
      if(act==='setAppearance'){setAppearance(el.dataset.v);renderSettings();return;}
    if(act==='setHabitModel'){
      if(!S.settings)S.settings={};
      S.settings.habitModel=el.dataset.v;
      save();return;
    }
    if(act==='setCatNew'){openCatModalEdit({kind:'new'});return;}
    if(act==='setCatChart'){const id=el.dataset.id;if(!S.chartCats)S.chartCats=effCats().map(x=>x.id);const ci=S.chartCats.indexOf(id);if(ci>=0)S.chartCats.splice(ci,1);else S.chartCats.push(id);save();return;}
    if(act==='setCatEdit'||act==='setCatIcon'){openCatModalEdit({kind:'cat',id:el.dataset.id});return;}
    if(act==='setSubEdit'){openCatModalEdit({kind:'sub',cat:el.dataset.c,sub:el.dataset.s});return;}
    if(act==='setCatDel'){
      const id=el.dataset.id;
      const c=effCats().find(x=>x.id===id);
      if(!c)return;
      if(!await askConfirm('دسته‌ی «'+c.n+'» حذف بشه؟'))return;
      const isCustom=(S.catsExtra||[]).some(x=>x.id===id);
      if(isCustom){
        S.catsExtra=S.catsExtra.filter(x=>x.id!==id);
        if(S.catOverrides)delete S.catOverrides[id];
      }else{
        if(!S.deletedCats)S.deletedCats=[];
        if(!S.deletedCats.includes(id))S.deletedCats.push(id);
      }
      save();return;
    }
    if(act==='cmColorPick'){CMEDIT.color=el.dataset.c;renderCmColors();return;}
    if(act==='cmIconPick'){CMEDIT.icon=el.dataset.ic;renderCmIcons();return;}
    if(act==='allTabsOpen'){openAllTabsModal();return;}
    if(act==='allTabsGo'){
      CUR=el.dataset.id;
      closeModalById('allTabsModal');
      renderCurrent();
      window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});
      return;
    }
    if(act==='tourNext'){
      UI.tourStep=(UI.tourStep||0)+1;
      if(UI.tourStep>=TOUR_STEPS.length)endTour();
      else showTour();
      return;
    }
    if(act==='tourSkip'){endTour();return;}
  }
const pm=e.target.closest('[data-pmode]');
  if(pm){
    POMO.mode=pm.dataset.pmode;POMO.left=POMO_DUR[POMO.mode];
    POMO.running=false;clearInterval(POMO.timer);POMO.timer=null;
    renderCurrent();return;
  }
  const fc=e.target.closest('.fc[data-fc]');
  if(fc&&!e.target.closest('button')&&!e.target.closest('select')){
    const a=fc.querySelector('.a'),r=fc.querySelector('.rate');
    if(a){const show=a.style.display==='none';a.style.display=show?'block':'none';r.style.display=show?'flex':'none';}
  }
});
document.addEventListener('change',e=>{
  const el=e.target.closest('[data-act-ch]');
  if(el){
    const a=el.dataset.actCh;
    if(a==='assignDay'){
      const t=S.tasks.find(x=>x.id===el.dataset.id);
      if(t){if(el.value==='-1'){t.day=null;t.days=[];}else{t.day=+el.value;t.days=[+el.value];}save();}
    }
    if(a==='libStatus'){const l=S.library.find(x=>x.id===el.dataset.id);if(l){l.status=el.value;save();}}
    if(a==='libRating'){const l=S.library.find(x=>x.id===el.dataset.id);if(l){l.rating=+el.value;save();}}
    return;
  }
  if(e.target.id==='tkCat'){fillTaskFormSelects();}
  if(e.target.id==='eligibility'){}
  if(e.target.id==='appearanceMode'){setAppearance(e.target.value);}
  if(e.target.id==='streakCatSel'){S.streakCat=e.target.value;save();}
  if(e.target.id==='xpModeSel'){S.settings.xpMode=e.target.value;save();}
  if(e.target.id==='ntDeadline'){S.settings.deadlineRemind=e.target.checked;save();}
  if(e.target.id==='ntHour'){S.settings.hour=+e.target.value||0;save();}
  if(e.target.id==='ntMin'){S.settings.min=+e.target.value||0;save();}
  if(e.target.id==='jumpDate'){
    if(e.target.value){SEL=e.target.value;renderCurrent();toast(jd(SEL));}
  }
});
$('#remForm2').addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#remText2').value.trim();if(!t)return;
  S.reminders.push({id:'r'+Date.now(),t,date:$('#remDate2').value||null,done:false});
  $('#remText2').value='';$('#remDate2').value='';
  toast('یادم باشه ثبت شد');save();
});
$('#goalForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const t=$('#gTitle').value.trim();if(!t)return;
  const type=$('#gType').value;
  const g={id:'g'+Date.now(),t,type,cat:$('#gCat').value,start:$('#gStart').value||null,deadline:$('#gDeadline').value||null};
  if(type==='ماهانه'){g.count=0;g.target=1;g.unit='';}
  else g.subs=[];
  S.goals.push(g);
  $('#gTitle').value='';
  toast('هدف اضافه شد');save();
});
$('#habitForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#habitName').value.trim();if(!n)return;
  if(!S.habitCustom)S.habitCustom=[];
  S.habitCustom.push({id:'h'+Date.now(),n,ic:$('#habitIcon').value.trim(),rate:.6});
  $('#habitName').value='';$('#habitIcon').value='';
  toast('عادت اضافه شد');save();
});
$('#journalForm').addEventListener('submit',e=>{
  e.preventDefault();
  saveJournalEntry();
});
$('#catForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#newCatName').value.trim();if(!n)return;
  if(!S.catsExtra)S.catsExtra=[];
  S.catsExtra.push({id:'cat'+Date.now(),n});
  $('#newCatName').value='';
  save();
});
$('#subForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#newSubName').value.trim();if(!n)return;
  const cid=$('#subCatSel').value;
  if(!S.subsExtra[cid])S.subsExtra[cid]=[];
  S.subsExtra[cid].push(n);
  $('#newSubName').value='';
  toast('زیرشاخه اضافه شد');save();
});
function setDayRating(idx){
  if(idx<1||idx>5)return;
  if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:''};
  S.notes[SEL].r=idx;
  save();
  animateStar($('#stars').querySelector('button[data-day-star][data-i="'+idx+'"]'));
}
$('#stars').addEventListener('click',e=>{
  const star=e.target.closest&&e.target.closest('button[data-day-star]');
  if(!star||star.parentElement!==$('#stars'))return;
  setDayRating(Number(star.dataset.i));
});
$('#sleepH').addEventListener('change',e=>{
  if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:''};
  S.notes[SEL].sl=e.target.value;save();
});
$('#dayNote').addEventListener('change',e=>{
  if(!S.notes[SEL])S.notes[SEL]={r:0,sl:'',tx:''};
  S.notes[SEL].tx=e.target.value;save();
});
$('#weekJournalText').addEventListener('input',e=>setJournalDraft('week',e.target.value));
$('#monthJournalText').addEventListener('input',e=>setJournalDraft('month',e.target.value));
$('#exportBtn').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='yasi-planner-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
  S.backupAt=TODAY;
  if(typeof PlannerStore!=='undefined'&&PlannerStore){if(!PlannerStore.writeNow())toast('پشتیبان دانلود شد ولی ذخیره‌ی محلی پر است');}
  else try{localStorage.setItem(KEY,JSON.stringify(S));}catch(err){toast('پشتیبان دانلود شد ولی ذخیره‌ی محلی پر است');}
  toast('پشتیبان دانلود شد');
  renderSettings();
});
$('#importFile').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const data=JSON.parse(rd.result);
      if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('bad');
      /* Keep the current data recoverable before overwriting it. */
      try{
        if(typeof PlannerStore!=='undefined'&&PlannerStore)PlannerStore.flush();
        localStorage.setItem(KEY+'.autobackup',JSON.stringify(S));
      }catch(err){}
      const imported=safeMerge(JSON.parse(JSON.stringify(SEED)),data);
      S=stripDemoData(normalizeState(imported));
      save();toast('بازگردانی انجام شد');
    }catch(err){toast('فایل پشتیبان معتبر نیست');}
  };
  rd.readAsText(f);
});
$('#resetDeviceBtn').addEventListener('click',async ()=>{
  if(await askConfirm('همه‌ی اطلاعات این دستگاه حذف می‌شه و قابل برگشت نیست. اگر خروجی JSON نگرفتی، کنسل کن و اول پشتیبان بگیر. مطمئنی؟')){
    localStorage.removeItem(KEY);location.reload();
  }
});
$('#pomoFab').addEventListener('click',()=>{$('#pomoPanel').classList.toggle('open');});
$('#pomoStart').addEventListener('click',()=>{
  if(POMO.running){
    POMO.running=false;clearInterval(POMO.timer);POMO.timer=null;
  }else{
    POMO.running=true;
    POMO.timer=setInterval(()=>{
      POMO.left--;
      if(POMO.left<=0)pomoFinish();
      else renderPomo();
    },1000);
  }
  renderPomo();
});
$('#pomoReset').addEventListener('click',()=>{
  POMO.running=false;clearInterval(POMO.timer);POMO.timer=null;
  POMO.left=POMO_DUR[POMO.mode];
  renderPomo();
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener&&window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.appearance==='auto')setAppearance('auto');else renderCurrent();});

/* ── E13 keyboard shortcuts ── */
function revealAndFocusHeroSearch(){
  const dock=document.querySelector('.search-dock');
  if(dock){dock.classList.remove('search-hidden');dock.classList.add('search-visible');}
  const focus=()=>{const hs=document.querySelector('#heroSearch');if(hs)hs.focus();};
  // Wait for the visibility style to flush before focusing a formerly hidden input.
  if(window.requestAnimationFrame)window.requestAnimationFrame(()=>window.requestAnimationFrame(focus));else setTimeout(focus,20);
}
document.addEventListener('keydown',e=>{
  const t=e.target,tag=(t&&t.tagName)||'';
  const typing=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||!!(t&&t.isContentEditable);
  if(e.key==='Escape'){const ov=document.querySelector('.overlay.open');if(ov)closeModalById(ov.id);return;}
  if((e.ctrlKey||e.metaKey)&&e.key&&e.key.toLowerCase()==='k'){e.preventDefault();revealAndFocusHeroSearch();return;}
  if(e.altKey&&/^[1-9]$/.test(e.key)){const tab=(typeof TABS!=='undefined')?TABS[+e.key-1]:null;if(tab){e.preventDefault();CUR=tab.id;renderCurrent();window.scrollTo({top:0,behavior:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});}return;}
  if(typing)return;
  if(e.key==='/'){e.preventDefault();revealAndFocusHeroSearch();}
  else if(e.key==='?'){const m=document.querySelector('#shortcutsModal');if(m)m.classList.add('open');}
});
document.addEventListener('click',e=>{
  const el=e.target.closest?e.target.closest('[data-act="openShortcuts"]'):null;
  if(el){const m=document.querySelector('#shortcutsModal');if(m)m.classList.add('open');}
});

/* E13.4 a11y: keyboard activation for div/span clickables.

   The clickable things that are not real buttons carry `data-act`. The
   guard used to re-scan the whole document after every change, because the
   observer watched the entire body with `subtree: true` and the app
   rewrites large parts of the page on each render. That meant a full
   document walk — around a thousand elements — for every render.

   The observer now looks only at the nodes that were actually added, so
   the cost follows the size of the change rather than the size of the
   page. The modal focus trap moved to components/a11y.js, which handles
   it in one place for every dialog. */
(function(){
  const SEL='[data-act]';
  const CLICKABLE_TAGS={DIV:1,SPAN:1,LI:1};
  /* Marks the elements that were already made keyboard reachable, so a
     node that is moved around is not processed twice. */
  const DONE='data-kb-ready';

  function enhance(el){
    if(!el||el.nodeType!==1)return;
    if(el.hasAttribute(DONE))return;
    if(!el.matches||!el.matches(SEL))return;
    el.setAttribute(DONE,'1');
    if(CLICKABLE_TAGS[el.tagName]&&!el.hasAttribute('tabindex')){
      el.setAttribute('tabindex','0');
      el.setAttribute('role','button');
    }
  }

  /* Handles a node and everything below it. */
  function enhanceTree(root){
    if(!root||root.nodeType!==1)return;
    enhance(root);
    if(!root.querySelectorAll)return;
    root.querySelectorAll(SEL).forEach(el=>{
      if(el.hasAttribute(DONE))return;
      el.setAttribute(DONE,'1');
      if(CLICKABLE_TAGS[el.tagName]&&!el.hasAttribute('tabindex')){
        el.setAttribute('tabindex','0');
        el.setAttribute('role','button');
      }
    });
  }

  function scanAll(){try{enhanceTree(document.body||document);}catch(e){}}

  let queued=false;
  const pending=new Set();
  function flush(){
    queued=false;
    const roots=Array.from(pending);
    pending.clear();
    roots.forEach(root=>{try{enhanceTree(root);}catch(e){}});
  }
  const mo=new MutationObserver(records=>{
    records.forEach(record=>{
      record.addedNodes.forEach(node=>{
        if(node.nodeType!==1)return;
        pending.add(node);
      });
    });
    if(queued)return;
    queued=true;
    requestAnimationFrame(flush);
  });
  try{mo.observe(document.body,{childList:true,subtree:true});scanAll();}catch(e){}

  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.closest){
      const el=e.target.closest('[data-act]');
      if(el&&e.target===el&&CLICKABLE_TAGS[el.tagName]){
        e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      }
    }
  });
})();
