import { SecureStorage } from '@aparajita/capacitor-secure-storage';

export type Platform = 'woocommerce' | 'wordpress';
export type Site = {
  id: string; name: string; url: string; platform: Platform;
  username: string; password: string; consumerKey?: string; consumerSecret?: string;
};
export type LocalDraft = {
  id: string; siteId: string; type: 'post' | 'product'; title: string; content: string;
  payload?: Record<string, unknown>; createdAt: number; updatedAt: number;
};
export type QueueJob = {
  id: string; siteId: string; type: 'post' | 'product'; payload: Record<string, unknown>;
  title: string; createdAt: number; attempts: number; lastError?: string;
};
export type HealthSample = { siteId: string; at: number; ok: boolean; latencyMs: number; message?: string };
export type Product = {
  id: number; name: string; type: string; status: string; regular_price: string; sale_price: string;
  price: string; sku: string; description: string; short_description: string; virtual: boolean;
  downloadable: boolean; categories: Array<{id:number;name:string}>; tags: Array<{id:number;name:string}>;
  images: Array<{id:number;src:string;name?:string}>; meta_data?: Array<{key:string;value:unknown}>;
};
export type Taxonomy = { id: number; name: string; parent?: number; slug?: string };
const PREFIX = 'wpp.android.v2.';
const secureGet = async <T,>(key: string, fallback: T): Promise<T> => {
  try { const v = await SecureStorage.get(PREFIX + key); if(v==null)return fallback; if(typeof v==='string'){try{return JSON.parse(v) as T;}catch{return fallback;}} return v as T; }
  catch { return fallback; }
};
const secureSet = async (key: string, value: unknown) => SecureStorage.set(PREFIX + key, JSON.stringify(value));
export const loadSites = () => secureGet<Site[]>('sites', []);
export const saveSites = (sites: Site[]) => secureSet('sites', sites);
const localGet = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(PREFIX + key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
};
const localSet = (key: string, value: unknown) => localStorage.setItem(PREFIX + key, JSON.stringify(value));
export const loadDrafts = () => localGet<LocalDraft[]>('drafts', []);
export const saveDrafts = (v: LocalDraft[]) => localSet('drafts', v);
export const loadQueue = () => localGet<QueueJob[]>('queue', []);
export const saveQueue = (v: QueueJob[]) => localSet('queue', v);
export const loadHealth = () => localGet<HealthSample[]>('health', []);
export const saveHealth = (v: HealthSample[]) => localSet('health', v.slice(-500));
export const normalizeUrl = (v: string) => v.trim().replace(/\/+$/, '');
const basicAuth = (site: Site) => {
  const username = site.platform === 'woocommerce' && site.consumerKey ? site.consumerKey : site.username;
  const password = site.platform === 'woocommerce' && site.consumerSecret ? site.consumerSecret : site.password;
  return 'Basic ' + btoa(unescape(encodeURIComponent(username + ':' + password)));
};
export async function api<T>(site: Site, path: string, init: RequestInit = {}): Promise<T> {
  const url = new URL(site.url + path);
  const headers = new Headers(init.headers);
  headers.set('Authorization', basicAuth(site));
  if (init.body && !headers.has('Content-Type') && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(url.toString(), { ...init, headers });
  const body = await response.text();
  let parsed: any = null;
  try { parsed = body ? JSON.parse(body) : null; } catch { parsed = body; }
  if (!response.ok) {
    const message = parsed?.message || parsed?.data?.message || (typeof parsed === 'string' ? parsed : response.statusText);
    throw new Error(`${response.status}: ${message}`);
  }
  return parsed as T;
}
export const productsPath = '/wp-json/wc/v3/products';
export const categoriesPath = '/wp-json/wc/v3/products/categories';
export const tagsPath = '/wp-json/wc/v3/products/tags';
export const postsPath = '/wp-json/wp/v2/posts';
export async function listProducts(site: Site) { return api<Product[]>(site, productsPath + '?per_page=50&orderby=modified&order=desc'); }
export async function listCategories(site: Site) { return api<Taxonomy[]>(site, categoriesPath + '?per_page=100&hide_empty=false'); }
export async function listTags(site: Site) { return api<Taxonomy[]>(site, tagsPath + '?per_page=100&hide_empty=false'); }
export async function saveProduct(site: Site, payload: Record<string, unknown>, id?: number) {
  return api<Product>(site, productsPath + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
}
export async function createTaxonomy(site: Site, kind: 'categories'|'tags', name: string, parent = 0) {
  return api<Taxonomy>(site, `/wp-json/wc/v3/products/${kind}`, { method: 'POST', body: JSON.stringify({ name, ...(kind === 'categories' ? { parent } : {}) }) });
}
export async function uploadMedia(site: Site, file: File, alt = '') {
  const form = new FormData(); form.append('file', file, file.name); if (alt) form.append('alt_text', alt);
  return api<{id:number;source_url:string;alt_text?:string}>(site, '/wp-json/wp/v2/media', { method:'POST', body:form });
}
export async function uploadProductImage(site: Site, file: File, alt = '') {
  const optimized = await toWebp(file);
  return uploadMedia(site, optimized, alt);
}
export async function toWebp(file: File): Promise<File> {
  if (file.type === 'image/webp' || !file.type.startsWith('image/')) return file;
  let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(file);}catch{return file;}
  const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d'); if (!ctx) { bitmap.close(); return file; }
  ctx.drawImage(bitmap, 0, 0); bitmap.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
  return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type:'image/webp' }) : file;
}
export async function testSite(site: Site) {
  const start = performance.now();
  try {
    if (site.platform === 'woocommerce') await api(site, '/wp-json/wc/v3/products?per_page=1');
    else await api(site, '/wp-json/wp/v2/users/me?context=edit');
    return { ok:true, latencyMs:Math.round(performance.now()-start), message:'API reachable' };
  } catch (e) { return { ok:false, latencyMs:Math.round(performance.now()-start), message:e instanceof Error ? e.message : 'Connection failed' }; }
}
export async function sendQueueJob(site: Site, job: QueueJob) {
  const path = job.type === 'product' ? productsPath : postsPath;
  return api(site, path, { method:'POST', body:JSON.stringify(job.payload) });
}
export async function encryptedBackup(data: unknown, password: string): Promise<Blob> {
  if (password.length < 8) throw new Error('رمز پشتیبان باید حداقل ۸ نویسه باشد.');
  const enc = new TextEncoder(); const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt']);
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data)));
  const bytes = new Uint8Array(salt.length+iv.length+ciphertext.byteLength); bytes.set(salt,0); bytes.set(iv,16); bytes.set(new Uint8Array(ciphertext),28);
  return new Blob([bytes],{type:'application/octet-stream'});
}
export async function decryptBackup(file: File, password: string): Promise<any> {
  const bytes = new Uint8Array(await file.arrayBuffer()); if (bytes.length < 45) throw new Error('فایل پشتیبان معتبر نیست.');
  const salt=bytes.slice(0,16), iv=bytes.slice(16,28), cipher=bytes.slice(28);
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,cipher);
  return JSON.parse(new TextDecoder().decode(plain));
}
export function downloadBlob(blob: Blob, filename: string) {
  const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}

