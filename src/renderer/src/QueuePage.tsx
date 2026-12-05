import { useEffect, useState, type JSX, type FormEvent } from 'react'
import { RefreshCw, RotateCw, Clock3, CheckCircle2, AlertTriangle, KeyRound, X, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type Job = { id: string; status: string; attempts: number; last_error: string; created_at: string; product_name: string; site_id: string; site_name: string; site_url: string; platform: string }
type Credentials = { username: string; password: string; consumerKey: string; consumerSecret: string }

export default function QueuePage(): JSX.Element {
  const { t } = useTranslation()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [credentialJob, setCredentialJob] = useState<Job | null>(null)
  const [credentials, setCredentials] = useState<Credentials>({ username: '', password: '', consumerKey: '', consumerSecret: '' })
  const [savingCredentials, setSavingCredentials] = useState(false)
  const refresh = async (): Promise<void> => {
    try { setJobs(await window.queueApi.list()); setError('') }
    catch (reason) { setError(reason instanceof Error ? reason.message : t('queueLoadError')) }
    finally { setLoading(false) }
  }
  useEffect(() => { void refresh(); const timer = window.setInterval(() => void refresh(), 10000); return () => window.clearInterval(timer) }, [])
  const retry = async (job: Job): Promise<void> => {
    setBusy(job.id); setError('')
    try { await window.queueApi.retry(job.id); await refresh() }
    catch (reason) { setError(reason instanceof Error ? reason.message : t('retryFailed')) }
    finally { setBusy('') }
  }
  const openCredentialRepair = async (job: Job): Promise<void> => {
    try {
      const current = await window.siteApi.getCredentials(job.site_id)
      setCredentials({ username: current.username || '', password: current.password || '', consumerKey: current.consumerKey || '', consumerSecret: current.consumerSecret || '' })
    } catch {
      setCredentials({ username: '', password: '', consumerKey: '', consumerSecret: '' })
    }
    setCredentialJob(job)
  }
  const saveCredentials = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!credentialJob || savingCredentials) return
    setSavingCredentials(true); setError('')
    try {
      const input = {
        name: credentialJob.site_name, url: credentialJob.site_url,
        platform: credentialJob.platform as 'wordpress' | 'woocommerce',
        credentials: { ...credentials }
      }
      await window.siteApi.update({ id: credentialJob.site_id, ...input })
      await window.queueApi.retry(credentialJob.id)
      setCredentialJob(null); setCredentials({ username: '', password: '', consumerKey: '', consumerSecret: '' })
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('credentialRepairFailed'))
    } finally { setSavingCredentials(false) }
  }
  return <>
    <section className="panel queue-page">
      <div className="panel-heading"><div><h3>{t('queue')}</h3><p>{t('queueAutoResumeHint')}</p></div><button className="icon-button" onClick={() => void refresh()}><RefreshCw size={17}/></button></div>
      {error && <div className="notice error">{error}</div>}
      {loading ? <div className="loading-line">{t('loading')}</div> : jobs.length === 0 ? <div className="empty-state"><Clock3 size={30}/><strong>{t('queueEmpty')}</strong><p>{t('queueEmptyHint')}</p></div> :
        <div className="queue-list">{jobs.map(job => {
          const needsCredentials = job.status === 'needs_attention' && /credential|application password|username|media upload/i.test(job.last_error || '')
          return <article className="queue-row" key={job.id}>
            <div className="queue-job-icon">{job.status === 'published' ? <CheckCircle2 size={20}/> : job.status === 'needs_attention' ? <AlertTriangle size={20}/> : <Clock3 size={20}/>}</div>
            <div className="queue-job-main"><strong>{job.product_name}</strong><span>{job.site_name} · {t('attempts')}: {job.attempts}</span>{job.last_error && <small className="error-text">{job.last_error}</small>}</div>
            <span className={`job-status status-${job.status}`}>{t(`job_${job.status}`, { defaultValue: job.status })}</span>
            {needsCredentials && <button className="secondary-button" onClick={() => void openCredentialRepair(job)}><KeyRound size={15}/>{t('completeSiteCredentials')}</button>}
            {['retry_wait','needs_attention','paused_offline'].includes(job.status) && <button className="secondary-button" disabled={busy === job.id} onClick={() => void retry(job)}>{busy === job.id ? <RefreshCw className="spin" size={15}/> : <RotateCw size={15}/>} {t('retry')}</button>}
          </article>
        })}</div>}
    </section>
    {credentialJob && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !savingCredentials) setCredentialJob(null) }}>
      <section className="site-detail-modal credential-repair-modal" role="dialog" aria-modal="true" aria-labelledby="credential-repair-title">
        <div className="panel-heading"><div><span className="eyebrow">{t('siteCredentialsRequired')}</span><h3 id="credential-repair-title">{credentialJob.site_name}</h3></div><button className="icon-button" disabled={savingCredentials} onClick={() => { setCredentialJob(null); setCredentials({ username: '', password: '', consumerKey: '', consumerSecret: '' }) }}><X size={18}/></button></div>
        <div className="wizard-review-icon"><KeyRound size={26}/></div>
        <p className="credential-repair-intro">{t('credentialRepairHint')}</p>
        <form onSubmit={event => void saveCredentials(event)}>
          <div className="form-grid">
            <label>{t('wpUsername')}<input required value={credentials.username} onChange={event => setCredentials(value => ({ ...value, username: event.target.value }))} autoComplete="username"/></label>
            <label>{t('applicationPassword')}<input required type="password" value={credentials.password} onChange={event => setCredentials(value => ({ ...value, password: event.target.value }))} autoComplete="new-password"/></label>
            {credentialJob.platform === 'woocommerce' && <>
              <label>{t('consumerKey')}<input required value={credentials.consumerKey} onChange={event => setCredentials(value => ({ ...value, consumerKey: event.target.value }))} dir="ltr" autoComplete="off"/></label>
              <label>{t('consumerSecret')}<input required type="password" value={credentials.consumerSecret} onChange={event => setCredentials(value => ({ ...value, consumerSecret: event.target.value }))} dir="ltr" autoComplete="new-password"/></label>
            </>}
          </div>
          <div className="helper-note"><ShieldCheck size={17}/><span>{t('credentialRepairSecurity')}</span></div>
          <div className="form-actions"><button type="button" className="secondary-button" disabled={savingCredentials} onClick={() => { setCredentialJob(null); setCredentials({ username: '', password: '', consumerKey: '', consumerSecret: '' }) }}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={savingCredentials}>{savingCredentials ? t('testing') : t('verifySaveAndResume')}</button></div>
        </form>
      </section>
    </div>}
  </>
}
