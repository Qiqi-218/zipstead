import { ZipWriter, Uint8ArrayWriter, Uint8ArrayReader } from '@zip.js/zip.js/lib/zip-core-native.js'

export async function zip(entries, name = 'takeout-001.zip', options = {}) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, ...options })
  for (const [path, content] of entries) {
    await writer.add(
      'Takeout/Google Photos/' + path,
      new Uint8ArrayReader(typeof content === 'string' ? new TextEncoder().encode(content) : content),
    )
  }
  return new File([await writer.close()], name, { type: 'application/zip' })
}

export const fixtures = () =>
  Promise.all([
    zip(
      [
        ['Photos from 2026/a.jpg', 'ABCD'],
        ['Photos from 2026/clip.mp4', 'abcdefghij'],
        ['Photos from 2026/a.jpg.json', '{}'],
        ['Photos from 2026/other.txt', 'ignore'],
      ],
      'takeout-001.zip',
      { zip64: true },
    ),
    zip(
      [
        ['旅行/a.jpg', 'DCBA'],
        ['旅行/renamed.jpg', 'ABCD'],
        ['旅行/clip.mp4', 'abcdefghij'],
        ['旅行/相册.json', '{"x":2}'],
      ],
      'takeout-003.zip',
      { level: 0 },
    ),
  ])
