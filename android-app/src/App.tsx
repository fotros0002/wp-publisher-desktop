import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import {
  Activity, ArrowLeft, BookOpen, Boxes, Check, ChevronDown, CirclePlus, CloudUpload, FileDown, FileUp,
  Globe, HeartPulse, Home, ImagePlus, Languages, LoaderCircle, Package, Pencil, Plus, RefreshCw,
  Save, Search, Send, Settings, ShieldCheck, Tags, Trash2, Wifi, WifiOff, X
} from 'lucide-react';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  api, categoriesPath, createTaxonomy, decryptBackup, downloadBlob, encryptedBackup, exportLocalFile, restoreLocalFile, loadDrafts,
  loadHealth, loadQueue, loadSites, listCategories, listProducts, listTags, normalizeUrl, postsPath,
  productsPath, saveDrafts, saveProduct, saveQueue, saveSites, saveHealth, testSite, uploadMedia, uploadProductImage, saveLocalFile, readLocalFile, deleteLocalFile,
  type HealthSample, type LocalDraft, type Product, type QueueJob, type Site, type Taxonomy
} from './services';
import './style.css';

type Tab = 'home'|'sites'|'products'|'editor'|'drafts'|'queue'|'health'|'settings';
type ProductForm = {
  id?: number; name:string; type:string; status:string; regular_price:string; sale_price:string;
  sku:string; description:string; short_description:string; virtual:boolean; downloadable:boolean;
  categories:number[]; tags:number[]; images:Array<{id:number;src:string}>;
  seoTitle:string; seoDescription:string; focusKeyword:string; slug:string;
};
const emptyProduct = ():ProductForm => ({name:'',type:'simple',status:'draft',regular_price:'',sale_price:'',sku:'',description:'',short_description:'',virtual:false,downloadable:false,categories:[],tags:[],images:[],seoTitle:'',seoDescription:'',focusKeyword:'',slug:''});
const id = () => crypto.randomUUID();
let uiLanguage:'fa'|'en'='fa';
const txt = (fa:string,en:string,language: 'fa'|'en'=uiLanguage) => language==='fa'?fa:en;
const getMeta = (p:Product,key:string) => String(p.meta_data?.find(x=>x.key===key)?.value ?? '');

