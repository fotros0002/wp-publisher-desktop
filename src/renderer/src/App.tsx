import { useEffect, useState, type ReactNode, type JSX, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import logo from './assets/wp-publisher-logo.svg'
import ProductsPage from './ProductsPage'
import HealthPanel from './HealthPanel'
import QueuePage from './QueuePage'
import AboutPage from './AboutPage'
import {
  Activity, BookOpen, Check, CheckCircle2, Clock3, Copy, FileText, Globe2, Languages,
  LayoutDashboard, Package, Plus, Settings, Trash2, Wallet, X, ShieldCheck,
  Wifi, AlertCircle, RefreshCw, Eye, Pencil, ChevronLeft, ChevronRight, LockKeyhole, ExternalLink, Download, Upload, Bell, PanelRightClose, PanelRightOpen
} from 'lucide-react'

const walletAddress = '0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1'
type Platform = 'wordpress' | 'woocommerce'
type Site = { id: string; name: string; url: string; platform: Platform; createdAt: string; updatedAt: string }
type SiteForm = {
  name: string; url: string; platform: Platform
  username: string; password: string; consumerKey: string; consumerSecret: string
}
const emptyForm: SiteForm = {
  name: '', url: 'https://', platform: 'woocommerce',
  username: '', password: '', consumerKey: '', consumerSecret: ''
}
const navigation = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'products', icon: Package },
  { key: 'articles', icon: FileText },
  { key: 'sites', icon: Globe2 },
  { key: 'queue', icon: Clock3 },
  { key: 'history', icon: Activity },
  { key: 'about', icon: BookOpen },
  { key: 'settings', icon: Settings }
] as const

