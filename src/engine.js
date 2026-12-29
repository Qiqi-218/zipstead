import { BlobReader, ZipReader, configure } from '@zip.js/zip.js/lib/zip-core-native.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'

configure({ useWebWorkers: false, useCompressionStream: true, chunkSize: 256 * 1024 })
const media = new Set(
  (
    'jpg jpeg heic heif avif jxl png webp gif bmp tif tiff ico dng cr2 cr3 arw nef nrw rw2 raf orf pef srw raw x3f ' +
    'mov mp4 m4v mpg mpeg mkv webm 3gp 3gpp 3g2 avi mts m2ts m2t ts wmv flv mod tod asf vob divx mxf mpeg4 jfif jpe mp mpo'
  ).split(' '),
)

export function gaps(names) {
  const sets = new Map(),
    issues = []
  for (const name of names) {
    const match = name.match(/^(takeout.*-)(\d{3,6})\.zip$/i)
    if (!match) continue
    const [, prefix, n] = match
    const next = sets.get(prefix) ?? 1
    if (+n > next)
      issues.push(
        prefix + String(next).padStart(n.length, '0') + (+n > next + 1 ? '…' + (+n - 1) : '') + '.zip',
      )
    sets.set(prefix, Math.max(next, +n + 1))
  }
  return issues
}

// Suggest the smallest single omission that brings the payload under budget.
// Keep the decision with the user and never propose an empty media export.
export function suggest(p, deficit) {
  if (!(deficit > 0)) return
  let best
  for (const f of p.folders) {
    if (f.active && f.count < p.count && f.delta >= deficit && (!best || f.delta < best.delta)) best = f
  }
  return best
}

export async function scan(files, signal, progress = () => {}) {
  const parts = [],
    rows = [],
    skipped = []
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  if (!sorted.length || sorted.some((f) => !/\.zip$/i.test(f.name))) throw Error('ZIP_ONLY')
  if (new Set(sorted.map((f) => f.name)).size !== sorted.length) throw Error('SAME_ZIP')
  let expanded = 0
  for (const file of sorted) {
    signal.throwIfAborted()
    const part = { name: file.name, bytes: file.size, count: 0, media: 0, json: 0 }
    parts.push(part)
    const reader = new ZipReader(new BlobReader(file), { strictness: 'strict' })
    try {
      for await (const entry of reader.getEntriesGenerator({ signal })) {
        signal.throwIfAborted()
        if (entry.directory) continue
        const path = entry.filename,
          name = path.split('/').pop()
        const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : ''
        const size = entry.uncompressedSize
        if (
          (!media.has(ext) && ext !== 'json') ||
          path.startsWith('__MACOSX/') ||
          name.startsWith('._')
        ) {
          skipped.push({ zip: file.name, path, size })
          continue
        }
        if (entry.encrypted || ![0, 8].includes(entry.compressionMethod)) throw Error('UNSUPPORTED')
        expanded += size
        if (
          !Number.isSafeInteger(expanded) ||
          size < 0 ||
          size > 1e12 ||
          size > 1e7 + 1000 * entry.compressedSize ||
          rows.length >= 500000
        )
          throw Error('LIMIT')
        const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''
        const json = ext === 'json'
        rows.push({
          zip: file.name,
          path,
          folder,
          name,
          ext,
          size,
          json,
          entry,
          key: size + '-' + entry.signature,
        })
        if (json) part.json += size
        else {
          part.count++
          part.media += size
        }
        if (rows.length % 500 === 0) progress(parts.length - 1, sorted.length, rows.length)
      }
    } catch (err) {
      signal.throwIfAborted()
      throw new Error(file.name + ' — ' + err.message)
    } finally {
      await reader.close()
    }
    progress(parts.length, sorted.length, rows.length)
  }
  if (!parts.some((p) => p.count)) throw Error('NO_MEDIA')
  return { parts, rows, skipped, missing: gaps(parts.map((p) => p.name)) }
}

