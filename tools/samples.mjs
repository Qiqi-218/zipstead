// Two valid, tiny ZIPs for regression testing without personal files.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { ZipWriter, Uint8ArrayWriter, Uint8ArrayReader } from '@zip.js/zip.js/lib/zip-core-native.js'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  const images = []
  for (const [name, color] of [
    ['A', '#2822bf'],
    ['B', '#00675c'],
    ['C', '#a83147'],
  ]) {
    await page.setContent(
      `<body style="background:${color};display:grid;place-items:center;margin:0;color:white;font:bold 92px Arial">${name}</body>`,
    )
    images.push(await page.screenshot())
  }
  await mkdir('docs/samples', { recursive: true })
  const title = 'IMG_01.png'
  const metadata = (title, description) =>
    Buffer.from(JSON.stringify({ title, description, photoTakenTime: { timestamp: '1735689600' } }))
  const a = 'Photos from 2025/',
    b = 'Kyoto/'
  const parts = [
    [
      [a + title, images[0]],
      [a + 'IMG_02.png', images[1]],
      [a + title + '.supplemental-metadata.json', metadata(title, 'A in year folder')],
    ],
    [
      [b + title, images[2]],
      [b + 'renamed.png', images[0]],
      [b + 'renamed.png.supplemental-metadata.json', metadata('renamed.png', 'A in album')],
      [a + 'IMG_02.png.json', metadata('IMG_02.png', 'B sidecar in second ZIP')],
    ],
  ]
  for (const [i, entries] of parts.entries()) {
    const writer = new ZipWriter(new Uint8ArrayWriter(), {
      useWebWorkers: false,
      zip64: true,
      level: 0,
      lastModDate: new Date('2025-01-01T00:00:00Z'),
    })
    for (const [name, buf] of entries)
      await writer.add('Takeout/Google Photos/' + name, new Uint8ArrayReader(buf))
    await writeFile('docs/samples/takeout-demo-00' + (i + 1) + '.zip', await writer.close())
  }
} finally {
  await browser.close()
}
