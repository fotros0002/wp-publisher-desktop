import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  fa: { translation: {
    appName:'مدیریت انتشار وردپرس',dashboard:'داشبورد',products:'محصولات',articles:'مقالات',sites:'سایت‌ها',queue:'صف انتشار',history:'تاریخچه',settings:'تنظیمات',
    localReady:'فضای کاری آماده است',welcome:'به WP Publisher خوش آمدید',welcomeDescription:'محتوای خود را آماده کنید؛ انتشار پس از اتصال اینترنت انجام می‌شود.',desktopWorkspace:'فضای کاری دسکتاپ',
    connectedSites:'سایت‌های متصل',queuedJobs:'در صف انتشار',published:'منتشرشده',needsAttention:'نیازمند بررسی',yourSites:'سایت‌های شما',sitesDashboardHint:'سایت‌های مقصد انتشار را مدیریت کنید.',
    addSite:'افزودن سایت',manageSites:'مدیریت سایت‌ها',manageSitesHint:'سایت وردپرس یا ووکامرس را یک بار متصل کنید تا مقصد انتشار محتوا باشد.',newSite:'اتصال سایت جدید',
    credentialsStayLocal:'اطلاعات ورود به‌صورت رمزگذاری‌شده روی همین کامپیوتر نگهداری می‌شود.',siteName:'نام نمایشی',siteNamePlaceholder:'مثلاً فروشگاه مرکزی',websiteAddress:'آدرس سایت',platform:'نوع سایت',
    consumerKey:'Consumer Key',consumerSecret:'Consumer Secret',wpUsername:'نام کاربری وردپرس',applicationPassword:'Application Password',
    wooCredentialHelp:'از پیشخوان وردپرس ← ووکامرس ← پیکربندی ← پیشرفته ← REST API یک کلید با دسترسی Read/Write بسازید.',
    wpCredentialHelp:'از شناسنامه کاربری وردپرس، بخش Application Passwords یک رمز مخصوص برنامه بسازید. رمز اصلی حساب را وارد نکنید.',reuseCredentialProfile:'استفاده از اعتبارنامه ذخیره‌شده',chooseCredentialProfile:'انتخاب پروفایل اعتبارنامه',saveCredentialProfile:'ذخیره این نام کاربری و رمز برای سایت‌های دیگر',credentialProfileNamePrompt:'برای این پروفایل اعتبارنامه یک نام وارد کنید:',credentialProfileSaved:'پروفایل اعتبارنامه به‌صورت رمزگذاری‌شده ذخیره شد.',credentialProfileSaveError:'ذخیره پروفایل اعتبارنامه ناموفق بود.',credentialProfileLoadError:'بازیابی پروفایل اعتبارنامه ناموفق بود.',
    testConnection:'آزمایش اتصال',testing:'در حال آزمایش…',testAndSave:'آزمایش و ذخیره سایت',saving:'در حال ذخیره…',connectionSuccess:'اتصال و دسترسی API با موفقیت تأیید شد.',connectionFailed:'اتصال برقرار نشد.',
    siteSaved:'سایت با موفقیت ذخیره شد.',siteDeleted:'سایت حذف شد.',loadSitesError:'بارگذاری سایت‌ها انجام نشد.',saveFailed:'ذخیره سایت ناموفق بود.',deleteFailed:'حذف سایت ناموفق بود.',
    noSites:'هنوز سایتی اضافه نشده است',noSitesHint:'اولین سایت وردپرس یا ووکامرس خود را اضافه کنید. اطلاعات اتصال شما رمزگذاری می‌شود.',siteCount:'{{count}} سایت ثبت‌شده',
    confirmDelete:'سایت «{{name}}» حذف شود؟',deleteSite:'حذف سایت',refresh:'بارگذاری مجدد',loading:'در حال بارگذاری…',close:'بستن',
    comingSoonTitle:'این بخش در مرحله بعد فعال می‌شود',comingSoonDescription:'در حال تکمیل امکانات این قسمت هستیم. مدیریت سایت‌ها و آزمایش اتصال در حال حاضر فعال است.',
    donation:'حمایت مالی',donationNetworkEthereum:'شبکه دریافت: Ethereum Mainnet (Chain ID: 1). هنگام ارسال، حتماً شبکه Ethereum را انتخاب کنید.',copy:'کپی',
    productWorkspace:'فضای مدیریت محصولات',productWorkspaceHint:'پیش‌نویس محصولات ووکامرس را حتی بدون اینترنت آماده کنید.',newProduct:'محصول جدید',
    createProductDraft:'ساخت پیش‌نویس محصول',offlineDraftNote:'اطلاعات این پیش‌نویس روی همین کامپیوتر ذخیره می‌شود.',noWooSites:'سایت ووکامرسی متصل ندارید',connectWooFirst:'ابتدا از بخش سایت‌ها یک فروشگاه WooCommerce متصل کنید.',
    destinationSite:'سایت مقصد',productName:'نام محصول',sku:'شناسه محصول (SKU)',regularPrice:'قیمت اصلی',salePrice:'قیمت فروش ویژه',
    shortDescription:'توضیح کوتاه',fullDescription:'توضیحات کامل',productCategories:'دسته‌بندی محصولات',searchProductCategories:'جستجوی دسته‌بندی محصولات…',categorySearchHint:'با تایپ، دسته‌بندی‌ها به‌صورت زنده از فروشگاه دریافت می‌شوند.',categorySearchError:'دریافت دسته‌بندی‌ها ناموفق بود. اتصال سایت و دسترسی REST API را بررسی کنید.',newCategoryName:'نام دسته‌بندی جدید',parentCategory:'دسته مادر',noParentCategory:'بدون دسته مادر',createCategory:'ایجاد دسته',creatingCategory:'در حال ایجاد…',categoryCreateError:'ایجاد دسته‌بندی ناموفق بود.',featuredProductImage:'نگاره محصول',chooseProductImage:'انتخاب تصویر محصول',removeProductImage:'حذف تصویر',imageUploading:'در حال تبدیل و بارگذاری تصویر…',imageUploadError:'تبدیل یا بارگذاری تصویر ناموفق بود.',noCategoriesFound:'دسته‌بندی‌ای با این عبارت پیدا نشد.',removeCategory:'حذف دسته‌بندی',shortDescriptionPlaceholder:'توضیح کوتاه محصول را وارد کنید…',fullDescriptionPlaceholder:'توضیحات کامل محصول را وارد کنید…',virtualProduct:'محصول مجازی (بدون ارسال فیزیکی)',downloadableProduct:'محصول دانلودی',
    choosePdf:'انتخاب فایل PDF',pdfLocalNote:'فایل PDF به‌صورت محلی کپی و نگهداری می‌شود (حداکثر ۱۰۰ مگابایت).',cancel:'انصراف',saveDraft:'ذخیره پیش‌نویس',
    productDrafts:'پیش‌نویس‌های محصول',draftsStoredLocally:'پیش‌نویس‌ها روی همین دستگاه ذخیره می‌شوند.',noProductDrafts:'هنوز پیش‌نویسی ندارید',noProductDraftsHint:'برای شروع، محصول جدید بسازید.',
    draftSaved:'پیش‌نویس محصول ذخیره شد.',draftSaveError:'ذخیره پیش‌نویس ناموفق بود.',productsLoadError:'بارگذاری محصولات انجام نشد.',
    fileSelectError:'انتخاب فایل ناموفق بود.',confirmDeleteDraft:'پیش‌نویس «{{name}}» حذف شود؟',draftDeleteError:'حذف پیش‌نویس ناموفق بود.',
    deleteDraft:'حذف پیش‌نویس',draftStatus:'پیش‌نویس',noSku:'بدون SKU'
  }},
  en: { translation: {
    appName:'WordPress Publishing Manager',dashboard:'Dashboard',products:'Products',articles:'Articles',sites:'Sites',queue:'Publishing queue',history:'History',settings:'Settings',
    localReady:'Workspace ready',welcome:'Welcome to WP Publisher',welcomeDescription:'Prepare content locally; publishing starts when the internet is available.',desktopWorkspace:'DESKTOP WORKSPACE',
    connectedSites:'Connected sites',queuedJobs:'Queued',published:'Published',needsAttention:'Needs attention',yourSites:'Your websites',sitesDashboardHint:'Manage destinations for your content.',
    addSite:'Add website',manageSites:'Manage websites',manageSitesHint:'Connect a WordPress or WooCommerce website once to use it as a publishing destination.',newSite:'Connect a new website',
    credentialsStayLocal:'Credentials are encrypted and stored on this computer only.',siteName:'Display name',siteNamePlaceholder:'e.g. Main store',websiteAddress:'Website URL',platform:'Website type',
    consumerKey:'Consumer Key',consumerSecret:'Consumer Secret',wpUsername:'WordPress username',applicationPassword:'Application Password',
    wooCredentialHelp:'In WordPress admin, open WooCommerce → Settings → Advanced → REST API and create a Read/Write key.',
    wpCredentialHelp:'Create an application-specific password in your WordPress user profile. Do not enter your account password.',reuseCredentialProfile:'Reuse saved credentials',chooseCredentialProfile:'Choose a credential profile',saveCredentialProfile:'Save this username and password for other websites',credentialProfileNamePrompt:'Enter a name for this credential profile:',credentialProfileSaved:'Credential profile saved with encryption.',credentialProfileSaveError:'Could not save the credential profile.',credentialProfileLoadError:'Could not load the credential profile.',
    testConnection:'Test connection',testing:'Testing…',testAndSave:'Test and save website',saving:'Saving…',connectionSuccess:'Connection and API access verified successfully.',connectionFailed:'Could not connect.',
    siteSaved:'Website saved successfully.',siteDeleted:'Website deleted.',loadSitesError:'Could not load websites.',saveFailed:'Could not save website.',deleteFailed:'Could not delete website.',
    noSites:'No websites added yet',noSitesHint:'Add your first WordPress or WooCommerce website. Connection details are encrypted.',siteCount:'{{count}} website(s) saved',
    confirmDelete:'Delete website “{{name}}”?',deleteSite:'Delete website',refresh:'Refresh list',loading:'Loading…',close:'Close',
    comingSoonTitle:'This area is coming in the next stage',comingSoonDescription:'We are building this part of the application. Website management and connection testing are available now.',
    donation:'Support development',donationNetworkEthereum:'Network: Ethereum Mainnet (Chain ID: 1). Always select Ethereum when sending.',copy:'Copy',
    productWorkspace:'Product workspace',productWorkspaceHint:'Prepare WooCommerce product drafts, even while offline.',newProduct:'New product',
    createProductDraft:'Create product draft',offlineDraftNote:'This draft is stored locally on this computer.',noWooSites:'No WooCommerce website connected',connectWooFirst:'First connect a WooCommerce store from the Websites section.',
    destinationSite:'Destination website',productName:'Product name',sku:'SKU',regularPrice:'Regular price',salePrice:'Sale price',
    shortDescription:'Short description',fullDescription:'Full description',productCategories:'Product categories',searchProductCategories:'Search product categories…',categorySearchHint:'Type to search categories live on the connected store.',categorySearchError:'Could not load categories. Check the site connection and REST API permissions.',newCategoryName:'New category name',parentCategory:'Parent category',noParentCategory:'No parent category',createCategory:'Create category',creatingCategory:'Creating…',categoryCreateError:'Could not create the category.',featuredProductImage:'Product image',chooseProductImage:'Choose product image',removeProductImage:'Remove image',imageUploading:'Converting and uploading image…',imageUploadError:'Could not convert or upload the image.',noCategoriesFound:'No categories match this search.',removeCategory:'Remove category',shortDescriptionPlaceholder:'Write a short product description…',fullDescriptionPlaceholder:'Write the full product description…',virtualProduct:'Virtual product (no physical shipping)',downloadableProduct:'Downloadable product',
    choosePdf:'Choose PDF file',pdfLocalNote:'The PDF is copied and stored locally (maximum 100 MB).',cancel:'Cancel',saveDraft:'Save draft',
    productDrafts:'Product drafts',draftsStoredLocally:'Drafts are stored on this computer.',noProductDrafts:'No product drafts yet',noProductDraftsHint:'Create a new product to get started.',
    draftSaved:'Product draft saved.',draftSaveError:'Could not save product draft.',productsLoadError:'Could not load products.',
    fileSelectError:'Could not select the file.',confirmDeleteDraft:'Delete draft “{{name}}”?',draftDeleteError:'Could not delete the draft.',
    deleteDraft:'Delete draft',draftStatus:'Draft',noSku:'No SKU'
  }}
}
void i18n.use(initReactI18next).init({ resources, lng:'fa', fallbackLng:'en', interpolation:{ escapeValue:false } })
export default i18n