export default function App(): JSX.Element {
  const { t, i18n } = useTranslation()
  const [active, setActive] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [productSiteId, setProductSiteId] = useState<string | undefined>(undefined)
  const [articleSite, setArticleSite] = useState<Site | null>(null)
  const [sites, setSites] = useState<Site[]>([])
  const [credentialProfiles, setCredentialProfiles] = useState<Array<{ id: string; name: string }>>([])
  const [showCredentialProfileModal, setShowCredentialProfileModal] = useState(false)
  const [credentialProfileName, setCredentialProfileName] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null)
  const [selectedSite, setSelectedSite] = useState<Site | null>(null)
  const [wizardStep, setWizardStep] = useState(0)
  const [form, setForm] = useState<SiteForm>(emptyForm)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [appEvents, setAppEvents] = useState<Array<{ id: string; type: string; title: string; message: string; createdAt: string }>>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const isPersian = i18n.language === 'fa'

  const loadSites = async (): Promise<void> => {
    setLoading(true)
    try { setSites(await window.siteApi.list()) }
    catch { setNotice({ type: 'error', text: t('loadSitesError') }) }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadSites(); void window.siteApi.listCredentialProfiles().then(setCredentialProfiles).catch(() => undefined) }, [])
  useEffect(() => window.appEvents.onEvent(event => { setAppEvents(current => [event, ...current].slice(0, 30)); setNotice({ type: event.type === 'error' ? 'error' : 'success', text: event.title + ': ' + event.message }) }), [])

  const [backupDialog, setBackupDialog] = useState<{ mode: 'export'; siteIds: string[]; includeProfiles: boolean } | { mode: 'import' } | null>(null)
  const [backupPassword, setBackupPassword] = useState('')
  const [backupConflict, setBackupConflict] = useState<'skip' | 'replace'>('skip')
  const exportBackup = async (siteIds: string[], includeProfiles: boolean): Promise<void> => {
    setBackupPassword('')
    setBackupDialog({ mode: 'export', siteIds, includeProfiles })
  }
  const importBackup = async (): Promise<void> => {
    setBackupPassword('')
    setBackupConflict('skip')
    setBackupDialog({ mode: 'import' })
  }
  const submitBackupDialog = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!backupDialog) return
    if (backupPassword.length < 10) {
      setNotice({ type: 'error', text: isPersian ? 'رمز فایل پشتیبان باید حداقل ۱۰ کاراکتر باشد.' : 'Backup password must contain at least 10 characters.' })
      return
    }
    const currentDialog = backupDialog
    setBackupDialog(null)
    try {
      if (currentDialog.mode === 'export') {
        const result = await window.backupApi.export({ siteIds: currentDialog.siteIds, includeProfiles: currentDialog.includeProfiles, password: backupPassword })
        if (!result.canceled) setNotice({ type: 'success', text: isPersian ? 'پشتیبان رمزگذاری‌شده با ' + result.sites + ' سایت و ' + result.profiles + ' پروفایل ذخیره شد.' : 'Encrypted backup saved: ' + result.sites + ' sites and ' + result.profiles + ' profiles.' })
      } else {
        const result = await window.backupApi.import({ password: backupPassword, conflict: backupConflict })
        if (result.canceled) return
        await loadSites()
        setCredentialProfiles(await window.siteApi.listCredentialProfiles())
        setNotice({ type: 'success', text: isPersian ? 'ورود اطلاعات کامل شد؛ سایت: ' + result.importedSites + '، پروفایل: ' + result.importedProfiles + '، موارد ردشده: ' + (result.skippedSites + result.skippedProfiles) : 'Import complete: ' + result.importedSites + ' sites, ' + result.importedProfiles + ' profiles; skipped ' + (result.skippedSites + result.skippedProfiles) + ' duplicates.' })
      }
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : (isPersian ? 'عملیات پشتیبان ناموفق بود.' : 'Backup operation failed.') })
    } finally { setBackupPassword('') }
  }
  const changeLanguage = async (): Promise<void> => {
    const next = isPersian ? 'en' : 'fa'
    await i18n.changeLanguage(next)
    document.documentElement.lang = next
    document.documentElement.dir = next === 'fa' ? 'rtl' : 'ltr'
  }
  const credentials = (): SiteForm => form
  const siteAdminUrl = (path: string): string => {
    try {
      const base = form.url.trim().endsWith('/') ? form.url.trim() : `${form.url.trim()}/`
      return new URL(path, base).toString()
    } catch { return '#' }
  }
  const sitePayload = () => ({
    name: form.name.trim(), url: form.url.trim(), platform: form.platform,
    credentials: { username: form.username.trim(), password: form.password,
      ...(form.platform === 'woocommerce' ? { consumerKey: form.consumerKey.trim(), consumerSecret: form.consumerSecret } : {}) }
  })
  const applyCredentialProfile = async (id: string): Promise<void> => {
    if (!id) return
    try {
      const credentials = await window.siteApi.getCredentialProfile(id)
      setForm(current => ({ ...current, username: credentials.username, password: credentials.password }))
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : t('credentialProfileLoadError') })
    }
  }
  const saveCredentialProfile = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const name = credentialProfileName.trim()
    if (!name) return
    try {
      const profile = await window.siteApi.saveCredentialProfile({ name, username: form.username.trim(), password: form.password })
      setCredentialProfiles(current => [...current.filter(item => item.id !== profile.id), profile])
      setShowCredentialProfileModal(false)
      setCredentialProfileName('')
      setNotice({ type: 'success', text: t('credentialProfileSaved') })
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : t('credentialProfileSaveError') })
    }
  }
  const saveSite = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (saving || testing) return
    setSaving(true); setTesting(true); setNotice(null)
    try {
      if (editingSiteId) await window.siteApi.update({ id: editingSiteId, ...sitePayload() })
      else await window.siteApi.create(sitePayload())
      setNotice({ type: 'success', text: t('siteSaved') })
      setForm(emptyForm); setShowForm(false); setEditingSiteId(null); setWizardStep(0)
      await loadSites()
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : t('saveFailed') })
    } finally { setSaving(false); setTesting(false) }
  }
  const editSite = async (site: Site): Promise<void> => {
    try {
      const credentials = await window.siteApi.getCredentials(site.id)
      setEditingSiteId(site.id)
      setForm({
        name: site.name, url: site.url, platform: site.platform,
        username: credentials.username || '', password: credentials.password || '',
        consumerKey: credentials.consumerKey || '', consumerSecret: credentials.consumerSecret || ''
      })
      setWizardStep(0); setShowForm(true); setSelectedSite(null); setActive('sites'); setNotice(null)
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : t('siteEditLoadError') })
    }
  }

  const deleteSite = async (site: Site): Promise<void> => {
    if (!window.confirm(t('confirmDelete', { name: site.name }))) return
    try {
      await window.siteApi.delete(site.id)
      setSites(current => current.filter(item => item.id !== site.id))
      setNotice({ type: 'success', text: t('siteDeleted') })
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : t('deleteFailed') })
    }
  }

  return (
    <div className={(isPersian ? 'app-shell rtl' : 'app-shell ltr') + (sidebarCollapsed ? ' sidebar-is-collapsed' : '')} dir={isPersian ? 'rtl' : 'ltr'}>
      <aside className={sidebarCollapsed ? "sidebar collapsed" : "sidebar"}>
        <div className="sidebar-topline">
          <button type="button" className="sidebar-toggle" onClick={() => setSidebarCollapsed(value => !value)} aria-label={sidebarCollapsed ? (isPersian ? "باز کردن منو" : "Expand sidebar") : (isPersian ? "جمع کردن منو" : "Collapse sidebar")} title={sidebarCollapsed ? (isPersian ? "باز کردن منو" : "Expand sidebar") : (isPersian ? "جمع کردن منو" : "Collapse sidebar")}>{sidebarCollapsed ? <PanelRightOpen size={17}/> : <PanelRightClose size={17}/>}</button>
        </div>
        <button type="button" className="brand" onClick={() => { setActive('dashboard'); setNotice(null); setSelectedSite(null) }} title={isPersian ? "رفتن به داشبورد" : "Go to dashboard"} aria-label={isPersian ? "رفتن به داشبورد" : "Go to dashboard"}>
          <span className="brand-mark"><img className="brand-logo" src={logo} alt="WP Publisher" /></span>
          <span className="brand-copy"><strong>WP Publisher</strong><small>Desktop 0.1.0 · Beta</small></span>
        </button>
        <nav>{navigation.map(({ key, icon: Icon }) => (
          <button key={key} className={active === key ? 'nav-item active' : 'nav-item'} onClick={() => { setActive(key); setNotice(null); if (key === 'products') setProductSiteId(undefined); if (key === 'articles') setArticleSite(null) }} title={sidebarCollapsed ? t(key) : undefined}>
            <Icon size={18} /><span>{t(key)}</span>
          </button>
        ))}</nav>
        <div className="sidebar-footer"><span className="status-dot online" /> {t('localReady')}</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><span className="eyebrow">{t('appName')}</span><h1>{t(active)}</h1></div>
          <div className="topbar-actions"><button className="icon-button notification-button" onClick={() => setShowNotifications(value => !value)} title={isPersian ? 'اعلان‌ها' : 'Notifications'}><Bell size={17}/>{appEvents.length > 0 && <span className="notification-count">{appEvents.length}</span>}</button><button className="language-button" onClick={() => void changeLanguage()}><Languages size={17} /> {isPersian ? 'English' : 'فارسی'}</button></div>
        </header>

        {showNotifications && <section className="notification-panel"><div className="panel-heading"><strong>{isPersian ? 'اعلان‌های اخیر' : 'Recent notifications'}</strong><button className="icon-button" onClick={() => setShowNotifications(false)}><X size={15}/></button></div>{appEvents.length === 0 ? <p>{isPersian ? 'هنوز اعلانی ثبت نشده است.' : 'No notifications yet.'}</p> : appEvents.slice(0, 8).map(event => <article className="notification-item" key={event.id}><strong>{event.title}</strong><span>{event.message}</span><small>{new Date(event.createdAt).toLocaleString()}</small></article>)}</section>}
        {notice && <div className={`notice ${notice.type}`} role="status">
          {notice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span><button aria-label={t('close')} onClick={() => setNotice(null)}><X size={16} /></button>
        </div>}

        {active === 'dashboard' && <>
          <section className="welcome-card">
            <div><span className="eyebrow">{t('desktopWorkspace')}</span><h2>{t('welcome')}</h2><p>{t('welcomeDescription')}</p></div>
            <div className="welcome-icon"><img className="welcome-logo" src={logo} alt="" /></div>
          </section>
          <HealthPanel />
          <section className="panel dashboard-sites">
            <div className="panel-heading"><div><h3>{t('yourSites')}</h3><p>{t('sitesDashboardHint')}</p></div><button className="primary-button compact" onClick={() => { setActive('sites'); setEditingSiteId(null); setWizardStep(0); setForm(emptyForm); setShowForm(true) }}><Plus size={16} />{t('addSite')}</button></div>
            {loading ? <div className="loading-line"><RefreshCw size={17} className="spin" />{t('loading')}</div> :
              sites.length === 0 ? <Empty icon={<Globe2 size={30} />} title={t('noSites')} description={t('noSitesHint')} /> :
              <div className="site-list">{sites.slice(0, 4).map(site => <SiteRow key={site.id} site={site} t={t} isPersian={isPersian} onAddProduct={() => { setProductSiteId(site.id); setActive('products'); setNotice(null) }} onAddArticle={() => { setArticleSite(site); setActive('articles'); setNotice(null) }} onDelete={() => void deleteSite(site)} onView={() => setSelectedSite(site)} onEdit={() => void editSite(site)} onExport={() => void exportBackup([site.id], false)} />)}</div>}
          </section>
          <DonationPanel t={t} isPersian={isPersian} />
        </>}

        {active === 'sites' && <section className="sites-page">
          <div className="page-intro"><div><h2>{t('manageSites')}</h2><p>{t('manageSitesHint')}</p></div><div className="site-tools">{!showForm && <button className="secondary-button" onClick={() => void importBackup()}><Upload size={16}/>{isPersian ? 'وارد کردن' : 'Import'}</button>}{!showForm && <button className="secondary-button" onClick={() => void exportBackup(sites.map(site => site.id), true)} disabled={sites.length === 0 && credentialProfiles.length === 0}><Download size={16}/>{isPersian ? 'خروجی همه' : 'Export all'}</button>}{!showForm && <button className="primary-button" onClick={() => { setForm(emptyForm); setEditingSiteId(null); setWizardStep(0); setShowForm(true); setNotice(null) }}><Plus size={18} />{t('addSite')}</button>}</div>
          </div>
          {showForm && <section className="panel form-panel site-wizard">
            <div className="panel-heading"><div><span className="eyebrow">{t('siteWizard')}</span><h3>{editingSiteId ? t('editSite') : t('newSite')}</h3><p>{t('credentialsStayLocal')}</p></div><button className="icon-button" onClick={() => { setShowForm(false); setEditingSiteId(null); setWizardStep(0); setForm(emptyForm); setNotice(null) }}><X size={18} /></button></div>
            <div className="wizard-progress">
              {[t('wizardBasics'), t('wizardCredentials'), t('wizardVerify')].map((label, index) => <div key={label} className={wizardStep === index ? 'wizard-step active' : wizardStep > index ? 'wizard-step complete' : 'wizard-step'}><span>{wizardStep > index ? <CheckCircle2 size={16}/> : index + 1}</span><small>{label}</small></div>)}
            </div>
            <form onSubmit={event => { event.preventDefault(); if (wizardStep < 2) setWizardStep(step => step + 1); else void saveSite(event) }}>
              {wizardStep === 0 && <div className="form-grid">
                <label>{t('siteName')}<input required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t('siteNamePlaceholder')} /></label>
                <label>{t('websiteAddress')}<input required type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://example.com" dir="ltr" /></label>
                <label className="full-field">{t('platform')}<select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value as Platform })}><option value="woocommerce">WooCommerce</option><option value="wordpress">WordPress</option></select></label>
              </div>}
              {wizardStep === 1 && <div className="form-grid">
                <section className="credential-guide full-field" aria-labelledby="credential-guide-title">
                  <div className="credential-guide-heading"><BookOpen size={20}/><div><h4 id="credential-guide-title">{t('credentialGuideTitle')}</h4><p>{t('credentialGuideIntro')}</p></div></div>
                  <article className="credential-guide-card">
                    <h5>{t('wpGuideTitle')}</h5>
                    <ol><li>{t('wpGuideStep1')}</li><li>{t('wpGuideStep2')}</li><li>{t('wpGuideStep3')}</li><li>{t('wpGuideStep4')}</li></ol>
                    <a className="credential-guide-link" href={siteAdminUrl('wp-admin/profile.php#application-passwords-section')} target="_blank" rel="noreferrer"><ExternalLink size={15}/>{t('wpGuideOpenButton')}</a>
                  </article>
                  {form.platform === 'woocommerce' && <article className="credential-guide-card">
                    <h5>{t('wooGuideTitle')}</h5>
                    <ol><li>{t('wooGuideStep1')}</li><li>{t('wooGuideStep2')}</li><li>{t('wooGuideStep3')}</li><li>{t('wooGuideStep4')}</li><li>{t('wooGuideStep5')}</li></ol>
                    <a className="credential-guide-link" href={siteAdminUrl('wp-admin/admin.php?page=wc-settings&tab=advanced&section=keys')} target="_blank" rel="noreferrer"><ExternalLink size={15}/>{t('wooGuideOpenButton')}</a>
                  </article>}
                  <p className="credential-guide-warning"><ShieldCheck size={16}/>{t('credentialGuideWarning')}</p>
                </section>
                <label className="full-field">{t('reuseCredentialProfile')}<select defaultValue="" onChange={event => void applyCredentialProfile(event.target.value)}><option value="">{t('chooseCredentialProfile')}</option>{credentialProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></label>
                <label>{t('wpUsername')}<input required value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} autoComplete="username" /></label>
                <label>{t('applicationPassword')}<input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></label>
                {form.platform === 'woocommerce' && <>
                  <label>{t('consumerKey')}<input required value={form.consumerKey} onChange={e => setForm({ ...form, consumerKey: e.target.value })} placeholder="ck_..." dir="ltr" autoComplete="off" /></label>
                  <label>{t('consumerSecret')}<input required type="password" value={form.consumerSecret} onChange={e => setForm({ ...form, consumerSecret: e.target.value })} placeholder="cs_..." dir="ltr" autoComplete="new-password" /></label>
                </>}
                <div className="helper-note full-field"><ShieldCheck size={17}/><span>{form.platform === 'woocommerce' ? t('wooCredentialHelp') : t('wpCredentialHelp')}</span></div>
                <div className="form-actions profile-save-row full-field"><button type="button" className="secondary-button" disabled={!form.username.trim() || !form.password} onClick={() => { setCredentialProfileName(''); setShowCredentialProfileModal(true) }}>{t('saveCredentialProfile')}</button></div>
              </div>}
              {wizardStep === 2 && <div className="wizard-review">
                <div className="wizard-review-icon"><LockKeyhole size={28}/></div><h4>{t('wizardReviewTitle')}</h4><p>{t('wizardReviewHint')}</p>
                <div className="wizard-review-row"><span>{t('siteName')}</span><strong>{form.name}</strong></div>
                <div className="wizard-review-row"><span>{t('websiteAddress')}</span><strong dir="ltr">{form.url}</strong></div>
                <div className="wizard-review-row"><span>{t('platform')}</span><strong>{form.platform === 'woocommerce' ? 'WooCommerce' : 'WordPress'}</strong></div>
                <div className="wizard-review-row"><span>{t('wpUsername')}</span><strong>{form.username}</strong></div>
                <div className="helper-note"><ShieldCheck size={17}/><span>{t('wizardVerifyHint')}</span></div>
              </div>}
              <div className="form-actions wizard-actions">
                {wizardStep > 0 && <button type="button" className="secondary-button" onClick={() => setWizardStep(step => step - 1)}><ChevronLeft size={16}/>{t('back')}</button>}
                {wizardStep < 2 ? <button type="submit" className="primary-button"><ChevronRight size={16}/>{t('continue')}</button> :
                  <button type="submit" className="primary-button" disabled={testing || saving}>{testing ? t('testing') : saving ? t('saving') : <><ShieldCheck size={17}/>{editingSiteId ? t('verifyAndUpdateSite') : t('verifyAndConnectSite')}</>}</button>}
              </div>
            </form>
          </section>}
          <section className="panel">
            <div className="panel-heading"><div><h3>{t('connectedSites')}</h3><p>{t('siteCount', { count: sites.length })}</p></div><button className="icon-button" onClick={() => void loadSites()} title={t('refresh')}><RefreshCw size={17} /></button></div>
            {loading ? <div className="loading-line"><RefreshCw size={17} className="spin" />{t('loading')}</div> :
              sites.length === 0 ? <Empty icon={<Globe2 size={32} />} title={t('noSites')} description={t('noSitesHint')} /> :
              <div className="site-list">{sites.map(site => <SiteRow key={site.id} site={site} t={t} isPersian={isPersian} onAddProduct={() => { setProductSiteId(site.id); setActive('products'); setNotice(null) }} onAddArticle={() => { setArticleSite(site); setActive('articles'); setNotice(null) }} onDelete={() => void deleteSite(site)} onView={() => setSelectedSite(site)} onEdit={() => void editSite(site)} onExport={() => void exportBackup([site.id], false)} />)}</div>}
          </section>
        </section>}

        {backupDialog && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) { setBackupDialog(null); setBackupPassword('') } }}>
          <section className="site-detail-modal backup-dialog" role="dialog" aria-modal="true" aria-labelledby="backup-dialog-title">
            <div className="panel-heading"><div><span className="eyebrow">{isPersian ? 'پشتیبان‌گیری امن' : 'Secure backup'}</span><h3 id="backup-dialog-title">{backupDialog.mode === 'export' ? (isPersian ? 'رمزگذاری فایل خروجی' : 'Encrypt backup file') : (isPersian ? 'بازیابی فایل پشتیبان' : 'Restore backup')}</h3></div><button type="button" className="icon-button" onClick={() => { setBackupDialog(null); setBackupPassword('') }} aria-label={t('close')}><X size={18}/></button></div>
            <form onSubmit={event => void submitBackupDialog(event)}>
              <label>{backupDialog.mode === 'export' ? (isPersian ? 'رمز فایل پشتیبان (حداقل ۱۰ کاراکتر)' : 'Backup password (at least 10 characters)') : (isPersian ? 'رمز فایل پشتیبان' : 'Backup password')}<input autoFocus required minLength={10} type="password" autoComplete="new-password" value={backupPassword} onChange={event => setBackupPassword(event.target.value)} placeholder={isPersian ? 'رمز را وارد کنید' : 'Enter password'} /></label>
              {backupDialog.mode === 'import' && <label>{isPersian ? 'در صورت وجود موارد تکراری' : 'When duplicates are found'}<select value={backupConflict} onChange={event => setBackupConflict(event.target.value as 'skip' | 'replace')}><option value="skip">{isPersian ? 'رد کردن موارد تکراری (پیشنهادی)' : 'Skip duplicates (recommended)'}</option><option value="replace">{isPersian ? 'جایگزینی اطلاعات موجود' : 'Replace existing records'}</option></select></label>}
              {backupDialog.mode === 'export' && <p className="helper-note"><ShieldCheck size={17}/><span>{isPersian ? 'این رمز برای رمزگذاری فایل استفاده می‌شود. آن را در جای امن نگه دارید؛ بدون آن بازیابی ممکن نیست.' : 'This password encrypts the backup. Keep it safe; the backup cannot be restored without it.'}</span></p>}
              <div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setBackupDialog(null); setBackupPassword('') }}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={backupPassword.length < 10}>{backupDialog.mode === 'export' ? (isPersian ? 'ساخت فایل پشتیبان' : 'Create backup') : (isPersian ? 'بازیابی اطلاعات' : 'Restore backup')}</button></div>
            </form>
          </section>
        </div>}
        {showCredentialProfileModal && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowCredentialProfileModal(false) }}>
          <section className="site-detail-modal" role="dialog" aria-modal="true" aria-labelledby="credential-profile-title">
            <div className="panel-heading"><div><span className="eyebrow">{t('reuseCredentialProfile')}</span><h3 id="credential-profile-title">{t('credentialProfileNameTitle')}</h3></div><button type="button" className="icon-button" onClick={() => setShowCredentialProfileModal(false)} aria-label={t('close')}><X size={18}/></button></div>
            <form onSubmit={event => void saveCredentialProfile(event)}>
              <label>{t('credentialProfileNameLabel')}<input autoFocus required maxLength={100} value={credentialProfileName} onChange={event => setCredentialProfileName(event.target.value)} placeholder={t('credentialProfileNamePlaceholder')} /></label>
              <p className="helper-note"><ShieldCheck size={17}/><span>{t('credentialsStayLocal')}</span></p>
              <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowCredentialProfileModal(false)}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={!credentialProfileName.trim()}>{t('save')}</button></div>
            </form>
          </section>
        </div>}
        {selectedSite && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedSite(null) }}>
          <section className="site-detail-modal" role="dialog" aria-modal="true" aria-labelledby="site-detail-title">
            <div className="panel-heading"><div><span className="eyebrow">{t('siteDetails')}</span><h3 id="site-detail-title">{selectedSite.name}</h3></div><button className="icon-button" onClick={() => setSelectedSite(null)}><X size={18}/></button></div>
            <div className="site-detail-icon"><Globe2 size={28}/></div>
            <div className="site-detail-row"><span>{t('websiteAddress')}</span><a href={selectedSite.url} target="_blank" rel="noreferrer" dir="ltr">{selectedSite.url}<ExternalLink size={13}/></a></div>
            <div className="site-detail-row"><span>{t('platform')}</span><strong>{selectedSite.platform === 'woocommerce' ? 'WooCommerce' : 'WordPress'}</strong></div>
            <div className="site-detail-row"><span>{t('createdAt')}</span><strong>{new Date(selectedSite.createdAt).toLocaleString()}</strong></div>
            <div className="site-detail-row"><span>{t('updatedAt')}</span><strong>{new Date(selectedSite.updatedAt).toLocaleString()}</strong></div>
            <div className="form-actions"><button className="secondary-button" onClick={() => void editSite(selectedSite)}><Pencil size={16}/>{t('editSite')}</button><button className="primary-button" onClick={() => setSelectedSite(null)}>{t('close')}</button></div>
          </section>
        </div>}
        {active === 'about' && <AboutPage onNavigate={page => { setActive(page); setNotice(null) }} />}
        {active === 'products' && <ProductsPage initialSiteId={productSiteId} />}
        {active === 'queue' && <QueuePage />}

        {!['dashboard', 'about', 'sites', 'products', 'queue'].includes(active) && <section className="panel coming-soon">
          <div className="empty-state"><div className="coming-icon"><BookOpen size={30} /></div><strong>{active === 'articles' && articleSite ? (isPersian ? 'ایجاد مقاله برای ' + articleSite.name : 'Create an article for ' + articleSite.name) : t('comingSoonTitle')}</strong><p>{t('comingSoonDescription')}</p></div>
        </section>}
      </main>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }): React.JSX.Element {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>
}
function Empty({ icon, title, description }: { icon: ReactNode; title: string; description: string }): React.JSX.Element {
  return <div className="empty-state">{icon}<strong>{title}</strong><p>{description}</p></div>
}
function SiteRow({ site, t, isPersian, onAddProduct, onAddArticle, onDelete, onView, onEdit, onExport }: { site: Site; t: (key: string, options?: Record<string, unknown>) => string; isPersian: boolean; onAddProduct: () => void; onAddArticle: () => void; onDelete: () => void; onView: () => void; onEdit: () => void; onExport: () => void }): React.JSX.Element {
  return <div className="site-row"><div className="site-avatar"><Globe2 size={20} /></div><div className="site-meta"><strong>{site.name}</strong><span dir="ltr">{site.url}</span></div><span className="platform-tag">{site.platform === 'woocommerce' ? 'WooCommerce' : 'WordPress'}</span><div className="site-row-actions"><button className="icon-button site-add-action" disabled={site.platform !== 'woocommerce'} title={site.platform !== 'woocommerce' ? (isPersian ? 'برای افزودن محصول، سایت باید ووکامرس باشد' : 'Product publishing requires a WooCommerce site') : (isPersian ? 'افزودن محصول برای این سایت' : 'Add product to this site')} aria-label={isPersian ? 'افزودن محصول' : 'Add product'} onClick={onAddProduct}><Package size={16}/><span>{isPersian ? 'محصول' : 'Product'}</span></button><button className="icon-button site-add-action" title={isPersian ? 'افزودن مقاله برای این سایت' : 'Add article to this site'} aria-label={isPersian ? 'افزودن مقاله' : 'Add article'} onClick={onAddArticle}><FileText size={16}/><span>{isPersian ? 'مقاله' : 'Article'}</span></button><button className="icon-button" title={t('viewDetails')} aria-label={t('viewDetails')} onClick={onView}><Eye size={17}/></button><button className="icon-button" title={t('editSite')} aria-label={t('editSite')} onClick={onEdit}><Pencil size={17}/></button><button className="icon-button" title={t('exportSite')} aria-label={t('exportSite')} onClick={onExport}><Download size={17}/></button><button className="icon-button danger" title={t('deleteSite')} aria-label={t('deleteSite')} onClick={onDelete}><Trash2 size={17} /></button></div></div>
}
function DonationPanel({ t, isPersian }: { t: (key: string) => string; isPersian: boolean }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  const copyValue = isPersian ? '6037997701552961' : walletAddress
  const copyAddress = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }
  return <section className="donation-panel">
    <div className="donation-title"><Wallet size={20} /><strong>{t('donation')}</strong></div>
    <p>{isPersian ? t('donationMessage') : t('donationNetworkEthereum')}</p>
    {isPersian ? <>
      <div className="donation-card-details">
        <span>{t('bankCardLabel')}</span>
        <strong dir="ltr">6037 9977 0155 2961</strong>
        <small>{t('cardHolderLabel')}: سید علی حسینیان وفا</small>
      </div>
      <button className="donation-copy-button" onClick={() => void copyAddress()}>
        {copied ? <Check size={16}/> : <Copy size={16}/>}
        {copied ? t('copied') : t('copyCardNumber')}
      </button>
    </> : <div className="wallet-address"><code>{walletAddress}</code><button onClick={() => void copyAddress()}>{copied ? t('copied') : t('copy')}</button></div>}
  </section>
}
