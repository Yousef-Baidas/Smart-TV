// Self-check for what Horizon's dock holds and what waits under More:
//   node src/ui/components/nav/dockEntries.check.mjs
import assert from 'node:assert/strict'
import { dockEntries } from './dockEntries.js'

const nav = ['home', 'search', 'shuffle', 'genres', 'favorites', 'discover', 'syncplay', 'settings'].map((key) => ({ key, label: key, route: '/' + key }))
const library = (Name, CollectionType) => ({ key: 'lib-' + Name, label: Name, route: '/library/' + Name, library: { Name, CollectionType } })
const movies = library('Films', 'movies')
const shows = library('TV', 'tvshows')
const anime = library('Anime', 'tvshows')
const keys = (list) => list.map((e) => e.key)
const dock = (libraries, entries = nav) => dockEntries(entries, libraries, (w) => w)

const full = dock([shows, anime, movies, library('Music', 'music')])
assert.deepEqual(keys(full.cells), ['home', 'search', 'movies', 'shows', 'anime', 'discover', 'settings', 'more'])
assert.deepEqual(full.cells.map((e) => e.label), ['Home', 'Search', 'Movies', 'Shows', 'Anime', 'Requests', 'Settings', 'More'])
assert.deepEqual(keys(full.more), ['lib-Music', 'shuffle', 'genres', 'favorites', 'syncplay', 'account'], 'everything else is under More')
const cell = (d, key) => d.cells.find((e) => e.key === key)
assert.deepEqual(['movies', 'shows', 'anime'].map((k) => cell(full, k).route), ['/library/Films', '/library/TV', '/library/Anime'], 'each opens its own library')

assert.equal(cell(dock([movies, shows]), 'anime'), undefined, 'a library the server lacks has no cell')
assert.deepEqual(keys(dock([]).cells), ['home', 'search', 'discover', 'settings', 'more'])
assert.equal(cell(dock([anime]), 'shows'), undefined, "an anime library isn't also Shows")
assert.equal(cell(dock([library('أنمي', 'tvshows')]), 'anime').route, '/library/أنمي', 'an Arabic name counts')
const second = dock([movies, library('Kids Films', 'movies')])
assert.equal(cell(second, 'movies').route, '/library/Films')
assert.ok(keys(second.more).includes('lib-Kids Films'), 'a second library of films waits under More')
assert.equal(cell(dock([movies], nav.filter((e) => e.key !== 'discover')), 'discover'), undefined, 'no Requests without Seerr')
console.log('dock entries ok')
