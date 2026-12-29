import { scan, verify, plan, manifest, exportPlan, suggest } from './engine.js'
import { sample } from './sample.js'
import { copy } from './copy.js'
import { icon } from './icons.js'

const $ = (id) => document.getElementById(id)
let lang = navigator.language.startsWith('zh') ? 1 : 0
let data, selected, verified, report, tab, page, controller
const t = (k) => copy[k][lang]
const fmt = (n) => {
  const u = Math.max(0, Math.min(4, Math.floor(Math.log10(n || 1) / 3)))
  return (n / 1000 ** u).toFixed(u ? 1 : 0) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB'][u]
}
const text = (id, v) => {
  $(id).textContent = v
}
const show = (id, v) => {
  text(id, v)
  $(id).hidden = !v
}
const make = (tag, parent, value) => {
  const el = document.createElement(tag)
  if (value !== undefined) el.textContent = value
  if (parent) parent.append(el)
  return el
}
const limit = 40
const tabs = ['albums', 'parts', 'dupes']
const ruler = document.querySelector('.ruler')
for (let i = 0; i < 127; i++) make('b', ruler)
for (const i of document.querySelectorAll('[data-i]')) i.innerHTML = icon(i.dataset.i)

function load(next) {
  data = next
  verified = false
  selected = new Set(data.rows.map((r) => r.folder))
  $('free').value = data.sample ? '150' : ''
  tab = 'albums'
  page = 0
  show('message', '')
  render()
}

function labels() {
  document.documentElement.lang = lang ? 'zh-CN' : 'en'
  for (const key of [
    'privacy',
    'title',
    'sub',
    'chooseText',
    'freeText',
    'downloadText',
    'cancel',
    ...tabs,
  ])
    text(key, t(key))
  for (const key of ['help', 'reset', 'close', 'prev', 'next']) {
    $(key).title = t(key)
    $(key).setAttribute('aria-label', t(key))
  }
  text('lang', lang ? 'English' : '中文')
  text('guideTitle', t('help'))
  $('details').replaceChildren()
  for (const sentence of t('guide')) make('p', $('details'), sentence)
}

function render() {
  report = plan(data, selected, verified)
  const p = report,
    issues = []
  if (data.missing.length) issues.push(t('missing') + ' · ' + data.missing.join(', '))
  if (data.skipped.length) issues.push(t('skipped') + ' · ' + data.skipped.length)
  const empty = data.rows.filter((r) => !r.size).length
  if (empty) issues.push(t('zero') + ' · ' + empty)
  show('notice', issues.join('\n'))
  text('label', t(verified ? 'exact' : 'label'))
  text('source', data.sample ? t('demo') : data.parts.length + ' ZIP')
  text('unique', fmt(p.unique))
  text('total', t('of') + ' ' + fmt(p.total))
  ruler.classList.toggle('empty', !p.total)
  const kept = Math.round((p.unique / p.total) * ruler.children.length)
  Array.from(ruler.children).forEach((bar, i) => bar.classList.toggle('kept', i < kept))
  text('keep', t('keep') + ' ' + fmt(p.unique))
  text('save', t('save') + ' ' + fmt(p.total - p.unique))
  show('meta', p.extra ? t('meta') + ' ' + fmt(p.extra) : '')
  text('runText', t(verified ? 'nextStep' : 'run'))
  $('run').title = data.sample ? t('wait') : ''
  $('run').disabled = !!controller || !p.count || (verified && !window.showDirectoryPicker)
  text('note', t(verified ? 'exactNote' : 'note'))
  budget()
  table()
}

function budget() {
  const field = $('free')
  const remaining = field.valueAsNumber * 1e9 - report.unique - report.extra
  const negative = remaining < 0
  $('balance').classList.toggle('bad', negative)
  $('balance').replaceChildren()
  show('hint', '')
  if (!field.value || !field.validity.valid) return
  if (!negative) make('i', $('balance')).innerHTML = icon('check')
  $('balance').append(fmt(Math.abs(remaining)) + ' ' + t(negative ? 'short' : 'left'))
  const omit = suggest(report, -remaining)
  if (omit) {
    const name = omit.name || t('root')
    show(
      'hint',
      lang
        ? '可取消勾选「' + name + '」，释放 ' + fmt(omit.delta) + '，即可满足预算。'
        : 'Uncheck “' +
            name +
            '” to free ' +
            fmt(omit.delta) +
            ' and fit the media and JSON within budget.',
    )
  }
  return negative
}

function checkbox(parent, name, checked, handler) {
  const box = make('input', parent)
  box.type = 'checkbox'
  box.setAttribute('aria-label', name)
  box.checked = checked
  box.disabled = !!controller
  box.onchange = () => {
    handler(box.checked)
    show('message', '')
    render()
    const index = report.folders.findIndex((f) => f.name === name)
    if (index < 0) $('head').querySelector('input')?.focus({ preventScroll: true })
    else $('body').querySelectorAll('input')[index % limit]?.focus({ preventScroll: true })
  }
  return box
}

