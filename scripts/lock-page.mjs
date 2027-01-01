// Encrypts a page and its source into p/<id>/ and prints the links.
// Usage: npm run lock -- <section> <slug> [folder]
// The folder has the built index.html and its source. It must be outside this
// public repository. An update can leave it out: then the saved source is used.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { checkPage, isKitPage } from './lib/check.mjs'
import { lockPage } from './lib/locked.mjs'
import { SECTIONS } from './lib/page.mjs'
import { findRecord, newRecord, packRecord, pageFolder, ROOT, saveRecord, SITE, sourceFolder } from './lib/store.mjs'

main()

function main() {
  const [section, slug, folder] = process.argv.slice(2)
  if (!Object.hasOwn(SECTIONS, section ?? '') || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) stop(`Usage: npm run lock -- <${Object.keys(SECTIONS).join('|')}> <lowercase-kebab-case-slug> [folder]`)

  const saved = findRecord((record) => record.section === section && record.slug === slug)
  if (!saved && !folder) stop(`${section}/${slug} is not a locked page yet. Give the folder that has its index.html`)
  const record = saved ?? newRecord(section, slug)
  const source = folder ? resolve(folder) : sourceFolder(record)
  const html = readPage(source)
  saveRecord(record, source)

  const page = pageFolder(record.id)
  mkdirSync(page, { recursive: true })
  writeFileSync(join(page, 'index.html'), lockPage(html, record.key))
  writeFileSync(join(page, 'source.bin'), packRecord(record))
  printLinks(record, Boolean(saved))
}

function readPage(folder) {
  if (!relative(ROOT, folder).startsWith('..')) stop('The folder is in the public repository. Move it out before you lock the page')
  const file = join(folder, 'index.html')
  if (!existsSync(file)) stop(`No index.html in ${folder}`)
  const html = readFileSync(file, 'utf8')
  const { errors } = checkPage(html, file)
  if (isKitPage(html)) errors.push('uses /kit/page.css, which only the site build can fill in. Build the page with dotkit artifact build')

  // The page moves to /p/<id>/ alone, so a file next to it would be lost or public.
  const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1')
  for (const [, url] of markup.matchAll(/<[a-z][^>]*\s(?:src|href|poster)="(?!https?:|data:|mailto:|#|\/)([^"]+)"/gi)) errors.push(`needs the file ${url}. Put it in the page`)
  // Another site's script could read the key and the text.
  if (/<script[^>]+src="(https?:)?\/\//i.test(markup)) errors.push('external script. Put it in the page')
  if (errors.length) stop(errors.map((error) => `error ${file}: ${error}`).join('\n'))
  return html
}

function printLinks(record, isUpdate) {
  const { id, key } = record
  console.log(`Link with key   ${SITE}/p/${id}/#k=${key}
Link only       ${SITE}/p/${id}/
Key             ${key}
Source          ${sourceFolder(record)}
Commit          git add p/${id} && git commit -m "${isUpdate ? 'Update' : 'Add'} locked page"`)
}

function stop(message) {
  console.error(message)
  process.exit(1)
}
