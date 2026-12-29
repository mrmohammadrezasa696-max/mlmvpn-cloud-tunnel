# YasiPlanner — گزارش نهایی پولیش رابط کاربری

## خلاصهٔ اجرا

هشت task درخواست‌شده در یک run پیوسته انجام شد. نسخهٔ نهایی در مرورگر واقعی Chromium در عرض‌های **۳۶۰، ۳۹۰، ۷۶۸، ۱۰۲۴ و ۱۳۶۶ پیکسل** آزمایش شد. نتیجهٔ run نهایی: **۷۰ نمای مرورگر، ۹۲ بررسی تم و ۳۶ مورد انتخاب تاریخ، بدون failure**. سپس طبق درخواست «منتشر کن»، commit `abbbc16d15ecd7d8fb1d44985cd938ebd39a747e` روی branch ثبت و push شد و deploy GitHub Pages با موفقیت انجام شد. merge به `main` و حذف فایلی انجام نشد.

پیش‌نمایش زنده با نام دقیق **YasiPlanner UI Polish — Final Preview** روی پورت **۴۱۷۵** و bind به `0.0.0.0` فعال است. آدرس تست محلی: `http://127.0.0.1:4175/`.

## ۱. وضعیت repository و Pages

- branch فعال: `arena/220eead4-mlmvpn-cloud-tunnel`
- HEAD در آغاز run: `e44ece7f6ce27bc784e72630e4edff5a0755ff31`؛ commit application منتشرشده: `abbbc16d15ecd7d8fb1d44985cd938ebd39a747e`
- base commit ثبت‌شده برای branch در session: `555f16cb05beeca0b812aa4fd8201689884d15df` از `main`
- در زمان تهیه گزارش، تغییرات application و files جدید `polish` وجود داشت؛ پس از commit، این فایل‌ها در commit منتشر شدند و untrackedهای نامرتبط دست‌نخورده باقی ماندند.
- `planner/` و `docs/` با `diff -qr` یکسان هستند.
- Pages طبق GitHub API: `build_type=legacy`، `status=built`، source branch `arena/220eead4-mlmvpn-cloud-tunnel` و path `/docs`.
- URL Pages: `https://mrmohammadrezasa696-max.github.io/mlmvpn-cloud-tunnel/`
- انتشار موفق برای commit `abbbc16d15ecd7d8fb1d44985cd938ebd39a747e`؛ Actions run `52576857960` و deployment `8937686842` با وضعیت `built` تأیید شدند.
- deploy/publish طبق درخواست «منتشر کن» انجام شد؛ merge به `main` انجام نشد.

### بکاپ‌های مستقل

- وضعیت اولیه: `/tmp/yasiplanner-ui-polish-backup-before.tar`
- ثبت branch/HEAD/status اولیه: `/tmp/yasiplanner-ui-polish-original-state.txt`
- قبل از taskهای ۱ تا ۸: `/tmp/yasiplanner-ui-polish-task1-before.tar` تا `/tmp/yasiplanner-ui-polish-task8-before.tar`

## ۲. حفظ scope و داده

- تمام ۱۴ بخش اصلی و subpageها، forms، charts، modals، filters و interactions حفظ شدند.
- هیچ `data-act` از HEAD شروع حذف نشد. در inventory مقایسه‌ای، `toggleThemes` اضافه شد و `removed_unique` برابر صفر بود.
- ساختار داده و کلید `yasi-planner-v3` تغییر نکردند؛ diff روی `core/state.js` و `themes-data.js` خالی است.
- RTL، اعداد فارسی، تقویم جلالی، فونت‌های محلی، SVGهای موجود، ۴۴ theme ID، تم‌های سفارشی و saved selections حفظ شدند.
- E13 و E14.1 و بهبودهای قبلی حفظ شدند. ایموجی جدید به رابط اضافه نشد.
- framework، build step، CDN، dependency جدید و animation framework اضافه نشد؛ app همچنان offline-capable از `index.html` و سازگار با GitHub Pages است.

## ۳. خلاصهٔ هشت task

### Task 1 — layout و navigation سراسری

header فشرده و متعادل شد، navigation موبایل با tab bar ثابت و drawer سازگار شد، sidebar دسکتاپ و حالت collapsed (`76px`) حفظ شد و active tab در navigation همگام شد.

### Task 2 — رفع layout خراب موبایل

