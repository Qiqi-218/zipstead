import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const live = process.argv.includes('--live')
const url = live ? 'https://qiqi-218.github.io/zipstead/' : 'https://zipstead.test/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1280, height: 850 } })
  const requests = [],
    errors = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.method() + ' ' + r.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  const html = await readFile('docs/index.html', 'utf8')
  if (!live)
    await page.route('**/*', (r) =>
      r.request().url() === url
        ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
        : r.abort(),
    )
  const response = await page.goto(url)
  assert.equal(response.status(), 200)
  assert.equal((await response.text()) === html, true, 'Page must match the build')
  page.setDefaultTimeout(6000)
  await page.click('#example')
  assert.match(await page.textContent('#balance'), /15.0 GB short/)
  await page.locator('tbody input').first().uncheck()
  assert.equal(await page.textContent('#unique'), '88.0 GB')
  await page.click('#lang')
  await page.setViewportSize({ width: 375, height: 810 })
  assert.equal(await page.locator('#example').innerText(), '试算 95 GB')
  await page.click('#example')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  await page.click('#lang')
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.setInputFiles('#files', [
    'docs/samples/takeout-demo-001.zip',
    'docs/samples/takeout-demo-002.zip',
  ])
  await page.waitForSelector('#example', { state: 'hidden' })
  await page.click('#run')
  await page.waitForSelector('#message')
  assert.match(await page.innerText('#label'), /Verified/)
  const downloading = page.waitForEvent('download')
  await page.click('#download')
  const map = JSON.parse(await readFile(await (await downloading).path(), 'utf8'))
  assert.equal(map.state, 'verified')
  assert.deepEqual(map.media.map((m) => m.sources.length).sort(), [1, 1, 2])
  assert.equal(map.sidecars.length, 3)
  const hashes = map.media.map((m) => m.sha256)
  assert.equal(new Set(hashes).size, 3)
  assert.ok(
    map.media.find((m) => m.sources.length === 2).sources.some((s) => s.path.endsWith('/renamed.png')),
  )
  await page.evaluate(() => {
    window.showDirectoryPicker = () => navigator.storage.getDirectory()
  })
  await page.click('#run')
  await page.waitForFunction(() =>
    document.querySelector('#message').textContent.includes('Export complete'),
  )
  const readback = await page.evaluate(async () => {
    const parent = await navigator.storage.getDirectory()
    const root = await parent.getDirectoryHandle((await parent.keys().next()).value)
    const read = async (d, n) => (await d.getFileHandle(n)).getFile()
    const manifest = JSON.parse(await (await read(root, 'albums.json')).text())
    const all = [...manifest.media, ...manifest.sidecars]
    for (const item of all) {
      const [dir, name] = item.output.split('/')
      const content = await (await read(await root.getDirectoryHandle(dir), name)).arrayBuffer()
      const digest = await crypto.subtle.digest('SHA-256', content)
      if (
        Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') !==
        item.sha256
      )
        throw Error('Bad output')
    }
    return all.length
  })
  assert.equal(readback, 6)
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, ['GET ' + url])
  console.log(
    'PASS',
    browser.version(),
    requests,
    'EN/中文, 95 GB -> 88 GB, 4 PNG entries -> 3 media, 3 sidecars, 6 OPFS digests verified',
  )
} finally {
  await browser.close()
}
