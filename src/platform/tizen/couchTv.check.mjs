import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { mock } from 'node:test'

const STUBS = {
  jellyfinApi: `export const getServerUrl = () => 'http://server', getUserId = () => 'u', getServerType = () => 'jellyfin'
    export const userRoutes = { resume: () => 'resume?', latest: () => 'latest?' }`,
  parentalControls: 'export const withoutBlockedItems = (items) => items',
  browseCache: 'export const appHidden = () => false, onBrowseRefresh = (fn) => (globalThis.browseRefresh = fn)',
  settings: 'export const all = () => ({})',
  kidsMode: 'export const isKidsMode = () => false',
  smarthub: `export const getTileImageUrl = () => ''
    export const apiRequest = async (path) => (globalThis.reads.push(path.split('?')[0]), path.startsWith('resume') ? { Items: [] } : [])`,
}
registerHooks({
  resolve(spec, ctx, next) {
    const stub = STUBS[spec.split('/').pop()]
    if (stub) return { url: 'data:text/javascript,' + encodeURIComponent(stub), shortCircuit: true }
    return next(spec.startsWith('.') && !/\.m?js$/.test(spec) ? spec + '.js' : spec, ctx)
  },
})
globalThis.reads = []
globalThis.tizen = {}
globalThis.window = new EventTarget()
globalThis.fetch = async () => {}
mock.timers.enable({ apis: ['setTimeout'] })
const pass = async (ms) => {
  mock.timers.tick(ms)
  await new Promise(setImmediate)
}

const { markHomeReady } = await import('../../utils/homeReady.js')
const { playbackStopping } = await import('../../utils/playbackStarts.js')
const { initCouchTv } = await import('./couchTv.js')

markHomeReady()
initCouchTv()
await pass(5000)
assert.deepEqual(reads.splice(0), ['resume', 'latest'], 'Home that was ready first is still heard')

let answer
playbackStopping(new Promise((resolve) => (answer = resolve)))
browseRefresh({ played: true })
await pass(5000)
assert.deepEqual(reads, [], 'the list waits for the server to have the stop')
answer()
await pass(0)
assert.deepEqual(reads.splice(0), ['resume', 'latest'])

playbackStopping(Promise.reject(new Error('offline')))
browseRefresh({ played: true })
await pass(5000)
assert.deepEqual(reads, ['resume', 'latest'], 'a stop that failed holds nothing')
console.log('couchTv ok')
