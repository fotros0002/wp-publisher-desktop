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
