// Self-check for when Home's picture may be kept for the next launch, and for the hours it shows in:
//   node --conditions=browser src/ui/horizon/still.check.mjs
import assert from 'node:assert/strict'
import { mayKeepStill, stillHours } from './still.js'

const settings = { autoLoginBehavior: 'lastUser', alwaysAuthenticate: false }
const user = { authenticated: true, serverType: 'jellyfin' }
assert.equal(mayKeepStill(settings, user, false), true)
assert.equal(mayKeepStill(settings, user, true), false)
assert.equal(mayKeepStill(settings, { ...user, authenticated: false }, false), false)
assert.equal(mayKeepStill(settings, { ...user, serverType: 'silo' }, false), false)
;[{ alwaysAuthenticate: true }, { autoLogin: false }, { autoLoginBehavior: 'disabled' }, { autoLoginBehavior: 'currentUser' }].forEach((s) =>
  assert.equal(mayKeepStill({ ...settings, ...s }, user, false), false, JSON.stringify(s)),
)

const at = (h, m = 0) => new Date(2026, 11, 21, h, m).getTime()
const sun = { rise: at(6, 30), set: at(16, 30) }
assert.deepEqual([2, 6, 7, 12, 16, 22].map((h) => stillHours(at(h), sun)), ['1021-359', '359-440', '359-440', '440-940', '940-1021', '1021-359'])
