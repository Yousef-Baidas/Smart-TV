import assert from 'node:assert/strict'
import { markHomeReady, onHomeReady } from './homeReady.js'

const heard = []
onHomeReady(() => heard.push('early'))
assert.deepEqual(heard, [])
markHomeReady()
onHomeReady(() => heard.push('late'))
assert.deepEqual(heard, ['early', 'late'], 'a listener that comes after Home hears that it is ready')
markHomeReady()
assert.deepEqual(heard, ['early', 'late', 'early', 'late'], 'and hears each later one')
console.log('homeReady ok')
process.exit(0)
