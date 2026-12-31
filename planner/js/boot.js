/* E7 extraction (verbatim move from inline script; behavior unchanged) */
function renderAll(){
  toggleViews();
  const safe=f=>{try{f();}catch(e){console.error(e);}};
  safe(applyTheme);
  safe(applyLayoutPreferences);
  safe(renderTabs);safe(renderHeader);
  safe(renderDash);safe(renderToday);safe(renderWeek);safe(renderMonth);safe(renderGoals);
  safe(renderHabits);safe(renderRoad);safe(renderStats);safe(renderJournal);safe(renderHistory);
  safe(renderFinance);safe(renderLibrary);safe(renderTable);safe(renderSettings);safe(renderLanguage);safe(renderReview);safe(renderLeitner);safe(renderUniversity);safe(renderWellness);safe(renderMindDump);safe(renderFreshTasks);safe(renderFood);safe(renderBody);safe(renderPomo);
}

renderAll();
