import { scan, plan, verify } from '../src/engine.js'
import { strict as assert } from 'node:assert'
import { zip } from './fixture.js'
import { performance } from 'node:perf_hooks'

const entries = Array.from({ length: 5000 }, (_, i) => [
  'album-' + Math.floor(i / 100) + '/file-' + i + '.jpg',
  'content-' + (i % 3500),
])
const f = await zip(entries, 'takeout-001.zip', { level: 0, zip64: true })
const start = performance.now(),
  signal = new AbortController().signal
const data = await scan([f], signal)
const scanned = performance.now()
const all = new Set(data.rows.map((r) => r.folder))
const result = plan(data, all)
const planned = performance.now()
assert.equal(result.groups.length, 3500)
assert.equal(result.folders.length, 50)
await verify(data, signal)
assert.equal(plan(data, all, true).unique, result.unique)
console.log({
  entries: 5000,
  unique: result.groups.length,
  scanMs: Math.round(scanned - start),
  planMs: Math.round(planned - scanned),
  verifyAndReplanMs: Math.round(performance.now() - planned),
})

const many = {
  rows: Array.from({ length: 100000 }, (_, i) => ({
    size: 1e6,
    key: (i % 70000) + '-crc',
    folder: 'album-' + Math.floor(i / 100),
  })),
}
const selected = new Set(many.rows.map((r) => r.folder))
const timings = []
for (let i = 0; i < 10; i++) {
  selected.delete('album-' + i)
  const t = performance.now()
  const p = plan(many, selected)
  timings.push(Math.round(performance.now() - t))
  assert.equal(p.unique, 70e9)
}
console.log({ syntheticHeaders: 100000, albums: 1000, toggleMs: timings })
