import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { mock } from 'node:test'

const STUBS = {
  jellyfinApi: `export const getServerUrl = () => 'http://server'
    export const api = { getPublicInfo: async () => { if (!globalThis.answers) throw new Error('down') } }`,
  store: 'export const getStore = () => ({})',
  shellState: `export const shell = { offline: false }, shellApp = () => null`,
}
registerHooks({
  resolve(spec, ctx, next) {
    const stub = STUBS[spec.split('/').pop().replace('.js', '')]
    return stub ? { url: 'data:text/javascript,' + encodeURIComponent(stub), shortCircuit: true } : next(spec, ctx)
  },
})
globalThis.window = new EventTarget()
globalThis.document = new EventTarget()
Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true })
mock.timers.enable({ apis: ['setTimeout'] })
const pass = async (ms) => {
  mock.timers.tick(ms)
  await new Promise(setImmediate)
}

const { shell } = await import('./shellState.js')
const { startConnection } = await import('./connection.js')
startConnection()
await pass(0)
assert.equal(shell.offline, true)
await pass(5000)
assert.equal(shell.offline, true)
globalThis.answers = true
await pass(5000)
assert.equal(shell.offline, false, 'the screen goes once the server answers, with no press')

globalThis.answers = false
window.dispatchEvent(new Event('offline'))
await pass(0)
assert.equal(shell.offline, true)
window.dispatchEvent(new Event('online'))
await pass(5000)
assert.equal(shell.offline, false, 'and stays away once the TV reports its network')
console.log('connection ok')
