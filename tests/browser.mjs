import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { fixtures } from './fixture.js'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1536, height: 1024 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (['error', 'warning'].includes(e.type())) errors.push(e.text())
  })
  const html = await readFile('Zipstead.html', 'utf8')
  // Synthetic origin, no network or access to the user's folders.
  const url = 'https://zipstead.test/'
  await page.route('**/*', (route) => {
    if (route.request().url() === url)
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    errors.push(route.request().url())
    return route.abort()
  })
  await page.goto(url)
  assert.equal(page.url(), url)
  assert.match(await page.title(), /Zipstead/)
  assert.equal(await page.textContent('#unique'), '110.0 GB')
  await mkdir('.tmp', { recursive: true })
  await page.screenshot({ path: '.tmp/desktop.png', fullPage: true })
  await page.fill('#free', '95')
  assert.match(await page.textContent('#balance'), /15.0 GB short/)
  assert.match(await page.textContent('#hint'), /Photos from 2025/)
  await page.locator('tbody input').first().uncheck()
  assert.equal(await page.textContent('#unique'), '88.0 GB')
  await page.click('#dupes')
  assert.match(await page.textContent('#body'), /No duplicates/)
  await page.click('#reset')
  await page.click('#lang')
  await page.setViewportSize({ width: 390, height: 844 })
  assert.match(await page.textContent('#title'), /容量/)
  await page.screenshot({ path: '.tmp/mobile.png', fullPage: true })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  await page.click('#help')
  await page.click('#close')
  await page.click('#lang')
  await page.setViewportSize({ width: 1280, height: 800 })
  const files = await Promise.all(
    (await fixtures()).map(async (f) => ({
      name: f.name,
      mimeType: f.type,
      buffer: Buffer.from(await f.arrayBuffer()),
    })),
  )
  await page.setInputFiles('#files', files)
  await page.waitForSelector('#notice')
  assert.match(await page.textContent('#notice'), /002.zip/)
  assert.equal(await page.textContent('#unique'), '18 B')
  await page.click('#parts')
  assert.equal(await page.locator('#body tr').count(), 2)
  await page.click('#dupes')
  await page.locator('summary').first().click()
  assert.match(await page.textContent('details[open]'), /renamed.jpg/)
  await page.click('#run')
  await page.waitForSelector('#message')
  assert.match(await page.textContent('#label'), /Verified/)
  await page.fill('#free', '0')
  await page.click('#run')
  assert.match(await page.textContent('#notice'), /budget/)
  await page.fill('#free', '1')
  // Substitute only the native picker. Use real FileSystemDirectoryHandles in OPFS.
  await page.evaluate(() => {
    window.showDirectoryPicker = () => navigator.storage.getDirectory()
  })
  await page.click('#run')
  await page.waitForFunction(() =>
    document.querySelector('#message').textContent.includes('Export complete'),
  )
  const outputs = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory()
    const name = (await root.keys().next()).value
    const out = await root.getDirectoryHandle(name)
    const read = async (dir, n) => (await (await dir.getFileHandle(n)).getFile()).text()
    const map = JSON.parse(await read(out, 'albums.json'))
    return Promise.all(
      [...map.media, ...map.sidecars].map(async (r) => {
        const [dir, n] = r.output.split('/')
        return read(await out.getDirectoryHandle(dir), n)
      }),
    )
  })
  assert.deepEqual(outputs.sort(), ['ABCD', 'DCBA', 'abcdefghij', '{}', '{"x":2}'].sort())
  const downloaded = page.waitForEvent('download')
  await page.click('#download')
  const map = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'))
  assert.equal(map.state, 'verified')
  assert.equal(map.media.length, 3)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    browser.version(),
    'desktop, mobile, EN/ZH, budget, ZIP64, duplicate detail, SHA-256, OPFS export/readback, JSON download, console and network checks',
  )
} finally {
  await browser.close()
}
