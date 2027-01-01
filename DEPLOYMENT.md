# راهنمای استقرار — YasiPlanner

اپلیکیشن یک بسته‌ی ایستا بدون بیلد است. هیچ سرور، هیچ bundler و هیچ وابستگی
runtime وجود ندارد؛ فقط HTML، CSS و JavaScript کلاسیک.

## منبع حقیقت

| مسیر | نقش |
|---|---|
| `planner/` | **منبع حقیقت.** کدی که اجرا می‌شود. |
| `docs/` | خروجی تولیدشده از `planner/`. GitHub Pages از این پوشه سرو می‌کند. |
| `_site/` | خروجی تولیدشده از `planner/` برای Vercel. در گیت نیست. |

`docs/` و `planner/` قبلاً دو کپی دستی بودند که از هم جدا افتاده بودند و سایت
زنده کد کهنه را سرو می‌کرد. حالا `docs/` با اسکریپت زیر ساخته می‌شود:

```sh
npm run sync:docs         # بازسازی docs/ از planner/
npm run sync:docs:check   # فقط بررسی هم‌گامی (در CI اجرا می‌شود)
```

## GitHub Pages

- منبع: شاخه‌ی `arena/220eead4-mlmvpn-cloud-tunnel`، مسیر `/docs`
- هر push به این شاخه، سایت را بازسازی می‌کند.

## Vercel

### پیش‌نیاز — یک‌بار برای همیشه

حساب Vercel باید به گیت‌هاب وصل باشد. بدون این کار، استقرار از گیت با خطای
`git_info_fail` شکست می‌خورد:

```
Failed to link mrmohammadrezasa696-max/mlmvpn-cloud-tunnel.
You need to add a Login Connection to your GitHub account first.
```

مراحل (در مرورگر انجام می‌شود):

1. وارد پنل Vercel شوید: <https://vercel.com>
2. `Account Settings` → `Authentication` → بخش `Login Connections`
3. `GitHub` را انتخاب کنید و با حساب `mrmohammadrezasa696-max` وارد شوید
4. اجازه‌ی دسترسی به ریپو `mlmvpn-cloud-tunnel` را بدهید

> **نکته:** هر حساب گیت‌هاب فقط به یک حساب Vercel می‌تواند وصل شود. اگر
> گیت‌هاب شما از قبل به یک Vercel شخصی دیگر وصل است، آن اتصال را اول بردارید.

### اتصال پروژه

پس از برقراری Login Connection:

1. در Vercel به پروژه‌ی `mlmvpn-cloud-tunnel` بروید
2. `Settings` → `Git` → `Connect Git Repository`
3. ریپوی `mrmohammadrezasa696-max/mlmvpn-cloud-tunnel` را انتخاب کنید
4. `Production Branch` را روی `main` بگذارید

از این لحظه، هر push به `main` به‌صورت خودکار منتشر می‌شود.

### تنظیمات پروژه

این مقادیر از قبل روی پروژه تنظیم شده‌اند و در `vercel.json` هم تثبیت شده‌اند:

| تنظیم | مقدار |
|---|---|
| Build Command | `sh build.sh` |
| Output Directory | `_site` |
| Install Command | `echo skipped` |
| Framework | `null` (Other) |

`build.sh` محتوای `planner/` را در `_site/` کپی می‌کند و پوشه‌ی `tests/` را
حذف می‌کند، تا اپلیکیشن دقیقاً در ریشه‌ی سایت سرو شود.

### استقرار دستی (بدون اتصال گیت‌هاب)

اگر اتصال گیت‌هاب ممکن نیست، از کلاینت رسمی استفاده کنید:

```sh
npm i -g vercel
vercel link --project mlmvpn-cloud-tunnel --scope mrmohammadrezasa696-3190
vercel --prod
```

کلاینت به `VERCEL_TOKEN` نیاز دارد — یک توکن از
`Account Settings → Tokens` بسازید. توکن بهتر از اشتراک login است چون خودش
قابل ابطال شدن است.

## آزمون‌ها

```sh
npm test              # ۴۵ تست در ۵ مجموعه
npm run test:a11y     # فقط دسترس‌پذیری
npm run serve         # سرور محلی روی planner/
```

CI در `.github/workflows/yasiplanner.yml` بررسی syntax، اجرای تست‌ها و
هم‌گامی `docs/` را روی هر push انجام می‌دهد.