// A folder only costs the bytes that disappear when we remove it, or appear
// when we add it. Group before summing, so one copy in 3 albums is counted once.
export function plan(data, selected, verified = false) {
  const folders = new Map(),
    byKey = new Map(),
    groups = [],
    json = []
  let total = 0,
    unique = 0,
    extra = 0,
    count = 0
  for (const row of data.rows) {
    let f = folders.get(row.folder)
    if (!f) {
      f = { name: row.folder, active: selected.has(row.folder), count: 0, bytes: 0, delta: 0 }
      folders.set(row.folder, f)
    }
    if (row.json) {
      f.delta += row.size
      if (f.active) {
        json.push(row)
        extra += row.size
      }
      continue
    }
    f.count++
    f.bytes += row.size
    const key = verified ? row.hash : row.key
    if (!key) throw Error('UNVERIFIED')
    if (!byKey.has(key)) byKey.set(key, [])
    byKey.get(key).push(row)
  }
  for (const all of byKey.values()) {
    const copies = all.filter((r) => selected.has(r.folder))
    const size = all[0].size
    if (copies.length) {
      total += size * copies.length
      count += copies.length
      unique += size
      groups.push(copies)
      if (copies.every((r) => r.folder === copies[0].folder)) folders.get(copies[0].folder).delta += size
    } else {
      for (const folder of new Set(all.map((r) => r.folder))) folders.get(folder).delta += size
    }
  }
  return { verified, folders: [...folders.values()], groups, json, unique, total, extra, count }
}

async function stream(row, signal, onBytes, sink) {
  const hash = sha256.create()
  let size = 0
  try {
    await row.entry.getData(
      new WritableStream({
        async write(chunk) {
          signal.throwIfAborted()
          size += chunk.length
          if (size > row.size) throw Error('SIZE')
          hash.update(chunk)
          if (sink) await sink.write(chunk)
          onBytes(chunk.length)
        },
      }),
      { signal, checkSignature: true },
    )
    signal.throwIfAborted()
    const digest = bytesToHex(hash.digest())
    if (size !== row.size || (row.hash && digest !== row.hash)) throw Error('MISMATCH')
    if (sink) await sink.close()
    return digest
  } catch (e) {
    if (sink) await sink.abort().catch(() => {})
    signal.throwIfAborted()
    throw Error(row.zip + ' / ' + row.path + ' — ' + e.message)
  }
}

export async function verify(data, signal, progress = () => {}) {
  const total = data.rows.reduce((v, r) => v + r.size, 0)
  let done = 0
  for (const row of data.rows) {
    signal.throwIfAborted()
    row.hash = await stream(row, signal, (n) => progress((done += n), total))
  }
}

function outputName(row, i) {
  // No archive paths, directory separators or device names reach the filesystem.
  const stem = row.name.slice(0, -row.ext.length - 1).replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_')
  return (
    (row.json ? 'json/' : 'media/') +
    String(i + 1).padStart(6, '0') +
    '-' +
    [...stem].slice(0, 54).join('') +
    '.' +
    row.ext
  )
}

export function manifest(data, p, exported = false) {
  const source = ({ zip, path }) => ({ zip, path })
  const record = (copies, i) => ({
    bytes: copies[0].size,
    sha256: p.verified ? copies[0].hash : undefined,
    output: exported ? outputName(copies[0], i) : undefined,
    sources: copies.map(source),
  })
  return {
    format: 'zipstead/1',
    sample: !!data.sample,
    state: exported ? 'exported' : p.verified ? 'verified' : 'estimate',
    match: p.verified ? 'SHA-256' : 'uncompressed size + CRC32 (candidates only)',
    parts: data.parts,
    possibleMissingParts: data.missing,
    skipped: data.skipped,
    selectedFolders: p.folders.filter((f) => f.active).map((f) => f.name),
    media: p.groups.map(record),
    sidecars: p.json.map((r, i) => record([r], i)),
  }
}

export async function exportPlan(data, p, dir, signal, progress = () => {}) {
  if (!p.verified || !p.groups.length || data.sample) throw Error('UNVERIFIED')
  const folder = 'Zipstead-' + crypto.randomUUID().slice(0, 12)
  for await (const key of dir.keys())
    if (key.toLowerCase() === folder.toLowerCase()) throw Error('EXISTS')
  const root = await dir.getDirectoryHandle(folder, { create: true })
  const total = p.unique + p.extra
  let done = 0
  const write = async (dir, name) => {
    signal.throwIfAborted()
    const file = await dir.getFileHandle(name, { create: true })
    return file.createWritable()
  }
  for (const list of [p.groups.map((g) => g[0]), p.json]) {
    if (!list.length) continue
    const sub = await root.getDirectoryHandle(list[0].json ? 'json' : 'media', { create: true })
    for (const [i, row] of list.entries()) {
      const sink = await write(sub, outputName(row, i).split('/')[1])
      await stream(row, signal, (n) => progress((done += n), total), sink)
    }
  }
  // A completed map is written last. Partial exports must not be trusted.
  const content = JSON.stringify(manifest(data, p, true))
  const map = await write(root, 'albums.json')
  await map.write(content)
  await map.close()
  return folder
}