const MEDIA_DB = 'wp-publisher-android-local';
const MEDIA_STORE = 'files';
function mediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(MEDIA_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(MEDIA_STORE))req.result.createObjectStore(MEDIA_STORE);};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
export async function saveLocalFile(file: File): Promise<string> {
  const key=crypto.randomUUID();const db=await mediaDb();
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction(MEDIA_STORE,'readwrite');tx.objectStore(MEDIA_STORE).put({blob:file,name:file.name,type:file.type,lastModified:file.lastModified},key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
  db.close();return key;
}
export async function readLocalFile(key: string): Promise<File|null> {
  const db=await mediaDb();
  const value=await new Promise<any>((resolve,reject)=>{const req=db.transaction(MEDIA_STORE,'readonly').objectStore(MEDIA_STORE).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  db.close();return value?new File([value.blob],value.name,{type:value.type,lastModified:value.lastModified}):null;
}
export async function deleteLocalFile(key: string): Promise<void> {
  const db=await mediaDb();
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction(MEDIA_STORE,'readwrite');tx.objectStore(MEDIA_STORE).delete(key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
  db.close();
}

export async function exportLocalFile(key: string): Promise<{name:string;type:string;data:string}|null> {
  const file=await readLocalFile(key);if(!file)return null;
  const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return {name:file.name,type:file.type,data:btoa(binary)};
}
export async function restoreLocalFile(key: string, value:{name:string;type:string;data:string}): Promise<void> {
  const binary=atob(value.data);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const file=new File([bytes],value.name,{type:value.type});const db=await mediaDb();
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction(MEDIA_STORE,'readwrite');tx.objectStore(MEDIA_STORE).put({blob:file,name:file.name,type:file.type,lastModified:file.lastModified},key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
  db.close();
}
