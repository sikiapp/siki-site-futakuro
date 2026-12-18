// Siki site plugin for ふたば勢いランキング on futakuro (futapo.futakuro.com).
//
// A board is one futaba board as futapo names it (`img_b` is img.2chan.net/b); its thread
// list is futapo's momentum data, and each row links to the thread on futaba, which Siki
// opens with its futaba support. The plugin has no threads of its own. Posting is not
// supported.
//
//   https://futapo.futakuro.com/                       → board img_b
//   https://futapo.futakuro.com/#server=<board>        → board
//   https://futapo.futakuro.com/?server=<board>        → board

// Only types come from the SDK, so the bundle holds this file's code alone.
import type { BoardInfo, BoardRef, SiteContext, SitePlugin, SiteRef, ThreadPage, ThreadRow } from '@romtenma/siki-site-plugin-sdk'

const HOST = 'futapo.futakuro.com'
const ORIGIN = `https://${HOST}`
const DEFAULT_BOARD = 'img_b'
const BOARD_KEY = /^[A-Za-z0-9]+_[A-Za-z0-9]+$/

export const boardUrl = (board: string) => `${ORIGIN}/#server=${board}`
export const dataUrl = (board: string) => `${ORIGIN}/data/${board}_lively.txt`

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©' }

/** Decodes character references in titles. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, ref: string) => {
    if (ref[0] !== '#') return NAMED[ref.toLowerCase()] ?? all
    const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all
  })
}

/**
 * Reads futapo's data: one thread per line, fields joined by `<>`. The fields used are
 * 0 thread URL, 1 thumbnail URL (may be empty), 2 replies, 4 creation time in seconds, 7 title.
 * The last line is the board's status. The row's key is the futaba thread number: threads
 * created in the same second share a creation time.
 */
export function parseData(text: string): ThreadRow[] {
  const rows: ThreadRow[] = []
  for (const line of text.split(/\r?\n/)) {
    const f = line.split('<>')
    const threadkey = f[0].match(/^https?:\/\/[\w.-]+\/\w+\/res\/(\d+)\.htm$/)?.[1]
    if (f.length < 8 || !threadkey || !/^\d+$/.test(f[4])) continue
    const title = decodeEntities(f[7]).trim()
    if (!title) continue
    const replies = Number(f[2])
    const row: ThreadRow = {
      threadkey,
      title,
      // The count leaves out the opening post.
      resCount: Number.isInteger(replies) && replies >= 0 ? replies + 1 : 1,
      createdAt: Number(f[4]) * 1000,
      url: f[0].replace(/^http:/, 'https:'),
    }
    if (/^https?:\/\//.test(f[1])) row.thumbnail = f[1]
    rows.push(row)
  }
  return rows
}

const plugin: SitePlugin = {
  resolveUrl(url: URL): SiteRef | null {
    if (url.hostname !== HOST || url.pathname !== '/') return null
    const board = new URLSearchParams(url.hash.slice(1)).get('server') ?? url.searchParams.get('server') ?? DEFAULT_BOARD
    return BOARD_KEY.test(board) ? { type: 'board', host: HOST, board } : null
  },

  buildUrl(ref: SiteRef): string {
    return boardUrl(ref.board)
  },

  async getBoardInfo(ref: BoardRef): Promise<BoardInfo> {
    return { title: ref.board }
  },

  async getThreadList(ref: BoardRef, ctx: SiteContext): Promise<ThreadRow[]> {
    const url = dataUrl(ref.board)
    const res = await ctx.fetch(url)
    if (res.status === 404) throw ctx.errors.notFound(`futapo has no data for ${ref.board}`)
    if (res.status !== 200) throw new Error(`HTTP ${res.status} for ${url}`)
    return parseData(res.text)
  },

  async getThread(_ref, _opts, ctx: SiteContext): Promise<ThreadPage> {
    // resolveUrl never returns a thread: every row links to futaba.
    throw ctx.errors.notFound('futakuro has no threads of its own; open them from the list')
  },
}

export default plugin
