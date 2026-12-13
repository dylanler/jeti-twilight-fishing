import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  logLevel: 'silent',
})
after(() => server.close())
const { Fishing } = await server.ssrLoadModule('/src/game.ts')
const { nextCatch, species, art } = await server.ssrLoadModule('/src/catches.ts')

function session(t) {
  let seconds = 0
  t.mock.method(performance, 'now', () => seconds * 1000)
  t.mock.method(Math, 'random', () => 0.5)
  const game = new Fishing()
  game.sound.enabled = false
  function advance(duration) {
    for (let i = 0; i < Math.round(duration * 60); i++) {
      seconds += 1 / 60
      game.update(1 / 60, seconds)
    }
  }
  function cast(hold) {
    game.press()
    advance(hold)
    game.release()
    assert.equal(game.stage, 'flight')
    advance(1.2)
    assert.equal(game.stage, 'waiting')
  }
  return { game, advance, cast }
}

test('A longer charge sends the float farther. A missed bite allows another cast.', (t) => {
  const { game, advance, cast } = session(t)
  cast(0.1)
  const near = game.distance
  advance(5)
  assert.equal(game.stage, 'strike')
  advance(6)
  assert.equal(game.stage, 'ready')
  assert.deepEqual(game.log, {})
  cast(1.4)
  assert.ok(game.distance > near)
  game.retrieve()
  advance(1)
  assert.equal(game.stage, 'ready')
})

test('Easing tension lands a long cast once, even when a panel pauses play.', (t) => {
  const { game, advance, cast } = session(t)
  const results = []
  game.popup = (fish) => results.push(fish)
  cast(1.44)
  advance(5)
  game.pause = true
  advance(12)
  assert.equal(game.stage, 'strike')
  game.pause = false
  game.press()
  advance(2.3)
  assert.ok(game.tension > 0.74)
  game.release()
  advance(0.8)
  assert.ok(game.tension < 0.25)
  game.press()
  advance(4)
  assert.equal(game.stage, 'landed')
  assert.equal(results.length, 1)
  assert.equal(game.log[results[0].id].best, results[0].kg)
})

test('Overloading a line lets the catch escape without adding a journal entry.', (t) => {
  const { game, advance, cast } = session(t)
  cast(1.44)
  advance(5)
  game.press()
  advance(3.3)
  assert.equal(game.stage, 'escaped')
  assert.deepEqual(game.log, {})
})

test('Time cycling can be turned on and off independently of casting.', (t) => {
  const { game, advance } = session(t)
  game.autoTime = true
  advance(106)
  assert.equal(game.period, 1)
  game.autoTime = false
  advance(106)
  assert.equal(game.period, 1)
})

test('All eight illustrated catches are reachable, with best weights kept by species.', (t) => {
  let roll = 0
  t.mock.method(Math, 'random', () => roll)
  const found = new Set()
  for (let i = 0; i < 1000; i++) {
    roll = i / 1000
    found.add(nextCatch({}, 0, 1).id)
  }
  assert.equal(found.size, 8)
  for (const fish of species) {
    assert.ok(found.has(fish.id))
    assert.ok(art(fish.id).includes(fish.name))
  }
  roll = 0
  const log = {}
  const first = nextCatch(log, 0, 1)
  const second = nextCatch(log, 0, 0.2)
  assert.equal(first.id, second.id)
  assert.equal(log[first.id].count, 2)
  assert.equal(log[first.id].best, first.kg)
})
