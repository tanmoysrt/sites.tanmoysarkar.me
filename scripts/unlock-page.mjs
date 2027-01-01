// Gets the source of a locked page, to change it.
// Usage: npm run unlock -- <link or key>
// A link without #k= works only when this machine has the key.
import { findRecord, restoreRecord, sourceFolder } from './lib/store.mjs'

main()

function main() {
  const text = (process.argv[2] ?? '').trim()
  if (!text) stop('Usage: npm run unlock -- <link or key>')
  const key = keyOf(text)
  if (!key) stop('This machine does not have the key of this page. Ask for the key or the link with #k=')
  const record = restoreRecord(key)
  if (!record) stop('This key does not open a page in p/. Pull main, then check the key')
  console.log(`Page     ${record.section}/${record.slug}
Source   ${sourceFolder(record)}
Update   npm run lock -- ${record.section} ${record.slug}`)
}

function keyOf(text) {
  if (text.includes('#k=')) return text.split('#k=').pop()
  const id = text.match(/\/p\/([a-z0-9]+)/)?.[1]
  return id ? findRecord((record) => record.id === id)?.key : text
}

function stop(message) {
  console.error(message)
  process.exit(1)
}
