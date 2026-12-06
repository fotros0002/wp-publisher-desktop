import { useEffect, useMemo, useState } from 'react';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Preferences } from '@capacitor/preferences';
import { Activity, ArrowDownToLine, BookOpen, Boxes, CirclePlus, Cloud, Globe, Home, LoaderCircle, LogOut, Package, RefreshCw, Save, Send, Settings, ShieldCheck, Wifi, WifiOff } from 'lucide-react';

type Site = { id: string; name: string; url: string; username: string; password: string; kind: 'woocommerce' | 'wordpress' };
type Product = { id: number; name: string; status: string; price?: string; sku?: string };
type Draft = { id: string; title: string; content: string; createdAt: number; siteId: string };
const SITES_KEY = 'wp-publisher-sites-v1';
const DRAFTS_KEY = 'wp-publisher-drafts-v1';

async function readSecure<T>(key: string, fallback: T): Promise<T> {
  try { const raw = await SecureStorage.get({ key }); return raw ? JSON.parse(raw) as T : fallback; }
  catch { const { value } = await Preferences.get({ key }); return value ? JSON.parse(value) as T : fallback; }
}
async function writeSecure(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  try { await SecureStorage.set({ key, value: raw }); }
  catch { await Preferences.set({ key, value: raw }); }
}
const normalizeUrl = (s: string) => s.trim().replace(/\/+$/, '');
const authHeader = (site: Site) => 'Basic ' + btoa(unescape(encodeURIComponent(site.username + ':' + site.password)));

