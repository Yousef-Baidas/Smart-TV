// Self-check that Requests reaches the nav as soon as the server says it has Seerr:
//   node --conditions=browser src/ui/components/nav/requests.check.mjs
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { createMemo, createRoot } from 'solid-js'
import { stubUnloadable } from '../../../../scripts/stubUnloadable.mjs'

stubUnloadable()
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }
globalThis.window = globalThis
globalThis.document = { addEventListener() {}, removeEventListener() {} }
globalThis.__status = null
const STUBS = {
  '/services/jellyfinApi.js': `export * from 'moonfin:real-jellyfin'
    export const getServerUrl = () => 'http://tv.local'
    export const getApiKey = () => String(globalThis.__status && globalThis.__status.token)
    export const getServerType = () => 'jellyfin'`,
  '/services/seerrApi.js': `export * from 'moonfin:real-seerr'
    export const setMoonfinConfig = () => {}
    export const getMoonfinStatus = async () => { if (!globalThis.__status.answer) throw new Error('404'); return globalThis.__status.answer }
    export const moonfinPing = async () => null
    export const getMoonfinConfig = async () => null`,
}
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'moonfin:real-jellyfin') return { url: new URL('../../../services/jellyfinApi.js?real', import.meta.url).href, shortCircuit: true }
    if (spec === 'moonfin:real-seerr') return { url: new URL('../../../services/seerrApi.js?real', import.meta.url).href, shortCircuit: true }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    const stub = Object.keys(STUBS).find((path) => url.endsWith(path))
    return stub ? { format: 'module', shortCircuit: true, source: STUBS[stub] } : next(url, ctx)
  },
})
const { getStore } = await import('../../../state/store.js')
const { checkSeerr } = await import('../../../state/seerr.js')
const { navEntries, navVisibility } = await import('./navEntries.js')

const nav = createRoot(() => createMemo(() => navEntries(navVisibility(getStore())).some((e) => e.key === 'discover')))
const after = async (token, answer) => {
  globalThis.__status = { token, answer }
  await checkSeerr(true)
  return nav()
}
assert.equal(await after('a', null), false, 'a server without Moonbase has no Requests')
assert.equal(await after('b', { enabled: false }), false, 'nor has one with Seerr off')
assert.equal(await after('c', { enabled: true, authenticated: false }), true, 'Seerr on shows it, also before the account has signed in to Seerr')
assert.equal(await after('d', { enabled: true, authenticated: true }), true)
assert.equal(await after('e', { enabled: false }), false, 'and it goes when Seerr is switched off')
console.log('requests ok')
