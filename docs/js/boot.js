/* E7 extraction (verbatim move from inline script; behavior unchanged) */

/* Selective rendering.
   The app used to rebuild all 23 views after every single mutation, which made
   a click cost seconds once the user had a few hundred records. Normal writes
   and navigation now rebuild only the attached view; inactive views are
   rendered when opened. Explicit scoped and full refreshes remain available
   for callers that need detached views populated. */

/* scope → view names that must be re-rendered. */
const RENDER_SCOPES={
  tasks:['renderToday','renderDash','renderWeek','renderMonth','renderStats','renderHistory','renderTable','renderGoals'],
  task:['renderToday','renderDash','renderWeek','renderMonth','renderStats','renderHistory','renderTable','renderGoals'],
  goals:['renderGoals','renderDash','renderToday','renderWeek','renderMonth','renderStats','renderTable'],
  habits:['renderHabits','renderDash','renderToday','renderStats'],
  reminders:['renderToday','renderDash'],
  alerts:['renderToday','renderDash'],
  journal:['renderJournal','renderDash','renderStats'],
  library:['renderLibrary','renderDash','renderStats'],
  finance:['renderFinance','renderDash','renderStats'],
  stats:['renderStats','renderDash'],
  history:['renderHistory','renderStats','renderDash'],
  week:['renderWeek','renderDash','renderStats'],
  month:['renderMonth','renderDash','renderStats'],
  table:['renderTable','renderDash'],
  road:['renderRoad','renderDash'],
  language:['renderLanguage','renderDash','renderStats'],
  review:['renderReview','renderDash'],
  leitner:['renderLeitner','renderDash','renderStats'],
  university:['renderUniversity','renderDash','renderToday','renderWeek','renderStats'],
  wellness:['renderWellness','renderDash'],
  mind:['renderMindDump','renderDash'],
  fresh:['renderFreshTasks','renderDash'],
  food:['renderFood','renderDash'],
  body:['renderBody','renderDash'],
  timeline:['renderToday','renderDash','renderWeek','renderTable','renderStats'],
  settings:['renderSettings'],
  theme:['renderSettings','renderHeader','renderDash'],
  layout:['renderSettings','renderHeader','renderDash'],
  pomo:['renderPomo'],
  ui:['renderTabs','renderHeader'],
  log:['renderToday','renderDash','renderStats','renderHistory','renderWeek','renderMonth','renderTable'],
  all:null,
};

/* The views that can be rendered independently, in dependency-free order. */
const RENDER_ORDER=[
  'renderTabs','renderHeader','renderDash','renderToday','renderWeek','renderMonth','renderGoals',
  'renderHabits','renderRoad','renderStats','renderJournal','renderHistory','renderFinance',
  'renderLibrary','renderTable','renderSettings','renderLanguage','renderReview','renderLeitner',
  'renderUniversity','renderWellness','renderMindDump','renderFreshTasks','renderFood','renderBody','renderPomo',
];

/* The view id is the public navigation key; a few personal tabs use a
   different renderer name. Keep this map next to the render order so a new
   view cannot accidentally fall back to a full render. */
const VIEW_RENDERERS={
  dash:'renderDash',today:'renderToday',week:'renderWeek',month:'renderMonth',
  goals:'renderGoals',habits:'renderHabits',road:'renderRoad',stats:'renderStats',
  journal:'renderJournal',history:'renderHistory',finance:'renderFinance',
  library:'renderLibrary',table:'renderTable',settings:'renderSettings',
  language:'renderLanguage',review:'renderReview',leitner:'renderLeitner',
  university:'renderUniversity',wellness:'renderWellness',mind:'renderMindDump',
  fresh:'renderFreshTasks',food:'renderFood',body:'renderBody',
};

const renderErrors=[];

/* A view that fails to render looks like an empty view to the person
   using the app, and the error used to disappear into the console. The
   user is told instead — but only once in a while, so a broken view does
   not turn into a stream of messages while the app is being used. */
let renderReportTimer=null;
let renderReportPending=false;
function renderFailureReporter(names){
  if(typeof names==='string')names=[names];
  renderReportPending=true;
  if(renderReportTimer)return;
  renderReportTimer=setTimeout(()=>{
    renderReportTimer=null;
    if(!renderReportPending)return;
    renderReportPending=false;
    const list=(names&&names.length)?names:[];
    try{
      if(typeof toast==='function'){
        toast('بعضی بخش‌ها نمایش داده نشد — یک بکاپ JSON بگیر و صفحه را دوباره باز کن');
      }
    }catch(e){}
  },4000);
}
if(typeof window!=='undefined')window.renderFailureReporter=renderFailureReporter;

const safeRender=(name,fn)=>{
  try{fn();}
  catch(e){
    renderErrors.push(name);
    try{console.error('[render]',name,e);}catch(_){}
    try{renderFailureReporter(name);}catch(_){}
  }
};

/* Renders everything. Kept as the public entry point for an explicit full
   refresh and callers that need every detached view populated. */
function renderAll(){
  toggleViews();
  safeRender('applyTheme',applyTheme);
  safeRender('applyLayoutPreferences',applyLayoutPreferences);
  RENDER_ORDER.forEach(name=>{
    if(typeof window[name]!=='function')return;
    safeRender(name,window[name]);
  });
}

/* Renders the attached view and the small shell around it. Inactive sections
   are detached by toggleViews(), so rebuilding them here would do work that
   cannot be seen and would make every tab change pay for the whole app. */
function renderCurrent(){
  toggleViews();
  safeRender('applyTheme',applyTheme);
  safeRender('applyLayoutPreferences',applyLayoutPreferences);
  ['renderTabs','renderHeader'].forEach(name=>{
    if(typeof window[name]==='function')safeRender(name,window[name]);
  });
  const name=VIEW_RENDERERS[CUR];
  if(name&&typeof window[name]==='function')safeRender(name,window[name]);
  if(typeof window.renderPomo==='function')safeRender('renderPomo',window.renderPomo);
}

/* Explicit scoped refreshes keep their original dependency map. Normal
   mutations use renderCurrent() instead; callers that need detached views
   populated can still request this scoped refresh directly. */
function renderScope(scope){
  if(!scope||scope==='all'){renderAll();return;}
  const names=RENDER_SCOPES[scope];
  if(!names){renderAll();return;}
  toggleViews();
  names.forEach(name=>{
    if(typeof window[name]!=='function')return;
    safeRender(name,window[name]);
  });
}

/* The scripts are classic scripts at the end of the document. Wait until the
   view guard has captured every section before the first render detaches the
   inactive views, just as it did before selective rendering was introduced. */
function boot(){
  renderCurrent();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else boot();
