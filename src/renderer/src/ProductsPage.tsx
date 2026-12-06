import { useEffect, useMemo, useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText, Plus, Save, Trash2, Upload, Package, AlertCircle, Search, X, Tag, RefreshCw, Eye, Pencil, Send, KeyRound, ShieldCheck } from 'lucide-react'
import RichTextEditor from './RichTextEditor'

type Site = { id: string; name: string; url: string; platform: 'wordpress' | 'woocommerce' }
type Product = {
  id: string; siteId: string; siteName: string; name: string; sku: string
  regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean
  downloadFilePath: string; productFiles: Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string; remoteUrl?: string }>; status: string; description: string; shortDescription: string
  imageUrl: string; categoryIds: number[]; productTags: string; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string; seoPlugin: 'both' | 'yoast' | 'rank_math' | 'none'
}
type Category = { id: number; name: string; parent: number; count: number }
type FormState = {
  siteId: string; name: string; description: string; shortDescription: string; sku: string
  regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean
  downloadFilePath: string; downloadFileName: string; imageUrl: string; productTags: string; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string; seoPlugin: 'both' | 'yoast' | 'rank_math' | 'none'
}
const initial: FormState = {
  siteId: '', name: '', description: '', shortDescription: '', sku: '',
  regularPrice: '', salePrice: '', isVirtual: false, isDownloadable: false,
  downloadFilePath: '', downloadFileName: '', imageUrl: '', productTags: '', seoTitle: '', seoDescription: '', focusKeyword: '', productSlug: '', seoPlugin: 'both'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function ProductsPage({ initialSiteId }: { initialSiteId?: string }): JSX.Element {
  const { t, i18n } = useTranslation()
  const [sites, setSites] = useState<Site[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [form, setForm] = useState<FormState>(initial)
  const [creating, setCreating] = useState(false)
  const [activeTab, setActiveTab] = useState<'details' | 'content' | 'seo'>('details')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [viewing, setViewing] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [categoryQuery, setCategoryQuery] = useState('')
  const [categoryResults, setCategoryResults] = useState<Category[]>([])
  const [allCategories, setAllCategories] = useState<Category[]>([])
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryParent, setNewCategoryParent] = useState('0')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [productFiles, setProductFiles] = useState<Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string; remoteUrl?: string }>>([])
  const [filesUploading, setFilesUploading] = useState(false)
  const [imageUploading, setImageUploading] = useState(false)
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false)
  const [imagePreviewSrc, setImagePreviewSrc] = useState('')
  const [imageStats, setImageStats] = useState<{ originalBytes: number; optimizedBytes: number } | null>(null)
  const [credentialRepair, setCredentialRepair] = useState(false)
  const [credentialRepairError, setCredentialRepairError] = useState('')
  const [credentialRepairBusy, setCredentialRepairBusy] = useState(false)
  const [credentialValues, setCredentialValues] = useState({ username: '', password: '', consumerKey: '', consumerSecret: '' })
  const seoChecks = useMemo(() => {
    const plain = (form.name + ' ' + form.shortDescription + ' ' + form.description).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase()
    const keyword = form.focusKeyword.trim().toLocaleLowerCase()
    return [
      { label: t('seoCheckName'), ok: form.name.trim().length >= 3 },
      { label: t('seoCheckTitle'), ok: form.seoTitle.length >= 30 && form.seoTitle.length <= 60 },
      { label: t('seoCheckDescription'), ok: form.seoDescription.length >= 120 && form.seoDescription.length <= 160 },
      { label: t('seoCheckKeyword'), ok: Boolean(keyword) },
      { label: t('seoCheckKeywordTitle'), ok: Boolean(keyword) && form.seoTitle.toLocaleLowerCase().includes(keyword) },
      { label: t('seoCheckKeywordContent'), ok: Boolean(keyword) && plain.includes(keyword) },
      { label: t('seoCheckSlug'), ok: Boolean(form.productSlug.trim()) },
      { label: t('seoCheckShort'), ok: form.shortDescription.replace(/<[^>]*>/g, '').trim().length >= 40 }
    ]
  }, [form.name, form.shortDescription, form.description, form.focusKeyword, form.seoTitle, form.seoDescription, form.productSlug, i18n.language])

  const categoryDepths = useMemo(() => {
    const byId = new Map(allCategories.map(item => [item.id, item]))
    const depths = new Map<number, number>()
    for (const category of allCategories) {
      let parentId = category.parent
      let depth = 0
      const visited = new Set<number>([category.id])
      while (parentId > 0 && depth < 30 && !visited.has(parentId)) {
        visited.add(parentId)
        const parent = byId.get(parentId)
        if (!parent) break
        depth += 1
        parentId = parent.parent
      }
      depths.set(category.id, depth)
    }
    return depths
  }, [allCategories])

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
  useEffect(() => {
    if (!initialSiteId || !sites.some(site => site.id === initialSiteId)) return
    setForm(current => ({ ...current, siteId: initialSiteId }))
    setEditingId(null)
    setCreating(true)
    setActiveTab('details')
    setError('')
    setSuccess('')
  }, [initialSiteId, sites])
  useEffect(() => () => { if (imagePreviewSrc.startsWith('blob:')) URL.revokeObjectURL(imagePreviewSrc) }, [imagePreviewSrc])

  useEffect(() => {
    if (!creating || !form.siteId) {
      setCategoryResults([])
      setAllCategories([])
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setCategoriesLoading(true)
      setCategoryError('')
      try {
        let rows = categoryQuery.trim()
          ? await window.productApi.searchCategories(form.siteId, categoryQuery.trim())
          : await window.productApi.listCategories(form.siteId)
        if (!categoryQuery.trim() && rows.length === 0) {
          await window.siteApi.syncProductCategories(form.siteId)
          rows = await window.productApi.listCategories(form.siteId)
        }
        if (!cancelled) { setCategoryResults(rows); if (!categoryQuery.trim()) setAllCategories(rows) }
      } catch (reason) {
        if (!cancelled) {
          setCategoryResults([])
          const message = reason instanceof Error ? reason.message : t('categorySearchError')
          setCategoryError(message)
          if (/credential|consumer key|consumer secret|username|application password/i.test(message)) void openCredentialRepair()
        }
      } finally {
        if (!cancelled) setCategoriesLoading(false)
      }
    }, categoryQuery.trim() ? 350 : 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [creating, form.siteId, categoryQuery, t])

  const chooseSite = (siteId: string): void => {
    setForm(current => ({ ...current, siteId }))
    setProductFiles(current => current.map(({ remoteUrl: _remoteUrl, ...file }) => file))
    setSelectedCategories([])
    setCategoryQuery('')
    setCategoryResults([])
  }

  const openCredentialRepair = async (): Promise<void> => {
    const site = sites.find(item => item.id === form.siteId)
    if (!site) return
    try {
      const current = await window.siteApi.getCredentials(site.id)
      setCredentialValues({ username: current.username || '', password: current.password || '', consumerKey: current.consumerKey || '', consumerSecret: current.consumerSecret || '' })
    } catch {
      setCredentialValues({ username: '', password: '', consumerKey: '', consumerSecret: '' })
    }
    setCredentialRepairError('')
    setCredentialRepair(true)
  }

  const saveRepairedCredentials = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const site = sites.find(item => item.id === form.siteId)
    if (!site || credentialRepairBusy) return
    setCredentialRepairBusy(true); setCredentialRepairError('')
    try {
      const input = { name: site.name, url: site.url, platform: site.platform, credentials: { ...credentialValues } }
      await window.siteApi.update({ id: site.id, ...input })
      setCredentialRepair(false); setSuccess(t('siteCredentialsSaved')); setError(''); setCategoryError('')
      if (creating) {
        try { await window.siteApi.syncProductCategories(site.id); const rows = await window.productApi.listCategories(site.id); setAllCategories(rows); setCategoryResults(rows) }
        catch { /* Refresh is available when the editor is reopened. */ }
      }
    } catch (reason) {
      setCredentialRepairError(reason instanceof Error ? reason.message : t('credentialRepairFailed'))
    } finally { setCredentialRepairBusy(false) }
  }

  const toggleCategory = (category: Category): void => {
    setSelectedCategories(current => current.some(item => item.id === category.id)
      ? current.filter(item => item.id !== category.id)
      : [...current, category])
  }

  const createCategory = async (): Promise<void> => {
    const name = newCategoryName.trim()
    if (!name || !form.siteId || creatingCategory) return
    setCreatingCategory(true); setCategoryError('')
    try {
      const category = await window.productApi.createCategory(form.siteId, name, Number(newCategoryParent))
      setCategoryResults(current => [...current.filter(item => item.id !== category.id), category])
      setAllCategories(current => [...current.filter(item => item.id !== category.id), category])
      setSelectedCategories(current => current.some(item => item.id === category.id) ? current : [...current, category])
      setNewCategoryName(''); setNewCategoryParent('0'); setCategoryQuery('')
    } catch (reason) {
      setCategoryError(reason instanceof Error ? reason.message : t('categoryCreateError'))
    } finally { setCreatingCategory(false) }
  }

  const uploadImage = async (trackAsFeatured = false): Promise<string | null> => {
    if (!form.siteId || imageUploading) return null
    setImageUploading(true); setError('')
    try {
      const selected = await window.mediaApi.selectImage()
      if (!selected) return null
      const source = new Image()
      source.src = `data:${selected.mimeType};base64,${selected.base64}`
      await source.decode()
      const canvas = document.createElement('canvas')
      canvas.width = source.naturalWidth
      canvas.height = source.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not prepare the image for WebP conversion.')
      context.drawImage(source, 0, 0)
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error('WebP conversion failed in this browser.')), 'image/webp', 0.94)
      })
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the optimized image.'))
        reader.onerror = () => reject(new Error('Could not read the optimized image.'))
        reader.readAsDataURL(blob)
      })
      const base64 = dataUrl.split(',')[1]
      if (trackAsFeatured) {
        setImageStats({ originalBytes: selected.size, optimizedBytes: blob.size })
        setImagePreviewSrc(URL.createObjectURL(blob))
      }
      const stem = selected.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100) || 'product-image'
      if (!navigator.onLine) {
        const local = await window.mediaApi.storeWebp(`${stem}.webp`, base64)
        setSuccess(t('imageSavedOffline'))
        return local.localRef
      }
      try {
        const uploaded = await window.mediaApi.uploadImage(form.siteId, `${stem}.webp`, base64)
        return uploaded.url
      } catch (uploadError) {
        const message = uploadError instanceof Error ? uploadError.message : ''
        if (/username and Application Password|rejected media upload|secure credential storage/i.test(message)) throw uploadError
        const local = await window.mediaApi.storeWebp(`${stem}.webp`, base64)
        setSuccess(t('imageSavedOffline'))
        return local.localRef
      }
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : t('imageUploadError')
      if (/credential|username and application password|application password/i.test(message)) {
        setError('')
        void openCredentialRepair()
      } else setError(message)
      return null
    } finally { setImageUploading(false) }
  }

  const chooseProductFiles = async (): Promise<void> => {
    if (filesUploading) return
    setFilesUploading(true); setError('')
    try {
      const selected = await window.mediaApi.selectProductFiles()
      if (selected.length) setProductFiles(current => [...current, ...selected.map(file => ({ ...file, id: crypto.randomUUID() }))].slice(0, 30))
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('fileSelectError')) }
    finally { setFilesUploading(false) }
  }
  const removeProductFile = (id: string): void => setProductFiles(current => current.filter(file => file.id !== id))

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (saving) return
    if (!form.name.trim()) { setActiveTab('details'); setError(t('productNameRequired')); return }
    setSaving(true); setError(''); setSuccess('')
    try {
      await window.productApi.create({
        ...(editingId ? { id: editingId } : {}),
        siteId: form.siteId, name: form.name, description: form.description,
        shortDescription: form.shortDescription, sku: form.sku,
        regularPrice: form.regularPrice, salePrice: form.salePrice,
        isVirtual: form.isVirtual, isDownloadable: form.isDownloadable,
        downloadFilePath: '', productFiles,
        categoryIds: selectedCategories.map(category => category.id), imageUrl: form.imageUrl,
        productTags: form.productTags, seoPlugin: form.seoPlugin,
        seoTitle: form.seoTitle, seoDescription: form.seoDescription, focusKeyword: form.focusKeyword, productSlug: form.productSlug
      })
      setSuccess(t(editingId ? 'productUpdated' : 'draftSaved')); setForm({ ...initial, siteId: sites[0]?.id || '' })
      setSelectedCategories([]); setProductFiles([]); setCategoryQuery(''); setEditingId(null); setImageStats(null); setImagePreviewOpen(false); setImagePreviewSrc('')
      setCreating(false); await refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('draftSaveError')) }
    finally { setSaving(false) }
  }

  const edit = async (product: Product): Promise<void> => {
    setActiveTab('details')
    setError(''); setSuccess(''); setViewing(null); setImageStats(null); setImagePreviewOpen(false); setImagePreviewSrc('')
    setEditingId(product.id)
    setProductFiles(product.productFiles?.length ? product.productFiles : (product.downloadFilePath ? [{ id: crypto.randomUUID(), fileName: product.downloadFilePath.split(/[\\/]/).pop() || 'download.pdf', localPath: product.downloadFilePath, size: 0, mimeType: 'application/pdf' }] : []))
    setForm({
      siteId: product.siteId, name: product.name, description: product.description || '',
      shortDescription: product.shortDescription || '', sku: product.sku || '',
      regularPrice: product.regularPrice || '', salePrice: product.salePrice || '',
      isVirtual: Boolean(product.isVirtual), isDownloadable: Boolean(product.isDownloadable),
      downloadFilePath: product.downloadFilePath || '', downloadFileName: '', imageUrl: product.imageUrl || '', productTags: product.productTags || '', seoPlugin: product.seoPlugin || 'both',
      seoTitle: product.seoTitle || '', seoDescription: product.seoDescription || '', focusKeyword: product.focusKeyword || '', productSlug: product.productSlug || ''
    })
    try {
      const categories = await window.productApi.listCategories(product.siteId)
      setAllCategories(categories)
      setSelectedCategories(categories.filter(category => (product.categoryIds || []).includes(category.id)))
      setCategoryResults([]); setCategoryQuery('')
    } catch {
      setSelectedCategories([])
    }
    setCreating(true)
  }

  const enqueue = async (product: Product): Promise<void> => {
    try {
      await window.productApi.queue(product.id)
      setSuccess(t('productQueued'))
      await refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('queueLoadError')) }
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
      {!creating && <button className="primary-button" onClick={() => { setForm({ ...initial, siteId: sites[0]?.id || '' }); setSelectedCategories([]); setProductFiles([]); setCategoryQuery(''); setActiveTab('details'); setCreating(true); setError(''); setSuccess('') }} disabled={sites.length === 0}><Plus size={18}/>{t('newProduct')}</button>}
    </div>

    {success && <div className="notice success"><span>{success}</span></div>}
    {error && <div className="notice error"><AlertCircle size={17}/><span>{error}</span></div>}

    {creating && <section className="panel form-panel">
      <div className="panel-heading"><div><h3>{t(editingId ? 'editProduct' : 'createProductDraft')}</h3><p>{t('offlineDraftNote')}</p></div><button className="icon-button" onClick={() => setCreating(false)}><X size={18}/></button></div>
      {sites.length === 0 ? <div className="empty-state"><Package size={28}/><strong>{t('noWooSites')}</strong><p>{t('connectWooFirst')}</p></div> :
      <form onSubmit={event => void save(event)}>
        
        <div className="product-tabs" role="tablist" aria-label="Product editor sections">
          <button type="button" role="tab" aria-selected={activeTab === 'details'} className={activeTab === 'details' ? 'product-tab active' : 'product-tab'} onClick={() => setActiveTab('details')}><Package size={16}/>{t('productDetailsTab')}</button>
          <button type="button" role="tab" aria-selected={activeTab === 'content'} className={activeTab === 'content' ? 'product-tab active' : 'product-tab'} onClick={() => setActiveTab('content')}><FileText size={16}/>{t('productContentTab')}</button>
          <button type="button" role="tab" aria-selected={activeTab === 'seo'} className={activeTab === 'seo' ? 'product-tab active' : 'product-tab'} onClick={() => setActiveTab('seo')}><Search size={16}/>SEO <span className="tab-count">{seoChecks.filter(item => item.ok).length}/{seoChecks.length}</span></button>
        </div>
        {activeTab === 'details' && <div className="form-grid product-tab-panel">
          <label>{t('destinationSite')}<select required value={form.siteId} onChange={e => chooseSite(e.target.value)}>{sites.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}</select></label>
          <label>{t('productName')}<input required={activeTab === 'details'} maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>{t('sku')}<input maxLength={100} value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} /></label>
          <label>{t('regularPrice')}<input inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={form.regularPrice} onChange={e => setForm({ ...form, regularPrice: e.target.value })} placeholder="0.00" dir="ltr" /></label>
          <label>{t('salePrice')}<input inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={form.salePrice} onChange={e => setForm({ ...form, salePrice: e.target.value })} placeholder="0.00" dir="ltr" /></label>

          <div className="full-field category-picker">
            <label htmlFor="product-category-search">{t('productCategories')}</label>
            <div className="category-search-box">
              <Search size={17}/>
              <input id="product-category-search" value={categoryQuery} onChange={event => setCategoryQuery(event.target.value)}
                placeholder={t('searchProductCategories')} autoComplete="off"/>
              {categoriesLoading && <RefreshCw size={16} className="spin"/>}
            </div>
            <div className="category-create-row">
              <input value={newCategoryName} maxLength={100} onChange={event => setNewCategoryName(event.target.value)}
                placeholder={t('newCategoryName')} aria-label={t('newCategoryName')} />
              <select value={newCategoryParent} onChange={event => setNewCategoryParent(event.target.value)} aria-label={t('parentCategory')}>
                <option value="0">{t('noParentCategory')}</option>
                {allCategories.map(category => <option key={category.id} value={category.id}>{'— '.repeat(categoryDepths.get(category.id) || 0)}{category.name}</option>)}
              </select>
              <button type="button" className="secondary-button" disabled={!newCategoryName.trim() || creatingCategory}
                onClick={() => void createCategory()}>{creatingCategory ? t('creatingCategory') : t('createCategory')}</button>
            </div>
            {selectedCategories.length > 0 && <div className="selected-categories">
              {selectedCategories.map(category => <span className="category-chip" key={category.id}><Tag size={13}/>{category.name}
                <button type="button" aria-label={t('removeCategory')} onClick={() => toggleCategory(category)}><X size={13}/></button></span>)}
            </div>}
            {categoryError && <p className="category-hint error-text">{categoryError}</p>}
            {!categoryError && <p className="category-hint">{t('categorySearchHint')}</p>}
            {categoryResults.length > 0 && <div className="category-results" role="listbox" aria-label={t('productCategories')}>
              {categoryResults.map(category => {
                const selected = selectedCategories.some(item => item.id === category.id)
                return <button type="button" role="option" aria-selected={selected} key={category.id}
                  className={selected ? 'category-option selected' : 'category-option'} onClick={() => toggleCategory(category)}>
                  <span style={{ paddingInlineStart: (categoryDepths.get(category.id) || 0) * 14 }}>{category.name}</span><small>{category.count}</small>{selected && <span className="category-check">✓</span>}
                </button>
              })}
            </div>}
            {!categoriesLoading && !categoryError && categoryQuery.trim() && categoryResults.length === 0 &&
              <p className="category-hint">{t('noCategoriesFound')}</p>}
          </div>

          
          <label className="full-field">{t('productTagsLabel')}<input value={form.productTags} maxLength={1000} onChange={event => setForm(current => ({...current, productTags:event.target.value}))} placeholder={t('productTagsPlaceholder')}/><small className="field-hint">{t('productTagsHelp')}</small></label>
        </div>}
        {activeTab === 'seo' && <div className="product-tab-panel seo-workspace">
          <div className="seo-plugin-select"><label>{t('seoPluginLabel')}<select value={form.seoPlugin} onChange={event => setForm(current => ({...current, seoPlugin:event.target.value as FormState['seoPlugin']}))}><option value="both">{t('seoPluginBoth')}</option><option value="yoast">Yoast SEO</option><option value="rank_math">Rank Math</option><option value="none">{t('seoPluginNone')}</option></select></label><small>{t('seoPluginHelp')}</small></div>
          <section className="full-field seo-panel" aria-labelledby="product-seo-heading">
            <div className="seo-panel-heading"><div><span className="seo-eyebrow">SEO</span><h4 id="product-seo-heading">{t('productSeo')}</h4><p>{t('productSeoHint')}</p></div><span className="seo-score">{form.seoTitle.length}/60 · {form.seoDescription.length}/160</span></div>
            <div className="seo-fields">
              <label>{t('seoTitle')}<input maxLength={200} value={form.seoTitle} onChange={e => setForm(current => ({ ...current, seoTitle: e.target.value }))} placeholder={form.name || t('seoTitlePlaceholder')}/><small>{t('seoTitleHelp')}</small></label>
              <label>{t('seoDescription')}<textarea rows={3} maxLength={320} value={form.seoDescription} onChange={e => setForm(current => ({ ...current, seoDescription: e.target.value }))} placeholder={t('seoDescriptionPlaceholder')}/><small>{t('seoDescriptionHelp')}</small></label>
              <label>{t('focusKeyword')}<input maxLength={100} value={form.focusKeyword} onChange={e => setForm(current => ({ ...current, focusKeyword: e.target.value }))} placeholder={t('focusKeywordPlaceholder')}/></label>
              <label>{t('productSlug')}<input maxLength={200} dir="ltr" value={form.productSlug} onChange={e => setForm(current => ({ ...current, productSlug: e.target.value }))} placeholder={t('productSlugPlaceholder')}/><small>{t('productSlugHelp')}</small></label>
            </div>
            <div className="seo-preview" dir="ltr"><strong>{form.seoTitle || form.name || 'Product title'}</strong><span>{form.productSlug || 'product-url'}</span><p>{form.seoDescription || 'Search description preview will appear here.'}</p></div>
            <p className="seo-footnote">{t('seoCompatibilityNote')}</p>
          </section>

          
          <div className="seo-checklist"><div className="seo-checklist-heading"><strong>{t('seoSmartCheckTitle')}</strong><span>{t('seoSmartCheckHint')}</span></div>{seoChecks.map((item,index) => <div className={item.ok ? 'seo-check ok' : 'seo-check'} key={index}><span>{item.ok ? '✓' : '○'}</span>{item.label}</div>)}</div>
          <div className="seo-help-links"><strong>{t('seoRestGuideTitle')}</strong><p>{t('seoRestGuideIntro')}</p>
            <a href="https://woocommerce.github.io/woocommerce-rest-api-docs/#products" target="_blank" rel="noreferrer">{t('wooRestDocs')}</a>
            <a href="https://developer.yoast.com/customization/apis/post-meta-rest-api/" target="_blank" rel="noreferrer">{t('yoastRestDocs')}</a>
            <a href="https://yoast.com/help/how-to-disable-or-enable-the-rest-api-endpoint-in-yoast-seo/" target="_blank" rel="noreferrer">{t('yoastRestSetup')}</a>
            <a href="https://rankmath.com/kb/general-settings/" target="_blank" rel="noreferrer">{t('rankMathRestSetup')}</a>
            <a href="https://rankmath.com/kb/titles-and-meta/" target="_blank" rel="noreferrer">{t('rankMathProductSeoSetup')}</a>
            <small>{t('seoRestImportant')}</small>
          </div>
        </div>}
        {activeTab === 'content' && <div className="form-grid product-tab-panel"><div className="full-field featured-image-picker">
            <span className="editor-label">{t('featuredProductImage')}</span>
            <button type="button" className="secondary-button" disabled={imageUploading} onClick={async () => { const url = await uploadImage(true); if (url) setForm(current => ({ ...current, imageUrl: url })) }}>{imageUploading ? t('imageUploading') : t('chooseProductImage')}</button>
            {form.imageUrl && <div className="featured-image-preview">
              {(imagePreviewSrc || form.imageUrl.startsWith('https://')) ? <button type="button" className="featured-image-open" onClick={() => setImagePreviewOpen(true)} aria-label={t('openImagePreview')}><img src={imagePreviewSrc || form.imageUrl} alt={t('featuredProductImage')} /><span>{t('clickToEnlarge')}</span></button> : <span>{t('imageSavedOffline')}</span>}
              <div className="featured-image-actions">
                {imageStats && <div className="image-size-summary"><span>{t('originalImageSize')}: <strong>{formatBytes(imageStats.originalBytes)}</strong></span><span>{t('optimizedImageSize')}: <strong>{formatBytes(imageStats.optimizedBytes)}</strong></span><span>{t('imageSizeReduction')}: <strong>{Math.max(0, Math.round((1 - imageStats.optimizedBytes / Math.max(1, imageStats.originalBytes)) * 100))}%</strong></span></div>}
                <button type="button" className="secondary-button" onClick={() => { setForm(current => ({ ...current, imageUrl: '' })); setImageStats(null); setImagePreviewOpen(false); setImagePreviewSrc('') }}>{t('removeProductImage')}</button>
              </div>
            </div>}
          </div>
          <RichTextEditor label={t('shortDescription')} value={form.shortDescription}
            onChange={shortDescription => setForm(current => ({ ...current, shortDescription }))}
            placeholder={t('shortDescriptionPlaceholder')} onInsertImage={uploadImage}/>
          <RichTextEditor label={t('fullDescription')} value={form.description}
            onChange={description => setForm(current => ({ ...current, description }))}
            placeholder={t('fullDescriptionPlaceholder')} onInsertImage={uploadImage}/>

          <div className="full-field checkbox-row">
            <label className="check-label"><input type="checkbox" checked={form.isVirtual} onChange={e => setForm({ ...form, isVirtual: e.target.checked })}/>{t('virtualProduct')}</label>
            <label className="check-label"><input type="checkbox" checked={form.isDownloadable} onChange={e => setForm({ ...form, isDownloadable: e.target.checked })}/>{t('downloadableProduct')}</label>
          </div>
          <div className="full-field product-attachments">
            <div className="attachments-heading"><div><strong>{t('productAttachments')}</strong><small>{t('productAttachmentsHint')}</small></div>
              <button type="button" className="secondary-button" disabled={filesUploading || productFiles.length >= 30} onClick={() => void chooseProductFiles()}><Upload size={17}/>{filesUploading ? t('filesSelecting') : t('addProductFiles')}</button>
            </div>
            {productFiles.length === 0 ? <p className="attachments-empty">{t('noProductFiles')}</p> :
              <div className="attachment-list">{productFiles.map(file => <div className="attachment-row" key={file.id}>
                <span className="attachment-icon"><FileText size={18}/></span>
                <span className="attachment-info"><strong>{file.fileName}</strong><small>{formatBytes(file.size)} · {file.mimeType}</small></span>
                <button type="button" className="icon-button danger" title={t('removeProductFile')} aria-label={t('removeProductFile')} onClick={() => removeProductFile(file.id)}><Trash2 size={16}/></button>
              </div>)}</div>}
            <small className="attachments-note">{t('productAttachmentsLimit')}</small>
          </div>
        </div>}
<div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setCreating(false); setEditingId(null) }}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={saving}>{saving ? t('saving') : <><Send size={17}/>{t('saveAndPublish')}</>}</button></div>
      </form>}
    </section>}

    {!creating && <section className="panel">
      <div className="panel-heading"><div><h3>{t('productDrafts')}</h3><p>{t('draftsStoredLocally')}</p></div><button className="icon-button" onClick={() => void refresh()} title={t('refresh')}>↻</button></div>
      {loading ? <div className="loading-line">{t('loading')}</div> : products.length === 0 ?
        <div className="empty-state"><Package size={32}/><strong>{t('noProductDrafts')}</strong><p>{t('noProductDraftsHint')}</p></div> :
        <div className="site-list">{products.map(product => <div className="site-row" key={product.id}>
          <div className="site-avatar"><Package size={20}/></div><div className="site-meta"><strong>{product.name}</strong><span>{product.siteName} · {product.sku || t('noSku')}</span></div>
          <span className="platform-tag">{product.status === 'draft' ? t('draftStatus') : product.status}</span>
          <button className="icon-button" title={t('viewProduct')} aria-label={t('viewProduct')} onClick={() => setViewing(product)}><Eye size={17}/></button>
          {product.status !== 'publishing' && <button className="icon-button" title={t('editProduct')} aria-label={t('editProduct')} onClick={() => void edit(product)}><Pencil size={17}/></button>}
          {(product.status === 'draft' || product.status === 'needs_attention') && <button className="icon-button" title={t('publishProduct')} aria-label={t('publishProduct')} onClick={() => void enqueue(product)}><Send size={17}/></button>}
          {product.status === 'draft' && <button className="icon-button danger" title={t('deleteDraft')} onClick={() => void remove(product)}><Trash2 size={17}/></button>}
        </div>)}</div>}
    </section>}
    {imagePreviewOpen && (imagePreviewSrc || form.imageUrl.startsWith('https://')) && <div className="modal-backdrop image-preview-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setImagePreviewOpen(false) }}>
      <section className="image-preview-modal" role="dialog" aria-modal="true" aria-labelledby="image-preview-title">
        <div className="panel-heading"><div><span className="eyebrow">{t('featuredProductImage')}</span><h3 id="image-preview-title">{t('imagePreviewTitle')}</h3></div><button type="button" className="icon-button" onClick={() => setImagePreviewOpen(false)} aria-label={t('close')}><X size={18}/></button></div>
        <img className="image-preview-full" src={imagePreviewSrc || form.imageUrl} alt={t('featuredProductImage')} />
        {imageStats && <div className="image-preview-stats"><div><span>{t('originalImageSize')}</span><strong>{formatBytes(imageStats.originalBytes)}</strong></div><div><span>{t('optimizedImageSize')}</span><strong>{formatBytes(imageStats.optimizedBytes)}</strong></div><div><span>{t('imageSizeReduction')}</span><strong>{Math.max(0, Math.round((1 - imageStats.optimizedBytes / Math.max(1, imageStats.originalBytes)) * 100))}%</strong></div></div>}
      </section>
    </div>}
    {credentialRepair && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !credentialRepairBusy) setCredentialRepair(false) }}>
      <section className="site-detail-modal credential-repair-modal" role="dialog" aria-modal="true" aria-labelledby="product-credential-title">
        <div className="panel-heading"><div><span className="eyebrow">{t('siteCredentialsRequired')}</span><h3 id="product-credential-title">{sites.find(site => site.id === form.siteId)?.name}</h3></div><button className="icon-button" disabled={credentialRepairBusy} onClick={() => { setCredentialRepair(false); setCredentialValues({ username: '', password: '', consumerKey: '', consumerSecret: '' }) }}><X size={18}/></button></div>
        <div className="wizard-review-icon"><KeyRound size={26}/></div>
        <p className="credential-repair-intro">{t('credentialRepairHint')}</p>
        {credentialRepairError && <div className="notice error">{credentialRepairError}</div>}
        <form onSubmit={event => void saveRepairedCredentials(event)}>
          <div className="form-grid">
            <label>{t('wpUsername')}<input required value={credentialValues.username} onChange={event => setCredentialValues(value => ({ ...value, username: event.target.value }))} autoComplete="username"/></label>
            <label>{t('applicationPassword')}<input required type="password" value={credentialValues.password} onChange={event => setCredentialValues(value => ({ ...value, password: event.target.value }))} autoComplete="new-password"/></label>
            {sites.find(site => site.id === form.siteId)?.platform === 'woocommerce' && <>
              <label>{t('consumerKey')}<input required value={credentialValues.consumerKey} onChange={event => setCredentialValues(value => ({ ...value, consumerKey: event.target.value }))} dir="ltr" autoComplete="off"/></label>
              <label>{t('consumerSecret')}<input required type="password" value={credentialValues.consumerSecret} onChange={event => setCredentialValues(value => ({ ...value, consumerSecret: event.target.value }))} dir="ltr" autoComplete="new-password"/></label>
            </>}
          </div>
          <div className="helper-note"><ShieldCheck size={17}/><span>{t('credentialRepairSecurity')}</span></div>
          <div className="form-actions"><button type="button" className="secondary-button" disabled={credentialRepairBusy} onClick={() => { setCredentialRepair(false); setCredentialValues({ username: '', password: '', consumerKey: '', consumerSecret: '' }) }}>{t('cancel')}</button><button type="submit" className="primary-button" disabled={credentialRepairBusy}>{credentialRepairBusy ? t('testing') : t('verifySaveAndResume')}</button></div>
        </form>
      </section>
    </div>}
    {viewing && <section className="panel form-panel">
      <div className="panel-heading"><div><h3>{viewing.name}</h3><p>{viewing.siteName} · {viewing.sku || t('noSku')}</p></div><button className="icon-button" onClick={() => setViewing(null)} title={t('close')}><X size={18}/></button></div>
      <div className="form-grid">
        <label>{t('regularPrice')}<input readOnly value={viewing.regularPrice || '—'} /></label>
        <label>{t('salePrice')}<input readOnly value={viewing.salePrice || '—'} /></label>
        <label>{t('productStatus')}<input readOnly value={viewing.status} /></label>
        <label>{t('productCategories')}<input readOnly value={(viewing.categoryIds || []).join(', ') || '—'} /></label>
        <div className="full-field"><strong>{t('shortDescription')}</strong><div className="product-readonly-content">{viewing.shortDescription || '—'}</div></div>
        <div className="full-field"><strong>{t('fullDescription')}</strong><div className="product-readonly-content">{viewing.description || '—'}</div></div>
        <div className="full-field"><strong>{t('featuredProductImage')}</strong><div className="product-readonly-content">{viewing.imageUrl || '—'}</div></div>
      </div>
      <div className="form-actions"><button className="secondary-button" onClick={() => setViewing(null)}>{t('close')}</button><button className="primary-button" onClick={() => void edit(viewing)}><Pencil size={17}/>{t('editProduct')}</button></div>
    </section>}
  </section>
}
