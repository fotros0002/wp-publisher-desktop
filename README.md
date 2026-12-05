# WP Publisher Desktop

**Offline-first publishing for WordPress and WooCommerce.**  
**انتشار آفلاین و هوشمند محتوا برای وردپرس و ووکامرس.**

[فارسی](#فارسی) · [English](#english) · [Roadmap](docs/ROADMAP.md) · [Technical specification](docs/SPECIFICATION.md) · [Donations](DONATIONS.md)

---

## فارسی

WP Publisher Desktop یک نرم‌افزار دسکتاپ ویندوزی برای آماده‌سازی آفلاین و انتشار محصولات ووکامرس و محتوای وردپرس در چند وب‌سایت است.

کارشناس محتوا می‌تواند بدون اتصال اینترنت محصول را ثبت کند، تصویر و فایل PDF را اضافه کند، سایت مقصد و دسته‌بندی همان سایت را انتخاب کند و کار را در صف انتشار قرار دهد. برنامه پس از برقراری اتصال، عملیات را با حفظ ترتیب و امکان بازیابی خطا انجام می‌دهد.

### اهداف نسخه نخست
- برنامه مستقل ویندوزی؛ بدون نیاز کاربر نهایی به نصب Node.js
- رابط فارسی و انگلیسی با پشتیبانی واقعی RTL و LTR
- ثبت آفلاین محصولات ساده، مجازی و دانلودی ووکامرس
- انتخاب دستی سایت مقصد برای هر محتوا
- دریافت و نگهداری محلی دسته‌بندی‌های مستقل هر سایت
- صف انتشار پایدار، تلاش مجدد کنترل‌شده و جلوگیری از انتشار تکراری
- آپلود تصویر شاخص، گالری و فایل‌های دانلودی
- ذخیره امن کلیدهای API و پشتیبان‌گیری محلی

### وضعیت پروژه
پروژه در مرحله پیاده‌سازی اولیه است. تا زمان انتشار نسخه قابل نصب و گذراندن آزمون‌های یکپارچه، این مخزن را نرم‌افزار آماده استفاده عملیاتی تلقی نکنید.

## English

WP Publisher Desktop is a Windows desktop application for preparing content offline and reliably publishing WooCommerce products and WordPress content to multiple websites.

Content operators can create products without an internet connection, attach images and PDF files, choose a destination website and that website's own categories, then queue the work. When connectivity returns, the application processes queued jobs in order and recovers safely from transient failures.

### Initial release goals
- Standalone Windows application; end users do not need to install Node.js
- Persian and English UI with proper RTL/LTR support
- Offline creation of WooCommerce simple, virtual and downloadable products
- Explicit destination website selection for each item
- Per-site category synchronization and local caching
- Durable publishing queue, bounded retries and duplicate prevention
- Featured image, gallery and downloadable-file uploads
- Secure API credential storage and local backups

### Project status
This repository is in early implementation. Do not treat it as production-ready until an installable release has passed integration testing against real WordPress and WooCommerce sites.

## Technology direction
- Electron + React + TypeScript
- electron-vite for the desktop build pipeline
- SQLite for durable local data
- WordPress REST API and WooCommerce REST API
- Zod for runtime validation
- i18next / react-i18next for localization

See docs/SPECIFICATION.md for product and technical requirements.

## Donations / حمایت مالی

If this project is useful to you, you may support its development.

**Wallet address:**  
0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1

**Important:** The supported blockchain network has not yet been confirmed. **Do not send funds until the project maintainer explicitly confirms the network.** Sending assets on the wrong network may result in permanent loss.

Details: DONATIONS.md

## Contributing
Issues and pull requests are welcome. Never include real website credentials, API keys, customer data, or private downloadable files in issues or commits.

## License
A license has not been selected yet. Until a license is added, all rights are reserved by the copyright holder; public visibility does not automatically grant permission to reuse the code.