function table() {
  for (const k of tabs) {
    $(k).classList.toggle('active', tab === k)
    $(k).setAttribute('aria-pressed', tab === k)
  }
  const rows =
    tab === 'albums'
      ? report.folders
      : tab === 'parts'
        ? data.parts
        : report.groups.filter((g) => g.length > 1)
  const headers = {
    albums: ['folder', 'files', 'size', 'delta'],
    parts: ['zip', 'files', 'size', 'bytes'],
    dupes: ['name', 'copies', 'unit', 'saved'],
  }
  $('head').replaceChildren()
  $('body').replaceChildren()
  const tr = make('tr', $('head'))
  for (const key of headers[tab]) {
    const th = make('th', tr)
    if (key === 'folder') {
      const label = make('label', th)
      const box = checkbox(label, t('all'), selected.size === rows.length, (yes) => {
        selected = new Set(yes ? rows.map((f) => f.name) : [])
      })
      box.indeterminate = selected.size > 0 && selected.size < rows.length
      label.append(t(key))
    } else th.textContent = t(key)
  }
  for (const r of rows.slice(page * limit, (page + 1) * limit)) {
    const tr = make('tr', $('body')),
      first = make('td', tr)
    let values
    if (tab === 'albums') {
      const label = make('label', first)
      label.className = 'cell'
      tr.classList.toggle('off', !r.active)
      checkbox(label, r.name || t('root'), r.active, (yes) =>
        yes ? selected.add(r.name) : selected.delete(r.name),
      )
      make('i', label).innerHTML = icon('folder')
      make('span', label, r.name.replace(/^Takeout\/Google Photos\//i, '') || t('root'))
      values = [
        r.count.toLocaleString('en-US'),
        fmt(r.bytes),
        (r.delta ? (r.active ? '−' : '+') : '') + fmt(r.delta),
      ]
    } else if (tab === 'parts') {
      first.textContent = r.name
      values = [r.count.toLocaleString('en-US'), fmt(r.media), fmt(r.bytes)]
    } else {
      const details = make('details', first)
      make('summary', details, r[0].name)
      make('div', details, r.map((x) => x.zip + ' / ' + x.path).join('\n')).className = 'small'
      values = [r.length, fmt(r[0].size), fmt((r.length - 1) * r[0].size)]
    }
    for (const v of values) make('td', tr, v)
  }
  if (!rows.length) make('td', make('tr', $('body')), t('empty')).colSpan = 4
  $('pages').hidden = rows.length <= limit
  $('prev').disabled = page === 0
  $('next').disabled = (page + 1) * limit >= rows.length
  text('page', page + 1 + ' / ' + Math.ceil(rows.length / limit))
}

async function job(kind, fn) {
  if (controller) return
  controller = new AbortController()
  const signal = controller.signal
  for (const id of ['run', 'reset', 'choose', 'download', 'lang']) $(id).disabled = true
  $('task').hidden = false
  show('message', '')
  table()
  let last = -Infinity
  const tick = (done, total) => {
    const now = performance.now()
    if (now - last < 100 && done !== total) return
    last = now
    $('progress').value = done / (total || 1)
    text('stage', t(kind) + ' · ' + Math.floor($('progress').value * 100) + '%')
  }
  tick(0, 1)
  let error = ''
  try {
    await fn(signal, tick)
  } catch (e) {
    if (e.name === 'AbortError' && !signal.aborted && kind === 'writing') return
    error = signal.aborted ? t('stopped') : copy[e.message] ? t(e.message) : t('fail') + ' ' + e.message
    if (kind === 'writing') error += ' ' + t('partial')
  } finally {
    controller = null
    $('task').hidden = true
    for (const id of ['reset', 'choose', 'download', 'lang']) $(id).disabled = false
    render()
    if (error)
      show(
        'notice',
        error + (kind === 'read' ? ' ' + t('unchanged') : '') + '\n' + $('notice').textContent,
      )
  }
}

const openFiles = (files) => job('read', async (signal, tick) => load(await scan(files, signal, tick)))
$('choose').onclick = () => $('files').click()
$('files').onchange = (event) => {
  const files = [...event.target.files]
  event.target.value = ''
  if (files.length) openFiles(files)
}
document.ondragover = (e) => {
  e.preventDefault()
  document.body.classList.add('drag')
}
document.ondragleave = () => document.body.classList.remove('drag')
document.ondrop = (e) => {
  e.preventDefault()
  document.body.classList.remove('drag')
  if (!controller) openFiles([...e.dataTransfer.files])
}
$('run').onclick = () => {
  if (data.sample) {
    show('message', t('wait'))
    $('files').click()
    return
  }
  if (!verified)
    return job('checking', async (signal, tick) => {
      await verify(data, signal, tick)
      verified = true
      show('message', t(window.showDirectoryPicker ? 'verified' : 'noWrite'))
    })
  if (!$('free').reportValidity()) return
  if (budget()) {
    show('notice', t('tooSmall'))
    return
  }
  job('writing', async (signal, tick) => {
    const dir = await window.showDirectoryPicker({ mode: 'readwrite' })
    const folder = await exportPlan(data, report, dir, signal, tick)
    show('message', t('done') + ' · ' + folder)
  })
}
$('download').onclick = () => {
  const a = make('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(manifest(data, report))], { type: 'application/json' }),
  )
  a.download = 'zipstead-' + (data.sample ? 'sample' : verified ? 'verified' : 'estimate') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('cancel').onclick = () => controller?.abort()
$('reset').onclick = () => load(sample())
$('lang').onclick = () => {
  lang = 1 - lang
  labels()
  show('message', '')
  render()
}
$('help').onclick = () => $('guide').showModal()
$('close').onclick = () => $('guide').close()
$('free').oninput = () => {
  if ($('notice').textContent === t('tooSmall')) render()
  else budget()
}
for (const k of tabs)
  $(k).onclick = () => {
    tab = k
    page = 0
    table()
  }
$('prev').onclick = () => {
  page--
  table()
}
$('next').onclick = () => {
  page++
  table()
}
labels()
load(sample())
