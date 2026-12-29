// Synthetic archive headers. They never enter the verifier or filesystem.
export function sample() {
  const rows = [],
    parts = []
  const names = ['Photos from 2025', 'Summer in Kyoto', 'Family', 'Weekend trips']
  const add = (key, folder, gb, name, part) => {
    const zip = 'takeout-demo-00' + part + '.zip'
    const size = Math.round(gb * 1e9)
    rows.push({ key, folder, size, zip, name, path: folder + '/' + name })
    parts[part - 1] ??= { name: zip, bytes: 0, count: 0, media: 0, json: 0 }
    const archive = parts[part - 1]
    archive.count++
    archive.media += size
    archive.bytes += size
  }
  const shared = [22, 31, 17],
    extra = [22, 6, 8, 4]
  names.forEach((folder, i) => {
    add('u' + i, folder, extra[i], ['Garden.mov', 'Station.mp4', 'Picnic.mov', 'Train.mp4'][i], i + 1)
    if (i) {
      const name = ['', 'Kyoto.mov', 'Birthday.mp4', 'Hike.mov'][i]
      add('s' + i, names[0], shared[i - 1], name, 1)
      add('s' + i, folder, shared[i - 1], name, i + 1)
    }
  })
  return { rows, parts, sample: true, skipped: [], missing: [] }
}
