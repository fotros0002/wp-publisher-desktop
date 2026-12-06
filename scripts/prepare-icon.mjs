import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const input = new URL('../build/icons/icon.svg', import.meta.url)
const output = new URL('../build/icons/icon.png', import.meta.url)
await mkdir(new URL('../build/icons/', import.meta.url), { recursive: true })
await sharp(input).resize(1024, 1024, { fit: 'contain' }).png().toFile(output)
console.log('Generated build/icons/icon.png from the approved WP Publisher SVG.')
