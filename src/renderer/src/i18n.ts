import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  fa: {
    translation: {
      appName: 'مدیریت انتشار وردپرس',
      dashboard: 'داشبورد',
      products: 'محصولات',
      articles: 'مقالات',
      sites: 'سایت‌ها',
      queue: 'صف انتشار',
      history: 'تاریخچه',
      settings: 'تنظیمات',
      offline: 'حالت آفلاین',
      welcome: 'به WP Publisher خوش آمدید',
      welcomeDescription: 'محتوای خود را آماده کنید؛ انتشار پس از اتصال اینترنت انجام می‌شود.',
      connectSite: 'اتصال یک سایت',
      queuedJobs: 'در صف انتشار',
      published: 'منتشرشده',
      needsAttention: 'نیازمند بررسی',
      donation: 'حمایت مالی',
      donationNetworkWarning: 'شبکه پرداخت هنوز تأیید نشده است؛ فعلاً وجهی ارسال نکنید.',
      language: 'زبان'
    }
  },
  en: {
    translation: {
      appName: 'WordPress Publishing Manager',
      dashboard: 'Dashboard',
      products: 'Products',
      articles: 'Articles',
      sites: 'Sites',
      queue: 'Publishing queue',
      history: 'History',
      settings: 'Settings',
      offline: 'Offline mode',
      welcome: 'Welcome to WP Publisher',
      welcomeDescription: 'Prepare content locally; publishing starts when the internet is available.',
      connectSite: 'Connect a website',
      queuedJobs: 'Queued',
      published: 'Published',
      needsAttention: 'Needs attention',
      donation: 'Support development',
      donationNetworkWarning: 'The donation network is not confirmed. Do not send funds yet.',
      language: 'Language'
    }
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: 'fa',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
})

export default i18n
