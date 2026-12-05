import { useEffect, useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText, Plus, Save, Trash2, Upload, Package, AlertCircle } from 'lucide-react'

type Site = { id: string; name: string; url: string; platform: 'wordpress' | 'woocommerce' }
type Product = {
  id: string; siteId: string; siteName: string; name: string; sku: string
  regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean
  downloadFilePath: string; status: string
}
type FormState = {
  siteId: string; name: string; description: string; shortDescription: string; sku: string
  regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean
  downloadFilePath: string; downloadFileName: string
}
const initial: FormState = {
  siteId: '', name: '', description: '', shortDescription: '', sku: '',
  regularPrice: '', salePrice: '', isVirtual: false, isDownloadable: false,
  downloadFilePath: '', downloadFileName: ''
}

export default function ProductsPage(): JSX.Element {
  const { t } = useTranslation()
  const [sites, setSites] = useState<Site[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [form, setForm] = useState<FormState>(initial)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  const refresh = async (): Promise<void> => {
    setLoading(true)
    try {
      const [siteRows, productRows] = await Promise.all([window.siteApi.list(), window.productApi.list()])
      const wooSites = siteRows.filter(site => site.platform === 'woocommerce')
      setSites(wooSites); setProducts(productRows)
      if (!form.siteId && wooSites[0]) setForm(current => ({ ...current, siteId: wooSites[0].id }))
    } catch { setError(t('productsLoadError')) }
    finally { setLoading(false) }
  }
  useEffect(() => { void refresh() }, [])

  const choosePdf = async (): Promise<void> => {
    setError('')
    try {
      const file = await window.mediaApi.selectPdf()
      if (file) setForm(current => ({ ...current, downloadFilePath: file.localPath, downloadFileName: file.fileName }))
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('fileSelectError')) }
  }

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (saving) return
    setSaving(true); setError(''); setSuccess('')
    try {
      await window.productApi.create({
        siteId: form.siteId, name: form.name, description: form.description,
        shortDescription: form.shortDescription, sku: form.sku,
        regularPrice: form.regularPrice, salePrice: form.salePrice,
        isVirtual: form.isVirtual, isDownloadable: form.isDownloadable,
        downloadFilePath: form.downloadFilePath
      })
      setSuccess(t('draftSaved')); setForm({ ...initial, siteId: sites[0]?.id || '' })
      setCreating(false); await refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('draftSaveError')) }
    finally { setSaving(false) }
  }

  const remove = async (product: Product): Promise<void> => {
    if (!window.confirm(t('confirmDeleteDraft', { name: product.name }))) return
    try {
      await window.productApi.delete(product.id)
      setProducts(rows => rows.filter(row => row.id !== product.id))
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('draftDeleteError')) }
  }

  return <section className="products-page">
    <div className="page-intro"><div><h2>{t('productWorkspace')}</h2><p>{t('productWorkspaceHint')}</p></div>
      {!creating && <button className="primary-button" onClick={() => { setForm({ ...initial, siteId: sites[0]?.id || '' }); setCreating(true); setError(''); setSuccess('') }} disabled={sites.length === 0}><Plus size={18}/>{t('newProduct')}</button>}
    </div>

    {success && <div className="notice success"><span>{success}</span></div>}
    {error && <div className="notice error"><AlertCircle size={17}/><span>{error}</span></div>}

    {creating && <section className="panel form-panel">
      <div className="panel-heading"><div><h3>{t('createProductDraft')}</h3><p>{t('offlineDraftNote')}</p></div><button className="icon-button" onClick={() => setCreating(false)}>×</button></div>
      {sites.length === 0 ? <div className="empty-state"><Package size={28}/><strong>{t('noWooSites')}</strong><p>{t('connectWooFirst')}</p></div> :
      <form onSubmit={event => void save(event)}>
        <div className="form-grid">
          <label>{t('destinationSite')}<select required value={form.siteId} onChange={e => setForm({ ...form, siteId: e.target.value })}>{sites.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}</select></label>
          <label>{t('productName')}<input required maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>{t('sku')}<input maxLength={100} value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} /></label>
          <label>{t('regularPrice')}<input inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={form.regularPrice} onChange={e => setForm({ ...form, regularPrice: e.target.value })} placeholder="0.00" dir="ltr" /></label>
          <label>{t('salePrice')}<input inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={form.salePrice} onChange={e => setForm({ ...form, salePrice: e.target.value })} placeholder="0.00" dir="ltr" /></label>
          <label className="full-field">{t('shortDescription')}<textarea rows={2} value={form.shortDescription} onChange={e => setForm({ ...form, shortDescription: e.target.value })}/></label>
          <label className="full-field">{t('fullDescription')}<textarea rows={5} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label>
          <div className="full-field checkbox-row">
            <label className="check-label"><input type="checkbox" checked={form.isVirtual} onChange={e => setForm({ ...form, isVirtual: e.target.checked })}/>{t('virtualProduct')}</label>
            <label className="check-label"><input type="checkbox" checked={form.isDownloadable} onChange={e => setForm({ ...form, isDownloadable: e.target.checked })}/>{t('downloadableProduct')}</label>
          </div>
          {form.isDownloadable && <div className="full-field file-picker">
            <button type="button" className="secondary-button" onClick={() => void choosePdf()}><Upload size={17}/>{t('choosePdf')}</button>
            {form.downloadFileName && <span><FileText size={16}/>{form.downloadFileName}</span>}
            <small>{t('pdfLocalNote')}</small>
          </div>}
        </div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setCreating(false)}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={saving}>{saving ? t('saving') : <><Save size={17}/>{t('saveDraft')}</>}</button></div>
      </form>}
    </section>}

    <section className="panel">
      <div className="panel-heading"><div><h3>{t('productDrafts')}</h3><p>{t('draftsStoredLocally')}</p></div><button className="icon-button" onClick={() => void refresh()} title={t('refresh')}>↻</button></div>
      {loading ? <div className="loading-line">{t('loading')}</div> : products.length === 0 ?
        <div className="empty-state"><Package size={32}/><strong>{t('noProductDrafts')}</strong><p>{t('noProductDraftsHint')}</p></div> :
        <div className="site-list">{products.map(product => <div className="site-row" key={product.id}>
          <div className="site-avatar"><Package size={20}/></div><div className="site-meta"><strong>{product.name}</strong><span>{product.siteName} · {product.sku || t('noSku')}</span></div>
          <span className="platform-tag">{product.status === 'draft' ? t('draftStatus') : product.status}</span>
          {product.status === 'draft' && <button className="icon-button danger" title={t('deleteDraft')} onClick={() => void remove(product)}><Trash2 size={17}/></button>}
        </div>)}</div>}
    </section>
  </section>
}
