import { chromium } from 'playwright'
import { icon } from '../src/icons.js'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } })
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  body{background:#0b102e;color:#fff;margin:0;padding:60px 75px;font-family:Arial,sans-serif}
  header,footer,section{display:flex;align-items:center;justify-content:space-between}
  header{font-size:39px;font-weight:700;letter-spacing:-1.6px}
  header span{display:flex;gap:14px;align-items:center}
  svg{width:50px;stroke:#72f1de;stroke-width:1.7;stroke-linejoin:round;fill:none}
  header small{font-size:23px;letter-spacing:0;color:#c5cbea;font-weight:500}
  h1{margin:54px 0 44px;font-size:82px;letter-spacing:-3.7px;line-height:1.04}
  em{color:#69edd7;font-style:normal}
  section{height:65px;gap:4px}
  b{flex:1;border-radius:5px;background:#847bff;height:100%}
  b:nth-child(n+62){background:#69edd7}
  footer{font-size:25px;margin-top:23px;color:#dfe3ff;font-weight:500}
  strong{color:white}
  footer span:last-child{color:#69edd7}
  aside{color:#acb2d7;font-size:19px;margin-top:40px}
  </style><header><span>${icon('layers')}Zipstead</span><small>Google Photos Takeout · Local processing</small></header>
  <h1>Which albums fit<br>on <em>your drive?</em></h1>
  <section>${'<b></b>'.repeat(100)}</section>
  <footer><span><strong>110 GB</strong> unique media</span><span>70 GB duplicate copies</span></footer>
  <aside>Sample library · 180 GB across four folders</aside></html>`)
  await page.screenshot({ path: 'docs/social.png' })
} finally {
  await browser.close()
}
