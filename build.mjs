import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const read = (name) => readFile(name, 'utf8')
const bundle = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  minify: true,
  charset: 'utf8',
  format: 'iife',
  target: 'es2022',
  legalComments: 'inline',
})
const licenses = await Promise.all(
  ['@zip.js/zip.js', '@noble/hashes'].map(
    async (name) => name + '\n' + (await read('node_modules/' + name + '/LICENSE')),
  ),
)
licenses.unshift(await read('LICENSE'))
const css = await read('src/style.css')
const page = (await read('src/page.html'))
  .replace('/*STYLE*/', () => css)
  .replace('/*CODE*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--LICENSES-->', () => '<!--\n' + licenses.join('\n') + '\n-->')
await writeFile('Zipstead.html', page.replaceAll('\r\n', '\n'))
