import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { scan, plan, verify, manifest, exportPlan, gaps, suggest } from '../src/engine.js'
import { fixtures, zip } from './fixture.js'
import { sample } from '../src/sample.js'

const signal = new AbortController().signal
const fresh = async () => scan(await fixtures(), signal)
test('budget suggests the smallest sufficient change, without silently editing the selection', () => {
  const d = sample(),
    p = plan(d, all(d))
  assert.equal(suggest(p, 5e9).delta, 6e9)
  assert.equal(suggest(p, 22e9).delta, 22e9)
  assert.equal(suggest(p, 23e9), undefined)
  assert.equal(p.unique, 110e9)
})
test('multi-chunk ZIP64 payload verifies against independent SHA-256', async () => {
  const content = new Uint8Array(8 * 1024 * 1024 + 123).map((_, i) => i % 251)
  const archive = await zip([['A/large.mov', content]], undefined, { zip64: true })
  const d = await scan([archive], signal)
  let ticks = 0
  await verify(d, signal, () => ticks++)
  assert.ok(ticks > 1)
  assert.equal(d.rows[0].hash, createHash('sha256').update(content).digest('hex'))
})
const all = (d) => new Set(d.rows.map((r) => r.folder))
test('read ZIP64, stored and deflated parts without trusting their ordering', async () => {
  const data = await scan((await fixtures()).reverse(), signal)
  assert.deepEqual(data.missing, ['takeout-002.zip'])
  assert.equal(data.skipped.length, 1)
  const p = plan(data, all(data))
  assert.deepEqual([p.total, p.unique, p.count, p.extra], [32, 18, 5, 9])
  assert.equal(p.groups.length, 3)
  assert.deepEqual(
    p.folders.map((f) => f.delta),
    [2, 11],
  )
  assert.equal(manifest(data, p).state, 'estimate')
  await assert.rejects(exportPlan(data, p, null, signal), /UNVERIFIED/)
})
test('same name with different content stays distinct, renamed copies coalesce', async () => {
  const d = await fresh()
  await verify(d, signal)
  const m = manifest(d, plan(d, all(d), true), true)
  assert.equal(m.media.length, 3)
  assert.equal(m.sidecars.length, 2)
  const a = m.media.find((r) => r.sha256 === createHash('sha256').update('ABCD').digest('hex'))
  assert.deepEqual(
    a.sources.map((r) => r.path.split('/').pop()),
    ['a.jpg', 'renamed.jpg'],
  )
  assert.equal(new Set(m.media.map((r) => r.output)).size, 3)
  assert.equal(m.media[2].sources.length, 1)
})
test('a false CRC candidate is split after content verification', async () => {
  const d = await fresh()
  for (const r of d.rows) r.key = 'synthetic-match'
  assert.equal(plan(d, all(d)).groups.length, 1)
  await verify(d, signal)
  assert.equal(plan(d, all(d), true).groups.length, 3)
})
test('space change equals recalculated result for every folder and every subset', () => {
  const d = sample(),
    names = [...all(d)]
  const bytes = (p) => p.unique + p.extra
  for (let mask = 0; mask < 2 ** names.length; mask++) {
    const selection = new Set(names.filter((_, i) => mask & (1 << i)))
    const p = plan(d, selection)
    for (const f of p.folders) {
      const toggled = new Set(selection)
      if (f.active) toggled.delete(f.name)
      else toggled.add(f.name)
      assert.equal(bytes(plan(d, toggled)), bytes(p) + (f.active ? -1 : 1) * f.delta)
    }
  }
})
test('exclude unselected folders and their JSON, even when they have the first copy', async () => {
  const d = await fresh()
  await verify(d, signal)
  const p = plan(d, new Set(['Takeout/Google Photos/旅行']), true)
  assert.equal(p.unique, 18)
  assert.equal(p.extra, 7)
  assert.ok(manifest(d, p).media.every((r) => r.sources.every((s) => s.path.includes('旅行'))))
})
test('duplicates inside one album count once on toggle', async () => {
  const d = await scan(
    [
      await zip([
        ['A/x.jpeg', 'a'],
        ['A/y.heic', 'a'],
      ]),
    ],
    signal,
  )
  for (const sel of [all(d), new Set()]) assert.equal(plan(d, sel).folders[0].delta, 1)
})
test('corrupted payload fails verification', async () => {
  const f = await zip([['A/x.jpg', 'synthetic-data']], undefined, { level: 0 })
  const bytes = Buffer.from(await f.arrayBuffer())
  const offset = bytes.indexOf('synthetic-data')
  assert.ok(offset > 0)
  bytes[offset] ^= 1
  const d = await scan([new File([bytes], f.name)], signal)
  await assert.rejects(verify(d, signal), /signature|crc|invalid/i)
})
test('abort, invalid archive, duplicate ZIP names and empty media fail explicitly', async () => {
  const stop = AbortSignal.abort(),
    files = await fixtures()
  await assert.rejects(scan(files, stop), { name: 'AbortError' })
  await assert.rejects(verify(await fresh(), stop), { name: 'AbortError' })
  await assert.rejects(scan([new File(['abc'], 'bad.zip')], signal), /bad.zip/)
  await assert.rejects(scan([files[0], files[0]], signal), /SAME_ZIP/)
  await assert.rejects(scan([await zip([['json/metadata.json', '{}']])], signal), /NO_MEDIA/)
})
test('gaps stay scoped to a single export prefix', () => {
  assert.deepEqual(gaps(['takeout-a-001.zip', 'takeout-b-002.zip', 'misc.zip']), ['takeout-b-001.zip'])
})
test('writer rejects a changed payload on the second read and never completes the map', async () => {
  const d = await fresh()
  await verify(d, signal)
  const p = plan(d, all(d), true)
  p.groups[0][0].hash = 'changed'
  const files = []
  const dir = {
    keys: async function* () {},
    getDirectoryHandle: async () => dir,
    getFileHandle: async (name) => {
      files.push(name)
      return {
        createWritable: async () => ({
          write: async () => {},
          abort: async () => {},
          close: async () => {},
        }),
      }
    },
  }
  await assert.rejects(exportPlan(d, p, dir, signal), /MISMATCH/)
  assert.equal(files.length, 1)
  assert.ok(!files.includes('albums.json'))
})
