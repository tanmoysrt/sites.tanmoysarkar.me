// The local record of each locked page: its id, section, slug, key and source.
// It is outside the public repository. source.bin is its encrypted copy in p/<id>/.
import { execFileSync } from 'node:child_process'
import { randomBytes, randomInt } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { decrypt, encrypt } from './locked.mjs'

export const ROOT = resolve(import.meta.dirname, '../..')
export const SITE = 'https://sites.tanmoysarkar.me'
const STORE = join(homedir(), '.local/share/tanmoy-publish')

export function findRecord(matches) {
  return folders(STORE)
    .map((id) => join(STORE, id, 'page.json'))
    .filter(existsSync)
    .map(readRecord)
    .find(matches)
}

export function newRecord(section, slug) {
  const id = Array.from({ length: 8 }, () => randomInt(36).toString(36)).join('')
  return { id, section, slug, key: randomBytes(32).toString('base64url') }
}

export function saveRecord(record, source) {
  const target = sourceFolder(record)
  mkdirSync(recordFolder(record.id), { recursive: true, mode: 0o700 })
  writeFileSync(join(recordFolder(record.id), 'page.json'), `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 })
  if (source !== target) cpSync(source, target, { recursive: true })
}

export function packRecord(record) {
  const files = execFileSync('tar', ['-cz', '-C', recordFolder(record.id), 'page.json', 'source'], { maxBuffer: 2 ** 30 })
  return encrypt(files, record.key)
}

// Gets the published source of the page that the key opens. The local source
// can have edits that are not published, so it moves to source.old.
export function restoreRecord(key) {
  for (const id of folders(join(ROOT, 'p'))) {
    const files = unpack(id, key)
    if (!files) continue
    const folder = recordFolder(id)
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    if (existsSync(join(folder, 'source'))) {
      rmSync(join(folder, 'source.old'), { recursive: true, force: true })
      renameSync(join(folder, 'source'), join(folder, 'source.old'))
    }
    execFileSync('tar', ['-xz', '-C', folder], { input: files })
    return readRecord(join(folder, 'page.json'))
  }
  return undefined
}

export function pageFolder(id) {
  return join(ROOT, 'p', id)
}

export function sourceFolder(record) {
  return join(recordFolder(record.id), 'source')
}

function recordFolder(id) {
  return join(STORE, id)
}

function unpack(id, key) {
  try {
    return decrypt(readFileSync(join(pageFolder(id), 'source.bin')), key)
  } catch {
    return undefined // The key is for another page.
  }
}

function readRecord(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function folders(parent) {
  return existsSync(parent) ? readdirSync(parent) : []
}
