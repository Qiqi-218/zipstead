// Build the GitHub Pages entry point from the exact standalone distribution.
// Keep the reader, verifier, exporter and sample identical to the download.
import { readFile, writeFile } from 'node:fs/promises'

const app = await readFile('Zipstead.html', 'utf8')
const repo = 'https://github.com/Qiqi-218/zipstead'
const site = 'https://qiqi-218.github.io/zipstead/'
const description =
  'How much disk space do your Google Photos Takeout ZIPs need? Compare overlapping albums locally, verify duplicates and export one copy with a folder map.'
const tag = '<title>Zipstead · Takeout space planner</title>'
const additions = `
<title>Google Photos Takeout space planner · Zipstead</title>
<meta name="description" content="${description}">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%233627ec'/%3E%3Cpath d='M5 12 16 7l11 5-11 5zM5 16l11 5 11-5M5 20l11 5 11-5' fill='none' stroke='white' stroke-width='2'/%3E%3C/svg%3E">
<link rel="canonical" href="${site}">
<meta property="og:type" content="website">
<meta property="og:title" content="Which Google Photos albums fit on your drive?">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${site}">
<meta property="og:image" content="${site}social.png">
<meta name="twitter:card" content="summary_large_image">
<style>
nav a,.page-links a,#example {color:var(--accent);text-decoration:none;font-weight:600}
nav a{display:inline-flex;align-items:center;gap:.4em}
nav a:hover,.page-links a:hover,#example:hover{text-decoration:underline}
nav a svg{width:1.1em;height:1.1em}
#example{border-right:1px solid #b5bfd1;padding-right:.85em}
.page-links{display:flex;flex-wrap:wrap;gap:.6em 1.5em;padding:.4em 0 1.5em;font-size:.9em}
:lang(zh) .en,html:lang(en) .zh{display:none}
@media(max-width:680px){nav>span{display:none}nav{gap:.9em}.tag{gap:.5em}#example{padding-right:.5em}
.row{flex-wrap:wrap;gap:.3em}nav a{font-size:.88em}.page-links{font-size:.84em}}
</style>`
const star = `<a href="${repo}" rel="noreferrer" target="_blank" aria-label="Zipstead on GitHub"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.4 7 .95-5.05 5 1.24 7-6.29-3.3-6.29 3.3 1.24-7-5.05-5 7-.95z"/></svg>GitHub</a>`
const button = `<button hidden id="example"><span class="en">Try 95 GB</span><span class="zh">试算 95 GB</span></button>`
const links = `<div class="page-links">
<a href="${repo}/releases/latest/download/Zipstead.html"><span class="en">Download offline HTML</span><span class="zh">下载离线版</span></a>
<a href="${repo}#what-you-get" target="_blank" rel="noreferrer"><span class="en">How it works</span><span class="zh">工作原理</span></a>
<a href="${repo}/issues" target="_blank" rel="noreferrer"><span class="en">Report a problem</span><span class="zh">反馈问题</span></a>
</div>`
const demo = `<script>
{
  const example = document.getElementById('example')
  const source = document.getElementById('source')
  const sync = () => {example.hidden = !['Sample data','示例数据'].includes(source.textContent)}
  new MutationObserver(sync).observe(source,{childList:true})
  sync()
  example.onclick = () => {
    document.getElementById('reset').click()
    const free = document.getElementById('free')
    free.value='95'
    free.dispatchEvent(new Event('input'))
  }
}
</script>`
if (!app.includes(tag) || !app.includes('id="source"')) throw Error('Standalone markup changed')
const page = app
  .replace(tag, additions)
  .replace('<nav>', '<nav>' + star)
  .replace('<span id="source">', button + '<span id="source">')
  .replace('</main>', links + '</main>')
  .replace('</body>', demo + '</body>')
await writeFile('docs/index.html', page)
await writeFile('docs/.nojekyll', '')
