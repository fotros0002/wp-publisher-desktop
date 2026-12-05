import { useState, type ReactNode, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Activity, BookOpen, CheckCircle2, Clock3, FileText, Globe2,
  Languages, LayoutDashboard, Package, Settings, Wallet
} from 'lucide-react'

const walletAddress = '0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1'

const navigation = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'products', icon: Package },
  { key: 'articles', icon: FileText },
  { key: 'sites', icon: Globe2 },
  { key: 'queue', icon: Clock3 },
  { key: 'history', icon: Activity },
  { key: 'settings', icon: Settings }
] as const

export default function App(): JSX.Element {
  const { t, i18n } = useTranslation()
  const [active, setActive] = useState('dashboard')
  const isPersian = i18n.language === 'fa'

  const changeLanguage = async (): Promise<void> => {
    const next = isPersian ? 'en' : 'fa'
    await i18n.changeLanguage(next)
    document.documentElement.lang = next
    document.documentElement.dir = next === 'fa' ? 'rtl' : 'ltr'
  }

  return (
    <div className={isPersian ? 'app-shell rtl' : 'app-shell ltr'} dir={isPersian ? 'rtl' : 'ltr'}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Globe2 size={22} /></div>
          <div><strong>WP Publisher</strong><small>Desktop 0.1.0</small></div>
        </div>
        <nav>
          {navigation.map(({ key, icon: Icon }) => (
            <button key={key} className={active === key ? 'nav-item active' : 'nav-item'} onClick={() => setActive(key)}>
              <Icon size={18} /><span>{t(key)}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer"><span className="status-dot" /> {t('offline')}</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><span className="eyebrow">{t('appName')}</span><h1>{t(active)}</h1></div>
          <button className="language-button" onClick={() => void changeLanguage()}>
            <Languages size={17} /> {isPersian ? 'English' : 'فارسی'}
          </button>
        </header>

        {active === 'dashboard' ? (
          <>
            <section className="welcome-card">
              <div>
                <span className="eyebrow">WP PUBLISHER DESKTOP</span>
                <h2>{t('welcome')}</h2>
                <p>{t('welcomeDescription')}</p>
              </div>
              <div className="welcome-icon"><Package size={42} /></div>
            </section>

            <section className="stats-grid">
              <Stat icon={<Clock3 />} label={t('queuedJobs')} value="0" />
              <Stat icon={<CheckCircle2 />} label={t('published')} value="0" />
              <Stat icon={<Activity />} label={t('needsAttention')} value="0" />
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading"><h3>{t('sites')}</h3><Globe2 size={19} /></div>
                <div className="empty-state"><Globe2 size={30} /><strong>{t('connectSite')}</strong><p>{t('welcomeDescription')}</p></div>
              </div>
              <div className="panel">
                <div className="panel-heading"><h3>{t('queue')}</h3><Clock3 size={19} /></div>
                <div className="empty-state"><BookOpen size={30} /><strong>{t('queuedJobs')}: 0</strong><p>{t('welcomeDescription')}</p></div>
              </div>
            </section>

            <section className="donation-panel">
              <div className="donation-title"><Wallet size={20} /><strong>{t('donation')}</strong></div>
              <p>{t('donationNetworkWarning')}</p>
              <div className="wallet-address">
                <code>{walletAddress}</code>
                <button onClick={() => void navigator.clipboard.writeText(walletAddress)}>{isPersian ? 'کپی' : 'Copy'}</button>
              </div>
            </section>
          </>
        ) : (
          <section className="panel placeholder-panel">
            <div className="empty-state"><strong>{t(active)}</strong><p>{t('welcomeDescription')}</p></div>
          </section>
        )}
      </main>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }): React.JSX.Element {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>
}
