import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { createTestContext, readManifest, runResolveUrl, runThreadList } from '@romtenma/siki-site-plugin-sdk/testing'
import plugin from '../src/index'

// The fixture is a small hand-written file in the shape of futapo's <board>_lively.txt.
const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf8')
const { manifest } = readManifest(join(__dirname, '..'))
const domains = manifest?.domains ?? []

const BOARD = 'https://futapo.futakuro.com/#server=img_b'
const DATA = 'https://futapo.futakuro.com/data/img_b_lively.txt'
const board = { type: 'board', host: 'futapo.futakuro.com', board: 'img_b' } as const

test('package.json is a valid manifest', () => {
  assert.deepEqual(readManifest(join(__dirname, '..')).errors, [])
  assert.deepEqual(domains, ['futapo.futakuro.com'])
})

test('futapo URLs resolve to a board without a request', async () => {
  const c = createTestContext()
  const resolve = async (url: string) => {
    const { ref, error } = await runResolveUrl(plugin, url, c, domains)
    assert.equal(error, undefined, url)
    return ref
  }
  assert.deepEqual(await resolve(BOARD), board)
  assert.deepEqual(await resolve('https://futapo.futakuro.com/'), board)
  assert.deepEqual(await resolve('http://futapo.futakuro.com/#server=may_b'), { ...board, board: 'may_b' })
  assert.deepEqual(await resolve('https://futapo.futakuro.com/?server=may_b&mode=1'), { ...board, board: 'may_b' })
  assert.deepEqual(await resolve('https://futapo.futakuro.com/#server=may_b&mode=1'), { ...board, board: 'may_b' })
  assert.equal(await resolve('https://futapo.futakuro.com/#server=../x'), null)
  assert.equal(await resolve('https://futapo.futakuro.com/data/img_b_lively.txt'), null)
  assert.equal(await resolve('https://futakuro.com/'), null)
  assert.deepEqual(c.requests, [])
})

test('buildUrl gives the board page', () => {
  assert.equal(plugin.buildUrl(board), BOARD)
})

test('board info is the board key', async () => {
  assert.deepEqual(await plugin.getBoardInfo!(board, createTestContext()), { title: 'img_b' })
})

test('the thread list links each row to its thread on futaba, keyed by the thread number', async () => {
  const c = createTestContext({ routes: { [DATA]: fixture('lively.txt') } })
  const { rows, text, warnings } = await runThreadList(plugin, board, c)
  assert.deepEqual(warnings, [])
  assert.deepEqual(c.requests.map(r => r.url), [DATA])
  assert.deepEqual(rows, [
    {
      threadkey: '1494497173', title: '午後のボイラ', resCount: 35, createdAt: 1797055501000,
      url: 'https://img.2chan.net/b/res/1494497173.htm', thumbnail: 'http://img.2chan.net/b/cat/1797055501904s.jpg',
    },
    {
      // Created in the same second as the first.
      threadkey: '1494481226', title: '>>1 & ｷﾀ━(ﾟ∀ﾟ)━ !!', resCount: 1, createdAt: 1797055501000,
      url: 'https://img.2chan.net/b/res/1494481226.htm',
    },
  ])
  assert.deepEqual(text.split('\n'), [
    '1494497173<>午後のボイラ (35)<>1797055501000<><><>https://img.2chan.net/b/res/1494497173.htm<><><>http://img.2chan.net/b/cat/1797055501904s.jpg',
    '1494481226<>&gt;&gt;1 & ｷﾀ━(ﾟ∀ﾟ)━ !! (1)<>1797055501000<><><>https://img.2chan.net/b/res/1494481226.htm',
  ])
})

test('a board futapo does not have is not found', async () => {
  const c = createTestContext({ routes: { [DATA]: { status: 404, text: '<html></html>' } } })
  await assert.rejects(plugin.getThreadList(board, c), (e: any) => e.code === 'not_found')
})

test('there are no threads of its own', async () => {
  const thread = { type: 'thread', host: 'futapo.futakuro.com', board: 'img_b', threadkey: '1' } as const
  await assert.rejects(plugin.getThread(thread, { knownCount: 0, retry: false }, createTestContext()), (e: any) => e.code === 'not_found')
})
