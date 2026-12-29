const SEED={
  theme:'cappuccino',appearance:'auto',
  tasks:[
    {id:'d1',t:'کلاس‌های دانشگاه',cat:'study',sub:'کلاس‌ها',min:180,xp:30,pri:'مهم',rep:'روزانه',start:'09:30',end:'11:30'},
    {id:'d2',t:'مرور فلش‌کارت‌های امروز',cat:'study',sub:'فیزیولوژی',min:30,xp:15,pri:'متوسط',rep:'روزانه'},
    {id:'w1',t:'آناتومی',cat:'study',sub:'آناتومی',min:90,xp:20,pri:'مهم',rep:'هفتگی',day:0},
    {id:'w2',t:'فیزیولوژی',cat:'study',sub:'فیزیولوژی',min:90,xp:20,pri:'متوسط',rep:'هفتگی',day:0},
    {id:'w3',t:'بیوشیمی',cat:'study',sub:'بیوشیمی',min:120,xp:25,pri:'مهم',rep:'هفتگی',day:1},
    {id:'w4',t:'فیزیولوژی',cat:'study',sub:'فیزیولوژی',min:120,xp:25,pri:'مهم',rep:'هفتگی',day:2},
    {id:'w5',t:'مرور آناتومی',cat:'study',sub:'آناتومی',min:60,xp:15,pri:'متوسط',rep:'هفتگی',day:2},
    {id:'w6',t:'میکروب‌شناسی',cat:'study',sub:'میکروب‌شناسی',min:90,xp:20,pri:'مهم',rep:'هفتگی',day:3},
    {id:'w7',t:'فیزیک پزشکی',cat:'study',sub:'فیزیک پزشکی',min:90,xp:20,pri:'متوسط',rep:'هفتگی',day:3},
    {id:'w8',t:'مهارت پرستاری',cat:'study',sub:'مهارت پرستاری',min:120,xp:25,pri:'مهم',rep:'هفتگی',day:4},
    {id:'w9',t:'مرور آزاد',cat:'study',sub:'آناتومی',min:60,xp:15,pri:'کم',rep:'هفتگی',day:4},
    {id:'w10',t:'مرور هفتگی',cat:'study',sub:'فیزیولوژی',min:60,xp:15,pri:'متوسط',rep:'هفتگی',day:5},
    {id:'w11',t:'آزمون آزمایشی',cat:'study',sub:'بیوشیمی',min:210,xp:35,pri:'مهم',rep:'هفتگی',day:5},
    {id:'w12',t:'مطالعه سبک',cat:'study',sub:'میکروب‌شناسی',min:90,xp:15,pri:'کم',rep:'هفتگی',day:6},
    {id:'m1',t:'خلاصه‌نویسی فصل اسکلت',cat:'study',sub:'آناتومی',min:60,xp:20,pri:'متوسط',rep:'موقت',date:addDays(TODAY,2)},
    {id:'m2',t:'چرخه‌ی قلبی را با شکل بکشم',cat:'study',sub:'فیزیولوژی',min:45,xp:15,pri:'متوسط',rep:'موقت',date:addDays(TODAY,3)},
    {id:'m3',t:'حل ۱۰ تست گلیکولیز',cat:'study',sub:'بیوشیمی',min:60,xp:20,pri:'مهم',rep:'موقت',date:addDays(TODAY,5)},
    {id:'m4',t:'آماده‌شدن ارائه‌ی اندیشه',cat:'study',sub:'اندیشه اسلامی',min:90,xp:25,pri:'مهم',rep:'موقت',date:'2027-01-10'},
  ],
  reminders:[
    {id:'r1',t:'برنامه‌ی امتحان‌ها رو از سایت دانشگاه چک کنم',date:null,done:false},
    {id:'r2',t:'تولد مامان؛ کیک رو سفارش بدم',date:TODAY,done:false},
    {id:'r3',t:'گرفتن لباس‌ها از خشکشویی',date:addDays(TODAY,-1),done:false},
  ],
  alerts:[],
  goals:[
    {id:'g1',t:'قبولی ترم ۱ هوشبری',type:'بلندمدت',cat:'study',start:addDays(TODAY,-80),deadline:addDays(TODAY,55),subs:[{t:'خلاصه‌نویسی فصل‌های آناتومی',done:false},{t:'مرور کارت‌های قرمز',done:true,date:addDays(TODAY,-3)},{t:'آمادگی میان‌ترم آناتومی',done:false},{t:'مرور پایان‌ترم همه‌ی درس‌ها',done:false}]},
    {id:'g2',t:'معدل بالای ۱۷ این ترم',type:'کوتاه‌مدت',cat:'study',start:addDays(TODAY,-50),deadline:addDays(TODAY,55),subs:[{t:'پروژه‌ی درسی',done:false},{t:'خلاصه‌نویسی فصل‌ها برای پایان‌ترم',done:false},{t:'میان‌ترم آناتومی',done:true,date:addDays(TODAY,-20)}]},
    {id:'g3',t:'دوازده جلسه باشگاه',type:'ماهانه',cat:'sport',count:0,target:12,unit:'جلسه'},
    {id:'g4',t:'تموم کردن کتاب «عادت‌های اتمی»',type:'ماهانه',cat:'read',count:0,target:1,unit:''},
  ],
  journal:[
    {id:'j1',date:addDays(TODAY,-1),type:'روزانه',tx:'امروز تمرکزم خیلی بهتر بود؛ تکنیک پومودورو واقعاً جواب می‌ده.',stars:4,sleep:'7:45',tags:['#تمرکز'],cats:['دانشگاه','کلاس‌ها']},
    {id:'j2',date:addDays(TODAY,-3),type:'روزانه',tx:'ایده: هفته‌ای یک روز فقط برای مرور بذارم.',stars:5,sleep:'6:45',tags:['#قافیه'],cats:['دانشگاه']},
    {id:'j3',date:addDays(TODAY,-6),type:'روزانه',tx:'ماک تست ۶٫۵ شد. رایتینگ هنوز ضعیفه؛ هفته‌ی بعد روزی یک نمونه.',stars:4,sleep:'6:30',tags:['#قافیه'],cats:['زبان انگلیسی']},
    {id:'j4',date:addDays(TODAY,-4),type:'هفتگی',tx:'بهترین دستاورد: ماک تست کامل. چیزی که یاد گرفتم: صبح‌ها بهتر درس می‌خونم.',cats:['دانشگاه'],tags:['#تمرکز']},
  ],
  library:[
    {id:'l1',t:'عادت‌های اتمی',type:'کتاب',status:'در حال انجام',note:'',rating:0},
    {id:'l2',t:'Cambridge IELTS 18',type:'کتاب',status:'در حال انجام',note:'',rating:0},
    {id:'l3',t:'پادکست بی‌پلاس',type:'پادکست',status:'در حال انجام',note:'',rating:0},
    {id:'l4',t:'فیلم The Pursuit of Happyness',type:'فیلم',status:'تمام شد',note:'',rating:5},
    {id:'l5',t:'صد سال تنهایی',type:'کتاب',status:'تمام شد',note:'',rating:4},
    {id:'l6',t:'شازده کوچولو',type:'کتاب',status:'می‌خوام',note:'',rating:0},
  ],
  roadmap:[
    {t:'فاز ۱ · پایه',desc:'ترم ۱ هوشبری — آناتومی، فیزیو، بیوشیمی، میکروب',items:[{t:'آناتومی',done:true},{t:'فیزیولوژی',done:false},{t:'بیوشیمی',done:false},{t:'میکروب‌شناسی',done:false}]},
    {t:'فاز ۲ · تخصصی',desc:'فیزیک پزشکی، مهارت پرستاری، اطلاع‌رسانی',items:[{t:'فیزیک پزشکی',done:false},{t:'مهارت پرستاری',done:false},{t:'اطلاع‌رسانی پزشکی',done:false}]},
    {t:'فاز ۳ · بالینی',desc:'کارآموزی و ورود به محیط بالینی',items:[{t:'کارآموزی بیمارستان',done:false},{t:'آمادگی آزمون‌های تخصصی',done:false}]},
  ],
  finance:{
    accounts:{main:47000000,saving:19500000},
    tx:[
      {id:'x1',t:'سینما با دوستان',cat:'تفریح',ty:'out',amt:900000,date:addDays(TODAY,-1)},
      {id:'x2',t:'خرید هفته',cat:'خوراک',ty:'out',amt:650000,date:addDays(TODAY,-2)},
      {id:'x3',t:'ترجمه‌ی فریلنس',cat:'پروژه',ty:'in',amt:4500000,date:addDays(TODAY,-3)},
      {id:'x4',t:'کتاب درسی',cat:'آموزش',ty:'out',amt:1450000,date:addDays(TODAY,-4)},
      {id:'x5',t:'اسنپ',cat:'حمل‌ونقل',ty:'out',amt:380000,date:addDays(TODAY,-5)},
      {id:'x6',t:'حقوق پاره‌وقت',cat:'حقوق',ty:'in',amt:18000000,date:addDays(TODAY,-6)},
      {id:'x7',t:'سهم من',cat:'اجاره',ty:'out',amt:6000000,date:addDays(TODAY,-6)},
      {id:'x8',t:'خوراک ماه',cat:'خوراک',ty:'out',amt:3000000,date:addDays(TODAY,-6)},
      {id:'x9',t:'اسنپ و مترو',cat:'حمل‌ونقل',ty:'out',amt:1200000,date:addDays(TODAY,-6)},
      {id:'x10',t:'شهریه‌ی باشگاه',cat:'ورزش',ty:'out',amt:2200000,date:addDays(TODAY,-6)},
    ],
    debts:[
      {id:'db1',t:'برای شهریه',who:'خواهر',type:'بدهی',amt:5000000,paid:2000000,deadline:addDays(TODAY,12),account:'حساب اصلی'},
      {id:'db2',t:'',who:'هم‌اتاقی',type:'طلب',amt:1500000,paid:0,deadline:null,account:'پس‌انداز'},
    ],
    budgets:[],
    trend:[0,7800000,7800000,7800000,7400000],
  },
  log:{},notes:{},habitsLog:{},restDays:{},todayMode:'full',habitCustom:[],weekJournal:{},monthJournal:{},goalWeeks:{},
  catsExtra:[],subsExtra:{},deletedSubs:{},streakCat:'study',
  settings:{deadlineRemind:true,hour:9,min:0,xpMode:'item'},
  backupAt:null,
};
const KEY='yasi-planner-v3';
let S;
try{const raw=localStorage.getItem(KEY);const base=JSON.parse(JSON.stringify(SEED));S=raw?Object.assign(base,JSON.parse(raw)):base;}catch(e){S=JSON.parse(JSON.stringify(SEED));}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}renderAll();};
/* پاک‌سازی داده‌های قدیمی + سید لاگ دیروز (برای جزئیات تاریخچه) */
let SEED_LOG_XP=0;
try{
  const DEF0=JSON.parse(JSON.stringify(SEED));
  ['tasks','reminders','goals','habits','library','roadmap','ttRows','journal'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=DEF0[k]||[];});
  ['log','notes','habitsLog','restDays','timetable','subsExtra','deletedSubs','weekJournal','monthJournal','goalWeeks'].forEach(k=>{if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]=DEF0[k]||{};});
  S.settings=Object.assign({},DEF0.settings,(S.settings&&typeof S.settings==='object')?S.settings:{});
  if(!S.finance||typeof S.finance!=='object')S.finance=DEF0.finance;
  if(!localStorage.getItem(KEY)){
    const y1=addDays(TODAY,-1);
    if(!S.log[y1]){S.log[y1]={awards:{'task:d1':30,'task:wk0-0':20},minutesByCat:{},taskSpent:{},taskCredit:{'wk0-0':0}};SEED_LOG_XP=50;}
  }
  if('period' in S)delete S.period;
  if('cards' in S)delete S.cards;
  try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
}catch(e){}

