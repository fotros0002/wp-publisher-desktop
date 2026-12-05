import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Activity, ArrowLeft, ArrowRight, Check, CloudOff, Copy, Files, Gauge,
  Globe2, Heart, Image, LockKeyhole, Package, RefreshCw, ShieldCheck,
  Sparkles, UploadCloud, Wallet, Zap
} from 'lucide-react'

type Props = { onNavigate: (page: string) => void }

const features = [
  { icon: CloudOff, title: 'aboutOfflineTitle', body: 'aboutOfflineBody', tone: 'violet' },
  { icon: RefreshCw, title: 'aboutQueueTitle', body: 'aboutQueueBody', tone: 'blue' },
  { icon: Package, title: 'aboutProductsTitle', body: 'aboutProductsBody', tone: 'indigo' },
  { icon: Files, title: 'aboutFilesTitle', body: 'aboutFilesBody', tone: 'cyan' },
  { icon: Image, title: 'aboutImagesTitle', body: 'aboutImagesBody', tone: 'pink' },
  { icon: Activity, title: 'aboutHealthTitle', body: 'aboutHealthBody', tone: 'green' },
  { icon: LockKeyhole, title: 'aboutSecurityTitle', body: 'aboutSecurityBody', tone: 'amber' },
  { icon: Globe2, title: 'aboutSitesTitle', body: 'aboutSitesBody', tone: 'violet' }
]

export default function AboutPage({ onNavigate }: Props): React.JSX.Element {
  const { t, i18n } = useTranslation()
  const isPersian = i18n.language === 'fa'
  const [copied, setCopied] = useState(false)
  const copyValue = isPersian ? '6037997701552961' : '0x3a7064e1a71Dbe25A94186F5FaD3CeD8Ab9Ca7B1'
  const copySupport = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }
  const Arrow = isPersian ? ArrowLeft : ArrowRight

  return <div className="about-page">
    <section className="about-hero">
      <div className="about-hero-glow about-glow-one" />
      <div className="about-hero-glow about-glow-two" />
      <div className="about-hero-content">
        <span className="about-kicker"><Sparkles size={14}/>{t('aboutKicker')}</span>
        <h2>{t('aboutHeroTitle')}</h2>
        <p>{t('aboutHeroBody')}</p>
        <div className="about-hero-actions">
          <button className="about-primary-action" onClick={() => onNavigate('products')}><Package size={17}/>{t('aboutStartProducts')}<Arrow size={16}/></button>
          <button className="about-secondary-action" onClick={() => onNavigate('sites')}><Globe2 size={17}/>{t('aboutConnectSite')}</button>
        </div>
        <div className="about-trust-line"><ShieldCheck size={15}/>{t('aboutPrivacyLine')}</div>
      </div>
      <div className="about-hero-art" aria-hidden="true">
        <div className="about-orbit orbit-one"/><div className="about-orbit orbit-two"/>
        <div className="about-app-window">
          <div className="about-window-top"><span/><span/><span/><b>WP Publisher</b></div>
          <div className="about-window-body">
            <div className="about-window-sidebar"><i/><i/><i/><i/></div>
            <div className="about-window-main">
              <div className="about-window-label">{t('aboutPreviewLabel')}</div>
              <div className="about-window-stat"><strong>24/7</strong><small>{t('aboutPreviewQueue')}</small></div>
              <div className="about-window-progress"><span/></div>
              <div className="about-window-task"><span><Check size={13}/></span><div><b>{t('aboutPreviewTask')}</b><small>{t('aboutPreviewDone')}</small></div></div>
              <div className="about-window-task muted-task"><span><RefreshCw size={13}/></span><div><b>{t('aboutPreviewTaskTwo')}</b><small>{t('aboutPreviewWaiting')}</small></div></div>
            </div>
          </div>
        </div>
        <div className="about-float-badge"><Zap size={15}/>{t('aboutOfflineBadge')}</div>
      </div>
    </section>

    <section className="about-metrics" aria-label={t('aboutHighlights')}>
      <div><span className="metric-icon"><CloudOff size={18}/></span><strong>{t('aboutMetricOffline')}</strong><small>{t('aboutMetricOfflineSub')}</small></div>
      <div><span className="metric-icon"><Files size={18}/></span><strong>{t('aboutMetricFiles')}</strong><small>{t('aboutMetricFilesSub')}</small></div>
      <div><span className="metric-icon"><Globe2 size={18}/></span><strong>{t('aboutMetricSites')}</strong><small>{t('aboutMetricSitesSub')}</small></div>
      <div><span className="metric-icon"><Gauge size={18}/></span><strong>{t('aboutMetricHealth')}</strong><small>{t('aboutMetricHealthSub')}</small></div>
    </section>

    <section className="about-section">
      <div className="about-section-heading"><span className="about-section-eyebrow">{t('aboutFeaturesEyebrow')}</span><h3>{t('aboutFeaturesTitle')}</h3><p>{t('aboutFeaturesBody')}</p></div>
      <div className="about-feature-grid">{features.map(({ icon: Icon, title, body, tone }) => <article className="about-feature-card" key={title}>
        <span className={`about-feature-icon ${tone}`}><Icon size={21}/></span><h4>{t(title)}</h4><p>{t(body)}</p>
      </article>)}</div>
    </section>

    <section className="about-workflow">
      <div className="about-section-heading"><span className="about-section-eyebrow">{t('aboutWorkflowEyebrow')}</span><h3>{t('aboutWorkflowTitle')}</h3><p>{t('aboutWorkflowBody')}</p></div>
      <div className="about-steps">
        <div><span>01</span><UploadCloud size={21}/><strong>{t('aboutStepOne')}</strong><small>{t('aboutStepOneBody')}</small></div>
        <i/>
        <div><span>02</span><ShieldCheck size={21}/><strong>{t('aboutStepTwo')}</strong><small>{t('aboutStepTwoBody')}</small></div>
        <i/>
        <div><span>03</span><RefreshCw size={21}/><strong>{t('aboutStepThree')}</strong><small>{t('aboutStepThreeBody')}</small></div>
      </div>
    </section>

    <section className="about-support">
      <div className="about-support-copy"><span className="about-support-icon"><Heart size={22}/></span><span className="about-section-eyebrow">{t('aboutSupportEyebrow')}</span><h3>{t('aboutSupportTitle')}</h3><p>{t('aboutSupportBody')}</p><small>{t('aboutSupportPromise')}</small></div>
      <div className="about-support-card">
        <div className="about-support-card-head"><Wallet size={19}/><strong>{t('donation')}</strong></div>
        {isPersian ? <><span className="about-support-label">{t('bankCardLabel')}</span><strong className="about-support-value" dir="ltr">6037 9977 0155 2961</strong><span className="about-support-holder">{t('cardHolderLabel')}: سید علی حسینیان وفا</span></> :
          <><span className="about-support-label">{t('donationNetworkEthereum')}</span><strong className="about-support-value about-wallet-value" dir="ltr">{copyValue}</strong></>}
        <button className="about-copy-button" onClick={() => void copySupport()}>{copied ? <Check size={16}/> : <Copy size={16} />}{copied ? t('copied') : isPersian ? t('copyCardNumber') : t('copy')}</button>
        <p>{t('aboutSupportThanks')}</p>
      </div>
    </section>
    <footer className="about-footer"><span>WP Publisher Desktop</span><span>{t('aboutFooter')}</span></footer>
  </div>
}