ردیف‌های مالی، week pills، grid هفته و ردیف‌های افزودن سریع اهداف اصلاح شدند. دو overflow واقعی در ۳۶۰px (goals) و ۱۰۲۴px (week) پیدا و اصلاح شدند؛ run نهایی در هر پنج عرض بدون horizontal overflow است.

### Task 3 — خلوت‌سازی task cards

وضعیت collapsed/expanded کارت‌ها، `aria-expanded`، کلید Enter و حالت compact حفظ و آزمایش شدند. جزئیات و actions فقط در حالت expanded نمایش داده می‌شوند.

### Task 4 — انتخاب تاریخ جلالی یکسان

۱۸ input تاریخ بررسی شدند. inputهای ISO به عنوان source داده حفظ شدند اما native Gregorian visible ندارد؛ triggerهای جلالی و برچسب‌های موجود همگام شدند. شش ID مخفی شامل `dayDateInput`، `monthJumpDate`، `habitMonthJumpDate`، `statsJumpDate`، `finMonthJumpDate` و `catJumpDate` نیز audit شدند. برچسب‌های غیر-button با keyboard و `aria-expanded` قابل استفاده شدند و picker در viewport clamp می‌شود.

### Task 5 — نمایش collapsible همهٔ تم‌ها

۴۴ کارت تم در DOM باقی می‌مانند؛ حالت collapsed فقط visibility را تغییر می‌دهد. expander، settings، modal و تم سفارشی آزمایش شدند. در حالت expanded همهٔ ۴۵ تم (۴۴ built-in + نمونهٔ سفارشی تست) visible بودند.

### Task 6 — consistency بصری

tokens، border، shadow، typography و focus stateها یکسان‌سازی شدند. screenshots نهایی در light، dark و تم نمایشی تولید و representative images بازبینی شدند.

### Task 7 — motion و interaction

مدت transitionها در بازهٔ کوتاه ۱۶۰–۲۶۰ms تنظیم شد، entrance تکراری dashboard متوقف شد، زمان completion task به ۲۴۰ms رسید و smooth-scroll در `prefers-reduced-motion` به `auto` تبدیل شد. reduced-motion با duration نزدیک به صفر آزمایش شد.

### Task 8 — cleanup محتاطانهٔ CSS

inline style اضافی header و چند `!important` غیرضروری حذف شدند. مقایسهٔ computed styles در ۲۰ state قبل/بعد cleanup در آن مرحله بدون تفاوت ناخواسته بود. هیچ file یا ruleای به‌طور کورکورانه حذف نشد و candidates فقط در بخش پیشنهادات ثبت شدند.

## ۴. فایل‌های تغییر‌یافته

### planner

- `planner/index.html`
- `planner/css/01-tokens.css`
- `planner/css/06-polish.css` (new)
- `planner/js/polish.js` (new)
- `planner/js/core/events.js`
- `planner/js/core/utils.js`
- `planner/js/pages/finance.js`
- `planner/js/pages/today.js`
- `planner/js/shell/navigation.js`
- `planner/js/theme/theme-engine.js`

### docs (mirror دقیق planner)

- `docs/index.html`
- `docs/css/01-tokens.css`
- `docs/css/06-polish.css` (new)
- `docs/js/polish.js` (new)
- `docs/js/core/events.js`
- `docs/js/core/utils.js`
- `docs/js/pages/finance.js`
- `docs/js/pages/today.js`
- `docs/js/shell/navigation.js`
- `docs/js/theme/theme-engine.js`

## ۵. نتایج آزمون‌ها

### مرورگر واقعی Chromium

- final matrix: **۷۰/۷۰ view pass** در ۵ عرض و ۱۴ بخش؛ light، dark و `lavender-dream`.
- failureهای final: **۰** برای overflow، browser error، failed request، missing visible section یا visible Gregorian date input.
- themes: **۹۲ بررسی pass**؛ ۴۴ تم built-in در ۳۹۰ و ۱۳۶۶، به‌همراه apply/persist/reload تم سفارشی.
- date audit: **۳۶/۳۶ case pass**؛ ۱۸ input در دو عرض، باز شدن با Enter، انتخاب روز، بسته شدن picker و ذخیرهٔ ISO.
- targeted reruns Task 1، ۲، ۳، ۴، ۵ و ۷: همه PASS.
- functional smoke: quick task add، task expand، keyboard toggle و collapsible themes PASS.

### فنی و regression

