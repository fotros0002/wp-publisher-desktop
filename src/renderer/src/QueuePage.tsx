import { useEffect, useState, type JSX } from 'react'
import { RefreshCw, RotateCw, Clock3, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type Job = { id: string; status: string; attempts: number; last_error: string; created_at: string; product_name: string; site_name: string }

export default function QueuePage(): JSX.Element {
  const { t } = useTranslation()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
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
  return <section className="panel queue-page">
    <div className="panel-heading"><div><h3>{t('queue')}</h3><p>{t('queueAutoResumeHint')}</p></div><button className="icon-button" onClick={() => void refresh()}><RefreshCw size={17}/></button></div>
    {error && <div className="notice error">{error}</div>}
    {loading ? <div className="loading-line">{t('loading')}</div> : jobs.length === 0 ? <div className="empty-state"><Clock3 size={30}/><strong>{t('queueEmpty')}</strong><p>{t('queueEmptyHint')}</p></div> :
      <div className="queue-list">{jobs.map(job => <article className="queue-row" key={job.id}>
        <div className="queue-job-icon">{job.status === 'published' ? <CheckCircle2 size={20}/> : job.status === 'needs_attention' ? <AlertTriangle size={20}/> : <Clock3 size={20}/>}</div>
        <div className="queue-job-main"><strong>{job.product_name}</strong><span>{job.site_name} · {t('attempts')}: {job.attempts}</span>{job.last_error && <small className="error-text">{job.last_error}</small>}</div>
        <span className={`job-status status-${job.status}`}>{t(`job_${job.status}`, { defaultValue: job.status })}</span>
        {['retry_wait','needs_attention','paused_offline'].includes(job.status) && <button className="secondary-button" disabled={busy === job.id} onClick={() => void retry(job)}>{busy === job.id ? <RefreshCw className="spin" size={15}/> : <RotateCw size={15}/>} {t('retry')}</button>}
      </article>)}</div>}
  </section>
}
