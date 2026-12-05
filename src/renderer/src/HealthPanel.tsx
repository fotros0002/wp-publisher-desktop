import { useEffect, useState, type JSX } from 'react'
import { Activity, Globe2, Server, Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type Overview = Awaited<ReturnType<typeof window.healthApi.overview>>

export default function HealthPanel(): JSX.Element {
  const { t } = useTranslation()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkedAt, setCheckedAt] = useState('')
  useEffect(() => {
    let alive = true
    const load = async (): Promise<void> => {
      try { const result = await window.healthApi.overview(); if (alive) { setData(result); setError('') } }
      catch { if (alive) setError(t('healthUnavailable')) }
    }
    void load()
    const timer = window.setInterval(() => void load(), 60000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [t])
  const checkNow = async (): Promise<void> => {
    if (checking) return
    setChecking(true); setError('')
    try { const result = await window.healthApi.checkNow(); setData(result); setCheckedAt(result.sampledAt) }
    catch { setError(t('healthCheckFailed')) }
    finally { setChecking(false) }
  }
  const total = data?.queue.reduce((sum, item) => sum + item.count, 0) || 0
  const published = data?.queue.find(item => item.status === 'published')?.count || 0
  const waiting = data?.queue.filter(item => ['queued', 'retry_wait', 'paused_offline', 'publishing'].includes(item.status)).reduce((sum, item) => sum + item.count, 0) || 0
  return <section className="panel health-panel">
    <div className="panel-heading"><div><h3>{t('connectivityHealth')}</h3><p>{t('connectivityHealthHint')}</p></div><button className="secondary-button" onClick={() => void checkNow()} disabled={checking}><RefreshCw size={16} className={checking ? 'spin' : ''}/>{checking ? t('checkingSites') : t('checkSitesNow')}</button></div>
    {checkedAt && <p className="muted">{t('lastManualCheck')}: {new Date(checkedAt).toLocaleTimeString()}</p>}
    {error && <p className="error-text">{error}</p>}
    <div className="health-summary">
      <div className="health-tile"><span className="health-tile-icon">{data?.internetOnline ? <Wifi size={19}/> : <WifiOff size={19}/>}</span><small>{t('deviceInternet')}</small><strong className={data?.internetOnline ? 'health-online' : 'health-offline'}>{data ? (data.internetOnline ? t('online') : t('offline')) : '—'}</strong></div>
      <div className="health-tile"><span className="health-tile-icon"><Server size={19}/></span><small>{t('queuedJobs')}</small><strong>{waiting}</strong></div>
      <div className="health-tile"><span className="health-tile-icon"><Globe2 size={19}/></span><small>{t('published')}</small><strong>{published}</strong></div>
      <div className="health-tile"><span className="health-tile-icon"><Activity size={19}/></span><small>{t('trackedJobs')}</small><strong>{total}</strong></div>
    </div>
    <div className="health-site-list">
      {!data?.sites.length && <p className="muted">{t('noHealthSamples')}</p>}
      {data?.sites.map(site => <div className="health-site-card" key={site.id}>
        <div className="health-site-row">
          <div className="health-site-name"><span className={site.online === 1 ? 'health-indicator online' : site.online === 0 ? 'health-indicator offline' : 'health-indicator unknown'}/><strong>{site.name}</strong><small>{site.platform}</small></div>
          <div className="health-site-metrics">
            <b className={site.online === 1 ? 'health-online' : site.online === 0 ? 'health-offline' : ''}>{site.online === 1 ? t('online') : site.online === 0 ? t('offline') : t('notChecked')}</b>
            <span>{site.latency_ms == null ? '—' : `${site.latency_ms} ms`}</span>
            <span>{t('storeApi')}: <b className={site.api_ok === 1 ? 'health-online' : site.api_ok === 0 ? 'health-offline' : ''}>{site.api_ok === 1 ? t('apiAvailable') : site.api_ok === 0 ? t('apiUnavailable') : t('notChecked')}</b>{site.api_http_status ? ` · HTTP ${site.api_http_status}` : ''}</span>
            <span>{site.checks_24h >= 20 ? `${site.uptime_24h.toFixed(1)}% ${t('uptime24h')}` : t('uptimeNotEnoughData')}</span>
            <span>{site.checks_7d >= 20 ? `${site.uptime_7d.toFixed(1)}% ${t('uptime7d')}` : '7d —'}</span>
            <span>{site.checks_30d >= 20 ? `${site.uptime_30d.toFixed(1)}% ${t('uptime30d')}` : '30d —'}</span>
          </div>
        </div>
        <div className="health-history"><div className="health-history-title">{t('last24hHistory')}</div>
          <div className="health-history-bars">
            {data.history.filter(item => item.site_id === site.id).slice(0, 24).reverse().map((sample, index) =>
              <span key={index} className={sample.ok ? 'health-history-bar ok' : 'health-history-bar fail'}
                title={`${sample.checked_at} · ${sample.ok ? t('online') : t('offline')} · ${sample.latency_ms} ms`}/>)}
          </div>
        </div>
      </div>)}
    </div>
    <p className="health-footnote">{t('healthDataNote')}</p>
  </section>
}
