<div align="center">\n\n<img src="docs/assets/logo.svg" alt="WP Publisher logo" width="112">

# WP Publisher Desktop

### Offline-first publishing for WordPress & WooCommerce

**Prepare locally. Publish reliably. Manage multiple stores from one desktop workspace.**

[🌐 Project website](https://fotros0002.github.io/wp-publisher-desktop/) · [فارسی](#معرفی-فارسی) · [English](#english) · [Roadmap](docs/ROADMAP.md) · [Technical specification](docs/SPECIFICATION.md)

[![Windows CI](https://github.com/fotros0002/wp-publisher-desktop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/fotros0002/wp-publisher-desktop/actions/workflows/ci.yml)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-2563eb)
![Stack](https://img.shields.io/badge/stack-Electron%20%7C%20React%20%7C%20TypeScript-7c3aed)
![Status](https://img.shields.io/badge/status-active%20development-orange)

</div>

---

## معرفی فارسی

**WP Publisher** شامل نسخه دسکتاپ و یک اپلیکیشن مستقل اندروید برای مدیریت محصولات ووکامرس و انتشار محتوا در چند وب‌سایت وردپرسی است. پیش‌نویس‌ها و فایل‌ها ابتدا روی رایانه شما آماده و نگهداری می‌شوند؛ صف انتشار پس از دسترسی به اینترنت و فروشگاه، کار را ادامه می‌دهد.

### امکانات

- **آماده‌سازی آفلاین:** ساخت و ویرایش پیش‌نویس‌ها بدون وابستگی به اتصال دائمی اینترنت.
- **چند وب‌سایت:** تعریف و مدیریت چند سایت وردپرس و ووکامرس با مقصد مستقل برای هر محصول.
- **صف انتشار پایدار:** نگهداری عملیات در SQLite، ادامه پس از راه‌اندازی مجدد، توقف هنگام قطعی و تلاش مجدد برای خطاهای موقت.
- **مدیریت محصول:** ایجاد و ویرایش محصولات، توضیحات غنی، قیمت، SKU، دسته‌بندی و محصولات مجازی/دانلودی.
- **دسته‌بندی‌ها:** همگام‌سازی و جست‌وجوی دسته‌های هر فروشگاه و ایجاد دسته جدید با انتخاب دسته مادر.
- **تصاویر و فایل‌ها:** تبدیل تصویر به WebP، ذخیره محلی در حالت آفلاین و پیوست چندفایلی برای محصول.
- **ویرایش محصول منتشرشده:** به‌روزرسانی محصول مقصد با شناسه محصول موجود، به‌جای ساخت محصول تکراری.
- **پایش سلامت:** بررسی جداگانه اینترنت دستگاه و API هر فروشگاه، همراه با تاریخچه نمونه‌های ثبت‌شده.
- **امنیت اطلاعات:** رمزگذاری مشخصات ورود با قابلیت امن سیستم‌عامل از طریق Electron safeStorage.
- **رابط دوزبانه:** فارسی راست‌به‌چپ و انگلیسی چپ‌به‌راست.\n- **اپلیکیشن مستقل اندروید:** نگهداری سایت‌ها و پیش‌نویس‌ها روی گوشی، دسترسی آفلاین به پیش‌نویس‌ها و اتصال مستقیم به REST API وردپرس/ووکامرس؛ بدون نیاز به نسخه دسکتاپ.

### شروع کار

> **دریافت نسخه نصب‌پذیر:** فایل‌های Windows، macOS و Linux از صفحه [آخرین انتشارها](https://github.com/fotros0002/wp-publisher-desktop/releases/latest) قابل دریافت‌اند. توجه کنید نسخه‌های Windows و macOS فعلاً امضای کد و notarization ندارند؛ ممکن است سیستم‌عامل هشدار امنیتی نمایش دهد.

برای اجرای نسخه توسعه:

```powershell
git clone https://github.com/fotros0002/wp-publisher-desktop.git
cd wp-publisher-desktop
npm install
npm.cmd run typecheck
npm.cmd run dev
```

پیش‌نیازها: Windows 10/11، Node.js 22 و npm. برای انتشار واقعی، اتصال و مجوزهای REST API وردپرس و ووکامرس باید روی یک سایت آزمایشی بررسی شوند.

### امنیت و حریم خصوصی

اطلاعات ورود سایت‌ها به‌صورت رمزگذاری‌شده روی همان رایانه نگهداری می‌شود. کلیدها، رمزهای واقعی، اطلاعات مشتریان و فایل‌های خصوصی را در Issueها یا Commitها قرار ندهید. جزئیات در [راهنمای فنی](docs/SPECIFICATION.md) آمده است.

### حمایت مالی

توسعه مستقل، نگهداری، رفع اشکال و افزودن قابلیت‌های تازه زمان و هزینه می‌خواهد. اگر این پروژه برای کارتان مفید است، حمایت شما به ادامه و بهبود آن کمک می‌کند.

**شماره کارت بانک ملی:** `6037 9977 0155 2961`  
**به نام:** سید علی حسینیان وفا

---

## English

**WP Publisher** includes a desktop workspace and a standalone Android app for managing WooCommerce products and publishing across multiple WordPress websites. Drafts and media are prepared locally; the durable publishing queue resumes when your device and store are reachable.

### Features

- **Offline-first workflow:** Create and edit local drafts without depending on a continuous internet connection.
- **Multiple websites:** Manage WordPress and WooCommerce destinations independently.
- **Durable publishing queue:** SQLite persistence, restart recovery, offline pause, and retry handling for temporary failures.
- **Product management:** Create and edit products with rich descriptions, pricing, SKUs, categories, and virtual/downloadable options.
- **Store-specific categories:** Search and synchronize each store's categories; create categories with a selected parent.
- **Images and attachments:** WebP image optimization, local offline media, and multiple product attachments.
- **Safe product updates:** Reuse the remote product ID when editing a published product instead of creating a duplicate.
- **Health monitoring:** Separate device connectivity and per-store API checks with recorded sample history.
- **Credential protection:** Site credentials are protected using Electron safeStorage.
- **Bilingual interface:** Persian RTL and English LTR.\n- **Standalone Android app:** Site profiles and drafts stored on the phone, offline draft access, and direct WordPress/WooCommerce REST API access without the desktop app.

### Get started

> **Download installers:** Windows, macOS, Linux, and Android packages are published on the [latest GitHub release](https://github.com/fotros0002/wp-publisher-desktop/releases/latest). Windows and macOS builds are currently unsigned/not notarized, so the operating system may show a security warning.

Run the development version:

```powershell
git clone https://github.com/fotros0002/wp-publisher-desktop.git
cd wp-publisher-desktop
npm install
npm.cmd run typecheck
npm.cmd run dev
```

Requirements: Windows 10/11, Node.js 22, and npm. Before operational use, validate WordPress and WooCommerce REST API permissions against a staging website.

### Security

Website credentials are encrypted and stored locally on this computer. Never commit real passwords, API keys, customer data, or private media. See the [technical specification](docs/SPECIFICATION.md).

### Support development

Independent development, maintenance, troubleshooting, and new features take time and resources. If this project is useful to you, your contribution helps keep it improving.

**Ethereum address:** `0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1`  
**Network:** Ethereum Mainnet only · **Chain ID:** 1

Please use Ethereum Mainnet exactly. Do not send funds over another network. Full details: [DONATIONS.md](DONATIONS.md).

---

## Downloads

| Platform | Packages |
| --- | --- |
| Windows 10/11 (x64) | [NSIS installer](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-Windows-x64-Setup.exe) |
| macOS (Intel x64) | [DMG](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-macOS-x64.dmg) · [ZIP](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-macOS-x64.zip) |
| macOS (Apple Silicon arm64) | [DMG](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-macOS-arm64.dmg) · [ZIP](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-macOS-arm64.zip) |
| Android (ARM/ARM64 devices) | [APK installer](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Android-v0.1.3.apk) (standalone; debug-signed for direct installation) |\n| Linux (x64) | [AppImage](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-linux-x64.AppImage) · [Debian/Ubuntu DEB](https://github.com/fotros0002/wp-publisher-desktop/releases/latest/download/WP-Publisher-Desktop-linux-x64.deb) |

All downloads are attached to the [latest release](https://github.com/fotros0002/wp-publisher-desktop/releases/latest).

## Project links

- 🌐 [Bilingual project landing page](https://fotros0002.github.io/wp-publisher-desktop/)
- 🗺️ [Development roadmap](docs/ROADMAP.md)
- 🧩 [Product and technical specification](docs/SPECIFICATION.md)
- 💚 [Donation details](DONATIONS.md)
- 🐛 [Report an issue](https://github.com/fotros0002/wp-publisher-desktop/issues)
- 🔧 [Contribute](https://github.com/fotros0002/wp-publisher-desktop/pulls)

## Technology

Electron · React 19 · TypeScript · electron-vite · SQLite · WordPress REST API · WooCommerce REST API

## License

A license has not yet been selected. Until a license is added, all rights are reserved by the copyright holder. Public repository visibility does not grant permission to reuse or redistribute the code.