export default function App() {
  const [lang,setLang]=useState<'fa'|'en'>('fa');
  uiLanguage=lang;
  const [tab,setTab]=useState<Tab>('home');
  const [sites,setSites]=useState<Site[]>([]);
  const [active,setActive]=useState('');
  const [products,setProducts]=useState<Product[]>([]);
  const [categories,setCategories]=useState<Taxonomy[]>([]);
  const [tags,setTags]=useState<Taxonomy[]>([]);
  const [drafts,setDrafts]=useState<LocalDraft[]>([]);
  const [queue,setQueue]=useState<QueueJob[]>([]);
  const [health,setHealth]=useState<HealthSample[]>([]);
  const healthRef=useRef<HealthSample[]>([]);
  const [online,setOnline]=useState(navigator.onLine);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [editing,setEditing]=useState<ProductForm>(emptyProduct());
  const [siteForm,setSiteForm]=useState<Partial<Site>>({platform:'woocommerce',url:'https://'});
  const [editingSite,setEditingSite]=useState('');
  const [newCategory,setNewCategory]=useState('');
  const [parentCategory,setParentCategory]=useState(0);
  const [newTag,setNewTag]=useState('');
  const [postTitle,setPostTitle]=useState('');
  const [postBody,setPostBody]=useState('');
  const [backupPassword,setBackupPassword]=useState('');
  const [importFile,setImportFile]=useState<File|null>(null);
  const [selectedFiles,setSelectedFiles]=useState<File[]>([]);
  const [attachmentFiles,setAttachmentFiles]=useState<File[]>([]);
  const current=sites.find(s=>s.id===active);
  const filtered=useMemo(()=>products.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(search.toLowerCase())),[products,search]);
  const msg=useCallback((s:string)=>setNotice(s),[]);

  useEffect(()=>{
    let mounted=true;
    void (async()=>{
      try {
        const [s,d,q,h]=await Promise.all([loadSites(),Promise.resolve(loadDrafts()),Promise.resolve(loadQueue()),Promise.resolve(loadHealth())]);
        if(!mounted)return; setSites(s);setDrafts(d);setQueue(q);healthRef.current=h;setHealth(h);if(s[0])setActive(s[0].id);
      } catch { if(mounted)msg('بارگذاری اطلاعات محلی ناموفق بود.'); }
    })();
    const update=()=>setOnline(navigator.onLine);
    window.addEventListener('online',update);window.addEventListener('offline',update);
    return()=>{mounted=false;window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[msg]);

  const persistSites=async(next:Site[])=>{setSites(next);await saveSites(next);};
  const persistDrafts=(next:LocalDraft[])=>{setDrafts(next);saveDrafts(next);};
  const persistQueue=(next:QueueJob[])=>{setQueue(next);saveQueue(next);};
  const addHealth=(sample:HealthSample)=>{const next=[sample,...healthRef.current].slice(0,500);healthRef.current=next;setHealth(next);saveHealth(next);};

  const refreshRemote=async()=>{
    if(!current)return msg('ابتدا یک سایت انتخاب کنید.');
    if(!online)return msg('برای دریافت اطلاعات سایت به اینترنت نیاز است.');
    setBusy(true);
    try {
      if(current.platform==='woocommerce'){
        const [p,c,t]=await Promise.all([listProducts(current),listCategories(current),listTags(current)]);
        setProducts(p);setCategories(c);setTags(t);
      } else {
        const posts=await api<any[]>(current,postsPath+'?per_page=50&orderby=modified&order=desc');
        setProducts(posts.map(p=>({id:p.id,name:p.title?.rendered||'',type:'post',status:p.status,regular_price:'',sale_price:'',price:'',sku:'',description:p.content?.rendered||'',short_description:p.excerpt?.rendered||'',virtual:false,downloadable:false,categories:[],tags:[],images:[]} as Product)));
      }
      msg('اطلاعات سایت به‌روز شد.');
    } catch(e){msg(e instanceof Error?e.message:'دریافت اطلاعات ناموفق بود.');}
    finally{setBusy(false);}
  };

  const saveSite=async()=>{
    const f=siteForm;
    if(!f.name?.trim()||!f.url||!f.url.startsWith('https://'))return msg('نام سایت و نشانی HTTPS را کامل کنید.');
    if(f.platform==='woocommerce'&&(!f.consumerKey||!f.consumerSecret))return msg('Consumer Key و Consumer Secret ووکامرس را وارد کنید.');
    if(f.platform==='wordpress'&&(!f.username||!f.password))return msg('نام کاربری و Application Password وردپرس را وارد کنید.');
    const site={id:editingSite||id(),name:f.name.trim(),url:normalizeUrl(f.url),platform:f.platform||'woocommerce',username:f.username||'',password:f.password||'',consumerKey:f.consumerKey||'',consumerSecret:f.consumerSecret||''} as Site;
    setBusy(true);
    try{
      const check=await testSite(site);addHealth({siteId:site.id,at:Date.now(),...check});
      if(!check.ok)throw new Error('اتصال تأیید نشد: '+check.message);
      await persistSites(editingSite?sites.map(s=>s.id===editingSite?site:s):[...sites,site]);
      setActive(site.id);setEditingSite('');setSiteForm({platform:'woocommerce',url:'https://'});setTab('sites');msg('سایت با موفقیت تأیید و در فضای امن دستگاه ذخیره شد.');
    }catch(e){msg(e instanceof Error?e.message:'اتصال ناموفق بود.');}
    finally{setBusy(false);}
  };
  const editSite=(s:Site)=>{setEditingSite(s.id);setSiteForm({...s});setTab('sites');};
  const removeSite=async(s:Site)=>{if(!confirm('این سایت و صف مرتبط با آن حذف شود؟'))return;await persistSites(sites.filter(x=>x.id!==s.id));persistQueue(queue.filter(x=>x.siteId!==s.id));persistDrafts(drafts.filter(x=>x.siteId!==s.id));if(active===s.id)setActive(sites.find(x=>x.id!==s.id)?.id||'');msg('سایت حذف شد.');};

  const startEdit=(p?:Product)=>{
    if(!p){setEditing(emptyProduct());setSelectedFiles([]);setTab('editor');return;}
    setEditing({id:p.id,name:p.name,type:p.type||'simple',status:p.status,regular_price:p.regular_price||'',sale_price:p.sale_price||'',sku:p.sku||'',description:p.description||'',short_description:p.short_description||'',virtual:!!p.virtual,downloadable:!!p.downloadable,categories:p.categories?.map(x=>x.id)||[],tags:p.tags?.map(x=>x.id)||[],images:p.images?.map(x=>({id:x.id,src:x.src}))||[],seoTitle:getMeta(p,'_yoast_wpseo_title')||getMeta(p,'rank_math_title'),seoDescription:getMeta(p,'_yoast_wpseo_metadesc')||getMeta(p,'rank_math_description'),focusKeyword:getMeta(p,'_yoast_wpseo_focuskw')||getMeta(p,'rank_math_focus_keyword'),slug:(p as any).slug||''});setSelectedFiles([]);setTab('editor');
  };
  const updateForm=(k:keyof ProductForm,v:any)=>setEditing(prev=>({...prev,[k]:v}));
  const queueProduct=async()=>{
    if(!current)return msg('ابتدا سایت مقصد را انتخاب کنید.');
    if(!editing.name.trim())return msg('عنوان محصول الزامی است.');
    const payload:any={name:editing.name,type:editing.type,status:editing.status,regular_price:editing.regular_price,sale_price:editing.sale_price,sku:editing.sku,description:editing.description,short_description:editing.short_description,virtual:editing.virtual,downloadable:editing.downloadable,categories:editing.categories.map(id=>({id})),tags:editing.tags.map(id=>({id})),images:editing.images.map(x=>({id:x.id})),slug:editing.slug,meta_data:[{key:'_yoast_wpseo_title',value:editing.seoTitle},{key:'_yoast_wpseo_metadesc',value:editing.seoDescription},{key:'_yoast_wpseo_focuskw',value:editing.focusKeyword},{key:'rank_math_title',value:editing.seoTitle},{key:'rank_math_description',value:editing.seoDescription},{key:'rank_math_focus_keyword',value:editing.focusKeyword}]};
    const localImageKeys=await Promise.all(selectedFiles.map(saveLocalFile));
    const localAttachmentKeys=await Promise.all(attachmentFiles.map(saveLocalFile));
    const jobPayload={...payload,existingId:editing.id,__localImageKeys:localImageKeys,__localAttachmentKeys:localAttachmentKeys};
    const draft:LocalDraft={id:id(),siteId:current.id,type:'product',title:editing.name,content:editing.description,payload:jobPayload,createdAt:Date.now(),updatedAt:Date.now()};
    if(!online){persistDrafts([draft,...drafts]);const job:QueueJob={id:id(),siteId:current.id,type:'product',payload:jobPayload,title:editing.name,createdAt:Date.now(),attempts:0};persistQueue([job,...queue]);setTab('queue');return msg('محصول و فایل‌های رسانه‌ای آن به‌صورت محلی ذخیره و در صف انتشار ثبت شدند.');}
    setBusy(true);
    try{
      for(const key of localImageKeys){const file=await readLocalFile(key);if(file){const uploaded=await uploadProductImage(current,file,editing.name);payload.images.push({id:uploaded.id});}}
      if(localAttachmentKeys.length){const downloads=[] as Array<{name:string;file:string}>;for(const key of localAttachmentKeys){const file=await readLocalFile(key);if(file){const uploaded=await uploadMedia(current,file);downloads.push({name:file.name,file:uploaded.source_url});}}payload.downloads=downloads;}
      await saveProduct(current,payload,editing.id);
      await Promise.all([...localImageKeys,...localAttachmentKeys].map(deleteLocalFile));
      msg(editing.id?'محصول به‌روزرسانی شد.':'محصول ایجاد شد.');setTab('products');await refreshRemote();
    }catch(e){const job:QueueJob={id:id(),siteId:current.id,type:'product',payload:jobPayload,title:editing.name,createdAt:Date.now(),attempts:0,lastError:e instanceof Error?e.message:'خطا'};persistQueue([job,...queue]);msg('ارتباط با سایت برقرار نشد؛ محصول و فایل‌های رسانه‌ای برای تلاش مجدد در صف باقی ماندند.');setTab('queue');}
    finally{setBusy(false);}
  };

  const createPostDraft=()=>{
    if(!current)return msg('ابتدا سایت مقصد را انتخاب کنید.');
    if(!postTitle.trim()||!postBody.trim())return msg('عنوان و متن مطلب را وارد کنید.');
    const draft:LocalDraft={id:id(),siteId:current.id,type:'post',title:postTitle.trim(),content:postBody,payload:{title:postTitle,content:postBody,status:'draft'},createdAt:Date.now(),updatedAt:Date.now()};
    persistDrafts([draft,...drafts]);setPostTitle('');setPostBody('');msg('پیش‌نویس به‌صورت محلی ذخیره شد.');
  };
  const enqueueDraft=(d:LocalDraft)=>{
    const job:QueueJob={id:id(),siteId:d.siteId,type:d.type,payload:d.payload||{title:d.title,content:d.content,status:'draft'},title:d.title,createdAt:Date.now(),attempts:0};
    persistQueue([job,...queue]);persistDrafts(drafts.filter(x=>x.id!==d.id));msg('به صف انتشار اضافه شد.');
  };
  const processQueue=async()=>{
    if(!online)return msg('برای ارسال صف، اتصال اینترنت لازم است.');
    if(!queue.length)return msg('صف انتشار خالی است.');
    setBusy(true);try{const perm=await LocalNotifications.checkPermissions();if(perm.display==='prompt')await LocalNotifications.requestPermissions();}catch{}let pending=[...queue];let sent=0;
    for(const job of [...pending]){
      const site=sites.find(s=>s.id===job.siteId);if(!site)continue;
      try{
        const payload={...job.payload};const existingId=Number(payload.existingId||0);delete payload.existingId;
        const imageKeys=Array.isArray(payload.__localImageKeys)?payload.__localImageKeys as string[]:[];delete payload.__localImageKeys;
        const attachmentKeys=Array.isArray(payload.__localAttachmentKeys)?payload.__localAttachmentKeys as string[]:[];delete payload.__localAttachmentKeys;
        if(job.type==='product'){
          for(const key of imageKeys){const file=await readLocalFile(key);if(file){const uploaded=await uploadProductImage(site,file,job.title);(payload.images as any[]).push({id:uploaded.id});}}
          if(attachmentKeys.length){const downloads=[] as Array<{name:string;file:string}>;for(const key of attachmentKeys){const file=await readLocalFile(key);if(file){const uploaded=await uploadMedia(site,file);downloads.push({name:file.name,file:uploaded.source_url});}}payload.downloads=downloads;}
          await api(site,productsPath+(existingId?'/'+existingId:''),{method:existingId?'PUT':'POST',body:JSON.stringify(payload)});
        } else await api(site,postsPath,{method:'POST',body:JSON.stringify(payload)});
        await Promise.all([...imageKeys,...attachmentKeys].map(deleteLocalFile));
        pending=pending.filter(x=>x.id!==job.id);sent++;
      }catch(e){pending=pending.map(x=>x.id===job.id?{...x,attempts:x.attempts+1,lastError:e instanceof Error?e.message:'خطای نامشخص'}:x);}
    }
    persistQueue(pending);setBusy(false);if(sent){try{await LocalNotifications.schedule({notifications:[{id:Math.floor(Date.now()%2147483647),title:'WP Publisher',body:String(sent)+' مورد با موفقیت ارسال شد.'}]});}catch{}}msg(`${sent} مورد ارسال شد؛ ${pending.length} مورد در صف باقی ماند.`);
    if(sent)void refreshRemote();
  };

  const addCategory=async()=>{
    if(!current||!newCategory.trim())return;
    try{const item=await createTaxonomy(current,'categories',newCategory.trim(),parentCategory);setCategories([...categories,item]);setNewCategory('');msg('دسته‌بندی ساخته شد.');}
    catch(e){msg(e instanceof Error?e.message:'ساخت دسته‌بندی ناموفق بود.');}
  };
  const addTag=async()=>{
    if(!current||!newTag.trim())return;
    try{const item=await createTaxonomy(current,'tags',newTag.trim());setTags([...tags,item]);setNewTag('');msg('برچسب ساخته شد.');}
    catch(e){msg(e instanceof Error?e.message:'ساخت برچسب ناموفق بود.');}
  };
  const runHealth=async()=>{
    if(!current)return msg('ابتدا سایت را انتخاب کنید.');
    setBusy(true);const result=await testSite(current);addHealth({siteId:current.id,at:Date.now(),...result});setBusy(false);
    msg(result.ok?`اتصال سالم است · ${result.latencyMs} ms`:'خطای اتصال: '+result.message);
  };
  const exportBackup=async()=>{
    try{const keys=Array.from(new Set(queue.flatMap(j=>[...(Array.isArray(j.payload.__localImageKeys)?j.payload.__localImageKeys as string[]:[]),...(Array.isArray(j.payload.__localAttachmentKeys)?j.payload.__localAttachmentKeys as string[]:[])])));const localMedia:Record<string,any>={};for(const key of keys){const file=await exportLocalFile(key);if(file)localMedia[key]=file;}const blob=await encryptedBackup({format:'wpp-android-backup-v1',createdAt:new Date().toISOString(),sites,drafts,queue,health,localMedia},backupPassword);downloadBlob(blob,'wp-publisher-android-backup.wppbackup');msg('پشتیبان رمزگذاری‌شده آماده شد.');}
    catch(e){msg(e instanceof Error?e.message:'ساخت پشتیبان ناموفق بود.');}
  };
  const importBackup=async()=>{
    if(!importFile||!backupPassword)return msg('فایل پشتیبان و رمز آن را انتخاب کنید.');
    try{const data=await decryptBackup(importFile,backupPassword);if(data.format!=='wpp-android-backup-v1')throw new Error('نسخه فایل پشتیبان پشتیبانی نمی‌شود.');
      for(const [key,value] of Object.entries(data.localMedia||{}))await restoreLocalFile(key,value as any);await persistSites(data.sites||[]);persistDrafts(data.drafts||[]);persistQueue(data.queue||[]);healthRef.current=data.health||[];setHealth(data.health||[]);saveHealth(data.health||[]);setActive(data.sites?.[0]?.id||'');msg('بازیابی اطلاعات با موفقیت انجام شد.');
    }catch(e){msg(e instanceof Error?e.message:'رمز اشتباه است یا فایل آسیب دیده است.');}
  };

  const syncOnReconnect=useCallback(()=>{if(navigator.onLine&&queue.length)void processQueue();},[queue,sites]);
  useEffect(()=>{window.addEventListener('online',syncOnReconnect);return()=>window.removeEventListener('online',syncOnReconnect);},[syncOnReconnect]);
  useEffect(()=>{if(online&&queue.length&&sites.length&&!busy)void processQueue();},[online,queue.length,sites.length]);
  useEffect(()=>{if(!online||!sites.length)return;let cancelled=false;const checkAll=async()=>{for(const site of sites){if(cancelled)break;const result=await testSite(site);const previous=healthRef.current.find(h=>h.siteId===site.id);addHealth({siteId:site.id,at:Date.now(),...result});if(!result.ok&&previous?.ok){try{const permission=await LocalNotifications.checkPermissions();if(permission.display==='granted')await LocalNotifications.schedule({notifications:[{id:Math.floor(Date.now()%2147483647),title:'WP Publisher · Connection alert',body:site.name+' · '+(result.message||'API unavailable')}]});}catch{}}}};void checkAll();const timer=window.setInterval(()=>void checkAll(),5*60*1000);return()=>{cancelled=true;window.clearInterval(timer);};},[online,sites]);

  const nav: Array<{id:Tab;label:string;icon:any}>=[
    {id:'home',label:txt('خانه','Home',lang),icon:Home},{id:'sites',label:txt('سایت‌ها','Sites',lang),icon:Globe},
    {id:'products',label:txt('محصولات','Products',lang),icon:Boxes},{id:'drafts',label:txt('پیش‌نویس','Drafts',lang),icon:BookOpen},
    {id:'queue',label:txt('صف انتشار','Queue',lang),icon:CloudUpload},{id:'health',label:txt('پایش','Health',lang),icon:HeartPulse},
    {id:'settings',label:txt('تنظیمات','Settings',lang),icon:Settings}
  ];
  const title=nav.find(x=>x.id===tab)?.label||'WP Publisher';
  const siteSelect=<div className="field"><label>{txt('سایت مقصد','Target site',lang)}</label><select value={active} onChange={e=>setActive(e.target.value)}><option value="">{txt('انتخاب سایت','Select a site',lang)}</option>{sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>;

  return <div className="app-shell" dir={lang==='fa'?'rtl':'ltr'}>
    <header className="topbar"><div className="brand"><div className="brand-mark"><img src="./wp-publisher-logo.svg" alt="WP Publisher"/></div><div><b>WP Publisher</b><small>{txt('نسخه مستقل اندروید','Standalone Android',lang)}</small></div></div><div className="top-actions"><span className={online?'connection online':'connection'}>{online?<Wifi size={15}/>:<WifiOff size={15}/>} {online?txt('متصل','Online',lang):txt('آفلاین','Offline',lang)}</span><button className="icon-btn" onClick={()=>setLang(lang==='fa'?'en':'fa')} title="Language"><Languages size={17}/></button></div></header>
    <main>
      {tab==='home'&&<><section className="welcome"><span className="eyebrow">{txt('فضای کاری مستقل شما','Your independent workspace',lang)}</span><h1>{txt('مدیریت و انتشار،','Manage and publish,')}<br/>{txt('همیشه همراه شما','wherever you go')}</h1><p>{txt('محصولات، مطالب و صف انتشار روی گوشی شما نگهداری می‌شوند؛ بدون وابستگی به نسخه دسکتاپ.','Products, posts and publishing queue stay on this phone. No desktop required.')}</p><div className="welcome-actions"><button className="primary" onClick={()=>{setSiteForm({platform:'woocommerce',url:'https://'});setEditingSite('');setTab('sites')}}><CirclePlus size={17}/>{txt('افزودن سایت','Add site')}</button><button className="secondary" onClick={()=>startEdit()}><Package size={17}/>{txt('محصول جدید','New product')}</button></div></section>
        <section className="stats"><div><Globe/><b>{sites.length}</b><small>{txt('سایت','Sites')}</small></div><div><CloudUpload/><b>{queue.length}</b><small>{txt('در صف','Queued')}</small></div><div><BookOpen/><b>{drafts.length}</b><small>{txt('پیش‌نویس','Drafts')}</small></div></section>
        <section className="panel"><div className="panel-head"><h2>{txt('سایت فعال','Active site')}</h2><button className="icon-btn" onClick={refreshRemote} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<RefreshCw size={17}/>}</button></div>{siteSelect}{current?<><b>{current.name}</b><small className="muted" dir="ltr">{current.url}</small><button className="wide-btn" onClick={()=>setTab('products')}>{txt('مشاهده محصولات و محتوا','View products and content')}</button></>:<p className="muted">{txt('هنوز سایتی اضافه نشده است.','No site added yet.')}</p>}</section>
        <section className="security-note"><ShieldCheck/><div><b>{txt('حفاظت از اطلاعات','Data protection')}</b><p>{txt('اعتبارنامه‌ها در فضای امن اندروید و اطلاعات کاری در حافظه خصوصی برنامه نگهداری می‌شوند.','Credentials use Android secure storage. Workspace data remains in the app sandbox.')}</p></div></section></>}
      {tab==='sites'&&<section className="panel page-panel"><h1>{txt('مدیریت سایت‌ها','Manage sites')}</h1><p className="muted">{txt('اتصال مستقل به چندین سایت وردپرس و ووکامرس','Connect multiple WordPress and WooCommerce sites independently')}</p>
        <div className="field"><label>{txt('نام نمایشی','Display name')}</label><input value={siteForm.name||''} onChange={e=>setSiteForm({...siteForm,name:e.target.value})} placeholder="My store"/></div>
        <div className="field"><label>URL (HTTPS)</label><input dir="ltr" value={siteForm.url||''} onChange={e=>setSiteForm({...siteForm,url:e.target.value})}/></div>
        <div className="field"><label>{txt('نوع اتصال','Platform')}</label><select value={siteForm.platform||'woocommerce'} onChange={e=>setSiteForm({...siteForm,platform:e.target.value as Site['platform']})}><option value="woocommerce">WooCommerce</option><option value="wordpress">WordPress</option></select></div>
        {siteForm.platform==='woocommerce'?<><div className="field"><label>Consumer Key</label><input dir="ltr" value={siteForm.consumerKey||''} onChange={e=>setSiteForm({...siteForm,consumerKey:e.target.value})}/></div><div className="field"><label>Consumer Secret</label><input dir="ltr" type="password" value={siteForm.consumerSecret||''} onChange={e=>setSiteForm({...siteForm,consumerSecret:e.target.value})}/></div></>:<><div className="field"><label>WordPress Username</label><input dir="ltr" value={siteForm.username||''} onChange={e=>setSiteForm({...siteForm,username:e.target.value})}/></div><div className="field"><label>Application Password</label><input dir="ltr" type="password" value={siteForm.password||''} onChange={e=>setSiteForm({...siteForm,password:e.target.value})}/></div></>}
        <button className="primary full" onClick={saveSite} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<ShieldCheck size={17}/>} {editingSite?txt('تأیید و ذخیره تغییرات','Verify and update'):txt('آزمایش اتصال و ذخیره امن','Test connection and save')}</button>
        {editingSite&&<button className="wide-btn" onClick={()=>{setEditingSite('');setSiteForm({platform:'woocommerce',url:'https://'});}}>{txt('لغو ویرایش','Cancel editing')}</button>}
        <div className="site-list">{sites.map(s=><div className={'site-row '+(active===s.id?'selected':'')} key={s.id}><button className="site-select" onClick={()=>{setActive(s.id);msg('سایت فعال تغییر کرد.')}}><Globe/><span><b>{s.name}</b><small dir="ltr">{s.url}</small></span></button><div className="row-actions"><button className="icon-btn" onClick={()=>editSite(s)}><Pencil size={15}/></button><button className="delete-btn" onClick={()=>void removeSite(s)}><Trash2 size={16}/></button></div></div>)}</div>
      </section>}
      {tab==='products'&&<section className="panel page-panel"><div className="panel-head"><div><h1>{txt('محصولات ووکامرس','WooCommerce products')}</h1><small className="muted">{current?.name||txt('سایتی انتخاب نشده','No site selected')}</small></div><button className="icon-btn" onClick={refreshRemote} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<RefreshCw/>}</button></div>{siteSelect}
        {current?.platform==='woocommerce'&&<><button className="primary full" onClick={()=>startEdit()}><Plus size={17}/>{txt('افزودن محصول','Add product')}</button><div className="field search-field"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={txt('جست‌وجوی محصول یا SKU','Search product or SKU')}/></div>{filtered.map(p=><article className="product-row" key={p.id}><div><b>{p.name}</b><small>{p.sku||'—'} · {p.status} · {p.price}</small></div><div className="row-actions"><button className="icon-btn" onClick={()=>startEdit(p)}><Pencil size={16}/></button><button className="delete-btn" onClick={async()=>{if(!current||!confirm('محصول حذف شود؟'))return;try{await api(current,productsPath+'/'+p.id,{method:'DELETE'});setProducts(products.filter(x=>x.id!==p.id));msg('محصول حذف شد.');}catch(e){msg(e instanceof Error?e.message:'حذف ناموفق بود.');}}}><Trash2 size={16}/></button></div></article>)}{!filtered.length&&<p className="empty">{txt('برای دریافت محصولات، تازه‌سازی را بزنید.','Refresh to load products.')}</p>}
          <div className="taxonomy"><h3><Tags size={17}/> {txt('دسته‌بندی‌ها','Categories')}</h3><div className="inline-fields"><input value={newCategory} onChange={e=>setNewCategory(e.target.value)} placeholder={txt('نام دسته جدید','New category name')}/><select value={parentCategory} onChange={e=>setParentCategory(Number(e.target.value))}><option value={0}>{txt('بدون والد','No parent')}</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="primary" onClick={addCategory}><Plus/></button></div><small className="muted">{categories.length} {txt('دسته ثبت‌شده','categories')}</small></div>
          <div className="taxonomy"><h3><Tags size={17}/> {txt('برچسب‌ها','Product tags')}</h3><div className="inline-fields"><input value={newTag} onChange={e=>setNewTag(e.target.value)} placeholder={txt('نام برچسب جدید','New tag name')}/><button className="primary" onClick={addTag}><Plus/></button></div><small className="muted">{tags.length} {txt('برچسب ثبت‌شده','tags')}</small></div>
        </>}
        {current?.platform==='wordpress'&&<><button className="wide-btn" onClick={refreshRemote}>{txt('دریافت مطالب وردپرس','Load WordPress posts')}</button>{products.map(p=><article className="product-row" key={p.id}><div><b>{p.name}</b><small>{p.status} · #{p.id}</small></div></article>)}</>}
      </section>}
      {tab==='editor'&&<section className="panel page-panel"><div className="panel-head"><h1>{editing.id?txt('ویرایش محصول','Edit product'):txt('محصول جدید','New product')}</h1><button className="icon-btn" onClick={()=>setTab('products')}><X/></button></div>{siteSelect}
        <div className="field"><label>{txt('عنوان محصول','Product title')}</label><input value={editing.name} onChange={e=>updateForm('name',e.target.value)}/></div>
        <div className="field"><label>{txt('نوع محصول','Product type')}</label><select value={editing.type} onChange={e=>updateForm('type',e.target.value)}><option value="simple">Simple</option><option value="grouped">Grouped</option><option value="external">External</option><option value="variable">Variable</option></select></div>
        <div className="field"><label>SKU</label><input dir="ltr" value={editing.sku} onChange={e=>updateForm('sku',e.target.value)}/></div>
        <div className="grid-fields"><div className="field"><label>{txt('قیمت عادی','Regular price')}</label><input inputMode="decimal" value={editing.regular_price} onChange={e=>updateForm('regular_price',e.target.value)}/></div><div className="field"><label>{txt('قیمت ویژه','Sale price')}</label><input inputMode="decimal" value={editing.sale_price} onChange={e=>updateForm('sale_price',e.target.value)}/></div></div>
        <div className="field"><label>{txt('توضیحات کوتاه','Short description')}</label><textarea rows={3} value={editing.short_description} onChange={e=>updateForm('short_description',e.target.value)}/></div>
        <div className="field"><label>{txt('توضیحات کامل','Full description')}</label><textarea rows={7} value={editing.description} onChange={e=>updateForm('description',e.target.value)}/></div>
        <div className="field"><label>{txt('وضعیت انتشار','Status')}</label><select value={editing.status} onChange={e=>updateForm('status',e.target.value)}><option value="draft">Draft</option><option value="pending">Pending</option><option value="private">Private</option><option value="publish">Publish</option></select></div>
        <div className="checks"><label><input type="checkbox" checked={editing.virtual} onChange={e=>updateForm('virtual',e.target.checked)}/> {txt('محصول مجازی','Virtual product')}</label><label><input type="checkbox" checked={editing.downloadable} onChange={e=>updateForm('downloadable',e.target.checked)}/> {txt('محصول دانلودی','Downloadable product')}</label></div>
        <div className="field"><label>{txt('دسته‌بندی‌ها','Categories')}</label><div className="choice-list">{categories.map(c=><label key={c.id}><input type="checkbox" checked={editing.categories.includes(c.id)} onChange={e=>updateForm('categories',e.target.checked?[...editing.categories,c.id]:editing.categories.filter(x=>x!==c.id))}/>{c.parent?'↳ ':''}{c.name}</label>)}</div></div>
        <div className="field"><label>{txt('برچسب‌ها','Tags')}</label><div className="choice-list">{tags.map(t=><label key={t.id}><input type="checkbox" checked={editing.tags.includes(t.id)} onChange={e=>updateForm('tags',e.target.checked?[...editing.tags,t.id]:editing.tags.filter(x=>x!==t.id))}/>{t.name}</label>)}</div></div>
        <div className="field"><label><ImagePlus size={16}/> {txt('افزودن تصاویر (بهینه‌سازی WebP)','Add images (WebP optimized)')}</label><input type="file" accept="image/*" multiple onChange={e=>setSelectedFiles(Array.from(e.target.files||[]))}/><small className="muted">{selectedFiles.length} {txt('تصویر انتخاب‌شده','images selected')}</small></div>
        <div className="field"><label>{txt('فایل‌های پیوست / دانلودی','Attachments / downloadable files')}</label><input type="file" multiple onChange={e=>setAttachmentFiles(Array.from(e.target.files||[]))}/><small className="muted">{attachmentFiles.length} {txt('فایل انتخاب‌شده','files selected')}</small></div>
        <details className="seo-panel" open><summary>{txt('تنظیمات سئو','SEO settings')}</summary><div className="field"><label>{txt('عنوان سئو','SEO title')}</label><input value={editing.seoTitle} onChange={e=>updateForm('seoTitle',e.target.value)}/></div><div className="field"><label>{txt('توضیحات متا','Meta description')}</label><textarea rows={3} value={editing.seoDescription} onChange={e=>updateForm('seoDescription',e.target.value)}/></div><div className="field"><label>{txt('کلمه کلیدی اصلی','Focus keyword')}</label><input value={editing.focusKeyword} onChange={e=>updateForm('focusKeyword',e.target.value)}/></div><div className="field"><label>Slug</label><input dir="ltr" value={editing.slug} onChange={e=>updateForm('slug',e.target.value)}/></div><div className="seo-preview"><b>{editing.seoTitle||editing.name||txt('عنوان صفحه','Page title')}</b><small>{current?.url}/{editing.slug||'product-slug'}</small><p>{editing.seoDescription||editing.short_description||txt('پیش‌نمایش توضیحات متا','Meta description preview')}</p></div><ul className="seo-checks"><li>{editing.name.trim()? '✓':'○'} {txt('عنوان محصول','Product title')}</li><li>{editing.seoTitle.trim()? '✓':'○'} {txt('عنوان سئو','SEO title')}</li><li>{editing.seoDescription.length>=70?'✓':'○'} {txt('توضیحات متا (حداقل ۷۰ نویسه)','Meta description (70+ chars)')}</li><li>{editing.focusKeyword.trim()? '✓':'○'} {txt('کلمه کلیدی اصلی','Focus keyword')}</li></ul></details>
        <button className="primary full" disabled={busy} onClick={queueProduct}>{busy?<LoaderCircle className="spin"/>:<Save size={17}/>} {txt('ذخیره محصول / افزودن به صف انتشار','Save product / queue for publishing')}</button>
      </section>}
      {tab==='drafts'&&<section className="panel page-panel"><h1>{txt('پیش‌نویس‌های آفلاین','Offline drafts')}</h1><p className="muted">{txt('مطالب و محصولات حتی بدون اینترنت روی گوشی باقی می‌مانند.','Drafts and products remain on this phone offline.')}</p>{siteSelect}<div className="field"><label>{txt('عنوان مطلب','Post title')}</label><input value={postTitle} onChange={e=>setPostTitle(e.target.value)}/></div><div className="field"><label>{txt('متن مطلب','Post content')}</label><textarea rows={5} value={postBody} onChange={e=>setPostBody(e.target.value)}/></div><button className="primary full" onClick={createPostDraft}><Save size={17}/>{txt('ذخیره پیش‌نویس مطلب','Save post draft')}</button>
        {drafts.map(d=><article className="draft-card" key={d.id}><b>{d.title}</b><small>{d.type} · {new Date(d.createdAt).toLocaleString(lang==='fa'?'fa-IR':'en-US')}</small><p>{d.content.slice(0,240)}</p><div className="row-actions"><button className="primary" onClick={()=>enqueueDraft(d)}><CloudUpload size={15}/>{txt('افزودن به صف','Queue')}</button><button className="delete-btn" onClick={()=>persistDrafts(drafts.filter(x=>x.id!==d.id))}><Trash2 size={16}/></button></div></article>)}{!drafts.length&&<p className="empty">{txt('پیش‌نویسی وجود ندارد.','No drafts yet.')}</p>}</section>}
      {tab==='queue'&&<section className="panel page-panel"><div className="panel-head"><h1>{txt('صف انتشار','Publishing queue')}</h1><button className="primary" disabled={busy||!online} onClick={processQueue}>{busy?<LoaderCircle className="spin"/>:<Send size={16}/>} {txt('ارسال اکنون','Sync now')}</button></div><p className="muted">{txt('ارسال مجدد خودکار پس از بازگشت اینترنت؛ خطاها برای تلاش مجدد نگهداری می‌شوند.','Jobs retry after reconnect. Failed items remain available for retry.')}</p>{queue.map(j=><article className="draft-card" key={j.id}><b>{j.title}</b><small>{j.type} · {txt('تلاش','Attempts')}: {j.attempts}</small>{j.lastError&&<p className="error-text">{j.lastError}</p>}</article>)}{!queue.length&&<p className="empty">{txt('صف انتشار خالی است.','Queue is empty.')}</p>}</section>}
      {tab==='health'&&<section className="panel page-panel"><h1>{txt('پایش اتصال سایت‌ها','Site connection monitoring')}</h1>{siteSelect}<button className="primary full" onClick={runHealth} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<HeartPulse size={17}/>} {txt('بررسی اتصال و API','Check connection and API')}</button>{health.filter(h=>!active||h.siteId===active).slice(0,50).map((h,i)=><div className="health-row" key={i}><span className={h.ok?'health-ok':'health-fail'}>{h.ok?'●':'●'}</span><div><b>{sites.find(s=>s.id===h.siteId)?.name||'Site'}</b><small>{new Date(h.at).toLocaleString(lang==='fa'?'fa-IR':'en-US')} · {h.latencyMs} ms</small>{h.message&&!h.ok&&<small className="error-text">{h.message}</small>}</div></div>)}</section>}
      {tab==='settings'&&<section className="panel page-panel"><h1>{txt('پشتیبان‌گیری و تنظیمات','Backup and settings')}</h1><div className="security-note"><ShieldCheck/><div><b>{txt('پشتیبان رمزگذاری‌شده','Encrypted backup')}</b><p>{txt('اطلاعات سایت‌ها، پیش‌نویس‌ها و صف انتشار با AES-256-GCM و رمز انتخابی شما رمزگذاری می‌شود.','Sites, drafts and queue are encrypted using AES-256-GCM and your password.')}</p></div></div><div className="field"><label>{txt('رمز پشتیبان (حداقل ۸ نویسه)','Backup password (8+ characters)')}</label><input type="password" value={backupPassword} onChange={e=>setBackupPassword(e.target.value)}/></div><button className="primary full" onClick={exportBackup}><FileDown size={17}/>{txt('ساخت فایل پشتیبان رمزگذاری‌شده','Export encrypted backup')}</button><div className="field"><label>{txt('انتخاب فایل پشتیبان','Select backup file')}</label><input type="file" accept=".wppbackup,application/octet-stream" onChange={e=>setImportFile(e.target.files?.[0]||null)}/></div><button className="wide-btn" onClick={importBackup}><FileUp size={17}/>{txt('بازیابی پشتیبان','Restore backup')}</button><div className="field"><label>{txt('زبان برنامه','App language')}</label><button className="wide-btn" onClick={()=>setLang(lang==='fa'?'en':'fa')}><Languages size={17}/>{lang==='fa'?'فارسی / English':'English / فارسی'}</button></div><p className="muted">{txt('برنامه مستقل است و برای کارکردن به رایانه یا همگام‌سازی دسکتاپ نیاز ندارد.','The app is standalone and does not require desktop sync.')}</p></section>}
    </main>
    {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    <nav className="bottom-nav">{nav.map(n=>{const Icon=n.icon;return <button key={n.id} className={tab===n.id?'active':''} onClick={()=>setTab(n.id)}><Icon/><small>{n.label}</small></button>})}</nav>
  </div>;
}
