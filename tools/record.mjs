// Real browser interactions with the illustrative sample. Only the pointer,
// chapter labels and click halo are overlaid for recording.
import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const html = await readFile('docs/index.html', 'utf8')
const dir = '.tmp/frames'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 880 }, locale: 'en-US' })
  await page.route('**/*', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  )
  await page.goto('https://zipstead.test/')
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
    <div id="pointer" style="position:fixed;left:0;top:0;z-index:100;pointer-events:none">
      <div id="ring" style="position:absolute;left:-22px;top:-22px;width:48px;height:48px;border-radius:50%;background:#665aff33;border:2px solid #6057ff99"></div>
      <svg style="position:relative;width:28px;height:32px;filter:drop-shadow(0 2px 2px #08143c40)" viewBox="0 0 28 32">
        <path fill="#10183c" stroke="white" stroke-width="2" d="M2 2 24 17 14 18 19 28 14 30 9 20 2 27Z"/>
      </svg>
    </div>
    <aside style="position:fixed;bottom:0;left:0;right:0;height:86px;background:#0b102e;color:white;display:flex;align-items:center;gap:22px;padding:0 4.6%;font-size:24px;font-weight:600;letter-spacing:-.5px">
      <span id="step" style="color:#6bf3df;font-size:19px;font-variant-numeric:tabular-nums;letter-spacing:1px"></span>
      <span id="caption"></span>
    </aside>`,
    )
    document.querySelector('footer').style.display = 'none'
    document.querySelector('.page-links').style.display = 'none'
    document.querySelector('#free').style.caretColor = 'transparent'
  })
  const target = async (selector, rx = 0.5, ry = 0.5) => {
    const b = await page.locator(selector).first().boundingBox()
    return [Math.round(b.x + rx * b.width), Math.round(b.y + ry * b.height)]
  }
  const captions = [
    '180 GB of media across four overlapping folders.',
    '70 GB appears more than once. Each group shows its original paths.',
    'With 95 GB free, the full selection is 15 GB too big.',
    'Skipping the year folder saves 22 GB. The other albums keep shared files.',
    '88 GB fits, with 7 GB left. No ZIPs were changed.',
  ]
  let pos = [869, 221],
    index = 0
  const frame = async (scene, point, click = false, repeat = 1) => {
    await page.mouse.move(...point)
    await page.evaluate(
      ({ scene, point, click, caption }) => {
        document.querySelector('#step').textContent = '0' + (scene + 1) + ' / 05'
        document.querySelector('#caption').textContent = caption
        document.querySelector('#pointer').style.transform =
          'translate(' + point[0] + 'px,' + point[1] + 'px)'
        document.querySelector('#ring').hidden = !click
      },
      { scene, point, click, caption: captions[scene] },
    )
    const buf = await page.screenshot()
    for (let j = 0; j < repeat; j++)
      await writeFile(dir + '/' + String(index++).padStart(4, '0') + '.png', buf)
    pos = point
  }
  const move = async (scene, to, n = 9) => {
    const start = pos
    for (let i = 1; i <= n; i++) {
      const f = 0.5 - 0.5 * Math.cos((Math.PI * i) / n)
      await frame(
        scene,
        start.map((v, j) => Math.round(v + (to[j] - v) * f)),
      )
    }
  }
  const click = async (scene) => {
    await frame(scene, pos, true, 2)
    await page.mouse.click(...pos)
  }
  assert.equal(await page.textContent('#unique'), '110.0 GB')
  await frame(0, pos, false, 16)
  await move(0, await target('#dupes'))
  await click(0)
  await move(1, await target('summary', 0.16), 7)
  await click(1)
  assert.match(await page.textContent('details[open]'), /Kyoto/)
  await frame(1, pos, false, 19)
  await move(1, await target('#example'), 10)
  await click(1)
  assert.match(await page.textContent('#balance'), /15.0 GB short/)
  await move(2, await target('#balance', 1.1), 9)
  await frame(2, pos, false, 19)
  await move(3, await target('tbody input'), 10)
  await frame(3, pos, false, 16)
  await click(3)
  assert.equal(await page.textContent('#unique'), '88.0 GB')
  assert.match(await page.textContent('#balance'), /7.0 GB left/)
  await move(4, await target('#balance', 1.2), 9)
  await frame(4, pos, false, Math.max(1, 180 - index))
  console.log(index + ' frames recorded')
  const input = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    '12',
    '-i',
    dir + '/%04d.png',
    '-frames:v',
    String(index),
  ]
  execFileSync('ffmpeg', [
    ...input,
    '-vf',
    'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop',
    '0',
    'docs/walkthrough.gif',
  ])
  execFileSync('ffmpeg', [
    ...input,
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '16',
    '-movflags',
    '+faststart',
    'docs/walkthrough.mp4',
  ])
} finally {
  await browser.close()
}
