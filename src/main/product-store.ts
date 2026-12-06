import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabase } from './database'

const productSchema = z.object({
  id: z.string().uuid().optional(),
  siteId: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(50000).default(''),
  shortDescription: z.string().max(10000).default(''),
  sku: z.string().trim().max(100).default(''),
  regularPrice: z.string().trim().regex(/^\d*(\.\d{0,4})?$/).default(''),
  salePrice: z.string().trim().regex(/^\d*(\.\d{0,4})?$/).default(''),
  isVirtual: z.boolean().default(false),
  isDownloadable: z.boolean().default(false),
  downloadFilePath: z.string().max(2000).default(''),
  productFiles: z.array(z.object({ id: z.string().uuid(), fileName: z.string().trim().min(1).max(255), localPath: z.string().max(2000), size: z.number().int().nonnegative().max(100 * 1024 * 1024), mimeType: z.string().max(150), remoteUrl: z.string().url().optional() })).max(30).default([]),
  categoryIds: z.array(z.number().int().positive()).max(100).default([]),
  imageUrl: z.string().url().max(2000).or(z.literal('')).default(''),
  seoTitle: z.string().trim().max(200).default(''),
  seoDescription: z.string().trim().max(320).default(''),
  focusKeyword: z.string().trim().max(100).default(''),
  productSlug: z.string().trim().max(200).default(''),
  productTags: z.string().trim().max(1000).default(''),
  seoPlugin: z.enum(['both', 'yoast', 'rank_math', 'none']).default('both')
}).strict()

export type ProductSummary = {
  id: string; siteId: string; siteName: string; name: string; sku: string
  regularPrice: string; salePrice: string; isVirtual: boolean; isDownloadable: boolean
  downloadFilePath: string; productFiles: Array<{ id: string; fileName: string; localPath: string; size: number; mimeType: string; remoteUrl?: string }>; imageUrl: string; description: string; shortDescription: string; categoryIds: number[]; seoTitle: string; seoDescription: string; focusKeyword: string; productSlug: string; productTags: string; seoPlugin: string; status: string; createdAt: string; updatedAt: string
}

function mapProduct(row: Record<string, unknown>): ProductSummary {
  return {
    id: String(row.id), siteId: String(row.site_id), siteName: String(row.site_name),
    name: String(row.name), sku: String(row.sku), regularPrice: String(row.regular_price),
    salePrice: String(row.sale_price), isVirtual: Boolean(row.is_virtual),
    isDownloadable: Boolean(row.is_downloadable), downloadFilePath: String(row.download_file_path), productFiles: JSON.parse(String(row.product_files_json || '[]')) as ProductSummary['productFiles'], imageUrl: String(row.image_url || ''), seoTitle: String(row.seo_title || ''), seoDescription: String(row.seo_description || ''),
    focusKeyword: String(row.focus_keyword || ''), productSlug: String(row.product_slug || ''), productTags: String(row.product_tags || ''), seoPlugin: String(row.seo_plugin || 'both'),
    description: String(row.description || ''), shortDescription: String(row.short_description || ''),
    categoryIds: JSON.parse(String(row.category_ids_json || '[]')) as number[],
    status: String(row.display_status || row.status), createdAt: String(row.created_at), updatedAt: String(row.updated_at)
  }
}

export function listProducts(): ProductSummary[] {
  return (getDatabase().prepare(`
    SELECT p.*, s.name AS site_name,
      CASE WHEN j.status = 'publishing' THEN 'publishing' ELSE p.status END AS display_status
    FROM products p JOIN sites s ON s.id = p.site_id
    LEFT JOIN publishing_jobs j ON j.product_id = p.id ORDER BY p.updated_at DESC
  `).all() as Record<string, unknown>[]).map(mapProduct)
}

