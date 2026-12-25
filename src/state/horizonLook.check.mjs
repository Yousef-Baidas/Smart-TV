// Self-check that the Horizon look reaches a TV that already has settings, and that it stays a choice:
//   node --conditions=browser src/state/horizonLook.check.mjs
// The settings saved here are the ones the family's TV holds, and the server's profile holds them too.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import { stubUnloadable } from '../../scripts/stubUnloadable.mjs'

stubUnloadable()
const OLD = { navbarPosition: 'left', featuredBarStyle: 'banner', visualTheme: 'glass', customThemeId: 'glass', focusBorderColor: '#ffffff', blurScale: 25 }
globalThis.__server = { profile: null, pushes: [] }
const src = fileURLToPath(new URL('..', import.meta.url))
const STUBS = {
  'services/storage.js': `const data = (globalThis.__storage = {})
    export const getFromStorage = async (k) => (k in data ? JSON.parse(data[k]) : null)
    export const saveToStorage = async (k, v) => { data[k] = JSON.stringify(v); return true }
    export const removeFromStorage = async (k) => { delete data[k]; return true }`,
  'services/jellyfinApi.js': `export const getServerUrl = () => 'http://tv.local'
    export const getApiKey = () => 'token'
    export const getUserId = () => 'user1'
    export const getServerType = () => 'jellyfin'
    export const getAuthHeader = () => ''`,
  'services/seerrApi.js': `const s = globalThis.__server
    export const moonfinPing = async () => ({ installed: true, settingsSyncEnabled: true })
    export const getMoonfinSettings = async () => ({ global: {}, tv: s.profile })
    export const getMoonfinResolvedProfile = async () => s.profile
    export const getMoonfinThemes = async () => []
    export const saveMoonfinProfile = async (profile, values) => { s.pushes.push(values) }`,
  'services/serverLogger.js': `export default { init: () => {}, setEnabled: () => {}, setRecording: () => {} }`,
  'services/themeStoreApi.js': `export const fetchCatalogTheme = async () => null`,
}
registerHooks({
  load(url, ctx, next) {
    const stub = url.startsWith('file:') && STUBS[fileURLToPath(url).slice(src.length)]
    return stub ? { format: 'module', shortCircuit: true, source: stub } : next(url, ctx)
  },
})

const settings = await import('./settings.js')
const sync = await import('./settingsSync.js')
const { themePatch } = await import('./themePick.js')
const { isHorizon, navOnLeft, theme } = await import('../ui/theme.js')
const looks = () => [theme().id, isHorizon(), navOnLeft()]
const HORIZON = ['horizon', true, false]
const relaunch = async () => {
  await new Promise((r) => setTimeout(r, 350))
  await settings.loadSettings()
}

globalThis.__storage.settings = JSON.stringify(OLD)
globalThis.__server.profile = sync.localToProfile(OLD, Object.keys(OLD))
assert.equal(globalThis.__server.profile.navbarPosition, 'left', 'the server holds the old look')
await settings.loadSettings()
assert.deepEqual(looks(), HORIZON, 'an update shows Horizon over the settings the TV had')
assert.notEqual(theme().focus, '#ffffffff', "the old focus color doesn't draw")

await sync.syncOnLogin()
assert.equal(settings.get('visualTheme'), 'glass', 'the sign-in sync brings the old values')
assert.deepEqual(looks(), HORIZON, 'and Horizon still shows')
await sync.pullLatestSettings()
await sync.loadSyncProfile()
assert.deepEqual(looks(), HORIZON, 'as it does after a later pull and Load')
await relaunch()
assert.deepEqual(looks(), HORIZON, 'and at the next launch')

settings.update(themePatch('moonfin'))
assert.deepEqual(looks().slice(0, 2), ['moonfin', false], 'another look picked in Settings shows')
assert.equal(navOnLeft(), true, "with the family's own layout back")
await sync.flushSettingsPush()
globalThis.__server.profile = { ...globalThis.__server.profile, ...globalThis.__server.pushes.pop() }
await relaunch()
await sync.syncOnLogin()
await sync.loadSyncProfile()
assert.deepEqual(looks().slice(0, 2), ['moonfin', false], 'and stays after a launch and a sync')
assert.ok(!('look' in globalThis.__server.profile), "the look isn't sent to the server")

settings.update(themePatch('horizon'))
await relaunch()
assert.deepEqual(looks(), HORIZON, 'and Horizon can be picked again')
console.log('horizon look ok')
