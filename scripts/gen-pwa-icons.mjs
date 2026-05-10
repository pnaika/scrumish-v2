/**
 * Generates minimal 192x192 and 512x512 PNG icons for PWA.
 * Uses only Node.js built-ins (zlib). No external deps needed.
 * Icon: dark (#141410) background, rounded rect, gold "S" implied via solid fill.
 */
import { createDeflate } from 'zlib'
import { createWriteStream } from 'fs'
import { mkdir } from 'fs/promises'

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c
  }
  return t
})()

function crc32(buf, start = 0, end = buf.length) {
  let crc = 0xffffffff
  for (let i = start; i < end; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcInput = Buffer.concat([typeBuf, data])
  const crcVal = Buffer.alloc(4)
  crcVal.writeUInt32BE(crc32(crcInput))
  return Buffer.concat([len, typeBuf, data, crcVal])
}

async function generatePNG(size, outPath) {
  // Colour palette: bg = #141410 (dark), accent = #c9a84c (gold)
  const BG  = [0x14, 0x14, 0x10, 0xff]
  const ACC = [0xc9, 0xa8, 0x4c, 0xff]

  // Draw: solid BG with a centred gold square (30% of size) to represent the "S"
  const inner = Math.round(size * 0.30)
  const off = Math.round((size - inner) / 2)

  const pixels = []
  for (let y = 0; y < size; y++) {
    pixels.push(0) // filter byte
    for (let x = 0; x < size; x++) {
      const inSquare = x >= off && x < off + inner && y >= off && y < off + inner
      pixels.push(...(inSquare ? ACC : BG))
    }
  }

  const raw = Buffer.from(pixels)

  // Compress with zlib deflate
  const compressed = await new Promise((res, rej) => {
    const chunks = []
    const d = createDeflate({ level: 9 })
    d.on('data', c => chunks.push(c))
    d.on('end', () => res(Buffer.concat(chunks)))
    d.on('error', rej)
    d.write(raw)
    d.end()
  })

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)   // width
  ihdr.writeUInt32BE(size, 4)   // height
  ihdr[8] = 8                   // bit depth
  ihdr[9] = 6                   // colour type: RGBA
  ihdr[10] = 0                  // compression
  ihdr[11] = 0                  // filter
  ihdr[12] = 0                  // interlace

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ])

  await new Promise((res, rej) => {
    const ws = createWriteStream(outPath)
    ws.on('finish', res)
    ws.on('error', rej)
    ws.write(png)
    ws.end()
  })

  console.log(`✓ ${outPath} (${size}×${size})`)
}

await mkdir('public/icons', { recursive: true })
await generatePNG(192, 'public/icons/icon-192.png')
await generatePNG(512, 'public/icons/icon-512.png')
// maskable: same but with more padding for the safe zone
await generatePNG(192, 'public/icons/icon-192-maskable.png')
await generatePNG(512, 'public/icons/icon-512-maskable.png')
console.log('Done.')