export function saveProduct(input: unknown): ProductSummary {
  const product = productSchema.parse(input)
  const db = getDatabase()
  const site = db.prepare("SELECT id FROM sites WHERE id = ? AND platform = 'woocommerce'").get(product.siteId)
  if (!site) throw new Error('Choose a connected WooCommerce website first.')
  if (product.isDownloadable && !product.downloadFilePath) {
    throw new Error('Select the PDF file for this downloadable product.')
  }
  const now = new Date().toISOString()
  if (product.id) {
    const existing = db.prepare('SELECT id, site_id, status FROM products WHERE id = ?').get(product.id) as
      { id: string; site_id: string; status: string } | undefined
    if (!existing || existing.site_id !== product.siteId) throw new Error('Product not found for this website.')
    const job = db.prepare('SELECT id, status, remote_product_id FROM publishing_jobs WHERE product_id = ?').get(product.id) as
      { id: string; status: string; remote_product_id: string } | undefined
    if (job?.status === 'publishing') throw new Error('This product is currently being published. Try editing it again when the operation finishes.')
    if (existing.status === 'published' && !job?.remote_product_id) throw new Error('The remote product ID is missing; this product cannot safely be updated.')
    db.transaction(() => {
      db.prepare(`UPDATE products SET name=@name, description=@description, short_description=@shortDescription,
        sku=@sku, regular_price=@regularPrice, sale_price=@salePrice, is_virtual=@isVirtual,
        is_downloadable=@isDownloadable, download_file_path=@downloadFilePath, product_files_json=@productFiles,
        download_media_url=CASE WHEN download_file_path <> @downloadFilePath THEN '' ELSE download_media_url END,
        category_ids_json=@categoryIds, image_url=@imageUrl, seo_title=@seoTitle, seo_description=@seoDescription,
        focus_keyword=@focusKeyword, product_slug=@productSlug, product_tags=@productTags, seo_plugin=@seoPlugin, updated_at=@now WHERE id=@id`).run({
        id: product.id, name: product.name, description: product.description, shortDescription: product.shortDescription,
        sku: product.sku, regularPrice: product.regularPrice, salePrice: product.salePrice,
        isVirtual: product.isVirtual ? 1 : 0, isDownloadable: product.isDownloadable ? 1 : 0,
        downloadFilePath: product.downloadFilePath, productFiles: JSON.stringify(product.productFiles), categoryIds: JSON.stringify(product.categoryIds),
        imageUrl: product.imageUrl, seoTitle: product.seoTitle, seoDescription: product.seoDescription,
        focusKeyword: product.focusKeyword, productSlug: product.productSlug, productTags: product.productTags, seoPlugin: product.seoPlugin, now
      })
      if (job && ['published', 'needs_attention', 'retry_wait', 'paused_offline'].includes(job.status)) {
        db.prepare("UPDATE publishing_jobs SET status='queued', attempts=0, last_error='', next_attempt_at=NULL, updated_at=? WHERE id=?").run(now, job.id)
        db.prepare("UPDATE products SET status='queued' WHERE id=?").run(product.id)
      } else if (!job) {
        db.prepare(`INSERT INTO publishing_jobs (id, product_id, site_id, status, created_at, updated_at)
          VALUES (?, ?, ?, 'queued', ?, ?)`).run(randomUUID(), product.id, product.siteId, now, now)
        db.prepare("UPDATE products SET status='queued' WHERE id=?").run(product.id)
      } else {
        db.prepare("UPDATE products SET status='queued' WHERE id=?").run(product.id)
      }
    })()
    return listProducts().find(item => item.id === product.id)!
  }
  const id = randomUUID()
  db.transaction(() => {
  db.prepare(`
    INSERT INTO products (
      id, site_id, name, description, short_description, sku, regular_price, sale_price,
      is_virtual, is_downloadable, download_file_path, product_files_json, category_ids_json, image_url, seo_title, seo_description, focus_keyword, product_slug, product_tags, seo_plugin, status, created_at, updated_at
    ) VALUES (
      @id, @siteId, @name, @description, @shortDescription, @sku, @regularPrice, @salePrice,
      @isVirtual, @isDownloadable, @downloadFilePath, @productFiles, @categoryIds, @imageUrl, @seoTitle, @seoDescription, @focusKeyword, @productSlug, @productTags, @seoPlugin, 'draft', @now, @now
    )
  `).run({
    id, siteId: product.siteId, name: product.name, description: product.description,
    shortDescription: product.shortDescription, sku: product.sku,
    regularPrice: product.regularPrice, salePrice: product.salePrice,
    isVirtual: product.isVirtual ? 1 : 0, isDownloadable: product.isDownloadable ? 1 : 0,
    downloadFilePath: product.downloadFilePath, productFiles: JSON.stringify(product.productFiles), categoryIds: JSON.stringify(product.categoryIds), imageUrl: product.imageUrl, seoTitle: product.seoTitle, seoDescription: product.seoDescription,
    focusKeyword: product.focusKeyword, productSlug: product.productSlug, productTags: product.productTags, seoPlugin: product.seoPlugin, now
  })
  db.prepare(`INSERT INTO publishing_jobs (id, product_id, site_id, status, created_at, updated_at)
    VALUES (?, ?, ?, 'queued', ?, ?)`).run(randomUUID(), id, product.siteId, now, now)
  db.prepare("UPDATE products SET status='queued' WHERE id=?").run(id)
  })()
  return listProducts().find(item => item.id === id)!
}

export function deleteProduct(id: unknown): { success: true } {
  const validId = z.string().uuid().parse(id)
  const result = getDatabase().prepare("DELETE FROM products WHERE id = ? AND status = 'draft'").run(validId)
  if (result.changes === 0) throw new Error('Draft not found or it is already queued.')
  return { success: true }
}

export function listPublishingQueue(): Array<Record<string, unknown>> {
  return getDatabase().prepare(`
    SELECT j.id, j.status, j.attempts, j.last_error, j.created_at,
      p.name AS product_name, s.id AS site_id, s.name AS site_name, s.url AS site_url, s.platform
    FROM publishing_jobs j JOIN products p ON p.id = j.product_id
    JOIN sites s ON s.id = j.site_id ORDER BY j.created_at ASC
  `).all() as Array<Record<string, unknown>>
}

export function queueProduct(id: unknown): { success: true } {
  const validId = z.string().uuid().parse(id)
  const db = getDatabase()
  const product = db.prepare("SELECT id, site_id, status FROM products WHERE id = ? AND status IN ('draft','needs_attention')").get(validId) as { id: string; site_id: string; status: string } | undefined
  if (!product) throw new Error('Draft not found or already queued.')
  const now = new Date().toISOString()
  db.transaction(() => {
    const existing = db.prepare('SELECT id, status FROM publishing_jobs WHERE product_id = ?').get(validId) as { id: string; status: string } | undefined
    if (existing) {
      if (existing.status === 'publishing') throw new Error('This product is currently being published.')
      db.prepare("UPDATE publishing_jobs SET status='queued', attempts=0, last_error='', next_attempt_at=NULL, updated_at=? WHERE id=?").run(now, existing.id)
    } else {
      db.prepare(`INSERT INTO publishing_jobs (id, product_id, site_id, status, created_at, updated_at)
        VALUES (?, ?, ?, 'queued', ?, ?)`).run(randomUUID(), product.id, product.site_id, now, now)
    }
    db.prepare("UPDATE products SET status = 'queued', updated_at = ? WHERE id = ?").run(now, validId)
  })()
  return { success: true }
}
