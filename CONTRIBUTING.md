# Contributing / مشارکت در توسعه

## فارسی
- پیش از تغییرات بزرگ، یک Issue باز کنید و هدف تغییر را توضیح دهید.
- رابط کاربری باید هم‌زمان در فارسی (RTL) و انگلیسی (LTR) درست کار کند.
- متن‌های رابط کاربری را مستقیماً در کامپوننت‌ها ننویسید؛ از کلیدهای ترجمه استفاده کنید.
- هیچ رمز عبور، کلید API، آدرس خصوصی سایت، اطلاعات مشتری یا فایل واقعی کاربران را Commit نکنید.
- برای تغییرات صف انتشار، تست بازیابی پس از قطع اینترنت و جلوگیری از انتشار تکراری اضافه کنید.
- تا پیش از تأیید شبکه کیف پول، هیچ راهنمایی برای ارسال دونیت منتشر نکنید.

## English
- Open an Issue before major changes and describe the intended behavior.
- Every UI change must work in both Persian RTL and English LTR.
- Use localization keys instead of hard-coded UI strings.
- Never commit passwords, API keys, private site URLs, customer data or real user files.
- Queue changes should include tests for offline recovery and duplicate prevention.
- Do not publish instructions to send donations until the wallet network is confirmed.

## Development
Use Node.js 22. Install dependencies with npm install. Run npm run typecheck and npm run build before opening a pull request.
