import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { gzipSync } from 'node:zlib'

const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12
const TAG_BYTES = 16

// Makes a page that asks for the key and decrypts itself in the browser.
// The key can also come from #k=<key>.
export function lockPage(html, key) {
  const data = encrypt(gzipSync(html), key)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Locked page</title>
<style>${STYLE}</style>
</head>
<body>
<noscript>Turn on JavaScript to open this page.</noscript>
<main hidden>
<form novalidate>
<h1>This page is locked</h1>
<label for="key">Key</label>
<div class="bar">
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>
<input id="key" placeholder="Paste the key" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="error">
<span class="count"></span>
<button>Open</button>
</div>
<p class="error" id="error" role="alert"></p>
</form>
</main>
<script type="application/octet-stream" id="data">${data.toString('base64')}</script>
<script>(${unlock})()</script>
</body>
</html>
`
}

export function encrypt(data, key) {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, Buffer.from(key, 'base64url'), iv)
  return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()])
}

// Throws when the key is not the key of this data.
export function decrypt(data, key) {
  const decipher = createDecipheriv(ALGORITHM, Buffer.from(key, 'base64url'), data.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES })
  decipher.setAuthTag(data.subarray(-TAG_BYTES))
  return Buffer.concat([decipher.update(data.subarray(IV_BYTES, -TAG_BYTES)), decipher.final()])
}

// Runs in the browser. lockPage puts its source text in the page, so it cannot
// use anything from outside its own body.
function unlock() {
  const KEY_LENGTH = 43
  const main = document.querySelector('main')
  const input = document.getElementById('key')
  const count = document.querySelector('.count')
  const error = document.getElementById('error')

  input.addEventListener('input', () => { showCount(); showError('') })
  document.querySelector('form').addEventListener('submit', (event) => { event.preventDefault(); open(keyIn(input.value)) })
  // A new #k= in the address bar of an open tab does not load the page again.
  addEventListener('hashchange', openFromLink)
  openFromLink()

  function openFromLink() {
    const key = location.hash.startsWith('#k=') ? keyIn(location.hash) : savedKey()
    if (key) open(key)
    else main.hidden = false
  }

  async function open(key) {
    let html
    try {
      html = await decrypt(key)
    } catch {
      main.hidden = false
      input.value = key
      showCount()
      showError(key.length < KEY_LENGTH ? 'This key is not complete' : 'This key does not open the page')
      return
    }
    saveKey(key)
    document.open()
    document.write(html)
    document.close()
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
  }

  async function decrypt(key) {
    const data = bytes(document.getElementById('data').textContent)
    const raw = bytes(key.replaceAll('-', '+').replaceAll('_', '/'))
    const secret = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
    const zipped = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, secret, data.subarray(12))
    return new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  }

  // The reader can paste the key or the full link.
  function keyIn(text) { return text.split('#k=').pop().trim() }
  function bytes(base64) { return Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0)) }
  function showCount() { const { length } = keyIn(input.value); count.textContent = length ? `${length} / ${KEY_LENGTH}` : '' }
  function showError(text) { error.textContent = text; input.setAttribute('aria-invalid', Boolean(text)) }

  // A link to a heading replaces #k= in the address. The saved key keeps a
  // reload of the same tab open. A browser that blocks storage throws here.
  function saveKey(key) { try { sessionStorage.setItem(location.pathname, key) } catch {} }
  function savedKey() { try { return sessionStorage.getItem(location.pathname) } catch { return '' } }
}

const STYLE = `
:root { color-scheme: light dark; --bg: #fff; --text: #1c1d1f; --muted: #646a72; --field: #8b919a;
  --sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif; --mono: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace; }
@media (prefers-color-scheme: dark) { :root { --bg: #111214; --text: #e7e8ea; --muted: #9ba1a9; --field: #6d737b; } }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.5 var(--sans); -webkit-font-smoothing: antialiased; }
main { min-height: 100vh; min-height: 100dvh; display: grid; place-content: center; grid-template-columns: minmax(0, 600px); padding: 24px 16px; text-align: center; }
main[hidden] { display: none; }
form { position: relative; }
h1 { font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -.015em; margin: 0 0 24px; }
label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.bar { display: flex; align-items: center; gap: 12px; padding: 6px 6px 6px 20px; border: 1px solid var(--field); border-radius: 29px; }
.bar:focus-within, .bar:has([aria-invalid=true]) { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
svg { flex: none; width: 20px; height: 20px; color: var(--muted); }
input { flex: 1; min-width: 0; height: 44px; padding: 0; font: 15px/1.5 var(--mono); color: inherit; background: none; border: 0; outline: 0; }
input::placeholder { color: var(--muted); opacity: 1; font-family: var(--sans); }
button { flex: none; height: 44px; padding: 0 20px; font: 560 15px/1 var(--sans); color: var(--bg); background: var(--text); border: 0; border-radius: 22px; cursor: pointer; }
button:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }
.count { flex: none; font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }
.count:empty { display: none; }
.error { position: absolute; left: 0; right: 0; top: 100%; margin: 12px 0 0; font-size: 14px; font-weight: 560; }
@media (max-width: 600px) {
  input { font-size: 16px; }
  .bar { padding-left: 16px; gap: 10px; }
  .bar:has(.count:not(:empty)) svg { display: none; }
}
`
