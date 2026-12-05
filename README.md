# WP Publisher Desktop

**Offline-first publishing for WordPress and WooCommerce.**  
**انتشار آفلاین و هوشمند محتوا برای وردپرس و ووکامرس.**

[فارسی](#فارسی) · [English](#english) · [Roadmap](docs/ROADMAP.md) · [Technical specification](docs/SPECIFICATION.md) · [Donations](DONATIONS.md)

---

## فارسی

WP Publisher Desktop یک نرم‌افزار دسکتاپ ویندوزی برای آماده‌سازی آفلاین و انتشار محصولات ووکامرس و محتوای وردپرس در چند وب‌سایت است. هدف طراحی، استفاده ساده برای اپراتور محتوا و حذف نیاز به دانش فنی روزمره است.

### قابلیت‌های در حال پیاده‌سازی
- برنامه مستقل ویندوزی؛ بدون نیاز کاربر نهایی به نصب Node.js
- رابط فارسی و انگلیسی با پشتیبانی RTL و LTR
- مدیریت سایت‌های وردپرس و ووکامرس و آزمایش اتصال API
- ذخیره رمزگذاری‌شده اطلاعات ورود روی کامپیوتر
- آماده‌سازی آفلاین محصولات ساده، مجازی و دانلودی ووکامرس
- انتخاب دستی سایت مقصد و دسته‌بندی همان سایت
- صف انتشار پایدار، تلاش مجدد و بازیابی خطا
- آپلود تصویر شاخص، گالری و فایل‌های دانلودی

### وضعیت فعلی

زیرساخت دسکتاپ، دیتابیس محلی، ذخیره امن مشخصات سایت و رابط مدیریت سایت به مخزن اضافه شده‌اند. آزمایش اتصال WordPress و WooCommerce نیز در برنامه پیاده‌سازی شده است. ویرایشگر محصول، دسته‌بندی‌ها، صف انتشار و خط لوله انتشار هنوز تکمیل نشده‌اند.

تا انتشار نسخه نصب‌پذیر و گذراندن آزمون یکپارچه با سایت واقعی، برنامه را برای انتشار عملیاتی محتوا استفاده نکنید.

## English

WP Publisher Desktop is a Windows desktop application for preparing content offline and publishing WooCommerce products and WordPress content to multiple websites. The product is designed to be approachable for non-technical content operators.

### Features under development
- Standalone Windows application; end users do not need Node.js
- Persian and English UI with RTL/LTR support
- WordPress and WooCommerce site management and API connection tests
- Encrypted local credential storage
- Offline preparation of simple, virtual and downloadable WooCommerce products
- Explicit destination website and site-specific categories
- Durable publishing queue, retries and recovery
- Featured image, gallery and downloadable-file uploads

### Current status

The desktop foundation, local database, encrypted site-profile storage and website management UI have been added. WordPress and WooCommerce connection testing is implemented. The product editor, category synchronization, publishing queue and publishing pipeline are not yet complete.

Do not use the application for operational publishing until an installable build has passed integration tests against real websites.

## Technology

- Electron + React + TypeScript
- electron-vite and electron-builder
- SQLite for local persistence
- WordPress REST API and WooCommerce REST API
- Zod validation and Electron safeStorage

See [docs/SPECIFICATION.md](docs/SPECIFICATION.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

## Donations / حمایت مالی

**Wallet:** `0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1`  
**Network:** Ethereum Mainnet · **Chain ID:** `1`

Only send on Ethereum Mainnet. Sending on another network may result in permanent loss. See [DONATIONS.md](DONATIONS.md).

## Contributing

Issues and pull requests are welcome. Never include real website credentials, API keys, customer data, or private downloadable files in issues or commits.

## License

A license has not been selected yet. Until a license is added, all rights are reserved by the copyright holder; public visibility does not automatically grant permission to reuse the code.


## Offline publishing and health monitoring

WooCommerce product drafts are stored in the local SQLite database. When a draft is added to the publishing queue, the Electron main process processes it independently of the renderer window. The queue is recovered after application restart, pauses while the device is offline, and resumes automatically when connectivity returns. Temporary server failures use exponential retry delays. A stable job marker and deterministic fallback SKU are used to reconcile ambiguous create requests before another create attempt.

The dashboard samples device connectivity and each store API independently. Availability percentages are calculated from stored health samples; newly connected stores show an insufficient-data state until enough observations have been collected. The queue view shows job state, attempts, and errors, and allows manual retry where appropriate.

Products can be edited locally. Editing a published product reuses its saved WooCommerce product ID and queues an update rather than creating a second product. Products actively being sent are marked as in progress and cannot be edited until the request finishes. A product cannot be edited while its publishing request is actively in flight.

**Validation:** Windows CI runs TypeScript type checking and an application build only. It does not create an installer. A successful CI build is not a substitute for end-to-end testing against a WooCommerce staging store, especially for interrupted requests, SKU conflicts, downloadable-file uploads, media permissions, and offline/reconnect scenarios.


Offline image note: WebP media selected while offline is stored in the application data directory, referenced by a local marker in the draft, and uploaded by the publishing worker when the store is reachable. Per-store upload records are cached so subsequent products can reuse the same uploaded media item.