- syntax همهٔ فایل‌های `planner/js`: PASS.
- `probeFinal.mjs`: FINAL PROBE ALL PASS.
- `validateStorage.mjs`: STORAGE VALIDATION ALL PASS.
- `validateThemes.mjs`: ۴۴/۴۴ refresh و THEME VALIDATION ALL PASS.
- `probeE141.mjs`: E141 PROBE ALL PASS.
- `probeNoEmoji.mjs`: NOEMOJI PROBE ALL PASS.
- `probeAll.mjs`: تمام viewها render شدند و console error نداشت.
- architecture validator: ۱۴ section و ۱۴ tab همسان، بدون duplicate top-level function و بدون unhandled action candidate.
- `git diff --check`: PASS؛ `diff -qr planner docs`: بدون تفاوت.

Artifactهای دقیق:

- `/tmp/yasiplanner-ui-polish/final/acceptance.json`
- `/tmp/yasiplanner-ui-polish/final/summary.json`
- `/tmp/yasiplanner-ui-polish/date-audit.json`
- `/tmp/yasiplanner-ui-polish/final/technical.txt`
- `/tmp/yasiplanner-ui-polish/action-inventory.json`

## ۶. screenshots و comparisons

- baseline screenshots: `/tmp/yasiplanner-ui-polish/baseline/`
- final screenshots (۷۰ فایل): `/tmp/yasiplanner-ui-polish/final/`
- ۱۲ مقایسهٔ قبل/بعد هم‌تم: `/tmp/yasiplanner-ui-polish/comparisons/`
- در هر comparison، تصویر سمت چپ قبل و سمت راست بعد است. index مقایسه‌ها: `/tmp/yasiplanner-ui-polish/comparisons/index.json`.

نمونه‌ها:

- `390-goals-dark-before-after.png`
- `390-today-dark-before-after.png`
- `1366-lavender-week.png` و `1366-dark-goals.png` در پوشهٔ final برای بررسی responsive نهایی.

## ۷. مسائل باقی‌مانده و آزمون‌های انجام‌نشده

- هیچ regression layout/functional در matrix نهایی مشاهده نشد.
- تست زندهٔ مرورگری GitHub Pages پس از deploy انجام نشد؛ انتشار با Actions run `52576857960` و وضعیت `built` تأیید شد. تست Chromium تاریخی live site هم با `ERR_CONNECTION_CLOSED` مواجه شده بود؛ evidence final از preview محلی واقعی Chromium است.
- همهٔ ۱۸۸ action پایه به‌صورت جداگانه کلیک نشده‌اند؛ preservation با inventory diff، navigation، functional smoke و JSDOM regression بررسی شد.
- Firefox، Safari و دستگاه واقعی موبایل آزمایش نشدند.
- همهٔ ۴۴ تم به‌صورت automated apply/persist بررسی شدند، اما screenshot دستی برای هر تم تهیه نشده است.
- `smokeAB.mjs` قدیمی یک harness نامعتبر بود (HTML خام بدون inline script) و با `S is not defined` متوقف شد؛ به عنوان evidence acceptance استفاده نشد.

## ۸. پیشنهادات حذف CSS (فقط پیشنهاد، نه اجرا)

هیچ حذف واقعی انجام نشده است. candidates زیر فقط برای review بعدی هستند و قبل از اعمال باید regression مجدد شوند:

1. بلوک‌های stagger و `nth-child` animation-delay مربوط به `#v-dash.stg .dashgrid>*` در `planner/css/03-components.css` که با `animation:none` در `06-polish.css` override می‌شوند.
2. delayهای قدیمی `.stackchart>div:nth-child(...)` در `03-components.css` که با قاعدهٔ zero-delay در `06-polish.css` override می‌شوند.
3. استایل `#v-week #weekJumpDate` در `planner/css/pages/week.css`، فقط اگر تصمیم گرفته شود native week input کاملاً از flow حذف شود؛ input ISO فعلاً برای compatibility و picker حفظ شده است.

## ۹. وضعیت نهایی Git

- branch ثابت است؛ commit application `abbbc16d15ecd7d8fb1d44985cd938ebd39a747e` و commit گزارش جداگانه روی همین branch ثبت و push شده‌اند.
- ۲۰ file application (۱۶ file tracked و ۴ file polish جدید) در commit `abbbc16` commit و push شدند.
- گزارش حاضر در commit جداگانه منتشر شده است.
- پس از commitها، staged change یا تغییر tracked application وجود ندارد؛ هیچ deletion یا تغییر در `.github/` و `sessions/` انجام نشد.
- تغییرات و untrackedهای پیشین نامرتبط حفظ شدند.
- برای merge به `main` یا انتشار مجدد، تأیید صریح کاربر لازم است.