export default function App() {
  const [sites, setSites] = useState<Site[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [active, setActive] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [tab, setTab] = useState<'home'|'sites'|'products'|'drafts'>('home');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [form, setForm] = useState({ name: '', url: 'https://', username: '', password: '', kind: 'woocommerce' as Site['kind'] });
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const current = sites.find(s => s.id === active);
  const publishedCount = useMemo(() => products.length, [products]);

  useEffect(() => {
    void (async () => {
      const [savedSites, savedDrafts] = await Promise.all([readSecure<Site[]>(SITES_KEY, []), readSecure<Draft[]>(DRAFTS_KEY, [])]);
      setSites(savedSites); setDrafts(savedDrafts); if (savedSites[0]) setActive(savedSites[0].id);
    })();
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  const saveSites = async (next: Site[]) => { setSites(next); await writeSecure(SITES_KEY, next); };
  const saveDrafts = async (next: Draft[]) => { setDrafts(next); await writeSecure(DRAFTS_KEY, next); };
  const addSite = async () => {
    if (!form.name.trim() || !form.url.startsWith('https://') || !form.username.trim() || !form.password.trim()) { setNotice('نام، نشانی HTTPS، نام کاربری و رمز عبور را کامل کنید.'); return; }
    const site: Site = { ...form, id: crypto.randomUUID(), name: form.name.trim(), url: normalizeUrl(form.url) };
    const next = [...sites, site]; await saveSites(next); setActive(site.id); setForm({ name:'', url:'https://', username:'', password:'', kind:'woocommerce' }); setNotice('سایت با موفقیت روی دستگاه ذخیره شد.');
  };
  const loadProducts = async () => {
    if (!current) { setNotice('ابتدا یک سایت انتخاب کنید.'); return; }
    if (!online) { setNotice('برای دریافت محصولات باید اینترنت وصل باشد. پیش‌نویس‌های محلی در دسترس‌اند.'); return; }
    setLoading(true); setNotice('');
    try {
      const endpoint = current.kind === 'woocommerce' ? '/wp-json/wc/v3/products?per_page=50' : '/wp-json/wp/v2/posts?per_page=50';
      const response = await fetch(current.url + endpoint, { headers: { Authorization: authHeader(current) } });
      if (!response.ok) throw new Error(response.status === 401 ? 'احراز هویت ناموفق بود؛ اطلاعات REST API را بررسی کنید.' : 'پاسخ سایت ناموفق بود: ' + response.status);
      const data = await response.json();
      setProducts(data.map((p: any) => ({ id:p.id, name:p.name ?? p.title?.rendered ?? 'بدون عنوان', status:p.status, price:p.price, sku:p.sku })));
      setNotice('اطلاعات سایت دریافت شد.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'ارتباط با سایت برقرار نشد.'); }
    finally { setLoading(false); }
  };
  const addDraft = async () => {
    if (!draftTitle.trim() || !draftBody.trim()) { setNotice('عنوان و متن پیش‌نویس را وارد کنید.'); return; }
    const next = [{ id:crypto.randomUUID(), title:draftTitle.trim(), content:draftBody.trim(), createdAt:Date.now(), siteId:active }, ...drafts];
    await saveDrafts(next); setDraftTitle(''); setDraftBody(''); setNotice('پیش‌نویس فقط روی همین گوشی ذخیره شد.');
  };
  const publishDraft = async (draft: Draft) => {
    const site = sites.find(s => s.id === draft.siteId) ?? current;
    if (!site || !online) { setNotice('برای انتشار، سایت مقصد و اتصال اینترنت لازم است.'); return; }
    setLoading(true);
    try {
      const endpoint = site.kind === 'woocommerce' ? '/wp-json/wp/v2/posts' : '/wp-json/wp/v2/posts';
      const response = await fetch(site.url + endpoint, { method:'POST', headers:{ Authorization:authHeader(site), 'Content-Type':'application/json' }, body:JSON.stringify({ title:draft.title, content:draft.content, status:'draft' }) });
      if (!response.ok) throw new Error('ارسال ناموفق بود: ' + response.status);
      await saveDrafts(drafts.filter(d => d.id !== draft.id)); setNotice('مطلب به‌صورت پیش‌نویس در وردپرس ایجاد شد.');
    } catch(e) { setNotice(e instanceof Error ? e.message : 'خطا در ارسال مطلب.'); }
    finally { setLoading(false); }
  };

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Send size={21}/></div><div><b>WP Publisher</b><small>نسخه مستقل اندروید</small></div></div><span className={online?'connection online':'connection'}>{online?<Wifi size={15}/>:<WifiOff size={15}/>} {online?'متصل':'آفلاین'}</span></header>
    <main>
      {tab==='home' && <><section className="welcome"><span className="eyebrow">فضای کاری شخصی شما</span><h1>انتشار محتوا،<br/>همیشه همراه شما</h1><p>سایت‌ها و پیش‌نویس‌ها روی گوشی نگهداری می‌شوند؛ حتی وقتی اینترنت ندارید.</p><div className="welcome-actions"><button className="primary" onClick={()=>setTab('sites')}><CirclePlus size={17}/> افزودن سایت</button><button className="secondary" onClick={()=>setTab('drafts')}><BookOpen size={17}/> پیش‌نویس جدید</button></div></section>
        <section className="stats"><div><Globe/><b>{sites.length}</b><small>سایت ثبت‌شده</small></div><div><BookOpen/><b>{drafts.length}</b><small>پیش‌نویس محلی</small></div><div><Package/><b>{publishedCount}</b><small>مورد دریافت‌شده</small></div></section>
        <section className="panel"><div className="panel-head"><h2>سایت فعال</h2><button className="icon-btn" onClick={loadProducts} disabled={loading}><RefreshCw size={17}/></button></div>{current?<><b>{current.name}</b><small className="muted">{current.url}</small><button className="wide-btn" onClick={()=>setTab('products')}>مشاهده محصولات و محتوا</button></>:<p className="muted">هنوز سایتی اضافه نشده است.</p>}</section>
        <section className="security-note"><ShieldCheck/><div><b>حفاظت از اطلاعات</b><p>اطلاعات اتصال با فضای امن اندروید ذخیره می‌شود و به رایانه دیگری وابسته نیست.</p></div></section></>}
      {tab==='sites' && <section className="panel page-panel"><h1>مدیریت سایت‌ها</h1><p className="muted">اطلاعات اتصال در حافظه امن دستگاه نگهداری می‌شود.</p><div className="field"><label>نام نمایشی سایت</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="فروشگاه من"/></div><div className="field"><label>نشانی کامل سایت (HTTPS)</label><input dir="ltr" value={form.url} onChange={e=>setForm({...form,url:e.target.value})}/></div><div className="field"><label>نام کاربری وردپرس</label><input autoCapitalize="none" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder="نام کاربری"/></div><div className="field"><label>رمز برنامه یا کلید REST API</label><input dir="ltr" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Application Password / API key"/></div><div className="field"><label>نوع اتصال</label><select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as Site['kind']})}><option value="woocommerce">WooCommerce</option><option value="wordpress">WordPress</option></select></div><button className="primary full" onClick={addSite}><Save size={17}/> ذخیره امن سایت</button><div className="site-list">{sites.map(s=><div className={'site-row '+(active===s.id?'selected':'')} key={s.id}><button className="site-select" onClick={()=>{setActive(s.id);setNotice('سایت فعال تغییر کرد.')}}><Globe/><span><b>{s.name}</b><small dir="ltr">{s.url}</small></span></button><button className="delete-btn" onClick={()=>void saveSites(sites.filter(x=>x.id!==s.id))}>حذف</button></div>)}</div></section>}
      {tab==='products' && <section className="panel page-panel"><div className="panel-head"><div><h1>محصولات و محتوا</h1><small className="muted">{current?.name ?? 'سایتی انتخاب نشده'}</small></div><button className="icon-btn" onClick={loadProducts} disabled={loading}>{loading?<LoaderCircle className="spin"/>:<RefreshCw/>}</button></div><button className="wide-btn" onClick={loadProducts}><Cloud size={17}/> دریافت اطلاعات از سایت</button>{products.map(p=><article className="product-row" key={p.id}><div><b>{p.name}</b><small>شناسه: {p.id} · {p.status}</small></div>{p.price&&<strong>{p.price}</strong>}</article>)}{!products.length&&<p className="empty">برای دریافت اطلاعات، دکمه بالا را بزنید.</p>}</section>}
      {tab==='drafts' && <section className="panel page-panel"><h1>پیش‌نویس‌های محلی</h1><p className="muted">این مطالب حتی بدون اینترنت روی گوشی باقی می‌مانند.</p><div className="field"><label>عنوان مطلب</label><input value={draftTitle} onChange={e=>setDraftTitle(e.target.value)} placeholder="عنوان مطلب"/></div><div className="field"><label>متن مطلب</label><textarea rows={5} value={draftBody} onChange={e=>setDraftBody(e.target.value)} placeholder="متن پیش‌نویس را بنویسید..."/></div><button className="primary full" onClick={addDraft}><Save size={17}/> ذخیره پیش‌نویس</button><div className="draft-list">{drafts.map(d=><article className="draft-card" key={d.id}><b>{d.title}</b><p>{d.content}</p><small>{new Date(d.createdAt).toLocaleString('fa-IR')}</small><button className="wide-btn" onClick={()=>publishDraft(d)} disabled={loading}><ArrowDownToLine size={16}/> ارسال به وردپرس به‌صورت پیش‌نویس</button></article>)}</div>{!drafts.length&&<p className="empty">هنوز پیش‌نویسی ذخیره نشده است.</p>}</section>}
    </main>
    {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    <nav className="bottom-nav"><button className={tab==='home'?'active':''} onClick={()=>setTab('home')}><Home/><small>خانه</small></button><button className={tab==='sites'?'active':''} onClick={()=>setTab('sites')}><Globe/><small>سایت‌ها</small></button><button className={tab==='products'?'active':''} onClick={()=>setTab('products')}><Boxes/><small>محصولات</small></button><button className={tab==='drafts'?'active':''} onClick={()=>setTab('drafts')}><BookOpen/><small>پیش‌نویس‌ها</small></button></nav>
  </div>;
}